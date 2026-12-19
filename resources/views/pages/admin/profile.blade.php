<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Profile · SmartCampus Admin Console</title>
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
<body data-layout="admin" data-page="profile">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-user-shield"></i>Account</p>
            <h1 class="page-title">Administrator profile</h1>
            <p class="page-subtitle">Manage your account, security and notification settings.</p>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-xl-4">
            <div class="stack">
              <section class="panel profile-card" id="adminProfileCard">
                <div class="panel-body">
                  <div class="skeleton skeleton-circle mb-3"></div>
                  <div class="skeleton skeleton-line mb-2 w-75"></div>
                  <div class="skeleton skeleton-line w-50"></div>
                </div>
              </section>

              <section class="panel">
                <div class="panel-header">
                  <div>
                    <h2 class="panel-title"><i class="fa-solid fa-plug"></i>System integrations</h2>
                    <p class="panel-subtitle">Backend services planned for the next phase</p>
                  </div>
                </div>
                <div class="panel-body">
                  <ul class="integration-list">
                    <li class="integration-item">
                      <span class="icon-tile is-sm tone-blue"><i class="fa-solid fa-display"></i></span>
                      <div class="integration-body"><strong>Frontend</strong><span>HTML5 · Bootstrap 5 · Chart.js</span></div>
                      <span class="status-pill is-ready">Ready</span>
                    </li>
                    <li class="integration-item">
                      <span class="icon-tile is-sm tone-red"><i class="fa-brands fa-laravel"></i></span>
                      <div class="integration-body"><strong>Laravel application API</strong><span>Authentication, CRUD and business logic</span></div>
                      <span class="status-pill is-pending">Planned</span>
                    </li>
                    <li class="integration-item">
                      <span class="icon-tile is-sm tone-orange"><i class="fa-solid fa-database"></i></span>
                      <div class="integration-body"><strong>Oracle Database 19c</strong><span>Main relational database</span></div>
                      <span class="status-pill is-pending">Planned</span>
                    </li>
                    <li class="integration-item">
                      <span class="icon-tile is-sm tone-violet"><i class="fa-brands fa-python"></i></span>
                      <div class="integration-body"><strong>Flask AI service</strong><span>Scikit-learn · Sentence Transformers</span></div>
                      <span class="status-pill is-sample">Sample mode</span>
                    </li>
                    <li class="integration-item">
                      <span class="icon-tile is-sm tone-cyan"><i class="fa-solid fa-diagram-project"></i></span>
                      <div class="integration-body"><strong>ChromaDB</strong><span>Vector similarity search</span></div>
                      <span class="status-pill is-sample">Sample mode</span>
                    </li>
                  </ul>
                </div>
              </section>
            </div>
          </div>

          <div class="col-xl-8">
            <div class="stack">
              <!-- INTEGRATION: PUT /api/admin/profile -->
              <section class="panel">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-regular fa-address-card"></i>Account details</h2></div>
                <form id="adminProfileForm" novalidate>
                  <div class="panel-body">
                    <div class="form-alert" data-form-alert hidden></div>
                    <div class="row gx-3">
                      <div class="col-md-6">
                        <div class="form-field">
                          <label class="form-label" for="adminName">Full name <span class="req">*</span></label>
                          <input class="form-control" id="adminName" name="name" type="text" required minlength="3" maxlength="80" data-rule="name" data-label="Full name" autocomplete="name">
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field">
                          <label class="form-label" for="adminEmail">Email <span class="req">*</span></label>
                          <input class="form-control" id="adminEmail" name="email" type="email" required data-rule="email" data-label="Email" autocomplete="email">
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field mb-md-0">
                          <label class="form-label" for="adminPhone">Phone <span class="optional">Optional</span></label>
                          <input class="form-control" id="adminPhone" name="phone" type="tel" maxlength="20" data-rule="phone" data-label="Phone" autocomplete="tel">
                        </div>
                      </div>
                      <div class="col-md-6">
                        <div class="form-field mb-0">
                          <label class="form-label" for="adminRole">Role</label>
                          <input class="form-control" id="adminRole" type="text" readonly>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="panel-footer justify-content-end">
                    <button type="button" class="btn btn-light" id="adminProfileCancel">Discard changes</button>
                    <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>Save changes</button>
                  </div>
                </form>
              </section>

              <section class="panel">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-key"></i>Change password</h2></div>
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
                    <div><h4>New complaints</h4><p>Notify me whenever a student submits a new complaint.</p></div>
                    <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" name="newComplaints" checked aria-label="New complaints"></div>
                  </div>
                  <div class="settings-row">
                    <div><h4>Critical alerts</h4><p>Immediate alert when the AI recommends critical priority.</p></div>
                    <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" name="criticalAlerts" checked aria-label="Critical alerts"></div>
                  </div>
                  <div class="settings-row">
                    <div><h4>Daily digest</h4><p>A morning summary of open complaints per department.</p></div>
                    <div class="form-check form-switch m-0"><input class="form-check-input" type="checkbox" role="switch" name="dailyDigest" aria-label="Daily digest"></div>
                  </div>
                </form>
              </section>

              <section class="panel danger-zone">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-rotate-left"></i>Demo data</h2></div>
                <div class="panel-body">
                  <div class="settings-row">
                    <div><h4>Reset sample data</h4><p>Restore all sample complaints, students and departments. Only affects this browser.</p></div>
                    <button type="button" class="btn btn-soft-danger" id="resetDemoBtn"><i class="fa-solid fa-rotate-left"></i>Reset data</button>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>

      <footer class="app-footer">
        <span>© 2026 Northbridge University · SmartCampus Admin Console</span>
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
  <script src="{{ asset('assets/js/admin.js') }}"></script>
</body>
</html>
