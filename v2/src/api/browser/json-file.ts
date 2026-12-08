const loaded = new Map<string, Promise<unknown>>();

/**
 * A JSON file from this site, fetched once per page; undefined when it
 * can't be loaded. For files named by their contents
 * (src/site/hashed-json.ts), which the browser keeps across pages.
 */
export function loadJsonFile(url: string): Promise<unknown> {
  let file = loaded.get(url);
  if (file === undefined) {
    file = fetch(url)
      .then((response) => (response.ok ? response.json() : undefined))
      .catch(() => undefined);
    loaded.set(url, file);
  }
  return file;
}
