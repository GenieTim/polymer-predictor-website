import { getPagePath, HOME, resolvePage } from "#lib/pages.ts";

// Redirects variants of a page's URL, e.g. with other capitalization, to the
// canonical one
const { hash, pathname, search } = window.location;

// Links of the form /#/predictor were in use before every page had its own file
const isLegacyLink = hash.startsWith("#/");
const page = resolvePage(
  isLegacyLink
    ? hash.slice(2).split(/[?#]/)[0]!
    : pathname.slice(getPagePath(HOME).length)
);

if (page && (isLegacyLink || pathname !== getPagePath(page))) {
  window.location.replace(
    getPagePath(page) + search + (isLegacyLink ? "" : hash)
  );
}
