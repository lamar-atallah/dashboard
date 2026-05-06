# SPL Dashboard — Cross-filtering POC

Angular 17 prototype that ports two screens from the legacy SPL_UAT app
into a single shell with a shared sidebar:

| Route        | Screen                | What it shows                                                                                                |
| ------------ | --------------------- | ------------------------------------------------------------------------------------------------------------ |
| `/locations` | Locations Profile     | Verification status, profile completion gauge, profile-element bar chart, posts trend, hierarchical table.   |
| `/sentiment` | Review Sentiment      | Year/Month/Day + Brand/Location/Store slicers, category table, distribution scatter, top actions, day bars.  |

Default route redirects to `/locations`.

```bash
npm install
npm start          # ng serve --configuration development
npm run build
```

---

## This is a POC

The goal of this repo is to **show a PowerBI-style cross-filtering inside an Angular 17 app**.

Before this is rolled into Geoking Webapp we need to take each
dashboard one by one and agree on:

1. **The model contract between FE and BE** — the shape, granularity
   and canonical id keys for each dashboard. The interfaces in
   `core/models/` and `core/sentiment/sentiment.model.ts` are placeholders
   shaped to the mock and will almost certainly change.
2. **The cross-filter keys** — the small set of fields a click must
   propagate against to filter every other widget on the page. Today
   the candidates are:
   - Locations: `subLocation.code`, `LocationGroup.name`,
     `verificationStatus`, `attribute fieldKey + yes|no`,
     `postTrends.date`.
   - Sentiment: `storeId` (with `locationId` / `brandId` as ancestors),
     `date / yyyy-mm / yyyy`, `category`, `action`.

### What this POC covers

- Cross-filter wiring through a per-dashboard signals store.
- Two response modes: **filter** (drop non-passing rows) and **highlight**
  (dim non-passing rows via `itemStyle.opacity` or a `.dim` class).
- Hierarchical table with parent/child rows, sticky first column,
  per-cell click-to-filter, per-header click-to-sort.
- Generic checkbox-tree slicer (used for Year/Month/Day and
  Brand/Location/Store).
- Tree-shaken ECharts build.
- Active filter chip bar with per-axis and clear-all.

---

## Library choices

### Charts — `echarts` + `ngx-echarts`

Using **ECharts** because:

- Mark-level click events come through with the category, series and
  data index already attached. Other libraries hand back canvas
  coordinates and force manual hit-testing — which is exactly the
  thing cross-filter cannot afford to be wrong about.
- Single library covers stacked bars, gauge, line, scatter and the
  `emphasis` / `itemStyle.opacity` API we use for highlight mode.
- Tree-shakeable — `core/echarts.config.ts` registers only the chart
  types and components we use, roughly 60% smaller than the umbrella
  import.
- Apache 2.0, no per-developer license.

Why not the alternatives:

- **Chart.js / ng2-charts** — click events fire at the canvas level;
  per-mark hit-testing has to be hand-rolled.
- **Highcharts** — paid per-developer license.
- **Plotly.js** — ~3 MB minified, built for scientific charts; overkill.
- **AG Charts** — only viable paired with AG Grid Enterprise (paid).
- **D3** — too low-level; we'd be hand-building every chart.

`ngx-echarts` is just the Angular directive — it forwards `chartClick`
with the raw ECharts payload, no abstractions on top.

### Data table — Angular Material `MatTable`

Using **`@angular/material/table`** because:

- **Geoking Webapp already ships Angular Material**, so this adds zero
  new packages and zero new theming surface to the host app.
- It gives us sticky first column (`sticky`), header / cell click
  hooks (`*matHeaderCellDef`, `*matCellDef`), `matFooterRowDef` for
  the totals row, and `matNoDataRow` for the empty state — out of the
  box, no commercial license.
- Hierarchical rows are flattened in code (parent + child row defs
  with `when:` predicates). This is straightforward and gives full
  control over selection, indentation and dim/active styling.

Why not the alternatives:

- **AG Grid Community** — master/detail rows, tree data and grouped
  totals are Enterprise-only. With Community you flatten the data
  manually anyway, at which point MatTable does the same job without
  bringing in another library.
- **AG Grid Enterprise** — paid per developer and per deployment.
- **PrimeNG Table** — would mean adopting a second component library
  alongside Angular Material; doubles the styling surface.
- **ngx-datatable** — no first-class hierarchy or sticky footer.

### State / cross-filter — plain Angular signals

Using **`signal()` + `computed()` from `@angular/core` inside an
`@Injectable()` service** because:

- The store is **ephemeral UI state** — it lives for the lifetime of
  the route, never needs to be persisted, replayed, time-travelled or
  serialised. Anything heavier is overhead.
- `computed()` does automatic dependency tracking. Each `filtered*`
  view recomputes when (and only when) the axes it reads from change.
  No manual subscription wiring, no `combineLatest`.
- Provided in `root` (locations) or at the route component (sentiment),
  so any widget injects the store directly. **Widgets never talk to
  each other** — they read `filtered*` aggregates and call `toggle*()`
  mutators. That single rule is what makes cross-filter cheap to add
  and cheap to change.
- Already part of Angular 17. No new dependency.

Why not the alternatives:

- **`@ngrx/store`** — actions / reducers / effects ceremony for state
  that only ever lives in one route.
- **`@ngrx/signals` (`signalStore`)** — adds a DSL over the same
  primitives Angular already gives us. Worth revisiting if the stores
  grow, but unnecessary for a POC.
- **RxJS `BehaviorSubject`** — you end up rebuilding `computed()` by
  hand with `combineLatest` + `distinctUntilChanged`.
- **Component-local state** — every widget would need to know about
  every peer to wire cross-filter; exactly the coupling the store avoids.

### UI primitives — `@angular/material` chips

`<mat-chip>` is used for the active-filter indicator and `<mat-table>`
as the table primitive. The rest of the surface (cards, buttons,
sidebar, badges) is plain HTML/SCSS so the visual surface stays small
and easy to restyle once a design system lands.

---

## Architecture, in one paragraph

Each dashboard owns a signals service exposing one `setData()` seed
method, one `signal` per filter axis, `toggle*()` / `set*()` mutators,
and one `filtered*` `computed` stream for every shape the widgets need
(filtered rows, recomputed aggregates, stable "original" copies for
highlight mode). Widgets read aggregates and write mutations; there is
no bilateral wiring between widgets.
