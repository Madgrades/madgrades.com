import type { APIRoute } from "astro";
import { apiDataVersion } from "../api/server/site-api.ts";
import { versionResponse } from "./version.ts";

/** GET /version.json: see versionResponse. */
export const GET: APIRoute = async () =>
  versionResponse(
    await apiDataVersion(),
    import.meta.env.PUBLIC_GIT_REV ?? "dev",
  );
