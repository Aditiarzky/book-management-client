import { CLOUD_NAME } from '../src/lib/ogKey';

/** URL kartu kalau sudah pernah dibuat di panel admin; kalau belum, undefined. */
export async function findCard(publicId: string): Promise<string | undefined> {
  // Preset upload bisa menaruh file di folder "uploads", jadi cek dua lokasi.
  for (const path of [publicId, `uploads/${publicId}`]) {
    const url = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${path}.jpg`;
    try {
      const res = await fetch(url, {
        method: 'HEAD',
        cf: { cacheTtlByStatus: { '200-299': 86400, '404': 30 } },
      } as RequestInit);
      if (res.ok) return url;
    } catch (err) {
      console.warn('Cek kartu gagal:', err);
    }
  }
}
