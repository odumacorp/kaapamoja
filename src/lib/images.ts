/** Resize and re-encode a photo in the browser, and make a tiny blur placeholder and a perceptual hash. */
export async function processPhoto(file: File, maxEdge = 1600) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);

  const draw = (cw: number, ch: number) => {
    const c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(bmp, 0, 0, cw, ch);
    return { c, ctx };
  };

  const full = draw(w, h);
  const blob: Blob = await new Promise((res, rej) => full.c.toBlob((b) => (b ? res(b) : rej(new Error("encode failed"))), "image/jpeg", 0.8));
  const blur = draw(16, Math.max(1, Math.round((16 * h) / w))).c.toDataURL("image/jpeg", 0.5);

  // Average hash on an 8x8 greyscale: near-identical photos give the same hash.
  const { ctx } = draw(8, 8);
  const px = ctx.getImageData(0, 0, 8, 8).data;
  const grey: number[] = [];
  for (let i = 0; i < 64; i++) grey.push(px[i * 4] * 0.3 + px[i * 4 + 1] * 0.59 + px[i * 4 + 2] * 0.11);
  const avg = grey.reduce((a, b) => a + b, 0) / 64;
  const hash = grey.map((g) => (g > avg ? "1" : "0")).join("").replace(/(.{4})/g, (m) => parseInt(m, 2).toString(16));
  bmp.close();
  return { blob, blur, hash, previewUrl: URL.createObjectURL(blob) };
}
