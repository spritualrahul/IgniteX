import { dbExecute, dbQueryOne, nowIso } from '@/lib/db';
import { parseCsv } from '@/lib/crm/codes';
import type { DiscoveredBusinessInput, DiscoveryQuery, ProviderFetchResult } from './types';

export interface DiscoveryProviderAdapter {
  key: string;
  fetchBusinesses(query: DiscoveryQuery): Promise<ProviderFetchResult>;
}

export function getProviderConnectionStatus(key: string, endpointUrl?: string | null): {
  configured: boolean;
  missingVars: string[];
} {
  switch (key) {
    case 'manual_entry':
    case 'csv_import':
      return { configured: true, missingVars: [] };
    case 'json_directory_feed': {
      const url = endpointUrl || process.env.LEAD_HUNTER_DIRECTORY_API_URL;
      const missing: string[] = [];
      if (!url) missing.push('LEAD_HUNTER_DIRECTORY_API_URL');
      return { configured: Boolean(url), missingVars: missing };
    }
    case 'google_places_official':
      return {
        configured: Boolean(process.env.GOOGLE_PLACES_API_KEY?.trim()),
        missingVars: process.env.GOOGLE_PLACES_API_KEY?.trim() ? [] : ['GOOGLE_PLACES_API_KEY'],
      };
    case 'foursquare_places':
      return {
        configured: Boolean(process.env.FOURSQUARE_API_KEY?.trim()),
        missingVars: process.env.FOURSQUARE_API_KEY?.trim() ? [] : ['FOURSQUARE_API_KEY'],
      };
    default:
      return { configured: false, missingVars: ['UNKNOWN_PROVIDER'] };
  }
}

const manualAdapter: DiscoveryProviderAdapter = {
  key: 'manual_entry',
  async fetchBusinesses(query) {
    const items = (query.manualBusinesses || []).slice(0, query.limit).map((b) => ({
      ...b,
      discoverySource: 'manual_entry',
      discoveredAt: b.discoveredAt || nowIso(),
    }));
    return {
      ok: true,
      sourceKey: 'manual_entry',
      businesses: items,
      requestsMade: 1,
    };
  },
};

const csvAdapter: DiscoveryProviderAdapter = {
  key: 'csv_import',
  async fetchBusinesses(query) {
    if (!query.csvText?.trim()) {
      return {
        ok: false,
        sourceKey: 'csv_import',
        businesses: [],
        requestsMade: 0,
        error: 'No CSV content provided for csv_import discovery.',
      };
    }
    const { rows } = parseCsv(query.csvText);
    const businesses: DiscoveredBusinessInput[] = rows
      .filter((r) => (r.business_name || r['Business Name'] || r.name || '').trim().length > 0)
      .slice(0, query.limit)
      .map((r, idx) => ({
        businessName: (r.business_name || r['Business Name'] || r.name).trim(),
        industry: r.industry || r.Industry || r.category || null,
        website: r.website || r.Website || r.website_url || null,
        email: r.email || r.Email || null,
        phone: r.phone || r.Phone || null,
        contactPerson: r.contact_person || r['Contact Person'] || null,
        city: r.city || r.City || null,
        state: r.state || r.State || query.state || 'Jharkhand',
        country: r.country || r.Country || query.country || 'India',
        address: r.address || r.Address || null,
        googleBusinessUrl: r.google_business_url || r['Google Business URL'] || null,
        linkedinUrl: r.linkedin_url || r['LinkedIn URL'] || null,
        instagramUrl: r.instagram_url || r['Instagram URL'] || null,
        discoverySource: 'csv_import',
        sourceRecordId: r.source_record_id || `csv-${Date.now()}-${idx}`,
        discoveredAt: nowIso(),
        notes: r.notes || r.research_notes || null,
      }));

    return {
      ok: true,
      sourceKey: 'csv_import',
      businesses,
      requestsMade: 1,
    };
  },
};

