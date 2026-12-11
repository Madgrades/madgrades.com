import { runInNewContext } from "node:vm";
import { experimental_AstroContainer as AstroContainer } from "astro/container";
import { describe, expect, it, vi } from "vitest";
import { ApiTiming } from "../../api/server/api-timing.ts";
import type { AnalyticsKind } from "../../site/analytics.ts";
import { termName } from "../../i18n/term-name.ts";
import PageLayout from "./page-layout.astro";
import { noFlags } from "../../site/flags/flag-evaluation.ts";

const env = vi.hoisted(
  (): {
    analytics: AnalyticsKind;
    ga4Id: string | undefined;
    vitalsSample: number | undefined;
  } => ({
    analytics: "gtag",
    ga4Id: undefined,
    vitalsSample: undefined,
  }),
);

vi.mock("astro:env/server", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  get ANALYTICS() {
    return env.analytics;
  },
  get GA4_ID() {
    return env.ga4Id;
  },
  get WEB_VITALS_SAMPLE() {
    return env.vitalsSample;
  },
}));

async function render(
  analytics: AnalyticsKind,
  ga4Id: string | undefined,
  vitalsSample?: number,
): Promise<string> {
  env.analytics = analytics;
  env.ga4Id = ga4Id;
  env.vitalsSample = vitalsSample;
  const container = await AstroContainer.create();
  return container.renderToString(PageLayout, {
    partial: false,
    request: new Request("http://localhost:4321/"),
    locals: { look: "parity", apiTiming: new ApiTiming(), flags: noFlags },
    props: {
      title: "Home",
      description: "",
      active: undefined,
      headerSearch: false,
      chrome: {
        search: { subjects: {}, labels: {} as never },
        updatedTerm: termName({ season: "fall", year: 2025 }),
        uptime: { kind: "up", percent: 99.9 },
        now: new Date("2026-06-15T12:00:00Z"),
      },
    },
  });
}

describe("PageLayout's analytics", () => {
  it("loads gtag.js for the GA4 property, vitals from a fifth of views", async () => {
    const html = await render("gtag", "G-TEST");
    expect(html).toContain('data-ga="G-TEST"');
    expect(html).toContain("googletagmanager.com/gtag/js");
    expect(html).toContain('data-vitals-sample="0.2"');
  });

  it("waits for a prerendered page to be shown and counts back-forward restores", async () => {
    const html = await render("gtag", "G-TEST");
    expect(html).toContain("prerenderingchange");
    expect(html).toContain("event.persisted");
  });

  it("tags the beta's config with the experiment, its variant and the beta content group", async () => {
    const page = await openPage({ href: "https://beta.example/?utm_source=x" });
    expect(page.queue()).toEqual([
      ["js", "(date)"],
      [
        "config",
        "G-TEST",
        {
          page_location: "https://beta.example/?utm_source=x",
          experiment: "v2_rollout",
          variant: "new",
          user_properties: { experiment: "v2_rollout", variant: "new" },
          content_group: "beta",
          send_page_view: true,
        },
      ],
    ]);
  });

  it("on madgrades.com, drops the content group and sends one exposure per session", async () => {
    const storage = new Map<string, string>();
    const first = await openPage({
      href: "https://madgrades.example/",
      storage,
      beta: false,
    });
    expect(first.queue()).toEqual([
      ["js", "(date)"],
      [
        "config",
        "G-TEST",
        {
          page_location: "https://madgrades.example/",
          experiment: "v2_rollout",
          variant: "new",
          user_properties: { experiment: "v2_rollout", variant: "new" },
          send_page_view: true,
        },
      ],
      [
        "event",
        "experiment_exposure",
        { experiment_id: "v2_rollout", variant: "new" },
      ],
    ]);
    const second = await openPage({
      href: "https://madgrades.example/search",
      storage,
      beta: false,
    });
    expect(second.queue().map((args) => args[0])).toEqual(["js", "config"]);
  });

  it("names the visitor's own feature flags on every event", async () => {
    const page = await openPage({ flags: "demo-flag,gpa-trends" });
    const config = page.queue()[1]?.[2] as Record<string, unknown>;
    expect(config.flags).toBe("demo-flag,gpa-trends");
    expect(config.user_properties).toEqual({
      experiment: "v2_rollout",
      variant: "new",
      flags: "demo-flag,gpa-trends",
    });
  });

  it("sends no exposure on the beta, which is outside the experiment", async () => {
    const page = await openPage();
    expect(page.queue().map((args) => args[1])).not.toContain(
      "experiment_exposure",
    );
  });

  it("sends each event once through analyticsEvent", async () => {
    const page = await openPage();
    page.window.analyticsEvent?.("share_open", {});
    expect(page.queue().slice(2)).toEqual([["event", "share_open", {}]]);
  });

  it("carries a page left before gtag.js ran to the next page, once", async () => {
    const storage = new Map<string, string>();
    const first = await openPage({ href: "https://beta.example/", storage });
    first.window.analyticsEvent?.("suggestion_choose", {
      search_box: "hero",
      suggestion_kind: "course",
    });
    first.fire("pagehide");
    // Kept for the back-forward cache, the page holds only its setup now.
    expect(first.queue().map((args) => args[0])).toEqual(["js", "config"]);

    const second = await openPage({
      href: "https://beta.example/courses/gxsj",
      storage,
    });
    expect(second.queue()).toEqual([
      ["js", "(date)"],
      [
        "config",
        "G-TEST",
        {
          page_location: "https://beta.example/courses/gxsj",
          experiment: "v2_rollout",
          variant: "new",
          user_properties: { experiment: "v2_rollout", variant: "new" },
          content_group: "beta",
          send_page_view: false,
        },
      ],
      [
        "event",
        "page_view",
        {
          page_location: "https://beta.example/",
          page_title: "Home",
          page_referrer: "",
        },
      ],
      [
        "event",
        "suggestion_choose",
        {
          search_box: "hero",
          suggestion_kind: "course",
          page_location: "https://beta.example/",
        },
      ],
      ["event", "page_view"],
    ]);
    expect(storage.size).toBe(0);
  });

  it("carries nothing once gtag.js has run", async () => {
    const storage = new Map<string, string>();
    const page = await openPage({ storage });
    page.fire("load");
    page.runTimers();
    page.loadScripts();
    page.window.analyticsEvent?.("share_open", {});
    page.fire("pagehide");
    expect(storage.size).toBe(0);
  });

  it("waits for a prerendered page to be shown before it begins", async () => {
    const page = await openPage({ prerendering: true });
    expect(page.queue()).toEqual([]);
    page.window.analyticsEvent?.("share_open", {});
    page.fireDocument("prerenderingchange");
    expect(page.queue().map((args) => args[0])).toEqual([
      "js",
      "config",
      "event",
    ]);
  });

  it("passes WEB_VITALS_SAMPLE to the page", async () => {
    const html = await render("gtag", "G-TEST", 0.5);
    expect(html).toContain('data-vitals-sample="0.5"');
  });

  it("loads nothing when off or without a GA4 property for gtag", async () => {
    for (const html of [
      await render("off", "G-TEST"),
      await render("gtag", undefined),
    ]) {
      expect(html).not.toContain("googletagmanager");
      expect(html).not.toContain("G-TEST");
      expect(html).not.toContain("data-vitals-sample");
    }
  });
});

