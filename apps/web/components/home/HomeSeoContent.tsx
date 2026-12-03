import Link from 'next/link';

/*
 * The home page's reading section: how renting through the site works, what
 * to check before paying an advance, the kinds of rentals, and a short note
 * on where people rent in each big city — every city linking to its own page.
 */

const slug = (s: string) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const CITY_NOTES: Record<string, string> = {
  lahore: 'Johar Town, Wapda Town and Model Town for family houses and portions; DHA and Bahria Town for gated living; Gulberg and Garden Town for flats near offices.',
  islamabad: 'G-sectors and I-8 for portions within budget, F-sectors for upmarket houses, and Bahria Town, DHA and B-17 for newer homes on the edge of the city.',
  rawalpindi: 'Satellite Town and Westridge for older family houses, Bahria Town phases and DHA for new builds, Saddar for rooms and small flats.',
  karachi: 'Gulshan-e-Iqbal, Gulistan-e-Jauhar and North Nazimabad for flats and portions; DHA and Clifton for bungalows and sea-side apartments.',
  multan: 'Gulgasht, Shah Rukn-e-Alam Colony and Bosan Road for houses and portions, with new societies on the Southern Bypass.',
  faisalabad: 'Peoples Colony, Madina Town and Canal Road for family homes; Satiana Road and Jaranwala Road for newer, cheaper societies.',
  peshawar: 'Hayatabad phases for planned family housing, University Town for rooms and portions near campuses, and the cantonment for older bungalows.',
  gujranwala: 'Satellite Town, Model Town and DC Road for houses, with Citi Housing and Wapda Town for gated homes.',
  sialkot: 'Cantt and Kashmir Road for family houses, and newer societies along the motorway for value.',
  hyderabad: 'Latifabad and Qasimabad for portions and houses, with flats on Auto Bhan Road.',
  quetta: 'Jinnah Town, Samungli Road and the cantonment side for family houses.',
  bahawalpur: 'Model Town A and B and Satellite Town for houses close to the city centre.',
};

export default function HomeSeoContent({ cities }: { cities: { _id?: string; name: string }[] }) {
  const listed = cities.filter((c) => CITY_NOTES[slug(c.name)]).slice(0, 8);
  const link = 'font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary';

  return (
    <section aria-labelledby="renting-guide" className="container mx-auto px-4 py-10 sm:py-14">
      <div className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 sm:p-10 lg:grid-cols-[1fr_1.4fr] lg:gap-14">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-wide text-primary">Renting in Pakistan</p>
          <h2 id="renting-guide" className="mt-2 text-[26px] font-bold leading-tight text-slate-900 sm:text-[34px]">
            Find a rental by city, area, size and monthly rent — then talk to the owner
          </h2>
          <p className="mt-4 text-[15.5px] leading-relaxed text-slate-600">
            Rent Ghar lists only rentals: houses, upper and lower portions, flats, rooms, hostels, shops and offices. Every listing shows the
            monthly rent, the size in marla or square feet, real photos and a number to call — no buying and selling ads in the way.
          </p>
        </div>

        <div className="space-y-6 text-[15px] leading-relaxed text-slate-700">
          <div>
            <h3 className="text-[17px] font-semibold text-slate-900">Search the way people rent here</h3>
            <p className="mt-1.5">
              Start with a city, narrow it to an area or society, then choose the type and size — a 5 marla upper portion in Johar Town or a
              2-bed flat in Gulshan-e-Iqbal. Each combination has its own page, so you can bookmark it and come back when new rentals are added.
            </p>
          </div>
          <div>
            <h3 className="text-[17px] font-semibold text-slate-900">Contact the owner or dealer directly</h3>
            <p className="mt-1.5">
              Call or WhatsApp straight from the listing. There is no fee for tenants and nobody in between: you visit, agree the rent, advance
              and security deposit with the owner or dealer, and sign the agreement yourselves.
            </p>
          </div>
          <div>
            <h3 className="text-[17px] font-semibold text-slate-900">Check before you pay anything</h3>
            <p className="mt-1.5">
              Visit in person, meet the owner, see the electricity, gas and water bills, and get a written rent agreement before you hand over an
              advance. Never send money for a place you have not seen. Our <Link href="/safety-tips" className={link}>renting safety tips</Link> list
              the checks, and you can <Link href="/find-property-for-me" className={link}>tell us what you need</Link> if nothing fits yet.
            </p>
          </div>
          <div>
            <h3 className="text-[17px] font-semibold text-slate-900">Every kind of rental</h3>
            <p className="mt-1.5">
              <Link href="/properties/rent?type=house" className={link}>Houses</Link>,{' '}
              <Link href="/properties/rent?type=upper-portion" className={link}>upper portions</Link>,{' '}
              <Link href="/properties/rent?type=lower-portion" className={link}>lower portions</Link>,{' '}
              <Link href="/properties/rent?type=flat" className={link}>flats</Link>,{' '}
              <Link href="/properties/rent?type=room" className={link}>rooms</Link> and{' '}
              <Link href="/properties/rent?type=shop" className={link}>shops</Link> — landlords and dealers can{' '}
              <Link href="/packages" className={link}>list for free</Link>.
            </p>
          </div>
        </div>
      </div>

      {listed.length > 0 && (
        <div className="mt-8">
          <h2 className="text-[22px] font-bold text-slate-900 sm:text-[28px]">Where people rent in Pakistan&rsquo;s big cities</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {listed.map((c) => (
              <Link key={c.name} href={`/properties/rent/${slug(c.name)}`} className="group rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-primary">
                <h3 className="text-[16px] font-semibold text-slate-900 group-hover:text-primary">Rentals in {c.name}</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-slate-600">{CITY_NOTES[slug(c.name)]}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
