// The copyright line on every Fano Properties page: the website footer and the /lp landing pages.
// It reads "© 2025 FANO PROPERTIES L.L.C · Designed by Ali Raza": the company's legal name first, then
// the designer credit, as the Apple and Google Play developer sign-ups need it. The year is fixed.
export const COPYRIGHT_YEAR = 2025;
export const COPYRIGHT_HOLDER = "FANO PROPERTIES L.L.C";
export const DESIGNER_CREDIT = "Designed by Ali Raza";

export function copyrightLine(): string {
  return `© ${COPYRIGHT_YEAR} ${COPYRIGHT_HOLDER} · ${DESIGNER_CREDIT}`;
}

// The landing-page HTML (lp-pages/*.html and the "List your property" page) still carries the older
// credit, e.g. `© <span id="yr"></span> Fano Properties LLC.`; it is swapped for the line above when
// a page is served. The page's own script writes the current year into the "yr" span, so an empty,
// hidden "yr" span stays behind for it and the fixed year shows. <bdi> keeps the English line in
// order on the Arabic (right-to-left) pages.
const LP_CREDIT = /©\s*<span id="yr">[^<]*<\/span>\s*(?:Fano Properties(?: LLC)?|فانو العقارية)\.?/g;

export function withCopyright(html: string): string {
  return html.replace(LP_CREDIT, `<bdi>${copyrightLine()}<span id="yr" hidden></span></bdi>`);
}