const jsonDirectoryFeedAdapter: DiscoveryProviderAdapter = {
  key: 'json_directory_feed',
  async fetchBusinesses(query) {
    const source = await dbQueryOne<{ endpoint_url: string | null }>(`SELECT endpoint_url FROM discovery_sources WHERE key = 'json_directory_feed'`);
    const endpoint = source?.endpoint_url || process.env.LEAD_HUNTER_DIRECTORY_API_URL;
    if (!endpoint) {
      return {
        ok: false,
        sourceKey: 'json_directory_feed',
        businesses: [],
        requestsMade: 0,
        error: 'Authorised JSON Directory Feed is not configured. Set LEAD_HUNTER_DIRECTORY_API_URL or configure an endpoint in Data Sources.',
      };
    }

    const token = process.env.LEAD_HUNTER_DIRECTORY_API_KEY;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const url = new URL(endpoint);
    if (query.cities.length > 0) url.searchParams.set('cities', query.cities.join(','));
    if (query.industries.length > 0) url.searchParams.set('industries', query.industries.join(','));
    url.searchParams.set('limit', String(query.limit));

    const res = await fetch(url.toString(), { headers, signal: AbortSignal.timeout(12000) });
    if (!res.ok) {
      return {
        ok: false,
        sourceKey: 'json_directory_feed',
        businesses: [],
        requestsMade: 1,
        error: `Directory feed HTTP ${res.status}`,
      };
    }
    const payload = await res.json();
    const rawItems = Array.isArray(payload) ? payload : Array.isArray(payload.businesses) ? payload.businesses : Array.isArray(payload.items) ? payload.items : [];
    const businesses: DiscoveredBusinessInput[] = rawItems.slice(0, query.limit).map((item: Record<string, unknown>) => ({
      businessName: String(item.businessName || item.business_name || item.name || '').trim(),
      industry: item.industry ? String(item.industry) : null,
      website: item.website ? String(item.website) : null,
      email: item.email ? String(item.email) : null,
      phone: item.phone ? String(item.phone) : null,
      contactPerson: item.contactPerson ? String(item.contactPerson) : null,
      city: item.city ? String(item.city) : null,
      state: item.state ? String(item.state) : query.state || null,
      country: item.country ? String(item.country) : query.country || 'India',
      address: item.address ? String(item.address) : null,
      discoverySource: 'json_directory_feed',
      sourceRecordId: item.id ? String(item.id) : null,
      discoveredAt: nowIso(),
    })).filter((b: DiscoveredBusinessInput) => b.businessName.length > 0);

    return {
      ok: true,
      sourceKey: 'json_directory_feed',
      businesses,
      requestsMade: 1,
    };
  },
};

const googlePlacesOfficialAdapter: DiscoveryProviderAdapter = {
  key: 'google_places_official',
  async fetchBusinesses(query) {
    const apiKey = process.env.GOOGLE_PLACES_API_KEY?.trim();
    if (!apiKey) {
      return {
        ok: false,
        sourceKey: 'google_places_official',
        businesses: [],
        requestsMade: 0,
        error: 'Google Places API (New) requires GOOGLE_PLACES_API_KEY (paid Google Cloud billing) on the server.',
      };
    }

    const cities = query.cities.length > 0 ? query.cities : ['Jamshedpur', 'Ranchi'];
    const industries = query.industries.length > 0 ? query.industries : ['Restaurants & Cafes', 'Clinics & Healthcare'];
    const results: DiscoveredBusinessInput[] = [];
    let requestsMade = 0;

    // Polite bounded queries per run
    for (const city of cities.slice(0, 3)) {
      for (const industry of industries.slice(0, 3)) {
        if (results.length >= query.limit) break;
        requestsMade++;
        const textQuery = `${industry} in ${city}, ${query.state || 'Jharkhand'}, ${query.country || 'India'}`;
        const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': 'places.id,places.displayName,places.formattedAddress,places.websiteUri,places.nationalPhoneNumber,places.googleMapsUri,places.primaryTypeDisplayName',
          },
          body: JSON.stringify({
            textQuery,
            maxResultCount: Math.min(10, Math.max(1, query.limit - results.length)),
          }),
          signal: AbortSignal.timeout(12000),
        });

        if (!res.ok) {
          const errText = await res.text().catch(() => '');
          return {
            ok: false,
            sourceKey: 'google_places_official',
            businesses: results,
            requestsMade,
            error: `Google Places API HTTP ${res.status}: ${errText.slice(0, 200)}`,
          };
        }

        const data = await res.json();
        const places = Array.isArray(data.places) ? data.places : [];
        for (const p of places) {
          if (results.length >= query.limit) break;
          const name = p?.displayName?.text;
          if (!name) continue;
          results.push({
            businessName: String(name),
            industry: p?.primaryTypeDisplayName?.text || industry,
            website: p?.websiteUri || null,
            phone: p?.nationalPhoneNumber || null,
            city,
            state: query.state || 'Jharkhand',
            country: query.country || 'India',
            address: p?.formattedAddress || null,
            googleBusinessUrl: p?.googleMapsUri || null,
            discoverySource: 'google_places_official',
            sourceRecordId: p?.id || null,
            discoveredAt: nowIso(),
          });
        }
      }
      if (results.length >= query.limit) break;
    }

    return {
      ok: true,
      sourceKey: 'google_places_official',
      businesses: results,
      requestsMade,
    };
  },
};

