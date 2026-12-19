<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Dashboard · SmartCampus Student Portal</title>
  <link rel="icon" href="{{ asset('assets/images/favicon.svg') }}" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" rel="stylesheet">
  <link href="{{ asset('assets/css/style.css') }}" rel="stylesheet">
  <link href="{{ asset('assets/css/student.css') }}" rel="stylesheet">
  <link href="{{ asset('assets/css/responsive.css') }}" rel="stylesheet">
</head>
<body data-layout="student" data-page="dashboard">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-regular fa-calendar"></i><span id="todayLabel">Today</span></p>
            <h1 class="page-title" id="welcomeTitle">Welcome back</h1>
            <p class="page-subtitle">Report campus problems, follow their progress and rate how they were resolved.</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-light" href="/student/complaint-tracking"><i class="fa-solid fa-route"></i>Track complaints</a>
            <a class="btn btn-primary" href="/student/report-problem"><i class="fa-solid fa-circle-plus"></i>Report a problem</a>
          </div>
        </div>

        <section class="stat-grid mb-3" aria-label="Complaint summary">
          <a class="stat-card" href="/student/feedback-history">
            <div class="stat-head"><p class="stat-label">Total complaints</p><span class="stat-icon tone-blue"><i class="fa-solid fa-clipboard-list"></i></span></div>
            <p class="stat-value" id="statTotal">0</p>
            <p class="stat-meta mb-0" id="statTotalMeta">All complaints you have submitted</p>
          </a>
          <a class="stat-card" href="/student/feedback-history?status=pending">
            <div class="stat-head"><p class="stat-label">Pending</p><span class="stat-icon tone-slate"><i class="fa-solid fa-hourglass-half"></i></span></div>
            <p class="stat-value" id="statPending">0</p>
            <p class="stat-meta mb-0">Submitted or under review</p>
          </a>
          <a class="stat-card" href="/student/feedback-history?status=active">
            <div class="stat-head"><p class="stat-label">In progress</p><span class="stat-icon tone-amber"><i class="fa-solid fa-screwdriver-wrench"></i></span></div>
            <p class="stat-value" id="statProgress">0</p>
            <p class="stat-meta mb-0">Assigned or being fixed</p>
          </a>
          <a class="stat-card" href="/student/feedback-history?status=resolved">
            <div class="stat-head"><p class="stat-label">Resolved</p><span class="stat-icon tone-green"><i class="fa-solid fa-circle-check"></i></span></div>
            <p class="stat-value" id="statResolved">0</p>
            <p class="stat-meta mb-0" id="statResolvedMeta">No resolved complaints yet</p>
          </a>
        </section>

        <div class="row g-3 mb-3">
          <div class="col-xl-8">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Recent complaints</h2>
                  <p class="panel-subtitle">Your five most recent reports</p>
                </div>
                <a class="panel-link" href="/student/feedback-history">View all <i class="fa-solid fa-arrow-right"></i></a>
              </div>
              <div class="table-wrap">
                <table class="table-app">
                  <thead>
                    <tr><th>ID</th><th>Complaint</th><th>Category</th><th>Status</th><th>Submitted</th><th class="text-end">Action</th></tr>
                  </thead>
                  <tbody id="recentBody">
                    <tr><td colspan="6" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading complaints…</td></tr>
                  </tbody>
                </table>
              </div>
            </section>
          </div>
          <div class="col-xl-4">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Recent activity</h2>
                  <p class="panel-subtitle">Latest updates on your complaints</p>
                </div>
                <a class="panel-link" href="/student/complaint-tracking">Tracker <i class="fa-solid fa-arrow-right"></i></a>
              </div>
              <div class="panel-body"><ul class="activity-list" id="activityList"></ul></div>
            </section>
          </div>
        </div>
      </main>

      <footer class="app-footer">
        <span>© 2026 Northbridge University · SmartCampus</span>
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
  <script src="{{ asset('assets/js/student.js') }}"></script>
</body>
</html>
