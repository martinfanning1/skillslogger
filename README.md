# GAA Skills Logger

A mobile-friendly, static web app for recording GAA skills assessments. It can be hosted on GitHub Pages; Supabase provides the shared database and assessor sign-in.

The coach-facing [How to use guide](./how-to.html) includes illustrated steps for recording, filtering, correcting, and exporting results. CSV export and score reset controls are shown only to administrator accounts.

## Assessment format

- Coaches select **Hurling** or **Gaelic Football** first; the skill menu then shows only skills for that code.
- **Hurling:** Dribble (2 points maximum), Ground Strike – Stationary Position (2 points maximum), and Chest Catch (2 points maximum).
- **Gaelic Football:** Punt Kick (three attempts with each foot), Body Catch (six attempts), and Hand Pass (three attempts with each hand). Each successful attempt is worth one point, for a maximum of 6 per skill.

Each assessment is saved with the player, code, skill, score breakdown, total, and timestamp. The recent-assessments view can be filtered by player, code, and skill. Coaches can edit a recorded assessment; every change keeps the before-and-after values, time, and account in a viewable audit history. If two coaches edit the same assessment at once, the app detects the conflict rather than silently overwriting the first change. An administrator can use **Export CSV** to download the complete current dataset for importing into another system. The CSV includes the code and up to six attempt columns, plus `success_rate_percent` (for example, `3 / 6` exports as `50%`).

## Set up the shared database

1. Create a free Supabase project.
2. In the Supabase SQL Editor, run the contents of [`supabase.sql`](./supabase.sql). If you already ran an earlier version, rerun the updated script to add the code and Football fields. Existing assessment rows are migrated as Hurling; scores and edit history are preserved. Apply the SQL migration before deploying the updated app.
3. Add the player names to the `public.players` table using the Supabase Table Editor. The app loads this roster only after sign-in; names are no longer bundled in its public JavaScript.
4. In Supabase Authentication, disable public sign-ups and create an account for the coaches. Share the sign-in credentials privately.
5. Copy the project URL and its **publishable** API key into [`config.js`](./config.js). The publishable key is intended for browser use; access is restricted by the database policies. Never use a secret or service-role key in this app.
6. Push the files to a GitHub repository, then enable **Settings → Pages** and publish from the `main` branch, root folder. Share the resulting Pages URL and assessor account with the coaches.

### Enable the admin reset

After running the SQL script and creating the account that should be an administrator, add that account to the admin list in the Supabase SQL Editor. Replace the email below with the administrator's Supabase Auth email:

```sql
insert into public.skill_logger_admins (user_id)
select id from auth.users where email = 'admin@example.com'
on conflict (user_id) do nothing;
```

Only listed admins see **Clear all scores**. Clearing requires downloading a CSV backup and typing `CLEAR ALL SCORES`; it permanently deletes assessments and their edit history, but leaves the player roster intact. If coaches share the same login, anyone with those credentials has the same admin access. Use an individual account for the administrator if reset access should be restricted to one person.

The app and database are separate: GitHub Pages hosts the interface, while Supabase stores the shared scores. Keep Supabase backups enabled and only invite trusted assessors.

## Run locally

After configuring `config.js`, serve the project folder with any static web server and open its URL. Opening `index.html` directly may not work in every browser because of module and network restrictions.
