# SmartCampus — Laravel 13 Backend

Laravel 13 backend integrated into the existing frontend **without changing the UI**.
The pages, styles and page scripts (`student.js`, `admin.js`, `main.js`, `charts.js`,
`validation.js`) are byte-identical; only the service layer (`public/assets/js/api.js`)
was rewritten to call the Laravel API instead of localStorage.

## ⚠ Required environment changes (read first)

| Requirement | Your environment | Action needed |
|---|---|---|
| **PHP 8.3+** (Laravel 13 dropped PHP 8.2) | PHP 8.2.12 stated; no working PHP found on this machine (`C:\xampp` exists but contains no PHP) | Install PHP **8.3 or 8.4** (e.g. XAMPP with PHP 8.3, or php.net zip + Apache/`artisan serve`) |
| **Composer 2** | Not installed | Install from getcomposer.org |
| **Oracle Instant Client + `oci8` PHP extension** | Not installed | Install Oracle Instant Client 19c+ and enable `extension=oci8_19` (build matching your PHP); `yajra/laravel-oci8` requires it |
| Oracle 19c reachable + schema user | — | Create a `smartcampus` user with CREATE SESSION/TABLE/SEQUENCE and quota |

Laravel was **not** downgraded and the database was **not** changed, per project requirements.
`composer.json` pins `php ^8.3`, `laravel/framework ^13.0`, `yajra/laravel-oci8 ^13.0`,
`yajra/laravel-datatables-oracle ^13.0`. A `sqlite` connection exists only as a dev/test
fallback (the test suite uses it); production targets Oracle 19c.

## Install

```bash
composer install
copy .env.example .env          # then fill in the DB_* values
php artisan key:generate
php artisan migrate --seed      # creates tables, sequences, and loads the demo dataset
php artisan storage:link        # serves complaint photo attachments
php artisan serve               # http://127.0.0.1:8000
php artisan test                # smoke suite (runs on in-memory SQLite)
```

## Vercel session configuration

The student login is a Laravel session login, not a token login. Vercel instances
can be replaced or scaled independently, so file sessions are not shared between
requests. Keep sessions in the same cloud MySQL database as the application and
use a stable application key across deployments.

In **Vercel → Project → Settings → Environment Variables**, set these for the
Production environment (and Preview too, if previews use real accounts):

| Variable | Value |
|---|---|
| `SESSION_DRIVER` | `database` |
| `SESSION_CONNECTION` | `mysql` (or omit to use `DB_CONNECTION`) |
| `SESSION_TABLE` | `sessions` |
| `SESSION_SECURE_COOKIE` | `true` |
| `SESSION_SAME_SITE` | `lax` |
| `SESSION_DOMAIN` | Leave unset for host-only cookies; do not set it to a Vercel preview hostname |
| `APP_URL` | The exact canonical HTTPS origin used by students, e.g. `https://campus.example.edu` |
| `APP_KEY` | One stable Laravel key, identical across all production instances/deployments |

Also configure `DB_CONNECTION=mysql` and the Enzonic MySQL connection variables.
Do not use `SESSION_DRIVER=file` or `array` in production. Apply migrations to
the production database once (using the project's release/deployment workflow)
so the `sessions` table exists; the migration is
`database/migrations/2026_12_29_162845_create_sessions_table.php`. Then redeploy
the Vercel project so the environment variables take effect. Do not run
`migrate:fresh` against the live database.

After deploying, check DevTools → Application → Cookies: `smartcampus_session`
should be present for the exact hostname, with `Path=/`, `Secure`, and
`SameSite=Lax`. A successful login should return `Set-Cookie`; the subsequent
`GET /student/dashboard` request should send that cookie and return the dashboard
(200), not a 302 to `/student/login`.

Demo sign-ins (same as the static prototype):

- Student: `FA24-BSCS-112` / `Student@123` (email also works)
- Admin: `admin@uni.edu.pk` / `Admin@123`

## How the integration works

- **Routes keep the prototype's literal paths** (`/student/dashboard`, `/admin/complaints`, …)
  so every relative link baked into the pages and `main.js` works unchanged. See `routes/web.php`.
- Each Blade page (converted 1:1 from the HTML in `resources/views/pages/`) embeds
  `#boot-data` (session + sidebar badge counts, `resources/views/partials/boot.blade.php`),
  which `api.js` reads synchronously — the page scripts' synchronous
  `Api.auth.current()` / `Api.navCounts()` calls still work.
- All data flows through session-authenticated JSON endpoints under `/api` (CSRF-protected,
  two guards: `student` and `admin`; see `config/auth.php`).
- **Yajra DataTables**: `/api/admin/datatables/students` and `/api/admin/datatables/complaints`
  speak the full DataTables server-side protocol (`app/Http/Controllers/Api/DataTablesController.php`).
- **Database** (`database/migrations/`): `students`, `admins`, `departments`, `categories`
  (category→department routing), `complaints`, `complaint_events` (timeline),
  `complaint_notes`, `feedback`, `activity_logs`. Business keys (`CMP-1241`, `DEP-01`)
  come from Oracle sequences. The seeder loads `database/data/seed.json` — the exact
  dataset the prototype generated, so all dashboards look identical.
- **Security**: hashed passwords, FormRequest validation on every write, per-owner
  scoping of student data, login throttling, attachment uploads decoded and
  re-verified server-side, generic forgot-password response.
- The **"Reset demo data"** button re-runs the seeder; it works only while
  `APP_DEMO_ENABLED=true`. Set it to `false` in production.

## Future Python (Flask) AI service — structure only

`app/Services/Ai/AiAnalyzer.php` is the contract. Today `AI_DRIVER=keyword` binds
`KeywordAiAnalyzer` (a PHP port of the prototype's classifier, so AI analysis works now).
When the Flask service (Scikit-learn + Sentence Transformers + ChromaDB) exists, set
`AI_DRIVER=flask` and `AI_SERVICE_URL`; `FlaskAiAnalyzer` documents the two endpoints it
expects (`POST /ai/analyze`, `POST /ai/similar`) and falls back to the keyword analyzer
on any failure.

## What stayed as-is

- The static prototype (`/`, `student/`, `admin/`, `assets/`) is untouched and
  still works standalone. The Laravel app serves its own copy from `public/assets/`
  (only `api.js` differs). Once you adopt the backend, treat the root HTML files as
  the design reference and edit the Blade views going forward.
- `mock-data.js` is still loaded for its `reference` lookup lists (categories, campuses,
  statuses) used by the page scripts; its seed generator is no longer called.
