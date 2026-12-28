import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { isLab } from "./labs.ts";
import {
  flagRegistry,
  type FlagDefinition,
} from "../src/site/flags/flag-registry.ts";
import {
  ownerCookieName,
  signAccessToken,
  signOwnerCookie,
} from "../src/site/flags/flag-signing.ts";

// The hermetic run (scripts/e2e.ts) gives the server a flag key made for the
// run and hands it to these tests, which sign owner cookies and links with
// it. Against a deployed site the key is not ours to hold, so they skip.
const key = process.env.MADGRADES_FLAG_KEY;
const nowSeconds = (): number => Math.floor(Date.now() / 1000);

// Widened, so these still compile while the registry has no flag of a stage.
const flags: readonly FlagDefinition[] = flagRegistry;
const internalNames = flags.flatMap((flag) =>
  flag.stage.kind === "internal" ? [flag.name] : [],
);
const labsNames = flags.flatMap((flag) =>
  flag.stage.kind === "labs" ? [flag.name] : [],
);

async function ownerCookie(
  context: BrowserContext,
  baseURL: string,
  signingKey: string,
  names: readonly string[],
): Promise<void> {
  await context.addCookies([
    {
      name: ownerCookieName,
      value: signOwnerCookie(signingKey, {
        names,
        expires: nowSeconds() + 3600,
      }),
      url: baseURL,
    },
  ]);
}

async function expectNotFound(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(404);
}

test.describe("feature flags", { tag: "@journey:flags" }, () => {
  test.skip(key === undefined, "needs the hermetic run's MADGRADES_FLAG_KEY");
  const signingKey = key ?? "";

  test("a flagged page is 404 for visitors, links and query parameters", async ({
    page,
  }) => {
    await expectNotFound(page, "/flags/demo");
    await expectNotFound(page, "/flags/demo?demo-flag=1&flags=demo-flag");
    await expectNotFound(page, "/flags");
    await expectNotFound(page, "/flags?token=123.abc");
  });

  test("the owner's link turns a flag on in that browser only", async ({
    page,
    browser,
    baseURL,
  }) => {
    // Each project gets its own expiry: a link works once per server, and
    // two made in the same second would be the same link.
    const offset = test.info().project.name === "phone" ? 301 : 300;
    const token = signAccessToken(signingKey, nowSeconds() + offset);
    await page.goto(`/flags?token=${token}`);
    await expect(page).toHaveURL(/\/flags$/);
    const row = page.locator("[data-flag='demo-flag']");
    await expect(row).not.toHaveAttribute("data-flag-on");
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");

    const response = await page.goto("/flags/demo");
    expect(response?.status()).toBe(200);
    await expect(page.locator("[data-demo-flag-page]")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "noindex",
    );
    const headers = response?.headers() ?? {};
    expect(headers["cache-control"]).toBe("private, no-store");
    expect(headers["x-robots-tag"]).toBe("noindex");
    expect(headers.vary).toContain("Cookie");
    const labsLink = page.locator("[data-experiments-on]");
    await expect(labsLink).toHaveText("Labs · 1 on");
    await expect(labsLink).toHaveAttribute("href", "/flags");

    // The same link works once.
    await expectNotFound(page, `/flags?token=${token}`);

    // Another browser sees none of it.
    const other = await browser.newPage({ baseURL: baseURL ?? "" });
    await expectNotFound(other, "/flags/demo");
    await other.goto("/");
    await expect(other.locator("[data-experiments-on]")).toHaveCount(0);
    await expect(other.locator('meta[name="robots"]')).toHaveCount(0);
    await other.close();

    // Forgetting the browser turns everything off.
    await page.goto("/flags");
    await page.locator("[data-flags-forget]").click();
    await expectNotFound(page, "/flags/demo");
  });

  test("a forged owner cookie and a crawler with a real one get nothing", async ({
    page,
    context,
    browser,
    baseURL,
  }) => {
    await ownerCookie(context, baseURL ?? "", "o".repeat(32), internalNames);
    await expectNotFound(page, "/flags/demo");

    const crawler = await browser.newContext({
      baseURL: baseURL ?? "",
      userAgent: "Mozilla/5.0 (compatible; Googlebot/2.1)",
    });
    await ownerCookie(crawler, baseURL ?? "", signingKey, internalNames);
    await expectNotFound(await crawler.newPage(), "/flags/demo");
    await crawler.close();
  });

  test("another site can't post a flag form", async ({ request }) => {
    const response = await request.post("/labs", {
      headers: { origin: "https://evil.example" },
      form: { flag: "demo-flag", on: "1" },
      maxRedirects: 0,
    });
    expect(response.status()).toBe(403);
    expect(response.headers()["set-cookie"]).toBeUndefined();
  });

  test("a malformed flag post is 400 or 422, never a 500", async ({
    context,
    baseURL,
  }) => {
    const origin = new URL(baseURL ?? "").origin;
    await ownerCookie(context, baseURL ?? "", signingKey, internalNames);
    const posts: {
      readonly what: string;
      readonly headers?: Record<string, string>;
      readonly data?: string;
      readonly status: number;
    }[] = [
      { what: "no body, no Content-Type", status: 400 },
      {
        what: "a JSON body",
        headers: { "content-type": "application/json" },
        data: '{"flag":"demo-flag","on":"1"}',
        status: 400,
      },
      {
        what: "a broken multipart body",
        headers: { "content-type": "multipart/form-data; boundary=x" },
        data: "junk",
        status: 400,
      },
      {
        what: "a form missing a field",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        data: "flag=demo-flag",
        status: 400,
      },
      {
        what: "a form naming no such flag",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        data: "flag=no-such-flag&on=1",
        status: 422,
      },
    ];
    for (const path of ["/labs", "/flags"]) {
      for (const post of posts) {
        const response = await context.request.post(path, {
          headers: { origin, ...post.headers },
          ...(post.data === undefined ? {} : { data: post.data }),
          maxRedirects: 0,
        });
        expect(response.status(), `${path}: ${post.what}`).toBe(post.status);
        expect(response.headers()["set-cookie"]).toBeUndefined();
      }
    }
    // An internal flag is not one /labs can turn on.
    const labs = await context.request.post("/labs", {
      headers: { origin },
      form: { flag: "demo-flag", on: "1" },
      maxRedirects: 0,
    });
    expect(labs.status()).toBe(422);
  });

  test("Labs is a public page linked from the footer", async ({ page }) => {
    test.skip(labsNames.length === 0, "nothing is in Labs");
    const response = await page.goto("/about");
    expect(response?.status()).toBe(200);
    await page.locator("footer.site-footer a[href='/labs']").click();
    await expect(page).toHaveURL(/\/labs$/);
    await expect(page.locator("h1")).toHaveText("Labs");
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });
});

