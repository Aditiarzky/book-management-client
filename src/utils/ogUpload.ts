import { drawCard, type CardContent } from '@/lib/ogCard';
import { bookCardId, chapterCardId, CLOUD_NAME } from '@/lib/ogKey';
import { getBookById } from './api';

const LOGO = 'https://i.imgur.com/NRwzhgD.png';
const UPLOAD_PRESET = 'msa_image';

async function upload(publicId: string, content: CardContent) {
  const canvas = await drawCard(content);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gagal membuat gambar'))), 'image/jpeg', 0.9),
  );

  const form = new FormData();
  form.append('file', blob, `${publicId}.jpg`);
  form.append('upload_preset', UPLOAD_PRESET);
  form.append('public_id', publicId);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`, { method: 'POST', body: form });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error?.message ?? `Upload gagal (${res.status})`);
  if (!String(json.public_id).endsWith(publicId)) {
    throw new Error(`Preset Cloudinary mengganti nama file (${json.public_id})`);
  }
}

interface BookData {
  judul: string;
  type?: string | null;
  cover: string;
  author?: string | null;
  artist?: string | null;
}

export async function createBookCard(book: BookData) {
  const { author, artist } = book;
  await upload(bookCardId(book), {
    title: book.judul,
    type: book.type,
    subtitle: [...new Set([author, artist].filter(Boolean))].join(' • '),
    cover: book.cover,
    background: book.cover,
    logo: LOGO,
  });
}

interface ChapterData {
  bookId: number;
  chapter: number;
  volume?: number | null;
  nama?: string | null;
  thumbnail?: string | null;
}

export async function createChapterCard(chapter: ChapterData) {
  const { data: book } = await getBookById(Number(chapter.bookId));
  const label = `Ch ${Number(chapter.chapter)}${Number(chapter.volume) ? ` · Vol ${Number(chapter.volume)}` : ''}`;
  await upload(chapterCardId(book, chapter), {
    title: book.judul,
    type: book.type,
    subtitle: chapter.nama ? `${label} · ${chapter.nama}` : label,
    cover: book.cover,
    background: chapter.thumbnail || book.cover,
    logo: LOGO,
  });
}
