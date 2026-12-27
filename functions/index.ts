import { HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL } from '../src/lib/seo';
import { esc, query, render, type Ctx } from '../server/render';

export const onRequestGet = (ctx: Ctx) =>
  render(ctx, async () => {
    const books = await query<{ id: number; judul: string }>(
      ctx.env,
      'Book?select=id,judul&order=created_at.desc&limit=30',
    );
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
      body: `<h1>${esc(HOME_TITLE)}</h1><p>${esc(HOME_DESCRIPTION)}</p><ul>${books
        .map((b) => `<li><a href="/detail/${b.id}">${esc(b.judul)}</a></li>`)
        .join('')}</ul>`,
    };
  });
