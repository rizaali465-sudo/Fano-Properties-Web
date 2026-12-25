// The copyright line on every Fano Properties page: the website footer and the /lp landing pages.
// The year is fixed on purpose, so it does not move on with the calendar.
const COPYRIGHT_LINE = "© 2025 FANO PROPERTIES L.L.C · Designed by Ali Raza";

export function copyrightLine(): string {
  return COPYRIGHT_LINE;
}

// The landing-page HTML (lp-pages/*.html and the "List your property" page) still carries the older
// credit, e.g. `© <span id="yr"></span> Fano Properties LLC.`; it is swapped for the line above when
// a page is served. The page's own script writes the current year into #yr and stops with an error
// if it is missing, so an empty hidden #yr stays behind; <bdi> keeps the English line in order on
// the Arabic (right-to-left) pages.
const LP_CREDIT = /©\s*<span id="yr">[^<]*<\/span>\s*(?:Fano Properties(?: LLC)?|فانو العقارية)\.?/g;

export function withCopyright(html: string): string {
  return html.replace(LP_CREDIT, `<bdi>${COPYRIGHT_LINE}</bdi><span id="yr" hidden></span>`);
}
