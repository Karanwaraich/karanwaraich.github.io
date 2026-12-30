# KnowMyNeighbourhood

The homepage and Explore directory feature 96 neighbourhoods in the former Toronto, North York and East York areas, including the Beaches and Don Valley. The full GTA is available on Map. Existing links, saved reviews and map notes keep their original identifiers.

## Neighbourhood guides and photography

Each featured profile has an original local guide in `guides.js`. Local observations draw on mapped streets, parks and transit. Check routes against [OpenStreetMap](https://www.openstreetmap.org/) and local schedules. Residents can share written perspectives.

Housing mix and commuting figures come from [Toronto’s 2021 Neighbourhood Profiles](https://open.toronto.ca/dataset/neighbourhood-profiles/). Match on neighbourhood number, divide the largest structural housing category by occupied private dwellings and public transit commuters by all commuters in the main mode table. Round to whole percentages. Pandemic-era commute data may differ from current patterns.

The homepage shows a single photo at a time. The credits below it link to the Wikimedia Commons originals and Creative Commons licences for Canmenwalker, Dillan Payne, Enoch Leung, SimonP and SounderBruce. Preserve these credits when publishing.

## Greater Toronto Area coverage

[Open KnowMyNeighbourhood](https://karanwaraich.github.io/RateMyNeighbor/). Open Map to search all 25 municipalities. Toronto retains 158 official neighbourhood profiles. The other 24 municipalities and two First Nations census subdivisions have their own profiles. Named community markers such as Unionville open local maps. Contributions and comparisons there use the containing municipality or census subdivision. Regional boundaries are generalized and are unsuitable for legal or property decisions.

Search a civic address with the municipality to distinguish duplicate street names. The regional index adds 978,693 address records and 66,989 postal codes from the National Address Register. Postal markers are approximate. Coverage varies and some addresses are missing, particularly on Georgina Island. No individual civic records were available for the Chippewas of Georgina Island First Nation census subdivision in the selected extract.

Regional data adds 1,274 school locations, 610 grocery listings, 2,091 named park locations, 469 recreation or library locations, 9,620 bus stops and 44 rail stations. OpenStreetMap coverage varies. Regional stops do not include complete route paths or live arrivals. Use the agency links for current service. Toronto continues to use municipal data and TTC schedule shapes.

## Signing in with Gmail

Select **Sign in**, continue to ChatGPT and select **Continue with Google** on the provider screen. Authentication happens through ChatGPT. This does not authorize access to Gmail messages. GitHub Pages serves the public frontend. Signed-in reviews are managed in the hosted portal. Notes and votes are still linked to the browser and origin, independently of sign-in.

## Regional sources

- Boundaries adapted from Statistics Canada Census Subdivisions 2021 via [Esri Canada](https://services.arcgis.com/wjcPoefzjpzCgffS/arcgis/rest/services/CensusSubdivision/FeatureServer/0). Address and postal data adapted from Statistics Canada [National Address Register](https://www150.statcan.gc.ca/n1/pub/46-26-0002/462600022022001-eng.htm), December 2026. [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/terms-conditions/open-licence). No endorsement is implied.
- Regional street, building, community and place data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) via [Geofabrik Ontario](https://download.geofabrik.de/north-america/canada/ontario.html), December 25, 2026. OpenStreetMap-derived database layers are available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) in the public [geo directory](https://github.com/Karanwaraich/karanwaraich.github.io/tree/main/RateMyNeighbor/geo) as gzip-compressed region, street and block files. Overview lakes use Natural Earth.


Select **Add a note** on the map, choose a point inside the GTA and enter up to 400 characters. Pins are public. Avoid names, exact home addresses and personal information. Yellow pins show notes in the visible map area. The map requests the latest 200 matches after navigation and refreshes every 45 seconds while visible. Zoom in to narrow the results.

Each browser stores a random key in local storage on the current site. The database stores a hash of the key. You can delete your own notes from the same browser and origin. Clearing site data or switching domains loses that ability. There is no account requirement for notes.

Reporting hides a note for the reporter and three separate browser reports hide it from public results. The posting limit is ten notes per browser per hour.

The notes service accepts the visible map bounds, browser key and requested action. Adding a note sends its public coordinates, neighbourhood and text. Address queries are processed locally. Clicking a REALTOR.ca link shares the address and coordinates with REALTOR.ca for a nearby listings search. The map does not supply verified sale history, appraisals or a guarantee of a listing.

## Explore the GTA

[Open KnowMyNeighbourhood](https://karanwaraich.github.io/RateMyNeighbor/). The six illustrated scenes are artistic interpretations of the featured neighbourhoods. Search a GTA street address for building outlines and amenities within one kilometre. Postal-code centres are approximate. Distances are straight-line estimates. Select a neighbourhood to read reviews or compare ratings. Review submission and reporting open the hosted community portal.

## Data and deployment

Contains information licensed under the [Open Government Licence – Toronto](https://open.toronto.ca/open-data-licence/). Postal locations adapted from Statistics Canada, National Address Register, December 2026. See the [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/terms-conditions/open-licence). School locations do not determine admission. Grocery listings are partial and transit represents a schedule snapshot.

GitHub Pages serves this folder from the portfolio repository. The community portal and shared notes use a separate hosted database. Maintain relative asset paths and update this guide alongside feature changes.

## Toronto activity

Open Map, select Building permits or Development applications, then click a count to zoom or read filings. The period ends on the displayed snapshot date. This optional download uses [active permits](https://open.toronto.ca/dataset/building-permits-active-permits/) and [development applications](https://open.toronto.ca/dataset/development-applications/) under the Open Government Licence – Toronto. Only records filed within 730 days with a unique normalized street address in the bundled Toronto index appear. One property can have multiple records. Missing records do not imply no activity.

To update, open [Refresh Toronto map](https://github.com/Karanwaraich/karanwaraich.github.io/actions/workflows/toronto.yml), choose **Run workflow**, select **main**, and run. There is no schedule. Check the run for record counts. Python 3 builds the compressed snapshot in memory and rejects empty, substantially smaller or regressed feeds before publishing. The activity and events snapshots are refreshed together. The map reads the latest public main branch snapshot on demand with a bundled fallback labelled Saved copy. Allow several minutes for GitHub caching, then reload the map. This refresh does not update address indexes, transit schedules or other layers.

## Festivals & Events

Choose Events in the navigation for a direct link to #events, or enable Festivals & Events in Map. Choose a date window or Free only, then pick a listing in view or a pink pin. Counts on pink pins group listings at one location. Dates use Toronto time and include today. The City’s [Festivals & Events calendar](https://open.toronto.ca/dataset/festivals-events/) supplies approved listings and venue coordinates under the Open Government Licence – Toronto. Unmapped events are omitted. Confirm availability, admission conditions and times with organizers.

The same manual Refresh Toronto map workflow runs events.py and updates events.json alongside the permit data. Past dates disappear automatically. New listings, cancellations and schedule changes depend on a refresh. The displayed date is the import date. A bundled copy is used if the public feed is unavailable.

## Home costs and market news

Open #calculator directly or follow Estimate ownership costs from an address card on Map. Address selection stays in memory. The purchase price must be entered for a selected property. REALTOR.ca opens nearby listings and supplies no valuation or sale history to the calculator.

The buyer model uses Canadian fixed-rate monthly payments, semi-annual compounding, standard insured purchases up to 25 years, and uninsured terms up to 30 years. Default insurance premiums are financed and Ontario premium tax is separate. The estimate excludes other closing costs. Toronto uses the [2026 combined residential rate](https://www.toronto.ca/services-payments/property-taxes-utilities/property-tax/property-tax-rates-and-fees/) of 0.767311% against a price proxy or entered assessment. A tax bill overrides the estimate. Other municipalities require an annual tax amount. Check assumptions against the linked FCAC and CMHC sources when updating mortgage.js.

Market news (#news) is a dated editorial edition in buyer.js. Review the Bank of Canada announcement, WOWA monthly report and Zolo neighbourhood windows before updating the stories. Neither these articles nor tax rates are updated by the municipal activity workflow.

Map opens on Toronto and North York. Full GTA expands the view, and the Toronto shortcut returns to the initial view. Address and neighbourhood links retain their specific zoom.

## Homepage news and rates

City headlines link to Toronto’s news releases. Submitting a six-character Toronto postal code filters published event and filing data locally. The code stays in the browser. Up to two forthcoming events and two distinct addresses per filing type from the last 180 days appear within approximately 2 km of the postal centre. Citywide headlines are shown separately.

The manual Refresh Toronto map workflow also runs briefing.py to update briefing.json from Toronto’s RSS feed and Bank of Canada Valet series V80691311 (bank prime) and V39079 (overnight target). The dates beside the rates are observation dates. Banks set their own prime. The 2027 decision calendar and December 2026 TD Economics outlook are editorial entries in briefing.js. Review those separately when new guidance is available. The forecast expires at the January decision.

## Local access data

Each of the 184 profiles has one local guide. The 96 featured guides use guides.js, and the other 88 use areaReviews.js.  Run python access.py in the source checkout with NumPy, SciPy and Shapely 2 to rebuild access.js after changing the underlying map data.

For each distinct postal centre within an area, measure straight-line proximity to transit (400 m), parks (500 m), schools (800 m) and mapped groceries (1 km). Counts below ten are flagged. If no postal centre exists the single map centre is marked explicitly. Listings are incomplete, especially for rural areas. This is a geographic convenience measure, not a measure of safety or community quality.

## Crime and population

Open Map and choose Places, Permits, Events or Crime. Click the active tab to close it. Permit popups show one filing per page. Crime colours show counts per 1,000 projected residents for one selected category, rounded to one decimal. Select a Toronto neighbourhood for the count, period and population. The layer covers all 158 Toronto neighbourhoods. No TPS coverage is inferred elsewhere.

The manual Toronto workflow runs safety.py. It groups [Toronto Police Service year-to-date data](https://www.arcgis.com/home/item.html?id=cd594c082591479887f54eef41394b36) by neighbourhood and category using COUNT_ and the reported dates. No incident coordinates are stored. Unassigned records are excluded. The newest complete POPULATION field in [TPS neighbourhood crime rates](https://www.arcgis.com/home/item.html?id=ea0cfecdb1de416884e6b0bf08a9e195) provides Environics Analytics projections. Data contains information licensed under the [Open Government Licence – Ontario](https://www.ontario.ca/page/open-government-licence-ontario). Reporting patterns, visitor traffic, population estimates and small numbers affect interpretation. These data do not determine personal risk.

## Discovery and reports

Use #finder to rank featured neighbourhoods by average postal-centre coverage across selected amenities. Ties use alphabetical order. The shortlist uses browser storage on this device only. Clearing site data removes it.

Select an address or postal code on Map to change the nearby radius (500 m, 1 km or 2 km). The ring and report use direct distance, independent of the map viewport. The printable report includes nearby counts, nearest matches, the local guide and available neighbourhood-wide police counts. Use the browser print dialogue to save a PDF. School locations do not establish catchments.

KnowMyNeighbourhood retains the previous public URLs and account records. Profiles use written perspectives and measured amenity coverage. Legacy numeric scores and votes are excluded from display and API results.

## Address reports and search

Select a street address for a printable report with an interactive map. A postal search uses an approximate centre. Distances are direct measurements to mapped points. Changing the radius updates nearby results. Place buttons locate the closest matches. The pros and checks use the same published distance thresholds as the area finder. They do not establish attendance boundaries, walking access or service frequency.

City filings use normalized street text for address matches, with other records listed separately by proximity. Verify unit details and outstanding work with the City. Toronto Police counts cover the entire neighbourhood and may overlap. Where available, the report includes housing and commuting context, postal-centre access, upcoming events, aggregate market history, interest rates and news. Toronto-only data is labelled outside the city.

Market history is a manual snapshot in discover.js. Check [WOWA](https://wowa.ca/toronto-housing-market) for November 2026 GTA listing and property days and [Zolo](https://www.zolo.ca/toronto-real-estate/trends) for December 2025 and 2026 price bands. Local Zolo snapshots cover The Beaches, Annex and Willowdale East. Other Toronto reports use citywide data. No property-level MLS history is inferred. Update the dates, values and coverage together.

Civic records can include an optional fifth field from Statistics Canada’s December 2026 National Address Register. Search displays a postal code only when the normalized street address and municipality yield one distinct code. Spelling suggestions retain the house number and require explicit selection. Test with “19 es”, “19 esotril” and a postal code, then check changing the radius, opening a nearby location and printing.

## Full property report

Both Full report controls open the same document. Jump to a section, print or save a PDF, then use Back to map or Escape to restore the previous view. A postal centre cannot identify an individual building. For a civic address, the optional listing fields appear as reader-supplied information in the document. They are held in memory per address and are cleared when leaving the map. They are never written to the community database.

The Toronto property profile uses City of Toronto Open Data under the Open Government Licence – Toronto. It includes ward names from Address Points, approximate roof polygon areas from [Building Outlines](https://open.toronto.ca/dataset/topographic-mapping-building-outlines/), available building characteristics from [Apartment Building Registration](https://open.toronto.ca/dataset/apartment-building-registration/) and dated structure labels from [Active Permits](https://open.toronto.ca/dataset/building-permits-active-permits/). Building data was extracted in November 2026 and permits in December 2026. The roof area is shown only for a single valid polygon containing the civic point. Attached homes can share a polygon. Roof area cannot establish floor area or lot size. Permit labels describe applications, and registration details cover the building. Confirm all listing details independently.

Manual checks include 19 Estoril Ter (ward and roof), 186 Westminster Ave (permit reference), a postal centre and a regional address. Verify that listing entries survive a radius change, stay separate between homes and appear as reader-supplied in the PDF. Page counters depend on browser support for CSS print margin boxes.

## Buyer and realtor tools · December 2026

Search a civic address and open Full report. Customize report & branding accepts an agent name, brokerage, contact information, photo and logo. Section switches control the client copy. Presentation controls move between sections. Print after reviewing entries. Listing, brand and comparable inputs are reader supplied and kept in memory. Prices are CAD. The financing example assumes a standard Ontario purchase of a one or two unit residential property. Review [Toronto rates](https://www.toronto.ca/services-payments/property-taxes-utilities/municipal-land-transfer-tax-mltt/) and [Ontario rates](https://www.ontario.ca/document/land-transfer-tax/calculating-land-transfer-tax) before relying on estimates.

Save & compare writes up to five snapshots to this browser, including address, coordinates, entered asking price, monthly budget, area indicators and nearby reference numbers. Remove snapshots on shared devices. Opening the same home and radius compares new filing references against the last save. No background monitoring or email delivery. Google Maps routing shares coordinates and the destination only when a directions link is followed.

The civic point screen uses City of Toronto zoning, heritage address text, permit parking and the Toronto and Region Conservation Authority [floodplain](https://www.arcgis.com/home/item.html?id=31774754213440feb7710ff2e66b019d) and [regulation](https://services1.arcgis.com/d0ZCwU7eGKVeNiEE/arcgis/rest/services/TRCA_Regulation_2025/FeatureServer/37) polygons. A point outside a polygon does not establish safety, parcel clearance or insurance eligibility. Confirm with the municipality, conservation authority and insurer. Street names and units may fail to match. Historical treed polygons (2019) estimate mapped treed area. Census and projected population use different methods. TPS annual counts cover 2021–25. Road reconstruction markers use project midpoints. Infrastructure distances use © OpenStreetMap contributors under ODbL. See https://www.openstreetmap.org/copyright. Coverage varies. These static inputs are independent of the monthly updates. No automated MLS, property appraisal, tax history or insurance claims feed is connected.

## Mobile landing page

The homepage opens on a golden-hour Toronto waterfront aerial. Use the arrow controls to switch photos, select the caption for a local guide or enter a civic address, neighbourhood or postal code. The compact menu opens at widths up to 1120 px. Check keyboard dismissal, touch targets, suggestions, city news and a complete address search when changing the layout. The Raleway Light heading uses a self-hosted font under the SIL Open Font License in images/raleway-license.txt.

## Site photography and layout

Six Toronto images appear in the gallery. The photography credits in the footer link to the sources and licences. Explore has three linked photographic guides. Entering a filter hides the photos to keep results visible. Individual guides use photography only for matching locations. Editorial pages, map controls, financing tools and reports share the forest green and ivory palette, Raleway headings and serif wordmark. The print layout keeps a light background. Test direct routes, rapid map navigation, narrow screens and report printing when updating the shared styles.
