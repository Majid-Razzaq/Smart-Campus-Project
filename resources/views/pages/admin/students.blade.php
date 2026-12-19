<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Students · SmartCampus Admin Console</title>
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
<body data-layout="admin" data-page="students">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-user-graduate"></i>Student management</p>
            <h1 class="page-title">Students</h1>
            <p class="page-subtitle">Manage student accounts that can report campus problems.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-light" id="exportStudentsBtn"><i class="fa-solid fa-file-csv"></i>Export CSV</button>
            <button type="button" class="btn btn-primary" id="addStudentBtn"><i class="fa-solid fa-user-plus"></i>Add student</button>
          </div>
        </div>

        <section class="stat-grid mb-3" aria-label="Student summary">
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Registered students</p><span class="stat-icon tone-blue"><i class="fa-solid fa-users"></i></span></div>
            <p class="stat-value" id="sTotal">0</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Active accounts</p><span class="stat-icon tone-green"><i class="fa-solid fa-user-check"></i></span></div>
            <p class="stat-value" id="sActive">0</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Deactivated</p><span class="stat-icon tone-red"><i class="fa-solid fa-user-slash"></i></span></div>
            <p class="stat-value" id="sInactive">0</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Students with open complaints</p><span class="stat-icon tone-amber"><i class="fa-solid fa-clipboard-list"></i></span></div>
            <p class="stat-value" id="sReporting">0</p>
          </div>
        </section>

        <!-- INTEGRATION: GET /api/admin/students?search=&department=&status=&page= -->
        <section class="panel">
          <div class="toolbar">
            <div class="search-field">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" class="form-control" id="studentSearch" placeholder="Search name, ID or email…" aria-label="Search students">
            </div>
            <select class="form-select" id="studentDept" aria-label="Filter by department"></select>
            <select class="form-select" id="studentStatus" aria-label="Filter by account status">
              <option value="">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <span class="toolbar-spacer"></span>
            <span class="result-count" id="studentCount"></span>
          </div>
          <div class="table-wrap">
            <table class="table-app">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Student ID</th>
                  <th>Email</th>
                  <th>Department</th>
                  <th>Semester</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody id="studentsBody">
                <tr><td colspan="8" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading students…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-footer" id="studentsPager"></div>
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