test.describe("Labs", { tag: "@journey:flags" }, () => {
  const links = flags.flatMap(({ name, stage }) =>
    stage.kind === "labs"
      ? [stage.page, stage.example].flatMap((path) =>
          path === undefined ? [] : [{ name, path }],
        )
      : [],
  );
  for (const { name, path } of links) {
    test(`links ${name} to a page that answers once it is on`, async ({
      page,
      context,
      baseURL,
    }) => {
      await context.addCookies([
        { name: "mg_labs", value: name, url: baseURL ?? "" },
      ]);
      await page.goto("/labs");
      const link = page.locator(`[data-flag='${name}'] [data-flag-page]`);
      await expect(link).toHaveAttribute("href", path);
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
    });
  }

  test("a lab page's link says which lab to turn on", async ({ page }) => {
    test.skip(!isLab("majors"), "launched");
    const response = await page.goto("/majors/computer-sciences-bs");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toHaveText("This page is in Labs");
    await page.getByRole("link", { name: "Go to Labs" }).click();
    await expect(page).toHaveURL(/\/labs#flag-majors$/);
    await expect(page.locator("#flag-majors")).toBeInViewport();
  });

  test("a press keeps the page where it was", async ({ page }) => {
    await page.goto("/labs");
    const row = page.locator("[data-flag]").last();
    test.skip((await row.count()) === 0, "nothing is in Labs");
    await row.scrollIntoViewIfNeeded();
    const scrolled = await page.evaluate(() => window.scrollY);
    await row.getByRole("button", { name: "Turn on" }).click();
    await expect(row).toHaveAttribute("data-flag-on", "");
    await expect(row.getByRole("button", { name: "Turn off" })).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
  });
});

// Key pages render with every flag off and with every flag on, so neither
// state breaks a page.
const keyPages = [
  "/",
  "/search?query=math",
  "/courses/gxsj",
  "/courses/ngri/introduction-to-psychology",
  "/courses/nzbq",
  "/subjects/600",
  "/explore",
  "/subjects",
  "/labs",
];

test.describe("key pages with every flag", { tag: "@journey:flags" }, () => {
  test.skip(key === undefined, "needs the hermetic run's MADGRADES_FLAG_KEY");

  for (const state of ["off", "on"] as const) {
    test(`render with every flag ${state}`, async ({
      page,
      context,
      baseURL,
    }) => {
      if (state === "on") {
        await ownerCookie(context, baseURL ?? "", key ?? "", internalNames);
        if (labsNames.length > 0) {
          await context.addCookies([
            { name: "mg_labs", value: labsNames.join("_"), url: baseURL ?? "" },
          ]);
        }
      }
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      for (const path of keyPages) {
        const response = await page.goto(path);
        expect(response?.status(), path).toBe(200);
        await expect(page.locator("main#content"), path).toBeVisible();
        await expect(page.locator("[data-experiments-on]"), path).toHaveCount(
          state === "on" && internalNames.length + labsNames.length > 0 ? 1 : 0,
        );
      }
      expect(errors).toEqual([]);
    });
  }
});
