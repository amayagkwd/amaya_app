# Tracker v2

A personal finance tracker. Bank accounts, cash and credit cards, with income, expenses, transfers, card payments and balance updates. All data is stored in Supabase.

See `DECISIONS.md` for how the app works and the decisions behind it.

## Run it

```
npm install
npm run dev        # http://localhost:5180
npm run build      # production build in dist/
```

Create `.env` with:

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
```

The database is created by running `supabase/schema.sql` once in the Supabase SQL Editor.

Nothing is stored in the browser. Everything is read from Supabase.
