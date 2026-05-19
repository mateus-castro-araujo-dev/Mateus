export function imageUrl(img) {
  if (!img) return '/placeholder.svg'
  if (typeof img !== 'string') return '/placeholder.svg'

  // DRF devolve URLs absolutas como http://localhost:8000/media/...
  // No celular "localhost" aponta para o próprio celular — extrai só o pathname
  // para que o proxy do Vite (/media → Django) funcione em qualquer dispositivo.
  if (
    img.startsWith('http://localhost:') ||
    img.startsWith('http://127.0.0.1:') ||
    img.startsWith('http://0.0.0.0:')
  ) {
    try { return new URL(img).pathname } catch { /* fallthrough */ }
  }

  if (img.startsWith('http://') || img.startsWith('https://')) return img
  if (img.startsWith('/media/')) return img
  return `/media/${img.replace(/^\/+/, '')}`
}
