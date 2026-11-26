export const flipkartFields = [
 ['courierSort','Sort Courier wise','checkbox','false'],
 ['sellerSort','Sort Sold By','checkbox','false'],
 ['packagingSort','Sort Plastic and NPP','checkbox','false'],
 ['largeLast','Large parcel at bottom','checkbox','false'],
 ['multiLast','Multi order at bottom','checkbox','false'],
 ['separateReview','Separate Review Orders using list','checkbox','false'],
 ['reviewIds','Review order / shipment IDs (paste or import CSV / TXT)','textarea',''],
 ['keepInvoice','Keep Invoice','checkbox','false'],
 ['pageNumbers','Print Page No.','checkbox','false'],
 ['mergeFiles','Merge Files','checkbox','true'],
 ['repeatCustomers','Repeat customer orders list','checkbox','false'],
 ['summaryCopies','Customer summary copies','number','1',1,10],
 ['picklists','Picklist page after','checkbox','false'],
 ['picklistInterval','Shipment labels per picklist','number','15',1,500],
 ['paperLayout','Print layout','select','crop',[['crop','Original crop size (reference)'],['thermal','4×6-inch thermal'],['custom','Custom label size'],['a4-1','A4 · 1 label'],['a4-2','A4 · 2 labels'],['a4-4','A4 · 4 labels']]],
 ['labelWidth','Custom width (mm)','number','101.6',25,300],
 ['labelHeight','Custom height (mm)','number','152.4',25,400],
 ['orientation','Orientation','select','portrait',[['portrait','Portrait'],['landscape','Landscape']]],
 ['printMargin','Safe print margin (mm)','number','0',0,15],
 ['sortScope','Bottom sorting scope','select','groups',[['groups','Within courier / seller / packaging groups'],['all','Across the entire output']]],
 ['largeKeywords','Large parcel markers (comma separated)','text','Large Parcel, Oversize, Bulky'],
 ['manualLabels','Manual label regions per page (JSON, optional)','textarea',''],
 ['manualInvoices','Manual invoice regions per page (JSON, optional)','textarea','']
];
export const enabled=value=>value===true||value==='true';
export const amazonFields = [
 ...flipkartFields.filter(([id])=>['multiLast','separateReview','reviewIds','keepInvoice','pageNumbers','mergeFiles','repeatCustomers','picklists','picklistInterval'].includes(id))
  .map(field=>field[0]==='mergeFiles'?[...field.slice(0,3),'false']:field[0]==='picklists'?[...field.slice(0,3),'true']:field[0]==='picklistInterval'?[field[0],'Orders per picklist',...field.slice(2)]:field),
 ['printSkuQuantity','Print SKU and quantity','checkbox','true'],
 ['listingName','Add listing name in label','checkbox','false'],
 ['labelDate','Print Date time on label','checkbox','false'],
 ['paperLayout','Print layout','select','thermal',[['thermal','4×6-inch thermal'],['crop','Original crop size'],['a4-4','A4 · 4 labels']]],
];
export const meeshoFields = [
 ...flipkartFields.filter(([id])=>['courierSort','sellerSort','multiLast','separateReview','reviewIds','pageNumbers','mergeFiles','repeatCustomers','summaryCopies','picklists','picklistInterval','printMargin'].includes(id))
  .map(field=>field[0]==='printMargin'?[...field.slice(0,3),'3',0,15]:field),
 ['combineValmo','Treat ValmoExpress same as Valmo','checkbox','false'],
 ['invoiceMode','Invoice mode','select','omit',[['omit','Remove invoice'],['trim','Keep Invoice'],['original','Keep Invoice (No Crop)'],['compact','Keep Invoice (fit to 4×4)']]],
 ['labelDate','Print Date Time on Label','checkbox','false'],
 ['datePlacement','Timestamp placement','select','bottom',[['top','Top margin'],['bottom','Bottom margin']]],
 ['labelTimezone','Timestamp timezone (IANA name or blank for local)','text',''],
 ['storeQR','Add Store Link QR','checkbox','false'],
 ['storeURL','Store URL','url',''],
 ['qrPlacement','Store QR placement','select','bottom-right',[['bottom-right','Bottom right'],['bottom-left','Bottom left'],['top-right','Top right'],['top-left','Top left']]],
 ['printA4','Print on A4 (4 labels per page, 2 with invoice)','checkbox','false'],
 ['paperLayout','Print layout','select','thermal',[['thermal','4×6-inch thermal (labels only)'],['crop','Original artwork size']]],
 ['summaryPlacement','Repeat customer list location','select','end',[['end','End of the processed PDF'],['separate','Separate printable PDF']]],
];
export const usesLabelWorkspace=id=>['flipkart','amazon','meesho'].some(market=>id===market+'-label-cropper');
export const labelFields=market=>market==='Meesho'?meeshoFields:market==='Amazon'?amazonFields:flipkartFields;
export const labelDefaults=market=>Object.fromEntries(labelFields(market).map(([key,,,value])=>[key,value]));
export const labelFormats=[
 ['label','Label Only','Remove invoices','crop'],
 ['a4','4 in 1 (A4)','Four labels per sheet','layout-grid'],
 ['single','Single Page','Label and invoice together','file-text'],
 ['separate','Separate Page','Label and invoice on different pages','book-open'],
];
export function labelFormatSettings(market,format){
 const a4=format==='a4',invoice=format==='single'||format==='separate';
 const paperLayout=a4&&market!=='Meesho'?'a4-4':labelDefaults(market).paperLayout;
 return market==='Meesho'
  ?{paperLayout,printA4:String(a4),invoiceMode:invoice?'trim':'omit'}
  :{paperLayout,keepInvoice:String(invoice)};
}
export function selectedLabelFormat(market,options){
 if(options.labelFormat)return options.labelFormat;
 const keys=market==='Meesho'?['paperLayout','printA4','invoiceMode']:['paperLayout','keepInvoice'];
 return ['label','a4',...(market==='Meesho'?[]:['separate'])].find(format=>{
  const expected=labelFormatSettings(market,format);
  return keys.every(key=>String(options[key])===expected[key]);
 });
}
export function flipkartDefaults(){return Object.fromEntries(flipkartFields.map(([key,,,value])=>[key,value]));}
export function validateFlipkartOptions(input={},market='Flipkart'){
 const result={...flipkartDefaults(),...labelDefaults(market),...input};
 if(result.labelFormat){
  if(!labelFormats.some(([value])=>value===result.labelFormat))throw new Error('Choose a valid label format.');
  Object.assign(result,labelFormatSettings(market,result.labelFormat));
 }
 for(const [key,label,type,,min,max] of labelFields(market)){
  if(type==='checkbox')result[key]=String(enabled(result[key]));
  if(type==='number'&&(!Number.isFinite(Number(result[key]))||Number(result[key])<min||Number(result[key])>max))throw new Error(`${label} must be between ${min} and ${max}.`);
  if(type==='select'&&!min.some(([value])=>value===result[key]))throw new Error(`Choose a valid ${label.toLowerCase()}.`);
 }
 for(const key of ['summaryCopies','picklistInterval'])if(!Number.isInteger(Number(result[key])))throw new Error('Summary copies and picklist interval must be whole numbers.');
 if(String(result.reviewIds).length>200000||String(result.largeKeywords).length>1000)throw new Error('The identifier list or parcel rules are too long.');
 return result;
}
export function restoreFlipkartSettings(storage,market='Flipkart'){
 try{const saved=JSON.parse(storage.getItem(`pdftech-${market.toLowerCase()}-settings`)||'{}');return validateFlipkartOptions(saved,market);}catch{return labelDefaults(market);}
}
export function saveFlipkartSettings(storage,options,market='Flipkart'){
 try{const safe=validateFlipkartOptions(options,market),preferences=Object.fromEntries(labelFields(market).filter(([key])=>!['reviewIds','manualLabels','manualInvoices','storeURL'].includes(key)).map(([key])=>[key,safe[key]]));if(safe.labelFormat)preferences.labelFormat=safe.labelFormat;storage.setItem(`pdftech-${market.toLowerCase()}-settings`,JSON.stringify(preferences));}catch{/* Storage can be disabled. */}
}
