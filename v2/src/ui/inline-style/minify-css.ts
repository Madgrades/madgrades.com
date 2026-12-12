// CSS written inline in a page (`<style is:inline set:html>`), kept in a
// `*-css.ts` string so it stays out of the route's stylesheet budget, ships
// minified: no comments (they would ship to every visitor) and no spaces
// that don't change meaning. A space before ":" is kept, since in a
// selector it does (".row :hover" is not ".row:hover"). It does not read
// strings: keep "/*", braces, ";", ",", ">" and ": " out of quoted values
// (content, attribute selectors, url()).
export function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/ ?([{};,>]) ?/g, "$1")
    .replace(/: /g, ":")
    .replaceAll(";}", "}")
    .trim();
}
