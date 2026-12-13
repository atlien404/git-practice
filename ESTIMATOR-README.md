# Atlas Pinnacle Pristine Roof Estimator

A single-file roof estimator for residential and light-commercial jobs using **Atlas Pinnacle Pristine** architectural shingles (with 3M Scotchgard Protector). It works out material quantities, optional pricing, and a printable customer estimate.

- **File:** `index.html` (HTML, CSS and JavaScript all in one file, with no external libraries or CDNs)
- **Runs:** by double-clicking the file in any modern browser, from a phone, or on GitHub Pages
- **Saves:** your inputs automatically in the browser (localStorage), so they're still there when you come back

## How to use

1. Open `index.html`.
2. **Project:** fill in the project name, customer, address and date. These appear on the printed estimate.
3. **Roof area:** pick one of two ways to enter it:
   - **Total squares:** the measured roof-surface area in squares (1 square = 100 sq ft). Pitch is not applied here.
   - **Sections (L × W):** enter each roof plane's *footprint* (plan) length and width, and add or remove rows as needed. Pick the pitch (2/12 to 21/12). The pitch multiplier, √(144 + rise²) ÷ 12, turns the plan area into roof-surface area.
4. **Waste & measurements:** choose Gable (10% waste) or Hip (15% waste), or type your own waste %. Then enter the linear feet of eaves, rakes, hips, ridges and valleys, the ridge vent LF if any, the number of layers to tear off, and the pipe boot count.
5. **Accessories & options:**
   - Starter goes on the eaves by default. Tick "Starter on rakes too" if you want Atlas's up-to-160 mph wind coverage.
   - Tick "High-wind / steep-slope nailing" to count 6 nails per shingle instead of 4.
   - Ice & water defaults to eaves (3 ft wide) plus valleys (3 ft wide). The widths can be edited, and rakes can be added.
   - Drip edge defaults to eaves + rakes, or you can type your own LF.
   - **Product coverage settings (advanced)** holds every coverage figure the math uses, so you can adjust them.
6. **Pricing (optional):** all prices start blank. Enter your own unit prices, labor, tear-off, disposal, steep-pitch extra and overhead/profit margin.
7. **Print / Save as PDF:** prints a clean one-page estimate with the project details, roof summary, material list, total and price per square, plus signature lines. The price breakdown only appears if you tick "Show price breakdown on the printed estimate".

Customers and prospects live in the [commercial roofing CRM](crm/index.html). The GAF TPO calculator can already file an estimate onto a customer. This shingle calculator is not hooked up yet. The repo README explains the estimate shape if you add that later.

## Product specs used

