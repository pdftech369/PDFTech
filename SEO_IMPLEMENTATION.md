# PDFTech SEO implementation and deployment

## Implemented architecture

The existing static esbuild architecture remains in place. No framework or dependency was added. `src/tools.js` is the lightweight authoritative catalog, shared by routing, page generation and the processing engine. `src/pdf-engine.js` re-exports the existing metadata/helpers so callers remain compatible, but app operations load the engine only when files are inspected or processed. `src/signature-editor.js` also loads PDF rendering on demand.

`src/tool-content.js` contains operation-specific guidance for all 103 tools, supported input/settings, four steps, visible FAQs, related tools, SEO metadata and matching JSON-LD. The runtime app and generated HTML share that content. The upload workspace remains above the guide. The generated homepage contains all tool cards in initial HTML and the runtime retains its filters/search. Existing tool IDs and clean canonical URLs are preserved; no duplicate keyword routes were added.

`scripts/page.mjs` centralizes metadata and static page output. `scripts/routes.mjs` builds tool pages, homepage, 20 blog articles, five information pages, 404, sitemap, robots, llms and redirect rules. Blog articles continue to load without the tool app or PDF libraries. The build produces 130 canonical indexable URLs (home + 103 tools + blog index + 20 posts + five information pages).

## Page content and structured data

- Every canonical page has one H1, unique title/description, an absolute HTTPS canonical, consistent Open Graph/Twitter text and crawlable content.
- All tool pages contain a WebApplication, BreadcrumbList and FAQPage alongside the shared Organization/WebSite graph. Free access is reflected in `isAccessibleForFree` and a zero-priced Offer; no reviews or ratings are fabricated.
- FAQ JSON-LD is generated from visible questions/answers. It does not imply FAQ rich-result eligibility. Blog Article markup retains a real brand author without invented publication dates; collection pages use ItemList.
- About, Contact, FAQ, Privacy policy and Terms link from every page. The public support address is the user-supplied `pdftechsupport@gmail.com` in `site.config.json`. No operator name, physical address, jurisdiction, certification or customer count was invented.
- `llms.txt` describes the implementation and links to public pages and tools. It is experimental, not a special ranking requirement or guarantee of AI citations.
- Sitemaps are generated identically at `sitemap.xml`, `src/sitemap.xml` and `dist/sitemap.xml`. Canonical indexable pages only; 404 and aliases are excluded. No unreliable lastmod dates are emitted.

## Performance and accessibility

The app is minified, uses an explicit list of icons rather than the full icon registry, and separates metadata from processing libraries. PDF.js/pdf-lib and processing code are no longer in the initial static import graph. Office, OCR and other format-specific engines remain on demand. Remote font CSS was removed in favor of system fonts, reducing third-party requests and font swaps while keeping the existing layout/colors.

Byte baseline before this pass: 2,268,280 bytes across five initial app modules, or 492,047 bytes with each module gzip-compressed. The app entry alone was 762,985 bytes. Updated measurements are recorded in `SEO_AUDIT.md`. These figures exclude HTML/CSS, dynamic operations, browser cache and transport overhead. They are not Lighthouse or real-user LCP/INP/CLS measurements. Validate the requested thresholds on production mobile traffic: LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 at the 75th percentile.

Existing skip links, visible focus, reduced-motion rules, explicit brand-image dimensions and responsive layout remain. Removing the root base URL fixes same-page article anchors and tool skip navigation. Guides use semantic article/section/nav/list elements. No ad placements or scripts were inserted near upload, signing, processing or download controls.

## Build-time configuration

Set public values in your host’s build environment or PowerShell before building. `.env.example` documents supported names; this project does not automatically load `.env` files.

```powershell
$env:GA_MEASUREMENT_ID = 'G-YOURREALID'
$env:GOOGLE_SITE_VERIFICATION = 'your-real-google-meta-token'
$env:BING_SITE_VERIFICATION = 'your-real-bing-meta-token'
$env:PDFTECH_OPERATOR = 'your-actual-operator-name'
$env:PDFTECH_JURISDICTION = 'your-actual-jurisdiction'
npm ci
npm run build
npm test
npm run test:office
```

Replace sample values with issued account values; do not deploy example tokens. Variables are optional. Email defaults to the approved support address and can be overridden with `PDFTECH_CONTACT_EMAIL`. GA is **off by default**. The previously hardcoded ID `G-43H12YDPRY` is no longer automatically loaded; configure it only after confirming that it is the correct owned property. Tag Manager is not required and was not added.

All configuration rendered into HTML is public; do not put secrets in these variables.

## Analytics and consent

`src/analytics.js` is a small deferred script. Without a configured GA ID it adds no consent banner or tracking request. With a real ID it asks for Allow/Decline, stores the choice locally when possible, and loads gtag only after an affirmative choice. Declining does not affect tools. Privacy choices allows changing the decision, disables future events on withdrawal and attempts to clear accessible GA cookies. Advertising storage and personalization are denied by this integration.

