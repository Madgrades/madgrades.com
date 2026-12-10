/**
 * Fetches an HTML document from this site with abort support, returning
 * undefined when the request fails or returns a non-OK status.
 */
export async function fetchPageHtml(
  url: string,
  signal: AbortSignal,
): Promise<string | undefined> {
  try {
    const response = await fetch(url, {
      signal,
      headers: { Accept: "text/html" },
    });
    if (!response.ok) {
      return undefined;
    }
    return await response.text();
  } catch {
    return undefined;
  }
}
