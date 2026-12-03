// /sitemap-areas.xml — area archive pages (city + area), only those with
// listings. Area + type URLs are filters that canonicalise to the area page. Listing every combination put 15,600 mostly empty
// pages in front of search engines.

import { getSitemapData, sitemapXml, xmlResponse, SITE_URL } from '@/lib/sitemap-data';

const TYPE = /\/(house|upper-portion|lower-portion|flat|apartment|room|hostel|shop|office|warehouse|commercial|plot|land|factory|hotel|restaurant)$/;

export async function GET() {
  const rows: Parameters<typeof sitemapXml>[0] = [];
  try {
    const data = await getSitemapData();
    for (const a of data.archives) {
      const area = a.depth === 4 && !TYPE.test(a.path);
      if (!area) continue;
      rows.push({ loc: `${SITE_URL}${a.path}`, lastmod: a.lastmod, changefreq: 'daily', priority: '0.7' });
    }
  } catch (err) {
    console.error('[sitemap-areas]', err);
  }
  return xmlResponse(sitemapXml(rows));
}
