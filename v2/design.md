# Tracker design system: Cobalt (light)

Every colour and font comes from the tokens in `src/index.css` (`:root`). `src/theme.js` maps the old key names to those tokens, so screens never hold a colour of their own.

## Direction

- **Product.** A personal money tracker for bank accounts, cash and a credit card, used on a phone.
- **Character.** Calm, exact, a little bold.
- **The moment.** The account cards. They are drawn as real cards (tone shift, chip, contactless mark, soft lifted shadow) and stacked as a deck on the dashboard. Everything around them stays neutral.

## Tokens

| Role | Token | Value |
| --- | --- | --- |
| Page | `--paper` | `#f2f3f7` cool grey |
| Surfaces | `--surface`, `--surface-2`, `--surface-3` | white, `#f7f8fb`, `#e8eaf0` |
| Text | `--ink`, `--ink-2`, `--muted`, `--faint` | four steps of one neutral |
| Accent (one only) | `--accent` | cobalt `#3352f5`: primary buttons, selection, the figure that matters |
| Money in / out | `--income`, `--expense` | green for money in. Money out is plain ink in lists, red only for warnings |
| Charts | `--cat-1` to `--cat-8` | each colour means one series or category |
| Cards | `--card-bank-*`, `--card-bank2-*`, `--card-cash-*`, `--card-credit-*` | cobalt, teal, gold, black metal |

Type is one family, Plus Jakarta Sans (400 to 700). Money uses tabular figures (`.money`).

## Rules

- 4px spacing grid, 44px minimum touch targets, visible `:focus-visible` rings.
- Radii: controls 12, cards 16 to 18, account cards 22, sheets 24.
- No emoji icons, no hue-to-hue gradients (only a tone shift inside one colour on cards), no uppercase tracked labels.
- Motion uses named properties only (`transform`, `opacity`, colours), never `all`, with a reduced-motion fallback.

## Screens: what matters most

- **Dashboard.** 1) the card deck, 2) recent transactions. Budget helpers ("Left today", "Month end") are two small tiles between them.
- **Payments.** The transaction list for the chosen account and month. Rows show a category initial in the category colour.
- **Insights.** The spending donut and its ranked legend.
- **Sign in.** One centred card: mark, title, Login / Sign up toggle, plain fields, one button.

## The card deck (`features/dashboard/CardStack.jsx`)

- Cards are shown in the order they were added (saved in `user_settings.card_order`), then an "Add a card" card last, then it loops back to the first.
- Pull the front card down for the next one, push up for the previous one, or use the up and down arrow keys. The next two cards peek out above the front one.
- "Add a card" offers a second bank account, a credit card or cash. A credit card asks for its name, what is owed today, the billing day and the due day.

## Accounts data

- The bank's name is the account's `name` in the `accounts` table. It is asked for on first run and can be changed from the card's edit sheet.
- A credit card's billing day and due day are `accounts.billing_day` and `accounts.due_day`.
- Accounts are ordered by when they were first used, so bank one and bank two keep their roles after either is renamed.
