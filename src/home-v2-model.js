import { tools } from "./tools.js";
import { esc } from "./tool-content.js";
import { toolSlug } from "./urls.js";
import { toolIcon } from "./tool-icons.js";

const pdfTools=tools.filter(tool=>tool.category!=='Shipping labels');

export class HomeDesign {
  state={mp:"flipkart",phase:3,tab:0,playing:true,orders:120,q:"",cat:"All tools",expanded:false,faq:0,tut:0};
  categoryColors={"All tools":"conic-gradient(#c7302b 0 25%,#2457c5 0 50%,#167a52 0 75%,#a86b00 0)",Organize:"#2457c5",Optimize:"#167a52",Convert:"#a86b00","Edit & sign":"#6b3fd4",Security:"#141414"};
  cleanups=[];
  MPS = {
    amazon: { name: 'Amazon', dot: '#ff9900', file: 'amazon_labels_demo.pdf', pages: 64, crop: [43,45,515,323] },
    flipkart: { name: 'Flipkart', dot: '#2874f0', file: 'flipkart_labels_demo.pdf', pages: 48, crop: [180,17,242,365] },
    meesho: { name: 'Meesho', dot: '#9f2089', file: 'meesho_labels_demo.pdf', pages: 112, crop: [13,13,569,328] }
  };
  printOptions = {
    amazon: ['4×6 thermal or A4','Keep matched invoices','Print SKU and quantity','Create SKU picklists'],
    flipkart: ['4×6 thermal or A4','Keep matched invoices','Sort by courier','Create SKU picklists'],
    meesho: ['4×6 thermal or A4','Keep or omit invoices','Group by courier','Add a store QR code']
  };
  TABS = [
    { n: '01', title: 'Crop labels to 4×6', desc: 'Crop every label in your PDF to 4×6 inches in one go. Works with Zebra, TSC, Xprinter and other thermal printers.' },
    { n: '02', title: 'Keep invoices with labels', desc: 'Each label stays next to its tax invoice, so the right invoice goes in the right package. Print both or labels only.' },
    { n: '03', title: 'Sort by courier', desc: 'Group labels by Delhivery, Ekart, Shadowfax, Xpressbees and other couriers, so each pickup is one stack.' },
    { n: '04', title: 'Create a SKU picklist', desc: 'See how many units of each SKU and size you need to pack today, across all orders.' },
    { n: '05', title: 'Print 4 labels on A4', desc: 'No thermal printer? Print four labels per A4 sheet with cut lines on any laser or inkjet printer.' }
  ];
  CATS = ['All tools', 'Organize', 'Convert', 'Optimize', 'Edit & sign', 'Security'];
  FAQS = [
    { q: 'How do I crop Amazon, Flipkart or Meesho labels to 4×6?', a: 'Download the label PDF from your seller panel, open the cropper for your marketplace and upload the file. PDFTech crops every label to 4×6 inches. Download the new PDF and print it on your thermal printer.' },
    { q: 'Is PDFTech free?', a: 'Yes. All PDFTech tools are free with no account or subscription. Files can be up to 50 MB each and 100 MB per task, with up to 500 pages per PDF.' },
    { q: 'Which thermal printers does it work with?', a: 'Any printer that takes 4×6 inch (101.6 × 152.4 mm) labels, including Zebra, TSC, Xprinter, TVS and Rongta. Set the paper size to 4×6 and print at 100% scale.' },
    { q: 'Are my files uploaded?', a: 'No. Files are processed in your browser and server upload storage is disabled. Your workspace clears when you leave the tool or refresh the page.' },
    { q: 'Can I print labels without a thermal printer?', a: 'Yes. Choose A4 output and PDFTech fits four labels per sheet with cut marks, for any laser or inkjet printer.' },
    { q: 'Does it work on mobile?', a: 'Yes. Open PDFTech in any modern mobile browser. Very large PDFs can take longer on phones with less memory.' }
  ];
  canvasKit(c, onSize) {
    const host = c.parentElement, ctx = c.getContext('2d'), st = { W: 0, H: 0, mx: -9999, my: -9999 };
    const size = () => { const r = host.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1); st.W = r.width; st.H = r.height; c.width = r.width * d; c.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0); onSize(st); };
    const ro = new ResizeObserver(size); ro.observe(host); size();
    const mv = e => { const r = host.getBoundingClientRect(); st.mx = e.clientX - r.left; st.my = e.clientY - r.top; };
    const lv = () => { st.mx = st.my = -9999; };
    host.addEventListener('pointermove', mv); host.addEventListener('pointerleave', lv);
    this.cleanups.push(() => { ro.disconnect(); host.removeEventListener('pointermove', mv); host.removeEventListener('pointerleave', lv); });
    return { ctx, st, reduce: window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches };
  }
  loop(draw, reduce) {
    let id; const f = t => { draw(t); if (!reduce) id = requestAnimationFrame(f); };
    id = requestAnimationFrame(f); this.cleanups.push(() => cancelAnimationFrame(id));
  }
  initHero() {
    const c = this.heroCv.current; if (!c) return;
    let cells = []; const G = 46;
    const { ctx, st, reduce } = this.canvasKit(c, s => { cells = []; for (let y = G / 2; y < s.H; y += G) for (let x = G / 2; x < s.W; x += G) cells.push({ x, y, v: 0 }); });
    this.loop(t => {
      ctx.clearRect(0, 0, st.W, st.H);
      for (const p of cells) {
        const dx = p.x - st.mx, dy = p.y - st.my, d = Math.sqrt(dx * dx + dy * dy);
        p.v += (Math.max(0, 1 - d / 190) - p.v) * .09;
        const idle = .5 + .5 * Math.sin(t / 1700 + (p.x * .7 + p.y) / 150);
        if (p.v < .04) {
          ctx.strokeStyle = 'rgba(20,20,20,' + (.06 + .08 * idle) + ')'; ctx.lineWidth = 1; ctx.beginPath();
          ctx.moveTo(p.x - 3.5, p.y); ctx.lineTo(p.x + 3.5, p.y); ctx.moveTo(p.x, p.y - 3.5); ctx.lineTo(p.x, p.y + 3.5); ctx.stroke();
        } else {
          const v = p.v, w = 4 + v * 12, hh = w * 1.5;
          ctx.save(); ctx.translate(p.x - dx * .14 * v, p.y - dy * .14 * v); ctx.rotate((1 - v) * .9 * (dx > 0 ? 1 : -1));
          ctx.strokeStyle = 'rgba(242,73,67,' + (.18 + .62 * v) + ')'; ctx.lineWidth = 1.2; ctx.strokeRect(-w / 2, -hh / 2, w, hh);
          if (v > .4) { ctx.fillStyle = 'rgba(20,20,20,' + ((v - .4) * .9) + ')'; ctx.fillRect(-w / 2 + 2, -hh / 2 + hh * .28, w - 4, hh * .16); ctx.fillRect(-w / 2 + 2, -hh / 2 + hh * .58, (w - 4) * .7, 1.2); }
          ctx.restore();
        }
      }
    }, reduce);
  }
  initCalc() {
    const c = this.calcCv.current; if (!c) return;
    let ps = [];
    const spawn = (s, top) => ({ x: Math.random() * s.W, y: top ? -20 - Math.random() * 60 : Math.random() * s.H, vy: .3 + Math.random() * .7, r: Math.random() * 6.28, vr: (Math.random() - .5) * .012, s: 7 + Math.random() * 8, hot: Math.random() < .16, ox: 0 });
    const { ctx, st, reduce } = this.canvasKit(c, s => { if (!ps.length) for (let i = 0; i < 20; i++) ps.push(spawn(s, false)); });
    this.loop(() => {
      ctx.clearRect(0, 0, st.W, st.H);
      const target = Math.min(170, Math.round(6 + this.state.orders / 9));
      if (ps.length < target) ps.push(spawn(st, true)); else if (ps.length > target) ps.pop();
      for (const p of ps) {
        p.y += p.vy; p.r += p.vr;
        const dx = p.x + p.ox - st.mx, dy = p.y - st.my, d = Math.sqrt(dx * dx + dy * dy) || 1;
        if (d < 110) p.ox += dx / d * (110 - d) * .05; p.ox *= .97;
        if (p.y > st.H + 24) Object.assign(p, spawn(st, true));
        const s = p.s; ctx.save(); ctx.translate(p.x + p.ox, p.y); ctx.rotate(p.r);
        ctx.strokeStyle = p.hot ? 'rgba(242,73,67,.6)' : 'rgba(247,246,242,.14)'; ctx.lineWidth = 1; ctx.strokeRect(-s / 2, -s * .75, s, s * 1.5);
        ctx.fillStyle = p.hot ? 'rgba(242,73,67,.35)' : 'rgba(247,246,242,.08)'; ctx.fillRect(-s / 2 + 1.5, -s * .75 + s * .35, s - 3, s * .22);
        ctx.restore();
      }
    }, reduce);
  }
  fmt(min) {
    if (min < 1) return 'under 1 min';
    if (min < 60) return Math.round(min) + ' min';
    const h = Math.floor(min / 60), m = Math.round(min % 60);
    return h + ' h ' + (m ? m + ' min' : '');
  }
  renderVals() {
    const s = this.state;
    const key = s.mp;
    const M = this.MPS[key] || this.MPS.flipkart;
    const ph = s.phase;
    const [left,top,width,height]=M.crop.map((size,index)=>`${size/(index%2?842:595)*100}%`);
    const m = { ...M, key, href: '/'+key+'-label-cropper', left, top, width, height, options:this.printOptions[key] };
    const mpTabs = Object.keys(this.MPS).map(k => ({ key:k, active:k===key, name: this.MPS[k].name, dot: this.MPS[k].dot, bg: k === key ? '#141414' : 'transparent', color: k === key ? '#fff' : '#5c5a55' }));
    const stepNames = ['Read PDF', 'Find labels', 'Crop to 4×6', 'Ready to print'];
    const steps = stepNames.map((label, i) => {
      const cur = i === ph, done = i < ph;
      return { label: (done ? '✓ ' : '') + label, bg: cur ? '#fdeceb' : 'transparent', color: cur ? '#b32a25' : done ? '#141414' : '#8a867e', dot: cur ? '#f24943' : done ? '#141414' : '#d6d2c9' };
    });
    const status = [`Reading ${M.pages} pages…`, `Found ${M.pages} labels and ${M.pages} invoices`, `Cropping ${M.pages} / ${M.pages}`, `Done. ${M.pages} labels ready`][ph];
    const ready = ph === 3, cropping = ph >= 2;
    const playing = s.playing;
    const tabs = this.TABS.map((t, i) => ({ ...t, index:i, active: i === s.tab, bg: i === s.tab ? '#fff' : 'transparent', border: i === s.tab ? '#e4e1da' : 'transparent', numColor: i === s.tab ? '#c7302b' : '#8a867e', anim: 'ptGrow 6.5s linear forwards', play: playing ? 'running' : 'paused' }));
    const minis = Array.from({ length: 12 }, (_, i) => ({ anim: `ptPop .4s cubic-bezier(.2,.9,.3,1.3) ${(0.15 + i * 0.1).toFixed(2)}s both` }));
    const pa = d => `ptUp .4s ${d}s both`;
    const pairsL = [{ id: 'OD4330 1182', courier: 'EKART' }, { id: 'OD4330 1183', courier: 'DELHIVERY' }, { id: 'OD4330 1184', courier: 'EKART' }].map((x, i) => ({ ...x, anim: pa(i * 0.12) }));
    const pairsR = [{ id: 'OD4330 1184' }, { id: 'OD4330 1182' }, { id: 'OD4330 1183' }].map((x, i) => ({ ...x, anim: pa(0.3 + i * 0.12) }));
    let k = 0;
    const cdef = [['Delhivery', 3], ['Ekart', 4], ['Shadowfax', 2], ['Xpressbees', 3]];
    const couriers = cdef.map(([name, n], ci) => ({ name, count: [14, 19, 6, 9][ci], items: Array.from({ length: n }, (_, j) => ({ awb: name.slice(0, 2).toUpperCase() + ' ' + (4410 + ci * 37 + j * 11), anim: `ptDrop .55s cubic-bezier(.2,.9,.3,1.1) ${(0.1 + (k++) * 0.11).toFixed(2)}s both` })) }));
    const picks = [['KRT-BLU-M', 'Kurti · Blue · M', 9], ['KRT-BLU-L', 'Kurti · Blue · L', 7], ['TSH-BLK-L', 'T-shirt · Black · L', 6], ['DUP-RED-F', 'Dupatta · Red · Free size', 5], ['PHC-IP15-CL', 'Phone case · iPhone 15', 4], ['BTL-1L-STL', 'Steel bottle · 1 L', 3]].map(([sku, v, q], i) => ({ sku, v, q, anim: pa(0.1 + i * 0.12) }));
    const o = s.orders, manual = o * 20 / 60, tool = 0.5 + o * 0.002;
    const q = s.q.trim().toLowerCase();
    const filtered=pdfTools.filter(t=>(s.cat==="All tools"||t.category===s.cat)&&(!q||[t.name,t.desc,t.category].join(" ").toLowerCase().includes(q)));
    const toolsShown=(s.expanded?filtered:filtered.slice(0,11)).map(t=>({name:esc(t.name),cat:esc(t.category),desc:esc(t.desc),href:"/"+toolSlug(t.id),tint:t.tint,ink:t.color,icon:toolIcon(t)}));
    const cats=this.CATS.map(name=>{const active=s.cat===name;return {name,active,bg:active?"#141414":"#fff",color:active?"#fff":"#141414",border:active?"#141414":"#d6d2c9",dot:this.categoryColors[name]};});
    const couriersList = ['Amazon', 'Flipkart', 'Meesho', 'Delhivery', 'Ekart', 'Shadowfax', 'Xpressbees', 'Valmo', 'DTDC', 'Blue Dart', 'Ecom Express', 'Shiprocket'];
    return {
      m, mpTabs, steps, status, toolCount:pdfTools.length,
      tutN: s.tut + 1,
      tutSteps: ['Download the label PDF from your seller panel', 'Drop the PDF on PDFTech', 'Every label is cropped to 4×6', 'Print and stick it on the parcel'].map((t, i) => ({ n: i + 1, t, bg: i === s.tut ? '#fdeceb' : 'transparent', badge: i === s.tut ? '#c7302b' : i < s.tut ? '#141414' : '#ecE9e3', badgeC: i <= s.tut ? '#fff' : '#5c5a55', c: i === s.tut ? '#141414' : '#5c5a55' })),
      tapeA: [].concat(...Array(4).fill(['Crop to 4×6', 'Keep invoices', 'Sort by courier', 'SKU picklist', 'Print on A4', 'No upload'])),
      scanTop: ph === 1 ? '100%' : '0%', scanOp: ph === 1 ? 1 : 0, scanTr: ph === 1 ? 'top 1.4s linear, opacity .2s' : 'opacity .2s',
      frameOp: cropping ? 1 : 0, frameTf: cropping ? 'scale(1)' : 'scale(1.18)',
      frameShadow: cropping ? '0 0 0 600px rgba(20,20,20,.38)' : '0 0 0 600px rgba(20,20,20,0)',
      outOp: ready ? 1 : 0, waitOp: ready ? 0 : 1,
      tfFront: ready ? 'none' : 'translate(-90px,0) scale(.8)',
      tfMid: ready ? 'translate(10px,-10px) rotate(3deg)' : 'translate(-90px,0) scale(.8)',
      tfBack: ready ? 'translate(-12px,-18px) rotate(-4deg)' : 'translate(-90px,0) scale(.8)',
      couriersLoop: couriersList.concat(couriersList),
      tabs, playLabel: playing ? '❚❚  Pause' : '▶  Play',
      sceneLabel: this.TABS[s.tab].n + ' / ' + this.TABS[s.tab].title.toLowerCase(),
      s0: s.tab === 0, s1: s.tab === 1, s2: s.tab === 2, s3: s.tab === 3, s4: s.tab === 4,
      minis, pairsL, pairsR, couriers, picks,
      orders: o,
      manualText: this.fmt(manual), toolText: this.fmt(tool), toolW: Math.max(1.5, tool / manual * 100).toFixed(1) + '%',
      hoursMonth: Math.round((manual - tool) * 26 / 60), sheets: Math.round(o * 26 * 0.75).toLocaleString('en-IN'),
      cats, toolsShown, expanded:s.expanded, matchCount:filtered.length,
      compare: [
        { k: 'Amazon, Flipkart and Meesho labels', a: 'Yes', b: 'Page by page', c: 'Varies' },
        { k: 'Keeps the matching invoice', a: 'Yes', b: 'Manual', c: 'Varies' },
        { k: 'Sorts labels by courier', a: 'Yes', b: 'No', c: 'Rarely' },
        { k: 'SKU picklist', a: 'Yes', b: 'Spreadsheet work', c: 'Rarely' },
        { k: 'Customer data stays on your device', a: 'Yes', b: 'Yes', c: 'Uploaded to a server' },
        { k: 'Sign-up', a: 'None', b: 'None', c: 'Often required' },
        { k: 'Time for 100 labels', a: 'About a minute', b: '30–40 minutes', c: 'A few minutes' }
      ],
      faqs: this.FAQS.map((f, i) => ({ ...f, index:i, open: s.faq === i, sign: s.faq === i ? '−' : '+' }))
    };
  }
}
