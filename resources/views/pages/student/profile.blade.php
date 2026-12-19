<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Profile · SmartCampus Student Portal</title>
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
<body data-layout="student" data-page="profile">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-user"></i>Account</p>
            <h1 class="page-title">My profile</h1>
            <p class="page-subtitle">Keep your contact details up to date so departments can reach you about your complaints.</p>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-xl-4">
            <section class="panel profile-card" id="profileCard">
              <div class="panel-body">
                <div class="skeleton skeleton-circle mb-3"></div>
                <div class="skeleton skeleton-line mb-2 w-75"></div>
                <div class="skeleton skeleton-line w-50"></div>
              </div>
            </section>
          </div>

          <div class="col-xl-8">
            <div class="stack">
              <!-- INTEGRATION: PUT /api/profile -->
              <section class="panel">
                <div class="panel-header">
                  <div>
                    <h2 class="panel-title"><i class="fa-regular fa-address-card"></i>Personal information</h2>
                    <p class="panel-subtitle">Your student ID and university email are managed by the registrar.</p>
                  </div>
                </div>
                <form id="profileForm" novalidate>
                  <div class="panel-body">
                    <div class="form-alert" data-form-alert hidden></div>
                    <div class="row gx-3">
                      <div class="col-md-6">
                        <div class="form-field">
                          <label class="form-label" for="profileName">Full name <span class="req">*</span></label>
                          <input class="form-control" id="profileName" name="name" type="text" required minlength="3" maxlength="80" data-rule="name" data-label="Full name" autocomplete="name">
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field">
                          <label class="form-label" for="profileId">Student ID</label>
                          <input class="form-control" id="profileId" name="studentId" type="text" readonly>
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field">
                          <label class="form-label" for="profileEmail">University email</label>
                          <input class="form-control" id="profileEmail" name="email" type="email" readonly>
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field">
                          <label class="form-label" for="profilePhone">Phone <span class="optional">Optional</span></label>
                          <input class="form-control" id="profilePhone" name="phone" type="tel" maxlength="20" data-rule="phone" data-label="Phone" placeholder="+92 300 1234567" autocomplete="tel">
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field mb-md-0">
                          <label class="form-label" for="profileDepartment">Department <span class="req">*</span></label>
                          <select class="form-select" id="profileDepartment" name="department" required data-label="Department"></select>
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field mb-0">
                          <label class="form-label" for="profileSemester">Semester <span class="req">*</span></label>
                          <select class="form-select" id="profileSemester" name="semester" required data-label="Semester"></select>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="panel-footer justify-content-end">
                    <button type="button" class="btn btn-light" id="profileCancel">Discard changes</button>
                    <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>Save changes</button>
                  </div>
                </form>
              </section>

              <!-- INTEGRATION: PUT /api/profile/password -->
              <section class="panel">
                <div class="panel-header">
                  <div>
                    <h2 class="panel-title"><i class="fa-solid fa-key"></i>Change password</h2>
                    <p class="panel-subtitle">Use at least 8 characters with upper- and lower-case letters and a number.</p>
                  </div>
                </div>
                <form id="passwordForm" novalidate>
                  <div class="panel-body">
                    <div class="form-alert" data-form-alert hidden></div>
                    <div class="row gx-3">
                      <div class="col-md-4">
                        <div class="form-field">
                          <label class="form-label" for="currentPassword">Current password</label>
                          <div class="input-icon has-action">
                            <i class="fa-solid fa-lock"></i>
                            <input class="form-control" id="currentPassword" name="currentPassword" type="password" required data-label="Current password" autocomplete="current-password">
                            <button type="button" class="input-action" data-toggle-password="currentPassword" aria-label="Show password"><i class="fa-regular fa-eye"></i></button>
                          </div>
                        </div>
                      </div>
                      <div class="col-md-4">
                        <div class="form-field">
                          <label class="form-label" for="newPassword">New password</label>
                          <div class="input-icon has-action">
                            <i class="fa-solid fa-lock"></i>
                            <input class="form-control" id="newPassword" name="newPassword" type="password" required data-rule="password" data-differs="currentPassword" data-msg-differs="Your new password must be different from the current one." data-label="New password" autocomplete="new-password">
                            <button type="button" class="input-action" data-toggle-password="newPassword" aria-label="Show password"><i class="fa-regular fa-eye"></i></button>
                          </div>
                          <div data-strength-for="newPassword"></div>
                        </div>
                      </div>
                      <div class="col-md-4">
                        <div class="form-field">
                          <label class="form-label" for="confirmNewPassword">Confirm new password</label>
                          <div class="input-icon has-action">
                            <i class="fa-solid fa-lock"></i>
                            <input class="form-control" id="confirmNewPassword" name="confirmNewPassword" type="password" required data-match="newPassword" data-label="Password confirmation" autocomplete="new-password">
                            <button type="button" class="input-action" data-toggle-password="confirmNewPassword" aria-label="Show password"><i class="fa-regular fa-eye"></i></button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="panel-footer justify-content-end">
                    <button type="submit" class="btn btn-primary"><i class="fa-solid fa-key"></i>Update password</button>
                  </div>
                </form>
              </section>

              <section class="panel">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-regular fa-bell"></i>Notifications</h2></div>
                <form id="prefsForm" class="panel-body">
                  <div class="settings-row">
                    <div><h4>Status updates</h4><p>Notify me when a complaint moves to a new stage.</p></div>
                    <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="prefStatus" name="statusUpdates" checked aria-label="Status updates"></div>
                  </div>
                  <div class="settings-row">
                    <div><h4>Resolution alerts</h4><p>Email me when a complaint is resolved so I can rate it.</p></div>
                    <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="prefResolved" name="resolvedAlerts" checked aria-label="Resolution alerts"></div>
                  </div>
                  <div class="settings-row">
                    <div><h4>Weekly summary</h4><p>A short weekly email with the status of all my open complaints.</p></div>
                    <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" id="prefWeekly" name="weeklySummary" aria-label="Weekly summary"></div>
                  </div>
                </form>
              </section>

              <section class="panel danger-zone">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-rotate-left"></i>Demo data</h2></div>
                <div class="panel-body">
                  <div class="settings-row">
                    <div><h4>Reset sample data</h4><p>Restore all sample complaints, students and departments to their original state. Only affects this browser.</p></div>
                    <button type="button" class="btn btn-soft-danger" id="resetDemoBtn"><i class="fa-solid fa-rotate-left"></i>Reset data</button>
                  </div>
                </div>
              </section>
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
