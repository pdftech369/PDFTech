// Layout adapted from the PDFTech Home v2 design export.
function shippingLabel(width,height,market,pay,courier,tracking,name,city,sku){return `<div class="home-v2-label" aria-hidden="true" style="width:${width}px;height:${height}px">
<div style="container-type:size;width:100%;height:100%;background:#fff;color:#111;border:1px solid #111;box-sizing:border-box;display:flex;flex-direction:column;font-family:'Geist',system-ui,sans-serif;overflow:hidden;line-height:1.15">
  <div style="display:flex;justify-content:space-between;align-items:center;padding:3.5cqw 5cqw;border-bottom:1px solid #111">
    <span style="font-weight:700;font-size:8cqw;letter-spacing:-.03em">${market}</span>
    <span style="font-family:'Geist Mono',monospace;font-weight:600;font-size:4.6cqw;border:1px solid #111;padding:.8cqw 2cqw">${pay}</span>
  </div>
  <div style="padding:3.5cqw 5cqw;border-bottom:1px solid #111;display:flex;flex-direction:column;gap:2cqw">
    <div style="display:flex;justify-content:space-between;font-family:'Geist Mono',monospace;font-weight:600;font-size:4.6cqw"><span>${courier}</span><span>SUR · E1</span></div>
    <div style="height:13cqh;background:repeating-linear-gradient(90deg,#111 0 2px,transparent 2px 3px,#111 3px 4px,transparent 4px 7px,#111 7px 10px,transparent 10px 11px,#111 11px 12px,transparent 12px 15px)"></div>
    <div style="font-family:'Geist Mono',monospace;font-size:4.6cqw;text-align:center;letter-spacing:.12em">${tracking}</div>
  </div>
  <div style="flex:1;padding:3.5cqw 5cqw;display:flex;flex-direction:column;gap:1.4cqw;min-height:0">
    <span style="font-family:'Geist Mono',monospace;font-size:4cqw;font-weight:600;letter-spacing:.08em">SHIP TO</span>
    <span style="font-weight:600;font-size:6.4cqw">${name}</span>
    <span style="font-size:5cqw">14 Sample Road</span>
    <span style="font-size:5cqw">${city}</span>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;border-top:1px solid #111;font-family:'Geist Mono',monospace;font-size:4cqw">
    <div style="padding:2.6cqw 5cqw;border-right:1px solid #111;display:flex;flex-direction:column;gap:.8cqw"><span>SKU</span><b style="font-size:4.6cqw">${sku}</b></div>
    <div style="padding:2.6cqw 5cqw;display:flex;flex-direction:column;gap:.8cqw"><span>QTY</span><b style="font-size:4.6cqw">1</b></div>
  </div>

</div></div>`;}

