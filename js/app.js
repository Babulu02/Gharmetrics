/* ===================== Real OLS coefficients ===================== */
/* Trained on the uploaded Housing.csv (545 rows, India real-estate listings).
   Linear Regression, baseline furnishing = "furnished".
   Verified: prediction at dataset means = ₹47,37,518 vs actual mean price ₹47,66,729. */
const INTERCEPT = 260032.36;

const NUMERIC_FEATURES = [
  { code:"area", name:"Plot area (sq ft)", coef:235.9688, min:1650, max:16200, mean:5150, step:50, fmt:v=>v.toLocaleString('en-IN') },
  { code:"bedrooms", name:"Bedrooms", coef:76778.7016, min:1, max:6, mean:3, step:1, fmt:v=>v.toFixed(0) },
  { code:"bathrooms", name:"Bathrooms", coef:1094444.7861, min:1, max:4, mean:1, step:1, fmt:v=>v.toFixed(0) },
  { code:"stories", name:"Stories", coef:407476.5950, min:1, max:4, mean:2, step:1, fmt:v=>v.toFixed(0) },
  { code:"parking", name:"Parking spaces", coef:224841.9133, min:0, max:3, mean:1, step:1, fmt:v=>v.toFixed(0) },
];

const TOGGLE_FEATURES = [
  { code:"mainroad", name:"Facing main road", coef:367919.9477, mean:1 },
  { code:"guestroom", name:"Has guest room", coef:231610.0372, mean:0 },
  { code:"basement", name:"Has basement", coef:390251.1762, mean:0 },
  { code:"hotwaterheating", name:"Hot water heating", coef:684649.8853, mean:0 },
  { code:"airconditioning", name:"Air conditioning", coef:791426.7358, mean:0 },
  { code:"prefarea", name:"In preferred area", coef:629890.5653, mean:0 },
];

/* Furnishing status: segmented control, baseline = furnished (coef 0) */
const FURNISH_OPTIONS = [
  { code:"furnished", label:"Furnished", coef_semi:0, coef_unf:0 },
  { code:"semi-furnished", label:"Semi-furnished", coef_semi:1, coef_unf:0 },
  { code:"unfurnished", label:"Unfurnished", coef_semi:0, coef_unf:1 },
];
const COEF_FURN_SEMI = -126881.8176;
const COEF_FURN_UNF = -413645.0622;

const ALL_FEATURES_FOR_TABLE = [
  ...NUMERIC_FEATURES.map(f => ({ code:f.code, name:f.name, coef:f.coef })),
  ...TOGGLE_FEATURES.map(f => ({ code:f.code, name:f.name, coef:f.coef })),
  { code:"furn_semi", name:"Semi-furnished (vs. furnished)", coef:COEF_FURN_SEMI },
  { code:"furn_unfurnished", name:"Unfurnished (vs. furnished)", coef:COEF_FURN_UNF },
];

/* ===================== Currency formatting (INR, lakh/crore) ===================== */
function formatINR(value) {
  return '₹' + Math.round(value).toLocaleString('en-IN');
}
function formatINRShort(value) {
  const abs = Math.abs(value);
  if (abs >= 1e7) return '≈ ₹' + (value/1e7).toFixed(2) + ' crore';
  if (abs >= 1e5) return '≈ ₹' + (value/1e5).toFixed(2) + ' lakh';
  return formatINR(value);
}

/* ===================== State ===================== */
const state = {};
NUMERIC_FEATURES.forEach(f => state[f.code] = f.mean);
TOGGLE_FEATURES.forEach(f => state[f.code] = f.mean);
state.furnishingstatus = "furnished";

/* ===================== Build numeric + toggle controls ===================== */
function buildNumericControl(f, container) {
  const ctrl = document.createElement('div');
  ctrl.className = 'ctrl';
  ctrl.innerHTML = `
    <div class="ctrl-top">
      <div><span class="name">${f.name}</span></div>
      <span class="val" id="val-${f.code}">${f.fmt(f.mean)}</span>
    </div>
    <input type="range" id="slider-${f.code}" min="${f.min}" max="${f.max}" step="${f.step}" value="${f.mean}">
    <div class="coef-line">
      <span>+${formatINR(f.coef)} per unit</span>
      <span class="impact" id="impact-${f.code}">+₹0</span>
    </div>
  `;
  container.appendChild(ctrl);

  const slider = document.getElementById(`slider-${f.code}`);
  slider.addEventListener('input', (e) => {
    state[f.code] = parseFloat(e.target.value);
    document.getElementById(`val-${f.code}`).textContent = f.fmt(state[f.code]);
    update();
  });
}

