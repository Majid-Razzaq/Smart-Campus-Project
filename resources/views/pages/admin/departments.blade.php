<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Departments · SmartCampus Admin Console</title>
  <link rel="icon" href="{{ asset('assets/images/favicon.svg') }}" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" rel="stylesheet">
  <link href="{{ asset('assets/css/style.css') }}" rel="stylesheet">
  <link href="{{ asset('assets/css/admin.css') }}" rel="stylesheet">
  <link href="{{ asset('assets/css/responsive.css') }}" rel="stylesheet">
</head>
<body data-layout="admin" data-page="departments">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-building"></i>Department management</p>
            <h1 class="page-title">Departments</h1>
            <p class="page-subtitle">Departments that resolve complaints, the categories routed to them and their performance.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-primary" id="addDeptBtn"><i class="fa-solid fa-plus"></i>Add department</button>
          </div>
        </div>

        <section class="stat-grid mb-3" aria-label="Department summary">
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Departments</p><span class="stat-icon tone-blue"><i class="fa-solid fa-building"></i></span></div>
            <p class="stat-value" id="dTotal">0</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Active</p><span class="stat-icon tone-green"><i class="fa-solid fa-circle-check"></i></span></div>
            <p class="stat-value" id="dActive">0</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Open assigned complaints</p><span class="stat-icon tone-amber"><i class="fa-solid fa-screwdriver-wrench"></i></span></div>
            <p class="stat-value" id="dOpen">0</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Overall resolution rate</p><span class="stat-icon tone-violet"><i class="fa-solid fa-chart-line"></i></span></div>
            <p class="stat-value" id="dRate">0%</p>
          </div>
        </section>

        <!-- INTEGRATION: GET /api/admin/departments -->
        <section class="panel">
          <div class="toolbar">
            <div class="search-field">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" class="form-control" id="deptSearch" placeholder="Search name, code or head…" aria-label="Search departments">
            </div>
            <select class="form-select" id="deptCategory" aria-label="Filter by category"></select>
            <select class="form-select" id="deptStatus" aria-label="Filter by status">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <span class="toolbar-spacer"></span>
            <span class="result-count" id="deptCount"></span>
          </div>
          <div class="table-wrap">
            <table class="table-app">
              <thead>
                <tr>
                  <th>Department</th>
                  <th>Assigned categories</th>
                  <th>Contact</th>
                  <th>Status</th>
                  <th>Total assigned</th>
                  <th>Resolved</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="deptBody">
                <tr><td colspan="7" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading departments…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-footer" id="deptPager"></div>
        </section>
      </main>

      <footer class="app-footer">
        <span>© 2026 Northbridge University · SmartCampus Admin Console</span>
        <span>Frontend demo with sample data</span>
      </footer>
    </div>
  </div>
  @include('partials.boot')

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="{{ asset('assets/js/mock-data.js') }}"></script>
  <script src="{{ asset('assets/js/api.js') }}"></script>
  <script src="{{ asset('assets/js/main.js') }}"></script>
  <script src="{{ asset('assets/js/validation.js') }}"></script>
  <script src="{{ asset('assets/js/charts.js') }}"></script>
  <script src="{{ asset('assets/js/admin.js') }}"></script>
</body>
</html>
