<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Complaints · SmartCampus Admin Console</title>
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
<body data-layout="admin" data-page="complaints">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-clipboard-list"></i>Complaint management</p>
            <h1 class="page-title">Complaints</h1>
            <p class="page-subtitle">Review AI recommendations, assign departments, update status and record resolutions. AI suggestions are only recommendations — you make the final decision.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-light" id="exportComplaintsBtn"><i class="fa-solid fa-file-csv"></i>Export CSV</button>
          </div>
        </div>

        <!-- INTEGRATION: GET /api/admin/complaints?status=&category=&priority=&department=&search=&page= -->
        <section class="panel">
          <div class="px-3 px-md-4 pt-2">
            <div class="tabs-line" id="statusTabs" role="tablist" aria-label="Filter by status"></div>
          </div>
          <div class="toolbar">
            <div class="search-field">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" class="form-control" id="complaintSearch" placeholder="Search ID, title, student or building…" aria-label="Search complaints">
            </div>
            <select class="form-select" id="filterCategory" aria-label="Filter by category"></select>
            <select class="form-select" id="filterPriority" aria-label="Filter by priority"></select>
            <select class="form-select" id="filterDepartment" aria-label="Filter by recommended department"></select>
            <button type="button" class="btn btn-ghost btn-sm" id="clearFilters"><i class="fa-solid fa-xmark"></i>Clear</button>
            <span class="toolbar-spacer"></span>
            <span class="result-count" id="complaintCount"></span>
          </div>
          <div class="table-wrap">
            <table class="table-app">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Student</th>
                  <th>Complaint</th>
                  <th>Category</th>
                  <th>AI priority</th>
                  <th>Recommended dept.</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="complaintsBody">
                <tr><td colspan="9" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading complaints…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-footer" id="complaintsPager"></div>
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
