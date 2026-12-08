/** How the server reaches api-v2; read once from the environment. */
export interface ApiConfig {
  /** api-v2's base URL, called over gRPC on HTTP/2, such as `http://api-v2:8080`. */
  readonly apiUrl: string;
  /** The madgrades.com site key; it works only with `siteOrigin`. */
  readonly siteKey: string;
  /** This site's origin, sent as `Origin` with every call. */
  readonly siteOrigin: string;
}
