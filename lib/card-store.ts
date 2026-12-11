import { env } from "cloudflare:workers";
import { defaultCompany, PANASONIC_BLUE, type Card, type CardProfile, type CompanySettings } from "./card-types";
type DBRow = { id: string; profile: string; status: Card["status"]; version: number; created_at: string; updated_at: string; owner_id: string };
export function db() { if (!env.DB) throw new Error("資料庫暫時未連接，請稍後重試。"); return env.DB; }
const mapped = (r: DBRow): Card => ({ ...JSON.parse(r.profile), id: r.id, status: r.status, version: r.version, createdAt: r.created_at, updatedAt: r.updated_at });
const examples: CardProfile[] = [
  { employeeCode: "DEMO-001", nameEn: "Alex Chan", nameZh: "陳大文", titleEn: "Sales Executive", titleZh: "營業主任", department: "Sales", email: "alex.chan@example.com", phone: "+852 0000 0001", mobile: "", whatsapp: "", address: "", status: "active", tint: "blue", isDemo: true },
  { employeeCode: "DEMO-002", nameEn: "Jamie Lee", nameZh: "李家敏", titleEn: "Marketing Executive", titleZh: "市場推廣主任", department: "Marketing", email: "jamie.lee@example.com", phone: "+852 0000 0002", mobile: "", whatsapp: "", address: "", status: "active", tint: "teal", isDemo: true },
  { employeeCode: "DEMO-003", nameEn: "Taylor Wong", nameZh: "黃志明", titleEn: "Admin Officer", titleZh: "行政主任", department: "HRA / GA", email: "taylor.wong@example.com", phone: "+852 0000 0003", mobile: "", whatsapp: "", address: "", status: "draft", tint: "plum", isDemo: true },
];
export async function ensureWorkspace(owner: string) {
  const database = db();
  const exists = await database.prepare("SELECT seeded FROM workspaces WHERE owner_id=?").bind(owner).first<{ seeded: number }>();
  if (exists?.seeded) return;
  const now = new Date().toISOString();
  // D1 batch is transactional; only the first request seeds this workspace.
  await database.batch([
    database.prepare("INSERT OR IGNORE INTO workspaces (owner_id,settings,seeded) VALUES (?,?,0)").bind(owner, JSON.stringify(defaultCompany)),
    ...examples.map(p => database.prepare("INSERT INTO cards (id,owner_id,employee_code,profile,status,version,created_at,updated_at) SELECT ?,?,?,?,?,1,?,? FROM workspaces WHERE owner_id=? AND seeded=0").bind(crypto.randomUUID(), owner, p.employeeCode, JSON.stringify(p), p.status, now, now, owner)),
    database.prepare("UPDATE workspaces SET seeded=1 WHERE owner_id=?").bind(owner),
  ]);
}
export async function getCompany(owner: string): Promise<CompanySettings> {
  const row = await db().prepare("SELECT settings FROM workspaces WHERE owner_id=?").bind(owner).first<{ settings: string }>();
  if (!row) return defaultCompany;
  const settings = { ...defaultCompany, ...JSON.parse(row.settings), brandColor: PANASONIC_BLUE };
  if (settings.companyEn === "Panasonic Hong Kong") settings.companyEn = defaultCompany.companyEn;
  if (settings.companyZh === "松下電器（香港）") settings.companyZh = defaultCompany.companyZh;
  return settings;
}
export async function listCards(owner: string) {
  const result = await db().prepare("SELECT * FROM cards WHERE owner_id=? ORDER BY created_at DESC,id ASC").bind(owner).all<DBRow>();
  return result.results.map(mapped);
}
export async function findCard(id: string) {
  const row = await db().prepare("SELECT * FROM cards WHERE id=?").bind(id).first<DBRow>();
  return row ? { card: mapped(row), owner: row.owner_id } : null;
}
export function auditStatement(owner: string, action: string, detail: string) {
  return db().prepare("INSERT INTO audit (id,owner_id,action,detail,created_at) VALUES (?,?,?,?,?)").bind(crypto.randomUUID(), owner, action, detail, new Date().toISOString());
}
export async function listAudit(owner: string) {
  const result = await db().prepare("SELECT id,action,detail,created_at AS createdAt FROM audit WHERE owner_id=? ORDER BY created_at DESC LIMIT 20").bind(owner).all();
  return result.results;
}
