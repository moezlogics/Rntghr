import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model } from 'mongoose';
import { Package } from '@rent-ghar/db/schemas/package.schema';
import { Page } from '@rent-ghar/db/schemas/page.schema';
import { RevalidateService } from '../revalidate/revalidate.service';
import { PLAN_BENEFITS, STATIC_PAGES } from './setup-content';
import { cityRentHtml } from './city-content';
import { RedisCacheService } from '../redis-cache/redis-cache.service';

/** Numbers the import scripts wrote as placeholders (scripts/scrape-and-seed.js). */
const PLACEHOLDER_PHONES = new Set(['03030119992']);

/*
 * One-time data changes that ship with a release and run by themselves after
 * the deploy (`pm2 restart all`), so nothing has to be done by hand on the
 * server. Each job runs once — a document in `datamigrations` records it —
 * in one process only, ~40 s after start. AUTO_SETUP=false switches it off.
 *
 *   plans-v2         the benefits on the five plans (matched by name; prices
 *                    and listing limits untouched)
 *   static-pages-v1  About, Contact, Privacy Policy and Terms as Static Pages
 *                    (only those that do not exist yet)
 *   plans-v3         agent accounts on Agency too (3; Agency Plus 10), and
 *                    more listings and featured slots on both agency plans so
 *                    the agents have room. Numbers only ever go up — an
 *                    admin's higher figure stays — and prices are untouched.
 *                    Free's description now says a listing runs for a month.
 *   plans-v4-profile the public profile page becomes a plan benefit: on for
 *                    paid plans, off for Free (packages that already have the
 *                    switch set are left alone).
 */