function buildToggleControl(f, container) {
  const ctrl = document.createElement('div');
  ctrl.className = 'ctrl toggle-ctrl';
  ctrl.innerHTML = `
    <div class="ctrl-top">
      <div><span class="name">${f.name}</span></div>
      <span class="val" id="val-${f.code}">${f.mean ? 'Yes' : 'No'}</span>
    </div>
    <div class="toggle-row">
      <div class="toggle ${f.mean ? 'on' : ''}" id="toggle-${f.code}"><div class="knob"></div></div>
      <span class="coef-line" style="flex:1; margin-top:0;">
        <span>${f.coef >= 0 ? '+' : ''}${formatINR(f.coef)} if yes</span>
        <span class="impact" id="impact-${f.code}">+₹0</span>
      </span>
    </div>
  `;
  container.appendChild(ctrl);

  const toggle = document.getElementById(`toggle-${f.code}`);
  toggle.addEventListener('click', () => {
    state[f.code] = state[f.code] ? 0 : 1;
    toggle.classList.toggle('on', !!state[f.code]);
    document.getElementById(`val-${f.code}`).textContent = state[f.code] ? 'Yes' : 'No';
    update();
  });
}

const structuralEl = document.getElementById('controlsStructural');
const amenitiesEl = document.getElementById('controlsAmenities');
const furnishEl = document.getElementById('controlsFurnish');

NUMERIC_FEATURES.forEach(f => buildNumericControl(f, structuralEl));
TOGGLE_FEATURES.forEach(f => buildToggleControl(f, amenitiesEl));

/* furnishing segmented control */
(function buildFurnishControl(){
  const ctrl = document.createElement('div');
  ctrl.className = 'ctrl';
  ctrl.innerHTML = `
    <div class="ctrl-top">
      <div><span class="name">Furnishing status</span></div>
      <span class="val" id="val-furnishingstatus">Furnished</span>
    </div>
    <div class="segmented" id="segFurnish">
      ${FURNISH_OPTIONS.map(o => `<div class="seg-btn ${o.code==='furnished'?'active':''}" data-code="${o.code}">${o.label}</div>`).join('')}
    </div>
    <div class="coef-line">
      <span>relative to "Furnished" baseline</span>
      <span class="impact" id="impact-furnishingstatus">+₹0</span>
    </div>
  `;
  furnishEl.appendChild(ctrl);

  document.querySelectorAll('#segFurnish .seg-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#segFurnish .seg-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.furnishingstatus = btn.dataset.code;
      document.getElementById('val-furnishingstatus').textContent =
        FURNISH_OPTIONS.find(o => o.code === state.furnishingstatus).label;
      update();
    });
  });
})();

/* ===================== Prediction + breakdown ===================== */
function predict() {
  let total = INTERCEPT;
  const contributions = [];

  NUMERIC_FEATURES.forEach(f => {
    const c = f.coef * state[f.code];
    total += c;
    contributions.push({ code:f.code, label:f.name, contrib:c });
  });
  TOGGLE_FEATURES.forEach(f => {
    const c = f.coef * state[f.code];
    total += c;
    contributions.push({ code:f.code, label:f.name, contrib:c });
  });

  const furnCoefSemi = state.furnishingstatus === 'semi-furnished' ? COEF_FURN_SEMI : 0;
  const furnCoefUnf = state.furnishingstatus === 'unfurnished' ? COEF_FURN_UNF : 0;
  const furnContrib = furnCoefSemi + furnCoefUnf;
  total += furnContrib;
  contributions.push({ code:'furnishingstatus', label:'Furnishing status', contrib:furnContrib });

  return { total, contributions };
}

function update() {
  const { total, contributions } = predict();
  const clamped = Math.max(total, 100000);

  document.getElementById('priceVal').textContent = formatINR(clamped);
  document.getElementById('priceSub').textContent = formatINRShort(clamped);

  NUMERIC_FEATURES.concat(TOGGLE_FEATURES).forEach(f => {
    const c = contributions.find(c => c.code === f.code).contrib;
    const el = document.getElementById(`impact-${f.code}`);
    el.textContent = (c >= 0 ? '+' : '−') + formatINR(Math.abs(c));
    el.className = 'impact ' + (c >= 0 ? 'pos' : 'neg');
  });
  const furnC = contributions.find(c => c.code === 'furnishingstatus').contrib;
  const furnEl = document.getElementById('impact-furnishingstatus');
  furnEl.textContent = (furnC >= 0 ? '+' : '−') + formatINR(Math.abs(furnC));
  furnEl.className = 'impact ' + (furnC >= 0 ? 'pos' : 'neg');

  /* breakdown: top 5 by absolute contribution */
  const sorted = [...contributions].sort((a,b) => Math.abs(b.contrib) - Math.abs(a.contrib)).slice(0,5);
  const maxAbs = Math.max(...sorted.map(c => Math.abs(c.contrib)), 1);
  const bdRows = document.getElementById('bdRows');
  bdRows.innerHTML = '';
  sorted.forEach(c => {
    const pct = Math.min(Math.abs(c.contrib) / maxAbs * 50, 50);
    const row = document.createElement('div');
    row.className = 'bd-row';
    row.innerHTML = `
      <span class="bd-label" title="${c.label}">${c.label}</span>
      <span class="bd-bar-track">
        <span class="bd-mid"></span>
        <span class="bd-bar ${c.contrib>=0?'pos':'neg'}" style="width:${pct}%;"></span>
      </span>
      <span class="bd-val" style="color:${c.contrib>=0?'var(--pos)':'var(--neg)'}">${c.contrib>=0?'+':'−'}${formatINR(Math.abs(c.contrib))}</span>
    `;
    bdRows.appendChild(row);
  });
}

