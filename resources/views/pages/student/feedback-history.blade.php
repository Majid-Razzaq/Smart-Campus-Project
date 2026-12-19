<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Feedback &amp; History · SmartCampus Student Portal</title>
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
<body data-layout="student" data-page="feedback-history">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-clock-rotate-left"></i>Feedback &amp; history</p>
            <h1 class="page-title">Complaint history</h1>
            <p class="page-subtitle">Search all your previous complaints and rate resolved ones to help departments improve.</p>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-xl-8">
            <section class="panel">
              <div class="toolbar">
                <div class="search-field">
                  <i class="fa-solid fa-magnifying-glass"></i>
                  <input type="search" class="form-control" id="historySearch" placeholder="Search by ID, title or building…" aria-label="Search complaints">
                </div>
                <select class="form-select" id="historyStatus" aria-label="Filter by status">
                  <option value="">All statuses</option>
                  <optgroup label="Groups">
                    <option value="pending">Pending review</option>
                    <option value="active">Active work</option>
                  </optgroup>
                  <optgroup label="Status">
                    <option value="submitted">Submitted</option>
                    <option value="under-review">Under review</option>
                    <option value="assigned">Assigned</option>
                    <option value="in-progress">In progress</option>
                    <option value="resolved">Resolved</option>
                  </optgroup>
                </select>
                <select class="form-select" id="historyCategory" aria-label="Filter by category"></select>
                <span class="toolbar-spacer"></span>
                <span class="result-count" id="historyCount"></span>
              </div>
              <div class="table-wrap">
                <table class="table-app">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Complaint</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th>Feedback</th>
                      <th class="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody id="historyBody">
                    <tr><td colspan="6" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading history…</td></tr>
                  </tbody>
                </table>
              </div>
              <div class="table-footer" id="historyPager"></div>
            </section>
          </div>

          <div class="col-xl-4">
            <div class="stack">
              <section class="panel">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-star"></i>Your ratings</h2></div>
                <div class="panel-body" id="ratingSummary"><div class="skeleton skeleton-line w-50"></div></div>
              </section>
              <section class="panel">
                <div class="panel-header">
                  <div>
                    <h2 class="panel-title"><i class="fa-regular fa-comment-dots"></i>Awaiting your feedback</h2>
                    <p class="panel-subtitle">Resolved complaints you haven't rated yet</p>
                  </div>
                </div>
                <div class="panel-body"><ul class="awaiting-list" id="awaitingList"></ul></div>
              </section>
              <div class="notice is-info">
                <i class="fa-solid fa-circle-info"></i>
                <p class="mb-0">Feedback can be given once a complaint is <strong>resolved</strong>. Your rating and comments are shared with the responsible department.</p>
              </div>
            </div>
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
