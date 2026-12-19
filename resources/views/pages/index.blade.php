<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>SmartCampus · AI-Based Campus Problem Reporting &amp; Resolution</title>
  <meta name="description" content="Report campus facility problems, track them to resolution and help administrators prioritise with AI-assisted recommendations.">
  <link rel="icon" href="{{ asset('assets/images/favicon.svg') }}" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" rel="stylesheet">
  <link href="{{ asset('assets/css/style.css') }}" rel="stylesheet">
  <link href="{{ asset('assets/css/responsive.css') }}" rel="stylesheet">
</head>
<body class="landing">
  <a class="skip-link" href="#main-content">Skip to content</a>

  <header class="landing-nav">
    <div class="container-xl landing-nav-inner">
      <a class="brand" href="/">
        <span class="brand-mark"><i class="fa-solid fa-building-columns"></i></span>
        <span class="brand-text"><strong>SmartCampus</strong><small>Northbridge University</small></span>
      </a>
      <nav class="landing-links" aria-label="Main navigation">
        <a href="#how">How it works</a>
        <a href="#features">Features</a>
        <a href="#portals">Portals</a>
      </nav>
      <div class="landing-cta">
        <a class="btn btn-light" href="admin/login"><i class="fa-solid fa-user-shield"></i>Admin</a>
        <a class="btn btn-primary" href="student/login">Student sign in</a>
      </div>
    </div>
  </header>

  <main id="main-content">
    <!-- Hero -->
    <section class="hero">
      <div class="container-xl hero-grid">
        <div class="hero-copy">
          <span class="hero-eyebrow"><span class="pill">New</span>AI-assisted complaint routing for campus facilities</span>
          <h1>Report campus problems once. <span class="accent">Track them to resolution.</span></h1>
          <p class="hero-lead">SmartCampus gives students one place to report Wi-Fi outages, broken furniture, faulty lab equipment and safety concerns — and gives administrators AI-recommended categories, priorities and departments to resolve them faster.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="/student/login"><i class="fa-solid fa-circle-plus"></i>Report a problem</a>
            <a class="btn btn-light btn-lg" href="admin//admin/login">Open admin console<i class="fa-solid fa-arrow-right"></i></a>
          </div>
          <div class="hero-stats">
            <div><strong>9</strong><span>Problem categories</span></div>
            <div><strong>8</strong><span>Responsible departments</span></div>
            <div><strong>5-stage</strong><span>Transparent tracking</span></div>
          </div>
        </div>

        <div class="hero-media" role="img" aria-label="University campus building with students walking outside">
          <div class="hero-float is-status" aria-hidden="true">
            <div class="float-head">
              <span class="cell-id">CMP-1238</span>
              <span class="badge-status is-in-progress"><span class="dot"></span>In Progress</span>
            </div>
            <p class="float-title mb-1">Projector not displaying in Room B-204</p>
            <div class="float-meta mb-0"><span>Assigned to</span><strong>IT Services</strong></div>
          </div>

          <div class="hero-float is-report" aria-hidden="true">
            <div class="float-head">
              <span class="ai-tag"><i class="fa-solid fa-wand-magic-sparkles"></i>AI recommendation</span>
              <span>Sample</span>
            </div>
            <p class="float-title">“Water is dripping from the washroom ceiling and the floor is slippery.”</p>
            <div class="float-tags">
              <span class="category-chip cat-plumbing"><i class="fa-solid fa-faucet-drip"></i>Plumbing &amp; Water</span>
              <span class="badge-priority is-high"><i class="fa-solid fa-arrow-up"></i>High</span>
            </div>
            <div class="float-meta"><span>Model confidence</span><strong>75%</strong></div>
            <div class="progress-slim"><span class="bar-fill is-green w-75"></span></div>
          </div>
        </div>
      </div>
    </section>

    <!-- How it works -->
    <section id="how" class="landing-section">
      <div class="container-xl">
        <div class="section-head">
          <p class="section-kicker">How it works</p>
          <h2>From report to resolution in four clear steps</h2>
          <p>No more informal messages or walking between offices. Every complaint is recorded, routed and tracked.</p>
        </div>
        <div class="how-grid">
          <article class="how-step">
            <span class="how-num">01</span>
            <span class="icon-tile tone-blue"><i class="fa-solid fa-pen-to-square"></i></span>
            <h3>Report</h3>
            <p>Students describe the problem, choose the building and room, and can attach a photo as evidence.</p>
          </article>
          <article class="how-step">
            <span class="how-num">02</span>
            <span class="icon-tile tone-violet"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
            <h3>AI analysis</h3>
            <p>The complaint is classified, given a recommended priority and matched with similar past reports.</p>
          </article>
          <article class="how-step">
            <span class="how-num">03</span>
            <span class="icon-tile tone-amber"><i class="fa-solid fa-screwdriver-wrench"></i></span>
            <h3>Assign &amp; resolve</h3>
            <p>Administrators review the recommendation, adjust it if needed and route it to the responsible department.</p>
          </article>
          <article class="how-step">
            <span class="how-num">04</span>
            <span class="icon-tile tone-green"><i class="fa-solid fa-star"></i></span>
            <h3>Track &amp; rate</h3>
            <p>Students follow every status update and rate the resolution once the problem has been fixed.</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Features -->
    <section id="features" class="landing-section is-muted">
      <div class="container-xl">
        <div class="section-head">
          <p class="section-kicker">Features</p>
          <h2>Built for students, administrators and facility teams</h2>
          <p>One shared system for every campus facility, with AI assistance where it saves the most time.</p>
        </div>
        <div class="feature-grid">
          <article class="feature-card">
            <span class="icon-tile tone-blue"><i class="fa-solid fa-inbox"></i></span>
            <h3>Centralised reporting</h3>
            <p>All complaints in one place, from IT and electrical faults to cleanliness, plumbing and security.</p>
          </article>
          <article class="feature-card">
            <span class="icon-tile tone-violet"><i class="fa-solid fa-brain"></i></span>
            <h3>AI category &amp; priority</h3>
            <p>A Scikit-learn classifier suggests the category, priority and department. Administrators always make the final decision.</p>
          </article>
          <article class="feature-card">
            <span class="icon-tile tone-cyan"><i class="fa-solid fa-diagram-project"></i></span>
            <h3>Similar complaint search</h3>
            <p>Sentence Transformer embeddings stored in ChromaDB surface related past complaints and how they were resolved.</p>
          </article>
          <article class="feature-card">
            <span class="icon-tile tone-amber"><i class="fa-solid fa-route"></i></span>
            <h3>Transparent tracking</h3>
            <p>A five-stage timeline — submitted, under review, assigned, in progress, resolved — with updates at every step.</p>
          </article>
          <article class="feature-card">
            <span class="icon-tile tone-slate"><i class="fa-solid fa-building"></i></span>
            <h3>Department workload</h3>
            <p>See which teams are overloaded, how quickly they resolve issues and which categories they handle.</p>
          </article>
          <article class="feature-card">
            <span class="icon-tile tone-green"><i class="fa-solid fa-chart-pie"></i></span>
            <h3>Reports &amp; analytics</h3>
            <p>Filter by date, department and category, then export the results to CSV or print a report.</p>
          </article>
        </div>
      </div>
    </section>

    <!-- Portals -->
    <section id="portals" class="landing-section">
      <div class="container-xl">
        <div class="section-head">
          <p class="section-kicker">Portals</p>
          <h2>Choose your portal</h2>
          <p>Students and administrators have separate, purpose-built interfaces.</p>
        </div>
        <div class="portal-grid">
          <article class="portal-card">
            <div class="portal-media is-student" role="img" aria-label="University classroom">
              <span class="portal-label"><i class="fa-solid fa-user-graduate"></i>For students</span>
            </div>
            <div class="portal-body">
              <h3>Student portal</h3>
              <p>Report a problem in under two minutes and always know what is happening with it.</p>
              <ul class="portal-list">
                <li><i class="fa-solid fa-circle-check"></i>Report problems with photos and exact locations</li>
                <li><i class="fa-solid fa-circle-check"></i>See the AI analysis of every complaint</li>
                <li><i class="fa-solid fa-circle-check"></i>Track progress through a visual timeline</li>
                <li><i class="fa-solid fa-circle-check"></i>Rate resolutions and review your history</li>
              </ul>
              <div class="portal-actions">
                <a class="btn btn-primary" href="/student/login">Sign in</a>
                <a class="btn btn-light" href="student//student/register">Create an account</a>
              </div>
            </div>
          </article>
          <article class="portal-card">
            <div class="portal-media is-admin" role="img" aria-label="Analytics dashboard on a laptop">
              <span class="portal-label"><i class="fa-solid fa-user-shield"></i>For administrators</span>
            </div>
            <div class="portal-body">
              <h3>Admin console</h3>
              <p>Prioritise, assign and resolve complaints with AI recommendations you can review and override.</p>
              <ul class="portal-list">
                <li><i class="fa-solid fa-circle-check"></i>Manage complaints and review AI suggestions</li>
                <li><i class="fa-solid fa-circle-check"></i>Manage students, departments and category routing</li>
                <li><i class="fa-solid fa-circle-check"></i>Monitor model accuracy and similarity search</li>
                <li><i class="fa-solid fa-circle-check"></i>Analyse trends and export reports</li>
              </ul>
              <div class="portal-actions">
                <a class="btn btn-navy" href="admin//admin/login">Sign in to the console</a>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  </main>

  <footer class="landing-footer">
    <div class="container-xl landing-footer-inner">
      <span>© 2026 Northbridge University · Campus Operations Office</span>
      <div class="tag-list">
        <span class="tag">HTML5</span>
        <span class="tag">Bootstrap 5</span>
        <span class="tag">Chart.js</span>
        <span class="tag">Laravel · Flask · Oracle 19c (planned)</span>
      </div>
    </div>
  </footer>
</body>
</html>
