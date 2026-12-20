# Raen Basera (रैन बसेरा)

A bed for every cold night. Built for the WeMakeDevs x AWS Winter Hacks.

**Live demo (sample data): https://yashika2211.github.io/winter-hacks/**
Volunteer team code: `RAEN-DEMO`. Caretaker PIN: `1234`. Both are shown on screen in demo mode.

## The problem

On cold nights in India, people sleep outside, often close to a government night shelter (*raen basera*) that has empty beds. Passers-by don't know the shelter exists, whether it has space, or who to tell.

## What it does

1. **Find**: the nearest night shelters with a bed count, how old that number is, a Call button and Directions.
2. **Report**: anyone can report "someone is sleeping outside here" in two taps (red button, Send). No login, no photo, no name.
3. **Respond**: volunteers see nearby open reports, tap **I'm going** to claim one for 60 minutes, then **Done** or **Couldn't find**. A claimed report disappears for other volunteers, and comes back if the claim runs out.
4. **Caretakers** update "beds free" with a big stepper and a per-shelter PIN.

Hindi and English, dark theme by default (light theme for sun), installable as a PWA, opens offline.

![Home on a phone](docs/screenshots/390x844-home.png)

More screenshots (360x740, 390x844, 1366x820, English and Hindi) are in [docs/screenshots](docs/screenshots).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173, runs on demo data
npm test           # unit tests (vitest)
npm run build      # type-check + production build
npm run e2e        # Playwright: full demo journey, offline shell, slow 3G, screenshots
```

With no `VITE_API_URL` the app uses an in-memory mock with the same types as the real API and shows a **Demo data** banner. Demo credentials (shown on screen in demo mode only): volunteer team code `RAEN-DEMO`, caretaker PIN `1234`.

Copy `.env.example` to `.env.local` to connect a backend and a map:

| Variable | Meaning |
| --- | --- |
| `VITE_API_URL` | API Gateway base URL. Empty means demo data. |
| `VITE_MAP_STYLE_URL` | MapLibre style URL including its key (for example an Amazon Location Service style). Empty means the Map tab shows a distance-ordered list with a "Map off" note. |

## Demo data

The demo city **Sampleganj** is fictional. Its 5 shelters and 4 reports are labelled SAMPLE, and none of the names, addresses or phone numbers are real. Real shelters will be added from official lists, each with a source link, and shown as **Verified** only then.

## Where AWS fits

> **Status:** the backend (`backend/`) and the Amplify build spec are written and tested, and `cdk synth` produces a valid template, but they are **not deployed yet**. The AWS account created for this project was stuck in "Free plan not started" (every service returned `SubscriptionRequiredException`) and the organizers have been contacted. The live demo above is hosted on GitHub Pages with built-in sample data in the meantime. The deploy is one command, documented in `backend/README.md`.


| Piece | AWS service |
| --- | --- |
| This frontend | **AWS Amplify Hosting** (`amplify.yml` builds, tests and serves `dist`) |
| API | **Amazon API Gateway** + **AWS Lambda** (contract below) |
| Data | **Amazon DynamoDB** (shelters, reports with a 6 hour TTL) |
| Map tiles (optional) | **Amazon Location Service** style URL in `VITE_MAP_STYLE_URL` |

The backend lives in [`backend/`](backend/README.md) (CDK, Lambda, DynamoDB; tested end to end against this frontend's HTTP client, synthesizes, not yet deployed). The frontend speaks this contract in `src/api.ts`:

```
GET  /shelters?lat&lon&radius          -> [Shelter]
POST /shelters/{id}/beds {bedsFree,pin} -> Shelter
GET  /reports?lat&lon&radius            -> [Report]   (volunteer code, sent as x-volunteer-code)
POST /reports {lat,lon,note?}           -> {id}
POST /reports/{id}/claim                -> Report     (409 if already claimed)
POST /reports/{id}/resolve {outcome}    -> Report     outcome: "helped" | "not_found"
```

Business rules are pure, tested functions in `src/rules.ts`: `freshness`, `claimable`, `sortByDistance`, report expiry (6 h) and coordinate rounding (about 100 m).

## Design notes

- Night indigo, dusk, lantern marigold, paper and mist; ember red is used for the report button (and report pins on the map) only.
- Rozha One for headings and numbers, Mukta for everything else, both self-hosted through `@fontsource` and both covering Devanagari.
- The one moving thing: a shelter card with free beds glows like a lit window. It never glows when the number is more than 12 hours old, because we don't trust it. `prefers-reduced-motion` turns the animation off and keeps a static glow.
- State is always word + shape + colour: a lit window or a crossed window, a clock, a warning triangle or a question mark.
- Touch targets are at least 52 px (most are 56 px), body text is 18 px, focus is visible.

## Privacy and safety

- No photos, names or accounts for reporters. Location is only sent when you tap Send, and is rounded to about 100 m first. Shelter lookups send a position rounded to about 1 km; exact distances are computed on the device.
- A per-device rate limit (3 an hour, 2 minutes apart) and a "real situations only" notice. This is a courtesy check; the backend must enforce its own limit.
- All user text is rendered as text, including map popups. Volunteer and caretaker codes live in memory and `sessionStorage` only. Every `localStorage` call is wrapped in try/catch.
- "Emergency? Call 112" is on the report success screen, the volunteer screen, the report form and About.

## AI tools used

- **Claude Code** (Anthropic) was used to write and test much of this code, working from a written brief, with the commits made from the owner's machine. Everything was run, tested and reviewed by the team.

## Known limits

- **Data has to be verified by people.** Bed counts are typed in by caretakers and can be wrong or old. The app shows data age everywhere, but it cannot know the truth.
- **This does not replace 112.** In an emergency, call 112.
- The demo uses an in-memory mock; nothing is saved across page reloads in demo mode.
- Volunteer access is a shared team code for now. A real deployment needs per-volunteer sign-in and server-side rate limits, abuse handling and an audit trail.
- The caretaker PIN and volunteer code are checked by the backend in `backend/`, which has not been deployed or load-tested yet.
- Without a map key there is no pin-drop; if GPS fails, people pick the nearest shelter area instead.
- Not yet tested on real iOS and low-end Android devices. Only Chromium has been run in Playwright.
