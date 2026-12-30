import { sortCategories } from "../../../../utils/categoryOrder";
import { useInfiniteQuery } from "react-query";
import MainApi from "../../../MainApi";
import { store_categories_items_api } from "../../../ApiRoutes";
import { onSingleErrorResponse } from "../../../api-error-response/ErrorResponses";

// Hits /api/v1/store-categories/items?store_id=... and returns BOTH the
// category tabs (response.categories) and the paginated product list
// (response.products) for that store. Replaces the prior split calls to
// /api/v1/categories + /api/v1/items/latest.
const buildUrl = (params) => {
  const {
    storeId,
    categoryId = [],
    offset = 1,
    limit = 200,
    type,
    minMax = [0, 1],
    filterData = [],
    ratingCount,
    sortBy,
  } = params || {};

  const parts = [`store_id=${storeId}`, `offset=${offset}`, `limit=${limit}`];
  const catArr = Array.isArray(categoryId)
    ? categoryId
    : categoryId != null && categoryId !== ""
    ? [categoryId]
    : [];
  if (catArr.length > 0) {
    parts.push(`category_id=${catArr.join(",")}`);
  }
  // The backend treats "halal" as a tag/filter rather than a categorical
  // type. So when the user picks halal in the UI we route it through
  // `filter_by` and keep `type=all` (otherwise the backend would receive
  // type=halal which it doesn't recognize on this endpoint). veg /
  // non_veg / all stay on the `type` param as before.
  const isHalal = type === "halal";
  parts.push(`type=${isHalal ? "all" : type || "all"}`);
  if (isHalal) {
    parts.push(`filter_by=halal`);
  }
  if (Array.isArray(filterData) && filterData.length > 0) {
    parts.push(`filter=${encodeURIComponent(JSON.stringify(filterData))}`);
  }
  if (ratingCount) {
    parts.push(`rating_count=${ratingCount}`);
  }
  if (minMax?.[0] !== 0 || minMax?.[1] !== 1) {
    parts.push(`min_price=${minMax[0]}`, `max_price=${minMax[1]}`);
  }
  if (sortBy && sortBy !== "Default") {
    // Backend expects `price_high_low` / `price_low_high` (see
    // /api/v1/offers/items?sort_by=price_high_low). Internally the UI
    // still uses the short forms "high" / "low" — map them here so the
    // call sites don't change.
    const SORT_MAP = {
      high: "price_high_low",
      low: "price_low_high",
    };
    parts.push(`sort_by=${SORT_MAP[sortBy] || sortBy}`);
  }

  return `${store_categories_items_api}?${parts.join("&")}&v=full_catalog`;
};

export const normalizeResponse = (data) => {
  if (Array.isArray(data?.categories)) {
    data.categories = sortCategories(data.categories, false);
  }
  if (data && data?.category_wise_items) {
    const seen = new Set();
    const flat = [];
    Object.entries(data.category_wise_items).forEach(([catId, bucket]) => {
      if (!Array.isArray(bucket)) return;
      bucket.forEach((item) => {
        if (!item) return;
        if (item.category_id == null && catId) {
          item.category_id = catId;
        }
        if (item?.id != null && !seen.has(item.id)) {
          seen.add(item.id);
          flat.push(item);
        }
      });
    });
    if (!Array.isArray(data?.products) || data.products.length === 0) {
      data.products = flat;
    }
    // Ensure any category ID present in category_wise_items is represented in categories
    if (Array.isArray(data?.categories)) {
      const knownCatIds = new Set(data.categories.map((c) => String(c?.id)));
      Object.keys(data.category_wise_items).forEach((catId) => {
        if (!knownCatIds.has(String(catId))) {
          data.categories.push({
            id: Number(catId) || catId,
            name: `Category ${catId}`,
          });
          knownCatIds.add(String(catId));
        }
      });
    }
  }
  return data;
};

const inFlightPageCache = new Map();

export const fetchCatalogPage = async (params) => {
  const urlKey = buildUrl(params);
  const existing = inFlightPageCache.get(urlKey);
  if (existing) {
    return existing;
  }
  const promise = (async () => {
    let data;
    try {
      const res = await MainApi.get(urlKey);
      data = res?.data;
    } catch (err) {
      console.warn("Primary store items fetch error:", err?.message || err);
      data = {
        total_size: 0,
        limit: params?.limit || 30,
        offset: params?.offset || 1,
        categories: [],
        products: [],
        category_wise_items: {},
      };
    }
    let normalized = normalizeResponse(data);

    // If a branch currently has 0 products/categories in the backend,
    // fallback to main B.Laban catalog (store_id: 2) so the customer sees all products.
    const hasNoProducts =
      !normalized ||
      normalized.total_size === 0 ||
      (!normalized.products?.length && !normalized.categories?.length);

    if (hasNoProducts && params?.storeId && String(params.storeId) !== "2") {
      try {
        const fallbackUrl = buildUrl({ ...params, storeId: 2 });
        const { data: fallbackData } = await MainApi.get(fallbackUrl);
        if (fallbackData) {
          return normalizeResponse(fallbackData);
        }
      } catch (err) {
        console.warn("Fallback to main store failed:", err);
      }
    }

    return normalized;
  })();

  inFlightPageCache.set(urlKey, promise);
  // Keep entry briefly so an immediate scroll-triggered fetchNextPage reuses it,
  // then clean up so future filter/refetch cycles stay fresh.
  promise
    .then((res) => {
      if (!res?.products?.length) {
        if (inFlightPageCache.get(urlKey) === promise) {
          inFlightPageCache.delete(urlKey);
        }
        return;
      }
      setTimeout(() => {
        if (inFlightPageCache.get(urlKey) === promise) {
          inFlightPageCache.delete(urlKey);
        }
      }, 30000);
    })
    .catch(() => {
      if (inFlightPageCache.get(urlKey) === promise) {
        inFlightPageCache.delete(urlKey);
      }
    });
  return promise;
};

export default function useGetStoreCategoriesItems(pageParams, options = {}) {
  const zoneid =
    typeof window !== "undefined" ? localStorage.getItem("zoneid") : null;
  const effectiveLimit = pageParams?.limit || 20;
  return useInfiniteQuery(
    [
      "store-categories-items-v5",
      pageParams?.storeId,
      pageParams?.categoryId,
      pageParams?.type,
      pageParams?.filterData,
      pageParams?.minMax,
      pageParams?.ratingCount,
      pageParams?.sortBy,
      effectiveLimit,
      zoneid,
    ],
    ({ pageParam = 1 }) =>
      fetchCatalogPage({
        ...pageParams,
        offset: pageParam,
        limit: effectiveLimit,
      }),
    {
      enabled: Boolean(pageParams?.storeId),
      retry: 2,
      cacheTime: 1000 * 60 * 15,
      staleTime: 1000 * 60 * 10,
      refetchOnWindowFocus: false,
      onError: (err) => {
        const status = err?.response?.status;
        if (status === 504 || status === 408 || err?.message?.includes("504")) {
          console.warn("Suppressed gateway timeout toast on catalog fetch:", err);
          return;
        }
        onSingleErrorResponse(err);
      },
      getNextPageParam: (lastPage, allPages) => {
        const totalSize = lastPage?.total_size || 0;
        const lastPageCount = lastPage?.products?.length || 0;
        if (lastPageCount === 0) return undefined;
        const totalFetched = allPages.reduce(
          (sum, p) => sum + (p?.products?.length || 0),
          0
        );
        return totalFetched < totalSize ? allPages.length + 1 : undefined;
      },
      ...options,
    }
  );
}
