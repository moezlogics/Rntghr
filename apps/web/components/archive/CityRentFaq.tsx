/*
 * Questions tenants ask about renting in a city, answered from the listings
 * on the page — so each city's answers (rents, types, areas) are its own.
 * Shown on the plain city page, with FAQPage structured data.
 */

/** A listing as the archive page has it (lib/data Property): type is a label like "Upper Portion". */
type Listing = { price?: number; type?: string; areaName?: string; city?: string };
const key = (t?: string) => String(t || '').toLowerCase().trim().replace(/\s+/g, '-');

const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;
const WORD: Record<string, string> = {
  house: 'houses', 'upper-portion': 'upper portions', 'lower-portion': 'lower portions', flat: 'flats', apartment: 'apartments',
  room: 'rooms', hostel: 'hostels', shop: 'shops', office: 'offices', warehouse: 'warehouses', commercial: 'commercial spaces',
};
const median = (xs: number[]) => (xs.length ? xs[Math.floor(xs.length / 2)]! : 0);

export function cityRentFaq(city: string, all: Listing[]) {
  // Only listings in this city (the list can top up with nearby cities).
  const listings = all.filter((l) => !l.city || l.city.toLowerCase() === city.toLowerCase());
  const out: { q: string; a: string }[] = [];
  const homes = listings.filter((l) => !/shop|office|warehouse|commercial/.test(key(l.type)));
  const rents = homes.map((l) => Number(l.price) || 0).filter((p) => p >= 1000).sort((a, b) => a - b);
  const byType = (t: string) => homes.filter((l) => key(l.type) === t).map((l) => Number(l.price) || 0).filter((p) => p >= 1000).sort((a, b) => a - b);

  if (rents.length >= 3) {
    const portions = [...byType('upper-portion'), ...byType('lower-portion')].sort((a, b) => a - b);
    const houses = byType('house');
    const parts = [
      houses.length >= 2 ? `houses around ${pkr(median(houses))}` : '',
      portions.length >= 2 ? `portions around ${pkr(median(portions))}` : '',
      byType('flat').length >= 2 ? `flats around ${pkr(median(byType('flat')))}` : '',
    ].filter(Boolean);
    out.push({
      q: `What is the average rent in ${city}?`,
      a: `Among the latest homes listed in ${city}, monthly rents run from ${pkr(rents[0]!)} to ${pkr(rents[rents.length - 1]!)}, with a typical listing at about ${pkr(median(rents))}${parts.length ? ` — ${parts.join(', ')}` : ''}. Rent depends most on the area, the size in marla and whether it is a full house or a portion.`,
    });
  }

  const counts = new Map<string, number>();
  for (const l of listings) if (l.type) counts.set(key(l.type), (counts.get(key(l.type)) ?? 0) + 1);
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([t]) => WORD[t] ?? t);
  if (top.length) {
    out.push({
      q: `What kind of rentals are available in ${city}?`,
      a: `Most listings in ${city} right now are ${top.length > 1 ? `${top.slice(0, -1).join(', ')} and ${top[top.length - 1]}` : top[0]}. Use the type and size filters to see only what you need, from single rooms to full houses.`,
    });
  }

  const areas = new Map<string, number>();
  for (const l of listings) {
    const n = l.areaName || '';
    if (n) areas.set(n, (areas.get(n) ?? 0) + 1);
  }
  const busy = [...areas.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([n]) => n.replace(/\b\w/g, (c) => c.toUpperCase()));
  if (busy.length >= 2) {
    out.push({
      q: `Which areas of ${city} have the most rentals?`,
      a: `On the latest listings, ${busy.join(', ')} have the most homes for rent. Each area has its own page with every rental there and a short guide to the neighbourhood.`,
    });
  }

  out.push({
    q: `How much advance and security deposit do landlords in ${city} ask for?`,
    a: 'It is agreed with each landlord. Commonly it is one or two months’ rent in advance plus a refundable security deposit, with a yearly increase written into the agreement. Get everything in a signed rent agreement and a receipt for every payment.',
  });
  out.push({
    q: 'Do I pay a fee to contact owners?',
    a: 'No. Tenants call or WhatsApp the owner or dealer straight from the listing for free. If a dealer arranges the deal, agree any commission with them before you visit.',
  });
  out.push({
    q: 'What should I check before renting?',
    a: 'Visit in person, check the electricity, gas and water bills for arrears, confirm separate meters for a portion, and verify the owner’s CNIC against the ownership papers. Register the tenancy with the local police.',
  });
  return out;
}

export default function CityRentFaq({ city, faq }: { city: string; faq: { q: string; a: string }[] }) {
  if (!faq.length) return null;
  return (
    <section aria-labelledby="city-faq" className="container mx-auto mt-8 px-[var(--gutter)] sm:px-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }) }}
      />
      <h2 id="city-faq" className="text-xl font-bold text-slate-900">Renting in {city}: common questions</h2>
      <div className="mt-3 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
        {faq.map((f) => (
          <details key={f.q} className="group px-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-semibold text-slate-900 [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="text-xl leading-none text-slate-400 transition group-open:rotate-45">+</span>
            </summary>
            <p className="-mt-1 pb-4 text-[14.5px] leading-relaxed text-slate-600">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
