export const COMMERCIAL_UNIT_TYPES = [
  { value: "shop", label: "Shop" },
  { value: "warehouse", label: "Warehouse" },
  { value: "office_floor", label: "Office Floor" },
  { value: "office_space", label: "Office Space" },
] as const;

export function unitTypeLabel(unitType?: string | null): string {
  return COMMERCIAL_UNIT_TYPES.find((t) => t.value === unitType)?.label ?? "Commercial";
}

export const PROPERTY_STATUS_LABELS: Record<string, string> = {
  available: "Available",
  sold: "Sold",
  rented: "Rented",
  off_market: "Off Market",
  off_payment_plan: "Off Payment Plan",
};

// The third status differs: residential has Rented, commercial has Off Payment Plan
export const RESIDENTIAL_STATUSES = ["available", "sold", "rented", "off_market"] as const;
export const COMMERCIAL_STATUSES = ["available", "sold", "off_payment_plan", "off_market"] as const;

// Keep in sync with images.remotePatterns in next.config.ts. Images from other
// hosts skip next/image optimisation, which would otherwise throw and crash the page.
const OPTIMIZED_IMAGE_HOSTS = [/\.supabase\.co$/, /^images\.unsplash\.com$/, /^plus\.unsplash\.com$/, /^cdn\.prod\.website-files\.com$/];

/** Server-side only: reads secret env vars. Local development saves uploads to disk. */
export function isUploadStorageConfigured(): boolean {
  if (process.env.NODE_ENV !== "production") return true;
  if (process.env.UPLOAD_DIR || process.env.RAILWAY_VOLUME_MOUNT_PATH) return true;
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Total price of a property, whether its price is stored as a total or per sq ft */
export function totalPrice(price: number, priceUnit?: string | null, sqft?: number | null): number {
  return priceUnit === "per_sqft" ? price * (sqft ?? 0) : price;
}

interface PricedListing {
  price: number | string;
  priceUnit?: string | null;
  sqft?: number | null;
  listingType: string;
  startingPrice?: number | string | null;
  startingSqft?: number | null;
}

/**
 * The prices a listing shows: the listed unit's own, and the project's starting price when there is one.
 * A starting price above the listed unit's price contradicts it, so it is not shown.
 */
export function listingPrices(p: PricedListing) {
  const sqft = p.sqft ?? 0;
  const unit = totalPrice(Number(p.price), p.priceUnit, sqft);
  const unitPerSqft = p.priceUnit === "per_sqft" ? Number(p.price) : sqft > 0 ? unit / sqft : null;
  const start = Number(p.startingPrice ?? 0);
  const startSqft = p.startingSqft ?? 0;
  const starting =
    p.listingType === "sale" && start > 0 && (unit <= 0 || start <= unit)
      ? { price: start, sqft: startSqft > 0 ? startSqft : null, perSqft: startSqft > 0 ? start / startSqft : null }
      : null;
  return { unit, unitPerSqft, starting };
}

export function isVideoUrl(url?: string | null): boolean {
  return !!url && /\.mp4($|\?)/i.test(url);
}

export function isOptimizedImageHost(src?: string | null): boolean {
  if (!src) return false;
  // Volume uploads stream correctly from /media, but Next's internal image fetch
  // cannot resolve that route reliably on Railway. Serve these originals directly.
  if (/^\/media\//i.test(src)) return false;
  if (src.startsWith("/")) return true;
  try {
    const { hostname, pathname } = new URL(src);
    if (/^(www\.)?fanoproperties\.com$/i.test(hostname) && /^\/media\//i.test(pathname)) return false;
    return OPTIMIZED_IMAGE_HOSTS.some((host) => host.test(hostname));
  } catch {
    return false;
  }
}
