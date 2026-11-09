# Amazon label cropper

## Reference review

Reviewed on 2026-11-08:

- [Seller Help Amazon label workflow](https://bhintika.com/seller-help/blog/amazon-shipping-label-crop-4x6): its documented Easy Ship example separates shipping-label pages from invoice pages and prepares thermal output. It is a workflow reference, not a promise that every Amazon export has the same layout.
- [QuadratClown's MIT shipping-label cropper](https://github.com/QuadratClown/shipping-label-cropper): confirms a browser-only PDF cropping approach using existing PDF tooling, with presets/custom formats. Its advertised presets target other carriers, so they are not used as Amazon coordinates.
- [Amazon Seller Central printing guidance](https://sellercentral.amazon.com/help/hub/reference/external/TLAXXN7A5CW492B?locale=en-US): labels are obtained through the seller shipping workflow. We do not connect to Seller Central, book shipments or assert support for every region/carrier export.

PDFTech uses an independent implementation in the existing shared `src/shipping-labels.js` module. No competitor backend, UI, branding, compiled application code or new dependency is copied. The Amazon, Flipkart and Meesho entries use the same catalog, workspace, file picker, settings, preview and PDF download structure.

## Supported Amazon behavior

- Auto mode requires selectable shipping markers. Invoice-only pages are omitted, including invoices that contain a shipping address.
- Pages with both invoice headings and strong shipping/tracking markers stop with a request to use custom bounds. We do not guess where an invoice ends on an unrecognized combined layout.
- A4 and other larger label-only pages are rendered temporarily to find visible artwork bounds. A nine-point margin preserves space around borders and barcode quiet zones. The result embeds the original PDF artwork, rather than saving the detection raster as the label.
- Already label-sized portrait pages retain their full bounds. Output can preserve the cropped size or fit proportionally onto 288 × 432 PDF points (4 × 6 inches).
- Custom percentage coordinates remain available for scanned or unusual layouts, measured from the visible page's top-left corner. Users select the relevant pages explicitly in custom mode.
- Rotated input must first be normalized using Rotate PDF. Unknown or unrecognized auto layouts stop rather than silently dropping pages.

## Validation and limitations

The unit tests cover marketplace bounds, addressed invoices, ambiguity rejection, page ordering, custom crops and resource cleanup. A real PDF.js/pdf-lib test creates an A4 demonstration label with vector barcode-like artwork, a separate addressed invoice, and an existing thermal label. It checks cropped dimensions, readable output, skipped invoice content and 4×6 export. The fixture is explicitly marked not valid for shipping and contains synthetic customer details.

This is not a universal Amazon-layout detector. Footers outside the label can enlarge the detected bounds. Image-only pages need custom mode, and combined labels/invoices need a verified custom rectangle. Keep originals, review every output page and scan a printed test barcode before printing a batch at Actual Size (100%). Cropping is not secure redaction. SKU extraction, sorting, courier integration and booking are not included.
