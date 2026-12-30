export const config = {
  runtime: 'edge',
};

const PUBLIC_CACHEABLE_PREFIXES = [
  'module',
  'react-landing-page',
  'items/suggested',
  'banners',
  'config',
  'stores/details',
  'categories',
];

const CACHE_HEADER_VALUE = 'public, s-maxage=3600, stale-while-revalidate=86400';

export default async function handler(req) {
  try {
    const url = new URL(req.url);
    const base = (process.env.NEXT_PUBLIC_BASE_URL || 'https://admin.domains4gulf.com').replace(/\/+$/, '');

    // Robustly strip any gateway or edge prefixes to get the raw endpoint path under /api/v1/
    let cleanPath = url.pathname
      .replace(/^\/api\/edge-public\/?/, '')
      .replace(/^\/backend-api\/?/, '')
      .replace(/^api\/v1\/?/, '')
      .replace(/^\/api\/v1\/?/, '')
      .replace(/^api\/?/, '')
      .replace(/^\/api\/?/, '')
      .replace(/^\/+|\/+$/g, '');

    // Target backend path: /api/v1/...
    const backendUrl = new URL(`${base}/api/v1/${cleanPath}`);

    const isPublicEndpoint = PUBLIC_CACHEABLE_PREFIXES.some(
      (prefix) => cleanPath === prefix || cleanPath.startsWith(`${prefix}/`)
    );

    // Check if this request carries an auth token, guest cart, or customer data
    const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
    const guestHeader = req.headers.get('guest_id') || req.headers.get('guestId') || url.searchParams.get('guest_id');
    const isCustomerData =
      cleanPath.includes('customer') ||
      cleanPath.includes('order') ||
      cleanPath.includes('auth') ||
      cleanPath.includes('cart');

    // Public GET endpoints with no Authorization header are ALWAYS edge-cacheable
    // even if a legacy client sends guest_id — we strip guest_id before forwarding.
    const shouldBypassCache = Boolean(
      req.method !== 'GET' ||
      isCustomerData ||
      authHeader ||
      (!isPublicEndpoint && guestHeader)
    );

    // Language handling
    const rawLang =
      url.searchParams.get('locale') ||
      url.searchParams.get('lang') ||
      req.headers.get('x-localization') ||
      '';
    const lang = rawLang && rawLang.toLowerCase().startsWith('ar') ? 'ar' : 'en';

    // Forward query params (excluding internal Next.js router params like slug)
    url.searchParams.forEach((value, key) => {
      if (key === 'slug') return;
      if (isPublicEndpoint && !authHeader && key === 'guest_id') return;
      backendUrl.searchParams.set(key, value);
    });
    backendUrl.searchParams.set('locale', lang);

    const headers = new Headers();
    headers.set('Accept', 'application/json');
    headers.set('X-localization', lang);

    // Forward auth headers only when bypassing cache
    if (shouldBypassCache) {
      if (authHeader) headers.set('Authorization', authHeader);
      if (guestHeader) headers.set('guestId', guestHeader);
    }

    // Robust zone sanitization (matches edge-catalog/items.js)
    const rawZone = (req.headers.get('zoneid') || req.headers.get('zoneId') || url.searchParams.get('zone_id') || '').trim();
    const zoneNums = Array.from(rawZone.matchAll(/\d+/g), (m) => Number(m[0])).filter((n) => !isNaN(n) && n > 0);
    const zoneId =
      zoneNums.length > 0 && !(zoneNums.length === 1 && zoneNums[0] === 1)
        ? JSON.stringify(Array.from(new Set(zoneNums)))
        : '[6,7,8,9,10]';
    headers.set('zoneId', zoneId);

    const rawModuleId = (
      req.headers.get('moduleid') ||
      req.headers.get('moduleId') ||
      url.searchParams.get('module_id') ||
      url.searchParams.get('module') ||
      ''
    ).trim();
    const modMatch = rawModuleId.match(/\d+/);
    const moduleId = modMatch && Number(modMatch[0]) > 0 ? String(modMatch[0]) : '2';
    headers.set('moduleId', moduleId);

    // Lat/Lng forwarding for location-sensitive endpoints (e.g. config) when not on cached generic reads
    const lat = req.headers.get('latitude') || url.searchParams.get('lat');
    const lng = req.headers.get('longitude') || url.searchParams.get('lng');
    if (cleanPath === 'config') {
      if (lat && lat !== '0') headers.set('latitude', lat);
      if (lng && lng !== '0') headers.set('longitude', lng);
    }

    const response = await fetch(backendUrl.toString(), {
      method: req.method || 'GET',
      headers,
    });

    if (!response.ok) {
      return new Response(await response.text(), {
        status: response.status,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, private',
        },
      });
    }

    const data = await response.text();

    // Never cache authenticated, cart, customer, or non-GET responses
    if (shouldBypassCache) {
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'no-store, no-cache, private, must-revalidate',
          'X-Edge-Cache': 'BYPASS-AUTH-DATA',
        },
      });
    }

    // Public GET response: cache for 1 hour at Edge/CDN with 24h stale-while-revalidate
    const firstSegment = cleanPath.split('/')[0] || 'public';
    return new Response(data, {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': CACHE_HEADER_VALUE,
        'CDN-Cache-Control': CACHE_HEADER_VALUE,
        'Vercel-CDN-Cache-Control': CACHE_HEADER_VALUE,
        'Cache-Tag': `public-api,${firstSegment},lang-${lang}`,
        'Vary': 'zoneId, moduleId, X-localization, Accept-Language, locale',
        'X-Edge-Cache': 'HIT-PUBLIC',
        'X-Language': lang,
      },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store, private' },
    });
  }
}
