import { prisma } from "@fano/db";
import type { PropertyFilters } from "@fano/types";
import { cached, CACHE_TAGS } from "@/lib/cache";
import { publicAgent } from "@/lib/queries/agents";
import { placeOnMap } from "@/lib/dubai-areas";

// Prisma returns Decimal objects for price/lat/lng which can't cross the
// Server → Client Component boundary. Convert them to plain numbers here.
function serialize<T extends { price: unknown; startingPrice?: unknown; lat?: unknown; lng?: unknown }>(p: T) {
  return {
    ...p,
    price: Number(p.price),
    startingPrice: p.startingPrice != null ? Number(p.startingPrice) : null,
    lat: p.lat != null ? Number(p.lat) : null,
    lng: p.lng != null ? Number(p.lng) : null,
  };
}

async function getFeaturedPropertiesUncached(limit = 6) {
  const rows = await prisma.property.findMany({
    where: { featured: true, published: true },
    take: limit,
    orderBy: { createdAt: "desc" },
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });
  return rows.map(serialize);
}

async function getPropertiesUncached(filters: PropertyFilters = {}) {
  const {
    search,
    category,
    unitType,
    propertyType,
    listingType,
    city,
    minPrice,
    maxPrice,
    minBedrooms,
    featured,
    page = 1,
    pageSize = 12,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = filters;

  const where = {
    published: true,
    ...(search && {
      OR: [
        { title: { contains: search, mode: "insensitive" as const } },
        { location: { contains: search, mode: "insensitive" as const } },
        { city: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(category === "commercial" && { propertyType: "commercial" as const }),
    ...(category === "residential" && { propertyType: { not: "commercial" as const } }),
    ...(propertyType && { propertyType }),
    ...(unitType === "offices"
      ? { unitType: { in: ["office_floor" as const, "office_space" as const] } }
      : unitType && { unitType }),
    ...(listingType && { listingType }),
    ...(city && { city: { contains: city, mode: "insensitive" as const } }),
    ...(minPrice !== undefined && { price: { gte: minPrice } }),
    ...(maxPrice !== undefined && { price: { lte: maxPrice } }),
    ...(minBedrooms !== undefined && { bedrooms: { gte: minBedrooms } }),
    ...(featured !== undefined && { featured }),
  };

  const [data, total] = await Promise.all([
    prisma.property.findMany({
      where,
      take: pageSize,
      skip: (page - 1) * pageSize,
      orderBy: { [sortBy]: sortOrder },
      include: { images: { orderBy: { position: "asc" }, take: 1 } },
    }),
    prisma.property.count({ where }),
  ]);

  return {
    data: data.map(serialize),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  };
}

async function getPropertyBySlugUncached(slug: string) {
  const row = await prisma.property.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { position: "asc" } },
      agent: true,
    },
  });
  if (!row) return null;
  // Hidden agent contact details never reach the browser
  return { ...serialize(row), agent: row.agent && publicAgent(row.agent) };
}

async function getRelatedPropertiesUncached(propertyId: string, propertyType: string, limit = 3) {
  const rows = await prisma.property.findMany({
    where: {
      published: true,
      propertyType: propertyType as never,
      NOT: { id: propertyId },
    },
    take: limit,
    orderBy: { createdAt: "desc" },
    include: { images: { orderBy: { position: "asc" }, take: 1 } },
  });
  return rows.map(serialize);
}

// Raw SQL so Prisma's @updatedAt is not bumped by a page view (sitemap lastmod uses updatedAt)
export async function incrementPropertyViewCount(id: string) {
  return prisma.$executeRaw`UPDATE "properties" SET "viewCount" = "viewCount" + 1 WHERE "id" = ${id}`;
}

// Every published listing for the homepage map: just what the map needs, no prices or photos
async function getMapPropertiesUncached() {
  const rows = await prisma.property.findMany({
    where: { published: true },
    take: 60,
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    select: {
      slug: true,
      title: true,
      location: true,
      city: true,
      propertyType: true,
      listingType: true,
      unitType: true,
      lat: true,
      lng: true,
      coverImage: true,
    },
  });
  return placeOnMap(
    rows.map((r: (typeof rows)[number]) => ({
      ...r,
      lat: r.lat != null ? Number(r.lat) : null,
      lng: r.lng != null ? Number(r.lng) : null,
    }))
  );
}

export const getMapProperties = cached(getMapPropertiesUncached, "getMapProperties", [CACHE_TAGS.properties]);
export const getFeaturedProperties = cached(getFeaturedPropertiesUncached, "getFeaturedProperties", [CACHE_TAGS.properties]);
export const getProperties = cached(getPropertiesUncached, "getProperties", [CACHE_TAGS.properties]);
export const getPropertyBySlug = cached(getPropertyBySlugUncached, "getPropertyBySlug", [CACHE_TAGS.properties]);
export const getRelatedProperties = cached(getRelatedPropertiesUncached, "getRelatedProperties", [CACHE_TAGS.properties]);
