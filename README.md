<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="design/logo-light.svg">
    <img src="design/logo.svg" alt="ReBite" width="300">
  </picture>
</p>

<p align="center"><strong>Good food deserves another bite.</strong></p>

<p align="center">
  <img src="docs/another.gif" alt="The ReBite chef sips, smashes the cup and shouts ANOTHER!" width="440">
</p>
<p align="center"><sub>What you see when you mark a dish <strong>ANOTHER!</strong></sub></p>

<p align="center">
  <a href="https://rebite-woad.vercel.app"><img alt="Live app" src="https://img.shields.io/badge/live-rebite--woad.vercel.app-C2502E?style=flat-square"></a>
  <a href="https://github.com/tomasz-grzeskowiak/rebite/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/tomasz-grzeskowiak/rebite/ci.yml?branch=main&style=flat-square&label=tests"></a>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white">
  <img alt="Supabase" src="https://img.shields.io/badge/Supabase-Postgres%20%2B%20RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-installable-5A0FC8?style=flat-square&logo=pwa&logoColor=white">
</p>

ReBite is a personal, mobile-first food diary for takeaway and delivery orders (Wolt, Uber Eats, Just Eat, straight from the restaurant). It remembers what you ordered, whether you liked it and what to change next time, and takes you back to the restaurant in one tap. It is not a calorie tracker or a public review site.

