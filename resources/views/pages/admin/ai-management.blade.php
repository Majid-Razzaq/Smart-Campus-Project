<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>AI Management · SmartCampus Admin Console</title>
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
<body data-layout="admin" data-page="ai-management">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-brain"></i>AI classification management</p>
            <h1 class="page-title">AI management</h1>
            <p class="page-subtitle">Monitor prediction quality, correct mistakes, control category routing and explore similarity search.</p>
          </div>
          <div class="page-actions">
            <button type="button" class="btn btn-primary" id="reviewNextBtn"><i class="fa-solid fa-list-check"></i>Review next pending</button>
          </div>
        </div>

        <div class="notice is-sample mb-3">
          <i class="fa-solid fa-flask"></i>
          <p class="mb-0"><strong>Frontend sample visualisation.</strong> No real AI model or vector database is connected yet. Predictions and similarity scores below are generated in the browser so the interface can be demonstrated. They will be replaced by the Python Flask service (Scikit-learn, Sentence Transformers) and ChromaDB.</p>
        </div>

        <section class="stat-grid mb-3" aria-label="Model summary">
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Total predictions</p><span class="stat-icon tone-blue"><i class="fa-solid fa-wand-magic-sparkles"></i></span></div>
            <p class="stat-value" id="aiTotal">0</p>
            <p class="stat-meta mb-0">One per submitted complaint</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Correct predictions</p><span class="stat-icon tone-green"><i class="fa-solid fa-circle-check"></i></span></div>
            <p class="stat-value" id="aiCorrect">0</p>
            <p class="stat-meta mb-0">Confirmed by administrators</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Incorrect predictions</p><span class="stat-icon tone-orange"><i class="fa-solid fa-pen-to-square"></i></span></div>
            <p class="stat-value" id="aiIncorrect">0</p>
            <p class="stat-meta mb-0">Category corrected by an admin</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Model accuracy</p><span class="stat-icon tone-violet"><i class="fa-solid fa-bullseye"></i></span></div>
            <p class="stat-value" id="aiAccuracy">0%</p>
            <p class="stat-meta mb-0" id="aiAccuracyMeta">Of reviewed predictions</p>
          </div>
          <div class="stat-card">
            <div class="stat-head"><p class="stat-label">Awaiting review</p><span class="stat-icon tone-amber"><i class="fa-solid fa-hourglass-half"></i></span></div>
            <p class="stat-value" id="aiPending">0</p>
            <p class="stat-meta mb-0">Not yet confirmed or corrected</p>
          </div>
        </section>

        <div class="row g-3 mb-3">
          <div class="col-xl-8">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Model performance</h2>
                  <p class="panel-subtitle">Reviewed predictions and accuracy per month</p>
                </div>
              </div>
              <div class="panel-body"><div class="chart-box"><canvas id="performanceChart"></canvas></div></div>
            </section>
          </div>
          <div class="col-xl-4">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Predicted categories</h2>
                  <p class="panel-subtitle">Distribution of AI category predictions</p>
                </div>
              </div>
              <div class="panel-body">
                <div class="chart-box is-doughnut"><canvas id="aiCategoryChart"></canvas></div>
                <ul id="aiCategoryLegend"></ul>
              </div>
            </section>
          </div>
        </div>

        <!-- INTEGRATION: GET /api/admin/ai/predictions -->
        <section class="panel mb-3">
          <div class="panel-header">
            <div>
              <h2 class="panel-title">Prediction history</h2>
              <p class="panel-subtitle">Compare AI predictions with the category confirmed by administrators</p>
            </div>
          </div>
          <div class="toolbar">
            <div class="search-field">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" class="form-control" id="predSearch" placeholder="Search ID or title…" aria-label="Search predictions">
            </div>
            <select class="form-select" id="predReview" aria-label="Filter by review result">
              <option value="">All predictions</option>
              <option value="pending">Awaiting review</option>
              <option value="correct">Correct</option>
              <option value="corrected">Corrected</option>
            </select>
            <select class="form-select" id="predCategory" aria-label="Filter by predicted category"></select>
            <span class="toolbar-spacer"></span>
            <span class="result-count" id="predCount"></span>
          </div>
          <div class="table-wrap">
            <table class="table-app">
              <thead>
                <tr>
                  <th>Complaint</th>
                  <th>Predicted category</th>
                  <th>Actual / corrected</th>
                  <th>Predicted priority</th>
                  <th>Recommended dept.</th>
                  <th>Confidence</th>
                  <th>Review</th>
                  <th class="text-end">Action</th>
                </tr>
              </thead>
              <tbody id="predBody">
                <tr><td colspan="8" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>Loading predictions…</td></tr>
              </tbody>
            </table>
          </div>
          <div class="table-footer" id="predPager"></div>
        </section>

        <div class="row g-3 mb-3">
          <div class="col-xl-5">
            <!-- INTEGRATION: PUT /api/admin/category-mapping -->
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title"><i class="fa-solid fa-sitemap"></i>Category mapping</h2>
                  <p class="panel-subtitle">Which department receives each predicted category</p>
                </div>
              </div>
              <form id="mappingForm" novalidate>
                <div class="panel-body" id="mappingList"></div>
                <div class="panel-footer justify-content-end">
                  <button type="button" class="btn btn-light" id="resetMappingBtn">Undo changes</button>
                  <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>Save mapping</button>
                </div>
              </form>
            </section>
          </div>
          <div class="col-xl-7">
            <section class="panel h-100">
              <div class="panel-header">
                <div>
                  <h2 class="panel-title">Accuracy by category</h2>
                  <p class="panel-subtitle">Share of reviewed predictions that were correct</p>
                </div>
              </div>
              <div class="panel-body"><div class="chart-box is-lg"><canvas id="categoryAccuracyChart"></canvas></div></div>
            </section>
          </div>
        </div>

        <!-- ChromaDB vector database (sample visualisation) -->
        <section class="panel" id="chroma">
          <div class="panel-header">
            <div class="chroma-head">
              <span class="chroma-logo" aria-hidden="true"></span>
              <div>
                <h2 class="panel-title">ChromaDB — Vector database</h2>
                <p class="panel-subtitle">Complaint embeddings for semantic similarity search</p>
              </div>
            </div>
            <span class="sample-badge"><i class="fa-solid fa-flask"></i>Sample visualisation</span>
          </div>
          <div class="panel-body">
            <div class="chroma-stats mb-3" id="chromaStats"></div>
            <div class="flow mb-4" aria-label="Similarity search flow">
              <span class="flow-step">Complaint text</span><i class="fa-solid fa-chevron-right"></i>
              <span class="flow-step">Sentence Transformer embedding</span><i class="fa-solid fa-chevron-right"></i>
              <span class="flow-step">ChromaDB cosine search</span><i class="fa-solid fa-chevron-right"></i>
              <span class="flow-step">Top-k similar complaints</span>
            </div>
            <div class="row g-4">
              <div class="col-lg-5">
                <!-- INTEGRATION: POST /ai/similar (Flask → ChromaDB query) -->
                <form id="similarForm" novalidate>
                  <div class="form-field">
                    <label class="form-label" for="similarQuery">Try a similarity search</label>
                    <textarea class="form-control" id="similarQuery" name="query" rows="4" required minlength="10" maxlength="400" data-counter data-label="Search text" placeholder="Describe a problem, e.g. projector shows no signal in the lecture room"></textarea>
                    <div class="form-row-meta"><p class="form-hint">Results are ranked by similarity score (0–100%).</p><span class="char-counter" data-counter-for="similarQuery"></span></div>
                  </div>
                  <p class="form-label mb-2">Example queries</p>
                  <div class="query-chips mb-3" id="queryChips"></div>
                  <p class="form-label mb-2">Query embedding preview <span class="optional">Illustrative</span></p>
                  <div class="embedding-strip mb-3" id="embeddingStrip" aria-hidden="true"></div>
                  <button type="submit" class="btn btn-primary w-100"><i class="fa-solid fa-magnifying-glass"></i>Search similar complaints</button>
                </form>
              </div>
              <div class="col-lg-7">
                <p class="detail-section-title"><i class="fa-solid fa-list-ol"></i>Retrieved similar complaints</p>
                <div id="similarResults">
                  <div class="empty-state">
                    <div class="empty-state-icon"><i class="fa-solid fa-diagram-project"></i></div>
                    <h3>No search yet</h3>
                    <p>Enter a description or pick an example query to see the closest stored complaints.</p>
                  </div>
                </div>
              </div>
            </div>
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
