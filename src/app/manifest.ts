import type { MetadataRoute } from 'next'

/** Hiermee kan de app op het beginscherm, met een eigen icoon en zonder adresbalk. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Recepten',
    short_name: 'Recepten',
    lang: 'nl',
    start_url: '/',
    display: 'standalone',
    background_color: '#fefaf1',
    theme_color: '#fefaf1',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