**Try it: [open the demo](https://rebite-woad.vercel.app/?demo)**. It's the whole app with sample meals, no account needed, and nothing you enter leaves your browser.

For a diary of your own, open [rebite-woad.vercel.app](https://rebite-woad.vercel.app) on your phone, get a sign-in link by email, set a password under Profile and add the app to your home screen. Every diary is private to its owner.

<p align="center">
  <img src="docs/screenshots/welcome.png" alt="Sign-in screen with the ReBite chef" width="200">
  <img src="docs/screenshots/home.png" alt="Home: quick add, worth another bite, recent orders" width="200">
  <img src="docs/screenshots/restaurant.png" alt="Restaurant page with an Order again on Wolt button" width="200">
</p>
<p align="center">
  <img src="docs/screenshots/add.png" alt="Adding a meal: rating, verdict, note and order link" width="200">
  <img src="docs/screenshots/history.png" alt="History with search and filters" width="200">
  <img src="docs/screenshots/home-dark.png" alt="Home in dark mode" width="200">
</p>
<p align="center"><sub>Screenshots use invented sample data.</sub></p>

## What's in the MVP

- **Add a meal in seconds.** Meal, restaurant, a score from 1 to 10 and a verdict are all you need. Photo, platform, date and price are optional. Restaurants and dishes you've ordered before are suggested as you type, and if you've had the dish before, your last rating and note show up straight away.
- **Three verdicts.** *ANOTHER!* (order again), *Maybe*, *Never again*. Picking ANOTHER! plays the full-colour kitchen scene (sip, smash, ANOTHER!); ten stars plays the burger bite (DELICIOUS!). Android phones give a short buzz too.
- **Home.** Quick add, search, "Worth another bite" and your latest orders.
- **History.** Search across meal names, restaurants and notes, with filters for verdict, rating, restaurant, platform and date. Grouped by month.
- **Favourites.** Every dish whose latest verdict is ANOTHER!.
- **Restaurant pages.** All dishes from one place, split into *Order these again*, *Maybe* and *Skip*, with order dates, your notes, and one-tap "Log it again".
- **Edit and delete** any entry.
- **Order again.** Paste the restaurant's Wolt, Uber Eats, Pyszne.pl or Glovo link into an order (a whole shared message works too) and the restaurant page gets an *Order again on Wolt* button that opens the app. There are no public APIs for these apps, so ReBite links to them rather than pulling in menus or offers.
- **Share into ReBite (Android).** With ReBite installed, share a restaurant from Wolt, Uber Eats or the browser and pick ReBite: a new entry opens with the restaurant, app and link filled in (`/share`, a Web Share Target in the manifest). iPhone doesn't support share targets for web apps; paste the link instead.
- **Profile.** Light/dark/auto theme, chef reactions on or off, currency, an *Install ReBite* button (or Add to Home Screen steps on iPhone), and *Download my diary* as JSON.
- **PWA.** Installable on Android and iOS. Your diary is also kept on the device, so the app opens instantly and you can browse it offline.

<p align="center">
  <img src="docs/delicious.gif" alt="The chef bites a burger: DELICIOUS!" width="300">
  <br><sub>Ten stars gets a <strong>DELICIOUS!</strong></sub>
</p>

Reactions respect *Reduce motion*: the animated GIF becomes a still sticker and nothing bounces.

## Privacy

- Accounts start with a link sent by email. A password is optional and handled by Supabase Auth, which stores only a hash.
- Every meal row and photo belongs to one user. Postgres **Row Level Security** policies (see [`supabase/migrations`](supabase/migrations)) let each user read and change only their own rows, and the `anon` role has no access at all.
- Photos live in a **private** storage bucket under `<user id>/`, are shrunk to 1280 px in the browser before upload, and are shown through signed URLs that expire after 6 hours.
- The key in `.env.production` is Supabase's publishable key, which is meant to be public. The secret key is never used by the app.
- *Download my diary* in Profile exports everything as JSON.

## Technical decisions

- **The database enforces privacy, not the app.** The browser talks to Supabase directly, so a check in React could be skipped. Row Level Security can't. [`isolation.test.ts`](supabase/tests/isolation.test.ts) runs the real migrations in Postgres ([PGlite](https://pglite.dev), inside Node) and tries to read, change, delete and plant another user's meals and photos. It uses a small stand-in for Supabase's `auth` and `storage` schemas, so it tests the policies, not the hosted service.
- **One interface, two stores.** Screens only know `MealStore`. `SupabaseStore` keeps meals in the cloud and `LocalStore` keeps them in the browser, so the demo runs the same screens and keeps working even when the free Supabase project is paused.
- **Schema changes that old copies survive.** An installed app can be a version behind. When stars went from 1–5 to 1–10, the scores got a new column and a trigger keeps the old one in step, so an old copy neither breaks nor saves a 5 that means 5 out of 10.
- **Offline means reading.** The last list of meals is kept on the device, so the app opens at once and can be browsed offline. Adding offline would need a queue and a rule for conflicts, which is a lot for a diary with two users.
- **Links instead of integrations.** The delivery apps have no public API for this, so ReBite keeps a link to the restaurant and accepts shares from Android. [`share.ts`](src/lib/share.ts) works out the restaurant and app from whatever text arrives, and has its own tests.
- **Email link first, password second.** The first version had only email links. Then a real user got stuck: the link signed in the phone's browser, while the app on the home screen has its own storage and stayed signed out. Now the link creates the account and a password works everywhere, without using up Supabase's few emails an hour.

## Stack

React 19, TypeScript, Vite, Tailwind CSS 4, Lucide icons, Supabase (Postgres, Auth, Storage), `vite-plugin-pwa`. Deploys to Vercel.

## Run it

```bash
npm install
npm run dev
npm test        # unit and data isolation tests (Vitest)
npm run lint    # oxlint
npm run build   # type-check and production build
```

Without Supabase keys the app runs in **demo mode**: no sign-in, and everything is stored in the browser's localStorage. That's enough to try every screen.

## Connect Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Run [`supabase/migrations/20261215000000_init.sql`](supabase/migrations/20261215000000_init.sql) in **SQL Editor** (or with the Supabase CLI: `supabase link`, then `supabase db push`). It creates the `meals` table, its Row Level Security policies and a private `meal-photos` bucket.
3. In **Authentication → URL Configuration**:
   - set **Site URL** to where the app runs (`http://localhost:5175` for local development, later your Vercel URL),
   - add the same addresses under **Redirect URLs**, for example `http://localhost:5175/**` and `https://your-app.vercel.app/**`.
4. Optional, for iPhone home-screen installs: in **Authentication → Emails → Magic link or OTP**, add the code to the message, for example `<p>Or type this code in ReBite: <strong>{{ .Token }}</strong></p>`. An app installed on an iPhone home screen keeps its own storage, apart from Safari, so the link from the email would sign you in to Safari instead. With the code, the sign-in screen's "Got a code instead?" signs you in to the app itself. Supabase only lets you edit email templates after you set up your own SMTP (for example Resend or Brevo, both with free plans).
5. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API**. The new publishable key (`sb_publishable_…`) works too. Restart `npm run dev`.

New accounts start with an email link or code; after that people can set a password in Profile and sign in with it. Every row and photo is tied to its owner by Row Level Security. Photos are shrunk to 1280 px in the browser before upload and served through short-lived signed URLs. Supabase's built-in email service sends only a few emails an hour: fine for a personal diary, but set up your own SMTP in **Authentication → Emails** before inviting others.

## Deploy to Vercel

Live at **https://rebite-woad.vercel.app**. Vercel builds every push to `main`.

Production builds read the Supabase URL and publishable key from `.env.production`, which is committed: that key is meant to be public, and Row Level Security protects the data. So the Vercel project needs no environment variables. Never put the secret key (`sb_secret_…`) in a `VITE_` variable, because those end up in the browser. `vercel.json` rewrites every route to `index.html` so deep links work.

For a new deployment address, add it in Supabase under **Authentication → URL Configuration** (Site URL and Redirect URLs), or sign-in links won't lead back to it.

Supabase pauses free projects after about a week without use. [`keep-database-awake.yml`](.github/workflows/keep-database-awake.yml) sends the live database one small query every Monday and Thursday to prevent that, and checks that it still refuses visitors who aren't signed in. GitHub switches scheduled workflows off after 60 days without a commit to the repository; turn it back on under **Actions**.

## Project layout

```
design/              source artwork: logo (logo.svg, logo-light.svg), app icon SVGs, chef sticker PNGs (1254 px), animated GIFs, food-doodle background, social-preview.png
docs/                README screenshots and looping reaction GIFs (another.gif, delicious.gif)
scripts/             make-assets.mjs: builds public/ stickers and icons (npm run assets); ping-database.sh: checks the live database
supabase/migrations/ database schema and security policies
supabase/tests/      data isolation and migration tests, run in Postgres
src/lib/             types, Supabase and demo stores, formatting, dish grouping, order links and share parsing
src/state/           React providers; contexts.ts holds the contexts and their hooks
src/components/      layout, bottom nav, cards, chips
src/screens/         Home, MealForm (add/edit), History, Favourites, Restaurant, Settings, Welcome, Share (Android share target)
.github/workflows/   CI: lint, tests and build on every push; keep the database awake
```

The logo is the one on the chef's apron: the word ReBite with a sprout for the dot of the i and a smile underneath. Its letters are Bricolage Grotesque ExtraBold converted to outlines, so the SVGs need no font. In the app it's the `Logo` component, which takes the text colour, so it works in both themes.

After changing anything in `design/`, run `npm run assets` to regenerate `public/stickers` and `public/icons`. The script also strips the loop from each GIF so it plays once and stops on the punchline (for the kitchen scene it drops the last frame, so it holds on the ANOTHER! shout).

The drifting food doodles behind the Home header and the sign-in screen are the `.rb-food-bg` class in `src/index.css`. Add it to any block to reuse them. They stand still when Reduce motion is on.

The chef artwork is AI-generated for this project. Check it before any commercial release; this isn't a legal or trademark clearance.

## Later

Out of scope for the MVP: tags and categories, spending stats, monthly summaries, offline editing, receipt and screenshot import, recommendations, shared diaries, and a "pick something for me" button.

## License

The code is released under the [MIT license](LICENSE). The ReBite name, logo, app icons and chef artwork are not: all rights reserved. See [`design/NOTICE.md`](design/NOTICE.md) for exactly which files that covers.

## Credits

**Author: Tomasz Grześkowiak** · [Portfolio](https://tomasz-grzeskowiak.github.io/) ([this project in my portfolio](https://tomasz-grzeskowiak.github.io/#/project/rebite)) · [LinkedIn](https://www.linkedin.com/in/tomasz-grzeskowiak)<br>Concept, design and code, with AI support in coding and in making the chef artwork.
