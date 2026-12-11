# UX audit of the first prototype (and what changed)

## What the first version had

- 5 bottom tabs: Home, My Vehicle, Charging, Trips, Profile.
- Extra screens: Maintenance, Notifications, Login, Welcome.
- Smart parts: battery range, rule-based charging advice, station finder with map and simulated route, charging schedule, live charging, service reminders, issue reports, earnings charts, notifications, demo simulator.

## Problems found

1. **Repeated information**
   - Battery %, range and health appeared 3 times on Home (big number, bar, and the 3-box row) and again on Charging and My Vehicle.
   - Service reminder appeared on Home, My Vehicle, Maintenance and in notifications.
   - Earnings appeared on Home, Trips summary strip and the Earnings tab.
2. **Screens that were too complicated**
   - Charging: battery strip, recommendation, 5-line "why" list, demand bar chart, map, filters, list, schedule list and simulator, all on one page.
   - Earnings: 3 charts, a breakdown table and a cash/UPI bar.
   - My Vehicle: 30-day health chart, cycles, kWh, Wh/km and charging history. That is engineering data, not driver data.
3. **Hard-to-understand features**
   - The ride-demand chart (scores out of 100).
   - Battery alert sliders on Profile.
   - "Healthy / Low / Critical" labels with no plain advice.
4. **Unclear buttons**
   - Accept vs Navigate vs Schedule vs "Change time or station".
   - Start charging vs Mark completed vs Change vs Route vs Cancel, all on one card.
5. **Too many steps**
   - Charging was its own tab, and maintenance was hidden under My Vehicle.
   - Notifications were only reachable from Home.
6. **Not useful to the driver**
   - Charging cycles, kWh used, Wh per km, health trend chart, cash/UPI split and trip IDs.
7. **Looked like an internal dashboard**
   - Many gradient hero cards, stat tiles with sub-labels and three chart types.
   - The demo simulator sat on the main screens.
8. **No Tamil.** Everything was in English only.

## What the redesign does

- **4 tabs:** Home, Trips, Vehicle, Account.
  - Charging and service now live inside Vehicle.
  - The bell on Home opens notifications.
- **Home** answers 4 questions in 4 tiles: earned, trips, battery, range.
  - Below the tiles is **one** "what to do next" card, chosen by the app (charging, low battery, service, planned charge, or all good).
  - Then one short tip.
- **Trips:** Today / This week.
  - A big total and a simple list ("Guindy → Velachery, 2:10 PM, ₹100").
  - One weekly bar chart and a day picker.
- **Vehicle** has 3 sections:
  - Battery: plain status and one recommendation.
  - Charging stations: map, nearest stations and a Go button.
  - Vehicle health: plain sentences, plus a "Service details" page for history and problem reports.
- **Account:** profile, vehicle, language, help, notification settings and app settings. Demo tools moved here.
- **Language switch** (English / தமிழ்) in the top-right of every main screen.
  - Natural Chennai Tamil.
  - Saved between visits.
- **Smart logic is unchanged underneath** (`src/lib/engine.ts`).
  - It now returns codes, and the screens turn them into short, localised sentences.
  - Technical numbers (health %, cycles, kWh) sit behind "More battery details".
- **Demo stations are labelled as demo data**, not presented as real NURA locations.
