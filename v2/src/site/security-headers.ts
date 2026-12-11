/**
 * Baseline browser security headers applied to every response in middleware.
 * HTML pages get a Content-Security-Policy compatible with Astro's inlined
 * styles and layout scripts, GA4 analytics, search ads, and chart PNG export.
 * Non-HTML responses (including inline registrar PDFs at `/sources/pdf/*.pdf`)
 * receive `frame-ancestors 'none'` without `object-src 'none'` so browser PDF
 * viewers still render them inline in top-level tabs.
 */
export const htmlContentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://adservice.google.com https://partner.googleadservices.com https://tpc.googlesyndication.com https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://fundingchoicesmessages.google.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://cloudflareinsights.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://www.google.com https://stats.g.doubleclick.net https://www.googletagmanager.com https://pagead2.googlesyndication.com https://googleads.g.doubleclick.net https://ep1.adtrafficquality.google https://ep2.adtrafficquality.google https://csi.gstatic.com https://fundingchoicesmessages.google.com",
  "frame-src https://googleads.g.doubleclick.net https://tpc.googlesyndication.com https://pagead2.googlesyndication.com https://ep2.adtrafficquality.google https://www.google.com https://fundingchoicesmessages.google.com",
].join("; ");

export const nonHtmlContentSecurityPolicy = "frame-ancestors 'none'";

export const permissionsPolicy =
  "camera=(), geolocation=(), microphone=(), payment=(), usb=()";

/** Baseline security headers for a response with the given `contentType`. */
export function securityHeadersFor(
  contentType: string | null,
): readonly (readonly [string, string])[] {
  const isHtml = contentType?.startsWith("text/html") === true;
  return [
    ["x-content-type-options", "nosniff"],
    ["x-frame-options", "DENY"],
    ["referrer-policy", "strict-origin-when-cross-origin"],
    ["permissions-policy", permissionsPolicy],
    [
      "content-security-policy",
      isHtml ? htmlContentSecurityPolicy : nonHtmlContentSecurityPolicy,
    ],
  ];
}
