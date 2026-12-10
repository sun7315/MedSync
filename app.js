

'use strict';
const meds = [
    { id: 'acet', name: 'Acetaminophen', spec: '500 mg · tablet', pack: 20, cost: .08, lead: 4, daily: 60, safetyDays: 2, review: 5, onOrder: 0, type: 'standard' },
    { id: 'ond', name: 'Ondansetron', spec: '4 mg · tablet', pack: 10, cost: .55, lead: 3, daily: 18, safetyDays: 2, review: 5, onOrder: 10, type: 'standard' },
    { id: 'cef', name: 'Cefazolin', spec: '1 g · vial', pack: 10, cost: 5.5, lead: 5, daily: 14, safetyDays: 3, review: 7, onOrder: 0, type: 'standard' },
    { id: 'morph', name: 'Morphine sulfate', spec: '10 mg/mL · injection', pack: 5, cost: 2.3, lead: 7, daily: 4, safetyDays: 4, review: 7, onOrder: 0, type: 'restricted' },
    { id: 'ins', name: 'Insulin glargine', spec: '100 units/mL · pen', pack: 5, cost: 32, lead: 5, daily: 3, safetyDays: 3, review: 7, onOrder: 0, type: 'cold' },
    { id: 'met', name: 'Metoprolol tartrate', spec: '25 mg · tablet', pack: 50, cost: .12, lead: 3, daily: 18, safetyDays: 2, review: 6, onOrder: 50, type: 'standard' },
];
const locations = [{ id: 'pharm', name: 'Central Pharmacy', type: 'pharmacy' }, { id: 'icu', name: 'Intensive Care Unit', type: 'unit' }, { id: 'ed', name: 'Emergency Department', type: 'unit' }, { id: 'ms', name: 'Medical-Surgical Unit', type: 'unit' }, { id: 'onc', name: 'Oncology Unit', type: 'unit' }, { id: 'or', name: 'Operating Room', type: 'unit' }];
const initial = {
    pharm: { acet: [0, 0, 0], ond: [12, 0, 0], cef: [0, 0, 0], morph: [0, 0, 0], ins: [0, 0, 0], met: [160, 0, 0] },
    icu: { acet: [0, 20, 0], ond: [3, 8, 1], cef: [4, 8, 0], morph: [0, 2, 0], ins: [0, 3, 0], met: [7, 12, 0] },
    ed: { acet: [30, 25, 0], ond: [40, 12, 3], cef: [12, 10, 1], morph: [15, 10, 0], ins: [8, 5, 0], met: [12, 12, 0] },
    ms: { acet: [130, 45, 10], ond: [35, 15, 5], cef: [12, 8, 1], morph: [4, 5, 0], ins: [6, 4, 0], met: [52, 22, 3] },
    onc: { acet: [25, 25, 0], ond: [10, 12, 0], cef: [7, 7, 0], morph: [7, 6, 0], ins: [4, 4, 0], met: [20, 12, 2] },
    or: { acet: [60, 40, 0], ond: [28, 10, 2], cef: [3, 5, 0], morph: [2, 3, 0], ins: [5, 3, 1], met: [6, 8, 0] }
};
let stock = {}, orders = {}, audit = [];
let lastAnalysis = null;
let lastScreen = 'overview';
const el = id => document.getElementById(id), getMed = id => meds.find(m => m.id === id), getLoc = id => locations.find(l => l.id === id);
const money = n => '$' + n.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cell = (loc, med) => stock[loc][med];
function initialize() { stock = JSON.parse(JSON.stringify(initial)); orders = Object.fromEntries(meds.map(m => [m.id, m.onOrder])); audit = [{ title: 'Simulation initialized', detail: 'Loaded six medications across six locations; all figures are fictional.' }]; lastAnalysis = null; el('qty').value = 30; el('unit').value = 'icu'; el('med').value = 'acet'; el('transferResult').innerHTML = '<div class="resulthead"><b>Ready to analyze</b></div><div class="resultbody"><p class="smallmuted">Try ICU, Acetaminophen 500 mg tablet, quantity 30. Central Pharmacy is out of stock, but another unit has transferable surplus.</p></div>'; refresh(); }
function log(title, detail) { audit.unshift({ title, detail }); renderAudit(); }
function toast(message) { el('toast').textContent = message; el('toast').classList.remove('hidden'); setTimeout(() => el('toast').classList.add('hidden'), 3500); }
function navigate(tab) { lastScreen = tab; document.querySelectorAll('main section[id]').forEach(x => x.classList.toggle('hidden', x.id !== tab)); document.querySelectorAll('.navbtn').forEach(x => x.classList.toggle('active', x.dataset.tab === tab)); el('crumb').textContent = { overview: 'Overview', transfers: 'Transfer Engine', purchasing: 'Purchase Planner', model: 'Method & Safety' }[tab]; window.scrollTo({ top: 0, behavior: 'smooth' }); }
function isRestricted(m) { return m.type !== 'standard'; }
function donorOptions(mid, target, requested) { const x = []; for (const l of locations) {
    if (l.id === target || l.type === 'pharmacy')
        continue;
    const [on, min, res] = cell(l.id, mid);
    const available = Math.max(0, on - min - res);
    if (available > 0)
        x.push({ id: l.id, name: l.name, on, min, res, available, qty: Math.min(requested, available) });
} return x.sort((a, b) => b.available - a.available || a.name.localeCompare(b.name)); }
function replenishment(m) { const current = cell('pharm', m.id)[0], incoming = orders[m.id], reserved = 0; const position = current + incoming - reserved; const safety = Math.ceil(m.daily * m.safetyDays), rop = Math.ceil(m.daily * m.lead + safety), target = Math.ceil(m.daily * (m.lead + m.review) + safety); const raw = position <= rop ? Math.max(0, target - position) : 0; return { current, incoming, position, safety, rop, target, qty: Math.ceil(raw / m.pack) * m.pack }; }
function refresh() {
    let shortage = 0, transfer = 0;
    const watches = [];
    for (const l of locations.filter(l => l.type === 'unit'))
        for (const m of meds) {
            const [on, min] = cell(l.id, m.id);
            if (on === 0) {
                shortage++;
                const options = donorOptions(m.id, l.id, 20);
                if (!isRestricted(m) && options.length)
                    transfer++;
                watches.push({ m, l, on, min, status: isRestricted(m) ? 'Review required' : options.length ? 'Transfer possible' : 'No surplus' });
            }
        }
    const proposals = meds.map(m => ({ m, p: replenishment(m) }));
    el('k1').textContent = shortage;
    el('k2').textContent = transfer;
    el('k3').textContent = proposals.filter(x => x.p.qty > 0).length;
    el('k4').textContent = meds.filter(isRestricted).length;
    el('p1').textContent = proposals.filter(x => x.p.qty > 0).length;
    el('p2').textContent = proposals.reduce((s, x) => s + x.p.qty, 0).toLocaleString();
    el('p3').textContent = money(proposals.reduce((s, x) => s + x.p.qty * x.m.cost, 0));
    watches.sort((a, b) => (a.status === 'Transfer possible' ? -1 : 1) - (b.status === 'Transfer possible' ? -1 : 1));
    el('watchrows').innerHTML = watches.slice(0, 7).map(x => `<tr><td><b>${x.m.name}</b><small>${x.m.spec}</small></td><td>${x.l.name}</td><td><b>${x.on}</b><small>min ${x.min}</small></td><td><span class="chip ${x.status === 'Transfer possible' ? 'green' : x.status === 'Review required' ? 'amber' : 'red'}">${x.status}</span></td></tr>`).join('');
    renderOrders(proposals);
    renderAudit();
}
function renderOrders(proposals) { el('orderrows').innerHTML = proposals.map(({ m, p }) => `<tr><td><b>${m.name}</b><small>${m.spec}${isRestricted(m) ? ' · Manual review' : ''}</small></td><td>${p.current}</td><td>${p.incoming}</td><td>${p.rop}</td><td>${p.target}</td><td><b>${p.qty}</b><small>${money(p.qty * m.cost)} estimated</small></td><td><button class="btn outline" style="padding:8px 10px;font-size:11px" ${p.qty === 0 ? 'disabled' : ''} onclick="propose('${m.id}')">${p.qty > 0 ? 'Add proposal' : 'Covered'}</button></td></tr>`).join(''); }
function propose(mid) { const m = getMed(mid), p = replenishment(m); if (p.qty < 1)
    return; orders[mid] += p.qty; log('Purchase proposal saved', `${p.qty} units of ${m.name} (${m.spec}) added to simulated pending orders; staff approval and supplier checks still required.`); refresh(); toast('Simulated order proposal added. No purchase order was sent.'); }
