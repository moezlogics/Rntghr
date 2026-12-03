 'use client'

import { MARLA_TYPES } from '@/lib/search';
import { useState, useMemo, useEffect, useRef, Suspense, Fragment } from 'react';
import { useRouter } from 'next/navigation';
import SearchParamsBridge from '@/components/SearchParamsBridge';
import { SlidersHorizontal, Loader2, MapPin, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import PropertyCard from '@/components/PropertyCard';
import { propertyApi, cityApi } from '@/lib/api';
import { areaApi } from '@/lib/api/area/area.api';
import { mapBackendToFrontendProperty, BackendProperty } from '@/lib/types/property-utils';
import { Property } from '@/lib/data';
import { toast } from 'sonner';
import { cn, toTitleCase } from '@/lib/utils';
import { isReturn, readSnapshot, saveSnapshot } from '@/lib/nav-memory';
import { chipClass } from '@/lib/chip';
import { AdUnitView, AdZone, useAdsAt } from '@/components/ads/AdSlot';
import { useSiteSettings } from '@/components/SiteSettingsProvider';

interface PropertiesListingProps {
  /** Always 'rent' — Rent Ghar lists rentals only. */
  purpose: 'rent';
  city?: string;
  type?: string;
  useCleanUrls?: boolean;
  richDescription?: string;
  areaId?: string;
  areaSlug?: string;
  initialMarla?: number;
  /** Page one, fetched on the server with the same filters (fetchInitialListings). */
  initialProperties?: Property[];
  initialTotalPages?: number;
  /** The city's id, when the server already resolved it — saves waiting for the city list. */
  cityId?: string;
  /** The page's H1 as the server worked it out (area and city names included). */
  heading?: string;
  /** Beside the results on a desktop (under them on a phone): the city's agencies. */
  sidebar?: React.ReactNode;
  /** Under the results, before the page's text: the city's verified agencies. */
  extras?: React.ReactNode;
}

interface AreaOption {
  id: string;
  name: string;
  slug?: string;
  count: number;
}

const SIZE_OPTIONS: { label: string; marlaMin: number; marlaMax: number }[] = [
  { label: '2 Marla',  marlaMin: 2,  marlaMax: 2  },
  { label: '3 Marla',  marlaMin: 3,  marlaMax: 3  },
  { label: '5 Marla',  marlaMin: 5,  marlaMax: 5  },
  { label: '10 Marla', marlaMin: 10, marlaMax: 10 },
  { label: '1 Kanal',  marlaMin: 20, marlaMax: 20 },
];

/** One location in the chips row: its name and how many listings it has. */
function LocationChip({ area, selected, onClick }: { area: AreaOption; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={chipClass(selected)}
    >
      {toTitleCase(area.name)}
      {area.count > 0 && <span className={cn('text-[12px] tabular-nums', selected ? 'opacity-70' : 'text-slate-400')}>{area.count}</span>}
    </button>
  );
}

export default function PropertiesListing({
  purpose,
  city: initialCity = '',
  type: initialType = 'all',
  useCleanUrls = false,
  richDescription,
  areaId: initialAreaId,
  areaSlug: initialAreaSlug,
  initialMarla,
  initialProperties,
  initialTotalPages,
  cityId: initialCityId,
  heading,
  sidebar,
  extras,
}: PropertiesListingProps) {
  const router = useRouter();
  // The query string arrives through <SearchParamsBridge> (rendered below):
  // useSearchParams() here made Next render this whole list in the browser
  // only, so the results pages' HTML was a spinner. Empty until it arrives.
  const [searchParams, setSearchParams] = useState<URLSearchParams>(() => new URLSearchParams());
  const siteSettings = useSiteSettings();
  const { listingsPerPage } = siteSettings;
  // Ads (Settings → Ads): one between every few listings, and one beside them on a desktop.
  const feedUnits = useAdsAt('archive', 'feed');
  const feedAds = feedUnits.length > 0;
  const feedEvery = Math.max(3, siteSettings.adsArchiveEvery || 6);
  const sidebarAd = useAdsAt('archive', 'sidebar').length > 0;

  // Back from a listing: put back everything that was loaded ("show more"
  // pages too), so the page can scroll to where the visitor left it.
  const [restored] = useState<{ properties: Property[]; page: number; totalPages: number } | null>(() =>
    typeof window !== 'undefined' && isReturn() ? readSnapshot('list') : null,
  );
  // While a returned list settles (the query string arrives a moment after
  // mount), keep it: no reset to page one, no fresh request on top of it.
  const restoringUntil = useRef(restored ? Date.now() + 1500 : 0);
  const restoring = () => Date.now() < restoringUntil.current;
  const [properties, setProperties]             = useState<Property[]>(restored?.properties ?? initialProperties ?? []);
  const [allCities, setAllCities]               = useState<any[]>([]);
  const [allPropertyTypes, setAllPropertyTypes] = useState<string[]>([]);
  const [loading, setLoading]                   = useState(!restored && !initialProperties?.length);
  const [error, setError]                       = useState<string | null>(null);
  const [city, setCity]                         = useState(initialCity);
  const [type, setType]                         = useState(initialType);
  const [currentPage, setCurrentPage]           = useState(restored?.page ?? 1);
  const [totalPages, setTotalPages]             = useState(restored?.totalPages ?? initialTotalPages ?? 1);
  const [isFetchingMore, setIsFetchingMore]     = useState(false);
  const [selectedMarla, setSelectedMarla]       = useState<number | null>(initialMarla ?? null);

  const [isLocationPanelOpen, setIsLocationPanelOpen] = useState(false);

  const [mainAreas,        setMainAreas]        = useState<AreaOption[]>([]);
  const [loadingMainAreas, setLoadingMainAreas] = useState(false);
  const [allAreas,         setAllAreas]         = useState<AreaOption[]>([]);
  const [loadingAllAreas,  setLoadingAllAreas]  = useState(false);

  // 🆕 Full area document (with rentContent/sizeContents) for SEO content
  const [areaData, setAreaData] = useState<any>(null);

  const [showAllMainAreas, setShowAllMainAreas] = useState(false);

  const [advancedFilters, setAdvancedFilters] = useState<{
    priceMin?: number; priceMax?: number;
    marlaMin?: number; marlaMax?: number;
    beds?: number;     baths?: number;
  }>(initialMarla ? { marlaMin: initialMarla, marlaMax: initialMarla } : {});

  const cityToSlug = (name: string) =>
    name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  const slugToCity = (slug: string, list: string[]): string | null => {
    const ns = slug.toLowerCase().trim();
    const exact = list.find(c => cityToSlug(c) === ns);
    if (exact) return exact;
    const fl = ns.split('-').map((w: string) => w[0] || '').join('');
    const abbr = list.find(c => c.toLowerCase().split(/\s+/).map((w: string) => w[0] || '').join('') === fl);
    if (abbr) return abbr;
    return list.find(c => cityToSlug(c).startsWith(ns) || ns.startsWith(cityToSlug(c).substring(0, 3))) || null;
  };

  const cities = useMemo(() => {
    if (allCities?.length) return allCities.map(c => c.name).sort();
    return Array.from(new Set(
      properties.map((p: Property) => p.city).filter((c): c is string => !!c)
    )).sort();
  }, [properties, allCities]);

  const matchedCity = useMemo(() => {
    if (!city) return '';
    if (!cities.length) return city;
    if (cities.includes(city)) return city;
    return cities.find(c => c.toLowerCase() === city.toLowerCase()) || slugToCity(city, cities) || city;
  }, [city, cities]);

  const propertyTypes = useMemo(() => {
    if (allPropertyTypes?.length)
      return allPropertyTypes.map(t => t.charAt(0).toUpperCase() + t.slice(1)).sort();
    const valid: Property['type'][] = ['House','Upper Portion','Lower Portion','Flat','Apartment','Room','Hostel','Shop','Office','Warehouse','Commercial'];
    return Array.from(new Set(
      properties.map((p: Property) => p.type).filter((t): t is Property['type'] => valid.includes(t))
    )).sort();
  }, [properties, allPropertyTypes]);

  const typeLabel = (t: string) => {
    const map: Record<string, string> = {
      House: 'Houses', Apartment: 'Apartments', Flat: 'Flats',
      Room: 'Rooms', Hostel: 'Hostels', Shop: 'Shops', Office: 'Offices',
      Warehouse: 'Warehouses', Commercial: 'Commercial',
      'Upper-portion': 'Upper Portions', 'Lower-portion': 'Lower Portions',
      'Upper Portion': 'Upper Portions', 'Lower Portion': 'Lower Portions',
    };
    return map[t] || `${t}s`;
  };

  const buildCleanUrl = (opts: {
    purposeOverride?: string;
    cityOverride?: string;
    typeOverride?: string;
    areaSlugOverride?: string | null;
    marlaOverride?: number | null;
  }) => {
    const pp    = opts.purposeOverride ?? 'rent';
    const cs    = opts.cityOverride !== undefined
      ? (opts.cityOverride ? cityToSlug(opts.cityOverride) : '')
      : (matchedCity ? cityToSlug(matchedCity) : '');
    const aSlug = opts.areaSlugOverride !== undefined ? opts.areaSlugOverride : (initialAreaSlug || null);
    const t     = opts.typeOverride !== undefined ? opts.typeOverride : type;
    const marla = opts.marlaOverride !== undefined ? opts.marlaOverride : selectedMarla;

    // The type is a filter on the page, not part of its address.
    const tQuery    = t && t !== 'all' ? `?type=${t.toLowerCase()}` : '';
    const marlaSlug = marla ? `/${marla}marla` : '';
    const areaPath  = aSlug ? `/${aSlug}` : '';

    if (!cs) {
      return `/properties/${pp}${marlaSlug}${tQuery}`;
    }
    return `/properties/${pp}/${cs}${areaPath}${marlaSlug}${tQuery}`;
  };

  const handleMarlaClick = (marla: number) => {
    const isDeselecting = selectedMarla === marla;
    const newMarla = isDeselecting ? null : marla;

    if (newMarla === 20) {
      const pp    = 'rent';
      const cs    = matchedCity ? `/${cityToSlug(matchedCity)}` : '';
      const tQuery = type && type !== 'all' ? `?type=${type.toLowerCase()}` : '';
      router.push(`/properties/${pp}${cs}/1kanal${tQuery}`);
    } else if (useCleanUrls) {
      router.push(buildCleanUrl({ marlaOverride: newMarla }));
    } else {
      const params = new URLSearchParams(searchParams.toString());
      if (newMarla) {
        params.set('marlaMin', newMarla.toString());
        params.set('marlaMax', newMarla.toString());
      } else {
        params.delete('marlaMin');
        params.delete('marlaMax');
      }
      const qs = params.toString();
      router.push(qs ? `${window.location.pathname}?${qs}` : window.location.pathname);
    }
  };

  useEffect(() => {
    if (!MARLA_TYPES.includes(type.toLowerCase())) {
      setSelectedMarla(null);
    }
  }, [type]);

  /*
   * Price, a size range, beds and baths come from the address (the search
   * panel above the results puts them there); a size in the path is the
   * default for the size range.
   */
  const filterKey = ['priceMin', 'priceMax', 'marlaMin', 'marlaMax', 'beds', 'baths'].map((k) => searchParams.get(k) ?? '').join('|');
  useEffect(() => {
    const n = (k: string) => {
      const v = Number(searchParams.get(k));
      return v > 0 ? v : undefined;
    };
    setSelectedMarla(initialMarla ?? null);
    setAdvancedFilters({
      priceMin: n('priceMin'),
      priceMax: n('priceMax'),
      marlaMin: n('marlaMin') ?? initialMarla ?? undefined,
      marlaMax: n('marlaMax') ?? initialMarla ?? undefined,
      beds: n('beds'),
      baths: n('baths'),
    });
    if (!restoring()) setCurrentPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMarla, filterKey]);

  /*
   * Every area in the country is only needed by the location panel when no
   * city is chosen — so it is fetched when it opens, not on every results page.
   */
  const needAllAreas = !matchedCity && isLocationPanelOpen;
  const allAreasRequested = useRef(false);
  useEffect(() => {
    if (!needAllAreas || allAreasRequested.current) return;
    allAreasRequested.current = true;
    (async () => {
      setLoadingAllAreas(true);
      try {
        const data = await areaApi.getNames();
        if (Array.isArray(data)) {
          setAllAreas(data.map((a: any) => ({
            id: a._id, name: a.name, slug: a.areaSlug || a.slug || '', count: a.count || 0,
          })));
        }
      } catch { setAllAreas([]); allAreasRequested.current = false; }
      finally { setLoadingAllAreas(false); }
    })();
  }, [needAllAreas]);

  // 🆕 Fetch full Area document (so we get rentContent/description/sizeContents)
  useEffect(() => {
    // The server already worked out the page's SEO text; only fetch the area
    // document when it did not.
    if (richDescription || (!initialAreaId && !initialAreaSlug)) { setAreaData(null); return; }
    (async () => {
      try {
        let data: any = null;
        if (initialAreaId) {
          data = await areaApi.getById(initialAreaId);
        } else if (initialAreaSlug) {
          // (No fallback to downloading every area — that was ~175 KB and
          // several seconds on every area page whose slug lookup missed.)
          data = await areaApi.getByName(initialAreaSlug).catch(() => null);
        }
        setAreaData(data || null);
      } catch {
        setAreaData(null);
      }
    })();
  }, [initialAreaId, initialAreaSlug]);

  useEffect(() => {
    if (!matchedCity) { setMainAreas([]); return; }
    setLoadingMainAreas(true);
    (async () => {
      try {
        const pt = 'rent';
        const data = await propertyApi.getLocationStats(matchedCity, pt);
        if (data?.locations) {
          const rows: AreaOption[] = data.locations.map((l: any) => ({
            id: String(l.id), name: l.name, slug: l.slug, count: l.count,
          }));
          setMainAreas(rows);
        } else { setMainAreas([]); }
      } catch { setMainAreas([]); }
      finally { setLoadingMainAreas(false); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchedCity, purpose]);

  /*
   * Cities and types fill the dropdowns and the SEO text. They used to be
   * fetched in front of every properties request — and the city list arriving
   * changed `matchedCity`, which fired the properties request a second time.
   * Now they load once, alongside, and never hold the list up.
   */
  useEffect(() => {
    let cancelled = false;
    Promise.all([cityApi.getNames(), propertyApi.getTypes()])
      .then(([citiesRes, typesRes]) => {
        if (cancelled) return;
        setAllCities(citiesRes);
        setAllPropertyTypes(typesRes);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  /*
   * Everything the list request depends on, as one string. Effects keyed on
   * objects re-ran whenever a parent re-created them; a string only changes
   * when a filter really does.
   */
  const searchTerm = searchParams.get('search') || '';
  const queryAreaId = searchParams.get('areaId') || initialAreaId || '';
  const fetchKey = JSON.stringify({
    cityId: initialCityId || '', city, queryAreaId, searchTerm, purpose, type,
    f: advancedFilters, page: currentPage,
  });

  /*
   * The server already rendered page one for the URL's own filters. Skip that
   * one request; anything the visitor changes afterwards fetches as normal.
   */
  const serverKey = useRef<string | null>(
    restored ? fetchKey : initialProperties?.length && !searchTerm && !searchParams.get('areaId') && !searchParams.get('type') && !filterKey.replace(/\|/g, '') ? fetchKey : null,
  );

  useEffect(() => {
    if (serverKey.current === fetchKey) return;
    if (restoring()) {
      serverKey.current = fetchKey;
      return;
    }
    serverKey.current = null;

    let cancelled = false;
    (async () => {
      try {
        if (currentPage === 1) setLoading(true); else setIsFetchingMore(true);
        setError(null);
        const response = await propertyApi.getAll({
          cityId:   initialCityId || undefined,
          cityName: city || undefined,
          areaId:   queryAreaId || undefined,
          search:   searchTerm || undefined,
          priceMin: advancedFilters.priceMin,
          priceMax: advancedFilters.priceMax,
          marlaMin: advancedFilters.marlaMin,
          marlaMax: advancedFilters.marlaMax,
          beds:     advancedFilters.beds,
          baths:    advancedFilters.baths,
          type:     type !== 'all' ? type : undefined,
          purpose:  'rent',
          page:     currentPage,
          limit:    listingsPerPage || 12,
        });
        if (cancelled) return;
        let props: BackendProperty[] = [];
        let pages = 1;
        if (Array.isArray(response))   { props = response; }
        else if (response?.properties) { props = response.properties; pages = response.totalPages || 1; }
        const transformed = props.map(mapBackendToFrontendProperty);
        if (currentPage === 1) setProperties(transformed);
        else setProperties(prev => [...prev, ...transformed]);
        setTotalPages(pages);
      } catch (err: any) {
        if (cancelled) return;
        const msg = err.response?.data?.message || err.message || 'Failed to load data';
        setError(msg);
        toast.error('Error', { description: msg });
      } finally {
        if (!cancelled) {
          setLoading(false);
          setIsFetchingMore(false);
        }
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchKey]);

  // A return the first render did not see in time: put the list back now.
  const checkedReturn = useRef(!!restored);
  useEffect(() => {
    if (checkedReturn.current) return;
    checkedReturn.current = true;
    if (!isReturn()) return;
    const snap = readSnapshot<{ properties: Property[]; page: number; totalPages: number }>('list');
    if (!snap || snap.properties.length <= properties.length) return;
    // After this render, so the list request for page one is not repeated on top.
    requestAnimationFrame(() => {
      restoringUntil.current = Date.now() + 1500;
      serverKey.current = JSON.stringify({
        cityId: initialCityId || '', city, queryAreaId, searchTerm, purpose, type,
        f: advancedFilters, page: snap.page,
      });
      setProperties(snap.properties);
      setTotalPages(snap.totalPages);
      setCurrentPage(snap.page);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Remember what is loaded for this URL, for a return by "back".
  useEffect(() => {
    if (!checkedReturn.current || loading || isFetchingMore || !properties.length) return;
    saveSnapshot('list', { properties: properties.slice(0, 240), page: currentPage, totalPages });
  }, [properties, currentPage, totalPages, loading, isFetchingMore]);

  // 🆕 SEO content now checks Area first (sizeContents → rentContent → description),
  // then falls back to City-level content if no area match is found.
  const effectiveRichDescription = useMemo(() => {
    if (richDescription) return richDescription;

    const purposeKey = 'rent';

    // 1) Area-level content (when an area is selected)
    if (areaData) {
      if (initialMarla && areaData.sizeContents?.length) {
        const marlaKey = initialMarla === 20 ? '1kanal' : `${initialMarla}marla`;
        const match = areaData.sizeContents.find(
          (s: any) => s.size === marlaKey && (s.purpose === purposeKey || s.purpose === 'all')
        );
        if (match?.content) return match.content;
      }

      if (areaData.rentContent) return areaData.rentContent;
      if (areaData.description) return areaData.description;
    }

    // 2) City-level content (fallback)
    if (!matchedCity || !allCities.length) return undefined;

    const cityData = allCities.find(c => c.name.toLowerCase() === matchedCity.toLowerCase());
    if (!cityData) return undefined;

    if (initialMarla && cityData.sizeContents?.length) {
      const marlaKey = initialMarla === 20 ? '1kanal' : `${initialMarla}marla`;
      const match = cityData.sizeContents.find(
        (s: any) =>
          s.size === marlaKey &&
          (s.purpose === purposeKey || s.purpose === 'all')
      );
      if (match?.content) return match.content;
    }

    if (type && type !== 'all' && cityData.typeContents?.length) {
      const match = cityData.typeContents.find(
        (t: any) =>
          t.propertyType?.toLowerCase() === type.toLowerCase() &&
          (t.purpose === purposeKey || t.purpose === 'all')
      );
      if (match?.content) return match.content;
    }

    // Only skip City's general rent/description when an area is selected
    // but areaData itself produced nothing above — we still want a fallback,
    // so we no longer hard-return undefined here.
    if (cityData.rentContent) return cityData.rentContent;

    return cityData.description || undefined;
  }, [richDescription, matchedCity, allCities, purpose, type, initialAreaId, initialAreaSlug, initialMarla, areaData]);

  // A new URL means new filters: start again from page one. Skipped on the
  // first render, where it used to throw away the list the server sent.
  const routeKey = `${initialCity}|${initialType}|${purpose}|${searchParams.toString()}|${initialAreaId}|${initialAreaSlug}`;
  const lastRouteKey = useRef(routeKey);
  useEffect(() => {
    if (lastRouteKey.current === routeKey) return;
    lastRouteKey.current = routeKey;
    setCity(initialCity);
    // Types are filters (?type=) on the city / area page; an old type URL is redirected there.
    setType(initialType !== 'all' ? initialType : (searchParams.get('type')?.toLowerCase() || 'all'));
    if (!restoring()) setCurrentPage(1);
    setIsLocationPanelOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeKey]);

  const currentAreaId = useMemo(
    () => searchParams.get('areaId') || initialAreaId || '',
    [searchParams, initialAreaId]
  );

  const updateFilters = (
    newCity: string, newType: string,
    newPurpose?: 'rent', forceCleanUrl = false
  ) => {
    const cp  = newPurpose || purpose;
    const use = forceCleanUrl || useCleanUrls;
    const params = new URLSearchParams(searchParams.toString());
    if (use) {
      params.delete('city'); params.delete('type'); params.delete('purpose');
      const pp     = 'rent';
      const cSlug  = newCity ? cityToSlug(newCity) : '';
      if (newType && newType !== 'all') params.set('type', newType.toLowerCase());
      const suffix = params.toString() ? `?${params.toString()}` : '';
      router.push(cSlug
        ? `/properties/${pp}/${cSlug}${suffix}`
        : `/properties/${pp}${suffix}`);
    } else {
      params.delete('purpose');
      if (newCity) params.set('city', newCity);    else params.delete('city');
      if (newType && newType !== 'all') params.set('type', newType); else params.delete('type');
      const qs = params.toString();
      router.push(qs ? `/properties/rent?${qs}` : '/properties/rent');
    }
  };

  const navigateType = (t: string) => {
    setIsLocationPanelOpen(false);
    const supportsMarla = MARLA_TYPES.includes(t);
    const marlaToKeep  = supportsMarla ? selectedMarla : null;

    if (useCleanUrls) {
      router.push(buildCleanUrl({ typeOverride: t, marlaOverride: marlaToKeep }));
    } else {
      const params = new URLSearchParams(searchParams.toString());
      if (t === 'all') params.delete('type'); else params.set('type', t.toLowerCase());
      const qs = params.toString();
      router.push(qs ? `/properties/rent?${qs}` : '/properties/rent');
    }
  };

  const navigateArea = (area: AreaOption) => {
    setIsLocationPanelOpen(false);
    const params = new URLSearchParams(searchParams.toString());
    const isUnselecting = params.get('areaId') === area.id || initialAreaId === area.id;
    if (useCleanUrls && matchedCity) {
      const pp        = 'rent';
      const cSlug     = cityToSlug(matchedCity);
      const tQuery    = type && type !== 'all' ? `?type=${type.toLowerCase()}` : '';
      const marlaSlug = selectedMarla ? `/${selectedMarla}marla` : '';
      if (isUnselecting) { router.push(`/properties/${pp}/${cSlug}${marlaSlug}${tQuery}`); return; }
      if (area.slug)     { router.push(`/properties/${pp}/${cSlug}/${area.slug}${marlaSlug}${tQuery}`); return; }
    }
    if (isUnselecting) params.delete('areaId'); else params.set('areaId', area.id);
    const qs = params.toString();
    router.push(`${window.location.pathname}${qs ? `?${qs}` : ''}`);
  };

  if (error && !properties.length) return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 pt-10 pb-16">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl font-bold mb-6">
            Properties for Rent
            {matchedCity ? ` in ${toTitleCase(matchedCity)}` : ' in Pakistan'}
          </h1>
          <div className="prose prose-lg max-w-none mb-8">
            <p className="text-lg text-muted-foreground">
              Welcome to Rent Ghar, Pakistan's rentals-only property portal.
              Browse houses, upper and lower portions, flats, rooms, hostels, shops
              and offices for rent across major cities.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 my-8">
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Popular Cities</h2>
              <ul className="space-y-2">
                <li><a href="/properties/rent/lahore" className="text-primary hover:underline">Properties in Lahore</a></li>
                <li><a href="/properties/rent/islamabad" className="text-primary hover:underline">Properties in Islamabad</a></li>
                <li><a href="/properties/rent/karachi" className="text-primary hover:underline">Properties in Karachi</a></li>
                <li><a href="/properties/rent/multan" className="text-primary hover:underline">Properties in Multan</a></li>
                <li><a href="/properties/rent/faisalabad" className="text-primary hover:underline">Properties in Faisalabad</a></li>
              </ul>
            </div>
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Property Types</h2>
              <ul className="space-y-2">
                <li><a href="/properties/rent?type=house" className="text-primary hover:underline">Houses for Rent</a></li>
                <li><a href="/properties/rent?type=upper-portion" className="text-primary hover:underline">Upper Portions for Rent</a></li>
                <li><a href="/properties/rent?type=apartment" className="text-primary hover:underline">Apartments for Rent</a></li>
                <li><a href="/properties/rent?type=room" className="text-primary hover:underline">Rooms for Rent</a></li>
                <li><a href="/properties/rent?type=commercial" className="text-primary hover:underline">Commercial Properties</a></li>
              </ul>
            </div>
            <div className="border rounded-lg p-6">
              <h2 className="text-xl font-semibold mb-4">Quick Links</h2>
              <ul className="space-y-2">
                <li><a href="/properties/rent" className="text-primary hover:underline">All Properties for Rent</a></li>
                <li><a href="/find-property-for-me" className="text-primary hover:underline">Find a Rental for Me</a></li>
                <li><a href="/blog" className="text-primary hover:underline">Renting Guides</a></li>
                <li><a href="/about" className="text-primary hover:underline">About Us</a></li>
                <li><a href="/contact" className="text-primary hover:underline">Contact Us</a></li>
              </ul>
            </div>
          </div>
          <div className="prose max-w-none my-8">
            <h2 className="text-2xl font-bold mb-4">Why Choose Rent Ghar?</h2>
            <ul className="list-disc pl-6 space-y-2 text-muted-foreground">
              <li>Rentals only — no sale listings to scroll past</li>
              <li>Direct contact with property owners and agents</li>
              <li>Advanced search filters by location, price, and size</li>
              <li>Detailed property information with photos and maps</li>
              <li>Free rental listing for landlords and dealers</li>
            </ul>
          </div>
          <div className="mt-12 text-center border-t pt-8">
            <p className="text-sm text-muted-foreground mb-4">
              We're experiencing temporary technical difficulties loading the latest listings.
            </p>
            <Button onClick={() => setCurrentPage(1)} size="lg">
              Refresh Page
            </Button>
          </div>
        </div>
      </div>
    </div>
  );

  const typeTabs = [
    { key: 'all', label: 'All Properties', count: properties.length },
    ...propertyTypes
      .filter(t => t.toLowerCase() !== 'other')
      .map(t => ({
        key: t.toLowerCase().replace(/\s+/g, '-'),
        label: typeLabel(t),
        count: properties.filter(p => p.type?.toLowerCase().replace(/\s+/g, '-') === t.toLowerCase().replace(/\s+/g, '-')).length,
      })),
  ];

  const locationPanelAreas   = matchedCity ? mainAreas : allAreas;
  const locationPanelLoading = matchedCity ? loadingMainAreas : loadingAllAreas;

  const activeTabLabel = typeTabs.find(t =>
    t.key === 'all' ? (type === 'all' || !type) : type.toLowerCase() === t.key
  )?.label || 'Properties';
  const purposeLabel = 'For Rent';
  const locationPanelTitle = [
    'Locations of', activeTabLabel, purposeLabel,
    matchedCity ? `in ${matchedCity}` : '',
  ].filter(Boolean).join(' ');

  /* The city's areas as one row of chips, busiest first. */
  const currentArea = mainAreas.find(a => a.id === currentAreaId || (!!initialAreaSlug && a.slug === initialAreaSlug));
  const sortedAreas = [...mainAreas].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const LOCATION_CHIPS = 10;

  const showMarlaChips = MARLA_TYPES.includes(type.toLowerCase()) || !!(matchedCity);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Suspense fallback={null}>
        <SearchParamsBridge onChange={setSearchParams} />
      </Suspense>

      {/* ── Main listings section ─────────────────────────────────────────── */}
      <section className="flex-1 bg-[var(--app-bg)] pb-5 pt-3 md:py-5">
        <div className="container mx-auto px-3 sm:px-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:gap-6">

            <div className="min-w-0 flex-1 space-y-2.5 sm:space-y-3">

              <h1 className="text-[18px] font-bold leading-tight tracking-tight text-slate-900 sm:text-[24px]">
                {heading && !searchParams.toString() ? heading : <>{type !== 'all'
                  ? (type.toLowerCase() === 'house' ? 'Houses' : typeLabel(type.charAt(0).toUpperCase() + type.slice(1)))
                  : 'Properties'}
                {' for Rent '}
                in {matchedCity || 'Pakistan'}</>}
              </h1>

              {matchedCity && (loadingMainAreas || mainAreas.length > 0) && (
                <div className="hide-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
                  {loadingMainAreas ? (
                    <span className="inline-flex items-center gap-2 text-[13px] text-slate-400">
                      <Loader2 className="h-4 w-4 animate-spin" /> Loading areas…
                    </span>
                  ) : (
                    <>
                      <span className="inline-flex shrink-0 items-center gap-1 pr-1 text-[12px] font-semibold text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-primary" /> Areas
                      </span>
                      {currentArea && (
                        <button onClick={() => navigateArea(currentArea)} className={chipClass(false, 'font-semibold text-primary')}>
                          All of {toTitleCase(matchedCity)}
                        </button>
                      )}
                      {(showAllMainAreas ? sortedAreas : sortedAreas.slice(0, LOCATION_CHIPS)).map(area => (
                        <LocationChip key={area.id} area={area} selected={currentArea?.id === area.id} onClick={() => navigateArea(area)} />
                      ))}
                      {sortedAreas.length > LOCATION_CHIPS && (
                        <button onClick={() => setShowAllMainAreas(v => !v)}
                          className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap px-1.5 text-[12.5px] font-semibold text-primary">
                          {showAllMainAreas ? 'Less' : `+${sortedAreas.length - LOCATION_CHIPS}`}
                          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showAllMainAreas ? 'rotate-180' : ''}`} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              <div className="lg:hidden relative">
                {/*
                  One scrolling row of chips: the property types, then
                  "Locations". It was a wrapped grid of tab labels each with a
                  count in brackets under it — counts of the page loaded so
                  far, not of the search, so "(0)" sat next to types that do
                  have listings.
                */}
                <div className="hide-scrollbar -mx-3 flex items-center gap-1.5 overflow-x-auto px-3">
                  {typeTabs.map(tab => {
                    const isActive = tab.key === 'all'
                      ? (type === 'all' || !type)
                      : type.toLowerCase() === tab.key;
                    return (
                      <button key={tab.key} onClick={() => navigateType(tab.key)}
                        className={chipClass(isActive)}>
                        {tab.key === 'all' ? 'All' : tab.label}
                      </button>
                    );
                  })}
                  {!matchedCity && <button onClick={() => setIsLocationPanelOpen(v => !v)}
                    className={chipClass(isLocationPanelOpen)}>
                    <MapPin className="h-3.5 w-3.5" />
                    {isLocationPanelOpen ? 'Close' : 'Locations'}
                  </button>}
                </div>

                {isLocationPanelOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsLocationPanelOpen(false)} />
                    <div className="absolute right-0 top-10 z-50 w-[260px] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                      <div className="px-4 pt-4 pb-3">
                        <p className="text-[15px] font-semibold text-slate-900 leading-snug">{locationPanelTitle}</p>
                      </div>
                      <div className="overflow-y-auto" style={{ maxHeight: '340px' }}>
                        {locationPanelLoading ? (
                          <div className="flex items-center gap-2 px-4 py-6 text-sm text-gray-400"><Loader2 className="w-4 h-4 animate-spin" /> Loading locations…</div>
                        ) : locationPanelAreas.length === 0 ? (
                          <p className="px-4 py-6 text-sm text-gray-400 text-center">No areas found</p>
                        ) : (
                          locationPanelAreas.map((area, idx) => {
                            const isSelected = currentAreaId === area.id;
                            return (
                              <button key={area.id} onClick={() => navigateArea(area)}
                                className={cn('w-full flex items-center justify-between px-4 py-[10px] text-left transition-colors hover:bg-gray-50', idx !== 0 && 'border-t border-gray-100')}>
                                <span className={`text-[13px] leading-tight ${isSelected ? 'font-semibold text-gray-900' : 'font-normal text-gray-800'}`}>
                                  {toTitleCase(area.name)}
                                </span>
                                {area.count > 0 && <span className="text-[11px] text-gray-400 ml-2 shrink-0 tabular-nums">({area.count})</span>}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {showMarlaChips && (
                <div className="hide-scrollbar -mx-3 flex gap-1.5 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:px-0">
                  {SIZE_OPTIONS.map(opt => (
                    <button key={opt.marlaMin} onClick={() => handleMarlaClick(opt.marlaMin)}
                      className={chipClass(selectedMarla === opt.marlaMin)}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              <AdZone page="archive" at="top" />

              <div>
                {loading && properties.length === 0 ? (
                  <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 sm:gap-3" aria-busy="true" aria-label="Loading properties">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
                        <div className="aspect-[4/3] w-full animate-pulse bg-slate-100" />
                        <div className="space-y-2 p-3">
                          <div className="h-3 w-1/3 animate-pulse rounded bg-slate-100" />
                          <div className="h-4 w-4/5 animate-pulse rounded bg-slate-100" />
                          <div className="h-3 w-1/2 animate-pulse rounded bg-slate-100" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : properties.length > 0 ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 sm:gap-3">
                      {properties.map((property, index) => (
                        <Fragment key={`${property.id}-${index}`}>
                          <PropertyCard property={property} />
                          {feedAds && (index + 1) % feedEvery === 0 && index < properties.length - 1 && (
                            <AdUnitView unit={feedUnits[Math.floor(index / feedEvery) % feedUnits.length]!} className="col-span-full rounded-2xl border border-slate-200 bg-white p-2" />
                          )}
                        </Fragment>
                      ))}
                    </div>

                    {currentPage < totalPages && (
                      <div className="flex justify-center pt-4">
                        <Button variant="outline" onClick={() => setCurrentPage(p => p + 1)} disabled={isFetchingMore}
                          className="h-10 min-w-[200px] rounded-full border-slate-300 bg-white font-semibold text-slate-900">
                          {isFetchingMore ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Loading…</> : 'Show more rentals'}
                        </Button>
                      </div>
                    )}
                    <AdZone page="archive" at="bottom" />
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-12 text-center">
                    <SlidersHorizontal className="mx-auto mb-3 h-6 w-6 text-slate-400" />
                    <h2 className="text-[16px] font-semibold text-slate-900">No rentals match these filters</h2>
                    <p className="mt-1 mb-5 text-sm text-slate-500">Try another area, or widen the price or size.</p>
                    <Button variant="outline" onClick={() => {
                      setType('all'); setSelectedMarla(null);
                      updateFilters('', 'all'); setAdvancedFilters({});
                    }}>
                      Clear All Filters
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {(sidebar || sidebarAd) && (
              <aside className={cn('w-full shrink-0 space-y-4 lg:w-80 xl:w-[340px]', !sidebar && 'hidden lg:block')}>
                <div className="space-y-3 lg:sticky lg:top-[132px]">
                  {sidebar}
                  <AdZone page="archive" at="sidebar" className="hidden lg:block" />
                </div>
              </aside>
            )}
          </div>
        </div>
      </section>

      {extras}
      <AdZone page="archive" at="after:extras" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />

      {effectiveRichDescription && (
        <section className="border-t border-slate-200 bg-white py-6">
          <div className="container mx-auto px-3 sm:px-4">
            <div
              className="prose prose-sm max-w-4xl text-muted-foreground prose-headings:text-foreground prose-a:text-primary"
              dangerouslySetInnerHTML={{ __html: effectiveRichDescription }}
            />
          </div>
        </section>
      )}
      <AdZone page="archive" at="end" className="my-6" wrap="container mx-auto px-[var(--gutter)] sm:px-4" />
    </div>
  );
}