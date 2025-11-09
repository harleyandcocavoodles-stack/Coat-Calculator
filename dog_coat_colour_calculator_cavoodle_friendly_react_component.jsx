/*
  Dog Coat Colour Calculator — Embeddable Web Component (no dependencies)
  ---------------------------------------------------------------
  Usage:
    1) **Most site builders (Wix/Squarespace/WordPress)**
       Add this to the **HEAD** or via your platform’s “Custom Code / Header” settings:

       <script src="/path/coat-colour-calculator-widget.js"></script>

       Then place the custom element where you want it to appear:

       <coat-colour-calculator title="Dog Coat Colour Calculator"></coat-colour-calculator>

    2) **If your builder strips scripts in the page body**
       Host a simple page (e.g., /tools/coat-calculator.html) and embed it with an iFrame (snippet below).

    Optional attributes:
      - title="..."                 : Heading text
      - csv-file="offspring.csv"   : Download filename for CSV
      - brand="Harley & Co"        : Adds small brand text in footer

  Notes:
    • Pure Web Component using Shadow DOM. No React, no Tailwind, no build step.
    • Educational simplification for Cavoodles (Poodle × Cavalier) loci: E, K, A, B, D, S, M, Cu.
    • Includes merle × merle warning, CSV export, copy/load JSON setup.
*/

// IMPORTANT for site builders: This file is plain JS (no modules).
// Load it with: <script src="/path/coat-colour-calculator-widget.js"></script>
class CoatColourCalculatorElement extends HTMLElement {
  static get observedAttributes() { return ["title", "csv-file", "brand"]; }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    // ===== Genetic model data =====
    this.loci = [
      { key: "E",  name: "Extension (E)",      desc: "Controls ability to make black/brown pigment (e/e = red/apricot).", alleles: ["E","e"],           dom:["E","e"],  defaults:["E","e"] },
      { key: "K",  name: "Dominant Black (K)",  desc: "K^B blocks agouti patterns; kk allows A locus to show.",                alleles: ["K^B","k^br","k"], dom:["K^B","k^br","k"], defaults:["K^B","k"] },
      { key: "A",  name: "Agouti (A)",          desc: "Shows when kk. ay=sable/fawn; at=tan points/phantom; a=recessive black.", alleles: ["ay","at","a"], dom:["ay","at","a"], defaults:["ay","at"] },
      { key: "B",  name: "Brown (B)",           desc: "bb turns black to brown (chocolate).",                                   alleles: ["B","b"],         dom:["B","b"],  defaults:["B","b"] },
      { key: "D",  name: "Dilute (D)",           desc: "dd dilutes black→blue and brown→isabella/lilac.",                       alleles: ["D","d"],         dom:["D","d"],  defaults:["D","d"] },
      { key: "S",  name: "White Spotting (S)",   desc: "Simplified: S=solid/minimal; sp=piebald/white patches.",                alleles: ["S","sp"],        dom:["S","sp"], defaults:["S","sp"] },
      { key: "M",  name: "Merle (M)",            desc: "Mm=merle; mm=non‑merle; MM discouraged (health risk).",                 alleles: ["M","m"],         dom:["M","m"],  defaults:["m","m"] },
      { key: "Cu", name: "Curl (Cu)",            desc: "KRT71: Cu/Cu straight; Cu/c2 wavy; c2/c2 curly.",                        alleles: ["Cu","c2"],       dom:["Cu","c2"], defaults:["Cu","c2"] },
    ];

    this.parentA = Object.fromEntries(this.loci.map(l=>[l.key,[...l.defaults]]));
    this.parentB = Object.fromEntries(this.loci.map(l=>[l.key,[...l.defaults]]));

