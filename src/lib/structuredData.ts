import {
  canonicalUrl,
  HOME,
  polymerLabel,
  PREDICTOR,
  SITE_NAME,
  SITE_URL,
  type Page,
} from "./pages";

function jsonLd(data: object): string {
  const json = JSON.stringify({ "@context": "https://schema.org", ...data });
  // "<" could otherwise end the script element
  return `<script type="application/ld+json">${json.replace(/</g, "\\u003c")}</script>`;
}

/** The structured data about the page for search engines, as script elements. */
export function structuredDataHtml(page: Page): string {
  if (page !== HOME && page !== PREDICTOR && !page.polymer) return "";

  const webApplication = {
    "@type": "WebApplication",
    "@id": `${SITE_URL}#app`,
    name: SITE_NAME,
    url: SITE_URL,
    description: HOME.description,
    image: `${SITE_URL}icon-512.png`,
    applicationCategory: "EducationalApplication",
    operatingSystem: "Any",
    browserRequirements: "Requires JavaScript and WebAssembly",
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
  };
  if (!page.polymer) return jsonLd(webApplication);

  const breadcrumbs: [string, Page][] = [
    [SITE_NAME, HOME],
    ["Prediction", PREDICTOR],
    [polymerLabel(page.polymer), page],
  ];
  return (
    jsonLd(webApplication) +
    jsonLd({
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map(([name, item], index) => ({
        "@type": "ListItem",
        position: index + 1,
        name,
        item: canonicalUrl(item),
      })),
    })
  );
}
