# Tracker v2: how it works now

## What changed from the old app

- **Screens, layout and calculations are the original ones** (copied from the original `src` folder). Nothing in the look or the screen flow was changed.
- **Only the data layer changed.** Everything is read from and saved to Supabase. Nothing is stored in the browser.

## How the data layer works

- `src/data/api.js`: every Supabase read and write.
- `src/repositories/legacyMapping.js`: converts between the database rows and the shape the original screens use. Pure functions, no database calls.
- `src/repositories/dataRepository.js`: the functions the original screens call (`addTransaction`, `updateSettings`, and so on). Each change is turned into a save: only the rows that changed are written.
- `src/hooks/useStore.js`: loads the data on sign-in, saves each change, then reads the data again so the balances match.

## Rules the data follows

- **Balances are calculated from transactions.** There is no stored opening balance. Starting balances and manual corrections are saved as `adjustment` rows.
- **Month-end balances are carried forward in memory**, not saved. The carried amount for each month is worked out from all earlier transactions, so editing an earlier month updates every later month.
- **Cash and credit card** are shown when they are switched on in Settings. Switching them on creates the account; switching off hides it.
- **Card**: spending is an `expense`, and paying off is a `payment`. The original screens show the card as a negative balance, as before.
- **Transfers** are saved as two rows, written together. The original screens show them as "Balance Updated" rows, because the original app has no transfer screen.
- **Categories** that are deleted are hidden, and their old transactions still show them as deleted. Permanent delete removes the transactions too.

## Known limits of the original screens on the new data

- The original screens support **one bank account, one cash account and one card**. If you add more bank accounts in the database, only the first is shown and changed in the app.
- **Settings that aren't stored in the database** (for example, "has seen the forecast" and the tips) are kept in memory. They reset when the page is reloaded.
- The **"reset balance each month"** option is still in Settings, but it has no effect. Balances always carry forward.
- Restoring a backup file saves it in full to Supabase.

## Setup

- `npm install` then `npm run dev` (port 5180).
- Run `supabase/schema.sql` once, then `supabase/grants.sql` once, in the Supabase SQL Editor.
- Credentials go in `.env`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- The app is installable from its manifest. There is no service worker, so nothing intercepts requests.
