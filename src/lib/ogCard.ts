// Menggambar kartu embed 1200x630 di canvas (thumbnail penuh + pita judul).
export interface CardContent {
  title: string;
  type?: string | null;
  subtitle: string;
  cover: string;
  /** thumbnail chapter; untuk buku diisi cover */
  background: string;
  logo?: string;
}

const W = 1200;
const H = 630;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous'; // tanpa ini canvas tidak bisa diekspor
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gambar gagal dimuat: ${src}`));
    img.src = src;
  });
}

/** Seperti object-fit: cover. top=true memotong dari atas (halaman komik). */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, top = false) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) * (top ? 0.35 : 0.5), sw, sh, x, y, w, h);
}

/** Bungkus teks per kata (per huruf untuk kata yang terlalu panjang / Jepang). */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= width) { line = next; continue; }
    if (line) lines.push(line);
    line = '';
    for (const char of word) {
      if (ctx.measureText(line + char).width > width) { lines.push(line); line = ''; }
      line += char;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= maxLines) return lines;

  const cut = lines.slice(0, maxLines);
  let last = cut[maxLines - 1];
  while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
  cut[maxLines - 1] = `${last.trimEnd()}…`;
  return cut;
}

export async function drawCard(content: CardContent): Promise<HTMLCanvasElement> {
  // Gambar utama: thumbnail chapter (dipotong dari atas) atau cover buku (dari tengah).
  const isChapter = content.background !== content.cover;
  const [image, logo] = await Promise.all([
    loadImage(content.background),
    content.logo ? loadImage(content.logo).catch(() => null) : null,
  ]);

  const family = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const font = (weight: number, size: number) => `${weight} ${size}px ${family}`;
  await Promise.all([500, 700].map((w) => document.fonts.load(font(w, 40), content.title)));

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  drawCover(ctx, image, 0, 0, W, H, isChapter);

  // Pita judul di bawah
  const bar = 140;
  ctx.fillStyle = '#111111';
  ctx.fillRect(0, H - bar, W, bar);

  let logoWidth = 0;
  if (logo) {
    const scale = Math.min(220 / logo.width, 84 / logo.height);
    logoWidth = logo.width * scale;
    const h = logo.height * scale;
    ctx.drawImage(logo, W - 40 - logoWidth, H - bar / 2 - h / 2, logoWidth, h);
  }

  const width = W - 80 - (logoWidth ? logoWidth + 32 : 0);
  ctx.textBaseline = 'middle';
  ctx.font = font(700, 48);
  ctx.fillStyle = '#ffffff';
  const [title] = wrap(ctx, content.title, width, 1);
  ctx.fillText(title ?? '', 40, H - (content.subtitle ? 92 : 70));

  if (content.subtitle) {
    ctx.font = font(500, 32);
    ctx.fillStyle = '#fca5a5';
    const [subtitle] = wrap(ctx, content.subtitle, width, 1);
    ctx.fillText(subtitle ?? '', 40, H - 40);
  }

  return canvas;
}
