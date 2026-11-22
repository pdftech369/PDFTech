# Meesho shipping label cropper

## Test locally

Run `npm install`, then `npm run build` and `npm run preview`. Open `/meesho-label-cropper` at the local URL printed by the preview server. Upload the four-page sample, choose your settings, generate labels and compare the original and processed previews before downloading. The processed PDF can also be opened in the browser PDF viewer to print at actual size.

After the build, run `node --test --test-concurrency=1 tests/*.test.mjs` to keep PDF rendering and browser tests from competing for memory. Set `MEESHO_SAMPLE_PDF` to the path of the supplied PDF if it lives outside `Downloads/Misho`. The sample-specific regression is skipped if the file is absent. The supplied PDF stays outside the repository.

## Processing

The marketplace workspace handles uploads, thumbnails, settings, preview, downloads and review lists. Meesho analysis normalizes PDF page rotation, finds text landmarks and reads OCR when a page has no text. It uses the divider near the invoice heading and the ink bounds to crop the label and product table together. Standalone invoices are associated by an exact purchase-order match. Inline invoices stay with their own source page, with a check for contradictory order IDs.

The print engine embeds the source artwork, adds overlays in reserved margins and assembles thermal, original-size or A4 pages. The shared output pipeline handles review PDFs, picklists, customer summaries and ZIP files. Local storage holds settings only; order lists, customer data, PDF bytes and the store URL are excluded.

## Settings and behavior

- Courier sort is stable. ValmoExpress can join the Valmo group while the printed courier text stays intact. ValmoPlus remains a separate group. Seller sort operates within courier groups when both sorts are enabled. Multi-order sorting uses multiple distinct order IDs or an explicit multi-order marker.
- Review IDs can be pasted or imported from CSV or TXT. Matching labels are exported separately and unmatched IDs are reported.
- The exclusive invoice selector offers label only, cropped label and invoice, original source page, and compact 4×4. Cropped units print at artwork size or two per A4 sheet. Original source pages stay at their original scale; enabled overlays may add a margin. Compact mode blocks output when the artwork would be too small, with alternatives in the error. A4 requires the regular Keep Invoice mode to print two invoice units per sheet.
- Timestamp placement and timezone are configurable. Page numbering includes sheet numbers and individual label numbers on A4. Store QR codes are generated locally from an HTTP or HTTPS URL and printed in a reserved margin.
- Merge Files applies sorting across the uploaded batch. A4 prints four labels or two label-and-invoice units per sheet. Picklists count shipment records and include the final partial batch. The repeat-customer report matches shipping identities with distinct order IDs, and supports PDF placement and copy count.

## Layout and validation limits

Automatic detection supports the supplied combined layout and recognized standalone label/invoice layouts. Custom crop percentages provide a per-batch template for other layouts. Scans may yield incomplete metadata; review extraction warnings. Crop boundaries preserve visible artwork through PDF clipping, so the underlying source text may still be recoverable. Use a redaction workflow when sharing a file that must exclude the original invoice data.

Print-layout checks enforce minimum proportional artwork scaling and guard against clipping or overlapping overlays. The sample is too tall for the 4×4 mode at the configured minimum scale. Thermal and four-up output may rotate wide labels by 90 degrees to use the available space. Visual checks confirm artwork and code placement; physical barcode readability depends on printer resolution and settings.

The [Meesho reference](https://pdfcroppers.com/meesho/) exposes the settings publicly and requires sign-in to download processed files. PDFTech’s layout rules follow the supplied requirements and sample.
