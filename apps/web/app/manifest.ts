import type { MetadataRoute } from 'next';

/* Installable on phones ("Add to Home Screen"), with the site's icon and teal. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Rent Ghar — Homes for Rent in Pakistan',
    short_name: 'Rent Ghar',
    description: 'Houses, portions, flats, rooms, shops and offices for rent across Pakistan.',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0f766e',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  };
}