Manual page-view events contain the public path and page title; query strings/fragments are stripped. No file-content, filename, password or settings events were added. Client navigation signals page views using the same mechanism as direct visits. In the GA property, disable Enhanced Measurement’s automatic site search, outbound/download and form events unless separately reviewed; do not configure a property or Tag Manager container to collect document details. Confirm account-side data-retention settings, regional obligations and consent requirements before enabling analytics. The implementation is a conservative technical default, not a universal legal compliance determination.

## Deployment

The active deployment is the Cloudflare Worker `pdftech`, connected to `pdftech369/PDFTech` on GitHub. Cloudflare Workers Builds runs `npm run build` followed by `npx wrangler deploy` for changes on `main`. `wrangler.jsonc` explicitly sets the public asset directory to `./dist`; without it, Wrangler's static autodetection selects the repository root and exposes nested `/dist/` URLs. The configuration preserves the existing `pdftech.in` custom domain, disabled production workers.dev URL and enabled preview URLs. It uses extensionless URLs without trailing slashes and a true static 404 page. No deployment credential is stored in the repository. The old `.openai/hosting.json` Sites ID currently returns project-not-found and is not used by this Cloudflare pipeline.

Cloudflare resolves canonical tool/blog paths through native `assets.html_handling`. The generated `_redirects` contains external alias redirects only, not 200 rewrites to `index.html`: those rewrites conflict with native HTML normalization and produce self-redirect loops. For a different host that requires internal rewrites, supply its own routing configuration rather than copying Cloudflare-specific assumptions.

1. Build and run the checks. Upload the **contents** of the current `dist/` to the domain root, including dotfiles. Do not deploy the old `PDFTech.zip` or unbuilt source as the public site.
2. For Apache, enable `mod_rewrite` and appropriate `AllowOverride` permissions. `dist/.htaccess` maps clean paths internally, normalizes known slash/index aliases, supplies cross-origin/security headers and uses `/404.html` with 404 status. Compression is enabled when `mod_deflate` is available. The repository-root `.htaccess` remains a compatibility option for an existing nested-dist layout.
3. On hosts supporting `_redirects`/`_headers`, deploy both files. Static-host conventions vary; test that slash aliases, internal rewrites and the special `404.html` behave as documented. For Cloudflare Pages, use a static output directory of `dist` with no universal SPA fallback. Confirm the generated explicit route rules do not conflict with any existing dashboard rules or automatic URL normalization.
4. Enforce HTTPS and redirect `www.pdftech.in` to `pdftech.in` at the edge. Apache includes corresponding production-host rules; behind a TLS-terminating proxy, configure the trusted proxy/HTTPS indication correctly to avoid redirect loops. The local server intentionally stays on HTTP localhost.
5. Preserve `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`, particularly for Office conversion. Serve `.mjs` as JavaScript, `.wasm` as application/wasm, XML as XML and robots/llms as text/plain.
6. Unhashed app/HTML assets revalidate; engine/vendor assets have a short cache duration on compatible hosts. Do not mark unhashed files immutable. Enable Brotli/gzip at the production host and purge stale app/chunk caches after deployment. Keep the previous deployment as a rollback until engine smoke tests pass.
7. Verify home, several tools, every information page and a nested blog URL by opening directly and refreshing. Check `/merge-pdf/` and `/merge-pdf/index.html` redirect once to `/merge-pdf`. Check an unknown route responds with **404**, not a 200 homepage. Check the legacy `/dist/#tool=compress-pdf` reaches `/compress-pdf` through the HTTP redirect and browser hash migration.

## Search Console and Bing setup

