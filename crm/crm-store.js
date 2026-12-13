/* Commercial roofing CRM storage.
   Shared by crm/index.html and the estimators. Same localStorage key on one
   origin (a local web server or GitHub Pages). Opening the HTML files with
   file:// keeps a separate store per file; use the #handoff= link instead.

   Atlas (or any later estimator) can attach an estimate in either way:

   1. Include this script and call RoofCrmStore.attachEstimate(db, customerId, estimate)
      after the person picks a customer. Same shape as below.

   2. Send them to the CRM with the estimate in the link:
      crm/index.html#handoff= + RoofCrmStore.encodeHandoff(estimate)

   Estimate object (extra fields are kept):
   {
     source: "gaf-everguard-tpo" | "atlas-pinnacle-pristine" | string,
     sourceLabel: "GAF EverGuard TPO",
     estimateDate: "YYYY-MM-DD",
     projectName, customerName, address, preparedBy, membraneColor,
     total, roofSquares, roofSqFt, pricePerSquare,
     system, product, attachment, warrantyLabel, insulation,
     materials, matTax, laborTotal, warrantyFee, cost, marginPct, markup,
     lines: [{ section, name, qty, unit, ext }]
   }
*/
(function (global) {
  "use strict";

  var KEY = "roofCrm.v1";
  var VERSION = 1;
  var STATUSES = ["New", "Contacted", "Meeting Set", "Proposal Sent", "Lost"];

  function nowIso() { return new Date().toISOString(); }

  function today(d) {
    d = d || new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function uid() {
    if (global.crypto && typeof global.crypto.randomUUID === "function") return global.crypto.randomUUID();
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function defaults() {
    return {
      company: "",
      contactName: "",
      title: "",
      phone: "",
      email: "",
      address: "",
      city: "",
      state: "",
      zip: "",
      buildingType: "",
      roofSquares: "",
      leadSource: "",
      nextFollowUp: "",
      prospectStatus: "New",
      qualified: "No",
      converted: "No",
      estimateDelivered: "No",
      estimateDeliveredDate: "",
      notes: [],
      estimates: []
    };
  }

  function blankCustomer(partial) {
    var c = defaults();
    c.id = uid();
    c.createdAt = nowIso();
    c.updatedAt = c.createdAt;
    if (partial) {
      Object.keys(partial).forEach(function (k) {
        if (partial[k] !== undefined && partial[k] !== null) c[k] = partial[k];
      });
    }
    if (!Array.isArray(c.notes)) c.notes = [];
    if (!Array.isArray(c.estimates)) c.estimates = [];
    return normalizeCustomer(c);
  }

  function normalizeCustomer(c) {
    c = c || {};
    var base = defaults();
    Object.keys(base).forEach(function (k) {
      if (c[k] === undefined || c[k] === null) c[k] = base[k];
    });
    if (!c.id) c.id = uid();
    if (STATUSES.indexOf(c.prospectStatus) < 0) c.prospectStatus = "New";
    c.qualified = c.qualified === "Yes" ? "Yes" : "No";
    c.converted = c.converted === "Yes" ? "Yes" : "No";
    c.estimateDelivered = c.estimateDelivered === "Yes" ? "Yes" : "No";
    if (c.estimateDelivered !== "Yes") c.estimateDeliveredDate = c.estimateDeliveredDate || "";
    if (!Array.isArray(c.notes)) c.notes = [];
    if (!Array.isArray(c.estimates)) c.estimates = [];
    c.notes = c.notes.filter(function (n) { return n && n.text; }).map(function (n) {
      return { id: n.id || uid(), text: String(n.text), createdAt: n.createdAt || nowIso() };
    });
    c.estimates = c.estimates.map(normalizeEstimate);
    if (!c.createdAt) c.createdAt = nowIso();
    if (!c.updatedAt) c.updatedAt = c.createdAt;
    c.company = String(c.company || "");
    c.contactName = String(c.contactName || "");
    c.title = String(c.title || "");
    c.phone = String(c.phone || "");
    c.email = String(c.email || "");
    c.address = String(c.address || "");
    c.city = String(c.city || "");
    c.state = String(c.state || "");
    c.zip = String(c.zip || "");
    c.buildingType = String(c.buildingType || "");
    c.roofSquares = c.roofSquares == null ? "" : String(c.roofSquares);
    c.leadSource = String(c.leadSource || "");
    c.nextFollowUp = String(c.nextFollowUp || "");
    c.estimateDeliveredDate = String(c.estimateDeliveredDate || "");
    return c;
  }

  function normalizeEstimate(est) {
    var src = est || {};
    var out = {};
    Object.keys(src).forEach(function (k) { out[k] = src[k]; });
    out.id = out.id || uid();
    out.sentAt = out.sentAt || nowIso();
    out.source = out.source || "unknown";
    out.sourceLabel = out.sourceLabel || "Estimate";
    out.estimateDate = out.estimateDate || "";
    out.projectName = out.projectName || "";
    out.customerName = out.customerName || "";
    out.address = out.address || "";
    out.preparedBy = out.preparedBy || "";
    out.system = out.system || "";
    out.total = Number(out.total) || 0;
    out.roofSquares = Number(out.roofSquares) || 0;
    out.roofSqFt = Number(out.roofSqFt) || 0;
    out.pricePerSquare = Number(out.pricePerSquare) || 0;
    if (!Array.isArray(out.lines)) out.lines = [];
    out.lines = out.lines.map(function (ln) {
      ln = ln || {};
      return {
        section: ln.section || "",
        name: ln.name || "",
        qty: Number(ln.qty) || 0,
        unit: ln.unit || "",
        ext: Number(ln.ext) || 0
      };
    });
    return out;
  }

  function emptyDb() {
    return { version: VERSION, customers: [], hideSampleBanner: false };
  }

  function daysAgoIso(n) {
    var d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(15, 0, 0, 0);
    return d.toISOString();
  }

  function seedCustomers() {
    var follow = today(new Date(Date.now() + 86400000));
    return [
      normalizeCustomer({
        id: "sample-lakeside",
        company: "Lakeside Storage Co.",
        contactName: "Pat Example",
        title: "Facilities Manager",
        phone: "(555) 010-0142",
        email: "pat.example@lakeside-storage.example",
        address: "4100 Demo Dock Road",
        city: "Sampleville",
        state: "GA",
        zip: "00000",
        buildingType: "Warehouse",
        roofSquares: "200",
        leadSource: "Referral",
        nextFollowUp: follow,
        prospectStatus: "Meeting Set",
        qualified: "Yes",
        converted: "No",
        estimateDelivered: "No",
        estimateDeliveredDate: "",
        createdAt: daysAgoIso(12),
        updatedAt: daysAgoIso(1),
        notes: [{
          id: "sample-note-lakeside",
          text: "Walked the roof with Pat. Two old built-up layers and soft insulation near the north drains. This record is sample data.",
          createdAt: daysAgoIso(1)
        }],
        estimates: []
      }),
      normalizeCustomer({
        id: "sample-harborview",
        company: "Harborview Retail LLC",
        contactName: "Jordan Sample",
        title: "Property Manager",
        phone: "(555) 010-0198",
        email: "jordan.sample@harborview-retail.example",
        address: "88 Placeholder Avenue",
        city: "Sampleville",
        state: "GA",
        zip: "00000",
        buildingType: "Retail",
        roofSquares: "40",
        leadSource: "Property manager",
        nextFollowUp: "",
        prospectStatus: "Contacted",
        qualified: "No",
        converted: "No",
        estimateDelivered: "No",
        createdAt: daysAgoIso(6),
        updatedAt: daysAgoIso(4),
        notes: [{
          id: "sample-note-harborview",
          text: "Left a voicemail. Asked for a roof plan before the site visit. This record is sample data.",
          createdAt: daysAgoIso(4)
        }],
        estimates: []
      }),
      normalizeCustomer({
        id: "sample-northwind",
        company: "Northwind Manufacturing",
        contactName: "Casey Placeholder",
        title: "Plant Engineer",
        phone: "(555) 010-0177",
        email: "casey.placeholder@northwind-mfg.example",
        address: "15 Fictional Industrial Parkway",
        city: "Sampleville",
        state: "GA",
        zip: "00000",
        buildingType: "Manufacturing",
        roofSquares: "180",
        leadSource: "Drive-by",
        nextFollowUp: "",
        prospectStatus: "New",
        qualified: "No",
        converted: "No",
        estimateDelivered: "No",
        createdAt: daysAgoIso(2),
        updatedAt: daysAgoIso(2),
        notes: [],
        estimates: []
      })
    ];
  }

  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var db = JSON.parse(raw);
      if (!db || !Array.isArray(db.customers)) return emptyDb();
      db.version = VERSION;
      db.hideSampleBanner = !!db.hideSampleBanner;
      db.customers = db.customers.map(normalizeCustomer);
      return db;
    } catch (e) {
      return emptyDb();
    }
  }

  function save(db) {
    db.version = VERSION;
    if (!Array.isArray(db.customers)) db.customers = [];
    localStorage.setItem(KEY, JSON.stringify(db));
    return db;
  }

  function ensure() {
    var db = load();
    if (db) return db;
    db = emptyDb();
    db.customers = seedCustomers();
    return save(db);
  }

  function find(db, id) {
    for (var i = 0; i < db.customers.length; i++) {
      if (db.customers[i].id === id) return db.customers[i];
    }
    return null;
  }

  function touch(c) { c.updatedAt = nowIso(); return c; }

  function addNote(db, customerId, text) {
    var c = find(db, customerId);
    if (!c) return null;
    text = String(text || "").replace(/^\s+|\s+$/g, "");
    if (!text) return null;
    c.notes.unshift({ id: uid(), text: text, createdAt: nowIso() });
    touch(c);
    save(db);
    return c;
  }

  function deleteNote(db, customerId, noteId) {
    var c = find(db, customerId);
    if (!c) return null;
    c.notes = c.notes.filter(function (n) { return n.id !== noteId; });
    touch(c);
    save(db);
    return c;
  }

  function attachEstimate(db, customerId, estimate) {
    var c = find(db, customerId);
    if (!c) return null;
    var est = normalizeEstimate(estimate);
    c.estimates.unshift(est);
    c.estimateDelivered = "Yes";
    c.estimateDeliveredDate = today();
    if (c.prospectStatus === "New" || c.prospectStatus === "Contacted" || c.prospectStatus === "Meeting Set") {
      c.prospectStatus = "Proposal Sent";
    }
    if (!c.address && est.address) c.address = est.address;
    touch(c);
    save(db);
    return c;
  }

  function removeEstimate(db, customerId, estimateId) {
    var c = find(db, customerId);
    if (!c) return null;
    c.estimates = c.estimates.filter(function (e) { return e.id !== estimateId; });
    touch(c);
    save(db);
    return c;
  }

  function deleteCustomer(db, customerId) {
    db.customers = db.customers.filter(function (c) { return c.id !== customerId; });
    save(db);
    return db;
  }

  function encodeHandoff(estimate) {
    var json = JSON.stringify(normalizeEstimate(estimate));
    var b64 = btoa(unescape(encodeURIComponent(json)));
    return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodeHandoff(token) {
    var s = String(token || "").replace(/-/g, "+").replace(/_/g, "/");
    while (s.length % 4) s += "=";
    var json = decodeURIComponent(escape(atob(s)));
    return normalizeEstimate(JSON.parse(json));
  }

  var CSV_COLUMNS = [
    "id", "company", "contactName", "title", "phone", "email",
    "address", "city", "state", "zip", "buildingType", "roofSquares", "leadSource", "nextFollowUp",
    "prospectStatus", "qualified", "converted", "estimateDelivered", "estimateDeliveredDate",
    "createdAt", "updatedAt", "notes", "estimates"
  ];

  function csvEscape(value) {
    var s = value == null ? "" : String(value);
    if (/^[=+\-@]/.test(s)) s = "'" + s;
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function undoFormulaGuard(s) {
    s = s == null ? "" : String(s);
    if (s.length > 1 && s.charAt(0) === "'" && /^[=+\-@]/.test(s.charAt(1))) return s.slice(1);
    return s;
  }

  function exportCsv(db) {
    var lines = [CSV_COLUMNS.join(",")];
    db.customers.forEach(function (c) {
      var row = CSV_COLUMNS.map(function (col) {
        if (col === "notes") return csvEscape(JSON.stringify(c.notes || []));
        if (col === "estimates") return csvEscape(JSON.stringify(c.estimates || []));
        return csvEscape(c[col]);
      });
      lines.push(row.join(","));
    });
    return "\uFEFF" + lines.join("\r\n") + "\r\n";
  }

  function exportJson(db) {
    return JSON.stringify({ version: VERSION, exportedAt: nowIso(), customers: db.customers }, null, 2);
  }

  function parseCsv(text) {
    var rows = [];
    var row = [];
    var cur = "";
    var inQ = false;
    text = String(text || "").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    if (text.charAt(text.length - 1) === "\n") text = text.slice(0, -1);
    for (var i = 0; i < text.length; i++) {
      var ch = text.charAt(i);
      if (inQ) {
        if (ch === '"') {
          if (text.charAt(i + 1) === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === ",") { row.push(cur); cur = ""; }
      else if (ch === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else cur += ch;
    }
    if (cur.length || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function customersFromCsv(text) {
    var rows = parseCsv(text);
    if (!rows.length) throw new Error("That file is empty.");
    var header = rows[0].map(function (h) { return String(h || "").replace(/^\s+|\s+$/g, ""); });
    var idx = {};
    header.forEach(function (h, i) { idx[h] = i; });
    if (idx.company === undefined && idx.contactName === undefined) {
      throw new Error("That CSV does not look like a CRM export. It needs a company column.");
    }
    var list = [];
    for (var r = 1; r < rows.length; r++) {
      var cells = rows[r];
      if (!cells.length || (cells.length === 1 && !cells[0])) continue;
      function cell(name) {
        if (idx[name] === undefined) return "";
        return undoFormulaGuard(cells[idx[name]] == null ? "" : cells[idx[name]]);
      }
      var notes = [];
      var estimates = [];
      if (cell("notes")) notes = JSON.parse(cell("notes"));
      if (cell("estimates")) estimates = JSON.parse(cell("estimates"));
      if (!Array.isArray(notes) || !Array.isArray(estimates)) throw new Error("Notes or estimates in row " + (r + 1) + " are not a list.");
      list.push(normalizeCustomer({
        id: cell("id") || uid(),
        company: cell("company"),
        contactName: cell("contactName"),
        title: cell("title"),
        phone: cell("phone"),
        email: cell("email"),
        address: cell("address"),
        city: cell("city"),
        state: cell("state"),
        zip: cell("zip"),
        buildingType: cell("buildingType"),
        roofSquares: cell("roofSquares"),
        leadSource: cell("leadSource"),
        nextFollowUp: cell("nextFollowUp"),
        prospectStatus: cell("prospectStatus") || "New",
        qualified: cell("qualified") || "No",
        converted: cell("converted") || "No",
        estimateDelivered: cell("estimateDelivered") || "No",
        estimateDeliveredDate: cell("estimateDeliveredDate"),
        createdAt: cell("createdAt") || nowIso(),
        updatedAt: cell("updatedAt") || nowIso(),
        notes: notes,
        estimates: estimates
      }));
    }
    return list;
  }

  function customersFromJson(text) {
    var data = JSON.parse(text);
    var list = Array.isArray(data) ? data : data && data.customers;
    if (!Array.isArray(list)) throw new Error("That JSON file does not contain a customers list.");
    return list.map(function (c) { return normalizeCustomer(c); });
  }

  function readIncoming(text) {
    text = String(text || "").replace(/^\uFEFF/, "").replace(/^\s+/, "");
    if (!text) throw new Error("That file is empty.");
    if (text.charAt(0) === "{" || text.charAt(0) === "[") return customersFromJson(text);
    return customersFromCsv(text);
  }

  function preview(text) {
    try {
      var incoming = readIncoming(text);
      return { ok: true, count: incoming.length };
    } catch (e) {
      return { ok: false, error: e.message || "That file could not be read." };
    }
  }

  function importText(db, text, mode) {
    var incoming;
    try { incoming = readIncoming(text); }
    catch (e) { return { ok: false, error: e.message || "That file could not be read." }; }
    if (!incoming.length && mode !== "replace") return { ok: false, error: "No customers were found in that file." };
    if (mode === "replace") {
      db.customers = incoming;
    } else {
      var seen = {};
      db.customers.forEach(function (c) { seen[c.id] = true; });
      incoming.forEach(function (c) {
        if (seen[c.id]) c.id = uid();
        seen[c.id] = true;
        db.customers.push(c);
      });
    }
    save(db);
    return { ok: true, count: incoming.length, db: db };
  }

  function isBlankCustomer(c) {
    if (!c) return false;
    if (c.company || c.contactName || c.title || c.phone || c.email || c.address || c.city || c.state || c.zip) return false;
    if (c.buildingType || c.roofSquares || c.leadSource || c.nextFollowUp) return false;
    if (c.notes.length || c.estimates.length) return false;
    if (c.prospectStatus !== "New" || c.qualified !== "No" || c.converted !== "No" || c.estimateDelivered !== "No") return false;
    return true;
  }

  global.RoofCrmStore = {
    KEY: KEY,
    VERSION: VERSION,
    STATUSES: STATUSES,
    load: load,
    save: save,
    ensure: ensure,
    find: find,
    blankCustomer: blankCustomer,
    normalizeCustomer: normalizeCustomer,
    normalizeEstimate: normalizeEstimate,
    addNote: addNote,
    deleteNote: deleteNote,
    attachEstimate: attachEstimate,
    removeEstimate: removeEstimate,
    deleteCustomer: deleteCustomer,
    encodeHandoff: encodeHandoff,
    decodeHandoff: decodeHandoff,
    exportCsv: exportCsv,
    exportJson: exportJson,
    preview: preview,
    importText: importText,
    isBlankCustomer: isBlankCustomer,
    today: today
  };
})(typeof window !== "undefined" ? window : global);
