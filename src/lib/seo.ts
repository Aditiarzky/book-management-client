// Sumber tunggal teks SEO — dipakai browser (React) DAN Cloudflare Pages Functions.
export const SITE_URL = 'https://riztranslation.pages.dev';
export const SITE_NAME = 'Riztranslation';
export const DEFAULT_IMAGE = 'https://i.imgur.com/uaZ4pwN.jpeg';
export const HOME_TITLE = 'Riztranslation - Fantranslator Komik Indonesia';
export const HOME_DESCRIPTION =
  'Baca komik, manga, light novel, dan web manga terjemahan Indonesia gratis di Riztranslation.';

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

export function bookSeo(book: SeoBook) {
  const synopsis = toPlainText(book.synopsis ?? '');
  return {
    title: `Baca ${book.judul} Bahasa Indonesia | ${SITE_NAME}`,
    description: truncate(synopsis || `Baca ${book.judul} terjemahan Indonesia gratis di ${SITE_NAME}.`),
    image: book.cover || DEFAULT_IMAGE,
  };
}

export function chapterSeo(book: SeoBook, chapter: SeoChapter) {
  const label = chapterLabel(chapter);
  const name = chapter.nama ? `: ${chapter.nama}` : '';
  const synopsis = toPlainText(book.synopsis ?? '');
  return {
    title: `${book.judul} ${label} Bahasa Indonesia | ${SITE_NAME}`,
    description: truncate(`Baca ${book.judul} ${label}${name}. ${synopsis}`.trim()),
    image: chapter.thumbnail || book.cover || DEFAULT_IMAGE,
  };
}
