// Situs ini tidak punya katalog agen. Balas 404, bukan halaman HTML dari fallback SPA.
export const onRequest = () => new Response('Not found', { status: 404 });
