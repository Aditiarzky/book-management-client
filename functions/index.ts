import { chapterLabel, HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL, type SeoChapter } from '../src/lib/seo';
import { esc, query, render, type Ctx } from '../server/render';

type Latest = SeoChapter & { bookId: number; book: { judul: string } | null };

export const onRequestGet = (ctx: Ctx) =>
  render(ctx, async () => {
    const [books, chapters] = await Promise.all([
      query<{ id: number; judul: string }>(ctx.env, 'Book?select=id,judul&order=created_at.desc&limit=30'),
      query<Latest>(
        ctx.env,
        'Chapter?select=id,chapter,volume,bookId,book:Book(judul)&order=created_at.desc&limit=30',
      ),
    ]);

    const link = (href: string, text: string) => `<li><a href="${href}">${esc(text)}</a></li>`;

    return {
      title: HOME_TITLE,
      description: HOME_DESCRIPTION,
      path: '/',
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        inLanguage: 'id-ID',
      },
      body: [
        `<h1>${esc(HOME_TITLE)}</h1><p>${esc(HOME_DESCRIPTION)}</p>`,
        `<h2>Chapter terbaru</h2><ul>${chapters
          .map((c) => link(`/view/${c.bookId}/${c.id}`, `${c.book?.judul ?? ''} ${chapterLabel(c)}`))
          .join('')}</ul>`,
        `<h2>Buku terbaru</h2><ul>${books.map((b) => link(`/detail/${b.id}`, b.judul)).join('')}</ul>`,
      ].join(''),
    };
  });