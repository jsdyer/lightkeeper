# Lightkeeper

<!-- coolcode:guide -->
Compare Peggy’s Cove Wharf in 2009 and August 2023. The printed signal changed from steady green to a green flash every three seconds. Check the page in each Coast Guard edition.

Compare Peggy’s Point with Peggy’s Cove Wharf on one clock. In 15 seconds three red flashes start at the Point and five green ones at the wharf. Drag the time marker to check both lights. Open Tide & Dark from the Point to plan a photograph using the same coordinates. Halifax supplies the regional tide reference.

Tap a light pattern or enter 1, 2. The wharf shares its first flash and dark interval with longer cycles. Add 1, 8 and look for Black Rock.

Compare Coast Guard fees for a foreign cruise ship on two coasts. Add visits to see when the next arrival adds nothing to the bill. Search a published identifier as LL881 or LL 881 to find Henry Island in the Atlantic volume. Open a light profile by Coast Guard section to read its signal and compare the closest lights. At Peggy’s Point, the five-second cycle has 1.5 seconds of red light and 3.5 seconds of darkness. Open its player or map with the light already selected. Follow a published position to OpenStreetMap or share a link that restores both lights in a comparison.
<!-- /coolcode:guide -->

[Open Lightkeeper](https://coolcode.ca/lightkeeper/) · [CoolCode catalogue](https://coolcode.ca/)

Find Canadian light stations and buoys by name, light number, colour or area. Choose a record on the map or in the directory to read its published character, compare neighbouring signals, and share its permalink. Identify mode offers three signals with distinct light characteristics. Playback begins on request. The timeline stays readable while paused.

Use **Coastal stops** to jump to six examples, or narrow the directory by coast and light colour. Type a name or an exact number like `LL 881`, then use the arrow keys and Enter to choose a suggestion. Search results include the chart area and list number to help distinguish namesakes. **Fit results** returns the map to the filtered set.

## Read two rhythms together

[Compare both Peggy’s Cove lights](https://coolcode.ca/lightkeeper/#light=atl-487&view=compare&compare=atl-486). Each row starts at the beginning of a lit interval. The clock counts flash starts from zero up to, excluding, the end time. Only continuous lights, published interval sequences matching the period, and equal isophase intervals qualify. Other records retain their separate labelled illustrations or official notation. The two clocks are aligned for learning and cannot establish synchronization or navigation timing.

[Compare Peggy’s Point with Chatham Point](https://coolcode.ca/lightkeeper/#light=atl-487&view=compare&compare=pac-518). In this edition the Atlantic red light and Pacific green light both show 1.5 seconds of light and 3.5 of darkness. **Play clock** advances once through the selected time window. Drag the slider to stop at a particular instant. **Copy link** includes both identifiers.

For lights with exact cycles the comparison shows the number of other lights with the same period and ordered intervals, regardless of colour, plus the most distant match. The menu keeps the six nearest lights first and adds up to ten distant matches. Distances are approximate great-circle distances. Fixed lights, multiple colours and approximate intervals do not qualify for timing matches.

## Tap a pattern

[Tap a coastal light rhythm](https://coolcode.ca/lightkeeper/tap/) or enter intervals in seconds. A tap starts timing at the beginning of a flash. Tap at every change from lit to dark or dark to lit. Stop discards the unfinished interval. The page pauses capture if hidden and stores nothing. You can share the finished sequence and allowance in a URL fragment.

The 5 December 2026 archive contains 1,430 eligible lights in 81 timing groups. The exercise accepts only complete published intervals and equal isophase intervals for a single colour. It checks that each cycle adds to the listed period and excludes approximate illustrations. Grouped rhythms can start on any flash. Every completed interval must match within the selected allowance, including across repeats. Results group identical timings, show a complete cycle from the closest start and include all possible next durations. Timing alone cannot identify a light. Never use this exercise for navigation.

Try [1 second lit and 2 dark](https://coolcode.ca/lightkeeper/tap/#t=1,2&m=0). In that snapshot 38 lights share the timing across three rhythms. Another one-second flash still fits all three. A dark interval of eight seconds narrows this to [Black Rock](https://coolcode.ca/lightkeeper/tap/#t=1,2,1,8&m=0). In contrast, [Peggy’s Point and Chatham Point](https://coolcode.ca/lightkeeper/tap/#t=1.5,3.5&m=0) have identical timing on opposite coasts.

## Compare Atlantic editions

[Peggy’s Cove Wharf, Atlantic LL 486](https://coolcode.ca/lightkeeper/history/#ll=486) appeared as a fixed green light in the 2009 scan (PDF p. 68). The August 2023 edition (p. 82) lists a green flash every three seconds. The gap does not reveal the date of a physical change. [Sambro, LL 507](https://coolcode.ca/lightkeeper/history/#ll=507) kept the same indexed characteristics across those two listings. For adjacent publications compare [Mars Rock in December 2024 and January 2025](https://coolcode.ca/lightkeeper/history/#ll=523&from=2024-12&to=2025-01).

Search any indexed name, exact list number or international identifier. Use the filters to find differing descriptions, signals or measurements. Each dated entry links to its PDF and identifies its correction date. The CSV includes all 33 editions for one list number with gaps marked. Share links use a fragment with only the list number and selected editions. Filtering, comparison and export run locally. Never use this historical archive for navigation.

### Coverage and provenance

The [Government of Canada Publications catalogue, D16-8E-PDF](https://www.publications.gc.ca/site/eng/9.507432/publication.html) listed 33 English Atlantic PDFs at retrieval on December 18, 2026. This separate historical extract carries the Canadian Coast Guard Open Information Licence and its attribution. The twice-monthly NOTMAR refresh leaves it unchanged. The display dates are catalogue editions. A PDF can repeat an earlier section correction, and neither date establishes when a change took effect.

- The 2001 and 2013 files contain 19 and 21 pages of front matter respectively. Neither contains station tables. No interpolation fills the intervening years.
- The 2009 scan was corrected through May. Thirteen rows were transcribed and checked visually on the numbered PDF pages in `scripts/import_history.py`. Other scan rows remain outside this selection. OCR errors in the scan can change letters and numbers.
- The 30 monthly PDF editions run from August 2023 through January 2026. They contribute 89,683 readable rows. Together with the scan selection there are 89,696 observations under 3,509 different Atlantic numbers. Repeated observations describe successive editions, never counts of stations in service.
- Extraction uses the two printed table layouts. It keeps rows with a readable name and a simple, single-colour characteristic, omitting shared name cells, missing or composite signals and repeated numbers within an edition. For example LL 110 appears twice in January 2026 on PDF p. 35. The table redesign allowed more entries to be read in that edition. Do not infer establishment, closure, discontinuation or physical alterations from these differences. Missing heights and ranges stay blank.
- Names preserve printed wording where readable, with line breaks folded and RACON details excluded. Formatting and revised terminology can appear among differences. The exact Atlantic number is a lookup key. It does not establish continuous identity. Links to the separate NOTMAR snapshot require the same number exactly once there, a January 2026 observation and a matching name after punctuation and case normalization.

The [JSON](https://coolcode.ca/lightkeeper/history/atlantic.json) lists editions in chronological order with source URLs, catalogue dates, PDF sizes in pages, document hashes, original column-guide page numbers, page corrections and automated omission counts. The [January 2026 dictionary](https://publications.gc.ca/collections/collection_2026/mpo-dfo/Fs151-9-2026-1-eng.pdf#page=14) explains columns 1–8 on PDF pages 14–17. For each entry in `lights`, an array of versions holds the distinct descriptions. A version’s `pages[i]` is its 1-based PDF page in `editions[i]`. A null page means that version has no indexed observation there. At most one version per list number and edition may have a page. The section correction is `editions[i].corrections[page]`. Times are seconds, focal height metres and nominal range nautical miles.

### Reproduce the history extract

Download the files listed in `scripts/history-sources.json` into a directory outside the repository, retaining the published filenames. On an archive introduction page choose “Continue to publication”. Install PyMuPDF locally for this import only and Poppler for the independent check. The offline build and ordinary refresh need neither.

```sh
python3 -m pip install PyMuPDF==1.26.6
python3 scripts/import_history.py /path/to/atlantic-pdfs --check
python3 scripts/check_history_rows.py /path/to/atlantic-pdfs
```

Omit `--check` on the first command that runs the importer to reproduce the reviewed JSON. It verifies each source against the manifest and validates the aggregate digest before replacement. The independent audit uses Poppler to locate the expected number and signal on each PDF page for the monthly rows. The 2009 comparison relies on visual transcription.

Before adding a reviewed edition, preserve earlier PDFs and page indexes, verify licence and attribution, record its URL, checksum, issue, page count and dictionary page, and review the PDF layout. Check new or ambiguous readings independently before updating the date, source manifest, expected period and digest in the scripts. Update the examples, counts, assumptions and tests together. Run the ordinary test suite, build and browser smoke checks before publishing the code and JSON. Keep source PDFs out of the repository.

## Play Harbour Lights

[Harbour Lights in Lightkeeper](https://coolcode.ca/lightkeeper/play/) opens the FunApps game inside this site. Each round compares the player’s flashes with a documented signal and links to the matching light profile and Coast Guard section. The game and its pinned signal deck are maintained in [FunApps](https://github.com/jsdyer/funapps-ca/tree/main/standalone-games/harbour-lights). The ordinary Lightkeeper build copies the play page offline. The browser contacts FunApps when a visitor opens that page.

## Data and interpretation

The first snapshot (November 18, 2026) indexes 6,494 positioned lights from all 66 sections of the Pacific, Atlantic, and Newfoundland and Labrador volumes of the [List of Lights, Buoys and Fog Signals](https://notmar.gc.ca/list-lights). This includes inland waters described by these volumes. The Arctic and Inland Waters volumes are outside the index. The original three volumes also contain unlit aids and rows without sufficient position or signal data. The app reports how many rows it omits. Browse by light number in each linked official section.

When source remarks give a complete sequence, the app displays the flash and eclipse durations. For example, the November 2026 snapshot lists a 1.5-second red flash and 3.5-second eclipse at Peggy's Point. The Point Atkinson entry lists two 0.25-second flashes in a five-second cycle. Isophase intervals are equal by definition. Schematic timelines are labelled, show the reported period, and illustrate the widths of the pulses when durations are absent. Complex and sector entries retain the source notation. Distances are approximate great-circle distances between published positions. Looking at a coast samples markers when more than 650 are in view; all matching records remain available in the directory. The point layer and station directory load independently of background tiles.

Use official current charts, publications, and notices for navigation. This independent educational application does not replace them.

## Marine navigation fees

[Compare 2026 cruise ship charges](https://coolcode.ca/lightkeeper/navigation-fees/). Both examples are independent. The East counts each Canadian port arrival, the West counts each entry into regional waters. All calls fall in one 30-day window within 2026, with no previous entries or chargeable arrivals. Shared links carry gross tonnage and count. Calculations run locally.

Review the linked Coast Guard schedule each January. The calculator labels expired years. The twice-monthly light refresh checks key amounts and the rate year and raises a workflow warning on change or retrieval failure. Separately verify conditions in the Gazette, update the source checks, rates, copy, examples, expiry, tests and linked quiz, then rebuild. The public page retains the dated edition until review.

## Published light profiles

[Browse Canadian light profiles](https://coolcode.ca/lightkeeper/records/) by official section and volume. Every retained light has a readable page, including buoy, sector and inland entries. Each profile identifies the list number, source correction month, snapshot retrieval date when known and available focal height and nominal range. The nearest two positions and the closest exact notation match link to other profiles and to the two selected records in the comparison view. The distances follow a great circle between published coordinates. Matching rhythm, colour and period alone does not establish identical flash widths or visibility.

Each profile links to its signal in a section chart. Counts include every positioned record retained from that source section, grouped by listed rhythm, colour and period when present. Open a bar to inspect the contributing names and list numbers. The alphabetical directory remains available below it. Profile timing strips use only positive alternating light and dark durations from the remarks that sum to one listed period. Gold indicates light of any colour.

Profiles keep the native volume and light identifier. A decimal point becomes `-d-` in a static URL, keeping `pac-387.2` reachable at `records/pac-387-d-2/`. Shared `#light=` links still work. The optional `view=map`, `view=signal` and `view=compare&compare=OTHER_ID` fields select the named view. Playback starts only after the visitor presses Play. The directory, profiles and nearby links also work without JavaScript.

`scripts/build.py` generates `records/` and `sitemap.xml` from `web/data/lights.json` on every offline build. The [native JSON download](https://coolcode.ca/lightkeeper/data/lights.json) includes the source sections, correction editions, positions, signal notation and recorded retrieval date. Both the normal release and validated refresh run that builder. The refresh workflow is scheduled for 09:31 UTC on the 5th and 20th of each month. A section correction month is the edition shown by NOTMAR for that section. The snapshot retrieval date records a separate event.

## Source licence

The dataset section identifies the Canadian Coast Guard as creator and publishes the licence link from the saved snapshot alongside the JSON download.

Contains information published by the Canadian Coast Guard and Department of Fisheries and Oceans licensed under the [Canadian Coast Guard Open Information Licence](https://www.canada.ca/en/canadian-coast-guard/corporate/publications/open-information-licence.html). This Information is available in its original format for free download on the [Canadian Coast Guard website](https://www.canada.ca/en/canadian-coast-guard.html) and the [Monthly Edition of the Notices to Mariners (NOTMAR) website](https://notmar.gc.ca/).

The light dataset carries this attribution in its metadata. Background map tiles are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright); Leaflet's licence is in web/vendor/LICENSE. Queries and exercise answers stay in the browser. Map tile requests go to OpenStreetMap.

## Build and refresh

The committed JSON supplies the offline build. The Python standard library and Node.js suffice for the build and model tests.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m http.server 8000 --directory dist
```

GitHub Actions exercises the built site in Chromium on desktop and mobile. Successful main builds publish dist to GitHub Pages; use the GitHub Actions source in repository Settings → Pages. Review the separate public-page and data retrieval dates in the Sources section. The catalogue can embed [the snapshot date badge](https://coolcode.ca/lightkeeper/data-date.svg).

The refresh workflow checks all volume sections twice monthly. To run the same update locally, install the parser with `python3 -m pip install -r scripts/requirements.txt`, then run `python3 scripts/refresh.py`. A failed fetch, changed table format, duplicate final identifier or drop exceeding 10% of eligible lights aborts the update. The workflow commits the validated snapshot and dispatches the normal Pages checks before publication. The coverage and correction dates come from NOTMAR; the retrieval date records when the tables were read. Within a volume the light number identifies records. When a number is duplicated, the refresh retains the previous identifier for a matching named entry and gives a new ambiguous entry a name-derived suffix. A surviving duplicate keeps its URL if the other entry disappears.

For a saved source supplied with `--cached`, use `--retrieved-on YYYY-MM-DD` when the original acquisition date is known. An unchanged local copy preserves the recorded date. A changed local copy with unknown provenance displays “Retrieval date unrecorded.”

<!-- schedule-reliability -->
## Schedule reliability

GitHub Actions schedules refreshes through [refresh.yml](.github/workflows/refresh.yml). GitHub can disable public schedules after 60 days of inactivity. The weekly [schedule guard](.github/workflows/schedule-guard.yml) asks GitHub to keep the listed workflows and the guard itself enabled. It can restore workflows disabled for inactivity, respects manual disables and never collects data.

The [CoolCode VPS watchdog](https://github.com/jsdyer/jsdyer.github.io/tree/main/services/refresh-watchdog) checks the central registry every five minutes. With GitHub App access, it can request an overdue run through GitHub Actions after a grace period. A dispatch alone does not confirm publication. Compare the [run history](https://github.com/jsdyer/lightkeeper/actions) with the [published freshness data](https://coolcode.ca/lightkeeper/data-status.json).
<!-- /schedule-reliability -->

### Keepers today

The [staffing guide](https://coolcode.ca/lightkeeper/keepers/) is an editorial snapshot in `web/keepers/`. When reviewing it, check the Coast Guard overview against site announcements and the DFO briefing linked there. Record the review date. A staffed station count is a count of sites. Never infer staffing from the List of Lights or from the existence of a heritage tower.

Check both example profiles after source changes. The static bars and the slider use tenths of a second from the start of each five-second cycle. The comparison deliberately aligns both starts and works without autoplay. Update the text, bar widths, tick thresholds and browser assertions together if the published patterns change. Run the usual offline build and tests above before publishing to main.

## Site artwork

The masthead is a decorative illustration inspired by Peggy’s Cove. The selected light’s colour, playhead and timing bars use the listing below it. The three locally served font families are DM Sans, Source Serif 4 and IBM Plex Mono. Their licences are in `web/fonts/`.
