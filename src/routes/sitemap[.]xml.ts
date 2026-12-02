import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { routeTree } from "@/routeTree.gen";
import { APP_URL } from "@/lib/supabase-config";

const BASE_URL = APP_URL;

interface SitemapEntry {
  path: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

// Manual priority/changefreq overrides — everything else falls back to defaults.
const META: Record<string, Pick<SitemapEntry, "changefreq" | "priority">> = {
  "/": { changefreq: "weekly", priority: "1.0" },
  "/register": { changefreq: "monthly", priority: "0.8" },
  "/login": { changefreq: "monthly", priority: "0.5" },
  "/help": { changefreq: "monthly", priority: "0.7" },
  "/privacy": { changefreq: "yearly", priority: "0.4" },
  "/terms": { changefreq: "yearly", priority: "0.4" },
};

// Routes excluded from the sitemap: anything requiring auth, dynamic
// segments without enumeration, API endpoints, and the sitemap itself.
function isPublicIndexable(path: string): boolean {
  if (path.includes("$")) return false; // dynamic param
  if (path.startsWith("/api")) return false;
  if (path.startsWith("/portal")) return false; // client-portal is auth-gated
  if (path === "/sitemap.xml") return false;
  if (path === "/verify-email" || path === "/reset-password" || path === "/forgot-password") return false;
  // Authenticated app shell — these live under the _authenticated layout
  // and are excluded by checking the generated route list below.
  return true;
}

function buildEntries(): SitemapEntry[] {
  // Pull public routes from FileRoutesByTo at build time via the generated tree.
  // The tree's children objects expose `fullPath` strings.
  const seen = new Set<string>();
  const out: SitemapEntry[] = [];

  function walk(node: any) {
    if (!node) return;
    const fp = node.fullPath as string | undefined;
    if (fp && !seen.has(fp) && isPublicIndexable(fp)) {
      // Exclude authenticated app routes (their id begins with /_authenticated)
      const id = (node.id as string) ?? "";
      if (!id.startsWith("/_authenticated") && !id.includes("_app")) {
        seen.add(fp);
        out.push({ path: fp || "/", ...(META[fp] ?? { changefreq: "monthly", priority: "0.5" }) });
      }
    }
    const kids = (node.children ?? {}) as Record<string, any>;
    for (const k of Object.values(kids)) walk(k);
  }
  walk(routeTree as any);

  // Ensure root is present
  if (!seen.has("/")) out.unshift({ path: "/", ...META["/"] });
  return out;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const urls = buildEntries().map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ].filter(Boolean).join("\n"),
        );
        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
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