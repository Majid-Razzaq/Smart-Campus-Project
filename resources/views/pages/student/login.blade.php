<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Sign in · SmartCampus Student Portal</title>
  <meta name="description" content="Sign in to the SmartCampus student portal to report and track campus problems.">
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
<body class="auth-page" data-layout="auth" data-page="login">
  <main class="auth-shell">
    <section class="auth-panel">
      <header class="auth-top">
        <a class="brand" href="../">
          <span class="brand-mark"><i class="fa-solid fa-building-columns"></i></span>
          <span class="brand-text"><strong>SmartCampus</strong><small>Student Portal</small></span>
        </a>
        <a class="auth-switch" href="../admin/login"><i class="fa-solid fa-user-shield"></i><span>Admin sign in</span></a>
      </header>

      <div class="auth-card">
        <div class="auth-head">
          <span class="auth-badge"><i class="fa-solid fa-user-graduate"></i>Student Portal</span>
          <h1>Welcome back</h1>
          <p>Sign in to report campus problems and track their progress.</p>
        </div>

        <!-- INTEGRATION: Laravel route POST /login -->
<form id="loginForm" method="POST" action="{{ url('/student/login') }}" novalidate>
    @csrf          <div class="form-alert" data-form-alert hidden></div>

          <div class="form-field">
            <label class="form-label" for="identifier">University email or student ID</label>
            <div class="input-icon">
              <i class="fa-regular fa-id-card"></i>
              <input class="form-control" id="identifier" name="identifier" type="text" required data-rule="identifier" data-label="Email or student ID" placeholder="FA24-BSCS-112 or name@uni.edu.pk" autocomplete="username">
            </div>
          </div>

          <div class="form-field">
            <label class="form-label" for="password">Password</label>
            <div class="input-icon has-action">
              <i class="fa-solid fa-lock"></i>
              <input class="form-control" id="password" name="password" type="password" required data-label="Password" placeholder="Enter your password" autocomplete="current-password">
              <button type="button" class="input-action" data-toggle-password="password" aria-label="Show password"><i class="fa-regular fa-eye"></i></button>
            </div>
          </div>

          <div class="auth-row">
            <div class="form-check">
              <input class="form-check-input" type="checkbox" id="remember" name="remember">
              <label class="form-check-label" for="remember">Remember me</label>
            </div>
            <a href="#" id="forgotLink">Forgot password?</a>
          </div>

          <button type="submit" class="btn btn-primary btn-lg auth-submit">Sign in<i class="fa-solid fa-arrow-right"></i></button>
        </form>

        <div class="auth-divider">Demo access</div>
        <div class="auth-demo">
          <div><strong>Sample student account</strong>ID <code>FA24-BSCS-112</code> · Password <code>Student@123</code></div>
          <button type="button" class="btn btn-light btn-sm" id="fillDemo">Use demo</button>
        </div>

        <p class="auth-alt">New to SmartCampus? <a href="/student/register">Create a student account</a></p>
      </div>

      <footer class="auth-foot">
        <span>© 2026 Northbridge University</span>
        <a href="../">Back to home</a>
      </footer>
    </section>

    <aside class="auth-visual" aria-hidden="true">
      <div class="auth-visual-inner">
        <p class="auth-kicker"><i class="fa-solid fa-building-columns"></i>Campus problem reporting</p>
        <h2>Spotted a problem on campus? Report it in under two minutes.</h2>
        <p>Your report goes straight to the right department, with an AI-recommended priority so urgent issues are handled first.</p>
        <ul class="auth-points">
          <li><strong>9</strong><span>problem categories</span></li>
          <li><strong>5 stages</strong><span>of live tracking</span></li>
          <li><strong>24/7</strong><span>online reporting</span></li>
        </ul>
      </div>
    </aside>
  </main>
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
