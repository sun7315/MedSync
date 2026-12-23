# MedSync — Hospital Pharmacy Inventory Intelligence

A standalone browser prototype that explores how fragmented hospital pharmacy inventory data could be turned into clear, explainable decision support: shortage detection, inter-unit transfer suggestions, replenishment planning, and dispensing-cabinet pocket planning — always with a human in the loop.

> **Research prototype. Synthetic data only.** MedSync is not connected to any hospital, pharmacy, EHR, or dispensing system. It does not place orders, move stock, or support clinical decisions. All medications, locations, quantities, demand figures, and costs in the demo are fictional and illustrative.

![Status: prototype](https://img.shields.io/badge/status-research%20prototype-amber)
![Data: synthetic only](https://img.shields.io/badge/data-synthetic%20only-blue)
![Stack: vanilla HTML/CSS/JS](https://img.shields.io/badge/stack-vanilla%20HTML%2FCSS%2FJS-teal)

## Why I built this

Working as a Pharmacy Assistant and later as a Medical Assistant, I kept seeing the same operational gap: a medication can be out of stock in one place while usable surplus sits somewhere else, and staff end up searching multiple reports by hand to find it. Reordering has a similar problem — the data needed to decide often exists, but the decision itself is still manual.

MedSync tests a simple product hypothesis: **the data may already exist; the decisions are still manual.** If inventory feeds from central pharmacy, dispensing cabinets, and purchasing systems were consolidated into one view, transparent rules could surface the next action — and show their reasoning — instead of leaving staff to piece it together under time pressure.

## What it does

### Overview dashboard
- KPI cards for unit stockouts, same-product transfer opportunities, reorder suggestions, and review-required (restricted or storage-sensitive) items.
- A simulated **shortage watchlist** flagging each stockout as *Transfer possible*, *No surplus*, or *Review required*.
- An illustrative weekly demand chart (synthetic figures, not historical records or validated forecasts).

### Smart Transfer Engine
Run a shortage scenario — pick a unit, an exact medication/SKU, and a quantity — and MedSync recommends a source:

1. Matches the exact medication, strength, formulation, and inventory unit.
2. Checks central pharmacy first, then other units' **available surplus after protected minimums and reserved quantities** — so a donor unit is never depleted below its safe floor.
3. Excludes restricted and temperature-sensitive items from automated recommendations and routes them to manual review.
4. Shows the suggested quantity, any unmet remainder, alternative sources, and the reasoning behind the pick.
5. Requires explicit staff approval to simulate the transfer, with a reminder to verify product identity, lot, expiry, custody, storage, and destination first.

*Try it: ICU, Acetaminophen 500 mg tablet, quantity 30 — central pharmacy is out of stock, but another unit holds transferable surplus.*

### Purchase Planner
Converts demand and supplier lead time into transparent replenishment proposals for central pharmacy, using a simple, explainable min/max model:

```
Reorder point  = (daily use × lead days) + safety stock
Target level   = (daily use × [lead + review days]) + safety stock
Order quantity = target level − (on hand + on order − reserved)
                 → rounded up to the supplier's pack size
```

Each recommendation shows on-hand, on-order, reorder point, target level, proposed quantity, and an illustrative cost. Adding a proposal only updates the simulation — **staff approval is required**, and no purchase order is ever sent.

### Pocket Planner
Finds a dispensing-cabinet pocket to pend a new medication over. It prefers pockets whose current drug has gone unused longest, and explains every pocket it skips: protected emergency stock, active orders on the unit, used too recently, wrong pocket type, or too small for the new load. Empty pockets are used only when no unused drug qualifies.

### Audit trail
Every simulated action — scenario analysis, approved transfer, purchase proposal, pocket pend — is logged in an on-screen audit trail so the reasoning and sequence of decisions stay visible.

## Safety by design

- **Human approval everywhere.** Transfers, purchases, and pends are suggestions until a person explicitly approves them, and even then they only change the simulation.
- **Restricted items are never auto-authorized.** Controlled and temperature-sensitive products get a manual-review flag instead of a recommendation.
- **Protected stock stays protected.** Donor calculations respect each unit's minimum inventory and reserved quantities.
- **Explainable logic first.** Rules and formulas are shown in the interface (Method & Safety tab) rather than hidden in a black box.

## Tech stack

- **Vanilla HTML, CSS, and JavaScript** — no frameworks, no build step, no dependencies, no backend.
- `index.html` — page structure and content for the Overview, Transfer Engine, Purchase Planner, and Method & Safety views.
- `app.js` — synthetic dataset (6 medications across 6 locations), transfer and replenishment logic, dashboard rendering, audit trail.
- `pocket.js` — self-contained Pocket Planner module that injects its own view and logic.
- `styles.css` — custom design system (CSS variables, grid layout, responsive cards/tables).

All state lives in memory in the browser session; **Reset demo** restores the starting synthetic dataset.

## Run it locally

No installation needed:

```bash
git clone <this-repo-url>
cd MedSync
open index.html        # macOS
# or: xdg-open index.html   (Linux)
# or just double-click index.html in your file explorer
```

Any modern browser works. Because everything is static and self-contained, the folder can also be dropped onto any static host (e.g., GitHub Pages) as-is.

## Limitations — honestly

This is an intentionally limited proof of concept:

- **Synthetic, static data.** Quantities are fictional and assumed fresh; there is no live feed, and stale or wrong counts in a real setting would make recommendations unsafe.
- **No system integration.** No EHR, automated dispensing cabinet, barcode, or purchasing-system connection has been built or tested.
- **Simple averages, not forecasting.** The replenishment model uses illustrative daily-use averages. A production system would need to handle variable demand, service levels, supplier shortages, recalls, expiration, storage constraints, substitutions, and emergency reserves.
- **No clinical safety validation.** Facility-specific policies, lot/expiry traceability, access controls, verified data feeds, and pharmacist-led validation would all be required before any real-world use.
- **No machine learning.** Predictive models are future work; the point of this prototype is transparent logic that a pharmacist can inspect and override.

## Future directions

- Connect to real (de-identified) inventory feeds and measure recommendation accuracy against pharmacist decisions.
- Demand forecasting that accounts for variability and seasonality, with service-level targets per medication criticality.
- Expiry-aware transfer ranking (move soonest-to-expire surplus first) and recall/lot tracking.
- Role-based access, persistent audit logging, and barcode verification steps in the approval flow.

## Author

**Sana Tahir** — Honours BSc Biology (York University); Medical Assistant and former Pharmacy Assistant. MedSync grew out of front-line pharmacy and clinic experience and an interest in digital health tools that respect clinical workflow.

---

*Synthetic, illustrative records. Not for clinical use, inventory ordering, or patient-care decisions.*
