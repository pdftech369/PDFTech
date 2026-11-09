# Flipkart label processor

Open `/flipkart-label-cropper`. PDFTech processes files locally with PDF.js and pdf-lib. Server upload storage is currently disabled. The reference site supplied interaction ideas, not implementation code.

## Verified input and reference

The supplied `invoice_labels_1792893903933.pdf` contains five portrait A4 pages (595 × 842 points), each with one shipping label above one invoice. Text is selectable and barcodes retain their original PDF artwork. All five labels have courier, order ID, AWB, seller, customer, SKU, product and quantity data. Each invoice matches one label by order ID.

The supplied cropped reference contains 21 orders from a different batch. Its CropBox is `[180,458,418,823]`, or 238 × 365 points. It demonstrates geometry, not matching order content. The STD template detects bounds from STD, courier, SKU/QTY and Not for resale anchors; it does not assume that every input is A4. The verified sample produces those exact bounds for all five pages. A 144-DPI pixel comparison of the first generated label against the same source region was identical across all channels.

## Settings and behavior

* Courier, seller and packaging sorting use extracted text. Missing values stay Unknown. Packaging requires an explicit Plastic or NPP marker.
* Sorting precedence is courier, seller, packaging, large parcels, multi-order shipments, then source order. Bottom placement can operate within groups or globally. Parcel marker text is configurable. Multi-order means distinct order IDs or an explicit multi-order marker; quantity alone is not sufficient.
* Review identifiers can be pasted or imported as CSV/TXT. Exact, case-insensitive order/AWB matches become a separate PDF. The report shows matched, unmatched and duplicate list entries. When several PDFs are produced, the download is a ZIP with a JSON processing report.
* Keep Invoice matches invoice order IDs uniquely within the same source file. Same-page invoice regions and separate invoice pages are supported. Ambiguous/unmatched invoices stop processing when retention is requested. No invoice is attached merely because it follows a label.
* Print Page No. reserves a separate footer band. Labels are proportionally fitted; barcode aspect ratio is preserved.
* Merge Files combines output. Turning it off produces one processed PDF per source file, plus review PDFs where requested, in a ZIP. Duplicate shipment IDs cause warnings; source labels are retained rather than silently deduplicated.
* Repeat customer orders list groups normalized customer name/address text with multiple distinct order IDs, and appends the chosen number of summary copies. Missing customer identities are excluded; missing product fields are never invented. Variations in address formatting can prevent a match.
* Picklist page after X orders counts **shipment labels**, not units or distinct IDs. A final partial batch gets a picklist too. Reports include available order, courier, SKU, description and quantity plus SKU totals. Long reports continue on additional A4 pages.
* Printing supports original crop size, 4×6 inches, custom millimeter sizes, and A4 with one, two or four labels per sheet, portrait/landscape and safe margins. Picklists flush partially filled label sheets. Invoices are separate A4 pages associated with their label; when invoices are kept, a label sheet is flushed after each shipment to keep its invoice adjacent.

## Preview and manual adjustment

Upload or drop multiple files, inspect automatic analysis and metadata, choose settings and select Proceed. Original and processed previews have file selection, page navigation and zoom. Back to settings retains source files for regeneration. Preferences persist locally; PDFs, extracted customer data, review lists and manual rectangles are not saved to localStorage.

For unsupported layouts or scans, draw one or more label rectangles on the original preview, or enter custom percentages. Manual rectangle templates apply to every selected page, so group matching layouts into a task. `Pages` accepts `all` or a page range applied to each file. Optional invoice rectangles can be entered/drawn, but invoice retention still requires uniquely matching selectable order IDs. Scans can be cropped manually; OCR metadata extraction and barcode decoding are not implemented.

Right-angle page rotations are normalized without rasterizing the PDF. Automatic detection supports the verified STD template, repeated templates on a page, and compact pre-cropped shipping labels. Unknown layouts fail with file/page references. Multiple labels with invoice regions on one page require explicit invoice rectangles. Arbitrary layouts, other courier templates, scanned metadata and multi-label invoice mapping need further representative samples.

Cropping clips PDF artwork and is **not redaction**. Exported labels remain vector PDF content where the source is vector. PDFTech does not book courier shipments, invent tracking IDs, or certify barcode readability. Check every label and test a printed barcode at 100% scale on the intended printer.

## Implementation and verification

`flipkart-settings.js` defines options, validation and privacy-limited persistence. `flipkart-processing.js` normalizes pages, detects labels, extracts records with source evidence, associates invoices, sorts, and assembles PDF/ZIP outputs. `flipkart-ui.js` implements upload, settings, crop drawing, analysis and comparison previews using the existing app state and processing entry point. Other marketplace croppers retain their previous behavior.

Run `npm run build` then `npm test`. `tests/flipkart.test.mjs` covers 100-label batches, each sort, combined settings, review lists, multi-file outputs, invoice associations, numbering, summaries, picklists, manual regions, scans, rotations, layouts and persistence. It also validates the supplied original when that local file is available; customer documents are not committed as test fixtures.