| Item | Value used | Status | Source |
|---|---|---|---|
| Pinnacle Pristine size | 42" × 14", 6" exposure, 18–20 shingles per bundle | Atlas data sheet | [Pinnacle Pristine Data Sheet](https://www.atlasroofing.com/img/product-resources/Pinnacle-Pristine-Data-Sheet.pdf) |
| Area per shingle | 42" × 6" = 1.75 sq ft (used for the nail count) | Calculated from the data sheet | same |
| Bundles per square | 3 | Supplier listings (Atlas does not publish it) | [MacArthur Co. listing "3 BD/SQ", 98.4 sq ft coverage](https://www.macarthurco.com/residential-roofing/steep-slope-roofing-shingles-shakes/shingle-asphalt-standard-laminate/atlas-pinnacle-hp-tan) |
| Coverage per bundle | **32.8 sq ft** (editable) | Supplier listings. One retailer lists 33.33 sq ft, and Atlas does not publish a figure | MacArthur above; [The Roofing Brief review, Oct 2026](https://theroofingbrief.com/atlas-pinnacle-pristine-review/); [A+ Roofing Supply, 33.33 sq ft](https://aroofingsupply.com/product/atlas-pinnacle-pristine-black-shadow-architectural-shingles-3-bd-sq/) |
| Nails per shingle | 4 standard; 6 on steep slopes over 21/12 and mansards | Atlas installation instructions | [Pinnacle Pristine Installation Instructions](https://www.atlasroofing.com/img/installation-instructions/pinnacle-pristine/en/Pinnacle-Pristine-Installation-Instructions.pdf) |
| High-wind coverage | Up to 160 mph with a Signature Select system and Pro-Cut starter on **both eaves and rakes**, still using 4 nails | Atlas warranty | [Signature Select Limited Warranty (Residential)](https://www.atlasroofing.com/img/Literature/Signature-Select-Limited-Shingle-Warranty-Residential.pdf) |
| Starter | Pro-Cut HP42 Starter, 8" × 42", **140 LF per bundle** | Atlas data sheet | [Pro-Cut HP42 Starter Data Sheet](https://www.atlasroofing.com/img/Literature/Pro-Cut-HP42-Starter-Shingles-Data-Sheet_2026-10-07-223429_cfwg.pdf) |
| Hip & ridge | Pro-Cut Hip & Ridge, 5-5/8" exposure, **about 31 LF per bundle** (66 pieces) | Atlas installation instructions and reference guide | Installation instructions above; [Atlas Roofing Products Reference Guide](https://www.atlasroofing.com/img/Literature/SUV-Product-Reference-Guide.pdf) |
| Underlayment | Summit 60 / Summit 180: 1,000 sq ft roll (48" × 250'). The reference guide gives **917 sq ft net coverage with a 4" lap**, which is the default | Atlas data sheets | [Summit 60](https://www.atlasroofing.com/img/Literature/Summit-60-Data-Sheet.pdf), [Summit 180](https://www.atlasroofing.com/img/Literature/Summit-180-Data-Sheet.pdf), Reference Guide above |
| Ice & water | WeatherMaster Ice & Water 200: **195 sq ft roll** (36" × 65') | Atlas data sheet | [WeatherMaster 200 Data Sheet](https://www.atlasroofing.com/img/Literature/WeatherMaster-200-Data-Sheet.pdf) |
| Valleys | 36" ice & water centered in the valley, so the default valley width is 3 ft | Atlas installation instructions | Installation instructions above |
| Low slope | 2/12 up to 4/12 requires double underlayment (the app shows a warning) | Atlas installation instructions | Installation instructions above |

### Unverified defaults (editable in "Product coverage settings")

- **Coverage per bundle, 32.8 sq ft:** this comes from supplier listings, not Atlas. The material list also shows the bundle count you'd get by rounding up to whole squares and multiplying by 3.
- **Coil nails per lb, 300:** depends on the nail length and gauge. Check the box you buy.
- **Accessory nail allowance, 10%:** an allowance for starter, hip/ridge and underlayment fasteners.
- **Ridge vent piece length, 4 ft:** depends on the vent product.
- **Drip edge piece length, 10 ft:** the common piece length.
- **Eave ice & water width, 3 ft:** one 36" course. Ice barrier isn't normally required in Middle Georgia, so untick eaves if you're not using it.
- **Waste defaults, 10% gable and 15% hip:** common rules of thumb, not Atlas specs.

## Calculation assumptions

- Shingle bundles = ⌈roof sq ft × (1 + waste%) ÷ 32.8⌉
- Starter bundles = ⌈starter LF ÷ 140⌉. Starter LF is the eaves, plus the rakes if that box is ticked.
- Hip & ridge bundles = ⌈(hips + ridges) LF ÷ 31⌉. Ridge vent LF is not subtracted, so the ridge cap still covers the vent.
- Ice & water sq ft = eaves LF × eave width (+ valleys LF × valley width, + rakes LF × eave width). Rolls = ⌈sq ft ÷ 195⌉.
- Underlayment sq ft = (roof sq ft − ice & water sq ft) × layers. Rolls = ⌈sq ft ÷ 917⌉.
- Drip edge pieces = ⌈(eaves + rakes) LF ÷ 10⌉
- Nails ≈ (shingle bundles × 32.8 ÷ 1.75) × nails per shingle × 1.10. Pounds = ⌈nails ÷ 300⌉.
- Ridge vent pieces = ⌈ridge vent LF ÷ 4⌉. Pipe boots = the count entered.
- Tear-off / dumpster squares = roof squares × layers
- Pricing: materials = Σ(quantity × unit price) + other materials, plus sales tax if entered. Labor = roof squares × labor rate. Tear-off = tear-off squares × rate. The steep extra applies only in Sections mode, when the pitch is at or above "Steep charge starts at". Overhead & profit is a **margin**: total = cost ÷ (1 − margin%). Price per square = total ÷ roof squares.

## Worked example (tested in headless Chrome)

**Inputs:** 30 squares (Total squares mode), 8/12 pitch (not applied in this mode), Hip roof with 15% waste, 120 LF eaves, 80 LF rakes, 40 LF ridge, 30 LF hips, no valleys, 1 layer to tear off, starter on eaves only, 4-nail standard, ice & water on eaves at 3 ft.

| Output | Result | Math |
|---|---|---|
| Shingles with waste | 34.50 squares (3,450 sq ft) | 3,000 × 1.15 |
| Pinnacle Pristine | **106 bundles** (105 by the 3-per-whole-square rule: 35 × 3) | 3,450 ÷ 32.8 = 105.18 |
| Starter | **1 bundle** | 120 ÷ 140 = 0.86 (2 bundles if rakes are included: 200 LF) |
| Hip & ridge | **3 bundles** | 70 ÷ 31 = 2.26 |
| Ice & water | **2 rolls** | 120 × 3 = 360 sq ft ÷ 195 = 1.85 |
| Underlayment | **3 rolls** | (3,000 − 360) = 2,640 ÷ 917 = 2.88 |
| Drip edge | **20 pieces** | 200 LF ÷ 10 |
| Nails | **30 lb** (about 8,742 nails) | 106 × 32.8 ÷ 1.75 = 1,987 shingles × 4 × 1.10 |
| Tear-off / dumpster | **30.00 squares** | 30 × 1 layer |

**Pricing check with sample prices** (not real quotes): $35/bundle shingles, $50 starter, $60 hip & ridge, $90 underlayment, $110 ice & water, $8 drip edge, $2/lb nails, 3 pipe boots at $0, labor $75/sq, tear-off $40/sq/layer, disposal $450, 30% margin.
Materials $4,650.00 + labor $2,250.00 + tear-off $1,200.00 + disposal $450.00 = cost $8,550.00. With the 30% margin the total is **$12,214.29**, or **$407.14 per square**.

Sections mode was also checked: a 50 ft × 50 ft plan at 8/12 gives 2,500 × 1.2019 = 3,004.6 sq ft. Inputs were still there after reloading the page, and the print layout fits on one Letter page.

## Put it on GitHub Pages (once it's in your repo)

On GitHub, open the repo's **Settings → Pages**, set Source to **Deploy from a branch**, choose `main` and `/ (root)`, and save. If the file is at the repo root, the page will be at `https://<your-username>.github.io/<repo-name>/`.