function renderAudit() { el('audit').innerHTML = audit.slice(0, 8).map(x => `<div class="auditrow"><b>${x.title}</b><p>${x.detail}</p></div>`).join(''); }
function analyze() { const target = el('unit').value, mid = el('med').value, requested = Math.max(1, Math.min(10000, Number(el('qty').value) || 1)); el('qty').value = requested; const m = getMed(mid), l = getLoc(target), central = cell('pharm', mid)[0]; let html = ''; if (isRestricted(m)) {
    const why = m.type === 'restricted' ? 'controlled or restricted handling' : 'temperature-controlled storage and transport';
    html = `<div class="resulthead"><span class="chip amber">MANUAL REVIEW</span> <b>${m.name} · ${m.spec}</b></div><div class="resultbody"><h3>Automated transfer recommendations are disabled</h3><p class="smallmuted">This item requires special handling (${why}). A qualified pharmacy professional must review facility-specific policies, available stock, chain of custody, storage conditions, and clinical urgency.</p><div class="note danger">The prototype does not recommend sourcing or transferring this medication automatically.</div></div>`;
    lastAnalysis = null;
    log('Restricted scenario checked', `${m.name} at ${l.name}: manual review required.`);
}
else {
    const currentTarget = cell(target, mid)[0];
    let options = [], source = null, taken = 0, sourceType = '';
    if (central > 0) {
        source = { id: 'pharm', name: 'Central Pharmacy', available: central, on: central, min: 0, res: 0 };
        taken = Math.min(central, requested);
        sourceType = 'Central pharmacy supply';
    }
    else {
        options = donorOptions(mid, target, requested);
        source = options[0];
        taken = source ? Math.min(requested, source.available) : 0;
        sourceType = 'Inter-unit transfer recommendation';
    }
    const short = requested - taken;
    lastAnalysis = source ? { source: source.id, target, mid, qty: taken } : null;
    const other = options.slice(1, 4);
    html = `<div class="resulthead"><span class="chip ${source ? 'green' : 'red'}">${source ? 'CANDIDATE IDENTIFIED' : 'NO AVAILABLE SOURCE'}</span> <b>${m.name} · ${m.spec}</b></div><div class="resultbody"><p class="smallmuted">${l.name} has ${currentTarget} on hand; Central Pharmacy has ${central}. Requested quantity: ${requested}. This analysis uses fictional, assumed-fresh quantities.</p><div class="metrics"><div class="metric"><small>Recommended source</small><b style="font-size:14px">${source ? source.name : 'None'}</b></div><div class="metric"><small>Suggested quantity</small><b>${taken}</b></div><div class="metric"><small>Unmet quantity</small><b>${short}</b></div></div>${source ? `<div class="note good"><b>${sourceType}.</b> ${source.id === 'pharm' ? 'Central supply is currently available.' : `This unit holds ${source.on} units. The model protects a minimum of ${source.min} and ${source.res} reserved units, leaving ${source.available} as a theoretical transferable surplus.`} Verify the true balance, demand, product identity, lot, expiry, and packaging before transfer.</div>` : ''}${short > 0 ? `<div class="note danger"><b>Partial or unresolved shortage:</b> ${short} units remain unfilled. Escalation and pharmacy-led review are required; do not assume another unit can safely donate additional stock.</div>` : ''}${other.length ? `<p class="smallmuted"><b>Other potential sources:</b> ${other.map(o => `${o.name} (${o.available} units surplus)`).join('; ')}.</p>` : ''}<div class="actions">${source ? `<button class="btn" onclick="approveTransfer()">Simulate staff-approved transfer of ${taken} units</button>` : ''}<button class="btn outline" onclick="navigate('purchasing')">View replenishment plan →</button></div></div>`;
    log('Shortage scenario analyzed', `${m.name} at ${l.name}: ${source ? source.name + ' suggested (' + taken + ' units)' : 'no surplus available'}; ${short} units unmet.`);
} el('transferResult').innerHTML = html; }
function approveTransfer() { const a = lastAnalysis; if (!a)
    return; const m = getMed(a.mid), donor = cell(a.source, a.mid), to = cell(a.target, a.mid); const safe = a.source === 'pharm' ? donor[0] : Math.max(0, donor[0] - donor[1] - donor[2]); if (safe < a.qty) {
    toast('Inventory changed: rerun analysis.');
    lastAnalysis = null;
    return;
} donor[0] -= a.qty; to[0] += a.qty; log('Simulated transfer approved', `${a.qty} units of ${m.name} from ${getLoc(a.source).name} to ${getLoc(a.target).name}. No physical stock moved.`); lastAnalysis = null; el('transferResult').innerHTML = '<div class="resulthead"><span class="chip green">SIMULATION COMPLETE</span> <b>Inventory balances updated locally</b></div><div class="resultbody"><p class="smallmuted">The example transfer was applied to this browser session. Staff, barcode, lot, expiry, clinical appropriateness, and transport checks are not simulated. No real pharmacy system was changed.</p><button class="btn outline" onclick="analyze()">Analyze another scenario</button></div>'; refresh(); toast('Simulation updated. No real medication was moved.'); }
function chart() { const weeks = [124, 132, 118, 146, 138, 160, 143], max = Math.max(...weeks); el('demandchart').innerHTML = weeks.map((d, i) => `<div class="baritem"><div title="${d} fictional units" class="bar" style="height:${(d / max) * 125}px"></div><span class="barlabel">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}</span></div>`).join(''); }
function startup() { el('unit').innerHTML = locations.filter(l => l.type === 'unit').map(l => `<option value="${l.id}">${l.name}</option>`).join(''); el('med').innerHTML = meds.map(m => `<option value="${m.id}">${m.name} · ${m.spec}</option>`).join(''); document.querySelectorAll('.navbtn').forEach(b => b.addEventListener('click', () => navigate(b.dataset.tab))); el('analyze').addEventListener('click', analyze); el('reset').addEventListener('click', () => { initialize(); toast('Synthetic data reset to its starting state.'); }); chart(); initialize(); }
startup();