export function hero({tutN,tutSteps}){return `<section id="top" class="hero home-v2-hero" style="position:relative;overflow:hidden">
  <canvas data-hero-art aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
  <div style="position:absolute;left:0;right:0;bottom:0;height:140px;background:linear-gradient(rgba(247,246,242,0),#f7f6f2);pointer-events:none"></div>
  <div style="position:relative;max-width:1200px;margin:0 auto;padding:64px 24px 72px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,440px),1fr));gap:56px;align-items:center">
  <div style="display:flex;flex-direction:column;gap:24px">
        <h1 style="margin:0;font-size:clamp(40px,5.2vw,66px);line-height:1;letter-spacing:-.048em;font-weight:600;text-wrap:balance">Free <span style="font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;letter-spacing:-.02em;color:#c7302b">shipping label cropper</span> for Amazon, Flipkart and Meesho sellers</h1>
    <p style="margin:0;font-size:19px;line-height:1.5;color:#5c5a55;max-width:660px;text-wrap:pretty">Upload your label PDF and get print-ready 4×6 thermal labels in seconds. Keep invoices with labels, sort by courier and print a SKU picklist. Your files are processed in your browser and never uploaded.</p>
    <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center">
      <a href="#crop" style="background:#141414;color:#fff;padding:15px 22px;border-radius:10px;font-weight:500;font-size:16px;display:flex;gap:10px;align-items:center" data-effect="3">Crop labels now <span>→</span></a>
      <a href="#tools" data-open-catalog style="padding:15px 22px;border-radius:10px;font-weight:500;font-size:16px;border:1px solid #d6d2c9;background:#fff;color:#141414" data-effect="4">See all PDF tools</a>
    </div>
    <div style="display:flex;gap:18px;flex-wrap:wrap;font-size:13.5px;color:#5c5a55">
      <span style="display:flex;gap:6px;align-items:center"><span style="color:#c7302b">✓</span>Free, no sign-up</span>
      <span style="display:flex;gap:6px;align-items:center"><span style="color:#c7302b">✓</span>Files stay on your device</span>
      <span style="display:flex;gap:6px;align-items:center"><span style="color:#c7302b">✓</span>80,00,000+ labels cropped</span>
    </div>
  </div>
    <div style="position:relative">
      <div style="position:absolute;right:-14px;top:-34px;width:104px;height:104px;z-index:2;animation:ptSpin 20s linear infinite;filter:drop-shadow(0 6px 10px rgba(0,0,0,.15))">
        <svg viewBox="0 0 120 120" width="104" height="104"><defs><path id="pt-stamp" d="M60 60 m-45 0 a45 45 0 1 1 90 0 a45 45 0 1 1 -90 0"></path></defs><circle cx="60" cy="60" r="58" style="fill:#f24943"></circle><circle cx="60" cy="60" r="31" style="fill:none;stroke:#141414;stroke-width:1.5;stroke-dasharray:3 3"></circle><text style="font-family:'Geist Mono',monospace;font-size:10.5px;font-weight:600;letter-spacing:2px;fill:#141414"><textPath href="#pt-stamp">FREE · NO SIGN-UP · NO UPLOAD ·</textPath></text><text x="60" y="66" style="font-family:'Geist',sans-serif;font-size:18px;font-weight:700;fill:#141414;text-anchor:middle">4×6</text></svg>
      </div>
      <div style="background:#fff;border:1px solid #e4e1da;border-radius:18px;box-shadow:0 30px 70px -40px rgba(20,20,20,.4);overflow:hidden">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 108px 12px 16px;border-bottom:1px solid #eeebe5;font-family:'Geist Mono',monospace;font-size:12px;color:#5c5a55"><span>How it works</span><span style="color:#141414">Step <span data-tutorial-number>${tutN}</span> of 4</span></div>
      <svg viewBox="0 0 560 410" width="100%" style="width:100%;height:auto;display:block;background:#fbfaf8;font-family:'Geist Mono',monospace">
        <defs><clipPath id="pt-slot"><rect x="300" y="200" width="220" height="128"></rect></clipPath></defs>
        <rect x="16" y="24" width="250" height="180" rx="10" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect>
        <line x1="16" y1="50" x2="266" y2="50" style="stroke:#141414;stroke-width:1.5"></line>
        <circle cx="32" cy="37" r="3.5" style="fill:#e4e1da"></circle><circle cx="44" cy="37" r="3.5" style="fill:#e4e1da"></circle><circle cx="56" cy="37" r="3.5" style="fill:#e4e1da"></circle>
        <text x="72" y="41" style="font-size:9.5px;fill:#5c5a55">Seller panel · Orders</text>
        <rect x="32" y="64" width="10" height="10" rx="2" style="fill:#141414"></rect><rect x="52" y="66" width="96" height="6" style="fill:#e4e1da"></rect><rect x="200" y="66" width="50" height="6" style="fill:#f0eee9"></rect>
        <rect x="32" y="86" width="10" height="10" rx="2" style="fill:#141414"></rect><rect x="52" y="88" width="80" height="6" style="fill:#e4e1da"></rect><rect x="200" y="88" width="50" height="6" style="fill:#f0eee9"></rect>
        <rect x="32" y="108" width="10" height="10" rx="2" style="fill:#141414"></rect><rect x="52" y="110" width="104" height="6" style="fill:#e4e1da"></rect><rect x="200" y="110" width="50" height="6" style="fill:#f0eee9"></rect>
        <text x="32" y="142" style="font-size:9.5px;fill:#141414">48 orders ready to ship</text>
        <g style="animation:tBtn 12s infinite;transform-box:fill-box;transform-origin:center"><rect x="32" y="154" width="138" height="32" rx="7" style="fill:#141414"></rect><text x="101" y="174" style="font-size:11px;fill:#fff;text-anchor:middle;font-family:'Geist',sans-serif;font-weight:600">↓ Download labels</text></g>
        <path d="M170 170 C240 170 250 140 330 140" style="fill:none;stroke:#f24943;stroke-width:1.5;stroke-dasharray:5 5;animation:tConn 12s infinite"></path>
        <rect x="294" y="24" width="250" height="200" rx="10" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect>
        <line x1="294" y1="50" x2="544" y2="50" style="stroke:#141414;stroke-width:1.5"></line>
        <circle cx="310" cy="37" r="3.5" style="fill:#e4e1da"></circle><circle cx="322" cy="37" r="3.5" style="fill:#e4e1da"></circle><circle cx="334" cy="37" r="3.5" style="fill:#e4e1da"></circle>
        <text x="350" y="41" style="font-size:9.5px;fill:#5c5a55">pdftech.in/label-cropper</text>
        <rect x="310" y="62" width="218" height="150" rx="8" style="fill:none;stroke:#b9b4aa;stroke-width:1.5;stroke-dasharray:5 4"></rect>
        <rect x="310" y="62" width="218" height="150" rx="8" style="fill:rgba(242,73,67,.06);stroke:#f24943;stroke-width:1.5;stroke-dasharray:5 4;animation:tDZ 12s infinite"></rect>
        <g style="animation:tDropText 12s infinite"><path d="M419 112 v16 M412 121 l7 7 7-7" style="fill:none;stroke:#8a867e;stroke-width:1.6;stroke-linecap:round"></path><text x="419" y="150" style="font-size:10.5px;fill:#5c5a55;text-anchor:middle">Drop label PDF here</text></g>
        <g style="animation:tA4 12s infinite">
          <rect x="370" y="68" width="98" height="138" style="fill:#fff;stroke:#dcd8d0"></rect>
          <g style="animation:tSrc 12s infinite"><rect x="376" y="74" width="44" height="66" style="fill:#fff;stroke:#141414"></rect><rect x="380" y="78" width="20" height="4" style="fill:#141414"></rect><rect x="380" y="88" width="36" height="10" style="fill:#141414;opacity:.85"></rect><rect x="380" y="106" width="30" height="3" style="fill:#c9c4ba"></rect><rect x="380" y="113" width="24" height="3" style="fill:#c9c4ba"></rect><rect x="380" y="120" width="28" height="3" style="fill:#c9c4ba"></rect></g>
          <rect x="428" y="76" width="32" height="3" style="fill:#e4e1da"></rect><rect x="428" y="84" width="24" height="3" style="fill:#e4e1da"></rect><rect x="428" y="92" width="28" height="3" style="fill:#e4e1da"></rect>
          <text x="376" y="156" style="font-size:6px;font-weight:600;fill:#141414">TAX INVOICE</text>
          <rect x="376" y="162" width="86" height="4" style="fill:#ecE9e3"></rect><rect x="376" y="171" width="86" height="4" style="fill:#f0eee9"></rect><rect x="376" y="180" width="86" height="4" style="fill:#f0eee9"></rect><rect x="376" y="189" width="60" height="4" style="fill:#f0eee9"></rect>
          <line x1="370" y1="68" x2="468" y2="68" style="stroke:#f24943;stroke-width:2;animation:tScan 12s infinite"></line>
          <g style="animation:tFrame 12s infinite;transform-box:fill-box;transform-origin:center"><rect x="373" y="71" width="50" height="72" rx="2" style="fill:rgba(242,73,67,.06);stroke:#f24943;stroke-width:2;stroke-dasharray:5 3"></rect></g>
        </g>
        <g style="animation:tLift 12s infinite;transform-box:fill-box;transform-origin:center;opacity:0"><rect x="376" y="74" width="44" height="66" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect><rect x="380" y="78" width="20" height="4" style="fill:#141414"></rect><rect x="380" y="88" width="36" height="10" style="fill:#141414"></rect><rect x="380" y="106" width="30" height="3" style="fill:#c9c4ba"></rect><rect x="380" y="113" width="24" height="3" style="fill:#c9c4ba"></rect></g>
        <g style="clip-path:url(#pt-slot)"><g style="animation:tPrint 12s infinite;transform:translateY(96px)"><rect x="383" y="232" width="64" height="96" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect><rect x="389" y="238" width="30" height="5" style="fill:#141414"></rect><rect x="389" y="250" width="52" height="14" style="fill:#141414"></rect><rect x="389" y="272" width="44" height="4" style="fill:#c9c4ba"></rect><rect x="389" y="280" width="36" height="4" style="fill:#c9c4ba"></rect><rect x="389" y="288" width="40" height="4" style="fill:#c9c4ba"></rect><text x="415" y="316" style="font-size:8px;font-weight:600;fill:#141414;text-anchor:middle">4×6</text></g></g>
        <rect x="335" y="324" width="160" height="62" rx="12" style="fill:#141414"></rect>
        <rect x="373" y="324" width="84" height="5" rx="2" style="fill:#3a3936"></rect>
        <text x="353" y="360" style="font-size:9px;fill:#bdb8ae">THERMAL · 4×6</text>
        <circle cx="472" cy="356" r="4.5" style="fill:#f24943;animation:tLed 12s infinite"></circle>
        <g style="animation:tParcel 12s infinite">
          <polygon points="40,300 80,270 250,270 210,300" style="fill:#e3c596;stroke:#141414;stroke-width:1.5;stroke-linejoin:round"></polygon>
          <rect x="40" y="300" width="170" height="92" style="fill:#d9b27a;stroke:#141414;stroke-width:1.5"></rect>
          <polygon points="210,300 250,270 250,362 210,392" style="fill:#c49a5e;stroke:#141414;stroke-width:1.5;stroke-linejoin:round"></polygon>
          <polygon points="112,300 152,270 168,270 128,300" style="fill:#f0dcb6"></polygon>
          <rect x="112" y="300" width="16" height="34" style="fill:#f0dcb6"></rect>
          <g style="animation:tSlap 12s infinite;transform-box:fill-box;transform-origin:center;opacity:0"><rect x="142" y="310" width="46" height="68" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect><rect x="147" y="316" width="20" height="4" style="fill:#141414"></rect><rect x="147" y="325" width="36" height="10" style="fill:#141414"></rect><rect x="147" y="343" width="30" height="3" style="fill:#c9c4ba"></rect><rect x="147" y="350" width="24" height="3" style="fill:#c9c4ba"></rect></g>
        </g>
        <g style="animation:tFile 12s infinite;opacity:0"><path d="M0 0 h24 l10 10 v34 h-34 z" style="fill:#fff;stroke:#141414;stroke-width:1.5"></path><path d="M24 0 v10 h10" style="fill:none;stroke:#141414;stroke-width:1.5"></path><rect x="-4" y="22" width="26" height="12" rx="2" style="fill:#c7302b"></rect><text x="9" y="31" style="font-size:8px;font-weight:600;fill:#fff;text-anchor:middle">PDF</text></g>
        <g style="animation:tCursor 12s infinite;opacity:0"><path d="M0 0 L0 17 L4.6 12.6 L7.6 19.6 L10.4 18.4 L7.4 11.6 L13.4 11.6 Z" style="fill:#141414;stroke:#fff;stroke-width:1.2;stroke-linejoin:round"></path></g>
      </svg>
        <div style="height:2px;background:#f0eee9"><div data-tutorial-progress style="height:100%;background:#f24943;animation:ptGrow 12s linear infinite"></div></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:4px;padding:10px 10px 10px 10px">
          ${tutSteps.map(s=>`
            <div data-tutorial-step="${s.n}" style="display:flex;gap:10px;align-items:center;padding:9px 10px;border-radius:8px;background:${s.bg};transition:background .3s">
              <span style="flex:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-family:'Geist Mono',monospace;font-size:11px;font-weight:600;background:${s.badge};color:${s.badgeC};transition:background .3s">${s.n}</span>
              <span style="font-size:13.5px;line-height:1.35;color:${s.c}">${s.t}</span>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
  </div>
</section>`;}

export function tapes({tapeA,couriersLoop}){return `<section aria-label="Supported marketplaces and couriers" style="position:relative;height:170px;overflow:hidden">
  <div style="position:absolute;left:-4%;right:-4%;top:42px;transform:rotate(-2.2deg);background:#141414;padding:14px 0;box-shadow:0 6px 16px -8px rgba(0,0,0,.4);overflow:hidden">
    <div style="display:flex;gap:28px;width:max-content;animation:ptMarquee 44s linear infinite reverse;font-family:'Geist Mono',monospace;font-size:13px;letter-spacing:.12em;color:#f7f6f2;text-transform:uppercase" data-effect="5">
      ${tapeA.map(c=>`<span style="display:flex;gap:28px;white-space:nowrap"><span>${c}</span><span style="color:#f24943">✕</span></span>`).join('')}
    </div>
  </div>
  <div style="position:absolute;left:-4%;right:-4%;top:82px;transform:rotate(1.6deg);background-color:#f24943;background-image:repeating-linear-gradient(90deg,rgba(255,255,255,.08) 0 2px,transparent 2px 9px);padding:16px 0;box-shadow:0 8px 18px -8px rgba(0,0,0,.35);overflow:hidden">
    <div style="display:flex;gap:36px;width:max-content;animation:ptMarquee 34s linear infinite;font-size:19px;font-weight:600;letter-spacing:-.02em;color:#141414" data-effect="6">
      ${couriersLoop.map(c=>`<span style="display:flex;gap:36px;white-space:nowrap;align-items:center"><span>${c}</span><span style="width:6px;height:6px;border-radius:50%;background:#141414"></span></span>`).join('')}
    </div>
  </div>
</section>`;}

export function sample({m,mpTabs,steps,status,scanTop,scanOp,scanTr,frameOp,frameTf,frameShadow,outOp,waitOp,tfFront,tfMid,tfBack}){return `<section style="max-width:1200px;margin:0 auto;padding:64px 24px 40px">
  <div style="display:flex;flex-direction:column;gap:14px;max-width:700px">
    <h2 style="margin:0;font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">Try it with a sample label</h2>
    <p style="margin:0;font-size:18px;line-height:1.55;color:#5c5a55;text-wrap:pretty">Pick Amazon, Flipkart or Meesho to see how each label PDF is cropped.</p>
  </div>

  <div id="crop" data-home-section="sample" style="margin-top:36px;background:#fff;border:1px solid #e4e1da;border-radius:16px;box-shadow:0 30px 70px -40px rgba(20,20,20,.35);overflow:hidden;scroll-margin-top:90px">
    <div style="display:flex;align-items:center;gap:14px;padding:12px 16px;border-bottom:1px solid #eeebe5;flex-wrap:wrap">
      <div style="display:flex;gap:6px"><span style="width:10px;height:10px;border-radius:50%;background:#e4e1da"></span><span style="width:10px;height:10px;border-radius:50%;background:#e4e1da"></span><span style="width:10px;height:10px;border-radius:50%;background:#e4e1da"></span></div>
      <span style="font-family:'Geist Mono',monospace;font-size:12px;color:#5c5a55">${m.file} · ${m.pages} pages</span>
      <div class="home-v2-market-tabs" style="margin-left:auto;display:flex;gap:4px;padding:4px;background:#f3f1ec;border-radius:9px">
        ${mpTabs.map(t=>`
          <button data-market="${t.key}" aria-pressed="${t.active}" style="border:0;cursor:pointer;font:inherit;font-size:13px;font-weight:500;padding:7px 12px;border-radius:6px;display:flex;align-items:center;gap:7px;background:${t.bg};color:${t.color};transition:background .2s,color .2s"><span style="width:7px;height:7px;border-radius:50%;background:${t.dot}"></span>${t.name}</button>
        `).join('')}
      </div>
    </div>
    <div style="display:flex;gap:6px;padding:12px 16px;border-bottom:1px solid #eeebe5;flex-wrap:wrap;align-items:center;font-family:'Geist Mono',monospace">
      ${steps.map(s=>`
        <div style="display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:6px;font-size:12px;background:${s.bg};color:${s.color};transition:background .3s,color .3s"><span style="width:6px;height:6px;border-radius:50%;background:${s.dot}"></span>${s.label}</div>
      `).join('')}
      <span style="margin-left:auto;font-size:12px;color:#5c5a55">${status}</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))">
      <div style="padding:26px 24px 32px;display:flex;flex-direction:column;align-items:center;gap:16px;background:#fbfaf8;border-right:1px solid #eeebe5">
        <div style="display:flex;justify-content:space-between;width:100%;max-width:340px;font-family:'Geist Mono',monospace;font-size:12px;color:#5c5a55"><span>From ${m.name}</span><span>A4 · label + invoice</span></div>
        <div class="sample-paper" style="position:relative;width:300px;aspect-ratio:595 / 842;flex:none;overflow:hidden">
          <img src="/examples/label-previews/${m.key}-source.webp" alt="Fictional ${m.name} PDF showing the shipping label and invoice layout" width="595" height="842" class="sample-document-image">
          <div class="sample-scan" style="top:${scanTop};opacity:${scanOp};transition:${scanTr}"></div>
          <div class="sample-crop-frame" style="left:${m.left};top:${m.top};width:${m.width};height:${m.height};opacity:${frameOp};transform:${frameTf};box-shadow:${frameShadow}"><span>4 × 6 in</span></div>
        </div>
      </div>
      <div style="padding:26px 24px 32px;display:flex;flex-direction:column;align-items:center;gap:16px">
        <div style="display:flex;justify-content:space-between;width:100%;max-width:340px;font-family:'Geist Mono',monospace;font-size:12px;color:#5c5a55"><span>To your printer</span><span>${m.pages} × 4×6</span></div>
        <div class="sample-print-preview${m.key==='flipkart'?' sample-print-portrait':''}">
          <div class="sample-print-wait" style="opacity:${waitOp}">Waiting for crop…</div>
          ${[tfBack,tfMid,tfFront].map((transform,index)=>`
            <div class="sample-print-sheet" style="transform:${transform};opacity:${outOp}">
              <img class="sample-document-image" src="/examples/label-previews/${m.key}-label.webp" width="400" height="600" alt="${index===2?`Fictional ${m.name} label shown in ${m.key==='flipkart'?'portrait':'landscape'}`:''}">
            </div>
          `).join('')}
        </div>
        <div class="sample-print-options">
          <h3>${m.name} cropper options</h3>
          <ul>${m.options.map(option=>`<li>${option}</li>`).join('')}</ul>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;opacity:${outOp};transition:opacity .4s">
          <a href="${m.href}" style="background:#141414;color:#fff;font-family:'Geist Mono',monospace;font-size:12px;padding:9px 12px;border-radius:7px" data-effect="7">Open ${m.name} cropper →</a>
        </div>
      </div>
    </div>
    <div style="padding:12px 16px;border-top:1px solid #eeebe5;font-size:12.5px;color:#5c5a55;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">
      <span>Recreated from marketplace PDF layouts with fictional data. Sample barcodes are decorative.</span>
    </div>
  </div>
