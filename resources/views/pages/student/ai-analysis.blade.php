<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>AI Analysis · SmartCampus Student Portal</title>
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
<body data-layout="student" data-page="ai-analysis">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-wand-magic-sparkles"></i>AI complaint analysis</p>
            <h1 class="page-title">AI analysis</h1>
            <p class="page-subtitle">See how the AI system interpreted your complaint and what it recommends to administrators.</p>
          </div>
          <div class="ai-picker">
            <label class="form-label mb-0" for="complaintPicker">Complaint</label>
            <select class="form-select" id="complaintPicker"></select>
          </div>
        </div>

        <div class="notice is-sample mb-3">
          <i class="fa-solid fa-flask"></i>
          <p class="mb-0"><strong>Sample AI result.</strong> These results are generated in the browser for demonstration only. In the final system, the Python Flask service will produce them using a Scikit-learn classifier, Sentence Transformers embeddings and ChromaDB similarity search.</p>
        </div>

        <!-- INTEGRATION: GET /api/complaints/{id}/analysis -->
        <div id="analysisRoot">
          <section class="panel panel-body mb-3">
            <div class="skeleton skeleton-title mb-3"></div>
            <div class="skeleton skeleton-line mb-2"></div>
            <div class="skeleton skeleton-line w-75"></div>
          </section>
          <div class="ai-result-grid">
            <div class="skeleton skeleton-block"></div>
            <div class="skeleton skeleton-block"></div>
            <div class="skeleton skeleton-block"></div>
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
