 import PropertiesListing from '@/components/PropertiesListing';
import { CityAgenciesBox, CityExtras } from '@/components/archive/ArchiveBoxes';
import CityRentFaq, { cityRentFaq } from '@/components/archive/CityRentFaq';
import { Suspense } from 'react';
import { notFound, permanentRedirect } from 'next/navigation';
import { Metadata } from 'next';
import { serverApi, fetchInitialListings, isNotFoundError, getArchiveStats, type ArchiveStats } from '@/lib/server-api';
import { toTitleCase } from '@/lib/utils';
import { KNOWN_TYPES, typeTitle } from '@/lib/search';
import { buildCollectionPageSchema } from '@/lib/schema/listing-schema';
import { INDEX, NOINDEX, ogImage } from '@/lib/seo/robots';
import { stripBrand } from '@/lib/seo/page-seo';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://rentghar.pk';

/*
 * Rendered on first visit, then served from cache; refreshed every 5 minutes
 * and as soon as a listing changes (tag "properties"). Nothing is pre-built.
 */
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

interface PageProps {
  params: Promise<{ segments?: string[] }>;
}

const isMarlaSegment  = (s: string) => /^\d+marla$/i.test(s);
const isKanalSegment  = (s: string) => /^\d+kanal$/i.test(s);
const isSizeSegment   = (s: string) => isMarlaSegment(s) || isKanalSegment(s);
const parseSizeToMarla = (s: string) => {
  if (isKanalSegment(s)) return parseInt(s) * 20;
  return parseInt(s.replace(/marla/i, ''), 10);
};


/** "Houses", "Upper Portions", "Flats" — a rental type as a plural heading word. */
const PLURAL: Record<string, string> = {
  house: 'Houses', 'upper-portion': 'Upper Portions', 'lower-portion': 'Lower Portions', flat: 'Flats',
  apartment: 'Apartments', room: 'Rooms', hostel: 'Hostels', shop: 'Shops', office: 'Offices',
  warehouse: 'Warehouses', commercial: 'Commercial Spaces',
};
const pluralType = (t: string) => PLURAL[t.toLowerCase()] ?? `${typeTitle(t)}s`;

async function resolve(segments: string[]) {
  if (!segments.length) {
    return { cityData: null, citySlug: '', areaData: null, areaSlug: null, propertyType: null, marla: null };
  }

  const sizeSegment = segments.find(isSizeSegment) || null;
  const marla       = sizeSegment ? parseSizeToMarla(sizeSegment) : null;
  const rest        = segments.filter(s => !isSizeSegment(s));

  if (rest.length >= 1 && KNOWN_TYPES.includes(rest[0]!.toLowerCase())) {
    return { cityData: null, citySlug: '', areaData: null, areaSlug: null, propertyType: rest[0]!, marla };
  }

  const citySlug = rest[0] || '';
  let cityData: any = null;
  // Null for a city that does not exist; an API that is down throws (the cached page stays).
  cityData = await serverApi.getCityByName(citySlug);

  if (!cityData) {
    return { cityData: null, citySlug, areaData: null, areaSlug: null, propertyType: null, marla };
  }
  if (!rest[1]) {
    return { cityData, citySlug, areaData: null, areaSlug: null, propertyType: null, marla };
  }

  const seg2 = rest[1].toLowerCase();
  if (KNOWN_TYPES.includes(seg2)) {
    return { cityData, citySlug, areaData: null, areaSlug: null, propertyType: rest[1]!, marla };
  }

  let areaData: any = null;
  try { areaData = await serverApi.getAreaBySlug(rest[1]!, cityData._id); } catch (e) { if (!isNotFoundError(e)) throw e; }
  // A duplicate merged into another area keeps its URL, and shows that area's listings and content.
  if (areaData?.mergedIntoSlug) {
    try {
      const primary = await serverApi.getAreaBySlug(areaData.mergedIntoSlug, cityData._id);
      if (primary) areaData = { ...primary, __mergedFrom: rest[1] };
    } catch (e) { if (!isNotFoundError(e)) throw e; /* keep the duplicate */ }
  }

  const propertyType = rest[2] && KNOWN_TYPES.includes(rest[2].toLowerCase()) ? rest[2]! : null;
  return { cityData, citySlug, areaData, areaSlug: rest[1]!, propertyType, marla };
}

function toSizeSlug(marla: number): string {
  return marla === 20 ? '1kanal' : `${marla}marla`;
}

