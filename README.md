update
# SmartCampus — AI-Based Smart Campus Problem Reporting & Resolution System

Frontend for a university semester project. Students report campus facility problems (Wi-Fi, electrical, furniture, labs, plumbing, cleaning, security…) and administrators review AI recommendations, assign departments and track every complaint to resolution.

> **Frontend phase only.** All data is sample data and all AI results are browser-generated samples. They are clearly labelled in the UI. The Laravel backend, Oracle 19c database, Python Flask AI service, Sentence Transformers, Scikit-learn and ChromaDB will be connected in the next phase.

---

## Technology

| Layer | Used |
|---|---|
| Markup & styles | HTML5, CSS3 (custom design system on top of Bootstrap 5.3) |
| Components & grid | Bootstrap 5.3 (CDN) |
| Icons | Font Awesome 6.5 (CDN) |
| Charts | Chart.js 4.4 (CDN) |
| Logic | Vanilla JavaScript (no frameworks) |
| Font | Inter (Google Fonts) |

An internet connection is required for the CDN libraries, fonts and campus photos.

---

## How to run

**Option A — VS Code Live Server (recommended)**
1. Open the `smart-campus-system` folder in VS Code.
2. Install the *Live Server* extension.
3. Right-click `/` → **Open with Live Server**.

**Option B — Python**
```bash
cd smart-campus-system
python -m http.server 5500
```
Then open <http://localhost:5500>.

**Option C** — double-click `/`. Most features work, but a local server is more reliable.

### Demo accounts

| Portal | Login | Password |
|---|---|---|
| Student | `FA24-BSCS-112` or `ayesha.khan@uni.edu.pk` | `Student@123` |
| Admin | `admin@uni.edu.pk` | `Admin@123` |

Both login pages have a **Use demo** button. You can also register a new student account.

To restore the original sample data, use **Profile → Demo data → Reset data** in either portal.

---

## Folder structure

```
smart-campus-system/
├── /                  Landing page (portal selection)
├── README.md
├── student/
│   ├── /admin/login              Page 1  – Login
│   ├── /student/register           Page 1  – Registration
│   ├── /student/dashboard          Page 2  – Student dashboard
│   ├── /student/report-problem     Page 3  – Report campus problem
│   ├── /student/ai-analysis        Page 4  – AI complaint analysis (sample)
│   ├── /student/complaint-tracking Page 5  – Complaint tracking + timeline
│   ├── /student/feedback-history   Page 6  – History, search, filters, feedback
│   └── /student/profile            Profile, password, notifications
├── admin/
│   ├── /admin/login              Admin login
│   ├── /student/dashboard          Page 7  – Admin dashboard (4 charts)
│   ├── /admin/students           Page 8  – Student management
│   ├── /admin/complaints         Page 9  – Complaint management
│   ├── /admin/departments        Page 10 – Department management
│   ├── ai-management.html      Page 11 – AI classification + ChromaDB (sample)
│   ├── /admin/analytics          Page 12 – Reports & analytics, CSV, print
│   └── /student/profile            Profile, password, integrations
└── assets/
    ├── css/
    │   ├── style.css           Design tokens, components, layout, auth, landing
    │   ├── student.css         Student-only components
    │   ├── admin.css           Admin-only components (navy sidebar theme)
    │   └── responsive.css      Page breakpoints + print styles (load last)
    ├── js/
    │   ├── mock-data.js        Reference lists + deterministic sample data
    │   ├── api.js              Service layer — the ONLY place data is read/written
    │   ├── main.js             Layout (sidebar/topbar), UI helpers, modals, toasts, tables
    │   ├── validation.js       Declarative form validation
    │   ├── charts.js           Chart.js wrappers + aggregation helpers
    │   ├── student.js          Student page controllers
    │   └── admin.js            Admin page controllers
    └── images/
        └── favicon.svg
```

Script order on every page: `bootstrap → (chart.js) → mock-data → api → main → validation → charts → student | admin`.

---

## Implemented functionality

