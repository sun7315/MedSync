
'use strict';
(() => {
    const newLoads = [
        { name: 'Empagliflozin 10 mg tablet', max: 20 },
        { name: 'Apixaban 2.5 mg tablet', max: 30 },
        { name: 'Linezolid 600 mg tablet', max: 10 }
    ];
    // type: standard | secure | fridge. cap: units the pocket can hold.
    const p = (id, drug, days, qty, cap, extra = {}) =>
        ({ id, drug, days, qty, cap, type: 'standard', protected: false, activeOrder: false, ...extra });
    const start = {
        icu: [
            p('A1', 'Cetirizine 10 mg tablet', 153, 8, 30),
            p('A2', 'Naloxone 0.4 mg/mL vial', 210, 4, 25, { protected: true }),
            p('A3', 'Docusate 100 mg capsule', 121, 15, 40),
            p('B1', 'Loratadine 10 mg tablet', 188, 6, 12),
            p('B2', 'Famotidine 20 mg tablet', 97, 10, 30, { activeOrder: true }),
            p('B3', 'Senna 8.6 mg tablet', 94, 12, 30),
            p('C1', 'Metoprolol 25 mg tablet', 1, 7, 30),
            p('C2', 'Empty', null, 0, 30)
        ],
        ed: [
            p('A1', 'Meclizine 25 mg tablet', 134, 5, 20),
            p('A2', 'Ibuprofen 400 mg tablet', 2, 22, 40),
            p('A3', 'Empty', null, 0, 40)
        ]
    };
    let cabinets;

    const nav = document.createElement('button');
    nav.className = 'navbtn';
    nav.dataset.tab = 'pockets';
    nav.innerHTML = '<span class="navico">▤</span>Pocket Planner';
    document.querySelector('.menu').insertBefore(nav, document.querySelector('[data-tab="model"]'));

    const section = document.createElement('section');
    section.id = 'pockets';
    section.className = 'hidden';
    section.innerHTML = `
      <div class="headingline"><div><h1>Pocket planner</h1>
        <p class="subtext">Find an unused cabinet pocket to pend a new medication over.</p></div></div>
      <div class="card">
        <div class="formgrid">
          <div class="field"><label for="pUnit">Unit cabinet</label>
            <select id="pUnit"><option value="icu">Intensive Care Unit</option><option value="ed">Emergency Department</option></select></div>
          <div class="field"><label for="pMed">New medication</label>
            <select id="pMed">${newLoads.map((m, i) => `<option value="${i}">${m.name} (max ${m.max})</option>`).join('')}</select></div>
          <div class="field"><label for="pDays">Unused for (days)</label><input id="pDays" type="number" min="1" value="90"></div>
          <button class="btn" id="pFind">Find pockets</button>
        </div>
        <div id="pResult" aria-live="polite" style="margin-top:20px"></div>
      </div>`;
    document.querySelector('main').appendChild(section);

    // Returns why a pocket cannot be used, or '' if it can.
    function blocker(pocket, med, minDays) {
        if (pocket.type !== 'standard') return 'Wrong pocket type';
        if (pocket.cap < med.max) return 'Pocket too small';
        if (pocket.drug === 'Empty') return '';
        if (pocket.protected) return 'Protected emergency stock';
        if (pocket.activeOrder) return 'Active order on unit';
        if (pocket.days < minDays) return 'Used too recently';
        return '';
    }

    function find() {
        const unit = el('pUnit').value;
        const med = newLoads[el('pMed').value];
        const minDays = Math.max(1, Number(el('pDays').value) || 90);
        el('pDays').value = minDays;
        const pockets = cabinets[unit];
        const out = el('pResult');

        const existing = pockets.find(x => x.drug === med.name);
        if (existing) {
            out.innerHTML = `<div class="note">${med.name} is already assigned to pocket ${existing.id}.</div>`;
            return;
        }

        const ok = pockets.filter(x => !blocker(x, med, minDays));
        const unused = ok.filter(x => x.drug !== 'Empty').sort((a, b) => b.days - a.days).slice(0, 3);
        // Only fall back to an empty pocket when no unused drug qualifies.
        const picks = unused.length ? unused : ok.filter(x => x.drug === 'Empty').slice(0, 1);
        const skipped = pockets.filter(x => x.drug !== 'Empty' && blocker(x, med, minDays));

        const rows = picks.map(x => `<tr>
            <td><b>${x.id}</b></td>
            <td><b>${x.drug}</b><small>${x.days === null ? 'No drug to remove' : `Unused ${x.days} days`}</small></td>
            <td>${x.qty ? `Return ${x.qty}` : 'Nothing'}</td>
            <td><button class="btn outline" data-pocket="${x.id}">Pend here</button></td></tr>`).join('');

        out.innerHTML = (picks.length
            ? `<div class="tablewrap"><table><thead><tr><th>Pocket</th><th>Current drug</th><th>Stock to remove</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
            : '<div class="note danger">No suitable pocket. Ask pharmacy to review the cabinet.</div>')
            + (skipped.length ? `<p class="smallmuted"><b>Skipped:</b> ${skipped.map(x => `${x.drug} (${blocker(x, med, minDays).toLowerCase()})`).join('; ')}.</p>` : '');

        out.querySelectorAll('[data-pocket]').forEach(b => b.addEventListener('click', () => {
            const x = pockets.find(q => q.id === b.dataset.pocket);
            const note = x.qty ? `Remove and return ${x.qty} of ${x.drug} during the fill.` : 'The pocket was empty.';
            Object.assign(x, { drug: med.name, days: 0, qty: 0 });
            log('Simulated pend', `${med.name} pended to ${unit.toUpperCase()} pocket ${x.id}. ${note}`);
            out.innerHTML = `<div class="note good"><b>Pended to pocket ${x.id} (simulation).</b> ${note}</div>`;
        }));
    }

    function resetPockets() {
        cabinets = JSON.parse(JSON.stringify(start));
        el('pResult').innerHTML = '';
    }

    nav.addEventListener('click', () => { navigate('pockets'); el('crumb').textContent = 'Pocket Planner'; });
    el('pFind').addEventListener('click', find);
    ['pUnit', 'pMed', 'pDays'].forEach(id => el(id).addEventListener('change', () => { el('pResult').innerHTML = ''; }));
    el('reset').addEventListener('click', resetPockets);
    resetPockets();
})();
