# Tool-specific document storage

**Current deployment: storage disabled.** `site.config.json` sets `uploadStorage: false`, and `wrangler.jsonc` has no R2 bucket binding. The frontend makes no upload requests. Optional storage failures are suppressed and never block document processing or show R2 errors in the frontend. The integration below is retained for later activation. To activate it, provision the private bucket, restore the DOCUMENTS R2 binding and UPLOAD_RATE_LIMITER binding, set uploadStorage to true and update the public privacy copy before deploying.

Selected original files are saved through the Cloudflare Worker to the private `pdftech-documents` R2 bucket before the browser continues to configuration. Document conversion remains browser-based. Generated PDFs/ZIPs are not uploaded automatically.

## Layout

```text
pdftech-documents/
  documents/
    amazon-label-cropper/YYYY-MM-DD/<random-uuid>.pdf
    flipkart-label-cropper/YYYY-MM-DD/<random-uuid>.pdf
    meesho-label-cropper/YYYY-MM-DD/<random-uuid>.pdf
    merge-pdf/YYYY-MM-DD/<random-uuid>.pdf
    <other-tool-id>/YYYY-MM-DD/<random-uuid>.<extension>
```

Dates use UTC. Original names are URI-encoded in `originalName` object metadata, with the tool ID and upload time. Random names avoid collisions and avoid putting customer filenames in public request URLs. The upload response confirms a storage key, not a public download URL.

Main file inputs, signature-image uploads and Flipkart CSV/TXT review-list imports use the same storage helper. Typed review IDs, drawn/typed signatures, passwords, settings and generated output are not sent to this upload endpoint. A confirmed upload is remembered per File object and tool so regenerating a result does not upload it again. Retrying an unacknowledged upload may leave an additional original copy if the server completed the first write but the response was lost.

## Local development

```powershell
npm ci
npm run build
npm start
```

`npm start` and `npm run dev:cloudflare` use the local Worker at localhost:8000. If the feature flag and R2 bindings are enabled for development, Wrangler uses local R2 emulation. Those objects persist in `.wrangler/state` and are **not** production R2 objects. `npm run preview` serves static assets only; uploads return an actionable configuration error there.

## Production setup

Run in the project directory:

```powershell
npx wrangler login
npx wrangler whoami
npx wrangler r2 bucket list
# Create only if the bucket does not already exist:
npx wrangler r2 bucket create pdftech-documents
npm run build
npx wrangler deploy
```

The signed-in Cloudflare account must match the configured account (`da8dead9f4a0ed20382ba9e46b918899`) and have R2 enabled and appropriate permissions. Cloudflare error 10042 means R2 has not yet been enabled for that specific account; enable it in the dashboard before creating the bucket. Headless deployments can use a securely configured `CLOUDFLARE_API_TOKEN`; never put tokens in source code or frontend assets. The Worker entry point and assets binding are configured in `wrangler.jsonc`. Before enabling storage, add the DOCUMENTS R2 binding for pdftech-documents and a native UPLOAD_RATE_LIMITER binding (namespace 170106; simple limit 60 per 60 seconds). The storage-disabled release deliberately omits both resource bindings.

Deploy the Worker **and** its assets. Uploading `dist/` alone to a static host no longer provides working file storage. Do not enable the bucket's public r2.dev endpoint or connect a public bucket domain. Manage stored documents through the authenticated Cloudflare dashboard or R2 CLI; no public list, read or delete API is provided.

## Limits and retention

The API accepts one original file per request, up to 50 MB. Tool IDs are checked against the tool registry. Same-origin checks reject ordinary cross-origin browser uploads. Native rate limiting allows approximately 60 uploads per minute per client IP per Cloudflare location; shared networks may share this quota. This is abuse reduction, not user authentication or a strict global storage quota.

`FixedLengthStream` enforces the declared body size and streams into R2 without buffering an entire 50 MB document in Worker memory. No uploaded file is executed or served by the application. Storage failures are suppressed so processing can continue; the app does not claim that a file was saved when no server confirmation was received.

No automatic deletion period is configured. Removing a file from the workspace or closing the browser does not delete its stored original. The operator can delete objects or configure an R2 lifecycle rule. Existing file-handling text and the privacy policy describe storage; no additional popup or upload-consent banner was added.

## Verification

`tests/upload-storage.test.mjs` verifies original bytes, per-tool keys, metadata, input validation, stream-size mismatches, storage failures, rate limiting, private routes and frontend acknowledgment/reuse. Real local Wrangler tests also verify browser POSTs reach R2 emulation. Unit tests use a lightweight FixedLengthStream equivalent; actual streaming is covered by the local Worker smoke test. Production creation/deployment still require a working authenticated Cloudflare session.
