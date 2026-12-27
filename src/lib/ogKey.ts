// Nama file kartu dihitung dari isinya, jadi browser (admin) dan server menghasilkan
// nama yang sama TANPA menyimpan apa pun di Supabase. Isi berubah = nama berubah.
type Value = string | number | null | undefined;

interface KeyBook {
  judul: string;
  type?: Value;
  cover?: string | null;
  author?: string | null;
  artist?: string | null;
}

interface KeyChapter {
  bookId: Value;
  chapter: Value;
  volume?: Value;
  nama?: string | null;
  thumbnail?: string | null;
}

export const CLOUD_NAME = 'dwswkz2sk';

/** Naikkan kalau desain kartu diubah, lalu simpan ulang buku/chapter. */
const DESIGN = 'v2';

function hash(parts: Value[]): string {
  const input = JSON.stringify(parts.map((p) => String(p ?? '').trim()));
  let h = 0xcbf29ce484222325n;
  for (const byte of new TextEncoder().encode(input)) {
    h = BigInt.asUintN(64, (h ^ BigInt(byte)) * 0x100000001b3n);
  }
  return h.toString(36);
}

export const bookCardId = (b: KeyBook) =>
  `og-book-${hash([DESIGN, b.judul, b.type, b.cover, b.author, b.artist])}`;

export const chapterCardId = (b: KeyBook, c: KeyChapter) =>
  `og-ch-${hash([DESIGN, b.judul, b.type, b.cover, Number(c.bookId), Number(c.chapter), Number(c.volume) || '', c.nama, c.thumbnail])}`;
