# Luonto

Plan a car-free day hike in Finland around the time you want to be home.

![Morning mist over Nuuksio](dist/assets/nuuksio.jpg)

Luonto works backwards from a return deadline. Try leaving Aalto University at 10:00 with an €18 transport budget and a return deadline of 18:00. Then turn on **Allow for a missed bus**. The planner drops any hike that depends on making the first return bus.

## What works today

- Nine trails in the Nuuksio and Sipoonkorpi areas, with four starting points across greater Helsinki.
- A per-person transport budget, extra walking time, difficulty filters and an optional second return bus.
- Itineraries that include the approach walk, a break and time at the return stop.
- Bookmarks in the current browser and a downloadable plain-text plan.
- A taxi fare calculator and invitation builder for groups, including the 11 km stretch from Karvia to Salomaa.
- English, Finnish and Swedish interfaces.

**Summer prototype.** The stops and trails are real. The timetable is simulated. Check current departures, zones, weather and route conditions before travelling. Taxi plans stay on the device. They do not reserve a vehicle, contact drivers, match strangers or collect payments.

## Run locally

Open [dist/index.html](dist/index.html) in a browser, or serve the directory with Python 3 for consistent browser storage.

```sh
python3 -m http.server 8080 --directory dist
```

Visit [localhost](http://localhost:8080). All images and fonts are local. There is no package installation or build step. For static hosting, set the publish directory to `dist`.

Run the checks with Node.js 20 or newer.

```sh
node --test planner.test.cjs
```

## How a hike qualifies

[The planner](dist/planner.js) adds outbound transit, both approach walks, estimated hiking time, a 30-minute break and at least 15 minutes at the stop. It then chooses the first eligible departure in an hourly sample timetable. An optional backup adds one more hour to the deadline check. The cost model uses two adult HSL app tickets and assumes two or three zones. The budget covers transport only.

[The interface](dist/ui.js) holds the translations, itinerary view, saved plans and shared ride calculator. It splits the quoted cost of two journeys in cents and shows the exact distribution when the total does not divide evenly.

## Data and credits

- [Haltia Gate](https://haltia.com/en/hiking-in-nuuksio/haltia-gate/) and [Nuuksio trails](https://haltia.com/en/hiking-in-nuuksio/trails/)
- [Sipoonkorpi](https://www.luontoon.fi/fi/kohteet/sipoonkorven-kansallispuisto/aktiviteetit-ja-reitit/retkeily-ja-ulkoilu) and [Kauhaneva–Pohjankangas](https://www.luontoon.fi/en/destinations/kauhaneva-pohjankangas-national-park/directions/public-transport)
- [HSL outdoor destinations](https://www.hsl.fi/en/travelling/outdoor-attractions-by-public-transport) and [2027 single-ticket prices](https://www.hsl.fi/en/tickets-and-fares/single-tickets/single-ticket-prices-in-the-hsl-area)
- [Image source list](CREDITS.md) and font licenses for [DM Sans](dist/assets/dm-sans-license.txt) and [Fraunces](dist/assets/fraunces-license.txt)

Before a public launch, replace the sample schedule with a dated routing feed, review fares and verify photography rights.