</section>`;}

export function features({tabs,playLabel,sceneLabel,s0,s1,s2,s3,s4,minis,pairsL,pairsR,couriers,picks}){return `<section id="how" data-home-section="features" style="max-width:1200px;margin:0 auto;padding:104px 24px 96px;scroll-margin-top:60px">
  <div style="display:flex;flex-direction:column;gap:16px;max-width:760px;margin-bottom:44px">
        <h2 style="margin:0;font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">What the label cropper does</h2>
    <p style="margin:0;font-size:18px;line-height:1.55;color:#5c5a55;max-width:620px;text-wrap:pretty">Upload the label PDF from your seller panel. PDFTech handles these five steps for you.</p>
  </div>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:28px;align-items:start">
    <div style="display:flex;flex-direction:column;gap:6px">
      ${tabs.map(t=>`
        <button data-feature="${t.index}" aria-pressed="${t.active}" style="text-align:left;border:1px solid ${t.border};background:${t.bg};padding:16px 18px;border-radius:12px;display:flex;flex-direction:column;gap:8px;cursor:pointer;position:relative;overflow:hidden;font:inherit;color:#141414;transition:background .25s,border-color .25s" data-effect="8">
          <span style="display:flex;gap:14px;align-items:baseline"><span style="font-family:'Geist Mono',monospace;font-size:12px;color:${t.numColor}">${t.n}</span><span style="font-weight:600;font-size:17px;letter-spacing:-.02em">${t.title}</span></span>
          ${t.active?`
            <span style="display:block;margin-left:30px;color:#5c5a55;font-size:14.5px;line-height:1.5;text-wrap:pretty;animation:ptUp .4s both">${t.desc}</span>
            <span data-feature-progress style="position:absolute;left:0;bottom:0;height:2px;background:#f24943;animation:${t.anim};animation-play-state:${t.play}"></span>
          `:''}
        </button>
      `).join('')}
      <button data-play style="align-self:flex-start;margin-top:8px;border:1px solid #d6d2c9;background:transparent;border-radius:8px;padding:8px 12px;font-family:'Geist Mono',monospace;font-size:12px;cursor:pointer;color:#141414">${playLabel}</button>
    </div>

    <div style="position:relative;min-height:460px;border:1px solid #e4e1da;border-radius:16px;background-color:#fbfaf8;background-image:radial-gradient(#e1ddd5 1px,transparent 1px);background-size:16px 16px;display:flex;align-items:center;justify-content:center;padding:44px 16px 24px;overflow:hidden">

      ${s0?`
        <div style="display:flex;flex-direction:column;align-items:center;gap:26px">
          <div style="display:grid;grid-template-columns:repeat(6,minmax(26px,54px));gap:10px">
            ${minis.map(x=>`
              <div style="position:relative;width:54px;height:76px;background:#fff;border:1px solid #dcd8d0">
                <div style="position:absolute;left:5px;top:5px;width:26px;height:38px;border:1px solid #141414;background:repeating-linear-gradient(180deg,transparent 0 6px,#ecE9e3 6px 8px)"></div>
                <div style="position:absolute;left:4px;right:4px;bottom:6px;height:20px;background:repeating-linear-gradient(180deg,#f0eee9 0 3px,transparent 3px 6px)"></div>
                <div style="position:absolute;left:2px;top:2px;width:32px;height:44px;border:1.5px dashed #f24943;background:rgba(242,73,67,.08);animation:${x.anim}"></div>
              </div>
            `).join('')}
          </div>
          <div style="display:flex;align-items:baseline;gap:12px;animation:ptUp .5s 1.6s both">
            <span style="font-size:44px;font-weight:600;letter-spacing:-.04em">48 labels</span>
            <span style="font-family:'Geist Mono',monospace;font-size:13px;color:#5c5a55">from one PDF</span>
          </div>
        </div>
      `:''}

      ${s1?`
        <div style="display:grid;grid-template-columns:minmax(0,150px) minmax(50px,120px) minmax(0,150px);align-items:start;width:100%;max-width:420px">
          <div style="display:flex;flex-direction:column;gap:30px">
            ${pairsL.map(p=>`
              <div style="height:80px;background:#fff;border:1px solid #141414;padding:9px;display:flex;flex-direction:column;justify-content:space-between;animation:${p.anim}">
                <span style="font-family:'Geist Mono',monospace;font-size:10px;font-weight:600">LABEL · ${p.courier}</span>
                <span style="height:14px;background:repeating-linear-gradient(90deg,#141414 0 2px,transparent 2px 4px,#141414 4px 5px,transparent 5px 8px)"></span>
                <span style="font-family:'Geist Mono',monospace;font-size:10px">${p.id}</span>
              </div>
            `).join('')}
          </div>
          <svg viewBox="0 0 120 300" preserveAspectRatio="none" width="100%" height="300" style="overflow:visible;display:block">
            <path d="M0 40 C60 40 60 150 120 150" style="fill:none;stroke:#f24943;stroke-width:1.5;stroke-dasharray:200;stroke-dashoffset:200;animation:ptDraw .7s .6s forwards"></path>
            <path d="M0 150 C60 150 60 260 120 260" style="fill:none;stroke:#f24943;stroke-width:1.5;stroke-dasharray:200;stroke-dashoffset:200;animation:ptDraw .7s .9s forwards"></path>
            <path d="M0 260 C60 260 60 40 120 40" style="fill:none;stroke:#f24943;stroke-width:1.5;stroke-dasharray:300;stroke-dashoffset:300;animation:ptDraw .8s 1.2s forwards"></path>
            <circle cx="0" cy="40" r="3.5" style="fill:#f24943"></circle><circle cx="0" cy="150" r="3.5" style="fill:#f24943"></circle><circle cx="0" cy="260" r="3.5" style="fill:#f24943"></circle>
            <circle cx="120" cy="40" r="3.5" style="fill:#f24943"></circle><circle cx="120" cy="150" r="3.5" style="fill:#f24943"></circle><circle cx="120" cy="260" r="3.5" style="fill:#f24943"></circle>
          </svg>
          <div style="display:flex;flex-direction:column;gap:30px">
            ${pairsR.map(p=>`
              <div style="height:80px;background:#fff;border:1px solid #dcd8d0;padding:9px;display:flex;flex-direction:column;gap:6px;animation:${p.anim}">
                <span style="font-family:'Geist Mono',monospace;font-size:10px;font-weight:600">TAX INVOICE</span>
                <span style="font-family:'Geist Mono',monospace;font-size:10px;color:#5c5a55">${p.id}</span>
                <span style="height:4px;background:#ecE9e3;width:85%"></span><span style="height:4px;background:#ecE9e3;width:60%"></span>
              </div>
            `).join('')}
          </div>
        </div>
      `:''}

      ${s2?`
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,104px));gap:8px;align-items:end;width:100%;max-width:450px;justify-content:center">
          ${couriers.map(c=>`
            <div style="display:flex;flex-direction:column;gap:8px">
              <div style="display:flex;flex-direction:column-reverse;gap:6px;min-height:230px;justify-content:flex-start">
                ${c.items.map(it=>`
                  <div style="height:44px;background:#fff;border:1px solid #141414;padding:6px;display:flex;flex-direction:column;justify-content:space-between;animation:${it.anim}">
                    <span style="height:10px;background:repeating-linear-gradient(90deg,#141414 0 2px,transparent 2px 4px,#141414 4px 5px,transparent 5px 7px)"></span>
                    <span style="font-family:'Geist Mono',monospace;font-size:8.5px">${it.awb}</span>
                  </div>
                `).join('')}
              </div>
              <div style="border-top:2px solid #141414;padding-top:8px;display:flex;flex-direction:column;gap:2px">
                <span style="font-weight:600;font-size:13px">${c.name}</span>
                <span style="font-family:'Geist Mono',monospace;font-size:11px;color:#5c5a55">${c.count} labels</span>
              </div>
            </div>
          `).join('')}
        </div>
      `:''}

      ${s3?`
        <div style="width:100%;max-width:460px;background:#fff;border:1px solid #dcd8d0;border-radius:10px;overflow:hidden;box-shadow:0 20px 40px -28px rgba(0,0,0,.3)">
          <div style="display:flex;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #eeebe5;font-family:'Geist Mono',monospace;font-size:11px"><span style="font-weight:600">PICKLIST · 29 NOV</span><span style="color:#5c5a55">48 orders</span></div>
          ${picks.map(r=>`
            <div style="display:grid;grid-template-columns:18px 110px 1fr 32px;gap:12px;align-items:center;padding:10px 14px;border-bottom:1px solid #f3f1ec;font-size:13px;animation:${r.anim}">
              <span style="width:14px;height:14px;border:1.5px solid #141414;border-radius:3px"></span>
              <span style="font-family:'Geist Mono',monospace;font-size:11.5px">${r.sku}</span>
              <span style="color:#5c5a55">${r.v}</span>
              <span style="font-weight:600;text-align:right">${r.q}</span>
            </div>
          `).join('')}
          <div style="display:flex;justify-content:space-between;padding:12px 14px;background:#fbfaf8;font-size:13px;animation:ptUp .4s 1.4s both"><span style="color:#5c5a55">6 SKUs</span><span style="font-weight:600">34 units</span></div>
        </div>
      `:''}

      ${s4?`
        <div style="display:flex;align-items:center;gap:28px;flex-wrap:wrap;justify-content:center">
          <div style="position:relative;width:244px;height:345px;background:#fff;border:1px solid #dcd8d0;box-shadow:0 20px 40px -28px rgba(0,0,0,.3);padding:12px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:12px">
            <div style="position:absolute;left:50%;top:6px;bottom:6px;border-left:1px dashed #b9b4aa"></div>
            <div style="position:absolute;top:50%;left:6px;right:6px;border-top:1px dashed #b9b4aa"></div>
            <div style="animation:ptPop .4s .1s both">${shippingLabel(104, 154, "Meesho", "PREPAID", "Valmo", "VL 0071 4428", "Priya Sharma", "Surat, GJ 394210", "KRT-BLU-M")}</div>
            <div style="animation:ptPop .4s .3s both">${shippingLabel(104, 154, "Meesho", "COD", "Delhivery", "DL 5520 1187", "Rahul Verma", "Jaipur, RJ 302017", "TSH-BLK-L")}</div>
            <div style="animation:ptPop .4s .5s both">${shippingLabel(104, 154, "Meesho", "PREPAID", "Shadowfax", "SF 8812 0034", "Ananya Iyer", "Pune, MH 411045", "DUP-RED-F")}</div>
            <div style="animation:ptPop .4s .7s both">${shippingLabel(104, 154, "Meesho", "PREPAID", "Xpressbees", "XB 1420 7765", "Imran Shaikh", "Indore, MP 452001", "BTL-1L-STL")}</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;max-width:150px;animation:ptUp .4s 1s both">
            <span style="font-size:40px;font-weight:600;letter-spacing:-.04em;line-height:1">4 <span style="font-family:'Instrument Serif',serif;font-style:italic;font-weight:400">per</span> A4</span>
            <span style="font-size:13.5px;color:#5c5a55;line-height:1.45">With cut lines. Any laser or inkjet printer.</span>
          </div>
        </div>
      `:''}
    </div>
  </div>
