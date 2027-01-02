// Sumber tunggal teks SEO — dipakai browser (React) DAN Cloudflare Pages Functions.
export const SITE_URL = 'https://riztranslation.pages.dev';
export const SITE_NAME = 'Riztranslation';
export const DEFAULT_IMAGE = 'https://i.imgur.com/uaZ4pwN.jpeg';
export const HOME_TITLE = 'Baca Manga & Light Novel Bahasa Indonesia | Riztranslation';
export const HOME_DESCRIPTION =
  'Baca manga, light novel, dan web manga bahasa Indonesia gratis. Terjemahan Riztranslation, chapter terbaru diperbarui rutin.';

export interface SeoBook {
  id: number;
  judul: string;
  alt_judul?: string | null;
  cover?: string | null;
  author?: string | null;
  artist?: string | null;
  synopsis?: string | null;
  type?: string | null;
}

export interface SeoChapter {
  id: number;
  chapter: number;
  volume?: number | null;
  nama?: string | null;
  thumbnail?: string | null;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Sinopsis disimpan sebagai HTML; meta description butuh teks polos. */
export function toPlainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (match, entity: string) => {
      if (entity[0] !== '#') return ENTITIES[entity.toLowerCase()] ?? match;
      const hex = entity[1].toLowerCase() === 'x';
      const code = parseInt(entity.slice(hex ? 2 : 1), hex ? 16 : 10);
      return code <= 0x10ffff ? String.fromCodePoint(code) : match;
    })
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text: string, max = 160): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trim()}…`;
}

export function chapterLabel(c: SeoChapter): string {
  return `${c.volume ? `Vol. ${c.volume} ` : ''}Chapter ${c.chapter}`;
}

/** Google memotong judul panjang: nama situs hanya ditambahkan kalau masih muat. */
function fitTitle(title: string): string {
  const branded = `${title} | ${SITE_NAME}`;
  return branded.length <= 60 ? branded : title;
}

/** "manga", "light novel", dst. Kata yang biasa diketik saat mencari. */
const kind = (book: SeoBook) => book.type?.trim().replace(/[_-]+/g, ' ').toLowerCase() || 'komik';

/** "Judul (Judul Alternatif)" supaya pencarian judul asli ikut cocok. */
function fullName(book: SeoBook): string {
  const alt = book.alt_judul?.trim();
  return alt && alt.toLowerCase() !== book.judul.toLowerCase() ? `${book.judul} (${truncate(alt, 60)})` : book.judul;
}

export function bookSeo(book: SeoBook) {
  const synopsis = toPlainText(book.synopsis ?? '');
  return {
    title: fitTitle(`${book.judul} Bahasa Indonesia`),
    description: truncate(`Baca ${kind(book)} ${fullName(book)} bahasa Indonesia gratis. ${synopsis}`.trim()),
    image: book.cover || DEFAULT_IMAGE,
  };
}

export function chapterSeo(book: SeoBook, chapter: SeoChapter) {
  const label = chapterLabel(chapter);
  const name = chapter.nama ? `: ${chapter.nama}` : '';
  return {
    title: fitTitle(`${book.judul} ${label} Bahasa Indonesia`),
    description: truncate(`Baca ${kind(book)} ${fullName(book)} ${label}${name} terjemahan Indonesia gratis di ${SITE_NAME}.`),
    image: chapter.thumbnail || book.cover || DEFAULT_IMAGE,
  };
}
