<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Create account · SmartCampus Student Portal</title>
  <meta name="description" content="Create a SmartCampus student account with your university email.">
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
<body class="auth-page" data-layout="auth" data-page="register">
  <main class="auth-shell">
    <section class="auth-panel">
      <header class="auth-top">
        <a class="brand" href="../">
          <span class="brand-mark"><i class="fa-solid fa-building-columns"></i></span>
          <span class="brand-text"><strong>SmartCampus</strong><small>Student Portal</small></span>
        </a>
        <a class="auth-switch" href="/admin/login"><i class="fa-solid fa-arrow-right-to-bracket"></i><span>Sign in</span></a>
      </header>

      <div class="auth-card is-wide">
        <div class="auth-head">
          <span class="auth-badge"><i class="fa-solid fa-user-plus"></i>New student account</span>
          <h1>Create your account</h1>
          <p>Use your university email so administrators can verify your reports.</p>
        </div>

        <!-- INTEGRATION: Laravel route POST /register -->
        <form id="registerForm" novalidate>
          <div class="form-alert" data-form-alert hidden></div>

          <div class="row gx-3">
            <div class="col-12">
              <div class="form-field">
                <label class="form-label" for="name">Full name <span class="req">*</span></label>
                <div class="input-icon">
                  <i class="fa-regular fa-user"></i>
                  <input class="form-control" id="name" name="name" type="text" required minlength="3" maxlength="80" data-rule="name" data-label="Full name" placeholder="e.g. Ayesha Khan" autocomplete="name">
                </div>
              </div>
            </div>

            <div class="col-sm-6">
              <div class="form-field">
                <label class="form-label" for="studentId">Student ID / Roll number <span class="req">*</span></label>
                <div class="input-icon">
                  <i class="fa-regular fa-id-card"></i>
                  <input class="form-control" id="studentId" name="studentId" type="text" required data-rule="studentId" data-label="Student ID" placeholder="FA24-BSCS-112" autocomplete="off">
                </div>
              </div>
            </div>

            <div class="col-sm-6">
              <div class="form-field">
                <label class="form-label" for="email">University email <span class="req">*</span></label>
                <div class="input-icon">
                  <i class="fa-regular fa-envelope"></i>
                  <input class="form-control" id="email" name="email" type="email" required data-rule="uniEmail" data-label="University email" placeholder="name@uni.edu.pk" autocomplete="email">
                </div>
              </div>
            </div>

            <div class="col-sm-7">
              <div class="form-field">
                <label class="form-label" for="department">Department <span class="req">*</span></label>
                <select class="form-select" id="department" name="department" required data-label="Department"></select>
              </div>
            </div>

            <div class="col-sm-5">
              <div class="form-field">
                <label class="form-label" for="semester">Semester <span class="req">*</span></label>
                <select class="form-select" id="semester" name="semester" required data-label="Semester"></select>
              </div>
            </div>

            <div class="col-sm-6">
              <div class="form-field">
                <label class="form-label" for="password">Password <span class="req">*</span></label>
                <div class="input-icon has-action">
                  <i class="fa-solid fa-lock"></i>
                  <input class="form-control" id="password" name="password" type="password" required data-rule="password" data-label="Password" placeholder="Create a password" autocomplete="new-password">
                  <button type="button" class="input-action" data-toggle-password="password" aria-label="Show password"><i class="fa-regular fa-eye"></i></button>
                </div>
                <div data-strength-for="password"></div>
              </div>
            </div>

            <div class="col-sm-6">
              <div class="form-field">
                <label class="form-label" for="confirmPassword">Confirm password <span class="req">*</span></label>
                <div class="input-icon has-action">
                  <i class="fa-solid fa-lock"></i>
                  <input class="form-control" id="confirmPassword" name="confirmPassword" type="password" required data-match="password" data-label="Password confirmation" placeholder="Repeat your password" autocomplete="new-password">
                  <button type="button" class="input-action" data-toggle-password="confirmPassword" aria-label="Show password"><i class="fa-regular fa-eye"></i></button>
                </div>
              </div>
            </div>

            <div class="col-12">
              <div class="form-field">
                <div class="form-check">
                  <input class="form-check-input" type="checkbox" id="terms" name="terms" required data-msg-required="Please accept the campus reporting guidelines to continue.">
                  <label class="form-check-label" for="terms">I agree to report problems truthfully and follow the campus reporting guidelines.</label>
                </div>
              </div>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-lg auth-submit"><i class="fa-solid fa-user-plus"></i>Create account</button>
        </form>

        <p class="auth-alt">Already have an account? <a href="/admin/login">Sign in</a></p>
      </div>

      <footer class="auth-foot">
        <span>© 2026 Northbridge University</span>
        <a href="../">Back to home</a>
      </footer>
    </section>

    <aside class="auth-visual" aria-hidden="true">
      <div class="auth-visual-inner">
        <p class="auth-kicker"><i class="fa-solid fa-user-graduate"></i>For every student</p>
        <h2>Help keep classrooms, labs and hostels in good shape.</h2>
        <p>Every report is recorded, routed to the responsible department and tracked until it is resolved — no more lost messages.</p>
        <ul class="auth-points">
          <li><strong>1 place</strong><span>for every campus issue</span></li>
          <li><strong>AI</strong><span>recommended priority</span></li>
          <li><strong>Live</strong><span>status updates</span></li>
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