/**
 * Runs the layout's analytics script against a stand-in browser: enough of
 * window, document and sessionStorage to watch what it queues for gtag.js.
 */
async function openPage(
  options: {
    href?: string;
    storage?: Map<string, string>;
    prerendering?: boolean;
    /** The beta (the default here), or madgrades.com in the rollout. */
    beta?: boolean;
    /** The visitor's own feature flags, as the layout writes them. */
    flags?: string;
  } = {},
) {
  const html = await render("gtag", "G-TEST");
  const code = /<script data-ga="G-TEST"[^>]*>([\s\S]*?)<\/script>/.exec(
    html,
  )?.[1];
  if (code === undefined) {
    throw new Error("no analytics script");
  }
  const storage = options.storage ?? new Map<string, string>();
  const listeners = new Map<string, ((event: object) => void)[]>();
  const documentListeners = new Map<string, (() => void)[]>();
  const timers: (() => void)[] = [];
  const scripts: { onload?: () => void }[] = [];
  const document = {
    currentScript: {
      dataset: {
        ga: "G-TEST",
        vitalsSample: "0.2",
        ...((options.beta ?? true) ? { beta: "" } : {}),
        ...(options.flags === undefined ? {} : { flags: options.flags }),
      },
    },
    prerendering: options.prerendering ?? false,
    title: "Home",
    referrer: "",
    visibilityState: "visible",
    head: {
      append: (script: { onload?: () => void }) => scripts.push(script),
    },
    createElement: () => ({}),
    addEventListener: (type: string, listener: () => void) => {
      documentListeners.set(type, [
        ...(documentListeners.get(type) ?? []),
        listener,
      ]);
    },
  };
  const window: {
    dataLayer?: IArguments[];
    analyticsEvent?: (name: string, params: object) => void;
  } & Record<string, unknown> = {
    document,
    location: { href: options.href ?? "https://beta.example/" },
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
    addEventListener: (type: string, listener: (event: object) => void) => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    setTimeout: (f: () => void) => timers.push(f),
    requestIdleCallback: (f: () => void) => {
      f();
    },
    Date: class {
      toJSON() {
        return "(date)";
      }
    },
  };
  window.window = window;
  runInNewContext(code, window);
  return {
    window,
    /** gtag's queued calls, as plain arrays. */
    queue: (): unknown[][] => {
      const calls = (window.dataLayer ?? []).map((a): unknown[] => [...a]);
      return JSON.parse(JSON.stringify(calls)) as unknown[][];
    },
    fire: (type: string) => {
      for (const listener of listeners.get(type) ?? []) {
        listener({ persisted: false });
      }
    },
    fireDocument: (type: string) => {
      document.prerendering = false;
      for (const listener of documentListeners.get(type) ?? []) {
        listener();
      }
    },
    runTimers: () => {
      for (const timer of timers.splice(0)) {
        timer();
      }
    },
    loadScripts: () => {
      for (const script of scripts) {
        script.onload?.();
      }
    },
  };
}