    this.csvFile = this.getAttribute("csv-file") || "coat_calculator_offspring.csv";
    this.render();
    this.update();
  }

  attributeChangedCallback(name, oldVal, newVal) {
    if (oldVal !== newVal) this.updateHeadingAndBrand();
  }

  orderAlleles(a,b,dom=[]) {
    if (a===b) return [a,b];
    const ia=dom.indexOf(a), ib=dom.indexOf(b);
    if (ia===-1 && ib===-1) return [a,b].sort();
    if (ia===-1) return [b,a];
    if (ib===-1) return [a,b];
    return ia<=ib ? [a,b] : [b,a];
  }

  crossLocus([a1,a2],[b1,b2],dom){
    const g1=[a1,a2], g2=[b1,b2];
    const out={};
    for(let i=0;i<2;i++) for(let j=0;j<2;j++){
      const pair=this.orderAlleles(g1[i],g2[j],dom).join("/");
      out[pair]=(out[pair]||0)+1;
    }
    return Object.entries(out).map(([genotype,count])=>({genotype,p:count/4})).sort((a,b)=>b.p-a.p);
  }

  inferPhenotype(sample){
    const G=(L)=>sample[L].split("/");
    const E=G("E"), K=G("K"), A=G("A"), B=G("B"), D=G("D"), S=G("S"), M=G("M"), Cu=G("Cu");
    const ee=(E[0]==="e"&&E[1]==="e");
    const KBpresent=K.includes("K^B");
    const kk=K.every(x=>x==="k");
    const brindlePossible=K.includes("k^br")&&(K.includes("k")||K.includes("k^br"));
    const bb=B.every(x=>x==="b");
    const dd=D.every(x=>x==="d");
    const at=A.includes("at"), ay=A.includes("ay"), aa=A.every(x=>x==="a");
    const merleCount=M.filter(x=>x==="M").length; // 0,1,2
    const spCount=S.filter(x=>x==="sp").length;   // 0,1,2

    let base;
    if (ee) base="red/apricot";
    else if (KBpresent) base = bb?"brown/chocolate":"black";
    else if (kk){
      if (aa) base = bb?"recessive brown":"recessive black";
      else if (at) base = bb?"brown phantom (tan points)":"black phantom (tan points)";
      else if (ay) base = bb?"brown sable/fawn":"sable/fawn";
      else base = bb?"brown based":"black based";
    } else base = bb?"brown based":"black based";

    if (!ee && dd){
      if (base.includes("black")) base = base.replace("black","blue (dilute black)");
      if (base.includes("brown")) base = base.replace("brown","isabella/lilac (dilute brown)");
    }
    if (!ee && brindlePossible && base.includes("sable")) base += " with possible brindle";

    let white="minimal/solid"; if (spCount===1) white="white patches possible"; if (spCount===2) white="piebald/white patches likely";
    let pattern="non‑merle"; if (merleCount===1) pattern="merle"; if (merleCount===2) pattern="double‑merle (not recommended)";

    const curl = (Cu.every(x=>x==="c2")?"curly (Poodle‑like)":(Cu.includes("c2")?"wavy/curly":"straight/wavy"));
    return { base, white, pattern, curl };
  }

  combineOutcomes(perLocus){
    const keys=Object.keys(perLocus);
    let combos=[{sample:{}, p:1}];
    for(const k of keys){
      const next=[];
      for(const c of combos){
        for(const o of perLocus[k]) next.push({ sample:{...c.sample,[k]:o.genotype}, p:c.p*o.p });
      }
      combos=next;
    }
    return combos;
  }

  fmtPct(x){ return (x*100).toFixed(1)+"%"; }

  // ===== Rendering =====
  render(){
    const title = this.getAttribute("title") || "Dog Coat Colour Calculator";
    const brand = this.getAttribute("brand") || "";
    const style = /*css*/`
      :host{display:block}
      *{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,Ubuntu,Arial,sans-serif}
      .wrap{max-width:1100px;margin:0 auto;padding:16px}
      h1{font-size:1.6rem;margin:0 0 .5rem;font-weight:600}
      p.muted{color:#6b7280;font-size:.9rem;margin:.25rem 0 0}
      .grid{display:grid;gap:16px}
      @media(min-width:960px){.grid{grid-template-columns:1fr 1fr}}
      .card{border:1px solid #e5e7eb;border-radius:14px;padding:12px}
      .title{font-size:1.05rem;font-weight:600;margin-bottom:2px}
      .help{font-size:.8rem;color:#6b7280;margin-bottom:8px}
      .row{display:flex;align-items:center;gap:8px}
      .slash{color:#9ca3af}
      select{appearance:none;border:1px solid #e5e7eb;border-radius:12px;padding:8px 28px 8px 10px;background:#fff;position:relative}
      .selectWrap{position:relative}
      .selectWrap:after{content:"▾";position:absolute;right:8px;top:50%;transform:translateY(-50%);color:#9ca3af;pointer-events:none}
      table{width:100%;border-collapse:separate;border-spacing:0}
      thead th{background:#f9fafb;text-align:left;padding:10px;border-bottom:1px solid #e5e7eb;font-weight:600}
      tbody td{padding:10px;border-bottom:1px solid #f3f4f6}
      tr:nth-child(2n){background:#fafafa}
      .toolbar{display:flex;gap:8px;align-items:center}
      .toolbar .spacer{flex:1}
      button{border:1px solid #e5e7eb;background:#fff;border-radius:12px;padding:8px 12px;cursor:pointer}
      button:hover{box-shadow:0 1px 6px rgba(0,0,0,.06)}
      .warning{margin-top:12px;border:1px solid #fecaca;background:#fff1f2;color:#991b1b;padding:10px;border-radius:14px}
      .sectionTitle{font-size:1.15rem;font-weight:600;margin:10px 0}
      .footer{margin-top:16px;color:#6b7280;font-size:.8rem}
      .tile{width:64px;height:36px;border-radius:8px;overflow:hidden;border:1px solid #e5e7eb;flex:0 0 auto}
    `;

    this.shadowRoot.innerHTML = `
      <style>${style}</style>
      <div class="wrap">
        <header>
          <h1 id="heading">${title}</h1>
          <p class="muted">Cavoodle‑friendly genetics model for E, K, A, B, D, S, M & Cu. Educational, not veterinary advice.</p>
        </header>

        <div class="grid" id="parents"></div>
        <div id="merleWarn"></div>

        <section style="margin-top:14px">
          <div class="toolbar">
            <div class="sectionTitle">Offspring Phenotype Summary</div>
            <div class="spacer"></div>
            <button id="btnCsv">Export CSV</button>
            <button id="btnCopy">Copy Setup</button>
            <button id="btnLoad">Load Setup</button>
          </div>
          <div class="card" style="overflow:hidden">
            <table>
              <thead><tr><th>Phenotype</th><th style="text-align:right;width:140px">Probability</th></tr></thead>
              <tbody id="tbodyPh"></tbody>
            </table>
          </div>
        </section>

        <section style="margin-top:14px">
          <div class="sectionTitle">Per‑Locus Genotype Distribution</div>
          <div class="grid" id="locusGrid"></div>
        </section>

        <footer class="footer">
          <div id="brand"></div>
          This tool simplifies complex genetics. Always DNA test breeding dogs (e.g., CDDY/IVDD, DM, PRA/PRCD, confirm M locus) and consult current literature.
        </footer>
      </div>
    `;

    this.shadowRoot.innerHTML = `
      <style>${style}</style>
      <div class="wrap">
        <header>
          <h1 id="heading">${title}</h1>
          <p class="muted">Cavoodle‑friendly genetics model for E, K, A, B, D, S, M & Cu. Educational, not veterinary advice.</p>
        </header>

        <div class="grid" id="parents"></div>
        <div id="merleWarn"></div>

        <section style="margin-top:14px">
          <div class="toolbar">
            <div class="sectionTitle">Offspring Phenotype Summary</div>
            <div class="spacer"></div>
            <button id="btnCsv">Export CSV</button>
            <button id="btnCopy">Copy Setup</button>
            <button id="btnLoad">Load Setup</button>
          </div>
          <div class="card" style="overflow:hidden">
            <table>
              <thead><tr><th>Phenotype</th><th style="text-align:right;width:140px">Probability</th></tr></thead>
              <tbody id="tbodyPh"></tbody>
            </table>
          </div>
        </section>

        <section style="margin-top:14px">
          <div class="sectionTitle">Per‑Locus Genotype Distribution</div>
          <div class="grid" id="locusGrid"></div>
        </section>

        <footer class="footer">
          <div id="brand"></div>
          This tool simplifies complex genetics. Always DNA test breeding dogs (e.g., CDDY/IVDD, DM, PRA/PRCD, confirm M locus) and consult current literature.
        </footer>
      </div>
    `;

    this.$parents = this.shadowRoot.querySelector('#parents');
    this.$merleWarn = this.shadowRoot.querySelector('#merleWarn');
    this.$tbodyPh = this.shadowRoot.querySelector('#tbodyPh');
    this.$locusGrid = this.shadowRoot.querySelector('#locusGrid');
    this.shadowRoot.querySelector('#btnCsv').addEventListener('click', ()=>this.exportCSV());
    this.shadowRoot.querySelector('#btnCopy').addEventListener('click', ()=>this.copySetup());
    this.shadowRoot.querySelector('#btnLoad').addEventListener('click', ()=>this.loadSetup());

    this.updateHeadingAndBrand();
    this.renderParents();
  }

  updateHeadingAndBrand(){
    const h=this.shadowRoot.getElementById('heading');
    if (h) h.textContent = this.getAttribute('title') || 'Dog Coat Colour Calculator';
    const b=this.shadowRoot.getElementById('brand');
    const brand = this.getAttribute('brand');
    b.textContent = brand ? `Brand: ${brand}` : '';
  }

  renderParents(){
    const makeCard = (title, stateKey) => {
      const card = document.createElement('div');
      card.className='card';
      card.innerHTML = `<div class="title">${title}</div><div class="help">Select genotype for each locus (alleles are unordered; equal gamete contribution).</div>`;

      const grid = document.createElement('div');
      grid.style.display='grid'; grid.style.gap='10px'; grid.style.gridTemplateColumns='1fr';
      card.appendChild(grid);

      this.loci.forEach(L=>{
        const box=document.createElement('div'); box.className='card';
        box.style.padding='8px';
        const h=document.createElement('div'); h.style.fontWeight='600'; h.style.marginBottom='2px'; h.textContent=`${L.key} – ${L.name}`;
        const d=document.createElement('div'); d.className='help'; d.textContent=L.desc;
        const row=document.createElement('div'); row.className='row';
        const s1=document.createElement('select'); s1.className='selectWrap';
        L.alleles.forEach(a=>{ const o=document.createElement('option'); o.value=a; o.textContent=a; s1.appendChild(o); });
        const slash=document.createElement('span'); slash.className='slash'; slash.textContent='/';
        const s2=document.createElement('select'); s2.className='selectWrap';
        L.alleles.forEach(a=>{ const o=document.createElement('option'); o.value=a; o.textContent=a; s2.appendChild(o); });
        row.append(s1, slash, s2);
        box.append(h,d,row);
        grid.appendChild(box);

        // initialise
        const state = (stateKey==='A')?this.parentA:this.parentB;
        s1.value = state[L.key][0]; s2.value = state[L.key][1];
        const sync = ()=>{
          const pair=this.orderAlleles(s1.value, s2.value, L.dom);
          const st=(stateKey==='A')?this.parentA:this.parentB; st[L.key]=pair;
          this.update();
        };
        s1.addEventListener('change', sync); s2.addEventListener('change', sync);
      });

      return card;
    };

    this.$parents.innerHTML='';
    this.$parents.appendChild(makeCard('Parent A','A'));
    this.$parents.appendChild(makeCard('Parent B','B'));
  }

  update(){
    // Per-locus outcomes
    const perLocus={};
    for(const L of this.loci){ perLocus[L.key]=this.crossLocus(this.parentA[L.key], this.parentB[L.key], L.dom); }

    // Combined and phenotypes
    const combined=this.combineOutcomes(perLocus);
    const phenMap=new Map();
    const phObjs=[];
    for(const c of combined){
      const ph=this.inferPhenotype(c.sample);
      const key=`${ph.base} | ${ph.pattern} | ${ph.white} | ${ph.curl}`;
      phenMap.set(key,(phenMap.get(key)||0)+c.p);
    }
    const phenotypes=Array.from(phenMap.entries()).map(([summary,p])=>{
      const [base, pattern, white, curl] = summary.split(' | ');
      return ({summary,p, ph:{base,pattern,white,curl}});
    }).sort((a,b)=>b.p-a.p);

    // Render merle warning
    const aMerle=this.parentA.M.includes('M');
    const bMerle=this.parentB.M.includes('M');
    let warn='';
    if (aMerle && bMerle) warn = 'Warning: Merle × Merle can produce double‑merle (MM) offspring with serious health risks. Avoid this mating.';
    else if (aMerle || bMerle) warn = 'Note: Merle present. Test and pair responsibly. Do not mate two merles together.';
    this.$merleWarn.innerHTML = warn? `<div class="warning"><strong>Merle Ethics</strong><div>${warn}</div></div>` : '';

    // Render phenotype table with visuals
    this.$tbodyPh.innerHTML = phenotypes.map(p=>{
      const tile = this.svgForPhenotype(p.ph);
      return `<tr>
        <td>
          <div style="display:flex;align-items:center;gap:10px">
            ${tile}
            <div>${p.summary}</div>
          </div>
        </td>
        <td style="text-align:right;font-weight:600">${this.fmtPct(p.p)}</td>
      </tr>`;
    }).join('');

    // Render per-locus cards
    this.$locusGrid.innerHTML='';
    this.loci.forEach(L=>{
      const c=document.createElement('div'); c.className='card';
      c.innerHTML = `<div class="title">${L.key} – ${L.name}</div><div class="help">${L.desc}</div>`;
      const list=document.createElement('div'); list.style.fontSize='.92rem';
      perLocus[L.key].forEach(o=>{
        const row=document.createElement('div'); row.style.display='flex'; row.style.justifyContent='space-between'; row.style.margin='.15rem 0';
        row.innerHTML = `<span>${o.genotype}</span><span style="font-weight:600">${this.fmtPct(o.p)}</span>`;
        list.appendChild(row);
      });
      c.appendChild(list); this.$locusGrid.appendChild(c);
    });

    // Keep for exports
    this._phenotypes = phenotypes;
  }

  exportCSV(){
    const rows = [["Phenotype Summary","Probability"], ...this._phenotypes.map(p=>[p.summary,(p.p*100).toFixed(2)+"%"])]
      .map(r=>r.map(s=>'"'+String(s).replaceAll('"','""')+'"').join(',')).join('
');
    const blob = new Blob([rows], {type:'text/csv;charset=utf-8;'});
    const url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=this.csvFile; a.click(); URL.revokeObjectURL(url);
  }

  async copySetup(){
    const payload = { parentA:this.parentA, parentB:this.parentB };
    await navigator.clipboard.writeText(JSON.stringify(payload));
    alert('Setup copied to clipboard as JSON.');
  }

  loadSetup(){
    const json = prompt('Paste a previously copied setup JSON:'); if (!json) return;
    try{
      const obj = JSON.parse(json);
      if (obj.parentA && obj.parentB){ this.parentA=obj.parentA; this.parentB=obj.parentB; this.renderParents(); this.update(); }
      else alert('Invalid setup JSON.');
    }catch{ alert('Could not parse JSON.'); }
  }
}

