import { bookSeo, chapterLabel, SITE_URL, type SeoBook, type SeoChapter } from '../../src/lib/seo';
import { bookCardId } from '../../src/lib/ogKey';
import { findCard } from '../../server/card';
import { esc, isId, notFound, query, render, type Ctx } from '../../server/render';

type Book = SeoBook & { chapters: SeoChapter[] };

export const onRequestGet = (ctx: Ctx) =>
  render(ctx, async () => {
    const { id } = ctx.params;
    const path = `/detail/${id}`;
    if (!isId(id)) return notFound(path);

    const [book] = await query<Book>(
      ctx.env,
      `Book?id=eq.${id}&select=id,judul,alt_judul,cover,author,artist,synopsis,type,chapters:Chapter(id,chapter,volume,nama)`,
    );
    if (!book) return notFound(path);

    const seo = bookSeo(book);
    const chapters = [...book.chapters].sort(
      (a, b) => (b.volume ?? 0) - (a.volume ?? 0) || b.chapter - a.chapter,
    );

    return {
      ...seo,
      card: await findCard(bookCardId(book)),
      path,
      type: 'book' as const,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'CreativeWorkSeries',
        name: book.judul,
        alternateName: book.alt_judul || undefined,
        description: seo.description,
        image: seo.image,
        url: SITE_URL + path,
        inLanguage: 'id-ID',
        author: book.author ? { '@type': 'Person', name: book.author } : undefined,
      },
      body: `<h1>${esc(book.judul)}</h1>${book.alt_judul ? `<p>Judul lain: ${esc(book.alt_judul)}</p>` : ''}<img src="${esc(seo.image)}" alt="Cover ${esc(book.judul)}" style="max-width:12rem"><p>${esc(seo.description)}</p><ul>${chapters
        .map((c) => `<li><a href="/view/${book.id}/${c.id}">${esc(chapterLabel(c))}</a></li>`)
        .join('')}</ul>`,
    };
  });
