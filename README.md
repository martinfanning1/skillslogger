# GAA Skills Logger

A mobile-friendly, static web app for recording the St Pats Donabate GAA skills assessments. It can be hosted on GitHub Pages; Supabase provides the shared database and assessor sign-in.

## Assessment format

- **Dribble:** record whether the player dribbled out correctly and returned correctly (1 point each).
- **Ground Strike – Stationary Position:** record two attempts (1 point for each goal).
- **Chest Catch:** record two attempts (1 point for each catch).

Each assessment is saved with the player, skill, score breakdown, total, and timestamp. Coaches can edit a recorded assessment; every change keeps the before-and-after values, time, and account in a viewable audit history. If two coaches edit the same assessment at once, the app detects the conflict rather than silently overwriting the first change. Use **Export CSV** to download the complete current dataset for importing into another system.

## Set up the shared database

1. Create a free Supabase project.
2. In the Supabase SQL Editor, run the contents of [`supabase.sql`](./supabase.sql). If you already ran an earlier version, run the updated script again to add the protected roster table, editing, and audit history. Signed-in assessors can read the roster and read, add, and edit assessments; they cannot delete records.
3. Add the player names to the `public.players` table using the Supabase Table Editor. The app loads this roster only after sign-in; names are no longer bundled in its public JavaScript.
4. In Supabase Authentication, disable public sign-ups and create an account for the coaches. Share the sign-in credentials privately.
5. Copy the project URL and its **publishable** API key into [`config.js`](./config.js). The publishable key is intended for browser use; access is restricted by the database policies. Never use a secret or service-role key in this app.
6. Push the files to a GitHub repository, then enable **Settings → Pages** and publish from the `main` branch, root folder. Share the resulting Pages URL and assessor account with the coaches.

The app and database are separate: GitHub Pages hosts the interface, while Supabase stores the shared scores. Keep Supabase backups enabled and only invite trusted assessors.

## Run locally

After configuring `config.js`, serve the project folder with any static web server and open its URL. Opening `index.html` directly may not work in every browser because of module and network restrictions.
