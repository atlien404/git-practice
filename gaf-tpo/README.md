# GAF EverGuard TPO Commercial Roof Estimator

A single-file takeoff and pricing tool for low-slope commercial roofs with a **GAF EverGuard TPO** single-ply system. It works out membrane rolls, insulation and cover board, fasteners and plates, adhesives, flashings, accessories and edge metal, then prices the job and prints a customer-friendly estimate.

- **File:** `index.html` (HTML, CSS and JavaScript in one file, no libraries or CDNs, neutral branding)
- **Runs:** by double-clicking the file, on a phone, or on GitHub Pages in a subfolder (for example `/gaf-tpo/`)
- **Saves:** inputs and prices automatically in the browser (localStorage)
- **CRM:** **Send to CRM** files the finished estimate on a customer in the [commercial roofing CRM](../crm/index.html). Quantities and prices are not changed. See below.
- **Sibling:** the page links back to the Atlas Pinnacle Pristine estimator at `../`. It uses the same look, layout and workflow.

Only `index.html` is needed to run the takeoff. Send to CRM also uses the shared store at `../crm/crm-store.js` and the CRM page. `research/` (text extracted from the GAF documents) and `test/` (headless test scripts and screenshots) are for reference.

## How to use

1. **Project:** project, customer, address, date, prepared by, membrane color. These print on the estimate.
2. **Roof area & building:** enter total sq ft or sections (L x W). Enter the roof perimeter LF, the eave height, the number of roof corners, and optionally the least building width (worked out from area and perimeter when blank). The app sizes the perimeter and corner zones (see assumptions) and shows them.
3. **Membrane & attachment:** pick EverGuard TPO (45 / 60 / 80 mil) or EverGuard Extreme TPO (50 / 60 / 70 / 80 mil), the roll width, and the attachment method:
   - **Mechanically attached:** membrane fasteners and barbed seam plates in the lap. Pick the deck and the spacing fills in from GAF's tables (editable). Perimeter and corner zones use half-width sheets.
   - **Fully adhered:** pick the bonding adhesive. Adhesive is counted in gallons and 5-gal pails.
   - **Induction welded:** the top layer (cover board, or the top polyiso layer) is secured with 3 in. RhinoBond plates and the membrane is welded to them.
4. **Insulation & cover board:** 0 to 3 layers of EnergyGuard polyiso, each with its own thickness (GAF's published sizes, with LTTR R-value), 4x4 or 4x8 boards, optional cover board (EnergyGuard HD polyiso or gypsum, default 1/2 in.), optional "other stack" (vapor retarder, fire board), a tapered insulation allowance, and the attachment method (fasteners and 3 in. plates, or foam adhesive). The fastening pattern per board is editable by zone. The **fastener length guide** shows the length each layer needs and the stock size used. You can override it.
5. **Perimeter, flashings & penetrations:** edge metal, coping, counterflashing, parapet LF and height, curbs (count and size), pipe boots, split boots, pitch pans, drains, scuppers, extra corners, walkway pad LF, extra cover tape LF and cut-edge sealant LF.
6. **Tear-off:** existing layers and a wet-insulation allowance (% of roof).
7. **Product coverage settings:** every spec and assumption the math uses (roll length, laps, adhesive coverage, piece lengths, waste, and so on). Items that GAF does not publish are marked in amber as unverified.
8. **Pricing:** every unit price starts blank. Enter material prices, install labor $/sq, flashing labor $/LF, tear-off $/sq/layer, wet-insulation $/sq ft, disposal, equipment/crane, permit, GAF guarantee fee, sales tax and margin. **Price = cost / (1 - margin).** The total and $/sq show on the right.
9. **Print / Save as PDF:** a customer-friendly estimate with project details, system summary, scope and materials, total, price per square, notes and signature lines. Tick "Show price breakdown" to include the cost lines.
10. **Send to CRM:** saves this estimate onto a customer. Pick someone already in the CRM, or create one (company, contact, phone, email, and job address). The CRM record then shows the total price, roof size in squares, system, and date, and you can open the material list. Estimate delivered is set to Yes with today's date. Open both pages from the same site (this folder's web server, or GitHub Pages) so the customer list is shared. If you double-clicked this file instead, Send to CRM opens the CRM with the estimate ready to attach. Details are in the [repo README](../README.md).

