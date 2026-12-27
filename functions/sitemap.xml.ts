import { SITE_URL } from '../src/lib/seo';
import { query, type Env } from '../server/render';

type Row = { id: number; bookId?: number; updated_at: string | null };

async function all(env: Env, table: string, columns: string): Promise<Row[]> {
  const rows: Row[] = [];
  // Supabase membatasi 1000 baris per request. Batas sitemap: 50.000 URL.
  for (let offset = 0; offset < 49000; offset += 1000) {
    const page = await query<Row>(env, `${table}?select=${columns}&order=id.asc&limit=1000&offset=${offset}`);
    rows.push(...page);
    if (page.length < 1000) break;
  }
  return rows;
}

const url = (path: string, updated?: string | null) =>
  `<url><loc>${SITE_URL}${path}</loc>${updated ? `<lastmod>${new Date(updated).toISOString()}</lastmod>` : ''}</url>`;

export const onRequestGet = async ({ env }: { env: Env }) => {
  try {
    const [books, chapters] = await Promise.all([
      all(env, 'Book', 'id,updated_at'),
      all(env, 'Chapter', 'id,bookId,updated_at'),
    ]);
    const urls = [
      url('/'),
      url('/search'),
      ...books.map((b) => url(`/detail/${b.id}`, b.updated_at)),
      ...chapters.map((c) => url(`/view/${c.bookId}/${c.id}`, c.updated_at)),
    ];
    return new Response(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
      { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } },
    );
  } catch (err) {
    console.error('Sitemap gagal:', err);
    return new Response('Sitemap sementara tidak tersedia', { status: 503 });
  }
};
