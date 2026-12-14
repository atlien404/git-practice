# Roof tags

A standalone page for marking roof findings with weatherproof NFC tags. The inspector creates a finding on the phone. The crew taps the tag, the finding opens in the browser, and they mark it fixed with an after photo. No app install and no account.

This folder is its own static site. It does not share pages, storage, or data with anything else in the repository.

There is no build step. The pages are plain HTML, CSS, and JavaScript. Map tiles come from OpenStreetMap. Nothing here calls a paid API or needs an API key.

## Open it

From the repository root:

```bash
python3 -m http.server
```

Then open `http://localhost:8000/roof-tags-test/`.

Service workers and GPS need `http://` or `https://`. Opening the HTML file directly will not install the offline copy and will not write NFC tags.

Load the site once while you still have a connection, before the inspection. After that first load, the pages open offline. Map tiles for a new area still need a connection the first time you view them. Tiles you already panned across are kept for later (a small cache of tiles this phone actually requested).

## What is stored on the tag

Each finding gets a 6-character id and a link shaped like:

`…/roof-tags-test/f.html#v=1&i=…&j=…&t=…&y=…&la=…&ln=…`

The tag carries the finding id, the job id and name, the title, the repair type, and the latitude and longitude. Notes are added to that same link when the finished tag still fits an NTAG215 (504 bytes of user memory, with the write screen treating 490 bytes as the comfortable line). Photos are never put in the link. The write screen shows the byte count before you write.

NTAG216 has 888 bytes and will hold a link that is too long for an NTAG215. The screen says which tag the link fits.

## Inspector

1. **New job.** Name and street address. The address stays on this phone. The tag carries the job name.
2. **Add finding.** Short title, repair type, notes, a before photo from the camera, and a GPS fix. The accuracy is shown in feet and meters. Phone GPS on a roof is often 10 to 30 ft off. Wider than 30 ft is called out so you can try again or type coordinates.
3. Open the finding. **Copy link**, the QR code, and **Write NFC tag** (Chrome on Android) use the short link.
4. **Print QR stickers** is the backup when a tag is not available.

On Android, in Chrome, tap **Write NFC tag** and hold the tag against the back of the phone.

On iPhone, this page cannot write a tag. Copy the link or scan the QR, then write it with the free NFC Tools app: Write, add a URL record, paste the link, hold the top of the phone on the tag. An iPhone still opens a finished tag in the browser when someone taps it.

A link copied from `localhost` only opens on that computer. Under **Data**, save the public folder address (it should end with `roof-tags-test/`) before writing tags from a computer preview. On the public site, leave that field empty and the link uses the address in the browser.

## Crew

Open `f.html` from the tag, the QR, or the copied link.

The page shows the title, repair type, job, notes (when they were stored on the tag or already exist on this phone), and the GPS point. **Navigate** opens Apple Maps on an iPhone and Google Maps on other phones.

**Mark fixed** asks for the crew name, an after photo, and records the time. The result stays on that phone. **Share close-out** uses the system share sheet when the phone has one. **Copy close-out link** and **Download JSON** are always there. The JSON file is the one that includes the after photo. The link marks the finding fixed without the photo.

On the inspector phone, open **Data** and import the file or paste the close-out. That finding turns fixed and the map pin turns green. A fix wins over an open copy of the same id.

## Map

**Map** draws every finding that has coordinates. Open pins are red. Fixed pins are green. Filter by open, fixed, or job. The list under the map is the same set, so the colors are not the only way to tell status. Pins use Leaflet with OpenStreetMap tiles. Both are stored in this folder (`lib/leaflet` and `lib/qrcode.js`), so the pages do not load a script from a CDN.

## Data on the phone

Jobs, findings, and photos are in IndexedDB (`roof-tags`). If IndexedDB is blocked, the same data falls back to localStorage under `roofTags.db.v1`. The crew name and the optional public link are small localStorage values (`roofTags.crewName`, `roofTags.publicBase`).

**Export backup** downloads one JSON file, photos included. **Import file** can add that backup to this phone or replace this phone. A close-out JSON or the pasted close-out text marks one finding fixed.

Photos are resized on the phone (longest side 1280 pixels, JPEG) before they are saved.

Erase this phone deletes the local copy only.

## Offline

`sw.js` is a service worker whose scope is this folder and nothing above it. The first successful load caches the HTML, CSS, JavaScript, icons, Leaflet, and the QR library. Later loads use that copy when the network is down.

## Test on Android

Use Chrome. Web NFC (`NDEFReader`) is the write path, and it needs the https site (or `localhost` while you are trying the flow on one computer).

1. Open the public site over https. Allow location when you add a finding.
2. Create a job and a finding. Take the before photo. Confirm the accuracy line and that the tag size says it fits an NTAG215.
3. Open the finding and tap **Write NFC tag**. Hold an NTAG215 (or NTAG216) to the back of the phone until the page confirms the write.
4. With a second phone, tap the tag. The finding opens in the browser. No install step.
5. Enter a crew name, take the after photo, tap **Mark fixed**, then share or download the close-out.
6. On the inspector phone, **Data → Import file** (or paste the close-out). The finding shows Fixed and the map pin is green.
7. Turn on airplane mode and reload. The jobs and the finding page still open. A map area you have not viewed yet stays blank until you are online again.

