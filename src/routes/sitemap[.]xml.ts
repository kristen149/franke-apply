import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { getAllPosts } from "@/lib/blogData";

const BASE_URL = "https://frankeapply.com";
const STYLESHEET = "/sitemap.xsl";
const LASTMOD = new Date().toISOString().split("T")[0];

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
  lastmod?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "weekly", priority: "1.0", lastmod: LASTMOD },
          { path: "/pricing", changefreq: "monthly", priority: "0.9", lastmod: LASTMOD },
          { path: "/privacy", changefreq: "yearly", priority: "0.3", lastmod: LASTMOD },
          { path: "/terms", changefreq: "yearly", priority: "0.3", lastmod: LASTMOD },
          { path: "/impressum", changefreq: "yearly", priority: "0.3", lastmod: LASTMOD },
          { path: "/blog", changefreq: "weekly", priority: "0.6", lastmod: LASTMOD },
        ];

        const blogPosts = getAllPosts();
        const blogEntries: SitemapEntry[] = blogPosts.map((p) => ({
          path: `/blog/${p.slug}`,
          changefreq: "weekly",
          priority: "0.6",
          lastmod: p.date,
        }));

        const allEntries = [...entries, ...blogEntries];

        const urls = allEntries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            `    <lastmod>${e.lastmod}</lastmod>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
