import type { APIRoute } from "astro";

// Chrome's private prefetch proxy reads this before prefetching our pages
// from search results. A 404 already means "go ahead"; saying so outright
// keeps the path out of 404 reviews and leaves one place to lower the
// fraction if prefetches ever cost too much (#758).
export const GET: APIRoute = () =>
  new Response(
    JSON.stringify([{ user_agent: "prefetch-proxy", fraction: 1 }]),
    {
      headers: {
        "content-type": "application/trafficadvice+json",
        "cache-control": "public, max-age=86400",
      },
    },
  );