**Shared**
- Separate student and admin layouts (light sidebar for students, navy sidebar for admins), collapsible sidebar (state remembered), off-canvas mobile navigation
- Topbar search (press `/`), notifications dropdown with unread count, account menu
- Route guard — student pages require a student session and admin pages an admin session
- Toasts, confirmation dialogs (logout, deactivate, reset), loading buttons, skeleton loaders, empty states
- Declarative validation with inline messages, password strength meter, character counters
- Subtle animations: page entrance, card hover, dropdowns, modals, chart rendering (respects *reduced motion*)

**Student portal**
- Login (remember me, password toggle, forgot password dialog) and registration with full validation
- Dashboard: welcome banner, profile summary, KPI cards, recent complaints, status doughnut, activity feed, notifications
- Report form: sections, dependent campus → building select, impact cards, drag-and-drop photo upload with preview, character counter, success dialog showing the sample AI result
- AI analysis: predicted category, priority, department, confidence ring, category probabilities, explanation, keywords, similar complaints, planned pipeline
- Tracking: 5-stage progress stepper, administrative updates timeline, resolution details, filterable table
- History: search, status and category filters, pagination, details dialog, star-rating feedback (resolved complaints only)

**Admin console**
- Dashboard: 6 KPIs, line, doughnut and two bar charts, recent and critical complaints, department performance, activity feed
- Students: search, department and status filters, pagination, add, edit, view, activate/deactivate, CSV export
- Complaints: status tabs with counts, filters, details dialog with AI recommendation panel, *Apply AI suggestions*, change category/priority/department/status, student updates, internal notes, resolution details, CSV export
- Departments: add, edit, view, activate/deactivate, category assignment, contact details, performance
- AI management: accuracy KPIs, performance and accuracy charts, prediction history with confirm/correct review, category → department mapping, ChromaDB sample panel with similarity search
- Analytics: date range, quick ranges, department/category/priority filters, 7 charts, department summary, **working CSV export** and **print report**

---

## Backend integration guide (Laravel + Flask)

1. **All data access is in `assets/js/api.js`.** Pages never touch storage directly. Every method returns a Promise, so each one can be replaced by a `fetch()` call without changing page code.
2. Search the code for **`INTEGRATION:`** — each marker names the planned endpoint, for example:
   - `POST /login`, `POST /register`, `POST /logout`, `POST /forgot-password`
   - `GET|POST /api/complaints`, `PATCH /api/admin/complaints/{id}`, `POST /api/complaints/{id}/feedback`
   - `GET /api/complaints/{id}/analysis` (Laravel → Flask), `POST /ai/similar` (Flask → ChromaDB)
   - `GET|POST|PUT /api/admin/students`, `/api/admin/departments`, `PUT /api/admin/category-mapping`
3. **Sidebar and topbar** are rendered by `main.js` → move them into Blade partials (`@include('partials.sidebar')`).
4. **Validation rules** are HTML attributes (`required`, `data-rule="uniEmail"`, `data-match`…), so they survive in Blade templates. `Validation.applyServerErrors(form, errors)` maps a Laravel 422 response onto the same field UI (snake_case → camelCase).
5. **Forms** have stable `id` and `name` attributes that match the expected request fields.
6. **Remove the sample AI engine** in `api.js` (the `AI` block) once the Flask service returns `{ category, priority, department, confidence, similar[] }`.

### About localStorage
`localStorage` / `sessionStorage` are used **only** to keep demo interactions between page loads (and the demo session). They are not a database replacement — the Oracle 19c database will store all data in production.

---

## Design system

Colours, radii, shadows and spacing are CSS custom properties at the top of `style.css` (`--sc-navy`, `--sc-blue`, `--sc-bg`, …). Change a token once and every page updates.

| Token | Value |
|---|---|
| Primary (navy) | `#172554` |
| Secondary (blue) | `#2563EB` |
| Background | `#F8FAFC` |
| Text / secondary text | `#0F172A` / `#64748B` |
| Borders | `#E2E8F0` |

---

## Credits

Campus photos from [Unsplash](https://unsplash.com) (loaded as CSS backgrounds with solid-colour fallbacks, so a missing photo never shows a broken image). Icons by Font Awesome. Charts by Chart.js. UI components by Bootstrap.

© 2026 — University semester project (frontend phase).
