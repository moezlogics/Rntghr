import { serverApi, isNotFoundError } from '@/lib/server-api';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';


/* CMS pages: rendered on first visit, then cached; the API revalidates them on edit. */
export const revalidate = 600;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type PageProps = {
  params: Promise<{ slug: string }>
}

import { stripBrand } from '@/lib/seo/page-seo';

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const page = await serverApi.getPageBySlug(slug);

    if (!page) {
      return { title: 'Page Not Found' };
    }

    const title = stripBrand(page.metaTitle || page.title || '');
    const description = page.metaDescription || page.excerpt || `${page.title} — renting in Pakistan.`;

    return {
      title: { absolute: title },
      description,
      openGraph: {
        title,
        description,
        type: 'article',
      },
      alternates: {
        canonical: `/${slug}`,
      },
    };
  } catch (error) {
    return { title: 'Custom Page' };
  }
}

export default async function CustomPage({ params }: PageProps) {
  const { slug } = await params;

  try {
    const page = await serverApi.getPageBySlug(slug);

    if (!page) {
      notFound();
    }

    return (
      <div className="min-h-screen bg-background pt-6 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-4xl font-bold text-foreground mb-8">{page.title}</h1>
          <div
            className="prose prose-lg max-w-none text-muted-foreground leading-relaxed"
            dangerouslySetInnerHTML={{ __html: page.content }}
          />
        </div>
      </div>
    );
  } catch (error) {
    // notFound() above lands here too: let it through. A real 404 from the
    // API is a 404; anything else (API down) is thrown so the cached page stays.
    if (isNotFoundError(error)) notFound();
    throw error;
  }
}
