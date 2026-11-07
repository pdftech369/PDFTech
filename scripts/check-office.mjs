// Development verification only. No Node Office API is imported by the website.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createConverter } from '@matbee/libreoffice-converter';
import wasmLoader from '@matbee/libreoffice-converter/wasm/loader';
import { PDFDocument } from 'pdf-lib';
import { zipSync, strToU8 } from 'fflate';
const converter=await createConverter({wasmLoader,wasmPath:resolve('node_modules/@matbee/libreoffice-converter/wasm'),verbose:false});
let success=false;
try{
 for(const [path,inputFormat,otherFormats] of [['text.docx','docx',['doc','odt','rtf']],['rows.xlsx','xlsx',['xls','ods']],['slides.pptx','pptx',['ppt','odp']]]){
  const bytes=new Uint8Array(readFileSync('.test-output/'+path));
  for(const format of [inputFormat,...otherFormats]){
   const data=format===inputFormat?bytes:(await converter.convert(bytes,{inputFormat,outputFormat:format},path)).data;
   const result=await converter.convert(data,{inputFormat:format,outputFormat:'pdf'},'sample.'+format);
   assert.ok((await PDFDocument.load(result.data)).getPageCount()>0);writeFileSync('.test-output/office-'+format+'.pdf',result.data);console.log('PASS Office input:',format);
  }
 }
 const odgFiles={mimetype:'application/vnd.oasis.opendocument.graphics','META-INF/manifest.xml':'<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.graphics"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>',
 'styles.xml':'<office:document-styles xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:version="1.2"><office:automatic-styles><style:page-layout style:name="pm1"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Default" style:page-layout-name="pm1"/></office:master-styles></office:document-styles>',
 'content.xml':'<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" office:version="1.2"><office:body><office:drawing><draw:page draw:name="Page 1" draw:master-page-name="Default"><draw:frame svg:x="2cm" svg:y="2cm" svg:width="10cm" svg:height="3cm"><draw:text-box><text:p>PDFTech drawing</text:p></draw:text-box></draw:frame></draw:page></office:drawing></office:body></office:document-content>'};
 const odg=zipSync(Object.fromEntries(Object.entries(odgFiles).map(([k,v])=>[k,strToU8(v)])),{level:0});writeFileSync('.test-output/drawing.odg',odg);
 const drawing=await converter.convert(odg,{inputFormat:'odg',outputFormat:'pdf'},'drawing.odg');assert.ok((await PDFDocument.load(drawing.data)).getPageCount()>0);console.log('PASS Office input: odg');
 success=true;
}finally{
 await converter.destroy();
}
// The package leaves Node's WASM pthread pool alive; this standalone check owns the process.
process.exit(success?0:1);