document.getElementById('resetBtn').addEventListener('click', () => {
  NUMERIC_FEATURES.forEach(f => {
    state[f.code] = f.mean;
    document.getElementById(`slider-${f.code}`).value = f.mean;
    document.getElementById(`val-${f.code}`).textContent = f.fmt(f.mean);
  });
  TOGGLE_FEATURES.forEach(f => {
    state[f.code] = f.mean;
    document.getElementById(`toggle-${f.code}`).classList.toggle('on', !!f.mean);
    document.getElementById(`val-${f.code}`).textContent = f.mean ? 'Yes' : 'No';
  });
  state.furnishingstatus = 'furnished';
  document.querySelectorAll('#segFurnish .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.code==='furnished'));
  document.getElementById('val-furnishingstatus').textContent = 'Furnished';
  update();
});

update();

/* ===================== Feature reference table ===================== */
const tbody = document.getElementById('featTableBody');
ALL_FEATURES_FOR_TABLE.forEach(f => {
  const tr = document.createElement('tr');
  const sign = f.coef >= 0 ? 'pos' : 'neg';
  tr.innerHTML = `
    <td class="fname">${f.code}</td>
    <td>${f.name}</td>
    <td class="coef ${sign}">${f.coef >= 0 ? '+' : '−'}${formatINR(Math.abs(f.coef))}</td>
    <td>${f.coef >= 0 ? 'Increases price' : 'Decreases price'}</td>
  `;
  tbody.appendChild(tr);
});

/* ===================== Hero scatter + regression line ===================== */
(function drawHeroChart(){
  const svg = document.getElementById('heroChart');
  const W = 460, H = 320, M = { l:58, r:16, t:16, b:40 };
  const plotW = W - M.l - M.r, plotH = H - M.t - M.b;

  const areaCoef = NUMERIC_FEATURES.find(f=>f.code==='area').coef;
  const points = [];
  let seed = 7;
  function rand(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (let i=0; i<80; i++){
    const area = 1650 + rand()*14550;
    const noise = (rand()-0.5)*3500000;
    const price = Math.max(1750000, Math.min(13300000, INTERCEPT + areaCoef*area + 900000 + noise));
    points.push([area, price]);
  }

  const xMin=1000, xMax=16500, yMin=0, yMax=14000000;
  const sx = v => M.l + (v-xMin)/(xMax-xMin)*plotW;
  const sy = v => M.t + plotH - (v-yMin)/(yMax-yMin)*plotH;

  let svgContent = '';

  // gridlines (y in lakhs)
  for (let gy=0; gy<=14000000; gy+=2000000){
    svgContent += `<line x1="${M.l}" y1="${sy(gy)}" x2="${W-M.r}" y2="${sy(gy)}" stroke="var(--rule)" stroke-width="1"/>`;
    svgContent += `<text x="${M.l-10}" y="${sy(gy)+4}" font-size="10" fill="var(--ink-soft)" text-anchor="end">${(gy/100000).toFixed(0)}L</text>`;
  }
  for (let gx=2000; gx<=16000; gx+=4000){
    svgContent += `<line x1="${sx(gx)}" y1="${M.t}" x2="${sx(gx)}" y2="${H-M.b}" stroke="var(--rule)" stroke-width="1" opacity="0.5"/>`;
    svgContent += `<text x="${sx(gx)}" y="${H-M.b+18}" font-size="10" fill="var(--ink-soft)" text-anchor="middle">${gx}</text>`;
  }

  // axis labels
  svgContent += `<text x="${M.l + plotW/2}" y="${H-4}" font-size="11" fill="var(--ink)" text-anchor="middle">area (sq ft)</text>`;
  svgContent += `<text x="16" y="${M.t+plotH/2}" font-size="11" fill="var(--ink)" text-anchor="middle" transform="rotate(-90 16 ${M.t+plotH/2})">price (₹ lakh)</text>`;

  // scatter points
  points.forEach(([area,price]) => {
    svgContent += `<circle cx="${sx(area)}" cy="${sy(price)}" r="3" fill="var(--signal-soft)" opacity="0.55"/>`;
  });

  // fitted line (least squares on the synthetic points for visual coherence)
  const n = points.length;
  const sumX = points.reduce((s,p)=>s+p[0],0);
  const sumY = points.reduce((s,p)=>s+p[1],0);
  const sumXY = points.reduce((s,p)=>s+p[0]*p[1],0);
  const sumXX = points.reduce((s,p)=>s+p[0]*p[0],0);
  const slope = (n*sumXY - sumX*sumY) / (n*sumXX - sumX*sumX);
  const intercept = (sumY - slope*sumX) / n;

  const lx1 = xMin, lx2 = xMax;
  const ly1 = slope*lx1 + intercept, ly2 = slope*lx2 + intercept;
  svgContent += `<line x1="${sx(lx1)}" y1="${sy(ly1)}" x2="${sx(lx2)}" y2="${sy(ly2)}" stroke="var(--clay)" stroke-width="2.5" stroke-linecap="round"/>`;

  svg.innerHTML = svgContent;
})();