function findSizeEntry(cityData: any, marla: number, purposes: string[]) {
  const slug = toSizeSlug(marla);
  for (const p of purposes) {
    const entry = cityData?.sizeContents?.find(
      (s: any) => s.size === slug && s.purpose === p
    );
    if (entry) return entry;
  }
  return null;
}

// 🆕 Area ke sizeContents mein se match dhoondhna
function findAreaSizeEntry(areaData: any, marla: number, purposes: string[]) {
  const slug = toSizeSlug(marla);
  for (const p of purposes) {
    const entry = areaData?.sizeContents?.find(
      (s: any) => s.size === slug && s.purpose === p
    );
    if (entry) return entry;
  }
  return null;
}

/** "10 Marla" / "1 Kanal" */
const sizeLabel = (marla: number) => (marla >= 20 && marla % 20 === 0 ? `${marla / 20} Kanal` : `${marla} Marla`);

/**
 * The SEO words for a page, built from what it is (city / area / type / size):
 *   Houses for Rent in Faisalabad · 10 Marla Houses for Rent in DHA Phase 5, Lahore
 * `h1` is the visible heading and the title (never with the site name). Text saved in the
 * dashboard (city / area SEO, type and size content) wins over these.
 */
function archiveWords(r: Awaited<ReturnType<typeof resolve>>) {
  const cityName = r.cityData ? toTitleCase(r.cityData.name) : r.citySlug ? toTitleCase(r.citySlug) : '';
  const areaName = r.areaData ? toTitleCase(r.areaData.name) : '';
  const loc = areaName ? `${areaName}, ${cityName}` : cityName || 'Pakistan';
  const size = r.marla ? `${sizeLabel(r.marla)} ` : '';
  const what = r.propertyType
    ? pluralType(r.propertyType)
    : areaName ? 'Houses, Portions & Flats' : r.marla ? 'Houses & Portions' : 'Houses, Portions, Flats & Rooms';
  const h1 = `${size}${what} for Rent in ${loc}`;
  const lower = what.toLowerCase();
  let description = r.propertyType
    ? `${size}${lower} for rent in ${loc}: compare monthly rents by area and size, see real photos and call or WhatsApp the owner or dealer directly.`
    : loc === 'Pakistan'
      ? 'Every rental in one place: houses, upper and lower portions, flats, rooms, hostels, shops and offices for rent across Pakistan. Contact owners and dealers directly.'
      : `${size}${lower}, rooms, shops and offices for rent in ${loc}. Compare monthly rents by area and size, see photos and contact owners directly.`;
  description = description.charAt(0).toUpperCase() + description.slice(1);
  return { h1, title: h1, description: description.length > 160 ? `${description.slice(0, 157).replace(/\s+\S*$/, '')}…` : description, cityName, areaName };
}

function meta(rawTitle: string, rawDescription: string | undefined, canonical: string, image?: string, noindex = false): Metadata {
  // Saved descriptions can run long; search results show about 160 characters.
  const description = rawDescription && rawDescription.length > 160 ? `${rawDescription.slice(0, 157).replace(/[\s,;:—-]+\S*$/, '')}…` : rawDescription;
  // Titles saved in the dashboard may still end in "| Rent Ghar": the site name never goes in a title.
  const title = stripBrand(rawTitle);
  const picture = image || ogImage(title, 'Monthly rent, photos and the owner\'s number');
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: 'website', siteName: 'Rent Ghar', locale: 'en_PK', images: [picture] },
    twitter: { card: 'summary_large_image', title, description, images: [picture] },
    robots: noindex ? NOINDEX : INDEX,
  };
}

/** Singular search keyword per type: people search "upper portion for rent in johar town". */
const KEYWORD: Record<string, string> = {
  house: 'House', 'upper-portion': 'Upper Portion', 'lower-portion': 'Lower Portion', flat: 'Flat', apartment: 'Apartment',
  room: 'Room', hostel: 'Hostel', shop: 'Shop', office: 'Office', warehouse: 'Warehouse', commercial: 'Commercial Space',
};
/** Short plural for counts in a title: "120 Portions", "45 Flats". */
const COUNT_WORD: Record<string, string> = {
  house: 'Houses', 'upper-portion': 'Portions', 'lower-portion': 'Portions', flat: 'Flats', apartment: 'Apartments',
  room: 'Rooms', hostel: 'Hostels', shop: 'Shops', office: 'Offices', warehouse: 'Warehouses', commercial: 'Spaces',
};

/** Rs 45,000 · Rs 1.2 Lakh — the way rents are said here. */
const rentLabel = (n: number) =>
  n >= 100000 ? `Rs ${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1).replace(/\.0$/, '')} Lakh` : `Rs ${n.toLocaleString('en-PK')}`;