## Specs used and sources

| Item | Value used | Source |
|---|---|---|
| EverGuard TPO thickness | 45, 60, 80 mil (guarantees up to 20, 25, 30 yr on qualified systems) | [EverGuard TPO 45/60/80 mil data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-smooth-80-60-45-mil-data-sheet-comeg876.pdf) |
| EverGuard TPO rolls | 12 ft x 100 ft = 1,200 sq ft; 10 ft = 1,000; 8 ft = 800; 6 ft = 600; 5 ft = 500 (same for 45, 60 and 80 mil) | same |
| EverGuard Extreme TPO | 50, 60, 70, 80 mil (guarantees up to 25, 30, 30, 35 yr); rolls 10 ft x 100 ft = 1,000 sq ft and 5 ft x 100 ft = 500 sq ft; 50 mil can omit T-joint patches | [EverGuard Extreme TPO data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-extreme-tpo-membrane-data-sheet-comeg994.pdf) |
| Side lap / weld | 6 in. lap drawn on the mechanically attached side-lap detail; 1.5 in. machine weld (2 in. hand weld) | [GAF detail 102A](https://www.gaf.com/en-us/document-library/documents/details/detail---102a-side-lap---mechanically-attached-systems.pdf) |
| Perimeter and corner zones | Zone width = smaller of 0.1 x building width or 0.4 x height, minimum 4 ft; half sheets throughout the perimeter and corner zones; above 60 ft building height, perimeter and corner fastener density is enhanced 50% | [Mechanically attached manual (v3.1), perimeter and corner zone sections](https://www.gaf.com/en-us/document-library/documents/manuals/everguard-tpo-and-pvc-mechanically-attached-roofing-systems-manual.pdf) |
| Membrane fastener spacing, 10 ft sheets | Steel 22 ga 450 lb: 12 in. o.c.; steel 24-26 ga: 6 in.; 2 in. plank 18 in.; 1 in. plank 12 in.; 3/4 in. plywood/OSB 12 in.; 15/32 in. plywood/OSB 12 in. (400 lb) | same manual, Table G |
| Membrane fastener spacing, 12 ft sheets | Steel 22 ga 450 lb: 9 in. o.c.; 750 lb: 12 in.; structural concrete 600 lb: 12 in. (slope up to 2:12, height up to 45 ft, Exposure B) | same manual, Table I |
| Fastener penetration | Steel: 3/4 in. through the deck; plywood/OSB: 3/4 in. through; plank and structural concrete: 1 in. into the deck | same manual, Tables F and G |
| Insulation fasteners per board (GAF minimum, mechanically attached) | 4 per 4x4 board; 5 per 4x8 board, all zones | same manual, Table E |
| Insulation fasteners per board (induction welded, steel/concrete, up to 60 ft) | 4x4 (1.5 in. min): 4 / 4 / 4; 4x8 polyiso, HD cover board, gypsum cover board: 6 field / 6 perimeter / 8 corner; 61-100 ft: 4x8 6 / 9 / 12, 4x4 4 / 6 / 6 | [Induction-welded manual, Table F](https://www.gaf.com/en-us/document-library/documents/manuals/everguard-tpo-pvc-induction-welded-attachment-roofing-system-manual-version-2.0.pdf) |
| FM-style heavier pattern | Counts offered in GAF's suggested patterns: 4x4: 4 to 16 per board; 4x8: 8, 12, 15, 16, 24, 32 per board (the zone assignment used here is a typical default) | [EnergyGuard packaging and shipping chart](https://www.gaf.com/en-us/document-library/documents/installation-instructions-&-guides/flat_polyiso_rvalue_packaging_and_shipping_chart.pdf) |
| EnergyGuard polyiso | Boards 4x4 and 4x8; 1.0 to 4.6 in.; LTTR R-values: 1.0 in. R-5.7, 1.5 in. R-8.6, 2.0 in. R-11.4, 2.5 in. R-14.4, 3.0 in. R-17.4, 3.5 in. R-20.5, 4.0 in. R-23.6, 4.5 in. R-26.6 (full list in the app); GAF recommends two layers with staggered joints | [EnergyGuard polyiso data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/energyguard-polyiso-insulation-data-sheet-comgt318.pdf), packaging chart above |
| Insulation over 8 in. | Cover board required on mechanically attached systems | GAF detail 102A, note 2 |
| Cover boards | EnergyGuard HD polyiso and a generic gypsum (DensDeck-type) option; 1/2 in. default | Mechanically attached manual, product listings |
| Low VOC bonding adhesive | 100-120 sq ft per gallon of bonded membrane; 5 gal pail; both surfaces coated | [Low VOC adhesive data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-low-voc-tpo-bonding-adhesive-data-sheet-comeg527.pdf) |
| SBA 1121 bonding adhesive | 50-70 sq ft per gallon; 5 gal pail | [SBA 1121 data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-1121-bonding-adhesive-data-sheet-comeg142.pdf) |
| Foam adhesive (OlyBond500 / LRF) | 3/4 to 1 in. beads; bag-in-box up to 30 sq, cartridge case 6 sq, 15 gal drum 90 sq | [Adhered manual](https://www.gaf.com/en-us/document-library/documents/manuals/everguard-tpo-pvc-adhered-roofing-systems-manual.pdf) and mechanically attached manual, product listings |
| Termination bar | 10 ft per bar, flat 1 in. or lip 3/4 in. aluminum; punched 6 in. o.c. | Mechanically attached manual, product listings; [Drill-Tec fastener guide](https://www.gaf.com/en-us/document-library/documents/brochures-&-literature/brochure__gaf_drilltec_fastener_selection_guide.pdf) |
| Fastener lengths | #12 and #14 insulation fasteners in stock lengths from 1-5/8 in. up; XHD (#15) 2 to 22 in. | Drill-Tec guide above |
| Walkway roll | 34 in. x 50 ft, 140 mil, rolls spaced at least 6 in. apart | [Walkway roll data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-walkway-roll-data-sheet-comeg844.pdf) |
| 6 in. cover tape | 6 in. x 100 ft, 2 rolls per case; primerless version available | [Cover tape data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-6-inch-cover-tape-data-sheet-comeg843.pdf), [primerless](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-primerless-6-cover-tape-data-sheet-comeg536.pdf) |
| T-joint cover patch | 4 in. x 4 in., 55 mil, 100 per carton | [T-joint patch data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-and-extreme-tpo-t-joint-cover-patch-data-sheet-comeg195.pdf) |
| Cut-edge sealant | 100 LF per pint at a 1/8 in. bead | [Cut-edge sealant data sheet](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-cut-edge-sealant-and-water-block-data-sheet-comeg832.pdf) |
| Pre-molded accessories | Vent boot fits 1-6 in. pipes with clamping ring; universal corners (55 mil) cover inside and outside corners; split pipe boots; pourable sealer pockets; coated drains; scuppers | [Vent boot](https://www.gaf.com/en-us/roofing-materials/commercial-roofing-materials/accessories-flashings/everguard-tpo-vent-boot), [universal corner](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-and-extreme-tpo-universal-corner-data-sheet-comeg190.pdf), [split boot](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-and-extreme-tpo-preformed-split-pipe-boot-data-sheet-comeg166.pdf), [coated Hercules drain](https://www.gaf.com/en-us/document-library/documents/data-sheets/everguard-tpo-coated-hercules-drain-data-sheet-comeg848.pdf), [sealer pocket](https://www.gaf.com/en-us/roofing-materials/commercial-roofing-materials/accessories-flashings/everguard-tpo-split-pourable-sealer-pocket) |
| Guarantees | System Pledge NDL up to 20 yr (30 and 35 yr only for PlatinumElite contractors); EverGuard Diamond Pledge NDL is the premium guarantee; 55 mph maximum guarantee wind speed. Check GAF for the exact terms on each job | Mechanically attached manual (product listings and guarantee section) |

GAF blocks direct PDF downloads from scripts, so the text of each document was pulled through a page-fetch tool and saved in `research/` (the manuals are long, so only the first ~100,000 characters of each were available).

## Calculation assumptions

- **Zones:** corner zone = w x w at each corner; perimeter zone = (perimeter LF - 2 x w x corners) x w; field = the rest. w is the zone width above. GAF's formula (smaller of 0.1 x least width or 0.4 x height, minimum 4 ft) is used. The ASCE 7-16 alternative (0.6 x height) is not built in; type a width in "Perimeter zone width" to override.
- **Membrane (mechanically attached):** gross sheet area = zone area x sheet width / (sheet width - lap). Perimeter and corner zones use half sheets (width / 2 for 10 ft and 12 ft rolls). Membrane ordered = gross area x (1 + waste), rolled up to whole rolls. Fully adhered and induction welded use a 3 in. lap and full-width sheets.
- **Membrane fasteners:** one fastener row per sheet in the lap. Row LF = zone area / (sheet width - lap). Fasteners = row LF x 12 / spacing, plus base-of-wall/curb securement (termination LF x 12 / spacing), plus overage. One barbed seam plate per fastener. Height over 60 ft: perimeter and corner spacing is divided by 1.5 (50% denser).
- **Insulation:** boards per layer = roof area x (1 + waste) / board sq ft. Fasteners per layer = zone area / board sq ft x pattern count by zone, plus overage. One 3 in. plate per fastener. Each layer's fastener length = stack thickness up to and including that layer + penetration (+ steel deck thickness when passing through), rounded up to a stock length. In induction welded systems the top layer uses RhinoBond plates and fasteners instead.
- **Adhesive:** gallons = area / coverage, pails = gallons / 5 rounded up. Fully adhered counts the whole roof plus flashings; the other systems count flashings only.
- **Flashing membrane:** parapet LF x (height + extra width) + curb perimeter x (curb height + extra width) + drain patches + other sq ft, times flashing waste, from 5 ft x 100 ft rolls.
- **Terminations:** termination bar covers parapet, curb and other termination LF. Anchors at the bar spacing. Water Block, cut-edge sealant, primer, tape and T-joint patches follow the formulas in the coverage settings.
- **Tear-off and wet insulation:** tear-off squares = roof squares x layers. The wet-insulation percentage gives a sq ft allowance priced at your $/sq ft.
- **Pricing:** materials = sum of (quantity x your unit price) + other materials; + tax; + labor and flat costs; + guarantee fee; price = cost / (1 - margin).

### Unverified defaults (editable, marked in amber in the app)

- Adhered / induction-welded side lap 3 in. (GAF does not show it in the sections read)
- Perimeter and corner fastener spacing equal to the field spacing with half sheets (GAF requires half sheets there; the spacing used is the deck table value)
- 12 ft wide sheets: half sheet taken as 6 ft; decks other than steel and concrete use the 10 ft spacing (GAF's 12 ft table lists only steel and concrete)
- Structural concrete spacing for 10 ft sheets (the manual table was cut off in the text read; 12 in. is the 12 ft value)
- FM-style insulation pattern: counts come from GAF's chart, but the zone assignment (4x8: 8 / 12 / 16; 4x4: 4 / 6 / 8) is a typical default. Use RoofNav for FM-rated assemblies
- WB 181 water-based adhesive coverage (100 sq ft/gal placeholder; the extracted table was unclear)
- Base-of-wall/curb securement spacing 12 in.; flashing extra width 1 ft; flashing waste 10%; fastener overage 3%; cover tape waste 5%
- Edge metal, coping and counterflashing piece length 10 ft
- T-joint estimate (2 per sheet run, 100 ft run); primer 150 LF of tape per gallon; Water Block 30 LF per tube plus 0.5 tube per drain; 16 sq ft of membrane per drain; 1 pourable pouch per pocket
- Fastener stock length list (Drill-Tec increments: 1-1/4, 1-5/8, 2-1/4, 3, 4, 5 ... 12, 14 ... 24 in.). Confirm availability with your supplier
- Adhesive coverage uses the low end of GAF's range; foam adhesive coverage is "up to" per unit

## Worked example

Inputs: 20,000 sq ft roof, 600 LF perimeter (100 ft x 200 ft, 20 ft high, 4 corners), 400 LF of 2 ft parapet, 4 drains, 10 pipe boots, 3 curbs (4 ft x 4 ft x 1.5 ft), 400 LF coping, 200 LF drip edge, 100 LF walkway, two layers of 2.0 in. polyiso plus 1/2 in. HD cover board (4x8), 60 mil EverGuard TPO in 10 ft rolls over 22 ga steel deck, GAF-minimum pattern, 10% membrane waste and 5% insulation waste.

**Mechanically attached results**

| Item | Result |
|---|---|
| Roof squares | 200.00 |
| Zone width | 8.0 ft (0.1 x 100 ft width = 10 ft, 0.4 x 20 ft height = 8 ft) |
| Field / perimeter / corner area | 15,456 / 4,288 / 256 sq ft |
| Field membrane | 24 rolls of 10 ft x 100 ft (23,450 sq ft incl. laps and waste) |
| Flashing membrane | 1,522 sq ft = 4 rolls of 5 ft x 100 ft |
| Welded seam LF | about 2,637 |
| Polyiso | 657 boards per layer (21,024 sq ft each), total LTTR R-22.8 |
| Cover board | 657 boards |
| Insulation fasteners | 3,219 per layer: 3 in. (layer 1), 5 in. (layer 2), 6 in. (cover board); 9,657 3 in. plates |
| Membrane fasteners | 3,178 x 6 in. XHD with 3,178 barbed seam plates (field, perimeter, corner and base-of-wall securement, plus 3%) |
| Bonding adhesive (walls and curbs) | 3 pails |
| Termination bar | 45 pieces, 923 anchors |
| Edge metal | 20 drip edge pieces, 40 coping pieces |
| Accessories | 10 vent boots, 4 drains, 12 universal corners, 2 walkway rolls, 3 rolls of cover tape, 2 gal primer, 53 T-joint patches, 7 pints cut-edge sealant, 17 tubes Water Block |

**Same job, other attachment methods**

- **Fully adhered:** 23 field rolls, 43 pails of Low VOC adhesive (field plus flashing), no membrane fasteners, 2,051 seam LF.
- **Induction welded:** 23 field rolls, 3,879 RhinoBond plates with 3,879 fasteners on the cover board (the 3 in. plates drop to 6,438), 3 pails for flashings.

Math was checked by hand on the mechanically attached case (for example layer boards: 20,000 x 1.05 / 32 = 657) and by a headless-browser test (`test/`). Price check: a 20% margin on a cost of $69,105 gives $69,105 / 0.8 = $86,381.25.

## Limits

- This is a planning takeoff. Verify against field measurements, the current GAF manuals, FM RoofNav listings, local code and fastener pull-out tests.
- The GAF mechanically attached tables apply to roofs up to 2:12 slope, buildings up to 100 ft (45 ft for 12 ft sheets), and a 55 mph guarantee wind speed. Higher wind speeds, HVHZ and special wind regions need GAF Design Services.
- Tapered insulation, structural repairs, blocking and nailers, vapor retarders and rooftop equipment work are allowances or not included. Use "Other materials" and "Other costs".
- Product names are trademarks of their owners. This tool is not affiliated with GAF.

## Publishing on GitHub Pages

Copy `index.html` into a `gaf-tpo/` folder next to the Atlas estimator in the same repo. It will load at `https://<user>.github.io/<repo>/gaf-tpo/`, and the "Atlas Pinnacle Pristine estimator" link at the top goes back to the parent folder.
