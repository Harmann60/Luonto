# Luonto

Plan a car-free day hike in Finland around the time you need to be home.

![Morning mist over Nuuksio](public/assets/nuuksio.jpg)

Choose a day, a station, your earliest departure, your return deadline and a transport budget. Open a trail to see every transfer and the next buses back from the trail. Turn on **Allow for a missed bus** to require a second return option.

Luonto covers nine trails in Nuuksio and Sipoonkorpi from Aalto University, Helsinki Central, Espoo Centre and Tikkurila. The interface is available in English, Finnish and Swedish.

## Timetables and predictions

[The trip planner](public/planner.js) uses a compact extract of HSL GTFS for selected corridors. It checks the service calendar, including exceptions, in Helsinki time. The first leg departs no earlier than requested. The planner allows 10 minutes for transfers, or 14 in central Helsinki. It includes both approach walks, a 30-minute break and 15 minutes at the bus stop. The backup is another available departure on the same route.

The current extract runs through **28 February 2027**. The UI shows the actual date range and rejects dates beyond the feed. Regenerate [the schedule](public/hsl.js) before expiry, when HSL publishes changes or after changing corridors. Use Python 3.10+ and allow room for a temporary download. You can pass an existing HSL ZIP path as the first argument.

```sh
python3 scripts/import_hsl.py
npm test
npm run build
```

Redeploy after updating. This is a manual refresh. The importer streams stop times, validates both directions and replaces the existing data only on success. It retains trips from 05:00 to 22:10 with same-day arrivals.

The [Worker](worker/realtime.mjs) fetches HSL GTFS Realtime trip updates on demand and matches the route, direction, service date and trip start time. It ignores stale feeds, removes cancelled trips and skipped stops and uses absolute predictions where available. Today's page and the open departure board refresh every 45 seconds while visible. Reopen an itinerary to recalculate it. Scheduled times remain available during outages. Saved plans are checked against current service when reopened.

This is a subset of HSL routes. It does not cover every transfer or disruption. Fares approximate two adult HSL app tickets. Verify routes, zones, daylight, weather and trail conditions before leaving.

## Shared rides

Choose **Shared rides**, set the date, pickups and total seats including yourself, then use **Find a group**. Groups on the same corridor and date appear in order of pickup proximity. A host can post a group after checking the example quote. Each member occupies one seat. The round trip is twice the entered one-way fare. The group shows the split for the current number of travellers.

- Group listings are visible to signed-in users who can access this site. The current deployment is owner-only. To test with others, grant them site access first.
- **My groups** holds joined and hosted trips. Members can coordinate pickup in group notes. Refresh to see replies. Group members see aliases, never account IDs or emails.
- A single SQL statement checks and claims capacity. Leaving deletes that rider’s notes. Cancelling removes the group and its notes. Past groups are hidden and removed on the next group creation.
- Saving a private plan and copying an invitation stay in the browser. Luonto does not contact drivers, book a vehicle or collect payment.

## Local development

Use Node.js 22.13+ with built-in SQLite. No package installation or API key is required.

```sh
npm run dev
```

Open [localhost](http://127.0.0.1:8080). Use a second browser profile to test joining a group as another person. The local server creates a random session cookie and an ignored SQLite database. Restart it after edits. The development server is for local testing only.

```sh
npm test
npm run build
```

The production build embeds public assets into a Worker ES module. Deploy with the D1 binding `DB`, the SQL migration under [drizzle](drizzle) and a trusted gateway supplying the authenticated Site user ID. The development cookie is never accepted by production. Do not serve the development server publicly.

## Data and credits

- [HSL open data](https://www.hsl.fi/en/hsl/open-data), [GTFS timetable](https://infopalvelut.storage.hsldev.com/gtfs/hsl.zip) and [GTFS Realtime documentation](https://hsldevcom.github.io/gtfs_rt/)
- [Haltia Gate](https://haltia.com/en/hiking-in-nuuksio/haltia-gate/) and [Nuuksio trails](https://haltia.com/en/hiking-in-nuuksio/trails/)
- [Sipoonkorpi](https://www.luontoon.fi/fi/kohteet/sipoonkorven-kansallispuisto/aktiviteetit-ja-reitit/retkeily-ja-ulkoilu) and [Kauhaneva–Pohjankangas](https://www.luontoon.fi/en/destinations/kauhaneva-pohjankangas-national-park/directions/public-transport)
- [HSL outdoor destinations](https://www.hsl.fi/en/travelling/outdoor-attractions-by-public-transport) and [2027 single-ticket prices](https://www.hsl.fi/en/tickets-and-fares/single-tickets/single-ticket-prices-in-the-hsl-area)
- [Image source list](CREDITS.md) and font licenses for [DM Sans](public/assets/dm-sans-license.txt) and [Fraunces](public/assets/fraunces-license.txt)

Before a public launch, review fares, check the timetable range and verify photography rights.
