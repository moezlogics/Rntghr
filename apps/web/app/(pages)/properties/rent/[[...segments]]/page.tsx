 import PropertiesListing from '@/components/PropertiesListing';
import { CityAgenciesBox, CityExtras } from '@/components/archive/ArchiveBoxes';
import CityRentFaq, { cityRentFaq } from '@/components/archive/CityRentFaq';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { serverApi, fetchInitialListings, isNotFoundError } from '@/lib/server-api';
import { toTitleCase } from '@/lib/utils';
import { KNOWN_TYPES, typeTitle } from '@/lib/search';
import { buildCollectionPageSchema } from '@/lib/schema/listing-schema';
import { INDEX, ogImage } from '@/lib/seo/robots';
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

/** Canonical path; a merged duplicate's pages point at the area it was merged into. */
function canonicalPath(segments: string[], areaData: any) {
  const rest = segments.filter(s => !isSizeSegment(s));
  if (areaData?.__mergedFrom && areaData.areaSlug && rest[1]) rest[1] = areaData.areaSlug;
  return rest.join('/');
}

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

function meta(rawTitle: string, rawDescription: string | undefined, canonical: string, image?: string): Metadata {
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
    robots: INDEX,
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { segments = [] } = await params;
  const r = await resolve(segments);
  const { cityData, areaData, propertyType, marla } = r;
  const w = archiveWords(r);
  const image = cityData?.thumbnail || cityData?.image || undefined;

  if (areaData) {
    const canonical = `/properties/rent/${canonicalPath(segments, areaData)}`;
    // Area + size: the size content saved for this area.
    if (marla) {
      const e = findAreaSizeEntry(areaData, marla, ['rent', 'all']);
      if (e?.metaTitle?.trim()) return meta(e.metaTitle.trim(), e.metaDescription?.trim() || w.description, canonical, image);
    }
    // The area's own SEO is for the plain area page; area + type / size pages get their own words.
    if (!propertyType && !marla && areaData.rentMetaTitle?.trim()) {
      return meta(areaData.rentMetaTitle.trim(), areaData.rentMetaDescription?.trim() || w.description, canonical, image);
    }
    return meta(w.title, w.description, canonical, image);
  }

  if (cityData) {
    const canonical = `/properties/rent/${segments.filter(s => !isSizeSegment(s)).join('/')}`;
    if (marla && propertyType) {
      const e = findSizeEntry(cityData, marla, ['rent', 'all']);
      if (e?.metaTitle?.trim()) return meta(e.metaTitle.trim(), e.metaDescription?.trim() || w.description, canonical, image);
      return meta(w.title, w.description, canonical, image);
    }
    if (propertyType) {
      const tc = cityData?.typeContents?.find(
        (t: any) => t.propertyType.toLowerCase() === propertyType.toLowerCase() && (t.purpose === 'rent' || t.purpose === 'all'),
      );
      return meta(tc?.metaTitle?.trim() || w.title, tc?.metaDescription?.trim() || w.description, canonical, image);
    }
    if (marla) return meta(w.title, w.description, canonical, image);
    return meta(cityData.rentMetaTitle?.trim() || w.title, cityData.rentMetaDescription?.trim() || w.description, canonical, image);
  }

  return meta(w.title, w.description, `/properties/rent${segments.length ? `/${segments.join('/')}` : ''}`);
}

export default async function RentPage({ params }: PageProps) {
  const { segments = [] } = await params;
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