const foursquareAdapter: DiscoveryProviderAdapter = {
  key: 'foursquare_places',
  async fetchBusinesses(query) {
    const apiKey = process.env.FOURSQUARE_API_KEY?.trim();
    if (!apiKey) {
      return {
        ok: false,
        sourceKey: 'foursquare_places',
        businesses: [],
        requestsMade: 0,
        error: 'Foursquare Places API requires FOURSQUARE_API_KEY configured on the server.',
      };
    }

    const city = query.cities[0] || 'Jamshedpur';
    const industry = query.industries[0] || 'business';
    const url = new URL('https://api.foursquare.com/v3/places/search');
    url.searchParams.set('query', industry);
    url.searchParams.set('near', `${city}, ${query.state || 'Jharkhand'}, ${query.country || 'India'}`);
    url.searchParams.set('limit', String(Math.min(25, query.limit)));
    url.searchParams.set('fields', 'fsq_id,name,location,website,tel,email,categories');

    const res = await fetch(url.toString(), {
      headers: {
        Accept: 'application/json',
        Authorization: apiKey,
      },
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      return {
        ok: false,
        sourceKey: 'foursquare_places',
        businesses: [],
        requestsMade: 1,
        error: `Foursquare API HTTP ${res.status}`,
      };
    }

    const data = await res.json();
    const raw = Array.isArray(data.results) ? data.results : [];
    const businesses: DiscoveredBusinessInput[] = raw.map((r: Record<string, unknown>) => {
      const loc = (r.location || {}) as Record<string, unknown>;
      const cats = (Array.isArray(r.categories) ? r.categories : []) as Array<{ name?: string }>;
      return {
        businessName: String(r.name || ''),
        industry: cats[0]?.name || industry,
        website: r.website ? String(r.website) : null,
        phone: r.tel ? String(r.tel) : null,
        email: r.email ? String(r.email) : null,
        city: loc.locality ? String(loc.locality) : city,
        state: loc.region ? String(loc.region) : query.state || 'Jharkhand',
        country: loc.country ? String(loc.country) : query.country || 'India',
        address: loc.formatted_address ? String(loc.formatted_address) : null,
        discoverySource: 'foursquare_places',
        sourceRecordId: r.fsq_id ? String(r.fsq_id) : null,
        discoveredAt: nowIso(),
      };
    }).filter((b: DiscoveredBusinessInput) => b.businessName.length > 0);

    return {
      ok: true,
      sourceKey: 'foursquare_places',
      businesses,
      requestsMade: 1,
    };
  },
};

const ADAPTERS: Record<string, DiscoveryProviderAdapter> = {
  manual_entry: manualAdapter,
  csv_import: csvAdapter,
  json_directory_feed: jsonDirectoryFeedAdapter,
  google_places_official: googlePlacesOfficialAdapter,
  foursquare_places: foursquareAdapter,
};

export function getDiscoveryAdapter(key: string): DiscoveryProviderAdapter | null {
  return ADAPTERS[key] ?? null;
}

export async function checkAndIncrementProviderUsage(
  sourceKey: string,
  requestsCount: number
): Promise<{ allowed: boolean; reason?: string }> {
  const row = await dbQueryOne<{
    is_enabled: boolean | number;
    rate_limit_per_day: number;
    daily_usage_count: number;
    last_usage_date: string | null;
    endpoint_url: string | null;
  }>(`SELECT is_enabled, rate_limit_per_day, daily_usage_count, last_usage_date, endpoint_url FROM discovery_sources WHERE key = $1`, [
    sourceKey,
  ]);

  if (!row) return { allowed: false, reason: `Unknown discovery source: ${sourceKey}` };
  if (!Boolean(row.is_enabled)) return { allowed: false, reason: `Discovery source "${sourceKey}" is disabled.` };

  const conn = getProviderConnectionStatus(sourceKey, row.endpoint_url);
  if (!conn.configured) {
    return {
      allowed: false,
      reason: `Discovery source "${sourceKey}" is missing required configuration: ${conn.missingVars.join(', ')}`,
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  const currentUsage = row.last_usage_date === today ? Number(row.daily_usage_count || 0) : 0;
  if (currentUsage + requestsCount > Number(row.rate_limit_per_day || 100)) {
    return { allowed: false, reason: `Daily rate limit reached for "${sourceKey}" (${row.rate_limit_per_day}/day).` };
  }

  await dbExecute(
    `UPDATE discovery_sources SET daily_usage_count = $1, last_usage_date = $2, updated_at = $3 WHERE key = $4`,
    [currentUsage + requestsCount, today, nowIso(), sourceKey]
  );

  return { allowed: true };
}
