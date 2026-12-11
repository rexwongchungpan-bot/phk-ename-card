import { MAX_IMAGE_BYTES } from "./card-media-ref";
export async function prepareImage(file: File, kind: "portrait" | "cover") {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) throw new Error("請選擇 JPG、PNG 或 WebP 圖片。");
  if (file.size > 10 * 1024 * 1024) throw new Error("原圖請控制在 10 MB 以內。");
  const url = URL.createObjectURL(file), image = new Image();
  try {
    image.src = url;
    try { await image.decode(); } catch { throw new Error("未能讀取圖片，請選擇其他 JPG、PNG 或 WebP 圖片。"); }
    if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40_000_000) throw new Error("圖片尺寸太大，請先縮小至 4,000 萬像素以內。");
    const scale = Math.min(1, (kind === "portrait" ? 800 : 1920) / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas"); canvas.width = Math.max(1, Math.round(image.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d"); if (!context) throw new Error("瀏覽器未能處理圖片，請使用新版 Chrome、Edge 或 Safari。");
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    const encode = (quality: number) => new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("圖片處理失敗，請重新選圖。")), "image/webp", quality));
    let blob = await encode(.88); if (blob.size > MAX_IMAGE_BYTES) blob = await encode(.68);
    if (blob.size > MAX_IMAGE_BYTES) throw new Error("圖片處理後仍然太大，請選擇較小的圖片。");
    const extension = blob.type === "image/webp" ? "webp" : blob.type === "image/jpeg" ? "jpg" : "png";
    return new File([blob], `${kind}.${extension}`, { type: blob.type });
  } finally { URL.revokeObjectURL(url); }
}