</section>`;}

export function calculator({orders,manualText,toolText,toolW,hoursMonth,sheets}){return `<section style="position:relative;overflow:hidden;background:#141414;color:#f7f6f2">
  <canvas data-calculator-art aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"></canvas>
  <div style="position:relative;max-width:1200px;margin:0 auto;padding:96px 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:56px;align-items:center">
    <div style="display:flex;flex-direction:column;gap:18px">
            <h2 style="margin:0;font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">How much time will you save?</h2>
      <p style="margin:0;font-size:17px;line-height:1.55;color:#bdb8ae;max-width:480px;text-wrap:pretty">Set your daily orders. Cropping, matching and sorting labels by hand takes about 20 seconds per order.</p>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:14px;max-width:480px">
        <div style="display:flex;justify-content:space-between;align-items:baseline"><span style="font-size:15px;color:#bdb8ae">Orders per day</span><span style="font-size:36px;font-weight:600;letter-spacing:-.03em" data-order-value>${orders}</span></div>
        <input type="range" min="10" max="1500" step="10" value="${orders}" id="home-orders" aria-label="Orders per day" style="width:100%">
        <div style="display:flex;justify-content:space-between;font-family:'Geist Mono',monospace;font-size:11px;color:#8f8a80"><span>10</span><span>1,500</span></div>
        <span style="font-size:13px;color:#8f8a80">The falling labels behind this section grow with your order count.</span>
      </div>
    </div>
    <div data-order-results style="display:flex;flex-direction:column;gap:28px;background:rgba(29,29,28,.82);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);border:1px solid #2d2c2a;border-radius:16px;padding:30px">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between;font-size:14px"><span style="color:#bdb8ae">By hand, per day</span><span style="font-weight:600">${manualText}</span></div>
        <div style="height:14px;background:#2d2c2a;border-radius:4px;overflow:hidden"><div style="height:100%;width:100%;background:#6b675f;border-radius:4px"></div></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:10px">
        <div style="display:flex;justify-content:space-between;font-size:14px"><span style="color:#bdb8ae">With PDFTech</span><span style="font-weight:600;color:#ff7a74">${toolText}</span></div>
        <div style="height:14px;background:#2d2c2a;border-radius:4px;overflow:hidden"><div style="height:100%;width:${toolW};background:#f24943;border-radius:4px;transition:width .3s"></div></div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;border-top:1px solid #2d2c2a;padding-top:24px">
        <div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:48px;font-weight:600;letter-spacing:-.04em;line-height:1">${hoursMonth}<span style="font-size:22px;color:#bdb8ae"> h</span></span><span style="font-size:13.5px;color:#bdb8ae">saved per month</span></div>
        <div style="display:flex;flex-direction:column;gap:6px"><span style="font-size:48px;font-weight:600;letter-spacing:-.04em;line-height:1">${sheets}</span><span style="font-size:13.5px;color:#bdb8ae">A4 sheets saved per month (4 labels per sheet)</span></div>
      </div>
      <span style="font-family:'Geist Mono',monospace;font-size:11px;color:#8f8a80">Illustrative estimates based on 26 working days a month</span>
    </div>
  </div>
