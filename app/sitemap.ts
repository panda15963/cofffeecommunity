import type { MetadataRoute } from "next";
import { io } from "next/cache";
import { getPublicTourSlugs } from "@/lib/domain/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await io();
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    "https://brew-atlas.vercel.app";

  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${siteUrl}/`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/bean-map`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/cafe-map`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/beans`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${siteUrl}/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const tourSlugs = await getPublicTourSlugs();
  const tourRoutes: MetadataRoute.Sitemap = tourSlugs.map((t) => ({
    url: `${siteUrl}/tours/${encodeURIComponent(t.share_slug)}`,
    lastModified: new Date(t.updated_at),
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  return [...staticRoutes, ...tourRoutes];
}
