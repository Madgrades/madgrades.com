# Feature flags

New features ship to madgrades.com turned off. The owner turns them on
in their own browser to try them on the live site, we improve them there,
and nobody else sees them until they are ready. There is no separate
preview site. Decision and reasons: docs/DECISIONS.md, "Features ship
behind server-side flags" (#694).

## How it works

Every flag is one entry in `v2/src/site/flags/flag-registry.ts`: its name,
what it does, who owns it, when it was added, how it gets removed, and
its stage:

| Stage | Who has it on | How |
| --- | --- | --- |
| `internal` | only browsers holding the owner's signed cookie | `/flags`, reached through a one-time link (below) |
| `labs` | any visitor who turns it on | the public `/labs` page, linked from the footer |
| `launched` | everyone | nothing to do; remove the flag within 30 days |

The middleware works out each request's flags once
(`v2/src/site/flags/flag-settings.ts`, `flag-evaluation.ts`) and puts
them in `Astro.locals.flags`. Pages and components ask
`isFlagOn(Astro.locals.flags, "name")`. A flag that is off renders
nothing: its markup, its CSS and its islands are never sent, so it costs
other visitors no page weight.

- **Never from a link.** No query parameter turns a flag on. `internal`
  needs the cookie signed with `MADGRADES_FLAG_KEY` (HMAC-SHA256), which
  only the server holds; a forged, edited or expired cookie counts for
  nothing. `labs` needs the visitor's own press on `/labs`.
- **Crawlers never get flags.** A crawler's user agent gets launched flags only, whatever cookies it
  sends.
- **Private pages.** While a visitor has any `internal` or `labs` flag
  on, every answer to them is `Cache-Control: private, no-store`,
  `X-Robots-Tag: noindex`, `Vary: Cookie`, and pages carry
  `<meta name="robots" content="noindex">`. Nothing a flagged visitor
  sees is kept by Cloudflare or a shared cache or indexed.
- **Routes behind a flag are 404** when it is off, and stay out of the
  sitemap, llms.txt, the footer and the menu until their flag is launched
  (step 6). While visitors can turn it
  on, that 404 says the page is in Labs and links to its row
  (`v2/src/features/flags/lab-off/`), so a link shared by someone who has
  it on is not a dead end. `/search` says the same above its results when
  a link filters by a catalog tag. Everyone without the flag gets the same
  answer.
- **The footer's Labs link.** While any of their own flags are on, the
  footer's Labs link reads "Labs · 2 on" and goes to `/flags` (the owner)
  or `/labs` (everyone else). The header shows nothing, so it looks the
  same with Labs on or off (owner, 2026-12-13).
- **GA4.** Every event carries `flags`, such as `demo-flag,catalog-tags`
  (docs/ANALYTICS.md).

### With Cloudflare

Cloudflare caches some of madgrades.com's pages (docs/DEPLOYMENT.md, "Edge
cache"). Its rule skips requests with the `mg_flags` or `mg_labs` cookie,
and the site answers a flagged visitor `private, no-store`, so a flagged
page can't reach another visitor.

## Turning on an unfinished feature (the owner)

1. Make a link on the host (it works once, for 10 minutes; the key never
   leaves the container):

   ```sh
   docker exec web /nodejs/bin/node scripts/flags-link.ts
   ```

   It prints `https://<the site>/flags?token=...`; the
   `variant=new` it adds on madgrades.com is left from the rollout.
2. Open the link in the browser you want the features in. It lands on
   `/flags`, now without the token, which lists every unfinished feature.
   Press **Turn on** beside one.
3. Browse the site as usual; the footer's Labs link says "Labs · 1 on".
   The browser keeps access for 30 days. **Forget this browser** on
   `/flags` turns everything off and removes the access.

Anyone without the cookie gets a 404 at `/flags`, whatever they put in
the URL. A used or expired link is a 404 too; make a new one.

## Turning a feature off for everyone (kill switch)

Set `MADGRADES_FLAGS_OFF` in the host's `.env` to the flag names,
separated by commas (or `*` for every flag), and recreate the site's
container from the directory of its Compose file:

```sh
echo 'MADGRADES_FLAGS_OFF=catalog-tags' >> .env && docker compose up -d web
```

