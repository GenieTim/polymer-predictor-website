import { canonicalUrl, pages } from "#lib/pages.ts";

export const prerender = true;

export function GET() {
  const urls = pages
    .filter((page) => page.indexed)
    .map((page) => `  <url><loc>${canonicalUrl(page)}</loc></url>\n`);
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join("")}</urlset>
`,
    { headers: { "Content-Type": "application/xml" } }
  );
}
