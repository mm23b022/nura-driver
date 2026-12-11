# NURA Driver

A phone-first companion app for NURA electric auto-rickshaw drivers (demo driver: Kaarthik). It is a working prototype: all data is made up, nothing talks to a server, and your changes are saved in the browser (localStorage).

## Run it

```bash
npm install
npm run dev
```

Open the link Vite prints (usually http://localhost:5173). For the best view, use your browser's phone mode (e.g. 360 × 780) or open the "Network" link on your phone.

Other commands:

- `npm run build` – type-check and build to `dist/`
- `npm run build:single` – build one self-contained `dist-single/index.html` (used for the shareable preview; it uses a simplified vector map because map tiles can't load there)

## How to try it

1. Tap **Continue as demo driver**, check Kaarthik's details, then tap **Start**.
2. **Home** shows 4 tiles (earnings, trips, battery, range) and **one** "What to do now" card.
3. Tap **EN / தமிழ்** at the top-right of any screen to switch language. Your choice is saved.
4. **Vehicle** has 3 parts:
   - Battery, with one suggestion.
   - Charging stations: a map, then **Go → I have arrived → Start charging**. Charging is sped up to +1% per second.
   - Vehicle health. **Service details** has the problem report form and past services.
5. **Trips** has Today and This week. Tap a trip to see its details, or tap a day to see that day's trips.
6. **Account → Demo tools** sets up a situation for testing (all good, low battery, very low battery, service due) or adds a trip.
7. **Account → Reset demo** brings back the starting data.

## Language

- All text lives in `src/i18n/dict.ts`:
  - `en` for English.
  - `ta` for conversational Chennai Tamil in Tamil script.
  - `taData` for place, station and service names.
- TypeScript stops the build if a Tamil string is missing.
- Times show as "மதியம் 2:00", and distances as "65 கி.மீ".
- **Please have a native Chennai Tamil speaker review the Tamil wording before real use.**

See `AUDIT.md` for what was wrong with the first version and what changed.

## How the data hangs together

- `src/data/seed.ts` builds 30 days of history from a fixed random seed (1042), so the numbers are the same each time.
- Trips are simulated in time order. Each trip uses battery, and the driver charges when low, at lunch, or overnight. That gives the charging history, battery min/max per day and today's battery level.
- Range = battery % × 1.02 km × battery health (68% → 65 km).
- Total km = starting odometer + every trip's km (ride + pickup km). Service reminders count down from that.
- Today is fixed so the demo always opens at ₹850, 8 trips and 68%. Yesterday is shaped so the "vs yesterday at this time" comparison is fair (it only counts trips finished before the current time of day).
- Earnings come only from trips (fares use a Chennai-style meter: ₹50 for 1.8 km, then ₹18/km). Taking a trip in the simulator updates earnings, km, battery and maintenance together.

## Smart charging rules (`src/lib/engine.ts`)

The engine looks at battery %, range, hours worked, the hourly ride-demand pattern, station distance, free slots, waiting time and charging time.

- **Below the critical level (20%)**: charge now at the closest reachable station. Safety wins over ride demand.
- **Below the recommendation level (30%)**: if it's a busy hour and there's enough range to wait safely (10 km buffer), suggest the next quiet hour. Otherwise charge in the next 30 minutes.
- **At or below the healthy level (40%), or not enough range for the rest of the shift**: plan a top-up in a quiet hour.
- **Otherwise**: no charging needed; charge overnight at the depot.

Each recommendation lists the reasons it was made.

## Project layout

```
src/
  App.tsx                 routes + layout
  data/seed.ts, types.ts  synthetic data
  lib/engine.ts           battery, earnings, maintenance and charging rules
  lib/format.ts           dates, money, distance helpers
  i18n/                   English + Chennai Tamil dictionary and formatters
  store/AppStore.tsx      app state, actions, localStorage, live charging, demo situations
  components/             battery visuals, map, bottom nav, UI kit (incl. language switch)
  screens/                Login, Welcome, Home, Trips, Vehicle, Service, Account, Notifications
```

Not included on purpose: fleet/admin views, other drivers, real GPS, real telemetry, real payments.
