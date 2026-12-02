import type { Metadata } from 'next';
import StaticPageView from '@/components/StaticPageView';
import { pageMetadata } from '@/lib/seo/page-seo';
import { getSiteName } from "@/lib/site-settings.server";

/*
 * /contact — the text is edited in Dashboard → Static Pages (slug "contact"), as
 * are its Meta Title and Meta Description; the values here are the fallback.
 */

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteName();
  return pageMetadata('contact', {
    title: 'Contact Us — Help With Listings, Rentals and Dealer Plans',
    description: `Get in touch with ${site} by phone, WhatsApp or email — for listing help, packages for agents, advertising or to report a problem.`,
    path: '/contact',
  });
}

export default function ContactPage() {
  return (
    <StaticPageView
      slug="contact"
      title="Contact us"
      contactFirst
      fallback={<p className="mt-4 text-[15.5px] leading-relaxed text-slate-700">We are happy to help — with posting a property, choosing a package, a problem with a listing, or advertising on the site. Call, WhatsApp or email us using the details on this page.</p>}
    />
  );
}
