import { DEFAULT_IMAGE, SITE_NAME, SITE_URL } from '../src/lib/seo';

export interface Env {
  ASSETS: { fetch: (input: URL | Request) => Promise<Response> };
  VITE_MAIN_SUPABASE_URL: string;
  VITE_MAIN_SUPABASE_ANON_KEY: string;
}

export interface Ctx {
  request: Request;
  env: Env;
  params: Record<string, string>;
}

export interface Page {
  title: string;
  description: string;
  path: string;
  image?: string;
  /** Kartu 1200x630 siap pakai; menggantikan `image` untuk embed. */
  card?: string;
  type?: 'website' | 'book' | 'article';
  noindex?: boolean;
  status?: number;
  jsonLd?: object;
  /** HTML awal di dalam #root (diganti React setelah JS jalan). Harus sudah di-escape. */
  body?: string;
}

export const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** GET ke Supabase REST. Melempar error kalau gagal, supaya beda dengan "data tidak ada". */
export async function query<T>(env: Env, path: string): Promise<T[]> {
  const key = env.VITE_MAIN_SUPABASE_ANON_KEY;
  const res = await fetch(`${env.VITE_MAIN_SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cf: { cacheTtl: 300, cacheEverything: true },
  } as RequestInit);
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.json();
}

/**
 * Cover itu potret, preview link itu landscape. Untuk gambar Cloudinary, cover
 * ditaruh utuh di kanvas 1200x630 (tidak terpotong) dan dikirim sebagai JPG.
 */
function embedImage(url: string) {
  const marker = '/image/upload/';
  if (!url.startsWith('https://res.cloudinary.com/') || !url.includes(marker)) {
    return { url, sized: false };
  }
  return { url: url.replace(marker, `${marker}c_pad,w_1200,h_630,b_auto,f_jpg,q_auto/`), sized: true };
}

function headTags(page: Page) {
  const url = SITE_URL + page.path;
  const img = page.card
    ? { url: page.card, sized: true }
    : embedImage(page.image || DEFAULT_IMAGE);
  const meta = (attr: 'name' | 'property', key: string, value: string) =>
    `<meta ${attr}="${key}" content="${esc(value)}">`;

  return [
    `<title>${esc(page.title)}</title>`,
    meta('name', 'description', page.description),
    meta('name', 'robots', page.noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'),
    `<link rel="canonical" href="${esc(url)}">`,
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:locale', 'id_ID'),
    meta('property', 'og:type', page.type ?? 'website'),
    meta('property', 'og:url', url),
    meta('property', 'og:title', page.title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:image', img.url),
    meta('property', 'og:image:alt', page.title),
    ...(img.sized
      ? [meta('property', 'og:image:width', '1200'), meta('property', 'og:image:height', '630')]
      : []),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', page.title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', img.url),
    page.jsonLd
      ? `<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>`
      : '',
  ].join('\n');
}

const remove = { element: (el: { remove(): void }) => el.remove() };

async function shell({ request, env }: Ctx) {
  // "/" = index.html. Diambil langsung karena _redirects tidak berlaku di Functions.
  return env.ASSETS.fetch(new URL('/', request.url));
}

/**
 * Sisipkan meta ke index.html. Kalau pengambilan data gagal, halaman tetap
 * tampil normal (tanpa meta dinamis) — situs tidak boleh mati karena SEO.
 */
export async function render(ctx: Ctx, build: () => Promise<Page>): Promise<Response> {
  const [asset, page] = await Promise.all([
    shell(ctx),
    build().catch((err) => {
      console.error('SEO gagal:', err);
      return null;
    }),
  ]);

  // _headers tidak diterapkan pada respons Functions, jadi diset ulang di sini.
  const headers = new Headers(asset.headers);
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'public, max-age=0, must-revalidate');
  headers.delete('ETag');

  if (!page) return new Response(asset.body, { status: 200, headers });

  // @ts-expect-error HTMLRewriter disediakan runtime Cloudflare
  const rewriter = new HTMLRewriter()
    .on('head > title', remove)
    .on('head > meta[name="description"]', remove)
    .on('head > meta[name="robots"]', remove)
    .on('head > meta[property^="og:"]', remove)
    .on('head > meta[name^="twitter:"]', remove)
    .on('head > link[rel="canonical"]', remove)
    .on('head', {
      element: (el: { append(s: string, o: object): void }) => el.append(headTags(page), { html: true }),
    });

  if (page.body) {
    rewriter.on('div#root', {
      element: (el: { setInnerContent(s: string, o: object): void }) =>
        el.setInnerContent(
          `<main style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap">${page.body}</main>`,
          { html: true },
        ),
    });
  }

  return rewriter.transform(new Response(asset.body, { status: page.status ?? 200, headers }));
}

export const notFound = (path: string): Page => ({
  title: `Halaman tidak ditemukan | ${SITE_NAME}`,
  description: 'Halaman yang kamu cari tidak tersedia.',
  path,
  noindex: true,
  status: 404,
});

export const isId = (v: string) => /^[1-9]\d{0,8}$/.test(v);
