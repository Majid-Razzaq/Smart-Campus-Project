<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Track Complaints · SmartCampus Student Portal</title>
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
<body data-layout="student" data-page="complaint-tracking">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-route"></i>Complaint tracking</p>
            <h1 class="page-title">Track complaints</h1>
            <p class="page-subtitle">Follow each complaint from submission to resolution, including updates from administrators and departments.</p>
          </div>
          <div class="page-actions">
            <a class="btn btn-primary" href="/student/report-problem"><i class="fa-solid fa-circle-plus"></i>Report a problem</a>
          </div>
        </div>

        <!-- Selected complaint: rendered by student.js -->
        <section class="panel mb-3" id="trackDetail" aria-live="polite">
          <div class="panel-body">
            <div class="skeleton skeleton-title mb-3"></div>
            <div class="skeleton skeleton-line mb-2"></div>
            <div class="skeleton skeleton-line mb-4 w-75"></div>
            <div class="skeleton skeleton-block"></div>
          </div>
        </section>

        <section class="panel">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">All complaints</h2>
              <p class="panel-subtitle">Select a complaint to see its full progress.</p>
            </div>
            <div class="segmented" id="trackFilter" role="group" aria-label="Filter complaints">
              <button type="button" class="is-active" data-filter="all">All</button>
              <button type="button" data-filter="open">Open</button>
              <button type="button" data-filter="resolved">Resolved</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="table-app">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Complaint</th>
                  <th>Category</th>
                  <th>Campus location</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Submitted</th>
                  <th>Last updated</th>
                </tr>
              </thead>
              <tbody id="trackBody">
                <tr><td colspan="8" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading complaints…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-footer" id="trackPager"></div>
        </section>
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
