# How close the solver is to a published table

Ten loads from the Federal 2025 catalogue (pages 50–53, long range columns): 59 °F, 29.53 inHg, sights 1.5 in over the bore, 200 yd zero, 10 mph full crosswind, G1.
Every cell is our figure minus theirs. The catalogue rounds to 0.1 in, so ±0.13 cm is its own rounding. It does not give the humidity; we used dry air.

Height, cm:

| Load | 91 m | 274 m | 366 m | 457 m |
|---|---|---|---|---|
| .223 Rem 69 gr (GM223M) | +0.1 | +0.1 | −0.3 | +0.5 |
| .223 Rem 77 gr (GM223M3) | 0.0 | +0.1 | −0.5 | +0.2 |
| .224 Valkyrie 90 gr (GM224VLK1) | +0.1 | +0.1 | +0.4 | −0.1 |
| 6.5 Creedmoor 140 gr (GM65CRD1) | 0.0 | +0.2 | 0.0 | −0.7 |
| .308 Win 168 gr (GM308M) | +0.1 | +0.1 | −0.2 | −0.4 |
| .308 Win 175 gr (GM308M2) | 0.0 | +0.2 | −0.3 | −0.6 |
| .30-06 168 gr (GM3006M) | 0.0 | +0.1 | 0.0 | −0.7 |
| .300 Win Mag 190 gr (GM300WM) | 0.0 | −0.1 | −0.1 | +0.1 |
| .338 Lapua 250 gr (GM338LM) | 0.0 | 0.0 | −0.4 | −0.2 |
| .338 Lapua 300 gr (GM338LM2) | 0.0 | +0.3 | +0.4 | +0.2 |

Wind drift, cm, and speed at 457 m, m/s:

| Load | 91 m | 183 m | 274 m | 366 m | 457 m | Speed |
|---|---|---|---|---|---|---|
| .223 Rem 69 gr | +0.1 | 0.0 | 0.0 | +0.4 | +0.1 | −1.2 |
| .223 Rem 77 gr | 0.0 | +0.1 | +0.2 | +0.6 | 0.0 | −1.2 |
| .224 Valkyrie 90 gr | 0.0 | +0.2 | +0.2 | −0.1 | +0.4 | −0.6 |
| 6.5 Creedmoor 140 gr | +0.1 | +0.1 | −0.1 | +0.2 | +0.7 | −0.5 |
| .308 Win 168 gr | +0.2 | +0.1 | −0.1 | +0.6 | +0.5 | −0.7 |
| .308 Win 175 gr | +0.3 | +0.1 | −0.1 | +0.4 | +0.6 | −0.4 |
| .30-06 168 gr | +0.1 | +0.2 | −0.1 | +0.1 | +0.6 | −0.6 |
| .300 Win Mag 190 gr | −0.1 | −0.1 | +0.1 | +0.1 | −0.1 | −0.8 |
| .338 Lapua 250 gr | 0.0 | 0.0 | −0.1 | +0.2 | −0.1 | −0.6 |
| .338 Lapua 300 gr | +0.2 | +0.3 | +0.3 | 0.0 | +0.1 | −0.4 |

Three cartridges the catalogue has no match load for, from the makers' own pages (2027-01-01). Hornady says its tables are adjusted to 59 °F, 29.53 inHg and 78 % humidity; CCI names no air, so the same dry air is used. Height, cm, and speed, m/s, at each distance the page prints:

| Load | Page | Zero, sights | Distances, yd | Height | Speed |
|---|---|---|---|---|---|
| 6 mm Creedmoor 108 gr ELD Match | hornady.com 81391 | 200 yd, 1.5 in | 100, 200, 300, 400, 500 | 0.0, 0.0, 0.0, +0.1, +0.1 | 0.0, 0.0, −0.3, −0.3, −0.1 |
| .50 BMG 750 gr A-Tip Match | hornady.com 8270 | 200 yd, 1.8 in | 100, 200, 300, 400, 500 | +0.1, 0.0, −0.1, +0.1, +0.1 | +0.1, +0.1, 0.0, 0.0, −0.1 |
| .22 LR 40 gr CCI Standard Velocity | cci-ammunition.com 35 | 100 yd, 1.5 in | 25, 50, 75, 100 | 0.0, 0.0, +0.1, 0.0 | not given, −0.5, −0.4, −0.4 |

No maker's table for a 5.56 NATO load was found that names its figures; .223 Rem stands in for it.

The G1 and G7 curves are JBM's files. On 2027-01-01 every point (79 and 84) was held against the tables in py-ballisticcalc 3.1.1, a separate project: no difference.

This compares two calculations. It says nothing about how one real rifle shoots; for that, chronograph the load and confirm on paper.
The catalogue stops at 500 yd, so nothing here covers 600 m. Hornady 4DOF and JBM were not used: both are calculators, not published tables.