customElements.define('coat-colour-calculator', CoatColourCalculatorElement);

// ===== Visual helper functions =====
CoatColourCalculatorElement.prototype.baseColor = function(base){
  base = base.toLowerCase();
  if (base.includes('red/apricot')) return '#E6A26E';
  if (base.includes('blue')) return '#71809a';
  if (base.includes('isabella')||base.includes('lilac')) return '#b59aa8';
  if (base.includes('brown')) return '#5a3b2e';
  if (base.includes('black')) return '#111111';
  if (base.includes('sable')||base.includes('fawn')) return '#c9a36a';
  return '#888888';
};

CoatColourCalculatorElement.prototype.svgForPhenotype = function(ph){
  const base = this.baseColor(ph.base);
  const w=64,h=36;
  let overlays='';

  // White spotting (simple corners/stripe)
  if (ph.white.includes('white patches possible')){
    overlays += `<rect x="0" y="0" width="14" height="14" fill="#ffffff" opacity="0.9"/>`;
  } else if (ph.white.includes('piebald')){
    overlays += `<rect x="0" y="0" width="22" height="36" fill="#ffffff" opacity="0.95"/>`+
                `<circle cx="52" cy="8" r="8" fill="#ffffff" opacity="0.95"/>`;
  }

  // Merle mottling (lighter irregular blobs)
  if (ph.pattern==='merle'){
    const light = '#d6dbe6';
    overlays += `<g opacity="0.55">`
      + `<ellipse cx="18" cy="10" rx="10" ry="6" fill="${light}"/>`
      + `<ellipse cx="40" cy="22" rx="12" ry="7" fill="${light}"/>`
      + `<ellipse cx="30" cy="8" rx="7" ry="4" fill="${light}"/>`
      + `</g>`;
  } else if (ph.pattern.includes('double‑merle')){
    const light = '#e4e7ef';
    overlays += `<g opacity="0.7">`
      + `<ellipse cx="16" cy="9" rx="10" ry="6" fill="${light}"/>`
      + `<ellipse cx="34" cy="18" rx="13" ry="8" fill="${light}"/>`
      + `<ellipse cx="50" cy="10" rx="9" ry="5" fill="${light}"/>`
      + `</g>`;
  }

  // Sable hint (darker top shading)
  if (ph.base.toLowerCase().includes('sable')){
    overlays += `<rect x="0" y="0" width="${w}" height="10" fill="rgba(0,0,0,0.25)"/>`;
  }

  // Phantom tan points cue (small tan patches)
  if (ph.base.toLowerCase().includes('phantom')){
    overlays += `<circle cx="10" cy="28" r="5" fill="#caa36a"/>`+
                `<circle cx="22" cy="28" r="5" fill="#caa36a"/>`;
  }

  // Curl cue (small wave glyph on right)
  let curlPath='';
  if (ph.curl.includes('curly')) curlPath = `<path d="M46,22 q4,-6 8,0 q-4,6 -8,0 z" fill="rgba(255,255,255,0.6)"/>`;
  else if (ph.curl.includes('wavy')) curlPath = `<path d="M44,24 q3,-4 6,0 q-3,4 -6,0 z" fill="rgba(255,255,255,0.45)"/>`;

  return `<svg class="tile" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" role="img">
    <rect x="0" y="0" width="${w}" height="${h}" rx="8" ry="8" fill="${base}"/>
    ${overlays}
    ${curlPath}
  </svg>`;
};

