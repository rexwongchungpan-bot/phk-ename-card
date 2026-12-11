export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const MEDIA_PATH_PATTERN = /^\/media\/([a-f0-9]{32})\/([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}\.(?:jpg|png|webp))$/;
export function mediaObjectKey(path: string) {
  const match = MEDIA_PATH_PATTERN.exec(path);
  return match ? `card-images/${match[1]}/${match[2]}` : null;
}

// Inspect file bytes rather than trusting the extension or browser MIME label.
export function inspectImage(bytes: Uint8Array): { type: string; extension: string; width: number; height: number } | null {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const text = (at: number, length: number) => String.fromCharCode(...bytes.subarray(at, at + length));
  let type = "", extension = "", width = 0, height = 0;
  if (bytes.length >= 33 && bytes.subarray(0, 8).every((v, i) => v === [137, 80, 78, 71, 13, 10, 26, 10][i]) && text(12, 4) === "IHDR") {
    type = "image/png"; extension = "png"; width = d.getUint32(16); height = d.getUint32(20);
  } else if (bytes.length >= 30 && text(0, 4) === "RIFF" && text(8, 4) === "WEBP" && d.getUint32(4, true) === bytes.length - 8) {
    type = "image/webp"; extension = "webp";
    const tag = text(12, 4);
    if (tag === "VP8X") { width = 1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16); height = 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16); }
    else if (tag === "VP8 " && bytes[23] === 157 && bytes[24] === 1 && bytes[25] === 42) { width = d.getUint16(26, true) & 16383; height = d.getUint16(28, true) & 16383; }
    else if (tag === "VP8L" && bytes[20] === 47) { const bits = d.getUint32(21, true); width = 1 + (bits & 16383); height = 1 + ((bits >>> 14) & 16383); }
  } else if (bytes.length >= 12 && bytes[0] === 255 && bytes[1] === 216 && bytes[bytes.length - 2] === 255 && bytes[bytes.length - 1] === 217) {
    type = "image/jpeg"; extension = "jpg";
    for (let i = 2; i + 8 < bytes.length;) {
      if (bytes[i++] !== 255) break;
      while (bytes[i] === 255) i++;
      const marker = bytes[i++];
      if (marker === 217 || marker === 218 || i + 2 >= bytes.length) break;
      const size = d.getUint16(i);
      if (size < 2 || i + size > bytes.length) break;
      if ([192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207].includes(marker) && size >= 7) { height = d.getUint16(i + 3); width = d.getUint16(i + 5); break; }
      i += size;
    }
  }
  return type && width > 0 && height > 0 && width <= 8192 && height <= 8192 && width * height <= 20_000_000 ? { type, extension, width, height } : null;
}
