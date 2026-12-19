<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Dashboard · SmartCampus Admin Console</title>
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
<body data-layout="admin" data-page="dashboard">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-regular fa-calendar"></i><span id="adminToday">Today</span></p>
            <h1 class="page-title" id="adminGreeting">Operations overview</h1>
            <p class="page-subtitle">Live picture of campus complaints, AI recommendations and department workload.</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-light" href="/admin/analytics"><i class="fa-solid fa-chart-pie"></i>Reports</a>
            <a class="btn btn-primary" href="/admin/complaints"><i class="fa-solid fa-clipboard-list"></i>Manage complaints</a>
          </div>
        </div>

        <section class="stat-grid is-6 mb-3" aria-label="Key figures">
          <a class="stat-card" href="/admin/complaints">
            <div class="stat-head"><p class="stat-label">Total complaints</p><span class="stat-icon tone-blue"><i class="fa-solid fa-clipboard-list"></i></span></div>
            <p class="stat-value" id="statTotal">0</p>
            <p class="stat-meta mb-0" id="statTotalMeta">All time</p>
          </a>
          <a class="stat-card" href="/admin/complaints?status=submitted">
            <div class="stat-head"><p class="stat-label">Pending</p><span class="stat-icon tone-slate"><i class="fa-solid fa-hourglass-half"></i></span></div>
            <p class="stat-value" id="statPending">0</p>
            <p class="stat-meta mb-0" id="statPendingMeta">Submitted or under review</p>
          </a>
          <a class="stat-card" href="/admin/complaints?status=in-progress">
            <div class="stat-head"><p class="stat-label">In progress</p><span class="stat-icon tone-amber"><i class="fa-solid fa-screwdriver-wrench"></i></span></div>
            <p class="stat-value" id="statProgress">0</p>
            <p class="stat-meta mb-0">Assigned or being fixed</p>
          </a>
          <a class="stat-card" href="/admin/complaints?status=resolved">
            <div class="stat-head"><p class="stat-label">Resolved</p><span class="stat-icon tone-green"><i class="fa-solid fa-circle-check"></i></span></div>
            <p class="stat-value" id="statResolved">0</p>
            <p class="stat-meta mb-0" id="statResolvedMeta">Resolution rate</p>
          </a>
          <a class="stat-card is-critical" href="/admin/complaints?priority=critical">
            <div class="stat-head"><p class="stat-label">Critical open</p><span class="stat-icon tone-red"><i class="fa-solid fa-circle-exclamation"></i></span></div>
            <p class="stat-value" id="statCritical">0</p>
            <p class="stat-meta mb-0">Need immediate attention</p>
          </a>
          <a class="stat-card" href="/admin/analytics">
            <div class="stat-head"><p class="stat-label">Avg. resolution time</p><span class="stat-icon tone-violet"><i class="fa-regular fa-clock"></i></span></div>
            <p class="stat-value" id="statAvg">—</p>
            <p class="stat-meta mb-0" id="statAvgMeta">From submission to resolution</p>
          </a>
        </section>

        <div class="row g-3 mb-3">
          <div class="col-xl-8">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Complaints overview</h2>
                  <p class="panel-subtitle">Submitted vs. resolved complaints per month</p>
                </div>
                <div class="segmented" id="overviewRange" role="group" aria-label="Chart range">
                  <button type="button" data-range="6" class="is-active">6 months</button>
                  <button type="button" data-range="12">12 months</button>
                </div>
              </div>
              <div class="panel-body">
                <div class="chart-summary" id="overviewSummary"></div>
                <div class="chart-box"><canvas id="overviewChart"></canvas></div>
              </div>
            </section>
          </div>
          <div class="col-xl-4">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Complaints by category</h2>
                  <p class="panel-subtitle">Click a category to hide it</p>
                </div>
              </div>
              <div class="panel-body">
                <div class="chart-box is-doughnut"><canvas id="categoryChart"></canvas></div>
                <ul id="categoryLegend"></ul>
              </div>
            </section>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-xl-8">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Recent complaints</h2>
                  <p class="panel-subtitle">Latest submissions across all campuses</p>
                </div>
                <a class="panel-link" href="/admin/complaints">View all <i class="fa-solid fa-arrow-right"></i></a>
              </div>
              <div class="table-wrap">
                <table class="table-app">
                  <thead>
                    <tr><th>ID</th><th>Student</th><th>Complaint</th><th>Category</th><th>AI priority</th><th>Status</th><th class="text-end">Action</th></tr>
                  </thead>
                  <tbody id="recentBody">
                    <tr><td colspan="7" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading complaints…</td></tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
          <div class="col-xl-4">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title"><i class="fa-solid fa-circle-exclamation text-danger"></i>Critical complaints</h2>
                  <p class="panel-subtitle">Open safety-related issues</p>
                </div>
                <a class="panel-link" href="/admin/complaints?priority=critical">All <i class="fa-solid fa-arrow-right"></i></a>
              </div>
              <div class="panel-body"><ul class="critical-list" id="criticalList"></ul></div>
            </section>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-xl-7">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Department workload</h2>
                  <p class="panel-subtitle">Assigned, open and resolved complaints per department</p>
                </div>
                <a class="panel-link" href="/admin/departments">Departments <i class="fa-solid fa-arrow-right"></i></a>
              </div>
              <div class="table-wrap">
                <table class="table-app">
                  <thead>
                    <tr><th>Department</th><th>Assigned</th><th>Open</th><th>Resolved</th><th>Resolution rate</th><th>Avg. time</th></tr>
                  </thead>
                  <tbody id="deptPerfBody">
                    <tr><td colspan="6" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading departments…</td></tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
          <div class="col-xl-5">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Recent administrative activity</h2>
                  <p class="panel-subtitle">Actions by administrators and departments</p>
                </div>
              </div>
              <div class="panel-body"><ul class="activity-list" id="adminActivity"></ul></div>
            </section>
          </div>
        </div>
      </main>

      <footer class="app-footer">
        <span>© 2026 Northbridge University · SmartCampus Admin Console</span>
        <span>Frontend demo with sample data</span>
      </footer>
    </div>
  </div>
  @include('partials.boot')

  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js"></script>
  <script src="{{ asset('assets/js/mock-data.js') }}"></script>
  <script src="{{ asset('assets/js/api.js') }}"></script>
  <script src="{{ asset('assets/js/main.js') }}"></script>
  <script src="{{ asset('assets/js/validation.js') }}"></script>
  <script src="{{ asset('assets/js/charts.js') }}"></script>
  <script src="{{ asset('assets/js/admin.js') }}"></script>
</body>
</html>