## Test on iPhone

Use Safari. The public site must be https for the service worker and for camera and location prompts.

1. Open the public site. Create a job and a finding the same way as on Android. Allow location and the camera.
2. On the finding, tap **Copy link**. The QR code is on the same screen.
3. Write the tag in the free NFC Tools app: Write, add a URL record, paste the link, hold the top of the iPhone on the tag.
4. Tap the tag with an iPhone. The system opens the link in the browser.
5. Or skip the tag and use **Print QR stickers**. Scan a sticker with the camera.
6. Mark the finding fixed, then share the close-out or download the JSON and AirDrop or email it to the inspector phone.
7. Import that file under **Data** on the inspector phone.
8. After one online load, airplane mode still opens the saved pages.

A computer can preview the layout at the local address above. GPS can be typed in when the computer has no fix. NFC writes still have to happen on an Android phone in Chrome, or from an iPhone through NFC Tools.

## Known limits

- An iPhone can read an NFC link natively. Tapping the tag opens the browser. An iPhone cannot write NFC tags from the browser. Web NFC is Chrome on Android. On iPhone, write the link with the free NFC Tools app, or print the QR stickers.
- Phone GPS on a roof is about 10 to 30 ft. The accuracy line is the phone's report for that fix, not a surveyed mark. A metal deck or a tall parapet can make it worse. Type coordinates when the fix is not good enough.
- The tag does not hold the photos. Before and after pictures stay on the phone that took them until you export a backup or a close-out JSON. Notes are on the tag only when they still fit an NTAG215. Otherwise they stay on the inspector phone.
- There is no shared server. The inspector map does not update by itself when the crew marks a finding on a different phone. Import the close-out (share sheet, copied text, or JSON) to turn the pin green. The same phone updates immediately because both pages use one local database.
- OpenStreetMap tiles need a network the first time you view an area. The app shell works offline after the first load. The worker does not try to download the whole map.
- NTAG215 user memory is 504 bytes. A very long job name plus a very long title of non-ASCII text can pass that. The write screen shows the size and blocks a write that fits neither an NTAG215 nor an NTAG216.

## GitHub Pages

Pages for this repository publishes the `main` branch from the repository root (`/`). The site root is:

https://atlien404.github.io/git-practice/

After this folder is on `main`, this app is at:

https://atlien404.github.io/git-practice/roof-tags-test/

The finding links are:

https://atlien404.github.io/git-practice/roof-tags-test/f.html#…

No Pages setting has to change for that path. Write tags from the public address so the crew's phone can open them.

## A shared backend later

Do not add one in this folder yet. The screens call `RoofTags.store` only. They never open IndexedDB themselves.

`RoofTags.store.setRemote(adapter)` accepts an object with:

- `pull()` → `{ jobs, findings }` in the same shape as an export file
- `push(kind, record)` after each local save. `kind` is `job`, `finding`, `delete-job`, `delete-finding`, or `clear`

`init()` loads the device copy, then merges `pull()` when a remote is set. `applyCloseout()` is the rule to keep: a fixed record wins over an open record with the same id, including when the open copy was edited later.

What that takes with a hosted database such as Supabase:

1. Two tables, `jobs` and `findings`, with the fields in the export file. `jobs`: `id`, `name`, `address`, `createdAt`, `updatedAt`. `findings`: `id`, `jobId`, `jobName`, `title`, `type`, `notes`, `lat`, `lng`, `accuracyM`, `beforePhoto`, `status`, `createdAt`, `updatedAt`, `fixedAt`, `fixedBy`, `fixedNote`, `afterPhoto`.
2. A file bucket for photos. Store the file URL in `beforePhoto` and `afterPhoto`. The NFC link stays the short hash. Photos still do not go on the tag.
3. A small `js/remote.js` that implements `pull` and `push` with the project's anon key, and a call to `RoofTags.store.setRemote(...)` before `init()` in `inspector.js` and `crew.js`.
4. Row policies so the anon key in the static page can only read and write the intended rows. A service-role key does not belong in this folder.
5. A live subscription if the map should update without an import. The close-out share can stay as the offline path for a roof with no signal.
6. Leave the service worker on the app shell. Sync requests stay network-only.

Until that exists, export, import, and the close-out file are the way to move findings between phones.

## Files

- `index.html` — jobs, findings, map, export and import
- `f.html` — the short link the tag opens
- `stickers.html` — printable QR sheet
- `sw.js` — offline cache, scoped to this folder
- `js/codec.js` — the short link format and the NTAG byte count
- `js/store.js` — device database and the remote hook
- `js/nfc.js` — Web NFC write
- `js/inspector.js`, `js/crew.js`, `js/stickers.js` — the three screens
- `lib/leaflet/` — Leaflet 1.9.4 (BSD-2-Clause)
- `lib/qrcode.js` — QR Code Generator for JavaScript, Kazuhiko Arase (MIT)

## Repair type codes

`p` puncture, `s` open seam, `f` flashing, `d` drain, `m` membrane, `b` blister, `c` curb, `e` edge metal, `w` ponding, `k` pitch pocket, `o` other.