</section>`;}

export function privacy(){return `<section id="privacy" style="max-width:1200px;margin:0 auto;padding:104px 24px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,400px),1fr));gap:56px;align-items:center;scroll-margin-top:60px">
  <div style="display:flex;flex-direction:column;gap:18px">
        <h2 style="margin:0;font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">Your files are never uploaded</h2>
    <p style="margin:0;font-size:18px;line-height:1.55;color:#5c5a55;max-width:520px;text-wrap:pretty">Shipping labels contain customer names, phone numbers and addresses. PDFTech processes your PDF in your browser, so it never reaches our servers.</p>
    <div style="display:flex;flex-direction:column;border-top:1px solid #e4e1da;margin-top:8px">
      <div style="display:flex;gap:14px;padding:14px 0;border-bottom:1px solid #e4e1da;font-size:15px"><span style="font-family:'Geist Mono',monospace;font-size:12px;color:#c7302b;padding-top:2px">✓</span>Processed on your device</div>
      <div style="display:flex;gap:14px;padding:14px 0;border-bottom:1px solid #e4e1da;font-size:15px"><span style="font-family:'Geist Mono',monospace;font-size:12px;color:#c7302b;padding-top:2px">✓</span>No sign-up needed</div>
      <div style="display:flex;gap:14px;padding:14px 0;border-bottom:1px solid #e4e1da;font-size:15px"><span style="font-family:'Geist Mono',monospace;font-size:12px;color:#c7302b;padding-top:2px">✓</span>Files are cleared when you close the tab</div>
    </div>
  </div>
  <div style="background:#fff;border:1px solid #e4e1da;border-radius:16px;padding:24px">
    <svg viewBox="0 0 520 300" width="100%" style="width:100%;height:auto;display:block;font-family:'Geist Mono',monospace">
      <rect x="10" y="20" width="320" height="250" rx="10" style="fill:#fbfaf8;stroke:#141414;stroke-width:1.5"></rect>
      <line x1="10" y1="50" x2="330" y2="50" style="stroke:#141414;stroke-width:1.5"></line>
      <circle cx="28" cy="35" r="4" style="fill:#e4e1da"></circle><circle cx="42" cy="35" r="4" style="fill:#e4e1da"></circle><circle cx="56" cy="35" r="4" style="fill:#e4e1da"></circle>
      <rect x="76" y="27" width="230" height="16" rx="4" style="fill:#fff;stroke:#e4e1da"></rect>
      <text x="86" y="39" style="font-size:9.5px;fill:#5c5a55">pdftech.in/flipkart-label-cropper</text>
      <path d="M44 96 h44 l14 14 v66 h-58 z" style="fill:#fff;stroke:#141414;stroke-width:1.5"></path>
      <path d="M88 96 v14 h14" style="fill:none;stroke:#141414;stroke-width:1.5"></path>
      <rect x="52" y="122" width="30" height="5" style="fill:#e4e1da"></rect><rect x="52" y="133" width="40" height="5" style="fill:#e4e1da"></rect><rect x="52" y="144" width="24" height="5" style="fill:#e4e1da"></rect>
      <text x="73" y="198" style="font-size:9.5px;fill:#141414;text-anchor:middle">labels.pdf</text>
      <g style="animation:ptPacket 2.4s ease-in-out infinite"><rect x="108" y="132" width="10" height="14" style="fill:#f24943"></rect></g>
      <circle cx="178" cy="139" r="24" style="fill:none;stroke:#f24943;stroke-width:2;stroke-dasharray:6 6;animation:ptSpin 6s linear infinite;transform-box:fill-box;transform-origin:center"></circle>
      <circle cx="178" cy="139" r="13" style="fill:#141414"></circle>
      <path d="M172 139 l4 4 l8 -8" style="fill:none;stroke:#fff;stroke-width:2"></path>
      <path d="M210 139 h20" style="stroke:#141414;stroke-width:1.5;stroke-dasharray:3 3;animation:ptFlow 1s linear infinite"></path>
      <rect x="250" y="102" width="44" height="66" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect>
      <rect x="244" y="108" width="44" height="66" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect>
      <rect x="238" y="114" width="44" height="66" style="fill:#fff;stroke:#141414;stroke-width:1.5"></rect>
      <rect x="244" y="124" width="32" height="10" style="fill:#141414;opacity:.85"></rect>
      <rect x="244" y="142" width="26" height="4" style="fill:#e4e1da"></rect><rect x="244" y="151" width="20" height="4" style="fill:#e4e1da"></rect>
      <text x="170" y="236" style="font-size:10px;fill:#5c5a55;text-anchor:middle">processed in your browser</text>
      <path d="M330 145 H420" style="fill:none;stroke:#b9b4aa;stroke-width:1.5;stroke-dasharray:6 6;animation:ptFlow 1.2s linear infinite"></path>
      <g style="animation:ptBlock 1.8s ease-in-out infinite;transform-box:fill-box;transform-origin:center">
        <circle cx="375" cy="145" r="15" style="fill:#f24943"></circle>
        <path d="M369 139 l12 12 M381 139 l-12 12" style="stroke:#fff;stroke-width:2.4;stroke-linecap:round"></path>
      </g>
      <rect x="430" y="105" width="76" height="24" rx="4" style="fill:#fff;stroke:#c9c4ba;stroke-width:1.5"></rect>
      <rect x="430" y="133" width="76" height="24" rx="4" style="fill:#fff;stroke:#c9c4ba;stroke-width:1.5"></rect>
      <rect x="430" y="161" width="76" height="24" rx="4" style="fill:#fff;stroke:#c9c4ba;stroke-width:1.5"></rect>
      <circle cx="443" cy="117" r="3" style="fill:#c9c4ba;animation:ptPulse 2s infinite"></circle><circle cx="443" cy="145" r="3" style="fill:#c9c4ba;animation:ptPulse 2s .4s infinite"></circle><circle cx="443" cy="173" r="3" style="fill:#c9c4ba;animation:ptPulse 2s .8s infinite"></circle>
      <text x="468" y="206" style="font-size:10px;fill:#5c5a55;text-anchor:middle">servers</text>
      <text x="468" y="220" style="font-size:10px;fill:#5c5a55;text-anchor:middle">storage off</text>
      <text x="375" y="186" style="font-size:11px;font-weight:600;fill:#c7302b;text-anchor:middle">0 bytes</text>
    </svg>
  </div>