No build or deploy. Pages Cloudflare already holds can show a launched flag
for up to 2 hours (docs/DEPLOYMENT.md, "Edge cache"). The flag is off for everyone, launched flags
included, and `/labs` shows it as paused. A name that matches no flag is
logged as a warning and ignored, so a typo never stops the site. Remove
the line and run `docker compose up -d web` again to undo.

## How to ship a feature behind a flag

1. **Add the flag.** One entry in `flagRegistry`
   (`v2/src/site/flags/flag-registry.ts`): a lowercase hyphenated name,
   what it does, the owner, `stage: { kind: "internal" }`, today's date,
   and what to delete when it goes. The name type (`FlagName`) comes from
   the list, so code can only ask for flags that exist.
2. **Hide the code path.** In the page or component:

   ```astro
   {isFlagOn(Astro.locals.flags, "catalog-tags") && <CatalogTags ... />}
   ```

   A whole new route answers 404 while off:

   ```astro
   if (!isFlagOn(Astro.locals.flags, "majors")) {
     return labOff(Astro, "majors");
   }
   ```

   An island gets what it needs as props from the page that checked the
   flag; it never reads cookies itself. Where a page has to be announced
   (the sitemap, llms.txt, the footer, the phone menu), ask
   `isLaunched(flags, "majors")` instead, so launching is a change to the
   registry alone.
3. **Test both states.** Component tests render it with the flag on and
   off (pass `locals.flags`, or `noFlags` from `flag-evaluation.ts`). The
   e2e suite's "key pages with every flag" test loads the main pages with
   every flag on and every flag off; add the feature's own page to
   `keyPages` in `v2/e2e/flags.spec.ts` if it has one, and to
   `v2/scripts/html-budgets.ts` and `perf-budget.ts` with `labs`. E2e specs
   turn a feature on with `turnOn` from `v2/e2e/labs.ts` and skip what only
   holds before launch with `isLab`, so they pass in either stage.
4. **Merge and deploy as usual.** It is off for everyone. The owner turns
   it on through `/flags` and we improve it on the live site.
5. **Open it to visitors (optional).** Change the stage to
   `{ kind: "labs", title, summary }`. Write the title and the one line
   for a first-year student (what it does for them, in plain words, no
   "flag" or "beta") and translate the messages. Add `page`, the page it
   adds, or `example`, an existing page that shows it: `/labs` links to it
   once the feature is on. No screenshot, which goes out of date with each
   change and shows one language. Rewrite `removal` to start "After
   launch," and say what stays, since that note is what a later cleanup
   follows. It appears on `/labs`.
6. **Launch**, only on the owner's yes to that feature (2026-12-25).
   Change the stage to `{ kind: "launched", launched:
   "<today>" }`. It is on for everyone, crawlers included. The sitemap,
   llms.txt, the footer and phone menu links and the cache warm-up follow
   by themselves. Check first that its pages are in both budgets above, and
   after the deploy that `/sitemap.xml` and `/llms.txt` name them. `/labs`
   leaves the footer and the sitemap once no feature is left to try.
7. **Remove the flag** within 30 days of launch: delete the registry
   entry, every `isFlagOn` that names it (the type checker finds them)
   and the off branch. `flag-registry.test.ts` fails once a launched flag
   is older than 30 days.

`demo-flag`, which shows the test page `/flags/demo`, proves the system
end to end; it is removed with the first real feature that ships behind
a flag.

## Configuration

| Variable | Class | What it does |
| --- | --- | --- |
| `MADGRADES_FLAG_KEY` | Feature (required in production) | signs the owner's cookie and links; at least 32 characters. Make one on the host with `openssl rand -base64 48` straight into `.env`, never printed. Changing it signs every browser out of `/flags` |
| `MADGRADES_FLAGS_OFF` | Optional | the kill switch above |

Local development: without `MADGRADES_FLAG_KEY` in `v2/.env`, no
`internal` flag can be on. With one there, run
`node --env-file=.env scripts/flags-link.ts` in `v2/` for a local link.
The hermetic e2e run makes its own key (`v2/scripts/e2e.ts`).
