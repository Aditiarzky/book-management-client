import { SITE_NAME } from '../src/lib/seo';
import { render, type Ctx } from '../server/render';

export const onRequestGet = (ctx: Ctx) =>
  render(ctx, async () => ({
    title: `Cari Komik & Novel | ${SITE_NAME}`,
    description: `Cari manga, light novel, dan web manga terjemahan Indonesia di ${SITE_NAME}.`,
    path: '/search',
    // Hasil pencarian/filter tidak perlu diindeks (konten duplikat).
    noindex: new URL(ctx.request.url).search !== '',
  }));
