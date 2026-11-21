# Amazon label cropper

## Reference and implementation

The public [Amazon cropper](https://pdfcroppers.com/amazon/) and [Amazon crop guide](https://pdfcroppers.com/blog/how-to-crop-amazon-label/) describe multiple PDFs, automatic cropping, SKU and quantity annotations, optional invoices, courier grouping, packing summaries, and thermal or A4 printing. The supplied settings screenshot specifies the controls and the default picklist interval of 15. The reference requires Google sign-in for processed downloads, so its generated PDF layout and exact sorting and reporting rules could not be inspected.

PDFTech uses the Flipkart workspace and PDF output layer for uploads, settings, original and processed previews, reports, PDFs, and ZIP downloads. The browser OCR engine reads image-only label pages. The pixels are used for recognition and finding the crop bounds. The output embeds the original label artwork.

## Amazon rules

- **Sorting** groups by courier, then SKU and quantity, with source order breaking ties. Multi order at bottom applies across the whole output and uses distinct order IDs on one label or an explicit multi-order marker.
- **Review orders** match pasted or imported order IDs or tracking IDs. Matches go into separate PDFs, and the summary shows unmatched identifiers.
- **Invoices** match by exact order ID, preferring the same source PDF if there is more than one candidate. Matched invoice data supplies SKU, quantity and listing name even when the invoice page is omitted. Keep Invoice includes the matched pages after the label's print sheet. Ambiguous or unmatched supplied invoices stop generation when Keep Invoice is selected.
- **Picklists** count distinct orders within each batch and fall back to one order per label when the ID is missing. The final partial batch gets a picklist. Repeat customer orders are listed when the same shipping identity has distinct orders.
- **Printing** supports 4×6 thermal, original crop size and four-up A4. The optional listing name, local timestamp and label number appear in a band below the artwork. The results panel opens each output PDF in the browser PDF viewer for printing.

## Validated layout and limits

The supplied 10-page Seller Central PDF alternates image-only Amazon Shipping labels with searchable tax invoices. Local OCR identified all five labels and all five order IDs, including instances where OCR missed an order-ID dash. Every label matched its invoice and the invoice parser read all six product rows.

Automatic support depends on recognizable shipping markers and invoice structure. Use top-left percentage coordinates and select the label pages for unrecognized layouts or a label and invoice on one page. In custom mode, supported separate invoice pages can still be matched from selectable text. Invoice SKU extraction currently requires a selectable-text product table with recognizable Description, Qty and Unit headers.
