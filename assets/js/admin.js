/**
 * SmartCampus — Admin panel controllers (admin.js)
 * ------------------------------------------------------------------
 * One init function per page, selected by <body data-page="…">.
 * Every read/write goes through `Api` (api.js). AI values shown here are
 * frontend samples until the Flask AI service and ChromaDB are connected.
 */
(function () {
  'use strict';

  const Ref = MockData.reference;
  const { $, $$, esc } = UI;

  /* ==================================================================
     Shared helpers
     ================================================================== */
  const DAY = 864e5;
  const PENDING = ['submitted', 'under-review'];
  const ACTIVE = ['assigned', 'in-progress'];
  const PRIORITY_ORDER = ['critical', 'high', 'medium', 'low'];
  const NEEDS_DEPARTMENT = ['assigned', 'in-progress', 'resolved'];

  const categoryOptions = () => Ref.categories.map(c => [c.id, c.name]);
  const priorityOptions = () => Ref.priorities.map(p => [p.id, p.label]);
  const statusOptions = () => Ref.statuses.map(s => [s.id, s.label]);
  const programOptions = () => Ref.programs.map(p => [p.name, p.name]);
  const semesterOptions = () => Ref.semesters.map(s => [String(s), `Semester ${s}`]);
  const deptOptions = depts => depts.map(d => [d.id, d.name]);

  const pct = (part, total) => (total ? Math.round((part / total) * 100) : 0);
  const sum = list => list.reduce((a, b) => a + b, 0);
  const hours = c => (new Date(c.resolvedAt) - new Date(c.createdAt)) / 36e5;
  const today = () => new Date().toISOString().slice(0, 10);
  const monthKey = iso => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
  const meta = (label, value) => `<div><span class="meta-label">${label}</span><div class="meta-value">${value}</div></div>`;
  const rateTone = rate => (rate >= 80 ? 'is-green' : rate >= 60 ? '' : 'is-amber');

  const reviewState = c => (!c.aiReviewed ? 'pending' : c.category === c.aiCategory ? 'correct' : 'corrected');
  const REVIEW = {
    pending: ['is-pending', 'fa-hourglass-half', 'Awaiting review'],
    correct: ['is-correct', 'fa-check', 'Correct'],
    corrected: ['is-corrected', 'fa-pen', 'Corrected']
  };
  const reviewBadge = state => { const [cls, icon, label] = REVIEW[state]; return `<span class="badge-review ${cls}"><i class="fa-solid ${icon}"></i>${label}</span>`; };

  const matchFlag = same => `<div><span class="match-flag ${same ? 'is-match' : 'is-override'}"><i class="fa-solid ${same ? 'fa-check' : 'fa-pen'}"></i>${same ? 'Matches current value' : 'Overridden by admin'}</span></div>`;

  function redirectIfSignedIn() {
    const session = Api.auth.current();
    if (session && session.role === 'admin') {
      window.location.replace('dashboard.html');
      return true;
    }
    return false;
  }

  /* Keeps the sidebar badges (new complaints, unreviewed predictions) current */
  function refreshAdminBadges(session) {
    const counts = Api.navCounts(session);
    [['complaints', 'complaints.html'], ['ai-management', 'ai-management.html']].forEach(([key, href]) => {
      const link = $(`.nav-item[href="${href}"]`);
      if (!link) return;
      let badge = link.querySelector('.nav-badge');
      if (!counts[key]) { if (badge) badge.remove(); return; }
      if (!badge) {
        badge = document.createElement('span');
        badge.className = 'nav-badge';
        link.appendChild(badge);
      }
      badge.textContent = counts[key];
    });
  }

  /* CSV export shared by the complaints and analytics pages */
  const CSV_HEADERS = ['Complaint ID', 'Title', 'Student', 'Student ID', 'Category', 'AI category', 'Priority', 'AI priority',
    'Assigned department', 'AI recommended department', 'Status', 'Campus', 'Building', 'Room', 'Submitted', 'Resolved',
    'Resolution time (hours)', 'Feedback rating'];
  const csvRow = c => [
    c.id, c.title, c.studentName, c.studentId, UI.category(c.category).name, UI.category(c.aiCategory).name,
    UI.priority(c.priority).label, UI.priority(c.aiPriority).label, c.departmentName, c.aiDepartmentName,
    UI.status(c.status).label, c.campus, c.building, c.room, UI.formatDate(c.createdAt, true),
    c.resolvedAt ? UI.formatDate(c.resolvedAt, true) : '', c.resolvedAt ? hours(c).toFixed(1) : '',
    c.feedback ? c.feedback.rating : ''
  ];
  function exportComplaints(list, filename) {
    if (!list.length) { UI.toast('There is no data to export for the current filters.', 'warning'); return; }
    UI.downloadCSV(filename, CSV_HEADERS, list.map(csvRow));
    UI.toast(`${list.length} complaints exported to CSV.`, 'success', 'Export complete');
  }

  const similarItem = ({ complaint: s, score }) => {
    const value = Math.round(score * 100);
    return `
      <li class="similar-item">
        <div class="min-w-0"><a class="cell-id" href="complaints.html?id=${s.id}">${s.id}</a><p class="similar-title">${esc(s.title)}</p></div>
        <div class="similar-score"><span class="score-value">${value}%</span><span class="score-label">similarity</span></div>
        <div class="progress-slim"><span class="bar-fill is-violet" data-width="${value}"></span></div>
        <div class="similar-meta">
          ${UI.categoryChip(s.category)}${UI.statusBadge(s.status)}
          <span><i class="fa-regular fa-calendar me-1"></i>${UI.formatDate(s.createdAt)}</span>
          <span><i class="fa-solid fa-building me-1"></i>${esc(s.departmentName)}</span>
        </div>
      </li>`;
  };

  /* ==================================================================
     Login
     ================================================================== */
  function initLogin() {
    if (redirectIfSignedIn()) return;
    UI.bindLogin({ role: 'admin', demoId: 'admin@uni.edu.pk', demoPassword: 'Admin@123' });
  }

  /* ==================================================================
     Page 7 — Admin dashboard
     ================================================================== */
  async function initDashboard(session) {
    $('#adminToday').textContent = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    $('#adminGreeting').textContent = `${UI.greeting()}, ${session.name.split(' ')[0]}`;

    const [complaints, departments, activity] = await Promise.all([
      Api.complaints.list(), Api.departments.list(), Api.activity.recent(8)
    ]);
    const open = complaints.filter(c => c.status !== 'resolved');
    const resolved = complaints.filter(c => c.status === 'resolved');
    const now = Date.now();

    /* KPI cards */
    const thisWeek = complaints.filter(c => now - new Date(c.createdAt).getTime() < 7 * DAY).length;
    UI.animateCount($('#statTotal'), complaints.length);
    $('#statTotalMeta').innerHTML = `<span class="trend is-neutral"><i class="fa-solid fa-plus"></i>${thisWeek}</span>submitted this week`;
    UI.animateCount($('#statPending'), complaints.filter(c => PENDING.includes(c.status)).length);
    $('#statPendingMeta').textContent = `${complaints.filter(c => c.status === 'submitted').length} new, not yet reviewed`;
    UI.animateCount($('#statProgress'), complaints.filter(c => ACTIVE.includes(c.status)).length);
    UI.animateCount($('#statResolved'), resolved.length);
    $('#statResolvedMeta').textContent = `${pct(resolved.length, complaints.length)}% resolution rate`;
    UI.animateCount($('#statCritical'), open.filter(c => c.priority === 'critical').length);
    $('#statAvg').textContent = UI.formatDuration(Charts.stats.avgHours(resolved));

    const resolvedBetween = (fromDays, toDays) => resolved.filter(c => {
      const age = now - new Date(c.resolvedAt).getTime();
      return age >= fromDays * DAY && age < toDays * DAY;
    });
    const avgRecent = Charts.stats.avgHours(resolvedBetween(0, 30));
    const avgPrevious = Charts.stats.avgHours(resolvedBetween(30, 60));
    if (avgRecent && avgPrevious) {
      const diff = Math.round(((avgRecent - avgPrevious) / avgPrevious) * 100);
      $('#statAvgMeta').innerHTML = `<span class="trend ${diff <= 0 ? 'is-good' : 'is-bad'}"><i class="fa-solid fa-arrow-${diff <= 0 ? 'down' : 'up'}"></i>${Math.abs(diff)}%</span>vs. previous 30 days`;
    }

    /* Complaints overview (line) */
    const renderOverview = months => {
      const range = Charts.stats.lastMonths(months);
      const submitted = Charts.stats.monthly(complaints, range);
      const done = Charts.stats.monthly(resolved, range, 'resolvedAt');
      const summary = $('#overviewSummary');
      summary.innerHTML = `
        <div><span><span class="legend-dot" data-color="${Charts.COLORS.blue}"></span>Submitted</span><strong>${sum(submitted)}</strong></div>
        <div><span><span class="legend-dot" data-color="${Charts.COLORS.green}"></span>Resolved</span><strong>${sum(done)}</strong></div>
        <div><span>Resolved vs. submitted</span><strong>${Math.min(100, pct(sum(done), sum(submitted)))}%</strong></div>`;
      UI.hydrate(summary);
      Charts.line('overviewChart', {
        labels: range.map(m => m.label),
        datasets: [
          { label: 'Submitted', data: submitted, color: Charts.COLORS.blue },
          { label: 'Resolved', data: done, color: Charts.COLORS.green, fill: false }
        ],
        label: 'Complaints submitted and resolved per month'
      });
    };
    $$('#overviewRange button').forEach(btn => btn.addEventListener('click', () => {
      $$('#overviewRange button').forEach(b => b.classList.toggle('is-active', b === btn));
      renderOverview(Number(btn.dataset.range));
    }));
    renderOverview(6);

    /* Complaints by category (doughnut) */
    const byCategory = Charts.stats.countBy(complaints, 'category');
    const cats = Ref.categories.filter(c => byCategory[c.id]);
    Charts.doughnut('categoryChart', {
      labels: cats.map(c => c.name),
      data: cats.map(c => byCategory[c.id]),
      colors: cats.map(c => c.color),
      center: { value: complaints.length, label: 'total' },
      legendEl: 'categoryLegend',
      label: 'Complaints by category'
    });

    /* Priority distribution (bar) */
    const byPriority = Charts.stats.countBy(open, 'aiPriority');
    Charts.bar('priorityChart', {
      labels: PRIORITY_ORDER.map(p => UI.priority(p).label),
      datasets: [{ label: 'Open complaints', data: PRIORITY_ORDER.map(p => byPriority[p] || 0), colors: PRIORITY_ORDER.map(p => Charts.PRIORITY[p]) }],
      legend: false,
      label: 'Open complaints by AI-recommended priority'
    });

    /* Department workload (stacked horizontal bar) */
    const ranked = departments.slice().sort((a, b) => b.assigned - a.assigned);
    Charts.bar('workloadChart', {
      labels: ranked.map(d => d.name),
      datasets: [
        { label: 'Open', data: ranked.map(d => d.open), color: Charts.COLORS.amber },
        { label: 'Resolved', data: ranked.map(d => d.resolved), color: Charts.COLORS.green }
      ],
      horizontal: true,
      stacked: true,
      label: 'Open and resolved complaints per department'
    });

    /* Recent complaints */
    $('#recentBody').innerHTML = complaints.slice(0, 6).map(c => `
      <tr>
        <td><a class="cell-id" href="complaints.html?id=${c.id}">${c.id}</a></td>
        <td><div class="cell-user">${UI.avatar(c.studentName, 'sm')}<div class="min-w-0"><strong>${esc(c.studentName)}</strong><span class="cell-sub">${esc(c.studentId)}</span></div></div></td>
        <td><span class="cell-title">${esc(c.title)}</span><span class="cell-sub">${UI.timeAgo(c.createdAt)} · ${esc(c.building)}</span></td>
        <td>${UI.categoryChip(c.category)}</td>
        <td>${UI.priorityBadge(c.aiPriority)}</td>
        <td>${UI.statusBadge(c.status)}</td>
        <td class="text-end"><a class="btn btn-light btn-sm" href="complaints.html?id=${c.id}">Manage</a></td>
      </tr>`).join('');

    /* Critical complaints */
    const critical = open.filter(c => c.priority === 'critical').slice(0, 5);
    $('#criticalList').innerHTML = critical.length
      ? critical.map(c => `
        <li><a class="critical-item" href="complaints.html?id=${c.id}">
          <div class="critical-top"><span class="cell-id">${c.id}</span>${UI.statusBadge(c.status)}</div>
          <div class="critical-title">${esc(c.title)}</div>
          <div class="critical-meta">
            <span><i class="fa-solid fa-location-dot me-1"></i>${esc(c.building)}</span>
            <span><i class="fa-regular fa-clock me-1"></i>${UI.timeAgo(c.createdAt)}</span>
            <span><i class="fa-solid fa-building me-1"></i>${esc(c.departmentName)}</span>
          </div>
        </a></li>`).join('')
      : `<li>${UI.emptyState({ icon: 'fa-shield-halved', title: 'No critical complaints', text: 'All critical issues have been resolved.' })}</li>`;

    /* Department performance */
    const perf = $('#deptPerfBody');
    perf.innerHTML = ranked.map(d => {
      const rate = pct(d.resolved, d.assigned);
      return `
        <tr>
          <td><div class="dept-cell"><span class="icon-tile is-sm tone-slate"><i class="fa-solid fa-building"></i></span><div><strong>${esc(d.name)}</strong><span class="dept-code">${esc(d.code)}</span></div></div></td>
          <td class="tabular">${d.assigned}</td>
          <td class="tabular">${d.resolved}</td>
          <td><div class="perf-cell"><span>${rate}%</span><div class="progress-slim"><span class="bar-fill ${rateTone(rate)}" data-width="${rate}"></span></div></div></td>
          <td class="nowrap">${UI.formatDuration(d.avgHours)}</td>
        </tr>`;
    }).join('');
    UI.hydrate(perf);

    /* Administrative activity */
    $('#adminActivity').innerHTML = activity.length
      ? activity.map(a => `
        <li class="activity-item">
          <span class="activity-icon tone-${a.tone}"><i class="fa-solid ${a.icon}"></i></span>
          <div class="min-w-0"><p class="activity-text"><strong>${esc(a.actor)}</strong> ${esc(a.action)}</p><span class="activity-time">${UI.timeAgo(a.at)}</span></div>
        </li>`).join('')
      : `<li>${UI.emptyState({ icon: 'fa-clock-rotate-left', title: 'No recent activity' })}</li>`;
  }

  /* ==================================================================
     Page 8 — Student management
     ================================================================== */
  async function initStudents() {
    const search = $('#studentSearch');
    const dept = $('#studentDept');
    const status = $('#studentStatus');
    UI.fillSelect(dept, programOptions(), 'All departments');
    search.value = UI.getParam('q') || '';

    const [loaded, complaints] = await Promise.all([Api.students.list(), Api.complaints.list()]);
    let students = loaded;

    const statsFor = id => {
      const list = complaints.filter(c => c.studentId === id);
      return {
        list,
        total: list.length,
        open: list.filter(c => c.status !== 'resolved').length,
        resolved: list.filter(c => c.status === 'resolved').length,
        rated: list.filter(c => c.feedback).length
      };
    };

    const table = UI.createTable({
      tbody: $('#studentsBody'),
      pager: $('#studentsPager'),
      pageSize: 10,
      colspan: 8,
      filter: s => UI.matches(s, search.value, ['name', 'id', 'email']) && (!dept.value || s.department === dept.value) && (!status.value || s.status === status.value),
      empty: UI.emptyState({ icon: 'fa-user-graduate', title: 'No students found', text: 'Try a different search term or clear the filters.' }),
      row: s => {
        const active = s.status === 'active';
        return `
          <tr>
            <td><div class="cell-user">${UI.avatar(s.name, 'sm')}<strong>${esc(s.name)}</strong></div></td>
            <td><span class="cell-id">${esc(s.id)}</span></td>
            <td>${esc(s.email)}</td>
            <td>${esc(s.department)}</td>
            <td class="nowrap">Semester ${s.semester}</td>
            <td>${UI.accountBadge(s.status)}</td>
            <td class="nowrap">${UI.formatDate(s.registeredAt)}</td>
            <td><div class="cell-actions">
              <button type="button" class="btn-icon" data-act="view" data-id="${esc(s.id)}" title="View details" aria-label="View ${esc(s.name)}"><i class="fa-regular fa-eye"></i></button>
              <button type="button" class="btn-icon is-primary" data-act="edit" data-id="${esc(s.id)}" title="Edit" aria-label="Edit ${esc(s.name)}"><i class="fa-regular fa-pen-to-square"></i></button>
              <button type="button" class="btn-icon ${active ? 'is-danger' : 'is-success'}" data-act="toggle" data-id="${esc(s.id)}" title="${active ? 'Deactivate' : 'Activate'}" aria-label="${active ? 'Deactivate' : 'Activate'} ${esc(s.name)}"><i class="fa-solid ${active ? 'fa-user-slash' : 'fa-user-check'}"></i></button>
            </div></td>
          </tr>`;
      }
    });

    const updateCount = () => { $('#studentCount').innerHTML = `<strong>${table.filtered().length}</strong> of ${students.length} students`; };
    const refresh = () => {
      UI.animateCount($('#sTotal'), students.length);
      UI.animateCount($('#sActive'), students.filter(s => s.status === 'active').length);
      UI.animateCount($('#sInactive'), students.filter(s => s.status !== 'active').length);
      UI.animateCount($('#sReporting'), new Set(complaints.filter(c => c.status !== 'resolved').map(c => c.studentId)).size);
      table.setItems(students, true);
      updateCount();
    };
    const replace = updated => {
      const i = students.findIndex(s => s.id === updated.id);
      if (i >= 0) students[i] = updated; else students = [updated, ...students];
      refresh();
    };

    search.addEventListener('input', UI.debounce(() => { table.render(true); updateCount(); }, 180));
    [dept, status].forEach(el => el.addEventListener('change', () => { table.render(true); updateCount(); }));

    $('#studentsBody').addEventListener('click', async e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const student = students.find(s => s.id === btn.dataset.id);
      if (!student) return;
      if (btn.dataset.act === 'view') viewStudent(student, statsFor(student.id));
      if (btn.dataset.act === 'edit') studentForm(student, replace);
      if (btn.dataset.act === 'toggle') {
        const activate = student.status !== 'active';
        const ok = await UI.confirm({
          title: activate ? 'Activate this account?' : 'Deactivate this account?',
          message: activate
            ? `${student.name} will be able to sign in and submit complaints again.`
            : `${student.name} will no longer be able to sign in. Existing complaints are kept.`,
          confirmText: activate ? 'Activate' : 'Deactivate',
          variant: activate ? 'success' : 'danger',
          icon: activate ? 'fa-user-check' : 'fa-user-slash'
        });
        if (!ok) return;
        const updated = await Api.students.setStatus(student.id, activate ? 'active' : 'inactive');
        replace(updated);
        UI.toast(`${updated.name} has been ${activate ? 'activated' : 'deactivated'}.`, 'success');
      }
    });

    $('#addStudentBtn').addEventListener('click', () => studentForm(null, replace));
    $('#exportStudentsBtn').addEventListener('click', () => {
      const rows = table.filtered().map(s => [s.name, s.id, s.email, s.department, s.semester, s.status, UI.formatDate(s.registeredAt)]);
      if (!rows.length) { UI.toast('There are no students to export.', 'warning'); return; }
      UI.downloadCSV(`students-${today()}.csv`, ['Name', 'Student ID', 'Email', 'Department', 'Semester', 'Status', 'Registered'], rows);
      UI.toast(`${rows.length} students exported to CSV.`, 'success', 'Export complete');
    });

    refresh();
  }

  function studentForm(student, onSaved) {
    const editing = !!student;
    const m = UI.modal({
      title: editing ? 'Edit student' : 'Add student',
      size: 'lg',
      body: `
        <!-- INTEGRATION: POST /api/admin/students · PUT /api/admin/students/{id} -->
        <form id="studentForm" novalidate>
          <div class="form-alert" data-form-alert hidden></div>
          <div class="row gx-3">
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="sfName">Full name <span class="req">*</span></label>
              <input class="form-control" id="sfName" name="name" type="text" required minlength="3" maxlength="80" data-rule="name" data-label="Full name">
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="sfId">Student ID <span class="req">*</span></label>
              <input class="form-control" id="sfId" name="id" type="text" required data-rule="studentId" data-label="Student ID" placeholder="FA24-BSCS-112"${editing ? ' readonly' : ''}>
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="sfEmail">University email <span class="req">*</span></label>
              <input class="form-control" id="sfEmail" name="email" type="email" required data-rule="uniEmail" data-label="University email" placeholder="name@uni.edu.pk">
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="sfPhone">Phone <span class="optional">Optional</span></label>
              <input class="form-control" id="sfPhone" name="phone" type="tel" maxlength="20" data-rule="phone" data-label="Phone" placeholder="+92 300 1234567">
            </div></div>
            <div class="col-md-5"><div class="form-field">
              <label class="form-label" for="sfDept">Department <span class="req">*</span></label>
              <select class="form-select" id="sfDept" name="department" required data-label="Department"></select>
            </div></div>
            <div class="col-md-4"><div class="form-field">
              <label class="form-label" for="sfSem">Semester <span class="req">*</span></label>
              <select class="form-select" id="sfSem" name="semester" required data-label="Semester"></select>
            </div></div>
            <div class="col-md-3"><div class="form-field">
              <label class="form-label" for="sfStatus">Status</label>
              <select class="form-select" id="sfStatus" name="status"><option value="active">Active</option><option value="inactive">Inactive</option></select>
            </div></div>
          </div>
          ${editing ? '' : '<div class="notice is-info"><i class="fa-solid fa-circle-info"></i><p class="mb-0">The account is created with the temporary password <code>Student@123</code>. In production, Laravel will email an activation link instead.</p></div>'}
        </form>`,
      footer: `<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary" form="studentForm"><i class="fa-solid fa-floppy-disk"></i>${editing ? 'Save changes' : 'Create student'}</button>`
    });

    const form = m.el.querySelector('#studentForm');
    const field = id => form.querySelector(id);
    UI.fillSelect(field('#sfDept'), programOptions(), 'Select department');
    UI.fillSelect(field('#sfSem'), semesterOptions(), 'Select');
    field('#sfId').addEventListener('blur', e => { e.target.value = e.target.value.trim().toUpperCase(); });
    if (editing) {
      field('#sfName').value = student.name;
      field('#sfId').value = student.id;
      field('#sfEmail').value = student.email;
      field('#sfPhone').value = student.phone || '';
      field('#sfDept').value = student.department;
      field('#sfSem').value = String(student.semester);
      field('#sfStatus').value = student.status;
    }

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Saving…');
      try {
        const saved = editing ? await Api.students.update(student.id, data) : await Api.students.create(data);
        m.close();
        onSaved(saved);
        UI.toast(editing ? 'Student details updated.' : `${saved.name} has been added.`, 'success');
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    });
  }

  function viewStudent(s, stats) {
    UI.modal({
      title: 'Student details',
      size: 'lg',
      body: `
        <div class="modal-profile">${UI.avatar(s.name, 'lg')}<div class="min-w-0"><h3>${esc(s.name)}</h3><p>${esc(s.id)} · ${esc(s.email)}</p></div><div class="ms-auto">${UI.accountBadge(s.status)}</div></div>
        <div class="mini-stats">
          <div><strong>${stats.total}</strong><span>Complaints</span></div>
          <div><strong>${stats.open}</strong><span>Open</span></div>
          <div><strong>${stats.resolved}</strong><span>Resolved</span></div>
          <div><strong>${stats.rated}</strong><span>Rated</span></div>
        </div>
        <dl class="kv-list mb-4">
          <dt>Department</dt><dd>${esc(s.department)}</dd>
          <dt>Semester</dt><dd>Semester ${s.semester}</dd>
          <dt>Phone</dt><dd>${esc(s.phone || 'Not provided')}</dd>
          <dt>Registered</dt><dd>${UI.formatDate(s.registeredAt)}</dd>
        </dl>
        <p class="detail-section-title">Recent complaints</p>
        ${stats.list.length
          ? `<div class="table-wrap"><table class="table-app is-compact"><thead><tr><th>ID</th><th>Complaint</th><th>Status</th><th>Submitted</th></tr></thead><tbody>
              ${stats.list.slice(0, 5).map(c => `<tr><td><a class="cell-id" href="complaints.html?id=${c.id}">${c.id}</a></td><td><span class="cell-title">${esc(c.title)}</span></td><td>${UI.statusBadge(c.status)}</td><td class="nowrap">${UI.formatDate(c.createdAt)}</td></tr>`).join('')}
            </tbody></table></div>`
          : UI.emptyState({ icon: 'fa-clipboard', title: 'No complaints submitted yet' })}`,
      footer: '<button type="button" class="btn btn-primary" data-bs-dismiss="modal">Close</button>'
    });
  }

  /* ==================================================================
     Page 9 — Complaint management
     ================================================================== */
  async function initComplaints(session) {
    const [loaded, departments] = await Promise.all([Api.complaints.list(), Api.departments.list()]);
    let complaints = loaded;
    const params = new URLSearchParams(window.location.search);
    const search = $('#complaintSearch');
    const fCategory = $('#filterCategory');
    const fPriority = $('#filterPriority');
    const fDepartment = $('#filterDepartment');
    let status = Ref.statuses.some(s => s.id === params.get('status')) ? params.get('status') : '';

    UI.fillSelect(fCategory, categoryOptions(), 'All categories');
    UI.fillSelect(fPriority, priorityOptions(), 'All priorities');
    UI.fillSelect(fDepartment, deptOptions(departments), 'All departments');
    search.value = params.get('q') || '';
    if (params.get('priority')) fPriority.value = params.get('priority');
    if (params.get('category')) fCategory.value = params.get('category');

    const table = UI.createTable({
      tbody: $('#complaintsBody'),
      pager: $('#complaintsPager'),
      pageSize: 10,
      colspan: 9,
      filter: c => (!status || c.status === status) &&
        (!fCategory.value || c.category === fCategory.value) &&
        (!fPriority.value || c.priority === fPriority.value) &&
        (!fDepartment.value || c.aiDepartment === fDepartment.value || c.department === fDepartment.value) &&
        UI.matches(c, search.value, ['id', 'title', 'studentName', 'studentId', 'campus', 'building']),
      empty: UI.emptyState({ icon: 'fa-filter-circle-xmark', title: 'No complaints match these filters', text: 'Change the status tab or clear the filters.' }),
      row: c => `
        <tr>
          <td><button type="button" class="cell-id" data-manage="${c.id}">${c.id}</button></td>
          <td><div class="cell-user">${UI.avatar(c.studentName, 'sm')}<div class="min-w-0"><strong>${esc(c.studentName)}</strong><span class="cell-sub">${esc(c.studentId)}</span></div></div></td>
          <td><span class="cell-title">${esc(c.title)}</span><span class="cell-sub">${esc(c.campus)} · ${esc(c.building)}</span></td>
          <td>${UI.categoryChip(c.category)}${c.category !== c.aiCategory ? `<span class="cell-sub">AI: ${esc(UI.category(c.aiCategory).name)}</span>` : ''}</td>
          <td>${UI.priorityBadge(c.aiPriority)}${c.priority !== c.aiPriority ? `<span class="cell-sub">Set to ${esc(UI.priority(c.priority).label)}</span>` : ''}</td>
          <td><span class="cell-title">${esc(c.aiDepartmentName)}</span>${c.department && c.department !== c.aiDepartment ? `<span class="cell-sub">Assigned: ${esc(c.departmentName)}</span>` : ''}</td>
          <td>${UI.statusBadge(c.status)}</td>
          <td class="nowrap">${UI.formatDate(c.createdAt)}</td>
          <td><div class="cell-actions"><button type="button" class="btn btn-light btn-sm" data-manage="${c.id}"><i class="fa-solid fa-sliders"></i>Manage</button></div></td>
        </tr>`
    });

    const renderTabs = () => {
      const counts = Charts.stats.countBy(complaints, 'status');
      const tabs = [['', 'All', complaints.length]].concat(Ref.statuses.map(s => [s.id, s.label, counts[s.id] || 0]));
      $('#statusTabs').innerHTML = tabs.map(([id, label, count]) =>
        `<button type="button" role="tab" data-status="${id}" class="${status === id ? 'is-active' : ''}" aria-selected="${status === id}">${label}<span class="count">${count}</span></button>`).join('');
    };
    const updateCount = () => { $('#complaintCount').innerHTML = `<strong>${table.filtered().length}</strong> of ${complaints.length} complaints`; };
    const rerender = () => { table.render(true); updateCount(); };

    $('#statusTabs').addEventListener('click', e => {
      const tab = e.target.closest('[data-status]');
      if (!tab) return;
      status = tab.dataset.status;
      UI.setParam('status', status);
      renderTabs();
      rerender();
    });
    search.addEventListener('input', UI.debounce(rerender, 180));
    [fCategory, fPriority, fDepartment].forEach(el => el.addEventListener('change', rerender));
    $('#clearFilters').addEventListener('click', () => {
      search.value = '';
      fCategory.value = fPriority.value = fDepartment.value = '';
      status = '';
      UI.setParam('status', '');
      renderTabs();
      rerender();
    });
    $('#exportComplaintsBtn').addEventListener('click', () => exportComplaints(table.filtered(), `complaints-${today()}.csv`));

    const openManage = id => {
      const complaint = complaints.find(c => c.id === id);
      if (!complaint) { UI.toast(`Complaint ${id} was not found.`, 'warning'); return; }
      manageComplaint(complaint, departments, session, updated => {
        complaints = complaints.map(c => (c.id === updated.id ? updated : c));
        table.setItems(complaints, true);
        renderTabs();
        updateCount();
        refreshAdminBadges(session);
      });
    };
    $('#complaintsBody').addEventListener('click', e => {
      const btn = e.target.closest('[data-manage]');
      if (btn) openManage(btn.dataset.manage);
    });

    renderTabs();
    table.setItems(complaints);
    updateCount();
    if (params.get('id')) openManage(params.get('id'));
  }

  function manageComplaint(c, departments, session, onSaved) {
    const conf = Math.round(c.confidence * 100);
    const choices = [['', 'Not assigned']].concat(departments.filter(d => d.status === 'active' || d.id === c.department).map(d => [d.id, d.name]));

    const m = UI.modal({
      className: 'complaint-modal',
      size: 'xl',
      title: `<span class="cell-id">${c.id}</span>Manage complaint`,
      body: `
        <div class="complaint-detail">
          <div class="complaint-detail-main">
            <div class="detail-head mb-3">
              <div class="min-w-0">
                <h3 class="detail-title mt-0">${esc(c.title)}</h3>
                <p class="detail-sub mb-0">Submitted ${UI.formatDate(c.createdAt, true)} by ${esc(c.studentName)} (${esc(c.studentId)})</p>
              </div>
              <div class="detail-badges">${UI.statusBadge(c.status)}${UI.priorityBadge(c.priority)}</div>
            </div>
            <div class="meta-grid mb-4">
              ${meta('Campus', esc(c.campus))}
              ${meta('Building', esc(c.building))}
              ${meta('Floor / room', esc(c.room))}
              ${meta('Reported impact', esc(UI.impact(c.impact).label))}
              ${meta('Student category', UI.categoryChip(c.studentCategory))}
              ${meta('Assigned department', esc(c.departmentName))}
            </div>
            <div class="mb-4">${UI.stepper(c)}</div>
            <div class="detail-section"><p class="detail-section-title">Description</p><p class="description-block">${esc(c.description)}</p></div>
            ${c.attachment ? `<div class="detail-section"><p class="detail-section-title">Attachment</p><div class="attachment-thumb"><img src="${c.attachment}" alt="Photo attached to ${c.id}"><span>Photo submitted by the student</span></div></div>` : ''}
            ${c.status === 'resolved' ? `<div class="detail-section"><p class="detail-section-title">Resolution</p><div class="resolution-box"><i class="fa-solid fa-circle-check"></i><div><p>${esc(c.resolution || 'Marked as resolved.')}</p><p class="fs-xs text-muted-2 mb-0">Resolved ${UI.formatDate(c.resolvedAt, true)} · took ${UI.formatDuration(hours(c))}</p></div></div></div>` : ''}
            ${c.feedback ? `<div class="detail-section"><p class="detail-section-title">Student feedback</p><div class="notice"><i class="fa-solid fa-star"></i><div>${UI.stars(c.feedback.rating)}<p class="mb-0 mt-1">${esc(c.feedback.comment)}</p></div></div></div>` : ''}
            <div class="detail-section"><p class="detail-section-title">Timeline</p>${UI.timeline([...c.timeline].reverse())}</div>
            ${c.notes.length ? `<div class="detail-section"><p class="detail-section-title">Internal notes</p><ul class="note-list">${c.notes.map(n => `<li class="note-item">${esc(n.text)}<div class="note-meta">${esc(n.by)} · ${UI.formatDate(n.at, true)}</div></li>`).join('')}</ul></div>` : ''}
          </div>

          <div class="complaint-detail-side">
            <div class="ai-reco">
              <div class="ai-reco-head"><p class="ai-reco-title"><i class="fa-solid fa-wand-magic-sparkles"></i>AI recommendation</p><span class="sample-badge">Sample</span></div>
              <div class="ai-reco-grid">
                <div class="ai-reco-item"><span>Category</span><strong>${esc(UI.category(c.aiCategory).name)}</strong>${matchFlag(c.category === c.aiCategory)}</div>
                <div class="ai-reco-item"><span>Priority</span>${UI.priorityBadge(c.aiPriority)}${matchFlag(c.priority === c.aiPriority)}</div>
                <div class="ai-reco-item"><span>Department</span><strong>${esc(c.aiDepartmentName)}</strong>${c.department ? matchFlag(c.department === c.aiDepartment) : ''}</div>
                <div class="ai-reco-item"><span>Confidence</span><strong>${conf}%</strong><div class="progress-slim mt-1"><span class="bar-fill ${rateTone(conf)}" data-width="${conf}"></span></div></div>
              </div>
              <button type="button" class="btn btn-soft-primary btn-sm w-100" data-apply-ai><i class="fa-solid fa-wand-magic-sparkles"></i>Apply AI suggestions to the form</button>
            </div>

            <!-- INTEGRATION: PATCH /api/admin/complaints/{id} -->
            <form id="manageForm" class="manage-form" novalidate>
              <div class="form-alert" data-form-alert hidden></div>
              <div class="row gx-2">
                <div class="col-sm-6"><div class="form-field">
                  <label class="form-label" for="mfCategory">Category</label>
                  <select class="form-select" id="mfCategory" name="category" required data-label="Category"></select>
                </div></div>
                <div class="col-sm-6"><div class="form-field">
                  <label class="form-label" for="mfPriority">Priority</label>
                  <select class="form-select" id="mfPriority" name="priority" required data-label="Priority"></select>
                </div></div>
                <div class="col-sm-6"><div class="form-field">
                  <label class="form-label" for="mfDepartment">Assigned department</label>
                  <select class="form-select" id="mfDepartment" name="department" data-label="Department"></select>
                </div></div>
                <div class="col-sm-6"><div class="form-field">
                  <label class="form-label" for="mfStatus">Status</label>
                  <select class="form-select" id="mfStatus" name="status" required data-label="Status"></select>
                </div></div>
              </div>
              <div class="form-field">
                <label class="form-label" for="mfUpdate">Update for the student <span class="optional">Optional</span></label>
                <textarea class="form-control" id="mfUpdate" name="update" rows="2" maxlength="300" placeholder="Shown on the student's timeline"></textarea>
              </div>
              <div class="form-field" id="resolutionField"${c.status === 'resolved' ? '' : ' hidden'}>
                <label class="form-label" for="mfResolution">Resolution details <span class="req">*</span></label>
                <textarea class="form-control" id="mfResolution" name="resolution" rows="3" required minlength="10" maxlength="500" data-label="Resolution details" placeholder="What was done to fix the problem?"></textarea>
              </div>
              <div class="form-field">
                <label class="form-label" for="mfNote">Internal note <span class="optional">Admins only</span></label>
                <textarea class="form-control" id="mfNote" name="note" rows="2" maxlength="300" placeholder="Not visible to the student"></textarea>
              </div>
              <div class="manage-actions">
                <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
                <button type="submit" class="btn btn-primary"><i class="fa-solid fa-floppy-disk"></i>Save changes</button>
              </div>
            </form>
          </div>
        </div>`
    });

    const form = m.el.querySelector('#manageForm');
    const field = id => form.querySelector(id);
    const category = field('#mfCategory');
    const priority = field('#mfPriority');
    const department = field('#mfDepartment');
    const statusSelect = field('#mfStatus');
    const resolutionField = field('#resolutionField');

    UI.fillSelect(category, categoryOptions());
    UI.fillSelect(priority, priorityOptions());
    UI.fillSelect(department, choices);
    UI.fillSelect(statusSelect, statusOptions());
    category.value = c.category;
    priority.value = c.priority;
    department.value = c.department || '';
    statusSelect.value = c.status;
    field('#mfResolution').value = c.resolution || '';
    UI.hydrate(m.el);

    statusSelect.addEventListener('change', () => { resolutionField.hidden = statusSelect.value !== 'resolved'; });
    category.addEventListener('change', () => {
      const mapped = departments.find(d => d.categories.includes(category.value) && d.status === 'active');
      if (mapped && !department.value) department.value = mapped.id;
    });
    m.el.querySelector('[data-apply-ai]').addEventListener('click', () => {
      category.value = c.aiCategory;
      priority.value = c.aiPriority;
      if (c.aiDepartment && [...department.options].some(o => o.value === c.aiDepartment)) department.value = c.aiDepartment;
      [category, priority, department].forEach(el => Validation.validateField(el));
      UI.toast('AI suggestions copied into the form. Review them and save to confirm.', 'info');
    });

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Saving…');
      try {
        const changes = { ...data };
        if (data.status !== 'resolved') delete changes.resolution;
        const updated = await Api.complaints.update(c.id, changes, session.name);
        m.close();
        UI.toast(`${c.id} has been updated.`, 'success', 'Complaint saved');
        onSaved(updated);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    }, {
      validate: data => (NEEDS_DEPARTMENT.includes(data.status) && !data.department
        ? { department: 'Assign a department before moving the complaint to this status.' }
        : null)
    });
  }

  /* ==================================================================
     Page 10 — Department management
     ================================================================== */
  async function initDepartments() {
    const search = $('#deptSearch');
    const category = $('#deptCategory');
    const status = $('#deptStatus');
    UI.fillSelect(category, categoryOptions(), 'All categories');

    let [departments, complaints] = await Promise.all([Api.departments.list(), Api.complaints.list()]);

    const table = UI.createTable({
      tbody: $('#deptBody'),
      pager: $('#deptPager'),
      pageSize: 10,
      colspan: 7,
      filter: d => UI.matches(d, search.value, ['name', 'code', 'head', 'email']) &&
        (!category.value || d.categories.includes(category.value)) && (!status.value || d.status === status.value),
      empty: UI.emptyState({ icon: 'fa-building', title: 'No departments found', text: 'Try a different search or add a new department.' }),
      row: d => {
        const rate = pct(d.resolved, d.assigned);
        const active = d.status === 'active';
        return `
          <tr>
            <td><div class="dept-cell">
              <span class="icon-tile is-sm tone-blue"><i class="fa-solid fa-building"></i></span>
              <div class="min-w-0"><strong>${esc(d.name)}</strong><span class="dept-code">${esc(d.code)}</span><span class="cell-title fs-xs fw-normal text-muted-2">${esc(d.description)}</span></div>
            </div></td>
            <td><div class="tag-list">${d.categories.length ? d.categories.map(id => UI.categoryChip(id)).join('') : '<span class="fs-xs text-subtle">No categories</span>'}</div></td>
            <td><div class="contact-cell"><strong>${esc(d.head)}</strong>${esc(d.email)}<br>${esc(d.phone)}</div></td>
            <td>${UI.accountBadge(d.status)}</td>
            <td class="tabular">${d.assigned}<span class="cell-sub">${d.open} open</span></td>
            <td><div class="perf-cell"><span>${d.resolved} · ${rate}%</span><div class="progress-slim"><span class="bar-fill ${rateTone(rate)}" data-width="${rate}"></span></div></div></td>
            <td><div class="cell-actions">
              <button type="button" class="btn-icon" data-act="view" data-id="${d.id}" title="View details" aria-label="View ${esc(d.name)}"><i class="fa-regular fa-eye"></i></button>
              <button type="button" class="btn-icon is-primary" data-act="edit" data-id="${d.id}" title="Edit" aria-label="Edit ${esc(d.name)}"><i class="fa-regular fa-pen-to-square"></i></button>
              <button type="button" class="btn-icon ${active ? 'is-danger' : 'is-success'}" data-act="toggle" data-id="${d.id}" title="${active ? 'Deactivate' : 'Activate'}" aria-label="${active ? 'Deactivate' : 'Activate'} ${esc(d.name)}"><i class="fa-solid ${active ? 'fa-ban' : 'fa-circle-check'}"></i></button>
            </div></td>
          </tr>`;
      }
    });

    const updateCount = () => { $('#deptCount').innerHTML = `<strong>${table.filtered().length}</strong> of ${departments.length} departments`; };
    const refresh = () => {
      UI.animateCount($('#dTotal'), departments.length);
      UI.animateCount($('#dActive'), departments.filter(d => d.status === 'active').length);
      UI.animateCount($('#dOpen'), sum(departments.map(d => d.open)));
      UI.animateCount($('#dRate'), pct(sum(departments.map(d => d.resolved)), sum(departments.map(d => d.assigned))), { suffix: '%' });
      table.setItems(departments, true);
      updateCount();
    };
    const reload = async () => { departments = await Api.departments.list(); refresh(); };

    search.addEventListener('input', UI.debounce(() => { table.render(true); updateCount(); }, 180));
    [category, status].forEach(el => el.addEventListener('change', () => { table.render(true); updateCount(); }));
    $('#addDeptBtn').addEventListener('click', () => deptForm(null, reload));

    $('#deptBody').addEventListener('click', async e => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const dept = departments.find(d => d.id === btn.dataset.id);
      if (!dept) return;
      if (btn.dataset.act === 'view') viewDepartment(dept, complaints);
      if (btn.dataset.act === 'edit') deptForm(dept, reload);
      if (btn.dataset.act === 'toggle') {
        const activate = dept.status !== 'active';
        const ok = await UI.confirm({
          title: activate ? 'Activate department?' : 'Deactivate department?',
          message: activate
            ? `${dept.name} will be available for new assignments again.`
            : `${dept.name} will no longer appear in assignment lists. ${dept.open} open complaint${dept.open === 1 ? '' : 's'} stay assigned.`,
          confirmText: activate ? 'Activate' : 'Deactivate',
          variant: activate ? 'success' : 'danger',
          icon: activate ? 'fa-circle-check' : 'fa-ban'
        });
        if (!ok) return;
        await Api.departments.setStatus(dept.id, activate ? 'active' : 'inactive');
        await reload();
        UI.toast(`${dept.name} has been ${activate ? 'activated' : 'deactivated'}.`, 'success');
      }
    });

    refresh();
  }

  function deptForm(dept, onSaved) {
    const editing = !!dept;
    const m = UI.modal({
      title: editing ? 'Edit department' : 'Add department',
      size: 'lg',
      body: `
        <!-- INTEGRATION: POST /api/admin/departments · PUT /api/admin/departments/{id} -->
        <form id="deptForm" novalidate>
          <div class="form-alert" data-form-alert hidden></div>
          <div class="row gx-3">
            <div class="col-md-8"><div class="form-field">
              <label class="form-label" for="dfName">Department name <span class="req">*</span></label>
              <input class="form-control" id="dfName" name="name" type="text" required minlength="3" maxlength="60" data-label="Department name" placeholder="e.g. IT Services">
            </div></div>
            <div class="col-md-4"><div class="form-field">
              <label class="form-label" for="dfCode">Code <span class="req">*</span></label>
              <input class="form-control" id="dfCode" name="code" type="text" required minlength="2" maxlength="5" data-label="Code" placeholder="e.g. ITS">
            </div></div>
            <div class="col-12"><div class="form-field">
              <label class="form-label" for="dfDesc">Description <span class="req">*</span></label>
              <textarea class="form-control" id="dfDesc" name="description" rows="2" required minlength="10" maxlength="200" data-counter data-label="Description" placeholder="What this department is responsible for"></textarea>
              <div class="form-row-meta"><span></span><span class="char-counter" data-counter-for="dfDesc"></span></div>
            </div></div>
            <div class="col-12"><div class="form-field">
              <span class="form-label">Assigned complaint categories <span class="req">*</span></span>
              <div class="check-grid">
                ${Ref.categories.map(c => `<label class="check-tile"><input class="form-check-input" type="checkbox" name="categories" value="${c.id}" required data-label="assigned categories"${editing && dept.categories.includes(c.id) ? ' checked' : ''}><i class="fa-solid ${c.icon}"></i>${esc(c.name)}</label>`).join('')}
              </div>
              <p class="form-hint">A category belongs to one department. Selecting it here removes it from its current department.</p>
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="dfHead">Head of department <span class="req">*</span></label>
              <input class="form-control" id="dfHead" name="head" type="text" required minlength="3" maxlength="60" data-label="Head of department">
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="dfEmail">Contact email <span class="req">*</span></label>
              <input class="form-control" id="dfEmail" name="email" type="email" required data-rule="email" data-label="Contact email" placeholder="department@uni.edu.pk">
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="dfPhone">Phone <span class="req">*</span></label>
              <input class="form-control" id="dfPhone" name="phone" type="tel" required maxlength="20" data-rule="phone" data-label="Phone" placeholder="+92 21 3456 7100">
            </div></div>
            <div class="col-md-6"><div class="form-field">
              <label class="form-label" for="dfLocation">Office location <span class="optional">Optional</span></label>
              <input class="form-control" id="dfLocation" name="location" type="text" maxlength="80" placeholder="Building and room">
            </div></div>
            <div class="col-md-6"><div class="form-field mb-0">
              <label class="form-label" for="dfStatus">Status</label>
              <select class="form-select" id="dfStatus" name="status"><option value="active">Active</option><option value="inactive">Inactive</option></select>
            </div></div>
          </div>
        </form>`,
      footer: `<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary" form="deptForm"><i class="fa-solid fa-floppy-disk"></i>${editing ? 'Save changes' : 'Create department'}</button>`
    });

    const form = m.el.querySelector('#deptForm');
    const field = id => form.querySelector(id);
    field('#dfCode').addEventListener('blur', e => { e.target.value = e.target.value.trim().toUpperCase(); });
    if (editing) {
      field('#dfName').value = dept.name;
      field('#dfCode').value = dept.code;
      field('#dfDesc').value = dept.description;
      field('#dfHead').value = dept.head;
      field('#dfEmail').value = dept.email;
      field('#dfPhone').value = dept.phone;
      field('#dfLocation').value = dept.location || '';
      field('#dfStatus').value = dept.status;
      field('#dfDesc').dispatchEvent(new CustomEvent('sc:refresh'));
    }

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Saving…');
      try {
        const saved = await Api.departments.save({ ...data, id: editing ? dept.id : null });
        m.close();
        UI.toast(editing ? `${saved.name} has been updated.` : `${saved.name} has been created.`, 'success');
        await onSaved(saved);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    });
  }

  function viewDepartment(d, complaints) {
    const mine = complaints.filter(c => c.department === d.id);
    const rate = pct(d.resolved, d.assigned);
    const m = UI.modal({
      title: 'Department details',
      size: 'lg',
      body: `
        <div class="modal-profile">
          <span class="icon-tile is-lg tone-blue"><i class="fa-solid fa-building"></i></span>
          <div class="min-w-0"><h3>${esc(d.name)}</h3><p>${esc(d.code)} · ${esc(d.location || 'Office location not set')}</p></div>
          <div class="ms-auto">${UI.accountBadge(d.status)}</div>
        </div>
        <p class="fs-sm text-muted-2">${esc(d.description)}</p>
        <div class="mini-stats">
          <div><strong>${d.assigned}</strong><span>Assigned</span></div>
          <div><strong>${d.open}</strong><span>Open</span></div>
          <div><strong>${d.resolved}</strong><span>Resolved</span></div>
          <div><strong>${UI.formatDuration(d.avgHours)}</strong><span>Avg. time</span></div>
        </div>
        <div class="row g-3 mb-3">
          <div class="col-md-6">
            <p class="detail-section-title">Contact</p>
            <dl class="kv-list">
              <dt>Head</dt><dd>${esc(d.head)}</dd>
              <dt>Email</dt><dd><a href="mailto:${esc(d.email)}">${esc(d.email)}</a></dd>
              <dt>Phone</dt><dd>${esc(d.phone)}</dd>
            </dl>
          </div>
          <div class="col-md-6">
            <p class="detail-section-title">Categories</p>
            <div class="tag-list mb-3">${d.categories.length ? d.categories.map(id => UI.categoryChip(id)).join('') : '<span class="fs-xs text-subtle">No categories assigned</span>'}</div>
            <div class="perf-cell"><span>${rate}% resolution rate</span><div class="progress-slim"><span class="bar-fill ${rateTone(rate)}" data-width="${rate}"></span></div></div>
          </div>
        </div>
        <p class="detail-section-title">Latest assigned complaints</p>
        ${mine.length
          ? `<div class="table-wrap"><table class="table-app is-compact"><thead><tr><th>ID</th><th>Complaint</th><th>Priority</th><th>Status</th></tr></thead><tbody>
              ${mine.slice(0, 5).map(c => `<tr><td><a class="cell-id" href="complaints.html?id=${c.id}">${c.id}</a></td><td><span class="cell-title">${esc(c.title)}</span></td><td>${UI.priorityBadge(c.priority)}</td><td>${UI.statusBadge(c.status)}</td></tr>`).join('')}
            </tbody></table></div>`
          : UI.emptyState({ icon: 'fa-inbox', title: 'No complaints assigned yet' })}`,
      footer: '<button type="button" class="btn btn-primary" data-bs-dismiss="modal">Close</button>'
    });
    UI.hydrate(m.el);
  }

  /* ==================================================================
     Page 11 — AI classification management
     ================================================================== */
  const EXAMPLE_QUERIES = [
    'Projector shows no signal in the lecture hall',
    'Water leaking from the washroom ceiling',
    'Wi-Fi keeps disconnecting in the library',
    'Sparks coming from a switchboard',
    'Broken chairs in the classroom'
  ];

  async function initAI(session) {
    let [complaints, departments] = await Promise.all([Api.complaints.list(), Api.departments.list()]);
    const search = $('#predSearch');
    const review = $('#predReview');
    const predCategory = $('#predCategory');
    UI.fillSelect(predCategory, categoryOptions(), 'All predicted categories');

    /* Summary cards */
    const renderStats = () => {
      const reviewed = complaints.filter(c => c.aiReviewed);
      const correct = reviewed.filter(c => c.category === c.aiCategory).length;
      UI.animateCount($('#aiTotal'), complaints.length);
      UI.animateCount($('#aiCorrect'), correct);
      UI.animateCount($('#aiIncorrect'), reviewed.length - correct);
      UI.animateCount($('#aiAccuracy'), reviewed.length ? (correct / reviewed.length) * 100 : 0, { decimals: 1, suffix: '%' });
      $('#aiAccuracyMeta').textContent = `Based on ${reviewed.length} reviewed predictions`;
      UI.animateCount($('#aiPending'), complaints.length - reviewed.length);
    };

    /* Charts */
    const renderCharts = () => {
      const reviewed = complaints.filter(c => c.aiReviewed);
      const months = Charts.stats.lastMonths(6);
      const perMonth = months.map(m => reviewed.filter(c => monthKey(c.createdAt) === m.key));
      Charts.bar('performanceChart', {
        labels: months.map(m => m.label),
        datasets: [
          { label: 'Reviewed predictions', data: perMonth.map(list => list.length), color: '#93C5FD' },
          { type: 'line', label: 'Accuracy', data: perMonth.map(list => (list.length ? Math.round((list.filter(c => c.category === c.aiCategory).length / list.length) * 1000) / 10 : null)), color: Charts.COLORS.green }
        ],
        yTitle: 'Predictions',
        secondary: { title: 'Accuracy', suffix: '%' },
        label: 'Reviewed predictions and accuracy per month'
      });

      const byCategory = Charts.stats.countBy(complaints, 'aiCategory');
      const cats = Ref.categories.filter(c => byCategory[c.id]);
      Charts.doughnut('aiCategoryChart', {
        labels: cats.map(c => c.name),
        data: cats.map(c => byCategory[c.id]),
        colors: cats.map(c => c.color),
        center: { value: complaints.length, label: 'predictions' },
        legendEl: 'aiCategoryLegend',
        label: 'Distribution of predicted categories'
      });

      Charts.bar('categoryAccuracyChart', {
        labels: Ref.categories.map(c => c.name),
        datasets: [{
          label: 'Accuracy',
          data: Ref.categories.map(cat => {
            const list = reviewed.filter(c => c.aiCategory === cat.id);
            return list.length ? Math.round((list.filter(c => c.category === cat.id).length / list.length) * 100) : 0;
          }),
          colors: Ref.categories.map(c => c.color)
        }],
        horizontal: true,
        suffix: '%',
        max: 100,
        legend: false,
        label: 'Prediction accuracy by category'
      });
    };

    /* Prediction history */
    const table = UI.createTable({
      tbody: $('#predBody'),
      pager: $('#predPager'),
      pageSize: 10,
      colspan: 8,
      filter: c => UI.matches(c, search.value, ['id', 'title']) && (!review.value || reviewState(c) === review.value) && (!predCategory.value || c.aiCategory === predCategory.value),
      empty: UI.emptyState({ icon: 'fa-filter-circle-xmark', title: 'No predictions match these filters' }),
      row: c => {
        const state = reviewState(c);
        const conf = Math.round(c.confidence * 100);
        const actual = state === 'pending'
          ? '<span class="fs-xs text-subtle">Not reviewed yet</span>'
          : state === 'corrected'
            ? `<div class="corrected-cell">${UI.categoryChip(c.category)}<span class="was">${esc(UI.category(c.aiCategory).name)}</span></div>`
            : UI.categoryChip(c.category);
        return `
          <tr>
            <td><a class="cell-id" href="complaints.html?id=${c.id}">${c.id}</a><span class="cell-title mt-1">${esc(c.title)}</span></td>
            <td>${UI.categoryChip(c.aiCategory)}</td>
            <td>${actual}</td>
            <td>${UI.priorityBadge(c.aiPriority)}</td>
            <td>${esc(c.aiDepartmentName)}</td>
            <td><div class="confidence-cell"><div class="progress-slim"><span class="bar-fill ${rateTone(conf)}" data-width="${conf}"></span></div><span>${conf}%</span></div></td>
            <td>${reviewBadge(state)}</td>
            <td><div class="cell-actions"><button type="button" class="btn btn-light btn-sm" data-review="${c.id}">${state === 'pending' ? 'Review' : 'Re-review'}</button></div></td>
          </tr>`;
      }
    });

    const updateCount = () => { $('#predCount').innerHTML = `<strong>${table.filtered().length}</strong> of ${complaints.length} predictions`; };
    const rerender = () => { table.render(true); updateCount(); };
    search.addEventListener('input', UI.debounce(rerender, 180));
    [review, predCategory].forEach(el => el.addEventListener('change', rerender));

    const onReviewed = updated => {
      complaints = complaints.map(c => (c.id === updated.id ? updated : c));
      table.setItems(complaints, true);
      updateCount();
      renderStats();
      renderCharts();
      refreshAdminBadges(session);
    };
    $('#predBody').addEventListener('click', e => {
      const btn = e.target.closest('[data-review]');
      if (btn) reviewPrediction(complaints.find(c => c.id === btn.dataset.review), session, onReviewed);
    });
    $('#reviewNextBtn').addEventListener('click', () => {
      const next = complaints.find(c => !c.aiReviewed);
      if (next) reviewPrediction(next, session, onReviewed);
      else UI.toast('All predictions have been reviewed.', 'success');
    });

    /* Category → department mapping */
    const renderMapping = () => {
      $('#mappingList').innerHTML = Ref.categories.map(cat => {
        const current = departments.find(d => d.categories.includes(cat.id));
        return `
          <div class="mapping-row">
            <div>${UI.categoryChip(cat.id)}</div>
            <span class="mapping-arrow"><i class="fa-solid fa-arrow-right"></i></span>
            <select class="form-select" data-category="${cat.id}" aria-label="Department for ${esc(cat.name)}">
              <option value="">Not mapped (manual assignment)</option>
              ${departments.map(d => `<option value="${d.id}"${current && current.id === d.id ? ' selected' : ''}>${esc(d.name)}${d.status !== 'active' ? ' (inactive)' : ''}</option>`).join('')}
            </select>
          </div>`;
      }).join('');
    };
    $('#mappingForm').addEventListener('submit', async e => {
      e.preventDefault();
      const button = e.submitter || $('#mappingForm [type="submit"]');
      const mapping = {};
      $$('#mappingList select').forEach(select => { if (select.value) mapping[select.dataset.category] = select.value; });
      UI.setLoading(button, true, 'Saving…');
      await Api.ai.saveMapping(mapping);
      departments = await Api.departments.list();
      UI.setLoading(button, false);
      const unmapped = Ref.categories.length - Object.keys(mapping).length;
      UI.toast(unmapped ? `Mapping saved. ${unmapped} categor${unmapped === 1 ? 'y needs' : 'ies need'} manual assignment.` : 'Every category now routes to a department.', 'success', 'Mapping saved');
    });
    $('#resetMappingBtn').addEventListener('click', () => { renderMapping(); UI.toast('Unsaved mapping changes discarded.', 'info'); });

    /* ChromaDB sample visualisation */
    const distinct = new Set(complaints.map(c => c.title)).size;
    $('#chromaStats').innerHTML = [
      ['Stored embeddings', complaints.length.toLocaleString(), 'One vector per complaint'],
      ['Embedding model', 'all-MiniLM-L6-v2', 'Planned · 384 dimensions'],
      ['Collection', 'campus_complaints', `${distinct} distinct descriptions`],
      ['Distance metric', 'Cosine', 'Top-5 neighbours per query']
    ].map(([label, value, note]) => `<div class="chroma-stat"><span>${label}</span><strong>${esc(value)}</strong><small>${esc(note)}</small></div>`).join('');

    const strip = $('#embeddingStrip');
    const renderEmbedding = text => {
      let seed = [...text].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619), 2166136261) >>> 0;
      const next = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
      strip.innerHTML = Array.from({ length: 48 }, () => {
        const v = text ? next() * 2 - 1 : 0;
        return `<span class="${v < 0 ? 'is-neg' : ''}" data-h="${Math.round(Math.abs(v) * 100)}"></span>`;
      }).join('');
      $$('span', strip).forEach(bar => { bar.style.height = `${Math.max(6, Number(bar.dataset.h))}%`; });
    };
    renderEmbedding('');

    const query = $('#similarQuery');
    const similarForm = $('#similarForm');
    query.addEventListener('input', UI.debounce(() => renderEmbedding(query.value.trim()), 150));
    $('#queryChips').innerHTML = EXAMPLE_QUERIES.map(q => `<button type="button" class="query-chip" data-query="${esc(q)}">${esc(q)}</button>`).join('');
    $('#queryChips').addEventListener('click', e => {
      const chip = e.target.closest('[data-query]');
      if (!chip) return;
      query.value = chip.dataset.query;
      query.dispatchEvent(new Event('input', { bubbles: true }));
      similarForm.requestSubmit();
    });

    Validation.attach(similarForm, async (data, button) => {
      const results = $('#similarResults');
      UI.setLoading(button, true, 'Searching vectors…');
      results.innerHTML = '<div class="stack-sm"><div class="skeleton skeleton-block"></div><div class="skeleton skeleton-block"></div></div>';
      const found = await Api.ai.similar(data.query, 5);
      UI.setLoading(button, false);
      results.innerHTML = found.length
        ? `<ul class="similar-list">${found.map(similarItem).join('')}</ul><p class="fs-xs text-muted-2 mt-3 mb-0"><i class="fa-solid fa-flask me-1"></i>Scores come from a browser-based text similarity used for demonstration, not from real embeddings.</p>`
        : UI.emptyState({ icon: 'fa-magnifying-glass', title: 'No similar complaints found', text: 'Try describing the problem with different words.' });
      UI.hydrate(results);
    });

    renderStats();
    renderCharts();
    renderMapping();
    table.setItems(complaints);
    updateCount();
  }

  function reviewPrediction(c, session, onDone) {
    if (!c) return;
    const conf = Math.round(c.confidence * 100);
    const m = UI.modal({
      title: `<span class="cell-id">${c.id}</span>Review AI prediction`,
      size: 'lg',
      body: `
        <h3 class="detail-title mt-0">${esc(c.title)}</h3>
        <p class="description-block mb-3">${esc(c.description)}</p>
        <div class="ai-reco">
          <div class="ai-reco-head"><p class="ai-reco-title"><i class="fa-solid fa-wand-magic-sparkles"></i>Model output</p><span class="sample-badge">Sample</span></div>
          <div class="ai-reco-grid mb-0">
            <div class="ai-reco-item"><span>Predicted category</span><strong>${esc(UI.category(c.aiCategory).name)}</strong></div>
            <div class="ai-reco-item"><span>Confidence</span><strong>${conf}%</strong></div>
            <div class="ai-reco-item"><span>Predicted priority</span>${UI.priorityBadge(c.aiPriority)}</div>
            <div class="ai-reco-item"><span>Student selected</span><strong>${esc(UI.category(c.studentCategory).name)}</strong></div>
          </div>
        </div>
        <!-- INTEGRATION: POST /api/admin/ai/predictions/{id}/review -->
        <form id="reviewForm" novalidate>
          <div class="form-alert" data-form-alert hidden></div>
          <div class="form-field mb-0">
            <label class="form-label" for="rvCategory">Actual category</label>
            <select class="form-select" id="rvCategory" name="category" required data-label="Category"></select>
            <p class="form-hint">Confirm the prediction or choose the correct category. Corrections are stored as training feedback for the next model version.</p>
          </div>
        </form>`,
      footer: '<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="button" class="btn btn-soft-success" data-confirm-ai><i class="fa-solid fa-check"></i>Confirm prediction</button><button type="submit" class="btn btn-primary" form="reviewForm"><i class="fa-solid fa-floppy-disk"></i>Save category</button>'
    });

    const form = m.el.querySelector('#reviewForm');
    const select = form.querySelector('#rvCategory');
    UI.fillSelect(select, categoryOptions());
    select.value = c.aiReviewed ? c.category : c.aiCategory;

    const finish = async (category, button) => {
      UI.setLoading(button, true, 'Saving…');
      try {
        const updated = await Api.ai.review(c.id, category, session.name);
        m.close();
        UI.toast(category === c.aiCategory ? 'Prediction confirmed as correct.' : `Category corrected to ${UI.category(category).name}.`, 'success', 'Review saved');
        onDone(updated);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        UI.setLoading(button, false);
      }
    };
    m.el.querySelector('[data-confirm-ai]').addEventListener('click', e => finish(c.aiCategory, e.currentTarget));
    Validation.attach(form, (data, button) => finish(data.category, button));
  }

  /* ==================================================================
     Page 12 — Reports & analytics
     ================================================================== */
  async function initAnalytics() {
    const [complaints, departments] = await Promise.all([Api.complaints.list(), Api.departments.list()]);
    const form = $('#reportFilters');
    const from = $('#fromDate');
    const to = $('#toDate');
    const dept = $('#filterDept');
    const cat = $('#filterCat');
    const pri = $('#filterPri');
    const presets = $$('#presetRow [data-preset]');
    let current = [];

    UI.fillSelect(dept, deptOptions(departments), 'All departments');
    UI.fillSelect(cat, categoryOptions(), 'All categories');
    UI.fillSelect(pri, priorityOptions(), 'All priorities');

    const isoDate = d => { const x = new Date(d); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10); };
    const setRange = days => {
      const end = new Date();
      from.value = isoDate(new Date(end.getTime() - (days - 1) * DAY));
      to.value = isoDate(end);
    };
    const markPreset = days => presets.forEach(b => b.classList.toggle('is-active', Number(b.dataset.preset) === days));
    from.max = isoDate(new Date());
    to.max = isoDate(new Date());
    setRange(365);

    /* Unassigned complaints are counted under their AI-recommended department */
    const deptOf = c => c.department || c.aiDepartment;

    const render = (start, end) => {
      const resolved = current.filter(c => c.status === 'resolved');
      const rangeLabel = `${UI.formatDate(start.toISOString())} – ${UI.formatDate(end.toISOString())}`;
      const filterLabel = [
        dept.value && (departments.find(d => d.id === dept.value) || {}).name,
        cat.value && UI.category(cat.value).name,
        pri.value && `${UI.priority(pri.value).label} priority`
      ].filter(Boolean).join(' · ') || 'All departments, categories and priorities';

      UI.animateCount($('#rTotal'), current.length);
      $('#rRange').textContent = rangeLabel;
      UI.animateCount($('#rResolved'), resolved.length);
      $('#rRate').textContent = `${pct(resolved.length, current.length)}% resolution rate`;
      UI.animateCount($('#rOpen'), current.length - resolved.length);
      $('#rAvg').textContent = UI.formatDuration(Charts.stats.avgHours(resolved));
      UI.animateCount($('#rCritical'), current.filter(c => c.priority === 'critical').length);
      $('#reportSubtitle').textContent = `${rangeLabel} · ${filterLabel}`;
      $('#printMeta').textContent = `Northbridge University · ${rangeLabel} · ${filterLabel} · Generated ${UI.formatDate(new Date().toISOString(), true)}`;

      /* Trends */
      const submitted = Charts.stats.buckets(current, start, end, 'createdAt');
      const done = Charts.stats.buckets(resolved, start, end, 'resolvedAt');
      $('#trendSubtitle').textContent = `Submitted vs. resolved complaints per ${submitted.unit}`;
      Charts.line('trendChart', {
        labels: submitted.labels,
        datasets: [
          { label: 'Submitted', data: submitted.counts, color: Charts.COLORS.blue },
          { label: 'Resolved', data: done.counts, color: Charts.COLORS.green, fill: false }
        ],
        label: 'Complaint trends for the selected period'
      });

      /* Category */
      const byCategory = Charts.stats.countBy(current, 'category');
      const cats = Ref.categories.filter(c => byCategory[c.id]);
      Charts.doughnut('rCategoryChart', {
        labels: cats.map(c => c.name), data: cats.map(c => byCategory[c.id]), colors: cats.map(c => c.color),
        center: { value: current.length, label: 'complaints' }, legendEl: 'rCategoryLegend', label: 'Complaints by category'
      });

      /* Priority */
      const byPriority = Charts.stats.countBy(current, 'priority');
      Charts.bar('rPriorityChart', {
        labels: PRIORITY_ORDER.map(p => UI.priority(p).label),
        datasets: [{ label: 'Complaints', data: PRIORITY_ORDER.map(p => byPriority[p] || 0), colors: PRIORITY_ORDER.map(p => Charts.PRIORITY[p]) }],
        legend: false, label: 'Complaints by priority'
      });

      /* Campus location */
      const campuses = Ref.campuses.map(c => c.name);
      Charts.bar('rCampusChart', {
        labels: campuses,
        datasets: [
          { label: 'Resolved', data: campuses.map(n => resolved.filter(c => c.campus === n).length), color: Charts.COLORS.green },
          { label: 'Open', data: campuses.map(n => current.filter(c => c.campus === n && c.status !== 'resolved').length), color: Charts.COLORS.amber }
        ],
        stacked: true, label: 'Complaints by campus location'
      });

      /* Departments */
      const rows = departments.map(d => {
        const mine = current.filter(c => deptOf(c) === d.id);
        const fixed = mine.filter(c => c.status === 'resolved');
        return { d, total: mine.length, resolved: fixed.length, open: mine.length - fixed.length, avg: Charts.stats.avgHours(fixed) };
      }).filter(r => r.total).sort((a, b) => b.total - a.total);

      Charts.bar('rDeptChart', {
        labels: rows.map(r => r.d.name),
        datasets: [{ label: 'Complaints', data: rows.map(r => r.total), color: Charts.COLORS.navy }],
        horizontal: true, legend: false, label: 'Complaints by department'
      });
      Charts.bar('rPerfChart', {
        labels: rows.map(r => r.d.code),
        datasets: [
          { label: 'Resolved', data: rows.map(r => r.resolved), color: Charts.COLORS.green },
          { label: 'Open', data: rows.map(r => r.open), color: '#FCD34D' },
          { type: 'line', label: 'Avg. days to resolve', data: rows.map(r => (r.avg ? Math.round((r.avg / 24) * 10) / 10 : 0)), color: Charts.COLORS.violet }
        ],
        stacked: true, secondary: { title: 'Days', suffix: 'd' }, label: 'Department resolution performance'
      });

      const body = $('#rDeptBody');
      body.innerHTML = rows.length
        ? rows.map(r => {
          const rate = pct(r.resolved, r.total);
          return `
            <tr>
              <td><div class="dept-cell"><span class="icon-tile is-sm tone-slate"><i class="fa-solid fa-building"></i></span><div><strong>${esc(r.d.name)}</strong><span class="dept-code">${esc(r.d.code)}</span></div></div></td>
              <td class="tabular">${r.total}</td>
              <td class="tabular">${r.resolved}</td>
              <td class="tabular">${r.open}</td>
              <td><div class="perf-cell"><span>${rate}%</span><div class="progress-slim"><span class="bar-fill ${rateTone(rate)}" data-width="${rate}"></span></div></div></td>
              <td class="nowrap">${UI.formatDuration(r.avg)}</td>
            </tr>`;
        }).join('')
        : `<tr class="empty-row"><td colspan="6">${UI.emptyState({ icon: 'fa-chart-simple', title: 'No complaints for these filters', text: 'Widen the date range or clear the filters.' })}</td></tr>`;
      UI.hydrate(body);
    };

    const apply = () => {
      const start = new Date(`${from.value}T00:00:00`);
      const end = new Date(`${to.value}T23:59:59.999`);
      current = complaints.filter(c => {
        const t = new Date(c.createdAt);
        return t >= start && t <= end &&
          (!dept.value || deptOf(c) === dept.value) &&
          (!cat.value || c.category === cat.value) &&
          (!pri.value || c.priority === pri.value);
      });
      render(start, end);
    };

    Validation.attach(form, () => {
      markPreset(-1);
      apply();
      UI.toast('Report updated for the selected filters.', 'success');
    }, {
      validate: data => (data.from && data.to && data.from > data.to ? { to: 'End date must be on or after the start date.' } : null)
    });

    presets.forEach(btn => btn.addEventListener('click', () => {
      const days = Number(btn.dataset.preset);
      setRange(days);
      markPreset(days);
      Validation.reset(form);
      apply();
    }));
    [dept, cat, pri].forEach(el => el.addEventListener('change', apply));
    $('#resetFilters').addEventListener('click', () => {
      dept.value = '';
      cat.value = '';
      pri.value = '';
      setRange(365);
      markPreset(365);
      Validation.reset(form);
      apply();
    });

    $('#exportCsvBtn').addEventListener('click', () => exportComplaints(current, `smartcampus-report-${from.value}-to-${to.value}.csv`));
    $('#printBtn').addEventListener('click', () => window.print());

    apply();
  }

  /* ==================================================================
     Admin profile
     ================================================================== */
  async function initProfile(session) {
    const form = $('#adminProfileForm');
    const [loaded, complaints] = await Promise.all([Api.auth.profile(session), Api.complaints.list()]);
    let admin = loaded;

    const fill = a => {
      $('#adminName').value = a.name;
      $('#adminEmail').value = a.email;
      $('#adminPhone').value = a.phone || '';
      $('#adminRole').value = a.role;
    };
    fill(admin);
    renderAdminCard(admin, complaints);

    $('#adminProfileCancel').addEventListener('click', () => {
      fill(admin);
      Validation.reset(form);
      UI.toast('Changes discarded.', 'info');
    });

    Validation.attach(form, async (data, button) => {
      UI.setLoading(button, true, 'Saving…');
      try {
        admin = await Api.auth.updateProfile(session, data);
        UI.refreshUserName(admin.name);
        renderAdminCard(admin, complaints);
        UI.toast('Your profile has been updated.', 'success', 'Profile saved');
      } catch (err) {
        Validation.alert(form, 'error', err.message);
      } finally {
        UI.setLoading(button, false);
      }
    });

    UI.bindAccountSettings(session);
  }

  function renderAdminCard(a, complaints) {
    const open = complaints.filter(c => c.status !== 'resolved').length;
    const resolvedRecently = complaints.filter(c => c.resolvedAt && Date.now() - new Date(c.resolvedAt).getTime() < 30 * DAY).length;
    const reviewed = complaints.filter(c => c.aiReviewed).length;
    $('#adminProfileCard').innerHTML = `
      <div class="profile-cover"></div>
      <div class="profile-main">
        ${UI.avatar(a.name, 'xl')}
        <h2 class="profile-name">${esc(a.name)}</h2>
        <p class="profile-role">${esc(a.role)}</p>
        <div class="tag-list justify-content-center"><span class="tag"><i class="fa-solid fa-user-shield"></i>Administrator</span><span class="tag"><i class="fa-regular fa-id-badge"></i>${esc(a.id)}</span></div>
      </div>
      <div class="profile-stats">
        <div><strong>${open}</strong><span>Open</span></div>
        <div><strong>${resolvedRecently}</strong><span>Resolved (30d)</span></div>
        <div><strong>${reviewed}</strong><span>AI reviewed</span></div>
      </div>
      <div class="panel-body border-top">
        <dl class="kv-list">
          <dt>Email</dt><dd>${esc(a.email)}</dd>
          <dt>Phone</dt><dd>${esc(a.phone || 'Not added')}</dd>
        </dl>
      </div>`;
  }

  /* ==================================================================
     Boot
     ================================================================== */
  App.boot({
    'login': initLogin,
    'dashboard': initDashboard,
    'students': initStudents,
    'complaints': initComplaints,
    'departments': initDepartments,
    'ai-management': initAI,
    'analytics': initAnalytics,
    'profile': initProfile
  });
})();
