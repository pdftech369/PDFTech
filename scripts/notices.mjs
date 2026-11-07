import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
mkdirSync('notices',{recursive:true});
const lock=JSON.parse(readFileSync('package-lock.json'));let text='PDFTech third-party components\n\nPDFTech additions are independently implemented. No source from BentoPDF or Saeed-Ali-1/ihatepdf has been copied.\n\n';
for(const [path,entry] of Object.entries(lock.packages)){
 if(!path||entry.dev)continue;
 text+=`${path}: ${entry.version} — ${entry.license||'See package notice'}\n`;
 if(existsSync(path))for(const name of readdirSync(path).filter(f=>/^(licen[sc]e|copying|notice)(\.|$)/i.test(f)))try{text+=readFileSync(path+'/'+name,'utf8')+'\n';}catch{}
}
text+='\nLibreOffice WASM: @matbee/libreoffice-converter 2.7.2 (MPL-2.0), unmodified engine. Component source and build instructions: https://github.com/matbee/libreoffice-converter . LibreOffice source and licenses: https://www.libreoffice.org/about-us/licenses/ . QPDF source: https://github.com/qpdf/qpdf (Apache-2.0; WASM wrapper ISC). English OCR model: https://github.com/tesseract-ocr/tessdata (Apache-2.0). These components retain their own licenses; PDFTech source is not relicensed. Preserve the notices and corresponding component source links when distributing the engines.\n';
writeFileSync('notices/THIRD-PARTY.txt',text);
