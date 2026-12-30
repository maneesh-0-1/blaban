import axios from "axios";
import { getCleanToken, isValidToken } from "../helper-functions/getToken";

export const baseUrl =
  typeof window !== "undefined"
    ? "/backend-api"
    : (process.env.NEXT_PUBLIC_BASE_URL || "https://admin.domains4gulf.com").replace(/\/+$/, "");

const PUBLIC_CACHEABLE_ENDPOINTS = [
  "/api/v1/module",
  "/api/v1/react-landing-page",
  "/api/v1/items/suggested",
  "/api/v1/store-categories/items",
  "/api/v1/categories",
  "/api/v1/banners",
  "/api/v1/config",
  "/api/v1/stores/details/",
];

const isPublicCacheableGet = (config) => {
  const method = (config.method || "get").toLowerCase();
  if (method !== "get") return false;
  const rawUrl = typeof config.url === "string" ? config.url : "";
  const pathOnly = rawUrl.split("?")[0];
  return PUBLIC_CACHEABLE_ENDPOINTS.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`) || pathOnly.startsWith(prefix)
  );
};

const MainApi = axios.create({
  baseURL: baseUrl,
});

MainApi.interceptors.request.use(function (config) {
  let zoneid = undefined;
  let token = undefined;
  let language = undefined;
  let currentLocation = undefined;
  let software_id = 33571750;
  let hostname = process.env.NEXT_CLIENT_HOST_URL;
  let moduleid = undefined;
  let moduleSlug = "blaban";

  if (config.url && !config.url.startsWith("/") && !config.url.startsWith("http")) {
    config.url = "/" + config.url;
  }

  const isPublicGet = isPublicCacheableGet(config);

  // Discard any malformed Authorization header that might have been manually passed in config
  if (config.headers) {
    const passedAuth = config.headers.authorization || config.headers.Authorization;
    if (passedAuth && !isValidToken(passedAuth)) {
      delete config.headers.authorization;
      delete config.headers.Authorization;
    }
  }

  if (typeof window !== "undefined") {
    zoneid = localStorage.getItem("zoneid");
    const rawToken = localStorage.getItem("token");
    const validToken = getCleanToken(rawToken);
    if (validToken) {
      token = validToken;
    } else {
      if (rawToken !== null) {
        localStorage.removeItem("token");
      }
      token = undefined;
    }
    language = JSON.parse(localStorage.getItem("language-setting"));
    currentLocation = JSON.parse(localStorage.getItem("currentLatLng"));
    const storedModule = JSON.parse(localStorage.getItem("module") || "null");
    moduleid = storedModule?.id || localStorage.getItem("selectedModuleId") || 2;
    moduleSlug = storedModule?.slug || localStorage.getItem("selectedModuleIdentifier") || "blaban";
  }

  if (!isPublicGet || (typeof config.url === "string" && config.url.includes("/api/v1/config"))) {
    config.headers.latitude = currentLocation?.lat || 0;
    config.headers.longitude = currentLocation?.lng || 0;
  } else {
    delete config.headers.latitude;
    delete config.headers.longitude;
  }

  const zoneidIsValid =
    zoneid &&
    zoneid !== "undefined" &&
    zoneid !== "null" &&
    !/nan/i.test(zoneid) &&
    (() => {
      try {
        const parsed = JSON.parse(zoneid);
        return (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          parsed.every((id) => !Number.isNaN(Number(id)))
        );
      } catch {
        return false;
      }
    })();

  if (zoneidIsValid) {
    config.headers.zoneId = zoneid;
    delete config.headers.zoneid;
  } else if (!config.headers.zoneId) {
    try {
      const storedModule = JSON.parse(
        typeof window !== "undefined"
          ? localStorage.getItem("module") || "null"
          : "null"
      );
      const moduleZones = storedModule?.zones?.map((z) => z.id).filter(Boolean);
      if (moduleZones && moduleZones.length > 0) {
        config.headers.zoneId = JSON.stringify(moduleZones);
      } else {
        config.headers.zoneId = JSON.stringify([6, 7, 8, 9, 10]);
      }
    } catch {
      config.headers.zoneId = JSON.stringify([6, 7, 8, 9, 10]);
    }
    delete config.headers.zoneid;
  }

  config.params = config.params || {};
  if (!config.params.module) {
    config.params.module = moduleSlug || "blaban";
  }
  if (moduleid && !config.headers.moduleId) {
    config.headers.moduleId = moduleid;
  } else if (!config.headers.moduleId) {
    config.headers.moduleId = 2;
  }
  delete config.headers.moduleid;

  // Explicitly identify guest authentication endpoints that must never carry auth headers
  const isGuestAuthEndpoint =
    typeof config.url === "string" &&
    config.url.includes("auth/guest/request");

  const urlHasGuestId =
    typeof config.url === "string" && /[?&]guest_id=/.test(config.url);

  if (isPublicGet) {
    // Public read-only endpoints must NEVER send guest_id or cookies so Vercel Edge Cache can HIT
    config.withCredentials = false;
    delete config.params.guest_id;
    delete config.headers.guest_id;
    delete config.headers.guestId;
    if (token) {
      delete config.headers.authorization;
      delete config.headers.Authorization;
    }
  } else if (typeof window !== "undefined") {
    const storedGuestId = localStorage.getItem("guest_id");
    if (storedGuestId && storedGuestId !== "null" && storedGuestId !== "undefined") {
      if (!token && !config.params.guest_id && !urlHasGuestId) {
        config.params.guest_id = storedGuestId;
      }
      if (!token) {
        config.headers.guest_id = storedGuestId;
      }
    }
  }

  if (token && !isGuestAuthEndpoint && !isPublicGet) {
    config.headers.authorization = `Bearer ${token}`;
    delete config.headers.Authorization;
  } else {
    // If token is missing, invalid, public read, or guest auth, explicitly omit Authorization header
    delete config.headers.authorization;
    delete config.headers.Authorization;
    if (config.headers) {
      delete config.headers["authorization"];
      delete config.headers["Authorization"];
    }
    if (config.headers?.common) {
      delete config.headers.common.authorization;
      delete config.headers.common.Authorization;
      delete config.headers.common["authorization"];
      delete config.headers.common["Authorization"];
    }
  }

  if (language) {
    config.headers["X-localization"] = language;
    config.params = config.params || {};
    if (!config.params.locale) {
      config.params.locale = language;
    }
  }
  if (hostname) config.headers["origin"] = hostname;
  config.headers["X-software-id"] = software_id;
  config.headers["Accept"] = "application/json";
  return config;
});

MainApi.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const msg = error?.response?.data?.message || "";
    const isJwtError =
      typeof msg === "string" &&
      msg.toLowerCase().includes("the jwt string must have two dots");

    if (typeof window !== "undefined" && (status === 401 || status === 403 || isJwtError)) {
      const existingToken = localStorage.getItem("token");
      if (existingToken) {
        localStorage.removeItem("token");
      }
    }
    if (typeof window !== "undefined" && status === 422) {
      window.location.href = "/";
    }

    // Gracefully handle 504 / 502 / timeout on read-only GET requests so the UI never crashes or toasts
    if (
      status === 504 ||
      status === 502 ||
      status === 503 ||
      status === 408 ||
      (typeof msg === "string" && (msg.includes("504") || msg.includes("timeout")))
    ) {
      const method = (error.config?.method || "get").toLowerCase();
      const url = error.config?.url || "";
      if (method === "get") {
        console.warn(`Gateway error ${status || 504} on GET ${url} - resolved with safe empty fallback`);
        if (url.includes("store-categories/items")) {
          return Promise.resolve({
            data: {
              total_size: 0,
              limit: 20,
              offset: 1,
              categories: [],
              products: [],
              category_wise_items: {},
            },
            status: 200,
            statusText: "OK",
            headers: {},
            config: error.config,
          });
        }
        if (url.includes("categories")) {
          return Promise.resolve({
            data: [],
            status: 200,
            statusText: "OK",
            headers: {},
            config: error.config,
          });
        }
        if (url.includes("banners")) {
          return Promise.resolve({
            data: { campaigns: [], banners: [] },
            status: 200,
            statusText: "OK",
            headers: {},
            config: error.config,
          });
        }
      }
    }

    return Promise.reject(error);
  }
);

export default MainApi;
