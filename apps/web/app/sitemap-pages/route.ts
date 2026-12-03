// /sitemap-pages.xml — the site's own pages, then each city's archive page —
// only those with listings. Property types are filters on those pages (their
// URLs canonicalise to the city page), so they are not listed.

import { getSitemapData, sitemapXml, xmlResponse, SITE_URL } from '@/lib/sitemap-data';
import { getDealerCities } from '@/lib/server-api';
import { dealersCityPath, hasDealers } from '@/lib/dealers';

const STATIC_PAGES = [
  { url: '/',                                      priority: '1.0', changefreq: 'daily'   },
  { url: '/about',                                 priority: '0.6', changefreq: 'monthly' },
  { url: '/blog',                                  priority: '0.8', changefreq: 'daily'   },
  { url: '/contact',                               priority: '0.5', changefreq: 'monthly' },
  { url: '/find-property-for-me',                  priority: '0.7', changefreq: 'monthly' },
  { url: '/privacy-policy',                        priority: '0.3', changefreq: 'yearly'  },
  { url: '/terms',                                 priority: '0.3', changefreq: 'yearly'  },
  { url: '/cookie-policy',                         priority: '0.3', changefreq: 'yearly'  },
  { url: '/listing-policy',                        priority: '0.3', changefreq: 'yearly'  },
  { url: '/refund-policy',                         priority: '0.3', changefreq: 'yearly'  },
  { url: '/disclaimer',                            priority: '0.3', changefreq: 'yearly'  },
  { url: '/safety-tips',                           priority: '0.5', changefreq: 'monthly' },
  { url: '/properties/rent',                       priority: '0.9', changefreq: 'daily'   },
  { url: '/packages',                              priority: '0.6', changefreq: 'weekly'  },
];

export async function GET() {
  const today = new Date().toISOString().slice(0, 10);
  const rows: Parameters<typeof sitemapXml>[0] = STATIC_PAGES.map((p) => ({ loc: `${SITE_URL}${p.url}`, lastmod: today, changefreq: p.changefreq, priority: p.priority }));
  try {
    const data = await getSitemapData();
    for (const a of data.archives) {
      // /properties/rent/<city> only; areas are in sitemap-areas.
      if (a.depth !== 3) continue;
      rows.push({ loc: `${SITE_URL}${a.path}`, lastmod: a.lastmod, changefreq: 'daily', priority: '0.8' });
    }
  } catch (err) {
    console.error('[sitemap-pages]', err);
  }
  // Property dealers: the list of cities, and only the cities that have a dealer
  // (no page exists for the others). Refreshed by the API when one joins.
  const dealerCities = (await getDealerCities()).filter(hasDealers);
  for (const c of dealerCities) {
    rows.push({ loc: `${SITE_URL}${dealersCityPath(c.slug)}`, lastmod: today, changefreq: 'daily', priority: '0.7' });
  }
  return xmlResponse(sitemapXml(rows));
}