</section>`;}

export function catalog({toolCount,cats,toolsShown,expanded,matchCount}){return `<section id="tools" data-home-section="tools" style="background:#fff;border-top:1px solid #e4e1da;border-bottom:1px solid #e4e1da;scroll-margin-top:60px">
  <div style="max-width:1200px;margin:0 auto;padding:104px 24px">
    <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:24px;flex-wrap:wrap;margin-bottom:32px">
      <div style="display:flex;flex-direction:column;gap:16px;max-width:640px">
                <h2 style="margin:0;font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">Free online PDF tools</h2>
        <p style="margin:0;font-size:18px;line-height:1.55;color:#5c5a55;text-wrap:pretty">Merge, split, compress, convert and sign PDFs. ${toolCount} tools, all free.</p>
      </div>
      <div style="position:relative;width:100%;max-width:380px">
        <input id="tool-search" type="search" aria-label="Search PDF tools" placeholder="Search PDF tools" style="width:100%;font:inherit;font-size:15px;padding:13px 14px 13px 40px;border:1px solid #d6d2c9;border-radius:10px;background:#fbfaf8;color:#141414;outline:none" data-effect="9">
        <svg viewBox="0 0 20 20" width="16" height="16" style="position:absolute;left:14px;top:50%;transform:translateY(-50%)"><circle cx="8.5" cy="8.5" r="6" style="fill:none;stroke:#5c5a55;stroke-width:1.8"></circle><path d="M13 13 L18 18" style="stroke:#5c5a55;stroke-width:1.8;stroke-linecap:round"></path></svg>
      </div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:24px">
      ${cats.map(c=>`
        <button class="filter" data-category="${c.name}" aria-pressed="${c.active}" style="border:1px solid ${c.border};background:${c.bg};color:${c.color};border-radius:999px;padding:8px 14px;font:inherit;font-size:13.5px;cursor:pointer;transition:all .2s;display:flex;align-items:center;gap:8px"><span style="width:8px;height:8px;border-radius:50%;background:${c.dot}"></span>${c.name}</button>
      `).join('')}
    </div>
    <div id="tool-grid" class="home-tool-grid${expanded?'':' home-tool-preview'}">
      ${toolsShown.map(t=>`
        <a class="tool-card home-v2-tool" href="${t.href}" style="border:1px solid #e4e1da;border-radius:12px;padding:16px 16px 18px;display:flex;flex-direction:column;gap:8px;min-height:124px;color:#141414;transition:border-color .2s,transform .2s" data-effect="10">
          <span style="display:flex;justify-content:space-between;align-items:center"><span style="width:42px;height:42px;border-radius:11px;background:${t.tint};display:flex;align-items:center;justify-content:center">${t.icon}</span><span style="font-family:'Geist Mono',monospace;font-size:10.5px;letter-spacing:.04em;text-transform:uppercase;color:${t.ink}">${t.cat}</span></span>
          <span style="font-weight:600;font-size:16px;letter-spacing:-.02em">${t.name}</span>
          <span style="font-size:13.5px;line-height:1.45;color:#5c5a55;text-wrap:pretty">${t.desc}</span>
        </a>
      `).join('')}
      ${!expanded&&matchCount>5?`<button type="button" class="home-tool-more" data-show-all aria-controls="tool-grid" aria-expanded="false"${matchCount<=11?' data-fits-desktop':''}${matchCount<=8?' data-fits-tablet':''}>
        <span class="home-tool-more-icon"><i data-lucide="grid2-x2"></i></span>
        <strong>See all tools</strong>
        <span aria-hidden="true">→</span>
      </button>`:''}
    </div>
    <div data-empty-tools>${matchCount===0?`
      <div style="padding:40px;text-align:center;border:1px dashed #d6d2c9;border-radius:12px;color:#5c5a55">No tools found. <button id="reset-search" type="button">Show all tools</button></div>
    `:''}</div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:20px;font-size:14px;color:#5c5a55;flex-wrap:wrap;gap:12px">
      <span data-tool-count aria-live="polite" style="font-family:'Geist Mono',monospace;font-size:12px">${matchCount} PDF tools</span>
      <span data-collapse-catalog>${expanded?'<button type="button" data-show-fewer aria-controls="tool-grid" aria-expanded="true">Show fewer tools ↑</button>':''}</span>
    </div>
  </div>
