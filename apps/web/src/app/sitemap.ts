import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const routes = [
    "",
    "/shop",
    "/track-order",
    "/faq",
    "/pages/about-us",
    "/pages/contact-us",
    "/pages/privacy-policy",
    "/pages/terms-and-conditions",
    "/pages/return-policy",
    "/pages/shipping-policy",
  ];
  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" || route === "/shop" ? "daily" : "monthly",
    priority: route === "" ? 1 : route === "/shop" ? 0.9 : 0.6,
  }));
}
