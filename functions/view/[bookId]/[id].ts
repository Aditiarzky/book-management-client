import { chapterLabel, chapterSeo, SITE_URL, type SeoBook, type SeoChapter } from '../../../src/lib/seo';
import { chapterCardId } from '../../../src/lib/ogKey';
import { findCard } from '../../../server/card';
import { esc, isId, notFound, query, render, type Ctx } from '../../../server/render';

type Chapter = SeoChapter & { book: SeoBook };

export const onRequestGet = (ctx: Ctx) =>
  render(ctx, async () => {
    const { bookId, id } = ctx.params;
    const path = `/view/${bookId}/${id}`;
    if (!isId(bookId) || !isId(id)) return notFound(path);

    const [chapter] = await query<Chapter>(
      ctx.env,
      `Chapter?id=eq.${id}&bookId=eq.${bookId}&select=id,chapter,volume,nama,thumbnail,book:Book(id,judul,alt_judul,cover,synopsis,type,author,artist)`,
    );
    if (!chapter) return notFound(path);

    const { book } = chapter;
    const seo = chapterSeo(book, chapter);
    const crumbs = [
      ['Beranda', '/'],
      [book.judul, `/detail/${book.id}`],
      [chapterLabel(chapter), path],
    ];

    return {
      ...seo,
      card: await findCard(chapterCardId(book, { ...chapter, bookId })),
      path,
      type: 'article' as const,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, href], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: SITE_URL + href,
        })),
      },
      body: `<h1>${esc(book.judul)} ${esc(chapterLabel(chapter))}</h1><p>${esc(seo.description)}</p><a href="/detail/${book.id}">Daftar chapter</a>`,
    };
  });
