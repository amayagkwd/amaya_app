# Dummy data for testing the app

Files (import in this order):

1. 1-profiles.csv  (only if you have no profile row yet; otherwise skip it)
2. 2-accounts.csv: Bank One, Cash Wallet
3. 3-categories.csv: income, expense, and one hidden category (Gym)
4. 4-user_settings.csv: budget on (spend up to 60000)
5. 5-transactions.csv: September to November 2026

Expected results are in EXPECTED.md.

## Steps

1. Run 0-cleanup.sql in the SQL Editor to clear the old test data.
2. In Table Editor, import each CSV in the order above (Import data via CSV).
3. Open the app and check against EXPECTED.md.

Notes:
- Transfers are two rows each (out of one account, into another), saved with the same timestamp.
- The Gym category is hidden. Its transactions still show, marked as a deleted category.
