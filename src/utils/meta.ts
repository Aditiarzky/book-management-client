// src/utils/meta.ts
import { SITE_URL } from '../lib/seo'

interface MetaTags {
  title?: string
  description?: string
  image?: string
  url?: string
}

export function setMetaTags({
  title,
  description,
  image,
  url,
}: MetaTags) {
  if (title) document.title = title

  if (url) updateCanonical(url)

  updateMeta('name', 'description', description)
  updateMeta('property', 'og:title', title)
  updateMeta('property', 'og:description', description)
  updateMeta('property', 'og:image', image)
  updateMeta('name', 'twitter:title', title)
  updateMeta('name', 'twitter:description', description)
  updateMeta('name', 'twitter:image', image)
}

// Canonical ikut berubah saat pindah halaman di SPA; query (?title=) dibuang.
function updateCanonical(url: string) {
  const { pathname } = new URL(url, window.location.origin)
  let link = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (!link) {
    link = document.createElement('link')
    link.rel = 'canonical'
    document.head.appendChild(link)
  }
  link.href = SITE_URL + pathname
  document.querySelector('meta[name="robots"]')?.setAttribute('content', 'index, follow')
  updateMeta('property', 'og:url', link.href)
}

function updateMeta(type: 'name' | 'property', key: string, content?: string) {
  if (!content) return
  let element = document.querySelector(`meta[${type}="${key}"]`) as HTMLMetaElement
  if (!element) {
    element = document.createElement('meta')
    element.setAttribute(type, key)
    document.head.appendChild(element)
  }
  element.setAttribute('content', content)
}