@Injectable()
export class SetupService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SetupService.name);

  constructor(
    @InjectConnection() private readonly connection: Connection,
    @InjectModel(Package.name) private readonly packages: Model<Package>,
    @InjectModel(Page.name) private readonly pages: Model<Page>,
    private readonly revalidate: RevalidateService,
    private readonly cache: RedisCacheService,
  ) {}

  onApplicationBootstrap() {
    if ((process.env.AUTO_SETUP ?? 'true').toLowerCase() === 'false') return;
    setTimeout(() => void this.run().catch((e) => this.logger.error(`Setup failed: ${e?.message}`)), 40_000).unref?.();
  }

  private async claim(id: string): Promise<boolean> {
    const col = this.connection.collection('datamigrations');
    try {
      await col.insertOne({ _id: id as any, status: 'running', startedAt: new Date() });
      return true;
    } catch (err: any) {
      if (err?.code !== 11000) throw err;
      const retry = await col.findOneAndUpdate(
        { _id: id as any, $or: [{ status: 'failed' }, { status: 'running', startedAt: { $lt: new Date(Date.now() - 3600_000) } }] },
        { $set: { status: 'running', startedAt: new Date() } },
      );
      return !!retry;
    }
  }

  private async finish(id: string, status: 'done' | 'failed', result: unknown) {
    await this.connection.collection('datamigrations').updateOne({ _id: id as any }, { $set: { status, result, finishedAt: new Date() } });
  }

  private async job(id: string, fn: () => Promise<unknown>) {
    if (!(await this.claim(id))) return;
    try {
      const result = await fn();
      await this.finish(id, 'done', result);
      this.logger.log(`${id}: ${JSON.stringify(result)}`);
    } catch (err: any) {
      await this.finish(id, 'failed', err?.message ?? String(err));
      this.logger.error(`${id} failed: ${err?.message}`);
    }
  }

  private async run() {
    await this.job('plans-v2', () => this.plans());
    await this.job('static-pages-v1', () => this.staticPages());
    await this.job('plans-v3', () => this.plansV3());
    await this.job('plans-v4-profile', () => this.plansProfile());
    await this.job('static-pages-v2', () => this.staticPagesV2());
    await this.job('seo-titles-v1', () => this.brandFreeTitles());
    await this.job('city-content-v1', () => this.cityContent());
    await this.job('seo-meta-v2', () => this.clearGeneratedMeta());
    await this.job('admin-listings-v1', () => this.adminListings());
  }

  /**
   * admin-listings-v1 — the imported listings (and any the admins posted)
   * belong to the site's admin account — the oldest ADMIN, the same one the
   * Listing API posts as — and show that account's phone and WhatsApp
   * instead of the placeholder the import script wrote. Listings that users
   * posted themselves keep their owner and number.
   *
   * The number is the admin's profile phone (Dashboard → Profile); while that
   * is still the import script's placeholder, Settings → General's contact
   * phone. With neither, the job fails and runs again at the next restart.
   * After this, changing the admin's phone updates these listings too
   * (UserService.update).
   */
  private async adminListings() {
    const users = this.connection.collection('users');
    const admins = await users.find({ role: 'ADMIN' }).sort({ createdAt: 1, _id: 1 }).toArray();
    if (!admins.length) throw new Error('No ADMIN account yet');
    const owner: any = admins[0];
    const settings: any = await this.connection.collection('site_settings').findOne({});
    const real = (v: unknown) => {
      const s = typeof v === 'string' ? v.trim() : '';
      return s && !PLACEHOLDER_PHONES.has(s.replace(/[^\d]/g, '').replace(/^92/, '0')) ? s : '';
    };
    const phone = real(owner.phone) || real(settings?.contactPhone);
    if (!phone) {
      throw new Error('The admin account has no real phone number: add it in Dashboard → Profile (or Settings → General), then restart the API');
    }
    const whatsapp = real(owner.whatsappNumber) || (real(owner.phone) ? phone : real(settings?.contactWhatsapp)) || phone;
    const adminIds = admins.flatMap((a: any) => [a._id, String(a._id)]);
    const result = await this.connection.collection('properties').updateMany(
      {
        $or: [
          { owner: { $in: adminIds } },
          { owner: { $exists: false } },
          { owner: null },
          // Imported from another portal or posted through the Listing API.
          { source: { $exists: true, $nin: [null, ''] } },
        ],
      },
      { $set: { owner: owner._id, contactNumber: phone, whatsappNumber: whatsapp } },
    );
    // Keep the admin's own profile in step, so later changes there carry over.
    if (!real(owner.phone)) await users.updateOne({ _id: owner._id }, { $set: { phone } });
    await this.cache.invalidateTags(['properties']).catch(() => undefined);
    void this.revalidate.revalidate({ tags: ['properties'], paths: ['/', '/properties/rent'] });
    return { owner: owner.email, phone, whatsapp, matched: result.matchedCount, updated: result.modifiedCount };
  }

  /**
   * seo-meta-v2 — the meta titles and descriptions the first generator saved
   * on every city and area ("Houses for Rent in Lahore", "… directly on Rent
   * Ghar.") are removed, so each archive page uses its live, keyword-led
   * title and description (count, cheapest rent, busiest areas). Anything an
   * admin wrote in their own words stays.
   */
  private async clearGeneratedMeta() {
    const GENERIC_TITLE = /^(Houses, Portions, Flats & (Shops|Rooms)|Houses, Portions & Flats|Houses|Upper Portions|Lower Portions|Flats|Apartments|Rooms|Hostels|Shops|Offices|Warehouses|Commercial Spaces) for Rent in [^|:–—]+?(\s*[|–—-]\s*Rent\s?Ghar)?$/i;
    const GENERIC_DESCRIPTION = /(directly on Rent Ghar|on Rent Gh?a?r?…$|Direct contact with owners and property dealers on Rent Ghar|compare monthly rents by area and size, see real photos|^Houses, upper and lower portions, flats(,| and) rooms)/i;
    const generic = (k: string, v: unknown) =>
      typeof v === 'string' && v.trim() !== '' && (/Title$/.test(k) ? GENERIC_TITLE.test(v.trim()) : GENERIC_DESCRIPTION.test(v.trim()));
    const counts: Record<string, number> = {};
    for (const name of ['cities', 'areas']) {
      const col = this.connection.collection(name);
      let n = 0;
      const cursor = col.find({}, { projection: { metaTitle: 1, metaDescription: 1, rentMetaTitle: 1, rentMetaDescription: 1, typeContents: 1, sizeContents: 1 } });
      for await (const doc of cursor as any) {
        const set: Record<string, unknown> = {};
        for (const k of ['metaTitle', 'metaDescription', 'rentMetaTitle', 'rentMetaDescription']) if (generic(k, doc[k])) set[k] = '';
        for (const list of ['typeContents', 'sizeContents']) {
          if (!Array.isArray(doc[list])) continue;
          const next = doc[list].map((e: any) => {
            if (!e) return e;
            const c = { ...e };
            if (generic('metaTitle', c.metaTitle)) c.metaTitle = '';
            if (generic('metaDescription', c.metaDescription)) c.metaDescription = '';
            return c;
          });
          if (JSON.stringify(next) !== JSON.stringify(doc[list])) set[list] = next;
        }
        if (Object.keys(set).length) {
          await col.updateOne({ _id: doc._id }, { $set: set });
          n++;
        }
      }
      counts[name] = n;
    }
    void this.revalidate.revalidate({ tags: ['cities', 'areas', 'properties'], paths: ['/properties/rent'] });
    return counts;
  }

  /**
   * static-pages-v2 — the site's own pages: About, Contact, Privacy, Terms,
   * Cookie Policy, Disclaimer, Listing Policy, Refund Policy and Safety Tips.
   * Missing pages are created; pages nobody has edited since they were
   * created (updatedAt equals createdAt) get the new wording.
   */
  private async staticPagesV2() {
    const created: string[] = [];
    const refreshed: string[] = [];
    for (const page of STATIC_PAGES) {
      const existing: any = await this.pages.findOne({ slug: page.slug }).lean().exec();
      if (!existing) {
        await this.pages.create({ ...page, status: 'PUBLISHED' });
        created.push(page.slug);
        continue;
      }
      const untouched = existing.createdAt && existing.updatedAt && Math.abs(new Date(existing.updatedAt).getTime() - new Date(existing.createdAt).getTime()) < 5_000;
      if (untouched) {
        const now = new Date();
        // Straight to the collection, so createdAt and updatedAt stay equal ("never edited").
        await this.pages.collection.updateOne({ _id: existing._id }, { $set: { ...page, status: 'PUBLISHED', createdAt: now, updatedAt: now } });
        refreshed.push(page.slug);
      }
    }
    const slugs = [...created, ...refreshed];
    void this.revalidate.revalidate({ tags: ['pages', ...slugs.map((s) => `page:slug:${s}`)], paths: slugs.map((s) => `/${s}`) });
    return { created, refreshed };
  }

  /**
   * seo-titles-v1 — meta titles saved on cities and areas (city, type and size
   * pages) lose a trailing "| Rent Ghar": the site name never goes in a title.
   */
  private async brandFreeTitles() {
    const strip = (t: unknown) => (typeof t === 'string' ? t.replace(/\s*[|—–-]\s*Rent\s?Ghar(\.pk)?\s*$/i, '').trim() : t);
    const fix = (doc: any) => {
      const set: Record<string, unknown> = {};
      for (const k of ['metaTitle', 'rentMetaTitle', 'saleMetaTitle']) {
        if (typeof doc[k] === 'string' && strip(doc[k]) !== doc[k]) set[k] = strip(doc[k]);
      }
      for (const list of ['typeContents', 'sizeContents']) {
        if (!Array.isArray(doc[list])) continue;
        const next = doc[list].map((e: any) => (e && typeof e.metaTitle === 'string' ? { ...e, metaTitle: strip(e.metaTitle) } : e));
        if (JSON.stringify(next) !== JSON.stringify(doc[list])) set[list] = next;
      }
      return set;
    };
    const counts: Record<string, number> = {};
    for (const name of ['cities', 'areas']) {
      const col = this.connection.collection(name);
      let n = 0;
      for await (const doc of col.find({}, { projection: { metaTitle: 1, rentMetaTitle: 1, saleMetaTitle: 1, typeContents: 1, sizeContents: 1 } })) {
        const set = fix(doc);
        if (Object.keys(set).length) {
          await col.updateOne({ _id: doc._id }, { $set: set });
          n++;
        }
      }
      counts[name] = n;
    }
    void this.revalidate.revalidate({ tags: ['cities', 'areas'], paths: ['/properties/rent'] });
    return counts;
  }

  /**
   * city-content-v1 — the hand-written text under each city's rentals
   * (city-content.ts), where the city has none or still has the first,
   * generic wording. Text an admin wrote is kept.
   */
  private async cityContent() {
    const slug = (s: string) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const generic = (html: string) => {
      const text = String(html || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      return !text || /^(Explore verified rental properties across|Looking for a place to rent in)\b/i.test(text);
    };
    const cities = this.connection.collection('cities');
    const areas = this.connection.collection('areas');
    const all = await cities.find({}, { projection: { name: 1, rentContent: 1 } }).toArray();
    const names = new Map(all.map((c: any) => [slug(c.name), c.name as string]));
    const filled: string[] = [];
    for (const c of all as any[]) {
      if (!generic(c.rentContent)) continue;
      const rows = await areas.find({ city: { $in: [c._id, String(c._id)] } }, { projection: { areaSlug: 1, mergedIntoSlug: 1 } }).toArray();
      const areaSlugs = new Set(rows.filter((r: any) => r.areaSlug && !r.mergedIntoSlug).map((r: any) => String(r.areaSlug)));
      const html = cityRentHtml(c.name, slug(c.name), areaSlugs, names);
      if (!html) continue;
      await cities.updateOne({ _id: c._id }, { $set: { rentContent: html, updatedAt: new Date() } });
      filled.push(c.name);
    }
    void this.revalidate.revalidate({ tags: ['cities'], paths: filled.map((n) => `/properties/rent/${slug(n)}`) });
    return { filled };
  }

  /** The profile page as a plan benefit: on for the paid plans, off for Free — only where nobody has set it yet. */
  private async plansProfile() {
    const set: string[] = [];
    for (const pkg of await this.packages.find({ profilePage: { $exists: false } }).exec()) {
      (pkg as any).profilePage = Number((pkg as any).price ?? 0) > 0;
      await pkg.save();
      set.push(`${pkg.name}: ${(pkg as any).profilePage ? 'on' : 'off'}`);
    }
    void this.revalidate.revalidate({ tags: ['packages', 'agents'], paths: ['/', '/packages'] });
    return { set };
  }

  private async plansV3() {
    const AT_LEAST: Record<string, { teamMembers: number; propertyLimit: number; featuredListings: number }> = {
      agency: { teamMembers: 3, propertyLimit: 80, featuredListings: 15 },
      'agency plus': { teamMembers: 10, propertyLimit: 200, featuredListings: 40 },
    };
    const updated: string[] = [];
    for (const pkg of await this.packages.find().exec()) {
      const key = String(pkg.name).trim().toLowerCase();
      const p: any = pkg;
      const target = AT_LEAST[key];
      if (target) {
        for (const [k, v] of Object.entries(target)) p[k] = Math.max(Number(p[k] ?? 0), v);
        // The built-in wording only — an admin's own description stays.
        if (key === 'agency' && p.description === 'For established agencies that want to stand out.') p.description = 'For established agencies with a few agents.';
        if (key === 'agency plus' && p.description === 'For agencies with a team of agents.') p.description = 'For bigger agencies with a team of agents.';
        await pkg.save();
        updated.push(pkg.name);
      } else if ((key === 'free' || Number(p.price ?? 0) <= 0) && /no expiry/i.test(String(p.description ?? ''))) {
        p.description = 'Start listing today — no card needed. Your listing stays live for a month; renew it for free.';
        await pkg.save();
        updated.push(pkg.name);
      }
    }
    void this.revalidate.revalidate({ tags: ['packages'], paths: ['/', '/packages'] });
    return { updated };
  }

  private async plans() {
    const all = await this.packages.find().exec();
    const updated: string[] = [];
    for (const pkg of all) {
      const benefits = PLAN_BENEFITS[String(pkg.name).trim().toLowerCase()];
      if (!benefits) continue;
      Object.assign(pkg, benefits.perks, { features: benefits.features });
      if (benefits.description) pkg.description = benefits.description;
      await pkg.save();
      updated.push(pkg.name);
    }
    void this.revalidate.revalidate({ tags: ['packages'], paths: ['/', '/packages'] });
    return { updated };
  }

  private async staticPages() {
    const created: string[] = [];
    for (const page of STATIC_PAGES) {
      if (await this.pages.exists({ slug: page.slug })) continue;
      await this.pages.create({ ...page, status: 'PUBLISHED' });
      created.push(page.slug);
    }
    void this.revalidate.revalidate({ tags: ['pages', ...created.map((s) => `page:slug:${s}`)], paths: created.map((s) => `/${s}`) });
    return { created };
  }
}

