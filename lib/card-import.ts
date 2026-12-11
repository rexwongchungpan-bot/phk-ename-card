import columns from "./card-import-columns.json";
import { blankProfile, type CardProfile } from "./card-types";
import { parseCSV } from "./card-files";
import { profileSchema } from "./card-validation";

export const EXCEL_TEMPLATE_URL = "./templates/PHK_eNameCard_Import_Template.xlsx";
export type ImportSheet = { name: string; rows: unknown[][]; profiles?: CardProfile[] };
const aliases = new Map(columns.flatMap(c => [c.key, c.zh, c.en, `${c.zh} / ${c.en}`].map(label => [label.toLowerCase(), c.key] as const)));
function valueText(value: unknown, row: number): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value === "boolean") return String(value);
  if (typeof value === "number" && Number.isSafeInteger(value)) return String(value);
  throw new Error(`第 ${row} 行：請將員工編號及電話等資料設為文字格式。`);
}
function profiles(records: Record<string, string>[], rowNumbers?: number[]): CardProfile[] {
  if (!records.length) throw new Error("檔案沒有名片資料。");
  if (records.length > 500) throw new Error("每次最多匯入 500 張名片。");
  const seen = new Set<string>();
  return records.map((r, index) => {
    const rowNumber = rowNumbers?.[index] ?? index + 2;
    if (r.isDemo && !/^(true|false)$/i.test(r.isDemo)) throw new Error(`第 ${rowNumber} 行：isDemo 請填 true 或 false。`);
    const result = profileSchema.safeParse({ ...blankProfile, ...r, status: r.status || "draft", tint: r.tint || "blue", isDemo: r.isDemo?.toLowerCase() === "true" });
    if (!result.success) throw new Error(`第 ${rowNumber} 行：${result.error.issues[0].message}`);
    if (seen.has(result.data.employeeCode)) throw new Error(`第 ${rowNumber} 行：檔案內有重複的員工編號。`);
    seen.add(result.data.employeeCode);
    return result.data;
  });
}
export function parseExcelRows(rows: unknown[][]): CardProfile[] {
  const headerIndex = rows.findIndex(row => row.some(v => v !== null && v !== undefined && v !== ""));
  if (headerIndex < 0) throw new Error("檔案沒有名片資料。");
  const sourceHeaders = rows[headerIndex].map(v => valueText(v, headerIndex + 1));
  const headers = sourceHeaders.map(h => aliases.get(h.toLowerCase()) || h);
  if (!headers.includes("employeeCode") || !headers.includes("nameEn")) throw new Error("Excel 必須包含員工編號和英文姓名欄位。請使用下載範本。");
  if (new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length) throw new Error("Excel 有重複的欄位名稱。");
  const allowed = new Set([...columns.map(c => c.key), "department", "sectionEn", "sectionZh", "id", "link"]);
  if (headers.some(h => h && !allowed.has(h))) throw new Error("Excel 有未識別的欄名，請保留下載範本的欄名。");
  const canonical = headers.some(h => ["divisionEn", "divisionZh", "departmentEn"].includes(h)) || !headers.some(h => ["department", "sectionEn", "sectionZh"].includes(h));
  const records: Record<string, string>[] = [], rowNumbers: number[] = [];
  for (let i = headerIndex + 1; i < rows.length; i++) {
    const cells = rows[i];
    if (!cells.some(v => v !== null && v !== undefined && v !== "")) continue;
    if (cells.some((v, j) => v !== null && v !== undefined && v !== "" && !headers[j])) throw new Error(`第 ${i + 1} 行：有資料的欄位缺少欄名。`);
    const record = Object.fromEntries(headers.filter(Boolean).map(h => [h, valueText(cells[headers.indexOf(h)], i + 1)]));
    if (canonical) {
      const { divisionEn, divisionZh, departmentEn, departmentZh, ...rest } = record;
      records.push({ ...rest, department: divisionEn || "", departmentZh: divisionZh || "", sectionEn: departmentEn || "", sectionZh: departmentZh || "" });
    } else records.push(record);
    rowNumbers.push(i + 1);
    if (records.length > 500) throw new Error("每次最多匯入 500 張名片。");
  }
  return profiles(records, rowNumbers);
}
export function parseCSVProfiles(text: string) { return profiles(parseCSV(text)); }
export async function readImportFile(file: File): Promise<ImportSheet[]> {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "xls") throw new Error("舊版 .xls 請先在 Excel 另存為 .xlsx，再匯入。");
  if (extension !== "xlsx" && extension !== "csv") throw new Error("請選擇 Excel（.xlsx）或 CSV 檔案。");
  if (file.size > (extension === "csv" ? 1_000_000 : 5_000_000)) throw new Error(extension === "csv" ? "請選擇 1 MB 內的 UTF-8 CSV 檔案。" : "請選擇 5 MB 內的 Excel 檔案。");
  if (extension === "csv") return [{ name: file.name, rows: [], profiles: parseCSVProfiles(await file.text()) }];
  try {
    const { default: readExcelFile } = await import("read-excel-file/universal");
    const sheets = await readExcelFile(await file.arrayBuffer(), { trim: false, parseNumber: value => value });
    return sheets.map(sheet => ({ name: sheet.sheet, rows: sheet.data }));
  } catch { throw new Error("未能讀取 Excel，請確認檔案是未加密的 .xlsx 格式。"); }
}
