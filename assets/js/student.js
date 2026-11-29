/**
 * SmartCampus — Student panel controllers (student.js)
 * ------------------------------------------------------------------
 * One init function per page, selected by <body data-page="…">.
 * Every read/write goes through `Api` (api.js), so the Laravel API can
 * replace the demo layer without changing these controllers.
 */
(function () {
  'use strict';

  const Ref = MockData.reference;
  const { $, $$, esc } = UI;

  /* ==================================================================
     Shared helpers
     ================================================================== */
  const PENDING = ['submitted', 'under-review'];
  const ACTIVE = ['assigned', 'in-progress'];
  const STATUS_GROUPS = { pending: PENDING, active: ACTIVE };
  const RATING_LABELS = ['', 'Very poor', 'Poor', 'Okay', 'Good', 'Excellent'];

  const programOptions = () => Ref.programs.map(p => [p.name, p.name]);
  const semesterOptions = () => Ref.semesters.map(s => [String(s), `Semester ${s}`]);
  const categoryOptions = () => Ref.categories.map(c => [c.id, c.name]);
  const locationOf = c => `${c.building} · ${c.room}`;
  const matchesStatus = (c, filter) => !filter || (STATUS_GROUPS[filter] ? STATUS_GROUPS[filter].includes(c.status) : c.status === filter);
  const fileSize = bytes => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);
  const meta = (label, value) => `<div><span class="meta-label">${label}</span><div class="meta-value">${value}</div></div>`;
  const resolutionHours = c => (new Date(c.resolvedAt) - new Date(c.createdAt)) / 36e5;

  const PRIORITY_NOTES = {
    critical: 'Safety-related — should be handled immediately.',
    high: 'Affects teaching or many people — handle within 24 hours.',
    medium: 'Should be scheduled within a few working days.',
    low: 'Can be handled during routine maintenance.'
  };

  const PIPELINE = [
    ['fa-broom', 'tone-slate', 'Pre-processing', 'Clean and normalise the complaint text.', 'Python'],
    ['fa-vector-square', 'tone-violet', 'Embedding', 'Convert the description into a semantic vector.', 'Sentence Transformers'],
    ['fa-tags', 'tone-blue', 'Classification', 'Predict the category and priority.', 'Scikit-learn'],
    ['fa-database', 'tone-cyan', 'Similarity search', 'Retrieve the closest past complaints.', 'ChromaDB'],
    ['fa-paper-plane', 'tone-green', 'Recommendation', 'Return results to Laravel for admin review.', 'Flask API']
  ];

  function redirectIfSignedIn() {
    const session = Api.auth.current();
    if (session && session.role === 'student') {
      window.location.replace('dashboard.html');
      return true;
    }
    return false;
  }

  /* Keeps the "Track Complaints" sidebar badge in sync after changes */
  function refreshTrackBadge(session) {
    const link = $('.nav-item[href="complaint-tracking.html"]');
    if (!link) return;
    const count = Api.navCounts(session)['complaint-tracking'];
    let badge = link.querySelector('.nav-badge');
    if (!count) { if (badge) badge.remove(); return; }
    if (!badge) {
      badge = document.createElement('span');
      badge.className = 'nav-badge';
      link.appendChild(badge);
    }
    badge.textContent = count;
  }

  /* Resizes an uploaded photo in the browser so the demo stays within
     localStorage limits. INTEGRATION: send the original File to Laravel. */
  function compressImage(file, max = 1200, quality = 0.75) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, max / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  const similarItem = ({ complaint: s, score }) => {
    const pct = Math.round(score * 100);
    return `
      <li class="similar-item">
        <div class="min-w-0"><span class="cell-id">${s.id}</span><p class="similar-title">${esc(s.title)}</p></div>
        <div class="similar-score"><span class="score-value">${pct}%</span><span class="score-label">similarity</span></div>
        <div class="progress-slim"><span class="bar-fill is-violet" data-width="${pct}"></span></div>
        <div class="similar-meta">
          ${UI.categoryChip(s.category)}${UI.statusBadge(s.status)}
          <span><i class="fa-regular fa-calendar me-1"></i>${UI.formatDate(s.createdAt)}</span>
          ${s.resolution ? `<span><i class="fa-solid fa-check me-1"></i>${esc(s.resolution)}</span>` : ''}
        </div>
      </li>`;
  };

  /* ==================================================================
     Page 1 — Login & Registration
     ================================================================== */
  function initLogin() {
    if (redirectIfSignedIn()) return;
    UI.bindLogin({ role: 'student', demoId: 'FA24-BSCS-112', demoPassword: 'Student@123' });
  }

  function initRegister() {
    if (redirectIfSignedIn()) return;
    const form = $('#registerForm');
    const studentId = $('#studentId');
    UI.fillSelect($('#department'), programOptions(), 'Select your department');
    UI.fillSelect($('#semester'), semesterOptions(), 'Select semester');
    studentId.addEventListener('blur', () => { studentId.value = studentId.value.trim().toUpperCase(); });

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Creating account…');
      try {
        await Api.auth.register(data);
        Validation.alert(form, 'success', 'Account created. Redirecting you to sign in…');
        setTimeout(() => { window.location.href = `login.html?registered=${encodeURIComponent(data.email.toLowerCase())}`; }, 800);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    });
  }

  /* ==================================================================
     Page 2 — Dashboard
     ================================================================== */
  async function initDashboard(session) {
    $('#todayLabel').textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    $('#welcomeTitle').textContent = `${UI.greeting()}, ${session.name.split(' ')[0]}`;

    const [profile, complaints, notifications] = await Promise.all([
      Api.auth.profile(session),
      Api.complaints.list({ studentId: session.userId }),
      Api.notifications.list(session)
    ]);

    $('#welcomeChips').innerHTML = [
      ['fa-id-card', profile.id],
      ['fa-graduation-cap', profile.department],
      ['fa-layer-group', `Semester ${profile.semester}`]
    ].map(([icon, text]) => `<span class="welcome-chip"><i class="fa-solid ${icon}"></i>${esc(text)}</span>`).join('');

    /* Summary cards */
    const count = statuses => complaints.filter(c => statuses.includes(c.status)).length;
    const resolved = complaints.filter(c => c.status === 'resolved');
    UI.animateCount($('#statTotal'), complaints.length);
    UI.animateCount($('#statPending'), count(PENDING));
    UI.animateCount($('#statProgress'), count(ACTIVE));
    UI.animateCount($('#statResolved'), resolved.length);
    const recent = complaints.filter(c => Date.now() - new Date(c.createdAt).getTime() < 30 * 864e5).length;
    $('#statTotalMeta').textContent = `${recent} submitted in the last 30 days`;
    if (resolved.length) $('#statResolvedMeta').textContent = `Avg. ${UI.formatDuration(Charts.stats.avgHours(resolved))} to resolve`;

    /* Profile summary */
    const rate = complaints.length ? Math.round((resolved.length / complaints.length) * 100) : 0;
    const summary = $('#profileSummary');
    summary.innerHTML = `
      <div class="profile-mini">
        <div class="profile-mini-head">${UI.avatar(profile.name, 'lg')}<div class="min-w-0"><h3>${esc(profile.name)}</h3><p class="truncate">${esc(profile.email)}</p></div></div>
        <dl class="kv-list">
          <dt>Student ID</dt><dd>${esc(profile.id)}</dd>
          <dt>Department</dt><dd>${esc(profile.department)}</dd>
          <dt>Semester</dt><dd>Semester ${profile.semester}</dd>
          <dt>Member since</dt><dd>${UI.formatDate(profile.registeredAt)}</dd>
        </dl>
        <div>
          <div class="meter-label"><span>Resolution rate</span><strong>${rate}%</strong></div>
          <div class="progress-slim"><span class="bar-fill is-green" data-width="${rate}"></span></div>
        </div>
      </div>`;
    UI.hydrate(summary);

    /* Recent complaints */
    $('#recentBody').innerHTML = complaints.length
      ? complaints.slice(0, 5).map(c => `
        <tr>
          <td><a class="cell-id" href="complaint-tracking.html?id=${c.id}">${c.id}</a></td>
          <td><span class="cell-title">${esc(c.title)}</span><span class="cell-sub">${esc(locationOf(c))}</span></td>
          <td>${UI.categoryChip(c.category)}</td>
          <td>${UI.statusBadge(c.status)}</td>
          <td class="nowrap">${UI.formatDate(c.createdAt)}</td>
          <td class="text-end"><a class="btn btn-light btn-sm" href="complaint-tracking.html?id=${c.id}">Track</a></td>
        </tr>`).join('')
      : `<tr class="empty-row"><td colspan="6">${UI.emptyState({
        icon: 'fa-clipboard-list', title: 'No complaints yet', text: 'When you report a problem it will appear here.',
        action: '<a class="btn btn-primary btn-sm" href="report-problem.html"><i class="fa-solid fa-circle-plus"></i>Report a problem</a>'
      })}</td></tr>`;

    /* Status overview chart */
    Charts.doughnut('statusChart', {
      labels: Ref.statuses.map(s => s.label),
      data: Ref.statuses.map(s => complaints.filter(c => c.status === s.id).length),
      colors: Ref.statuses.map(s => Charts.STATUS[s.id]),
      center: { value: complaints.length, label: 'complaints' },
      legendEl: 'statusLegend',
      label: 'Your complaints by status'
    });

    /* Recent activity (timeline entries across all complaints) */
    const activity = complaints
      .flatMap(c => c.timeline.map(t => ({ ...t, id: c.id })))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 6);
    $('#activityList').innerHTML = activity.length
      ? activity.map(a => `
        <li class="activity-item">
          <span class="activity-icon tone-${UI.STATUS_TONE[a.status]}"><i class="fa-solid ${UI.status(a.status).icon}"></i></span>
          <div class="min-w-0">
            <p class="activity-text"><a href="complaint-tracking.html?id=${a.id}">${a.id}</a> · <strong>${UI.status(a.status).label}</strong> — ${esc(a.note)}</p>
            <span class="activity-time">${esc(a.by)} · ${UI.timeAgo(a.at)}</span>
          </div>
        </li>`).join('')
      : `<li>${UI.emptyState({ icon: 'fa-clock-rotate-left', title: 'No activity yet' })}</li>`;

    /* Notifications */
    const renderNotifications = items => {
      $('#dashNotifications').innerHTML = items.length
        ? items.slice(0, 5).map(n => `
          <li class="activity-item">
            <span class="activity-icon tone-${UI.STATUS_TONE[n.status] || 'blue'}"><i class="fa-solid ${n.unread ? 'fa-bell' : 'fa-check'}"></i></span>
            <div class="min-w-0">
              <p class="activity-text"><a href="complaint-tracking.html?id=${n.id}">${esc(n.title)}</a>${n.unread ? ' <span class="badge-status is-assigned ms-1"><span class="dot"></span>New</span>' : ''}</p>
              <span class="activity-time">${esc(n.text)} · ${UI.timeAgo(n.at)}</span>
            </div>
          </li>`).join('')
        : `<li>${UI.emptyState({ icon: 'fa-bell-slash', title: 'No notifications', text: 'Status updates from departments will appear here.' })}</li>`;
    };
    renderNotifications(notifications);

    $('#dashMarkRead').addEventListener('click', async () => {
      await Api.notifications.markAllRead('student');
      const dot = $('[data-notif-count]');
      if (dot) dot.hidden = true;
      $$('.notif-item.is-unread').forEach(n => n.classList.remove('is-unread'));
      renderNotifications(await Api.notifications.list(session));
      UI.toast('All notifications marked as read.', 'success');
    });
  }

  /* ==================================================================
     Page 3 — Report a campus problem
     ================================================================== */
  function initReport(session) {
    const form = $('#reportForm');
    const campus = $('#campus');
    const building = $('#building');
    const photo = $('#photo');
    const preview = $('#uploadPreview');
    const zone = $('#dropzone');
    let attachment = null;

    UI.fillSelect($('#category'), categoryOptions(), 'Select a category');
    UI.fillSelect(campus, Ref.campuses.map(c => [c.name, c.name]), 'Select campus');

    /* Dependent building list */
    const syncBuildings = () => {
      const selected = Ref.campuses.find(c => c.name === campus.value);
      building.disabled = !selected;
      UI.fillSelect(building, selected ? selected.buildings.map(b => [b, b]) : [], selected ? 'Select building' : 'Select a campus first');
      building.value = '';
    };
    campus.addEventListener('change', syncBuildings);

    /* Impact cards */
    const cards = $$('.choice-card', form);
    const syncChoices = () => cards.forEach(card => card.classList.toggle('is-selected', card.querySelector('input').checked));
    form.addEventListener('change', e => { if (e.target.name === 'impact') syncChoices(); });

    /* Photo upload with preview */
    const clearPhoto = () => {
      photo.value = '';
      attachment = null;
      preview.hidden = true;
      $('#previewImage').removeAttribute('src');
      Validation.clearFieldError(photo);
    };
    photo.addEventListener('change', async () => {
      const file = photo.files[0];
      if (!file) { clearPhoto(); return; }
      if (!Validation.validateField(photo)) { attachment = null; preview.hidden = true; return; }
      try {
        attachment = await compressImage(file);
        $('#previewImage').src = attachment;
        $('#previewName').textContent = file.name;
        $('#previewSize').textContent = `${fileSize(file.size)} · resized for upload`;
        preview.hidden = false;
      } catch (err) {
        clearPhoto();
        UI.toast('This image could not be read. Please choose another file.', 'error');
      }
    });
    $('#removePhoto').addEventListener('click', clearPhoto);
    ['dragenter', 'dragover'].forEach(type => zone.addEventListener(type, e => { e.preventDefault(); zone.classList.add('is-dragover'); }));
    ['dragleave', 'dragend'].forEach(type => zone.addEventListener(type, () => zone.classList.remove('is-dragover')));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('is-dragover');
      if (e.dataTransfer && e.dataTransfer.files.length) {
        photo.files = e.dataTransfer.files;
        photo.dispatchEvent(new Event('change', { bubbles: true }));
      }
    });

    form.addEventListener('reset', () => setTimeout(() => { clearPhoto(); syncChoices(); syncBuildings(); }));

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Analysing & submitting…');
      try {
        const complaint = await Api.complaints.create({ ...data, attachment }, session);
        form.reset();
        UI.setLoading(button, false);
        refreshTrackBadge(session);
        showSubmitted(complaint);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    });
  }

  function showSubmitted(c) {
    UI.modal({
      body: `
        <div class="submit-success">
          <span class="submit-success-icon"><i class="fa-solid fa-check"></i></span>
          <h3>Complaint submitted</h3>
          <p class="mb-1">Your complaint has been recorded and sent to the complaint desk.</p>
          <span class="submit-id">${c.id}</span>
          <div class="submit-ai-preview">
            <div><span>AI category</span><strong>${esc(UI.category(c.aiCategory).name)}</strong></div>
            <div><span>AI priority</span>${UI.priorityBadge(c.aiPriority)}</div>
            <div><span>Suggested department</span><strong>${esc(c.aiDepartmentName)}</strong></div>
          </div>
          <p class="fs-xs text-muted-2 mb-3"><i class="fa-solid fa-flask me-1"></i>Sample AI result — an administrator will review these recommendations.</p>
          <div class="submit-actions">
            <a class="btn btn-primary" href="ai-analysis.html?id=${c.id}"><i class="fa-solid fa-wand-magic-sparkles"></i>View AI analysis</a>
            <a class="btn btn-light" href="complaint-tracking.html?id=${c.id}"><i class="fa-solid fa-route"></i>Track complaint</a>
          </div>
          <button type="button" class="btn btn-link btn-sm mt-3" data-bs-dismiss="modal">Report another problem</button>
        </div>`
    });
    UI.toast(`${c.id} was submitted successfully.`, 'success', 'Complaint submitted');
  }

  /* ==================================================================
     Page 4 — AI complaint analysis (sample results)
     ================================================================== */
  async function initAnalysis(session) {
    const picker = $('#complaintPicker');
    const root = $('#analysisRoot');
    const complaints = await Api.complaints.list({ studentId: session.userId });

    if (!complaints.length) {
      picker.closest('.ai-picker').hidden = true;
      root.innerHTML = `<section class="panel">${UI.emptyState({
        icon: 'fa-wand-magic-sparkles', title: 'No complaints to analyse', text: 'Submit a complaint to see how the AI system classifies it.',
        action: '<a class="btn btn-primary btn-sm" href="report-problem.html"><i class="fa-solid fa-circle-plus"></i>Report a problem</a>'
      })}</section>`;
      return;
    }

    UI.fillSelect(picker, complaints.map(c => [c.id, `${c.id} — ${c.title}`]));
    const requested = UI.getParam('id');
    picker.value = complaints.some(c => c.id === requested) ? requested : complaints[0].id;

    const load = async id => {
      root.innerHTML = `
        <section class="panel panel-body mb-3"><div class="skeleton skeleton-title mb-3"></div><div class="skeleton skeleton-line mb-2"></div><div class="skeleton skeleton-line w-75"></div></section>
        <div class="ai-result-grid"><div class="skeleton skeleton-block"></div><div class="skeleton skeleton-block"></div><div class="skeleton skeleton-block"></div></div>`;
      UI.setParam('id', id);
      const result = await Api.ai.analysisFor(id);
      root.innerHTML = renderAnalysis(result);
      UI.hydrate(root);
    };
    picker.addEventListener('change', () => load(picker.value));
    await load(picker.value);
  }

  function renderAnalysis({ complaint: c, similar, keywords, urgent, reasons, distribution }) {
    const conf = Math.round(c.confidence * 100);
    const level = conf >= 80 ? 'High' : conf >= 60 ? 'Moderate' : 'Low';
    const ringTone = conf >= 80 ? 'is-green' : conf >= 60 ? '' : 'is-amber';
    const cat = UI.category(c.aiCategory);
    const differs = c.studentCategory !== c.aiCategory;
    const extraUrgent = urgent.filter(u => !keywords.includes(u));
    const keywordHtml = keywords.length || extraUrgent.length
      ? keywords.map(k => `<span class="keyword">${esc(k)}</span>`).join('') +
        extraUrgent.map(u => `<span class="keyword is-urgent"><i class="fa-solid fa-triangle-exclamation me-1"></i>${esc(u)}</span>`).join('')
      : '<span class="fs-sm text-muted-2">No category keywords detected.</span>';

    return `
      <section class="panel mb-3">
        <div class="panel-body">
          <div class="detail-head">
            <div class="min-w-0">
              <span class="cell-id">${c.id}</span>
              <h2 class="detail-title">${esc(c.title)}</h2>
              <p class="detail-sub mb-0">Submitted ${UI.formatDate(c.createdAt, true)} · ${esc(c.campus)}, ${esc(locationOf(c))}</p>
            </div>
            <div class="detail-badges">${UI.statusBadge(c.status)}<span class="sample-badge"><i class="fa-solid fa-flask"></i>Sample AI result</span></div>
          </div>
          <div class="detail-section mt-3">
            <p class="detail-section-title"><i class="fa-regular fa-file-lines"></i>Submitted description</p>
            <p class="description-block">${esc(c.description)}</p>
          </div>
          <div class="d-flex flex-wrap gap-3 mt-3 fs-sm text-muted-2">
            <span>Your category: ${UI.categoryChip(c.studentCategory)}</span>
            <span>Reported impact: <strong class="text-ink">${esc(UI.impact(c.impact).label)}</strong></span>
          </div>
        </div>
      </section>

      <div class="ai-result-grid mb-3">
        <article class="ai-result-card">
          <div class="ai-result-head"><p class="ai-result-label">Predicted category</p><span class="icon-tile is-sm tone-blue"><i class="fa-solid ${cat.icon}"></i></span></div>
          <p class="ai-result-value">${esc(cat.name)}</p>
          <p class="ai-result-note">${differs ? `Different from your selection (${esc(UI.category(c.studentCategory).name)}). An administrator will confirm the final category.` : 'Matches the category you selected.'}</p>
        </article>
        <article class="ai-result-card is-priority">
          <div class="ai-result-head"><p class="ai-result-label">Recommended priority</p><span class="icon-tile is-sm tone-orange"><i class="fa-solid fa-gauge-high"></i></span></div>
          <p class="ai-result-value">${UI.priorityBadge(c.aiPriority)}</p>
          <p class="ai-result-note">${PRIORITY_NOTES[c.aiPriority] || ''}</p>
        </article>
        <article class="ai-result-card is-department">
          <div class="ai-result-head"><p class="ai-result-label">Recommended department</p><span class="icon-tile is-sm tone-navy"><i class="fa-solid fa-building"></i></span></div>
          <p class="ai-result-value">${esc(c.aiDepartmentName)}</p>
          <p class="ai-result-note">${c.department ? `Currently assigned to ${esc(c.departmentName)}.` : 'Awaiting assignment by an administrator.'}</p>
        </article>
      </div>

      <div class="row g-3 mb-3">
        <div class="col-lg-5">
          <section class="panel h-100">
            <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-bullseye"></i>Confidence score</h2></div>
            <div class="panel-body">
              <div class="confidence-wrap mb-4">
                <div class="ring is-lg ${ringTone}" data-ring="${conf}"><div class="ring-content"><span class="ring-value">${conf}%</span><span class="ring-label">confidence</span></div></div>
                <div class="confidence-text">
                  <h3>${level} confidence</h3>
                  <p>How certain the model is about the predicted category.</p>
                  <div class="confidence-scale">${['Low', 'Moderate', 'High'].map(l => `<span class="${l === level ? 'is-current' : ''}">${l}</span>`).join('')}</div>
                </div>
              </div>
              <p class="detail-section-title">Category probabilities</p>
              ${distribution.map((d, i) => {
                const pct = Math.round(d.value * 100);
                return `<div class="prob-row"><span class="truncate">${esc(UI.category(d.category).name)}</span><div class="progress-slim"><span class="bar-fill ${i === 0 ? '' : 'is-slate'}" data-width="${pct}"></span></div><span class="prob-value">${pct}%</span></div>`;
              }).join('')}
            </div>
          </section>
        </div>
        <div class="col-lg-7">
          <section class="panel h-100">
            <div class="panel-header"><h2 class="panel-title"><i class="fa-solid fa-lightbulb"></i>Analysis explanation</h2></div>
            <div class="panel-body">
              <ul class="reason-list mb-4">${reasons.map(r => `<li><i class="fa-solid fa-circle-check"></i><span>${esc(r)}</span></li>`).join('')}</ul>
              <p class="detail-section-title">Detected keywords</p>
              <div class="tag-list">${keywordHtml}</div>
            </div>
          </section>
        </div>
      </div>

      <section class="panel mb-3">
        <div class="panel-header">
          <div>
            <h2 class="panel-title"><i class="fa-solid fa-diagram-project"></i>Similar previous complaints</h2>
            <p class="panel-subtitle">Found by comparing your description with past reports (sample similarity search)</p>
          </div>
        </div>
        <div class="panel-body">
          ${similar.length
            ? `<ul class="similar-list">${similar.map(similarItem).join('')}</ul>`
            : UI.emptyState({ icon: 'fa-magnifying-glass', title: 'No similar complaints found', text: 'This looks like a new type of problem.' })}
        </div>
      </section>

      <section class="panel">
        <div class="panel-header">
          <div>
            <h2 class="panel-title"><i class="fa-solid fa-gears"></i>How the AI analysis will work</h2>
            <p class="panel-subtitle">Planned production pipeline, served by a Python Flask API</p>
          </div>
        </div>
        <div class="panel-body">
          <div class="pipeline">
            ${PIPELINE.map(([icon, tone, title, text, tech]) => `
              <div class="pipeline-step">
                <span class="icon-tile is-sm ${tone}"><i class="fa-solid ${icon}"></i></span>
                <h4>${title}</h4><p>${text}</p><span class="pipeline-tech">${tech}</span>
              </div>`).join('')}
          </div>
        </div>
      </section>`;
  }

  /* ==================================================================
     Page 5 — Complaint tracking
     ================================================================== */
  async function initTracking(session) {
    const complaints = await Api.complaints.list({ studentId: session.userId });
    const detail = $('#trackDetail');
    const body = $('#trackBody');
    let filter = 'all';
    let selected = complaints.find(c => c.id === UI.getParam('id')) ||
      complaints.find(c => c.status !== 'resolved') || complaints[0] || null;

    const table = UI.createTable({
      tbody: body,
      pager: $('#trackPager'),
      pageSize: 8,
      colspan: 8,
      filter: c => filter === 'all' || (filter === 'open' ? c.status !== 'resolved' : c.status === 'resolved'),
      empty: UI.emptyState({ icon: 'fa-route', title: 'No complaints in this view', text: 'Try another filter or report a new problem.' }),
      row: c => `
        <tr class="is-clickable${selected && c.id === selected.id ? ' is-selected' : ''}" data-id="${c.id}" tabindex="0" aria-label="Show progress of ${c.id}">
          <td><span class="cell-id">${c.id}</span></td>
          <td><span class="cell-title">${esc(c.title)}</span></td>
          <td>${UI.categoryChip(c.category)}</td>
          <td><span class="cell-title">${esc(c.campus)}</span><span class="cell-sub">${esc(c.building)}</span></td>
          <td>${esc(c.departmentName)}</td>
          <td>${UI.statusBadge(c.status)}</td>
          <td class="nowrap">${UI.formatDate(c.createdAt)}</td>
          <td class="nowrap">${UI.timeAgo(c.updatedAt)}</td>
        </tr>`
    });

    const select = id => {
      selected = complaints.find(c => c.id === id) || selected;
      renderTrackDetail(detail, selected);
      table.render();
      UI.setParam('id', id);
      window.scrollTo({ top: detail.getBoundingClientRect().top + window.scrollY - 84, behavior: 'smooth' });
    };
    body.addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) select(tr.dataset.id); });
    body.addEventListener('keydown', e => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const tr = e.target.closest('tr[data-id]');
      if (tr) { e.preventDefault(); select(tr.dataset.id); }
    });
    $$('#trackFilter button').forEach(btn => btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      $$('#trackFilter button').forEach(b => b.classList.toggle('is-active', b === btn));
      table.render(true);
    }));

    renderTrackDetail(detail, selected);
    table.setItems(complaints);
  }

  function renderTrackDetail(el, c) {
    if (!c) {
      el.innerHTML = UI.emptyState({
        icon: 'fa-route', title: 'Nothing to track yet', text: 'Complaints you submit will appear here with live progress.',
        action: '<a class="btn btn-primary btn-sm" href="report-problem.html"><i class="fa-solid fa-circle-plus"></i>Report a problem</a>'
      });
      return;
    }
    const nextStep = {
      'submitted': 'The complaint desk will review your report together with the AI recommendation.',
      'under-review': 'An administrator is confirming the category and choosing the responsible department.',
      'assigned': `${c.departmentName} will schedule the work.`,
      'in-progress': `${c.departmentName} is working on it. You will be notified when it is resolved.`
    }[c.status];

    const sideResolved = `
      <div class="resolution-box">
        <i class="fa-solid fa-circle-check"></i>
        <div>
          <h4>Resolution details</h4>
          <p>${esc(c.resolution || 'Marked as resolved by the department.')}</p>
          <p class="fs-xs text-muted-2 mb-0">Resolved ${UI.formatDate(c.resolvedAt, true)} · took ${UI.formatDuration(resolutionHours(c))}</p>
        </div>
      </div>
      ${c.feedback
        ? `<div class="feedback-given">${UI.stars(c.feedback.rating)}<p>${esc(c.feedback.comment)}</p><small>Your feedback · ${UI.formatDate(c.feedback.at)}</small></div>`
        : `<a class="btn btn-primary" href="feedback-history.html?feedback=${c.id}"><i class="fa-solid fa-star"></i>Rate this resolution</a>`}`;

    el.innerHTML = `
      <div class="panel-header">
        <div class="detail-head w-100">
          <div class="min-w-0">
            <span class="cell-id">${c.id}</span>
            <h2 class="detail-title">${esc(c.title)}</h2>
            <p class="detail-sub mb-0">${esc(c.campus)} · ${esc(locationOf(c))}</p>
          </div>
          <div class="detail-badges">${UI.statusBadge(c.status)}<a class="btn btn-light btn-sm" href="ai-analysis.html?id=${c.id}"><i class="fa-solid fa-wand-magic-sparkles"></i>AI analysis</a></div>
        </div>
      </div>
      <div class="meta-band">
        <div class="meta-grid">
          ${meta('Category', UI.categoryChip(c.category))}
          ${meta('Campus location', esc(c.campus))}
          ${meta('Assigned department', esc(c.departmentName))}
          ${meta('Current status', UI.statusBadge(c.status))}
          ${meta('Submitted', UI.formatDate(c.createdAt, true))}
          ${meta('Last updated', UI.formatDate(c.updatedAt, true))}
        </div>
      </div>
      <div class="stepper-wrap">${UI.stepper(c)}</div>
      <div class="track-columns">
        <div>
          <p class="detail-section-title"><i class="fa-solid fa-clipboard-list"></i>Administrative updates</p>
          ${UI.timeline([...c.timeline].reverse())}
        </div>
        <div class="stack-sm">
          ${c.status === 'resolved' ? sideResolved : `<div class="notice is-info"><i class="fa-solid fa-forward"></i><div><strong>Next step</strong><p class="mb-0">${esc(nextStep)}</p></div></div>`}
          <div class="notice"><i class="fa-solid fa-gauge-high"></i><div><strong>Priority</strong><p class="mb-0 mt-1">${UI.priorityBadge(c.priority)} <span class="ms-1">${c.aiReviewed ? 'Confirmed by an administrator.' : 'AI recommendation awaiting review.'}</span></p></div></div>
          ${c.attachment ? `<div class="attachment-thumb"><img src="${c.attachment}" alt="Photo attached to ${c.id}"><span>Photo attached to this report</span></div>` : ''}
        </div>
      </div>`;
  }

  /* ==================================================================
     Page 6 — Feedback & complaint history
     ================================================================== */
  const feedbackCell = c => {
    if (c.feedback) return UI.stars(c.feedback.rating);
    if (c.status === 'resolved') return `<button type="button" class="btn btn-soft-primary btn-sm" data-feedback="${c.id}"><i class="fa-regular fa-star"></i>Give feedback</button>`;
    return '<span class="fs-xs text-subtle">After resolution</span>';
  };

  async function initHistory(session) {
    let complaints = await Api.complaints.list({ studentId: session.userId });
    const search = $('#historySearch');
    const status = $('#historyStatus');
    const category = $('#historyCategory');
    const find = id => complaints.find(c => c.id === id);

    UI.fillSelect(category, categoryOptions(), 'All categories');
    search.value = UI.getParam('q') || '';
    const requestedStatus = UI.getParam('status');
    if (requestedStatus && [...status.options].some(o => o.value === requestedStatus)) status.value = requestedStatus;

    const table = UI.createTable({
      tbody: $('#historyBody'),
      pager: $('#historyPager'),
      pageSize: 8,
      colspan: 6,
      filter: c => UI.matches(c, search.value, ['id', 'title', 'campus', 'building', 'room']) &&
        matchesStatus(c, status.value) && (!category.value || c.category === category.value),
      empty: UI.emptyState({ icon: 'fa-filter-circle-xmark', title: 'No complaints match your filters', text: 'Try a different search term or clear the filters.' }),
      row: c => `
        <tr>
          <td><span class="cell-id">${c.id}</span></td>
          <td><span class="cell-title">${esc(c.title)}</span><span class="cell-sub">${esc(UI.category(c.category).name)} · ${esc(c.building)}</span></td>
          <td class="nowrap">${UI.formatDate(c.createdAt)}</td>
          <td>${UI.statusBadge(c.status)}</td>
          <td>${feedbackCell(c)}</td>
          <td><div class="cell-actions"><button type="button" class="btn btn-light btn-sm" data-view="${c.id}"><i class="fa-regular fa-eye"></i>View details</button></div></td>
        </tr>`
    });

    const refreshCount = () => { $('#historyCount').innerHTML = `<strong>${table.filtered().length}</strong> of ${complaints.length} complaints`; };
    const rerender = () => { table.render(true); refreshCount(); };
    search.addEventListener('input', UI.debounce(rerender, 180));
    [status, category].forEach(el => el.addEventListener('change', rerender));

    const renderSide = () => {
      const rated = complaints.filter(c => c.feedback);
      const avg = rated.length ? rated.reduce((sum, c) => sum + c.feedback.rating, 0) / rated.length : 0;
      $('#ratingSummary').innerHTML = rated.length
        ? `<div class="rating-summary"><span class="rating-big">${avg.toFixed(1)}</span><div>${UI.stars(Math.round(avg))}<p class="fs-sm text-muted-2 mb-0 mt-1">Average of ${rated.length} rating${rated.length > 1 ? 's' : ''} you have given</p></div></div>`
        : '<p class="fs-sm text-muted-2 mb-0">You have not rated any resolutions yet.</p>';

      const waiting = complaints.filter(c => c.status === 'resolved' && !c.feedback);
      $('#awaitingList').innerHTML = waiting.length
        ? waiting.map(c => `
          <li class="awaiting-item">
            <span class="icon-tile is-sm tone-green"><i class="fa-solid fa-circle-check"></i></span>
            <div class="awaiting-body"><strong>${esc(c.title)}</strong><span>${c.id} · resolved ${UI.timeAgo(c.resolvedAt)}</span></div>
            <button type="button" class="btn btn-soft-primary btn-sm" data-feedback="${c.id}">Rate</button>
          </li>`).join('')
        : `<li>${UI.emptyState({ icon: 'fa-face-smile', title: 'All caught up', text: 'You have rated every resolved complaint.' })}</li>`;
    };

    const onFeedback = updated => {
      complaints = complaints.map(c => (c.id === updated.id ? updated : c));
      table.setItems(complaints, true);
      refreshCount();
      renderSide();
    };

    $('#historyBody').addEventListener('click', e => {
      const view = e.target.closest('[data-view]');
      if (view) { openDetails(find(view.dataset.view), session, onFeedback); return; }
      const rate = e.target.closest('[data-feedback]');
      if (rate) openFeedback(find(rate.dataset.feedback), session, onFeedback);
    });
    $('#awaitingList').addEventListener('click', e => {
      const rate = e.target.closest('[data-feedback]');
      if (rate) openFeedback(find(rate.dataset.feedback), session, onFeedback);
    });

    table.setItems(complaints);
    refreshCount();
    renderSide();

    const direct = find(UI.getParam('feedback'));
    if (direct) openFeedback(direct, session, onFeedback);
  }

  function openDetails(c, session, onFeedback) {
    if (!c) return;
    const feedbackBlock = c.feedback
      ? `<div class="feedback-given">${UI.stars(c.feedback.rating)}<p>${esc(c.feedback.comment)}</p><small>Submitted ${UI.formatDate(c.feedback.at)}</small></div>`
      : c.status === 'resolved'
        ? '<button type="button" class="btn btn-primary" data-open-feedback><i class="fa-solid fa-star"></i>Rate this resolution</button>'
        : '<div class="notice"><i class="fa-solid fa-lock"></i><p class="mb-0">Feedback becomes available once this complaint is resolved.</p></div>';

    const m = UI.modal({
      title: `<span class="cell-id">${c.id}</span>Complaint details`,
      size: 'lg',
      body: `
        <div class="detail-head mb-3">
          <div class="min-w-0"><h3 class="detail-title mt-0">${esc(c.title)}</h3><p class="detail-sub mb-0">${esc(c.campus)} · ${esc(locationOf(c))}</p></div>
          <div class="detail-badges">${UI.statusBadge(c.status)}${UI.priorityBadge(c.priority)}</div>
        </div>
        <div class="meta-grid mb-4">
          ${meta('Category', UI.categoryChip(c.category))}
          ${meta('Department', esc(c.departmentName))}
          ${meta('Submitted', UI.formatDate(c.createdAt, true))}
          ${meta('Last updated', UI.formatDate(c.updatedAt, true))}
        </div>
        <div class="mb-4">${UI.stepper(c)}</div>
        <div class="detail-section"><p class="detail-section-title">Description</p><p class="description-block">${esc(c.description)}</p></div>
        ${c.status === 'resolved' ? `<div class="detail-section"><p class="detail-section-title">Resolution</p><div class="resolution-box"><i class="fa-solid fa-circle-check"></i><div><p>${esc(c.resolution || 'Marked as resolved.')}</p></div></div></div>` : ''}
        <div class="detail-section"><p class="detail-section-title">Updates</p>${UI.timeline([...c.timeline].reverse())}</div>
        <div class="detail-section"><p class="detail-section-title">Your feedback</p>${feedbackBlock}</div>`,
      footer: `<a class="btn btn-light" href="complaint-tracking.html?id=${c.id}"><i class="fa-solid fa-route"></i>Open in tracker</a><button type="button" class="btn btn-primary" data-bs-dismiss="modal">Close</button>`
    });

    const rateBtn = m.el.querySelector('[data-open-feedback]');
    if (rateBtn) {
      rateBtn.addEventListener('click', () => {
        m.el.addEventListener('hidden.bs.modal', () => openFeedback(c, session, onFeedback), { once: true });
        m.close();
      });
    }
  }

  function openFeedback(c, session, onDone) {
    if (!c) return;
    if (c.status !== 'resolved') { UI.toast('Feedback is available only for resolved complaints.', 'warning'); return; }
    if (c.feedback) { UI.toast('You have already rated this resolution.', 'info'); return; }

    const m = UI.modal({
      title: 'Rate this resolution',
      body: `
        <div class="notice mb-3"><i class="fa-solid fa-circle-check"></i><div><strong>${c.id} · ${esc(c.title)}</strong><p class="mb-0 fs-xs">${esc(c.resolution || 'Resolved by the department.')}</p></div></div>
        <!-- INTEGRATION: POST /api/complaints/{id}/feedback -->
        <form id="feedbackForm" novalidate>
          <div class="form-alert" data-form-alert hidden></div>
          <div class="form-field">
            <span class="form-label">How satisfied are you with the resolution? <span class="req">*</span></span>
            <div class="star-row">
              <div class="star-input" role="radiogroup" aria-label="Rating">
                ${[1, 2, 3, 4, 5].map(i => `<button type="button" data-star="${i}" role="radio" aria-checked="false" aria-label="${i} star${i > 1 ? 's' : ''}: ${RATING_LABELS[i]}"><i class="fa-solid fa-star"></i></button>`).join('')}
              </div>
              <span class="star-caption" id="starCaption">Select a rating</span>
            </div>
            <input type="hidden" name="rating" id="ratingInput" required data-msg-required="Please choose a star rating.">
          </div>
          <div class="form-field mb-0">
            <label class="form-label" for="comment">Written feedback <span class="req">*</span></label>
            <textarea class="form-control" id="comment" name="comment" rows="4" required minlength="10" maxlength="500" data-counter data-label="Feedback" placeholder="What went well? What could be improved?"></textarea>
            <div class="form-row-meta"><p class="form-hint">Shared with the responsible department.</p><span class="char-counter" data-counter-for="comment"></span></div>
          </div>
        </form>`,
      footer: '<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary" form="feedbackForm"><i class="fa-solid fa-paper-plane"></i>Submit feedback</button>'
    });

    const form = m.el.querySelector('#feedbackForm');
    const input = form.querySelector('#ratingInput');
    const group = form.querySelector('.star-input');
    const stars = [...group.querySelectorAll('[data-star]')];
    const paint = (value, cls) => stars.forEach(s => s.classList.toggle(cls, Number(s.dataset.star) <= value));
    const choose = value => {
      input.value = String(value);
      paint(value, 'is-active');
      stars.forEach(s => s.setAttribute('aria-checked', String(Number(s.dataset.star) === value)));
      form.querySelector('#starCaption').textContent = RATING_LABELS[value];
      input.dispatchEvent(new Event('change', { bubbles: true }));
    };

    stars.forEach(star => {
      star.addEventListener('mouseenter', () => paint(Number(star.dataset.star), 'is-preview'));
      star.addEventListener('click', () => choose(Number(star.dataset.star)));
    });
    group.addEventListener('mouseleave', () => paint(0, 'is-preview'));
    group.addEventListener('keydown', e => {
      const current = Number(input.value) || 0;
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); choose(Math.min(5, current + 1)); stars[Math.min(4, current)].focus(); }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); choose(Math.max(1, current - 1)); stars[Math.max(0, current - 2)].focus(); }
    });

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Submitting…');
      try {
        const updated = await Api.complaints.addFeedback(c.id, data, session.userId);
        m.close();
        UI.toast('Thank you — your feedback has been shared with the department.', 'success', 'Feedback submitted');
        if (onDone) onDone(updated);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    });
  }

  /* ==================================================================
     Profile
     ================================================================== */
  async function initProfile(session) {
    const form = $('#profileForm');
    const fields = {
      name: $('#profileName'), id: $('#profileId'), email: $('#profileEmail'),
      phone: $('#profilePhone'), department: $('#profileDepartment'), semester: $('#profileSemester')
    };
    UI.fillSelect(fields.department, programOptions());
    UI.fillSelect(fields.semester, semesterOptions());

    const [loaded, complaints] = await Promise.all([
      Api.auth.profile(session),
      Api.complaints.list({ studentId: session.userId })
    ]);
    let profile = loaded;

    const fill = p => {
      fields.name.value = p.name;
      fields.id.value = p.id;
      fields.email.value = p.email;
      fields.phone.value = p.phone || '';
      fields.department.value = p.department;
      fields.semester.value = String(p.semester);
    };
    fill(profile);
    renderProfileCard(profile, complaints);

    $('#profileCancel').addEventListener('click', () => {
      fill(profile);
      Validation.reset(form);
      UI.toast('Changes discarded.', 'info');
    });

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Saving…');
      try {
        profile = await Api.auth.updateProfile(session, data);
        UI.refreshUserName(profile.name);
        renderProfileCard(profile, complaints);
        UI.toast('Your profile has been updated.', 'success', 'Profile saved');
      } catch (err) {
        Validation.alert(form, 'error', err.message);
      } finally {
        UI.setLoading(button, false);
      }
    });

    UI.bindAccountSettings(session);
  }

  function renderProfileCard(p, complaints) {
    const resolved = complaints.filter(c => c.status === 'resolved').length;
    $('#profileCard').innerHTML = `
      <div class="profile-cover"></div>
      <div class="profile-main">
        ${UI.avatar(p.name, 'xl')}
        <h2 class="profile-name">${esc(p.name)}</h2>
        <p class="profile-role">${esc(p.department)} · Semester ${p.semester}</p>
        <div class="tag-list justify-content-center"><span class="tag"><i class="fa-regular fa-id-card"></i>${esc(p.id)}</span>${UI.accountBadge(p.status)}</div>
      </div>
      <div class="profile-stats">
        <div><strong>${complaints.length}</strong><span>Reported</span></div>
        <div><strong>${complaints.length - resolved}</strong><span>Open</span></div>
        <div><strong>${resolved}</strong><span>Resolved</span></div>
      </div>
      <div class="panel-body border-top">
        <dl class="kv-list">
          <dt>Email</dt><dd>${esc(p.email)}</dd>
          <dt>Phone</dt><dd>${esc(p.phone || 'Not added')}</dd>
          <dt>Member since</dt><dd>${UI.formatDate(p.registeredAt)}</dd>
        </dl>
      </div>`;
  }

  /* ==================================================================
     Boot
     ================================================================== */
  App.boot({
    'login': initLogin,
    'register': initRegister,
    'dashboard': initDashboard,
    'report-problem': initReport,
    'ai-analysis': initAnalysis,
    'complaint-tracking': initTracking,
    'feedback-history': initHistory,
    'profile': initProfile
  });
})();
