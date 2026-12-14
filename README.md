# Roof estimates and CRM

Static pages for pricing a roof and keeping the customers those estimates belong to. There is no build step and no account. Open the HTML files from a small local web server, or publish the repo with GitHub Pages.

| Page | What it is |
|---|---|
| [Commercial roofing CRM](crm/index.html) | Customers and prospects for William Barnes |
| [Request a roofing quote](quote/index.html) | Public form for a phone QR code |
| [GAF EverGuard TPO estimator](gaf-tpo/index.html) | Low-slope commercial TPO takeoff and price |
| [Atlas Pinnacle Pristine estimator](index.html) | Architectural shingle estimator |

## Open it on this computer

From this folder:

```bash
python3 -m http.server
```

Then open [http://localhost:8000/crm/](http://localhost:8000/crm/) and [http://localhost:8000/gaf-tpo/](http://localhost:8000/gaf-tpo/).

Use the same address for both pages. They share one saved list in the browser (`localStorage`, key `roofCrm.v1`). GitHub Pages works the same way, because both pages are on one site.

Double-clicking `crm/index.html` still opens the customer list, and what you type is still there after a reload. Chrome keeps each double-clicked file in its own storage, so **Send to CRM** from a double-clicked calculator cannot see that list. The button still works: it opens the CRM with the estimate ready to file onto a customer. A local server, or GitHub Pages, lets you pick the customer without leaving the calculator.

## CRM

The list is prospects and customers together. Open a record to edit it. Changes save on their own.

Every record has:

- **Prospect status:** New, Contacted, Meeting Set, Proposal Sent, Lost
- **Qualified:** Yes or No
- **Converted to customer:** Yes or No
- **Estimate delivered:** Yes or No, and the date it was delivered
- **Contact:** company, contact name, title, phone, email
- **Property:** job address, city, state, ZIP, building type, approximate roof size, lead source, next follow-up
- **Notes:** each note keeps the date and time it was added
- **Estimates:** price, roof size in squares, system, and date, with a details view for the material lines

Three Sampleville records are included the first time you open the CRM so the screens are not empty. They are fake. Delete them when you add real customers.

### Send an estimate from the GAF calculator

1. Finish the takeoff on the GAF EverGuard TPO page.
2. Click **Send to CRM**.
3. Pick a customer, or type a new company (the customer name and job address from the estimate are filled in when you create one).
4. Open that customer. The estimate is already there: total price, squares, system, and date.

Sending also sets **Estimate delivered** to Yes and puts today's date on it. If the prospect was New, Contacted, or Meeting Set, the status moves to Proposal Sent. A Lost record stays Lost.

The calculator's quantities and prices are unchanged. Send to CRM only reads the finished estimate.

### Backup and moving to another computer

- **Export JSON** is the full backup, including notes and estimates. Use this to move the list or to keep a copy.
- **Export CSV** opens in Excel or another spreadsheet. Notes and estimates travel in their own columns, so importing that file brings them back.
- **Import** asks whether to replace the list (a restore) or add the file's customers to the ones you already have.
- **Import quote request** turns one emailed quote form into a new prospect. Paste the message, or paste JSON with the same field names. The record starts as New.

## Request a quote

[quote/index.html](quote/index.html) is the public page for a QR code. It asks for a name, an optional company, phone, email, the property, and what they need. After a successful send, the page shows a thank-you message.

There is no server. The form posts to [FormSubmit](https://formsubmit.co), which emails the request. The inbox address is in one comment at the top of the form in `quote/index.html`.

The live address is [https://atlien404.github.io/git-practice/quote/](https://atlien404.github.io/git-practice/quote/). Links on the page are relative, so they keep working in that folder.

The QR code for that address is [quote/qr-code.png](quote/qr-code.png). It uses high error correction. [quote/qr.html](quote/qr.html) is a print sheet with the code large and the caption "Scan to request a roofing quote."

FormSubmit sends a one-time activation email to that inbox the first time someone submits the form. The request is not delivered until that activation email is opened and confirmed. Later requests go through on their own. The form uses FormSubmit's captcha and a hidden honeypot field so junk submissions are less likely to arrive.

To preview the thank-you message without sending, open [quote/index.html?sent=1](quote/index.html?sent=1).

## Hooking up the Atlas estimator later

The shingle calculator is not connected yet. `crm/crm-store.js` is the shared piece. An estimate looks like this:

```json
{
  "source": "atlas-pinnacle-pristine",
  "sourceLabel": "Atlas Pinnacle Pristine",
  "estimateDate": "2026-12-13",
  "projectName": "Sample residence",
  "customerName": "Pat Example",
  "address": "4100 Demo Dock Road",
  "total": 12214.29,
  "roofSquares": 30,
  "roofSqFt": 3000,
  "pricePerSquare": 407.14,
  "system": "Atlas Pinnacle Pristine",
  "lines": [{ "section": "Materials", "name": "Pinnacle Pristine", "qty": 106, "unit": "bundle" }]
}
```

Two ways to send it:

- On a local server or GitHub Pages, include `crm/crm-store.js` and call `RoofCrmStore.attachEstimate(db, customerId, estimate)` after the person picks a customer. That is what the GAF page does.
- From a double-clicked file, send the browser to `crm/index.html#handoff=` plus `RoofCrmStore.encodeHandoff(estimate)`. The CRM asks which customer gets the estimate.

`source` should stay a short id. `sourceLabel` is what shows on the record. The GAF page uses `gaf-everguard-tpo` and `GAF EverGuard TPO`.

## Roof tags test

The roof-tags-test folder is a separate static site for marking roof findings with NFC tags. It does not share pages, storage, or data with the estimators, the quote form, or the CRM. How to test it is written in the README file inside that folder.