const fit = (options: Array<string | false | undefined | null>, max: number) =>
  (options.filter(Boolean) as string[]).find((o) => o.length <= max) ?? (options.filter(Boolean) as string[]).pop()!.slice(0, max);
const listAnd = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} & ${xs[xs.length - 1]}`);

/*
 * Text saved in the dashboard (city, area, type and size SEO) always wins,
 * exactly as typed — a build or a restart never replaces it. The generator's
 * old placeholders were cleared once by the setup job seo-meta-v2.
 */
const own = (title?: string, description?: string) => ({ title: title?.trim() || '', description: description?.trim() || '' });

/**
 * Keyword-led title and description for an archive page, from what it is and
 * what it holds right now:
 *   House for Rent in Lahore – 1,240 Houses, Portions & Flats
 *   Upper Portion for Rent in Johar Town Lahore – 32 Portions from Rs 35,000
 *   5 Marla House for Rent in Lahore from Rs 40,000/Month
 * Titles stay within 60 characters and never carry the site name;
 * descriptions within 158, naming the busiest areas on city pages.
 */
function seoWords(r: Awaited<ReturnType<typeof resolve>>, stats: ArchiveStats | null) {
  const city = r.cityData ? toTitleCase(r.cityData.name) : r.citySlug ? toTitleCase(r.citySlug) : '';
  const area = r.areaData ? toTitleCase(r.areaData.name) : '';
  const titleLoc = area ? (city && !area.toLowerCase().includes(city.toLowerCase()) ? `${area} ${city}` : area) : city || 'Pakistan';
  const textLoc = area ? (city && !area.toLowerCase().includes(city.toLowerCase()) ? `${area}, ${city}` : area) : city || 'Pakistan';
  const type = r.propertyType?.toLowerCase() || '';
  const size = r.marla ? `${sizeLabel(r.marla)} ` : '';
  const kw = `${size}${KEYWORD[type] ?? 'House'} for Rent in ${titleLoc}`;
  const n = stats?.total ?? 0;
  const count = n.toLocaleString('en-PK');
  const min = stats?.minPrice && stats.minPrice >= 1000 ? rentLabel(stats.minPrice) : '';
  const many = (w: string) => (n === 1 ? w.replace(/s$/, '').replace(/Portions/, 'Portion') : w);

  const title = type
    ? fit([
        n > 0 && min && `${kw} – ${count} ${many(COUNT_WORD[type] ?? 'Listings')} from ${min}`,
        min && `${kw} from ${min}/Month`,
        min && `${kw} from ${min}`,
        n > 0 && `${kw} – ${count} ${many(COUNT_WORD[type] ?? 'Listings')}`,
        `${kw} – Monthly Rent & Photos`,
        kw,
      ], 60)
    : fit([
        n > 0 && !area && !size && `${kw} – ${count} ${many('Houses')}, Portions & Flats`,
        n > 0 && `${kw} – ${count} ${many('Houses')} & Portions`,
        n > 0 && min && `${kw} – ${count} ${many('Rentals')} from ${min}`,
        n > 0 && `${kw} – ${count} ${many('Rentals')}`,
        `${kw} – Portions, Flats & Rooms`,
        kw,
      ], 60);

  const plural = type ? (PLURAL[type] ?? `${typeTitle(type)}s`).toLowerCase() : 'houses, portions, flats and rooms';
  const single = type ? (KEYWORD[type] ?? 'property').toLowerCase() : 'rental';
  const sized = size ? `${size.trim().toLowerCase()} ` : '';
  // "40 houses", "1 house", "11 listings of 5 marla houses".
  const what = n === 1 ? `1 ${sized}${single}` : sized ? `${count} ${sized}${type ? plural : 'houses and portions'}` : `${count} ${plural}`;
  const from = min ? ` from ${min} a month` : '';
  const top = !area ? (stats?.areas ?? []).map((a) => toTitleCase(a.name)).slice(0, 3) : [];
  const areas = top.length >= 2 ? `Top areas: ${listAnd(top)}. ` : '';
  // Size pages lead with the size: "5 marla houses for rent in Lahore: 11 listings from Rs 80,000 a month."
  const lead = sized && n > 1
    ? `${sized}${type ? plural : 'houses and portions'} for rent in ${textLoc}: ${count} listings${from}.`
    : `${what} for rent in ${textLoc}${from}.`;
  const description = n > 0
    ? fit([
        `Find ${lead} ${areas}See real photos and call owners or dealers directly — no fee.`,
        `Find ${lead} ${areas}See photos and call owners directly.`,
        `${lead} ${areas}Call owners directly.`,
        `Find ${lead} See real photos and call owners or dealers directly — no fee.`,
        `${lead} See photos and call owners directly.`,
      ], 158)
    : fit([
        `Looking for a ${sized}${single === 'rental' ? 'house' : single} to rent in ${textLoc}? Browse ${sized}${plural} with monthly rent, size and real photos, and call owners or dealers directly.`,
        `${sized}${plural} for rent in ${textLoc}: monthly rent, size and photos — call owners or dealers directly.`,
      ], 158);
  return { title, description: description.charAt(0).toUpperCase() + description.slice(1) };
}

/**
 * Property types (and sizes) are filters on the city or area page, not pages
 * of their own: /properties/rent/quetta/lower-portion keeps working, but its
 * canonical is /properties/rent/quetta, and only main pages are in the sitemap.
 */
function mainPath(segments: string[], r: Awaited<ReturnType<typeof resolve>>) {
  const rest = segments.filter((s) => !isSizeSegment(s));
  if (r.areaData && rest[1]) return `/properties/rent/${rest[0]}/${r.areaData.__mergedFrom && r.areaData.areaSlug ? r.areaData.areaSlug : rest[1]}`;
  if (r.cityData && rest[0]) return `/properties/rent/${rest[0]}`;
  return '/properties/rent';
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { segments = [] } = await params;
  // Redirected by the page itself; nothing to describe.
  if (typeRedirect(segments)) return { robots: NOINDEX };
  const r = await resolve(segments);
  const { cityData, areaData, propertyType, marla } = r;
  const stats = await getArchiveStats({
    cityId: cityData?._id,
    cityName: r.citySlug || undefined,
    areaId: areaData?._id,
    type: propertyType,
    marla,
  });
  // The page's heading carries every keyword: "Houses, Portions, Flats & Rooms for Rent in Quetta - Starts from Rs 15,000".
  const h1 = archiveWords(r).h1;
  const min = stats?.minPrice && stats.minPrice >= 1000 ? stats.minPrice : 0;
  const auto = { title: min ? `${h1} - Starts from Rs ${min.toLocaleString('en-PK')}` : h1, description: seoWords(r, stats).description };
  const image = cityData?.thumbnail || cityData?.image || undefined;
  // An empty list is thin content: out of the index until it has rentals. Unknown (API down) stays indexed.
  const empty = stats !== null && stats.total === 0 && segments.length > 0;
  const canonical = mainPath(segments, r);
  const page = (o: { title: string; description: string }) => meta(o.title || auto.title, o.description || auto.description, canonical, image, empty);

  if (areaData) {
    if (marla) {
      const e = findAreaSizeEntry(areaData, marla, ['rent', 'all']);
      return page(own(e?.metaTitle, e?.metaDescription));
    }
    // The area's own SEO is for the plain area page; its type filters get their own words.
    return page(propertyType ? own() : own(areaData.rentMetaTitle, areaData.rentMetaDescription));
  }

  if (cityData) {
    if (marla && propertyType) {
      const e = findSizeEntry(cityData, marla, ['rent', 'all']);
      return page(own(e?.metaTitle, e?.metaDescription));
    }
    if (propertyType) {
      const tc = cityData?.typeContents?.find(
        (t: any) => t.propertyType.toLowerCase() === propertyType.toLowerCase() && (t.purpose === 'rent' || t.purpose === 'all'),
      );
      return page(own(tc?.metaTitle, tc?.metaDescription));
    }
    if (marla) return page(own());
    return page(own(cityData.rentMetaTitle, cityData.rentMetaDescription));
  }

  return page(own());
}

/**
 * Property types are filters, not pages: /properties/rent/quetta/lower-portion
 * (and /properties/rent/house, /lahore/johar-town/house, /lahore/house/5marla)
 * redirect permanently to the city / area page with ?type=…, so links and
 * rankings the old addresses earned carry over to the main page.
 */
function typeRedirect(segments: string[]): string | null {
  const size = segments.find(isSizeSegment);
  const rest = segments.filter((s) => !isSizeSegment(s));
  const at = rest.findIndex((s, i) => i <= 2 && KNOWN_TYPES.includes(s.toLowerCase()));
  if (at === -1) return null;
  const type = rest[at]!.toLowerCase();
  const main = rest.slice(0, at);
  return `/properties/rent${main.length ? `/${main.join('/')}` : ''}${size ? `/${size}` : ''}?type=${type}`;
}

export default async function RentPage({ params }: PageProps) {
  const { segments = [] } = await params;
  const moved = typeRedirect(segments);
  if (moved) permanentRedirect(moved);
  const { cityData, citySlug, areaData, areaSlug, propertyType, marla } = await resolve(segments);
  // An area segment that is not an area (unknown, or a hidden empty one) is a real 404, not an empty page.
  if (cityData && areaSlug && !areaData) notFound();

  const listingType = propertyType || 'all';
  const areaId      = areaData?._id;
  const cityName    = cityData ? toTitleCase(cityData.name) : '';

  const specificContent = propertyType && cityData && !areaData
    ? cityData?.typeContents?.find(
        (tc: any) => tc.propertyType.toLowerCase() === propertyType.toLowerCase() &&
          (tc.purpose === 'rent' || tc.purpose === 'all')
      ) || null
    : null;

  const sizeEntry = marla && propertyType && cityData && !areaData
    ? findSizeEntry(cityData, marla, ['rent', 'all'])
    : null;

  // 🆕 area + marla size content (highest priority)
  const areaSizeEntry = marla && areaData
    ? findAreaSizeEntry(areaData, marla, ['rent', 'all'])
    : null;

  const richDescription = areaSizeEntry?.content?.trim()
    ? areaSizeEntry.content
    : areaData && propertyType
      ? undefined
      : areaData
        ? (areaData.rentContent?.trim() || areaData.description || undefined)
        : sizeEntry?.content?.trim()
          ? sizeEntry.content
          : propertyType
            ? (specificContent?.content?.trim() || undefined)
            : (cityData?.rentContent || undefined);

  const typeName   = propertyType ? pluralType(propertyType) : null;
  const areaName   = areaData ? toTitleCase(areaData.name) : null;
  const pageUrl    = `${BASE_URL}/properties/rent${segments.length ? `/${segments.join('/')}` : ''}`;
  const pageTitle  = archiveWords({ cityData, citySlug, areaData, areaSlug, propertyType, marla }).h1;

  // Page one of the list, rendered with the HTML (see fetchInitialListings).
  const initial = await fetchInitialListings({
    purpose: 'rent',
    cityId: cityData?._id,
    cityName: citySlug || undefined,
    areaId,
    type: listingType,
    marla,
  });
  const schemaProperties = initial.raw.map((p: any) => ({ id: p._id, slug: p.slug, name: p.title }));

  const nonSizeSegs = segments.filter(s => !isSizeSegment(s));
  const crumbs = [
    { name: 'Home', url: `${BASE_URL}/` },
    { name: 'Rentals', url: `${BASE_URL}/properties/rent` },
    ...(cityName ? [{ name: cityName, url: `${BASE_URL}/properties/rent/${citySlug}` }] : []),
    ...(areaName ? [{ name: areaName, url: `${BASE_URL}/properties/rent/${citySlug}/${areaSlug}` }] : []),
    ...(typeName && nonSizeSegs.length > 1 ? [{ name: typeName, url: `${BASE_URL}/properties/rent/${nonSizeSegs.join('/')}` }] : []),
  ];

  const collectionSchema = buildCollectionPageSchema({
    url: pageUrl, title: pageTitle,
    cityName: cityName || 'Pakistan',
    properties: schemaProperties.map((p: any) => ({ title: p.name, url: `${BASE_URL}/properties/${p.slug || p.id}` })),
    totalItems: schemaProperties.length,
    crumbs,
  });

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }} />
      <Suspense fallback={
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      }>
        <PropertiesListing
          purpose="rent"
          initialProperties={initial.properties}
          initialTotalPages={initial.totalPages}
          cityId={cityData?._id}
          city={citySlug}
          type={listingType}
          areaId={areaId}
          areaSlug={areaSlug || undefined}
          useCleanUrls={true}
          richDescription={richDescription}
          initialMarla={marla ?? undefined}
          sidebar={cityData ? (
            <>
              <CityAgenciesBox cityId={cityData?._id} cityName={toTitleCase(cityData.name)} />
            </>
          ) : undefined}
          extras={cityData && !(areaData && areaSlug) ? (
            <>
              <CityExtras citySlug={citySlug} cityId={cityData?._id} cityName={toTitleCase(cityData.name)} />
              {!propertyType && !marla && <CityRentFaq city={cityName} faq={cityRentFaq(cityName, initial.properties)} />}
            </>
          ) : undefined}
          heading={pageTitle}
        />
      </Suspense>
    </>
  );
}