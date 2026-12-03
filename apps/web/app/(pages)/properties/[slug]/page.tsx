 import PropertyDetail from '@/components/PropertyDetail';
import Breadcrumbs from '@/components/Breadcrumbs';
import { serverApi, isNotFoundError } from '@/lib/server-api';
import { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { toTitleCase } from '@/lib/utils';
import { buildPropertySchema, buildBreadcrumbSchema } from '@/lib/schema/listing-schema';
import { INDEX, ogImage } from '@/lib/seo/robots';
import { getSiteSettings } from '@/lib/site-settings.server';
import { resolved } from '@/lib/site-settings';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://rentghar.pk';

type PageProps = {
  params: Promise<{ slug: string }>;
};

/*
 * Rendered once, then served from cache and refreshed every 5 minutes — or at
 * once when the listing changes (the API revalidates its tags). Listings are
 * not pre-built at deploy; each one is made on its first visit.
 */
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

const slugify = (s: string) => String(s ?? '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** The listing, or a 404 for a slug that does not exist. An API that is down throws (the cached page stays). */
async function getProperty(slug: string) {
  try {
    const property = await serverApi.getPropertyBySlug(slug);
    if (!property) notFound();
    return property;
  } catch (error) {
    if (isNotFoundError(error)) notFound();
    throw error;
  }
}

const pkr = (n: number) => `Rs ${Math.round(n).toLocaleString('en-PK')}`;
const clipWords = (s: string, n: number) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/[\s,;:—-]+\S*$/, '')}…`);
const TYPE_WORD: Record<string, string> = {
  house: 'house', 'upper-portion': 'upper portion', 'lower-portion': 'lower portion', flat: 'flat', apartment: 'apartment',
  room: 'room', hostel: 'hostel', shop: 'shop', office: 'office', warehouse: 'warehouse', commercial: 'commercial space',
};

/**
 * Title and snippet for one listing, from its facts — never with the site
 * name. "5 Marla House for Rent in Johar Town, Lahore — Rs 65,000/month",
 * shortened step by step to ~60 characters; the snippet leads with beds,
 * size, place and rent, then the owner's own words while they fit.
 */
function listingSeo(p: any): { title: string; description: string } {
  const area = typeof p.area === 'object' ? p.area?.name : '';
  const city = (typeof p.area === 'object' ? p.area?.city?.name : '') || p.city || '';
  const name = String(p.title || '').trim();
  const inName = (x?: string) => !!x && name.toLowerCase().includes(String(x).toLowerCase());
  const place = [area && !inName(area) ? toTitleCase(area) : '', city && !inName(city) ? toTitleCase(city) : ''].filter(Boolean).join(', ');
  const price = Number(p.price) > 0 ? Number(p.price) : 0;
  const base = `${name}${/\brent\b/i.test(name) ? '' : ' for Rent'}`;
  const title =
    [
      price && place && `${base} in ${place} — ${pkr(price)}/month`,
      price && `${base} — ${pkr(price)}/month`,
      price && `${base} — ${pkr(price)}`,
      place && `${base} in ${place}`,
      base,
    ].find((t) => t && t.length <= 62) || clipWords(base, 62);

  const kind = TYPE_WORD[String(p.propertyType || '').toLowerCase()] || 'property';
  const size = p.marla ? `${p.marla >= 20 && p.marla % 20 === 0 ? `${p.marla / 20} kanal` : `${p.marla} marla`} ` : '';
  const beds = Number(p.bedrooms) > 0 && !/shop|office|warehouse|commercial/.test(kind) ? `${p.bedrooms}-bed ` : '';
  const where = [area ? toTitleCase(area) : '', city ? toTitleCase(city) : ''].filter(Boolean).join(', ');
  const lead = `${size}${beds}${kind} for rent${where ? ` in ${where}` : ''}${price ? ` at ${pkr(price)} a month` : ''}.`;
  const facts = lead.charAt(0).toUpperCase() + lead.slice(1);
  const own = String(p.description ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const tail = 'See photos and call or WhatsApp the owner directly.';
  let description = `${facts} ${tail}`;
  if (own && `${facts} ${own}`.length > description.length) description = clipWords(`${facts} ${own}`, 158);
  return { title, description: clipWords(description, 158) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const property = await getProperty(slug);

  const { title, description } = listingSeo(property);
  const imageUrl = property.mainPhotoUrl || ogImage(title, 'Photos, monthly rent and the owner\'s number');

  return {
    title: { absolute: title },
    robots: INDEX,
    description,
    openGraph: {
      title,
      description,
      url: `${BASE_URL}/properties/${property.slug || slug}`,
      images: [{ url: imageUrl }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
    alternates: {
      canonical: `/properties/${property.slug || slug}`,
    },
  };
}

export default async function PropertyDetailPage({ params }: PageProps) {
  const { slug } = await params;

  const property: any = await getProperty(slug);
  // Found through the id at the end of an older title + id address (the title changed): go to the current one.
  if (property?.slug && property.slug !== slug && /[0-9a-f]{24}$/.test(slug)) permanentRedirect(`/properties/${property.slug}`);

  let propertySchema = null;
  let breadcrumbSchema = null;
  let breadcrumbItems: Array<{ name: string; url: string }> = [];

  if (property) {
    const areaObj = typeof property.area === 'object' ? property.area : null;
    const areaName = areaObj?.name;
    const areaSlug = areaObj?.areaSlug;
    const cityName = areaObj?.city?.name || property.city;
    // Cities have no slug field: the archive URLs use the name, lower-cased and hyphenated.
    const citySlug = cityName ? slugify(cityName) : '';
    const purposePath = 'rent';

    propertySchema = buildPropertySchema({
      id: property._id,
      slug: property.slug,
      title: property.title,
      description: property.description,
      propertyType: property.propertyType,
      listingType: 'rent',
      price: property.price,
      location: property.location,
      city: cityName,
      areaName,
      bedrooms: property.bedrooms,
      bathrooms: property.bathrooms,
      areaSize: property.areaSize,
      marla: property.marla,
      mainPhotoUrl: property.mainPhotoUrl,
      additionalPhotosUrls: property.additionalPhotosUrls,
      latitude: property.latitude,
      longitude: property.longitude,
      createdAt: property.createdAt,
      features: property.features,
    }, resolved(await getSiteSettings()).phone);

    const crumbs: Array<{ name: string; url: string }> = [
      { name: 'Home', url: BASE_URL },
      { name: 'Rentals', url: `${BASE_URL}/properties/${purposePath}` },
    ];
    if (citySlug && cityName) {
      crumbs.push({ name: toTitleCase(cityName), url: `${BASE_URL}/properties/${purposePath}/${citySlug}` });
    }
    if (citySlug && areaSlug && areaName) {
      crumbs.push({ name: toTitleCase(areaName), url: `${BASE_URL}/properties/${purposePath}/${citySlug}/${areaSlug}` });
    }
    crumbs.push({ name: property.title, url: `${BASE_URL}/properties/${slug}` });

    breadcrumbSchema = buildBreadcrumbSchema(crumbs);
    breadcrumbItems = crumbs;
  }

  return (
    <>
      {propertySchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(propertySchema) }}
        />
      )}
      {breadcrumbSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
        />
      )}

      {/* Breadcrumbs: sirf desktop pe show karo, mobile pe hidden */}
      {breadcrumbItems.length > 0 && (
        <div className="hidden md:block container mx-auto px-4 pt-3 pb-0">
          <Breadcrumbs items={breadcrumbItems} />
        </div>
      )}

      {/* PropertyDetail apni spacing khud handle karta hai */}
      <PropertyDetail slug={slug} initialProperty={property} />
    </>
  );
}