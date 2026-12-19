<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="csrf-token" content="{{ csrf_token() }}">
  <title>Report a Problem · SmartCampus Student Portal</title>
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
<body data-layout="student" data-page="report-problem">
  <a class="skip-link" href="#main-content">Skip to content</a>
  <div class="app-shell">
    <aside class="sidebar" id="sidebar"></aside>
    <div class="app-main">
      <header class="topbar" id="topbar"></header>

      <main class="app-content" id="main-content">
        <div class="page-header">
          <div>
            <p class="page-eyebrow"><i class="fa-solid fa-circle-plus"></i>New complaint</p>
            <h1 class="page-title">Report a campus problem</h1>
            <p class="page-subtitle">Describe the issue clearly. The AI system will suggest a category, priority and responsible department, which an administrator then reviews.</p>
          </div>
        </div>

        <div class="row g-3">
          <div class="col-lg-8">
            <!-- INTEGRATION: Laravel route POST /api/complaints (multipart/form-data) -->
            <form id="reportForm" class="panel" novalidate>
              <section class="form-section">
                <div class="form-alert" data-form-alert hidden></div>
                <div class="form-section-head">
                  <span class="section-step">1</span>
                  <div>
                    <h2 class="form-section-title">What is the problem?</h2>
                    <p class="form-section-desc">A short title and a clear description help the right team act faster.</p>
                  </div>
                </div>

                <div class="form-field">
                  <label class="form-label" for="title">Complaint title <span class="req">*</span></label>
                  <input class="form-control" id="title" name="title" type="text" required minlength="10" maxlength="120" data-label="Complaint title" placeholder="e.g. Wi-Fi disconnects every few minutes in the library">
                </div>

                <div class="form-field">
                  <label class="form-label" for="category">Category <span class="req">*</span></label>
                  <select class="form-select" id="category" name="category" required data-label="Category"></select>
                  <p class="form-hint">Choose the closest match. The AI may suggest a different category after analysing your description.</p>
                </div>

                <div class="form-field mb-0">
                  <label class="form-label" for="description">Description <span class="req">*</span></label>
                  <textarea class="form-control" id="description" name="description" rows="5" required minlength="30" maxlength="1000" data-counter data-label="Description" placeholder="What happened, since when, and how does it affect you or others?"></textarea>
                  <div class="form-row-meta">
                    <p class="form-hint">Include details such as equipment numbers, times and how many people are affected.</p>
                    <span class="char-counter" data-counter-for="description"></span>
                  </div>
                </div>
              </section>

              <section class="form-section">
                <div class="form-section-head">
                  <span class="section-step">2</span>
                  <div>
                    <h2 class="form-section-title">Where is it?</h2>
                    <p class="form-section-desc">The exact location lets the technician find the problem without delay.</p>
                  </div>
                </div>
                <div class="row gx-3">
                  <div class="col-md-6">
                    <div class="form-field">
                      <label class="form-label" for="campus">Campus location <span class="req">*</span></label>
                      <select class="form-select" id="campus" name="campus" required data-label="Campus location"></select>
                    </div>
                  </div>
                  <div class="col-md-6">
                    <div class="form-field">
                      <label class="form-label" for="building">Building <span class="req">*</span></label>
                      <select class="form-select" id="building" name="building" required data-label="Building" disabled>
                        <option value="">Select a campus first</option>
                      </select>
                    </div>
                  </div>
                  <div class="col-12">
                    <div class="form-field mb-0">
                      <label class="form-label" for="room">Floor / Room / Lab <span class="req">*</span></label>
                      <div class="input-icon">
                        <i class="fa-solid fa-location-dot"></i>
                        <input class="form-control" id="room" name="room" type="text" required minlength="2" maxlength="60" data-label="Floor / room / lab" placeholder="e.g. 2nd Floor · Room 204 or Computer Lab 3">
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section class="form-section">
                <div class="form-section-head">
                  <span class="section-step">3</span>
                  <div>
                    <h2 class="form-section-title">Who is affected?</h2>
                    <p class="form-section-desc">This is one input to the AI priority recommendation — you don't set the final priority.</p>
                  </div>
                </div>
                <div class="form-field mb-0">
                  <span class="form-label" id="impactLabel">Impact <span class="req">*</span></span>
                  <div class="choice-grid" role="radiogroup" aria-labelledby="impactLabel">
                    <label class="choice-card">
                      <input type="radio" name="impact" value="individual" required data-label="impact level">
                      <span class="choice-icon tone-slate"><i class="fa-solid fa-user"></i></span>
                      <span class="choice-title">Only me</span>
                      <span class="choice-desc">Inconvenient, but I can continue my work.</span>
                    </label>
                    <label class="choice-card">
                      <input type="radio" name="impact" value="group" data-label="impact level">
                      <span class="choice-icon tone-amber"><i class="fa-solid fa-users"></i></span>
                      <span class="choice-title">A class or group</span>
                      <span class="choice-desc">Disrupts a lecture, lab session or several students.</span>
                    </label>
                    <label class="choice-card is-danger">
                      <input type="radio" name="impact" value="safety" data-label="impact level">
                      <span class="choice-icon tone-red"><i class="fa-solid fa-triangle-exclamation"></i></span>
                      <span class="choice-title">Safety risk</span>
                      <span class="choice-desc">Possible injury, fire, flooding or a security threat.</span>
                    </label>
                  </div>
                </div>
                <div class="notice is-warning mt-3">
                  <i class="fa-solid fa-phone"></i>
                  <p class="mb-0"><strong>Immediate danger?</strong> For fire, injury or an active security threat, call Campus Security on 021-3456-7107 first, then submit this report.</p>
                </div>
              </section>

              <section class="form-section">
                <div class="form-section-head">
                  <span class="section-step">4</span>
                  <div>
                    <h2 class="form-section-title">Add a photo</h2>
                    <p class="form-section-desc">A clear photo often speeds up diagnosis, especially for damage and leaks.</p>
                  </div>
                </div>
                <div class="form-field mb-0">
                  <label class="form-label" for="photo">Photo <span class="optional">Optional</span></label>
                  <div class="dropzone" id="dropzone">
                    <input type="file" id="photo" name="photo" accept="image/jpeg,image/png,image/webp" data-rule="image" data-max-mb="5" data-label="Photo">
                    <span class="dropzone-icon"><i class="fa-solid fa-cloud-arrow-up"></i></span>
                    <span class="dropzone-title"><span>Click to upload</span> or drag and drop</span>
                    <span class="dropzone-hint">JPG, PNG or WebP · up to 5 MB</span>
                  </div>
                  <div class="upload-preview" id="uploadPreview" hidden>
                    <img id="previewImage" alt="Preview of the selected photo">
                    <div class="upload-meta">
                      <div class="upload-name" id="previewName"></div>
                      <div class="upload-size" id="previewSize"></div>
                    </div>
                    <button type="button" class="btn-icon is-danger" id="removePhoto" aria-label="Remove photo"><i class="fa-solid fa-trash-can"></i></button>
                  </div>
                </div>
              </section>

              <div class="form-actions">
                <p class="form-actions-note mb-0"><i class="fa-solid fa-lock"></i>Only you and campus administrators can see this report.</p>
                <div class="form-actions-buttons">
                  <button type="reset" class="btn btn-light">Clear form</button>
                  <button type="submit" class="btn btn-primary"><i class="fa-solid fa-paper-plane"></i>Submit complaint</button>
                </div>
              </div>
            </form>
          </div>

          <div class="col-lg-4">
            <div class="sticky-side stack">
              <section class="panel">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-list-check"></i>What happens next</h2></div>
                <div class="panel-body">
                  <ol class="side-steps">
                    <li>
                      <span class="icon-tile is-sm tone-violet"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
                      <div><h4>AI analysis</h4><p>Your description is analysed to suggest a category, priority and department.</p></div>
                    </li>
                    <li>
                      <span class="icon-tile is-sm tone-blue"><i class="fa-solid fa-user-check"></i></span>
                      <div><h4>Admin review</h4><p>An administrator confirms or adjusts the suggestion and assigns the complaint.</p></div>
                    </li>
                    <li>
                      <span class="icon-tile is-sm tone-amber"><i class="fa-solid fa-screwdriver-wrench"></i></span>
                      <div><h4>Department action</h4><p>The responsible team works on the problem and posts updates.</p></div>
                    </li>
                    <li>
                      <span class="icon-tile is-sm tone-green"><i class="fa-solid fa-circle-check"></i></span>
                      <div><h4>Resolution &amp; feedback</h4><p>You are notified when it is resolved and can rate the outcome.</p></div>
                    </li>
                  </ol>
                </div>
              </section>

              <section class="panel">
                <div class="panel-header"><h2 class="panel-title"><i class="fa-regular fa-lightbulb"></i>Tips for a good report</h2></div>
                <div class="panel-body">
                  <ul class="tip-list">
                    <li><i class="fa-solid fa-check"></i>One problem per complaint, so it reaches one team.</li>
                    <li><i class="fa-solid fa-check"></i>Mention equipment numbers, e.g. "PC-14" or "Projector B-204".</li>
                    <li><i class="fa-solid fa-check"></i>Say when it started and whether it happens all the time.</li>
                    <li><i class="fa-solid fa-check"></i>Check the tracker first — it may already be reported.</li>
                  </ul>
                </div>
              </section>

              <div class="notice is-sample">
                <i class="fa-solid fa-flask"></i>
                <p class="mb-0"><strong>Demo mode:</strong> AI results are generated in the browser as samples. The Python Flask AI service will replace them later.</p>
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
