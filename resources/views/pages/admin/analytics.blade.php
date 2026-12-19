<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Reports &amp; Analytics · SmartCampus Admin Console</title>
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
<body data-layout="admin" data-page="analytics">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="print-header">
          <h1>SmartCampus — Complaint report</h1>
          <p id="printMeta">Northbridge University · Campus Operations Office</p>
        </div>

        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-chart-pie"></i>Reports &amp; analytics</p>
            <h1 class="page-title">Reports &amp; analytics</h1>
            <p class="page-subtitle" id="reportSubtitle">Complaint trends, department performance and resolution times.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-light" id="exportCsvBtn"><i class="fa-solid fa-file-csv"></i>Export CSV</button>
            <button type="button" class="btn btn-primary" id="printBtn"><i class="fa-solid fa-print"></i>Print report</button>
          </div>
        </div>

        <!-- INTEGRATION: GET /api/admin/reports?from=&to=&department=&category=&priority= -->
        <section class="panel mb-3 no-print">
          <form id="reportFilters" class="filter-bar" novalidate>
            <div class="form-field">
              <label class="form-label" for="fromDate">From</label>
              <input class="form-control" type="date" id="fromDate" name="from" required data-label="Start date">
            </div>
            <div class="form-field">
              <label class="form-label" for="toDate">To</label>
              <input class="form-control" type="date" id="toDate" name="to" required data-label="End date">
            </div>
            <div class="form-field">
              <label class="form-label" for="filterDept">Department</label>
              <select class="form-select" id="filterDept" name="department"></select>
            </div>
            <div class="form-field">
              <label class="form-label" for="filterCat">Category</label>
              <select class="form-select" id="filterCat" name="category"></select>
            </div>
            <div class="form-field">
              <label class="form-label" for="filterPri">Priority</label>
              <select class="form-select" id="filterPri" name="priority"></select>
            </div>
            <div class="filter-actions">
              <button type="button" class="btn btn-light" id="resetFilters">Reset</button>
              <button type="submit" class="btn btn-primary"><i class="fa-solid fa-filter"></i>Apply</button>
            </div>
          </form>
          <div class="preset-row" id="presetRow">
            <span>Quick ranges:</span>
            <button type="button" class="query-chip" data-preset="30">Last 30 days</button>
            <button type="button" class="query-chip" data-preset="90">Last 3 months</button>
            <button type="button" class="query-chip" data-preset="180">Last 6 months</button>
            <button type="button" class="query-chip is-active" data-preset="365">Last 12 months</button>
          </div>
        </section>

        <section class="stat-grid mb-3" aria-label="Report summary">
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Total complaints</p><span class="stat-icon tone-blue"><i class="fa-solid fa-clipboard-list"></i></span></div>
            <p class="stat-value" id="rTotal">0</p>
            <p class="stat-meta mb-0" id="rRange">Selected period</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Resolved</p><span class="stat-icon tone-green"><i class="fa-solid fa-circle-check"></i></span></div>
            <p class="stat-value" id="rResolved">0</p>
            <p class="stat-meta mb-0" id="rRate">0% resolution rate</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Open</p><span class="stat-icon tone-amber"><i class="fa-solid fa-hourglass-half"></i></span></div>
            <p class="stat-value" id="rOpen">0</p>
            <p class="stat-meta mb-0">Not yet resolved</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Avg. resolution time</p><span class="stat-icon tone-violet"><i class="fa-regular fa-clock"></i></span></div>
            <p class="stat-value" id="rAvg">—</p>
            <p class="stat-meta mb-0">Submission to resolution</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Critical</p><span class="stat-icon tone-red"><i class="fa-solid fa-circle-exclamation"></i></span></div>
            <p class="stat-value" id="rCritical">0</p>
            <p class="stat-meta mb-0">Critical priority complaints</p>
          </div>
        </section>

        <div class="row g-3 mb-3">
          <div class="col-xl-8">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Complaint trends</h2>
                  <p class="panel-subtitle" id="trendSubtitle">Submitted vs. resolved complaints</p>
                </div>
              </div>
              <div class="panel-body"><div class="chart-box"><canvas id="trendChart"></canvas></div></div>
            </section>
          </div>
          <div class="col-xl-4">
            <section class="panel h-100">
              <div class="panel-header"><h2 class="panel-title">By category</h2></div>
              <div class="panel-body">
                <div class="chart-box is-doughnut"><canvas id="rCategoryChart"></canvas></div>
                <ul id="rCategoryLegend"></ul>
              </div>
            </section>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-lg-6">
            <section class="panel h-100">
              <div class="panel-header"><h2 class="panel-title">By priority</h2></div>
              <div class="panel-body"><div class="chart-box is-sm"><canvas id="rPriorityChart"></canvas></div></div>
            </section>
          </div>
          <div class="col-lg-6">
            <section class="panel h-100">
              <div class="panel-header"><h2 class="panel-title">By campus location</h2></div>
              <div class="panel-body"><div class="chart-box is-sm"><canvas id="rCampusChart"></canvas></div></div>
            </section>
          </div>
        </div>

        <div class="row g-3 mb-3">
          <div class="col-xl-6">
            <section class="panel h-100">
              <div class="panel-header"><h2 class="panel-title">By department</h2></div>
              <div class="panel-body"><div class="chart-box"><canvas id="rDeptChart"></canvas></div></div>
            </section>
          </div>
          <div class="col-xl-6">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Department resolution performance</h2>
                  <p class="panel-subtitle">Resolved vs. open, with average days to resolve</p>
                </div>
              </div>
              <div class="panel-body"><div class="chart-box"><canvas id="rPerfChart"></canvas></div></div>
            </section>
          </div>
        </div>

        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Department summary</h2>
              <p class="panel-subtitle">Figures for the selected filters</p>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table-app">
              <thead>
                <tr><th>Department</th><th>Total</th><th>Resolved</th><th>Open</th><th>Resolution rate</th><th>Avg. resolution time</th></tr>
              </thead>
              <tbody id="rDeptBody">
                <tr><td colspan="6" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading report…</td></tr>
              </tbody>
            </table>
          </div>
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
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.js"></script>
  <script src="{{ asset('assets/js/mock-data.js') }}"></script>
  <script src="{{ asset('assets/js/api.js') }}"></script>
  <script src="{{ asset('assets/js/main.js') }}"></script>
  <script src="{{ asset('assets/js/validation.js') }}"></script>
  <script src="{{ asset('assets/js/charts.js') }}"></script>
  <script src="{{ asset('assets/js/admin.js') }}"></script>
</body>
</html>
