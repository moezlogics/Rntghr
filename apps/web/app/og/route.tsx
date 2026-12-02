import { ImageResponse } from 'next/og';

/*
 * /og?title=…&sub=… — a 1200×630 share card for pages without a photo of
 * their own (rental lists, dealers, policies), in the site's teal.
 */
export const runtime = 'edge';

const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

export function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = clip((searchParams.get('title') || 'Homes for rent across Pakistan').trim(), 90);
  const sub = clip((searchParams.get('sub') || 'Houses · Portions · Flats · Rooms — contact owners directly').trim(), 110);
  const size = title.length > 52 ? 62 : title.length > 34 ? 72 : 84;

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#f8fafc', padding: 72, fontFamily: 'sans-serif' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <div style={{ width: 72, height: 72, borderRadius: 18, background: '#0f766e', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 10.5 12 3l9 7.5" />
                <path d="M5 9.5V21h14V9.5" />
                <path d="M10 21v-6h4v6" />
              </svg>
            </div>
            <span style={{ fontSize: 40, fontWeight: 700, color: '#0f172a' }}>Rent Ghar</span>
          </div>
          <div style={{ display: 'flex', padding: '10px 22px', borderRadius: 999, background: '#ccfbf1', color: '#115e59', fontSize: 24, fontWeight: 700 }}>rentghar.pk</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <span style={{ fontSize: size, fontWeight: 700, color: '#0f172a', lineHeight: 1.04, letterSpacing: -2 }}>{title}</span>
          <span style={{ fontSize: 30, color: '#475569', lineHeight: 1.3 }}>{sub}</span>
        </div>
        <div style={{ display: 'flex', height: 10, borderRadius: 999, background: 'linear-gradient(90deg, #0f766e, #14b8a6, #ea580c)' }} />
      </div>
    ),
    { width: 1200, height: 630, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=604800' } },
  );
}