/*
  ---- Quick Embed Guide + Snippets ----

  A) Wix (no Velo/Dev Mode)
     1. Settings → Custom Code → Add Code → Place in HEAD:
        <script src="https://YOURDOMAIN.com/path/coat-colour-calculator-widget.js"></script>
     2. On the page: Add → Embed → Custom Embeds → Embed HTML → paste:
        <div id="coat-colour-widget"></div>
        <script>
          (function(){
            var el=document.createElement('coat-colour-calculator');
            el.setAttribute('title','Dog Coat Colour Calculator');
            el.setAttribute('brand','Harley & Co');
            document.getElementById('coat-colour-widget').appendChild(el);
          })();
        </script>

     If the HTML embed blocks inline <script>, use the iFrame method (B).

  B) Hosted iFrame (works everywhere)
     1. Create /tools/coat-calculator.html with the following contents:
        <!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
        <title>Dog Coat Colour Calculator</title>
        <script src="/path/coat-colour-calculator-widget.js"></script>
        <style>body{margin:0;padding:0}</style></head>
        <body>
          <coat-colour-calculator title="Dog Coat Colour Calculator" brand="Harley & Co" csv-file="offspring.csv"></coat-colour-calculator>
        </body></html>
     2. Embed it via your builder’s “Embed Site/iFrame/External URL” using:
        <iframe src="https://YOURDOMAIN.com/tools/coat-calculator.html" style="width:100%;height:1200px;border:0" loading="lazy"></iframe>

  C) Squarespace
     - Settings → Advanced → Code Injection → HEADER:
       <script src="https://YOURDOMAIN.com/path/coat-colour-calculator-widget.js"></script>
     - On the page: Add a “Code” block and insert:
       <coat-colour-calculator title="Dog Coat Colour Calculator" brand="Harley & Co"></coat-colour-calculator>

  D) WordPress
     - Appearance → Theme File Editor or a Header/Footer plugin → enqueue the script in HEAD.
     - In the post/page, switch to “Code” view and add the custom element tag.

  Troubleshooting
  • If nothing renders: confirm the JS file loads (open dev tools → Network → 200 OK), and no console errors.
  • Don’t use type="module"; this file is non‑module and self‑contained.
  • Make sure the script is loaded BEFORE the custom element tag appears, or use the "create element" snippet above.
  • If your builder sanitises scripts inside content blocks, use the hosted iFrame method.
*/