</section>`;}

export function comparison({compare}){return `<section style="max-width:1200px;margin:0 auto;padding:104px 24px">
  <div style="display:flex;flex-direction:column;gap:16px;max-width:760px;margin-bottom:40px">
        <h2 style="margin:0;font-size:clamp(32px,4.4vw,54px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">PDFTech vs cropping labels by hand</h2>
  </div>
  <div style="overflow-x:auto;border:1px solid #e4e1da;border-radius:14px;background:#fff">
    <div style="min-width:760px;display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr">
      <div style="padding:16px 18px;border-bottom:1px solid #e4e1da"></div>
      <div style="padding:16px 18px;border-bottom:1px solid #e4e1da;background:#141414;color:#fff;font-weight:600;font-size:15px">PDFTech</div>
      <div style="padding:16px 18px;border-bottom:1px solid #e4e1da;font-weight:600;font-size:15px">By hand</div>
      <div style="padding:16px 18px;border-bottom:1px solid #e4e1da;font-weight:600;font-size:15px">Other online croppers</div>
      ${compare.map(r=>`
        <div style="padding:14px 18px;border-bottom:1px solid #f0eee9;font-size:14.5px">${r.k}</div>
        <div style="padding:14px 18px;border-bottom:1px solid #f0eee9;font-size:14.5px;background:#fdf1f0;font-weight:500">${r.a}</div>
        <div style="padding:14px 18px;border-bottom:1px solid #f0eee9;font-size:14.5px;color:#5c5a55">${r.b}</div>
        <div style="padding:14px 18px;border-bottom:1px solid #f0eee9;font-size:14.5px;color:#5c5a55">${r.c}</div>
      `).join('')}
    </div>
  </div>