1. In [Google Search Console](https://search.google.com/search-console), add the `pdftech.in` Domain property. Use the issued DNS TXT record at the domain’s DNS provider; preserve other records. A Domain property covers HTTP/HTTPS and subdomains. Alternatively, verify the exact HTTPS URL-prefix property using its real HTML meta token via `GOOGLE_SITE_VERIFICATION`.
2. After deploying, open `https://pdftech.in/sitemap.xml` and submit that URL under Sitemaps. Confirm a successful fetch and the discovered canonical page count; do not submit `/dist/` URLs or the noindex 404 document.
3. Use URL Inspection and Test Live URL for home, `/merge-pdf`, `/compress-pdf`, a nested blog article and the new policy pages. Review fetched HTML, rendered output, selected canonical, HTTP status and available resources. Request indexing of a few key URLs after confirming the result.
4. Review Page indexing for excluded duplicates, unexpected noindex, soft 404s, redirects or blocked resources. A successful sitemap submission does not ensure every page is indexed.
5. In Performance, filter by page/query, device and country. Track tool-page impressions, clicks, CTR and position over comparable periods. Review India and global traffic without adding unsupported language claims.
6. Review Core Web Vitals once field data is available and run PageSpeed Insights mobile checks on representative pages. Use [Google’s Rich Results Test](https://search.google.com/test/rich-results) and [Schema Markup Validator](https://validator.schema.org/) on deployed pages; not all valid Schema.org types are rich-result features.
7. In [Bing Webmaster Tools](https://www.bing.com/webmasters/), import a verified Search Console site or use the issued verification option. `BING_SITE_VERIFICATION` emits its real HTML meta token. Submit the same sitemap, inspect representative URLs and review Site Explorer/indexing reports. Do not add fake verification strings.

## Advertising and policy actions remaining

No AdSense ID, ad script or ads.txt publisher record has been invented. Before applying, verify the support mailbox is operational, supply the actual operator/jurisdiction, and have the policies reviewed against real hosting retention, account-side analytics settings and applicable requirements. Complete an actual mobile/a11y review and confirm every tool’s required engines load on production. Future ad slots should reserve space away from task controls, be clearly labeled and have an appropriate consent implementation. Approval, ranking, revenue and AI citations cannot be guaranteed.

## Validation commands and coverage

`npm run build` regenerates all output. `npm test` includes generated-page checks, all tool workspaces and processing regressions. `tests/seo.test.mjs` checks unique titles/descriptions, H1, canonical consistency, visible FAQ/schema agreement, same-page anchors and local links, all sitemap URLs over HTTP, redirects, 404 status and analytics consent/query stripping. `npm run test:office` uses the generated test fixtures to exercise the local Office engine.

The build writes `.review/build-metafile.json` for import-graph inspection. Browser behavior, production host configuration, real-user performance, DNS ownership, external schema validators and indexing decisions require separate live checks. The public domain could not be fetched through the research tool in this session, so no live production score or publication claim is made.

Recorded validation: all 199 automated tests passed; local browser compressor/blog/anchor checks and 390px article/contact layout checks passed. The standalone Office WASM test stalled before any conversion output and was stopped; it did not pass. Recheck Office conversion on the production host before rollout. Final byte measurements and build status are recorded in the audit.

Reference documentation: [Google AI features](https://developers.google.com/search/docs/appearance/ai-features), [sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap), [Web Vitals](https://web.dev/articles/vitals), [Bing sitemaps](https://www2.bing.com/webmasters/help/sitemaps-3b5cf6ed), and [AdSense review](https://support.google.com/adsense/answer/12131223).
## Flipkart shipping-label guide — 2026-11-09

Added `/blog/flipkart-label-crop-guide` with a task-focused title and description, self-canonical URL, social metadata, visible publication/update dates and PDFTech authorship. The guide covers implemented settings, sample-based verification and limitations without exposing customer information. It is linked from the blog index, related article cards, the static Flipkart tool guide and the interactive Flipkart workspace.

SEO: static HTML works without JavaScript; the article is included in every sitemap copy with an explicit content date. Article and BreadcrumbList JSON-LD identify the content and navigation. Article publication timestamps also appear in Open Graph metadata. Existing robots.txt permits crawling and identifies the sitemap.

AEO: a concise quick-answer section, five numbered steps, an output comparison table and six FAQs answer specific seller questions. FAQPage JSON-LD mirrors the visible questions and answers. This is semantic markup, not a promise of a Google FAQ rich result.

GEO (generative engine optimization): clear feature definitions, explicit units, supported-layout boundaries, development evidence, linked references and author information make the text easier to interpret and cite. The guide is also listed in llms.txt as an optional discovery aid. No special AI file, schema or keyword guarantees AI inclusion. Relevant guidance: https://developers.google.com/search/docs/appearance/ai-features and https://developers.google.com/search/docs/appearance/structured-data/article.

Verification: rebuild, then run `node --test tests/blog.test.mjs tests/seo.test.mjs`. Tests check article metadata, visible/schema agreement, dates, table rows, sitemap entry, discovery links, canonical routes and internal links. Browser checks confirm the guide loads with JavaScript disabled and fits a 390px viewport. The live domain still needs the updated dist contents deployed; Search Console indexing, crawl permissions and ranking/AI visibility must be checked after deployment. No Search Console submission was made.
## R2 storage update — 2026-11-09

File-handling copy, the Flipkart FAQ/quick answer, homepage and generated tool FAQ schema now reflect private server storage of selected originals. Conversion remains in the browser. The Worker upload API is not an indexable document library and exposes no stored-document reads or lists. Upload API responses use no-store. Existing canonical page URLs, blog links and sitemap URLs are unchanged. The current deployment requires both Worker code and assets, plus the private R2 binding; a dist-only upload is insufficient. The public R2 endpoint must remain disabled. See docs/R2-DOCUMENT-STORAGE.md for setup, retention and validation.
## Current release: storage disabled

The release uses `uploadStorage: false` in site.config.json. The browser sends no upload requests and the default Cloudflare configuration has no R2/rate-limit binding requirement. Public file-handling copy and FAQ schema reflect browser-only processing. Optional storage failures are suppressed in the client so document processing can continue. Activating storage later requires the corresponding bindings, enabling the feature flag and updating the privacy copy before deployment.
