# Travel Passport for TREK

Generate customizable, photo-exportable **Flight Passport** and **Hotel Passport** cards directly from your TREK trips, flights and accommodations.

## What it does

Travel Passport reads your accessible trips, flight reservations (including AirTrail-synced and multi-leg bookings), and hotel stays to build shareable high-resolution passport cards inside TREK. You can switch between **Flights**, **Hotels**, or a **Both** side-by-side layout, filter by **All Time** or any individual year, show **All**, **Completed** or **Upcoming** travel, leave out archived trips with **Ignore archived** (on by default), and customize the color palette, passport holder name, home airport code, and distance units. Ignoring archived trips also leaves them out of the year list and the automatic home airport. If nothing matches, you can reset the filters in one click. On desktop the controls sit in a column beside the cards.

Each passport card renders an offline vector or dot-matrix world map with plotted flight arcs or glowing stay pins, crisp vector country flags, deduplicated travel statistics (flights, distance, airports, air time, airlines, nights, stays, unique properties, cities, and countries), and can be exported as a PNG photo in Full HD (1080 × 1920) or HD (720 × 1280), chosen under **Customize**. TREK does not let plugin pages download files or, usually, write to the clipboard, so right-click the exported image (or press and hold it on a phone) to copy or save it. A large travel history loads in batches the first time, and Copy and Export are available once it is complete.

## Screenshots

![Travel Passport](./docs/screenshot.png)

## Permissions

| Permission | Why it is needed |
|---|---|
| `db:read:trips` | Reads your accessible trips, flight reservations, endpoints, days, places, and accommodations to compute passport maps and statistics. |
| `db:own` | Caches per-trip accommodation and day snapshots in the plugin's private SQLite database so repeat loads stay fast and well within host RPC rate limits. |

## Setup

1. Install the plugin in TREK via **Admin → Plugins** (upload `plugin.zip` or link the plugin directory in dev mode) and activate it.
2. Open **Travel Passport** from TREK's navigation bar to view your Flights and Hotels passport cards.
3. Optionally set your default passport holder name, home airport code, and preferred distance units under **Settings → Plugins → Travel Passport**, or adjust them live in the toolbar before exporting a PNG photo.