</section>`;}

export function faq({faqs}){return `<section id="faq" data-home-section="faq" style="max-width:1200px;margin:0 auto;padding:0 24px 104px;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:48px;scroll-margin-top:80px">
  <div style="display:flex;flex-direction:column;gap:16px">
        <h2 style="margin:0;font-size:clamp(32px,4vw,48px);line-height:1.02;letter-spacing:-.042em;font-weight:600;text-wrap:balance">Frequently asked questions</h2>
  </div>
  <div style="display:flex;flex-direction:column;border-top:1px solid #e4e1da;grid-column:span 2;min-width:0">
    ${faqs.map(f=>`
      <div style="border-bottom:1px solid #e4e1da">
        <button data-faq="${f.index}" aria-expanded="${f.open}" style="width:100%;display:flex;justify-content:space-between;gap:16px;align-items:center;text-align:left;border:0;background:transparent;padding:20px 0;font:inherit;font-size:17px;font-weight:500;letter-spacing:-.015em;cursor:pointer;color:#141414">${f.q}<span style="font-family:'Geist Mono',monospace;font-size:18px;color:#c7302b;flex:none">${f.sign}</span></button>
        ${f.open?`
          <p style="margin:0 0 22px;font-size:15.5px;line-height:1.6;color:#5c5a55;max-width:680px;text-wrap:pretty;animation:ptUp .3s both">${f.a}</p>
        `:''}
      </div>
    `).join('')}
  </div>
</section>`;}

export function cta(){return `<section style="max-width:1200px;margin:0 auto;padding:0 24px 80px">
  <div style="background:#141414;color:#f7f6f2;border-radius:20px;padding:clamp(36px,6vw,72px);display:flex;flex-direction:column;gap:28px;position:relative;overflow:hidden;isolation:isolate">
    <div style="position:absolute;right:-20px;top:0;bottom:0;width:52%;z-index:-1;opacity:.14;background-image:repeating-linear-gradient(90deg,#f7f6f2 0 3px,transparent 3px 6px,#f7f6f2 6px 7px,transparent 7px 12px,#f7f6f2 12px 16px,transparent 16px 19px,#f7f6f2 19px 20px,transparent 20px 26px);background-size:240px 100%;animation:ptBar 7s linear infinite;-webkit-mask-image:linear-gradient(90deg,transparent,#000 45%);mask-image:linear-gradient(90deg,transparent,#000 45%);pointer-events:none"></div>
    <div style="position:absolute;right:0;top:0;width:52%;height:2px;z-index:-1;background:#f24943;box-shadow:0 0 16px 3px rgba(242,73,67,.6);animation:tScanCta 4s ease-in-out infinite alternate;pointer-events:none"></div>
    <h2 style="margin:0;font-size:clamp(34px,5vw,64px);line-height:1;letter-spacing:-.045em;font-weight:600;max-width:820px;text-wrap:balance">Crop your <span style="font-family:'Instrument Serif',serif;font-style:italic;font-weight:400;color:#ff7a74">shipping labels</span> now</h2>
    <div style="display:flex;gap:10px;flex-wrap:wrap">
      <a href="/amazon-label-cropper" style="background:#f7f6f2;color:#141414;padding:15px 20px;border-radius:10px;font-weight:500;display:flex;gap:10px;align-items:center" data-effect="11"><span style="width:8px;height:8px;border-radius:50%;background:#ff9900"></span>Amazon label cropper</a>
      <a href="/flipkart-label-cropper" style="background:#f7f6f2;color:#141414;padding:15px 20px;border-radius:10px;font-weight:500;display:flex;gap:10px;align-items:center" data-effect="12"><span style="width:8px;height:8px;border-radius:50%;background:#2874f0"></span>Flipkart label cropper</a>
      <a href="/meesho-label-cropper" style="background:#f7f6f2;color:#141414;padding:15px 20px;border-radius:10px;font-weight:500;display:flex;gap:10px;align-items:center" data-effect="13"><span style="width:8px;height:8px;border-radius:50%;background:#9f2089"></span>Meesho label cropper</a>
    </div>
    <span style="font-size:14px;color:#bdb8ae">Free. No sign-up. Files stay on your device.</span>
  </div>
</section>`;}
