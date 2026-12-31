export const config = {
  maxDuration: 60,
};

export default async function handler(req, res) {
  if (req.method !== 'POST' && req.method !== 'GET') {
    return res.status(405).json({ message: 'Method Not Allowed' });
  }

  const secret = req.query.secret || req.body?.secret;
  const EXPECTED_SECRET = process.env.REVALIDATE_SECRET || 'blaban_edge_revalidate_2026';

  if (secret !== EXPECTED_SECRET) {
    return res.status(401).json({ message: 'Invalid revalidation secret token' });
  }

  try {
    const tag = req.query.tag || req.body?.tag;
    const tags = req.body?.tags || (tag ? [tag] : ['catalog', 'products', 'categories']);
    const shouldWarm =
      String(req.query.warm ?? req.body?.warm ?? '').toLowerCase() === 'true' ||
      String(req.query.warm ?? '') === '1';

    // Revalidate on-demand pages
    const pathsToRevalidate = ['/', '/home', '/store/blaban', '/store/2'];
    const revalidatedPaths = [];
    for (const p of pathsToRevalidate) {
      try {
        await res.revalidate?.(p);
        revalidatedPaths.push(p);
      } catch (e) {}
    }

    // Optional sequential Edge cache warmer:
    // Hit /api/revalidate-catalog?secret=...&warm=true after a deploy/purge so
    // offset=1..N warm one at a time without overwhelming the Laravel backend.
    let warmed = [];
    if (shouldWarm) {
      const siteUrl = (
        process.env.NEXT_CLIENT_HOST_URL ||
        (req.headers.host ? `https://${req.headers.host}` : 'https://store.domains4gulf.com')
      ).replace(/\/+$/, '');
      const storeId = String(req.query.store_id || req.body?.store_id || '2');
      const limit = 20;
      const maxPages = Math.min(Math.max(parseInt(req.query.max_pages || '12', 10) || 12, 1), 20);
      const langParam = String(req.query.lang || req.body?.lang || 'en').toLowerCase().startsWith('ar')
        ? 'ar'
        : 'en';

      for (let offset = 1; offset <= maxPages; offset++) {
        const url = `${siteUrl}/backend-api/api/v1/store-categories/items?store_id=${encodeURIComponent(storeId)}&offset=${offset}&limit=${limit}&type=all&v=full_catalog&module=blaban&locale=${langParam}`;
        const t0 = Date.now();
        try {
          const r = await fetch(url, {
            method: 'GET',
            headers: {
              Accept: 'application/json',
              zoneId: '[6,7,8,9,10]',
              moduleId: '2',
              'X-localization': langParam,
            },
          });
          const data = await r.json().catch(() => null);
          const count = Array.isArray(data?.products) ? data.products.length : 0;
          const totalSize = Number(data?.total_size) || 0;
          warmed.push({
            offset,
            status: r.status,
            ms: Date.now() - t0,
            cache: r.headers.get('x-vercel-cache'),
            products: count,
          });
          if (count === 0 || count < limit) break;
          if (totalSize > 0 && offset * limit >= totalSize) break;
        } catch (err) {
          warmed.push({
            offset,
            status: 0,
            ms: Date.now() - t0,
            error: err?.message || 'fetch failed',
          });
          break;
        }
      }
    }

    return res.status(200).json({
      revalidated: true,
      paths: revalidatedPaths,
      tags,
      ...(shouldWarm ? { warmed } : {}),
      timestamp: new Date().toISOString(),
      message: shouldWarm
        ? 'Catalog revalidated and Edge pages warmed sequentially'
        : 'Catalog cache successfully purged on Vercel Edge',
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
