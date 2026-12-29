// Minta gambar seukuran tampilannya, bukan file asli.
export function imgSize(url: string | null | undefined, width: 320 | 640 | 1024): string | undefined {
  if (!url) return undefined;
  if (url.startsWith("https://res.cloudinary.com/")) {
    return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  // Imgur: akhiran m=320, l=640, h=1024. GIF dibiarkan supaya tetap bergerak.
  const m = url.match(/^(https:\/\/i\.imgur\.com\/)([A-Za-z0-9]{7})\.(jpe?g|png)$/);
  return m ? `${m[1]}${m[2]}${width === 320 ? "m" : width === 640 ? "l" : "h"}.${m[3]}` : url;
}
