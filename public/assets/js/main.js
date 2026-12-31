/**
 * SmartCampus — Shared UI layer
 * ------------------------------------------------------------------
 * • Layout rendering (sidebar + topbar) for student and admin panels
 * • Formatting helpers, badges, empty states
 * • Toasts, modals, confirm dialogs, loading buttons
 * • Table pagination helper, CSV export
 * • Page bootstrapping: App.boot(pageControllers)
 *
 * In Laravel the sidebar/topbar markup becomes Blade partials; the
 * helpers stay unchanged.
 */
(function (global) {
  'use strict';

  const Ref = MockData.reference;

  /* ---------------- DOM & formatting ---------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

  const find = (list, id) => list.find(x => x.id === id);
  const category = id => find(Ref.categories, id) || { id: 'other', name: 'Uncategorised', icon: 'fa-circle-question', color: '#94A3B8' };
  const status = id => find(Ref.statuses, id) || { id, label: id, icon: 'fa-circle' };
  const priority = id => find(Ref.priorities, id) || { id, label: id, weight: 0 };
  const impact = id => find(Ref.impacts, id) || { id, label: 'Not specified', icon: 'fa-circle' };

  const DATE_FMT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  const DATETIME_FMT = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  function formatDate(iso, withTime = false) {
    if (!iso) return '—';
    const d = new Date(iso);
    return Number.isNaN(d.getTime()) ? '—' : (withTime ? DATETIME_FMT : DATE_FMT).format(d);
  }

  function timeAgo(iso) {
    const seconds = (Date.now() - new Date(iso).getTime()) / 1000;
    if (seconds < 60) return 'just now';
    const units = [[31536000, 'year'], [2592000, 'month'], [604800, 'week'], [86400, 'day'], [3600, 'hour'], [60, 'minute']];
    for (const [size, unit] of units) {
      const value = Math.floor(seconds / size);
      if (value >= 1) return `${value} ${unit}${value > 1 ? 's' : ''} ago`;
    }
    return 'just now';
  }

  function formatDuration(hours) {
    if (!hours || hours < 0) return '—';
    if (hours < 1) return `${Math.round(hours * 60)} min`;
    if (hours < 48) return `${hours.toFixed(1)} hrs`;
    return `${(hours / 24).toFixed(1)} days`;
  }

  const initials = name => String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('');
  const avatarTone = name => `avatar-c${[...String(name)].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % 8}`;
  const avatar = (name, size = '') => `<span class="avatar ${size ? `avatar-${size}` : ''} ${avatarTone(name)}" aria-hidden="true">${esc(initials(name))}</span>`;

  const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

  /* ---------------- Badges & small components ---------------- */
  const PRIORITY_ICONS = { critical: 'fa-circle-exclamation', high: 'fa-arrow-up', medium: 'fa-minus', low: 'fa-arrow-down' };
  const STATUS_TONE = { 'submitted': 'slate', 'under-review': 'violet', 'assigned': 'blue', 'in-progress': 'amber', 'resolved': 'green' };

  const statusBadge = id => { const s = status(id); return `<span class="badge-status is-${esc(s.id)}"><span class="dot"></span>${esc(s.label)}</span>`; };
  const priorityBadge = id => { const p = priority(id); return `<span class="badge-priority is-${esc(p.id)}"><i class="fa-solid ${PRIORITY_ICONS[p.id] || 'fa-minus'}"></i>${esc(p.label)}</span>`; };
  const categoryChip = id => { const c = category(id); return `<span class="category-chip cat-${esc(c.id)}"><i class="fa-solid ${c.icon}"></i>${esc(c.name)}</span>`; };
  const accountBadge = s => `<span class="badge-status is-${s === 'active' ? 'active' : 'inactive'}"><span class="dot"></span>${s === 'active' ? 'Active' : 'Inactive'}</span>`;
  const stars = rating => `<span class="stars-static" role="img" aria-label="${rating} out of 5 stars">${[1, 2, 3, 4, 5].map(i => `<i class="fa-solid fa-star${i <= rating ? '' : ' off'}"></i>`).join('')}</span>`;

  const emptyState = ({ icon = 'fa-inbox', title, text = '', action = '' }) =>
    `<div class="empty-state"><div class="empty-state-icon"><i class="fa-solid ${icon}"></i></div><h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${action}</div>`;

  const loadingRow = (colspan, text = 'Loading…') =>
    `<tr><td colspan="${colspan}" class="table-loading"><span class="spinner-border spinner-border-sm" aria-hidden="true"></span>${esc(text)}</td></tr>`;

  /* Applies dynamic sizes/colours after render (keeps markup free of inline styles) */
  function hydrate(root = document) {
    $$('[data-color]', root).forEach(el => { el.style.backgroundColor = el.dataset.color; });
    $$('[data-ring]', root).forEach(el => {
      requestAnimationFrame(() => requestAnimationFrame(() => el.style.setProperty('--value', el.dataset.ring)));
    });
    const bars = $$('[data-width]', root);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      bars.forEach(el => { el.style.width = `${Math.max(0, Math.min(100, Number(el.dataset.width)))}%`; });
    }));
  }

  function animateCount(el, value, { decimals = 0, suffix = '', duration = 700 } = {}) {
    if (!el) return;
    const target = Number(value) || 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || target === 0) { el.textContent = target.toFixed(decimals) + suffix; return; }
    const start = performance.now();
    const tick = now => {
      const p = Math.min(1, (now - start) / duration);
      el.textContent = (target * (1 - Math.pow(1 - p, 3))).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function stepper(c) {
    const current = Ref.statuses.findIndex(s => s.id === c.status);
    const resolved = c.status === 'resolved';
    return `<ol class="stepper${resolved ? ' is-resolved' : ''}">${Ref.statuses.map((s, i) => {
      const entry = c.timeline.find(t => t.status === s.id);
      const done = i < current || resolved;
      const state = done ? 'is-done' : i === current ? 'is-current' : '';
      const date = entry ? formatDate(entry.at) : (i <= current ? 'Completed' : 'Pending');
      return `<li class="step ${state}"><span class="step-icon"><i class="fa-solid ${done ? 'fa-check' : s.icon}"></i></span><div class="step-text"><div class="step-label">${s.label}</div><div class="step-date">${date}</div></div></li>`;
    }).join('')}</ol>`;
  }

  function timeline(entries) {
    if (!entries.length) return emptyState({ icon: 'fa-clock', title: 'No updates yet' });
    return `<ol class="timeline">${entries.map(t => `
      <li class="timeline-item">
        <span class="timeline-marker tone-${STATUS_TONE[t.status] || 'slate'}"><i class="fa-solid ${status(t.status).icon}"></i></span>
        <div class="timeline-title">${esc(status(t.status).label)}</div>
        <p class="timeline-text">${esc(t.note)}</p>
        <div class="timeline-meta">${esc(t.by)} · ${formatDate(t.at, true)}</div>
      </li>`).join('')}</ol>`;
  }

  /* ---------------- Feedback: toasts, modals, confirm ---------------- */
  function toast(message, type = 'success', title = '') {
    let stack = $('#toastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'toastStack';
      stack.className = 'toast-stack';
      stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
    const el = document.createElement('div');
    el.className = `app-toast is-${type}`;
    el.setAttribute('role', type === 'error' ? 'alert' : 'status');
    el.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><div class="app-toast-body">${title ? `<strong>${esc(title)}</strong>` : ''}<span>${esc(message)}</span></div><button type="button" class="app-toast-close" aria-label="Dismiss"><i class="fa-solid fa-xmark"></i></button>`;
    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    const remove = () => { el.classList.remove('show'); setTimeout(() => el.remove(), 250); };
    el.querySelector('button').addEventListener('click', remove);
    setTimeout(remove, 4500);
  }

  /** Creates a Bootstrap modal on the fly. `title` and `body` are trusted HTML. */
  function modal({ title = null, body = '', footer = '', size = '', className = '' }) {
    const el = document.createElement('div');
    el.className = `modal fade ${className}`;
    el.tabIndex = -1;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `
      <div class="modal-dialog modal-dialog-centered modal-dialog-scrollable${size ? ` modal-${size}` : ''}">
        <div class="modal-content">
          ${title !== null ? `<div class="modal-header"><h2 class="modal-title">${title}</h2><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button></div>` : ''}
          <div class="modal-body">${body}</div>
          ${footer ? `<div class="modal-footer">${footer}</div>` : ''}
        </div>
      </div>`;
    document.body.appendChild(el);
    const instance = new bootstrap.Modal(el);
    el.addEventListener('hidden.bs.modal', () => { instance.dispose(); el.remove(); });
    instance.show();
    return { el, instance, close: () => instance.hide() };
  }

  function confirm({ title, message, confirmText = 'Confirm', variant = 'primary', icon = 'fa-circle-question' }) {
    return new Promise(resolve => {
      let accepted = false;
      const m = modal({
        className: 'confirm-modal',
        body: `
          <div class="text-center">
            <div class="confirm-icon is-${variant}"><i class="fa-solid ${icon}"></i></div>
            <h2 class="confirm-title">${esc(title)}</h2>
            <p class="confirm-text">${esc(message)}</p>
            <div class="confirm-actions">
              <button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button>
              <button type="button" class="btn btn-${variant}" data-confirm>${esc(confirmText)}</button>
            </div>
          </div>`
      });
      m.el.querySelector('[data-confirm]').addEventListener('click', () => { accepted = true; m.close(); });
      m.el.addEventListener('hidden.bs.modal', () => resolve(accepted));
    });
  }

  function setLoading(button, loading, text = 'Please wait…') {
    if (!button) return;
    if (loading) {
      if (!button.dataset.label) button.dataset.label = button.innerHTML;
      button.disabled = true;
      button.innerHTML = `<span class="spinner-border spinner-border-sm" aria-hidden="true"></span><span>${esc(text)}</span>`;
    } else {
      button.disabled = false;
      if (button.dataset.label) { button.innerHTML = button.dataset.label; delete button.dataset.label; }
    }
  }

  /* ---------------- Tables & lists ---------------- */
  function paginate(items, page, size) {
    const pages = Math.max(1, Math.ceil(items.length / size));
    const current = Math.min(Math.max(1, page), pages);
    const start = (current - 1) * size;
    return {
      rows: items.slice(start, start + size), page: current, pages, total: items.length,
      from: items.length ? start + 1 : 0, to: Math.min(start + size, items.length)
    };
  }

  function renderPagination(container, info, onChange) {
    if (!container) return;
    const pages = [];
    for (let p = 1; p <= info.pages; p++) {
      if (p === 1 || p === info.pages || Math.abs(p - info.page) <= 1) pages.push(p);
      else if (pages[pages.length - 1] !== '…') pages.push('…');
    }
    const item = (p, label, { disabled = false, active = false, aria = '' } = {}) =>
      `<li class="page-item${disabled ? ' disabled' : ''}${active ? ' active' : ''}"><button type="button" class="page-link" data-page="${p}"${disabled ? ' disabled' : ''}${active ? ' aria-current="page"' : ''}${aria ? ` aria-label="${aria}"` : ''}>${label}</button></li>`;
    container.innerHTML = `
      <div class="pagination-summary">Showing <strong>${info.from}–${info.to}</strong> of <strong>${info.total}</strong></div>
      <nav aria-label="Table pagination"><ul class="pagination pagination-sm mb-0">
        ${item(info.page - 1, '<i class="fa-solid fa-chevron-left"></i>', { disabled: info.page === 1, aria: 'Previous page' })}
        ${pages.map(p => (p === '…' ? '<li class="page-item disabled"><span class="page-link">…</span></li>' : item(p, p, { active: p === info.page }))).join('')}
        ${item(info.page + 1, '<i class="fa-solid fa-chevron-right"></i>', { disabled: info.page === info.pages, aria: 'Next page' })}
      </ul></nav>`;
    $$('[data-page]', container).forEach(btn => btn.addEventListener('click', () => onChange(Number(btn.dataset.page))));
  }

  /** Small client-side table controller: filtering + sorting + pagination. */
  function createTable({ tbody, pager, pageSize = 10, colspan, row, empty, filter = () => true, sort = null }) {
    let items = [];
    let page = 1;
    const filtered = () => { const list = items.filter(filter); return sort ? list.sort(sort()) : list; };
    const api = {
      setItems(list, keepPage = false) { items = list; if (!keepPage) page = 1; return api.render(); },
      render(resetPage = false) {
        if (resetPage) page = 1;
        const list = filtered();
        const info = paginate(list, page, pageSize);
        page = info.page;
        tbody.innerHTML = info.rows.length ? info.rows.map(row).join('') : `<tr class="empty-row"><td colspan="${colspan}">${empty}</td></tr>`;
        hydrate(tbody);
        renderPagination(pager, info, p => { page = p; api.render(); });
        return list;
      },
      filtered,
      items: () => items,
      setPageSize(size) { pageSize = size; page = 1; api.render(); }
    };
    return api;
  }

  const matches = (item, query, fields) => {
    const q = String(query || '').trim().toLowerCase();
    return !q || fields.some(f => String(item[f] ?? '').toLowerCase().includes(q));
  };

  function fillSelect(select, options, placeholder = null) {
    if (!select) return;
    const current = select.value;
    select.innerHTML = (placeholder !== null ? `<option value="">${esc(placeholder)}</option>` : '') +
      options.map(([value, label]) => `<option value="${esc(value)}">${esc(label)}</option>`).join('');
    if (current && options.some(([v]) => String(v) === current)) select.value = current;
  }

  function debounce(fn, wait = 200) {
    let timer;
    return (...args) => { clearTimeout(timer); timer = setTimeout(() => fn(...args), wait); };
  }

  const getParam = name => new URLSearchParams(window.location.search).get(name);

  function setParam(name, value) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(name, value); else url.searchParams.delete(name);
    window.history.replaceState(null, '', url);
  }

  function downloadCSV(filename, headers, rows) {
    const cell = v => { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [headers, ...rows].map(r => r.map(cell).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ---------------- Shared auth & account helpers ---------------- */
  function forgotPasswordDialog() {
    const m = modal({
      title: 'Reset your password',
      body: `
        <p class="text-muted-2 mb-3">Enter your university email and we'll send a secure link to reset your password.</p>
        <form id="forgotForm" novalidate>
          <div class="form-alert" data-form-alert hidden></div>
          <div class="form-field mb-0">
            <label class="form-label" for="forgotEmail">University email</label>
            <div class="input-icon"><i class="fa-regular fa-envelope"></i><input class="form-control" id="forgotEmail" name="email" type="email" required data-rule="email" data-label="Email" placeholder="name@uni.edu.pk" autocomplete="email"></div>
          </div>
        </form>`,
      footer: '<button type="button" class="btn btn-light" data-bs-dismiss="modal">Cancel</button><button type="submit" class="btn btn-primary" form="forgotForm">Send reset link</button>'
    });
    m.el.addEventListener('shown.bs.modal', () => $('#forgotEmail', m.el).focus());
    Validation.attach($('#forgotForm', m.el), async (data, button) => {
      setLoading(button, true, 'Sending…');
      await Api.auth.requestPasswordReset(data.email);
      m.close();
      toast(`If an account exists for ${data.email}, a reset link has been sent. (Demo: no email is sent.)`, 'info', 'Check your inbox');
    });
  }

  function bindLogin({ role, demoId, demoPassword }) {
    const form = $('#loginForm');
    if (!form) return;
    const rememberKey = `ui.rememberId.${role}`;
    const registered = getParam('registered');
    if (registered) {
      form.identifier.value = registered;
      Validation.alert(form, 'success', 'Account created successfully. Sign in with your new password.');
    } else {
      const saved = Api.store.get(rememberKey, '');
      if (saved) { form.identifier.value = saved; form.remember.checked = true; }
    }
    const demo = $('#fillDemo');
    if (demo) demo.addEventListener('click', () => {
      form.identifier.value = demoId;
      form.password.value = demoPassword;
      Validation.reset(form);
      form.querySelector('[type="submit"]').focus();
    });
    const forgot = $('#forgotLink');
    if (forgot) forgot.addEventListener('click', e => { e.preventDefault(); forgotPasswordDialog(); });

    Validation.attach(form, async (data, button) => {
      setLoading(button, true, 'Signing in…');
      try {
        await Api.auth.login({ role, identifier: data.identifier, password: data.password, remember: !!data.remember });
        if (data.remember) Api.store.set(rememberKey, data.identifier.trim()); else Api.store.remove(rememberKey);
        Validation.alert(form, 'success', 'Signed in successfully. Redirecting…');
        setTimeout(() => {
          const dashboard = role === 'admin'
            ? '/admin/dashboard'
            : '/student/dashboard';

          window.location.href = dashboard;
        }, 450);
      } catch (err) {
        Validation.alert(form, 'error', err.message);
        setLoading(button, false);
      }
    });
  }

  /* Password change, notification preferences and demo reset (profile pages) */
  function bindAccountSettings(session) {
    const pwd = $('#passwordForm');
    if (pwd) {
      Validation.attach(pwd, async (data, button) => {
        setLoading(button, true, 'Updating…');
        try {
          await Api.auth.changePassword(session, data.currentPassword, data.newPassword);
          pwd.reset();
          Validation.reset(pwd);
          toast('Use your new password the next time you sign in.', 'success', 'Password updated');
        } catch (err) {
          Validation.alert(pwd, 'error', err.message);
        } finally {
          setLoading(button, false);
        }
      });
    }

    const prefs = $('#prefsForm');
    if (prefs) {
      const key = `prefs.${session.role}.${session.userId}`;
      const saved = Api.store.get(key, {});
      $$('input[type="checkbox"]', prefs).forEach(input => {
        if (input.name in saved) input.checked = saved[input.name];
        input.addEventListener('change', () => {
          saved[input.name] = input.checked;
          Api.store.set(key, saved);
          toast('Notification preference saved.', 'success');
        });
      });
    }

    const reset = $('#resetDemoBtn');
    if (reset) {
      reset.addEventListener('click', async () => {
        const ok = await confirm({
          title: 'Reset demo data?',
          message: 'All sample complaints, students and departments return to their original state.',
          confirmText: 'Reset data', variant: 'danger', icon: 'fa-rotate-left'
        });
        if (!ok) return;
        setLoading(reset, true, 'Resetting…');
        await Api.resetDemo();
        toast('Demo data restored.', 'success');
        setTimeout(() => window.location.reload(), 600);
      });
    }
  }

  /* ---------------- Layout: navigation config ---------------- */
  const NAV = {
    student: {
      portal: 'Student Portal',
      home: '/student/dashboard',
      roleLabel: s => s.userId,
      searchPlaceholder: 'Search your complaints…',
      searchHref: '/student/feedback-history',
      notifHref: id => `/student/complaint-tracking?id=${encodeURIComponent(id)}`,
      notifLink: ['/student/complaint-tracking', 'Open complaint tracker'],
      help: `<div class="sidebar-help"><h3><i class="fa-solid fa-shield-halved"></i> Urgent safety issue?</h3><p>For fire, injury or immediate danger, call Campus Security first.</p><a href="tel:+922134567107"><i class="fa-solid fa-phone"></i> 021-3456-7107</a></div>`,
      sections: [
        {
          label: 'Overview', items: [
            { id: 'dashboard', label: 'Dashboard', icon: 'fa-gauge-high', href: '/student/dashboard' },
            { id: 'report-problem', label: 'Report a Problem', icon: 'fa-circle-plus', href: '/student/report-problem' },
            { id: 'ai-analysis', label: 'AI Analysis', icon: 'fa-wand-magic-sparkles', href: '/student/ai-analysis' },
            { id: 'complaint-tracking', label: 'Track Complaints', icon: 'fa-route', href: '/student/complaint-tracking' },
            { id: 'feedback-history', label: 'Feedback & History', icon: 'fa-clock-rotate-left', href: '/student/feedback-history' }
          ]
        },
        {
          label: 'Account', items: [
            { id: 'profile', label: 'Profile', icon: 'fa-user', href: '/student/profile' },
            { id: 'logout', label: 'Logout', icon: 'fa-arrow-right-from-bracket', href: '/admin/login', action: 'logout' }
          ]
        }
      ]
    },
    admin: {
      portal: 'Admin Console',
      home: '/student/dashboard',
      roleLabel: () => 'Administrator',
      searchPlaceholder: 'Search complaints by ID or title…',
      searchHref: '/admin/complaints',
      notifHref: id => `/admin/complaints?id=${encodeURIComponent(id)}`,
      notifLink: ['/admin/complaints', 'Go to complaint management'],
      help: `<div class="sidebar-help"><h3><i class="fa-solid fa-flask"></i> Sample AI mode</h3><p>AI results are frontend samples until the Flask service is connected.</p><a href="ai-management.html#chroma">View AI setup <i class="fa-solid fa-arrow-right"></i></a></div>`,
      sections: [
        {
          label: 'Operations', items: [
            { id: 'dashboard', label: 'Dashboard', icon: 'fa-gauge-high', href: '/student/dashboard' },
            { id: 'students', label: 'Students', icon: 'fa-user-graduate', href: '/admin/students' },
            { id: 'complaints', label: 'Complaints', icon: 'fa-clipboard-list', href: '/admin/complaints' },
            { id: 'departments', label: 'Departments', icon: 'fa-building', href: '/admin/departments' }
          ]
        },
        {
          label: 'Intelligence', items: [
            { id: 'ai-management', label: 'AI Management', icon: 'fa-brain', href: 'ai-management.html' },
            { id: 'analytics', label: 'Reports & Analytics', icon: 'fa-chart-pie', href: '/admin/analytics' }
          ]
        },
        {
          label: 'Account', items: [
            { id: 'profile', label: 'Profile', icon: 'fa-user-shield', href: '/student/profile' },
            { id: 'logout', label: 'Logout', icon: 'fa-arrow-right-from-bracket', href: '/admin/login', action: 'logout' }
          ]
        }
      ]
    }
  };

  const NOTIF_STYLE = {
    'under-review': ['violet', 'fa-magnifying-glass'], 'assigned': ['blue', 'fa-user-check'],
    'in-progress': ['amber', 'fa-screwdriver-wrench'], 'resolved': ['green', 'fa-circle-check'],
    'critical': ['red', 'fa-circle-exclamation'], 'submitted': ['blue', 'fa-inbox']
  };

  function renderSidebar(layout, page, session) {
    const cfg = NAV[layout];
    const counts = Api.navCounts(session);
    const nav = cfg.sections.map(section => `<p class="nav-section">${section.label}</p>` + section.items.map(item => {
      const active = item.id === page;
      const badge = counts[item.id] ? `<span class="nav-badge">${counts[item.id]}</span>` : '';
      return `<a class="nav-item${active ? ' is-active' : ''}" href="${item.href}"${active ? ' aria-current="page"' : ''}${item.action ? ` data-action="${item.action}"` : ''} title="${item.label}"><i class="fa-solid ${item.icon}"></i><span>${item.label}</span>${badge}</a>`;
    }).join('')).join('');
    return `
      <div class="sidebar-brand">
        <a class="brand" href="${cfg.home}"><span class="brand-mark"><i class="fa-solid fa-building-columns"></i></span><span class="brand-text"><strong>SmartCampus</strong><small>${cfg.portal}</small></span></a>
        <button type="button" class="sidebar-close" data-sidebar-close aria-label="Close navigation"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <nav class="sidebar-nav" aria-label="${cfg.portal} navigation">${nav}</nav>
      <div class="sidebar-footer">
        ${cfg.help}
        <a class="sidebar-user" href="/student/profile">${avatar(session.name, 'sm')}<span class="sidebar-user-info"><strong data-user-name>${esc(session.name)}</strong><small>${esc(cfg.roleLabel(session))}</small></span></a>
      </div>`;
  }

  function renderTopbar(layout, page, session) {
    const cfg = NAV[layout];
    const item = cfg.sections.flatMap(s => s.items).find(i => i.id === page);
    const title = item ? item.label : document.title.split('·')[0].trim();
    return `
      <button type="button" class="icon-btn" data-sidebar-toggle aria-label="Toggle navigation"><i class="fa-solid fa-bars"></i></button>
      <div class="topbar-title"><span class="crumb">${cfg.portal}</span><i class="fa-solid fa-chevron-right"></i><span class="crumb-current">${esc(title)}</span></div>
      <form class="topbar-search" role="search" data-topbar-search>
        <i class="fa-solid fa-magnifying-glass"></i>
        <input type="search" name="q" placeholder="${cfg.searchPlaceholder}" aria-label="${cfg.searchPlaceholder}" autocomplete="off">
        <kbd>/</kbd>
      </form>
      <div class="topbar-actions">
        <div class="dropdown">
          <button type="button" class="icon-btn" data-bs-toggle="dropdown" data-bs-auto-close="outside" aria-expanded="false" aria-label="Notifications">
            <i class="fa-regular fa-bell"></i><span class="dot-indicator" data-notif-count hidden></span>
          </button>
          <div class="dropdown-menu dropdown-menu-end notif-menu">
            <div class="notif-head"><h3>Notifications</h3><button type="button" class="btn btn-link btn-sm p-0" data-notif-read>Mark all as read</button></div>
            <div class="notif-list" data-notif-list><div class="p-3"><div class="skeleton skeleton-line mb-2"></div><div class="skeleton skeleton-line w-75"></div></div></div>
            <div class="notif-foot"><a href="${cfg.notifLink[0]}">${cfg.notifLink[1]}</a></div>
          </div>
        </div>
        <div class="dropdown">
          <button type="button" class="user-trigger" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Account menu">
            ${avatar(session.name, 'sm')}
            <span class="user-trigger-text"><strong data-user-name>${esc(session.name)}</strong><small>${esc(cfg.roleLabel(session))}</small></span>
            <i class="fa-solid fa-chevron-down"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end user-menu">
            <li class="dropdown-header">Signed in as<strong>${esc(session.email)}</strong></li>
            <li><a class="dropdown-item" href="/student/profile"><i class="fa-regular fa-user"></i>Profile</a></li>
            <li><a class="dropdown-item" href="${layout === 'student' ? '/student/report-problem' : '/admin/complaints'}"><i class="fa-solid ${layout === 'student' ? 'fa-circle-plus' : 'fa-clipboard-list'}"></i>${layout === 'student' ? 'Report a problem' : 'Manage complaints'}</a></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item text-danger" href="/admin/login" data-action="logout"><i class="fa-solid fa-arrow-right-from-bracket"></i>Log out</a></li>
          </ul>
        </div>
      </div>`;
  }

  async function loadNotifications(layout, session) {
    const list = $('[data-notif-list]');
    const counter = $('[data-notif-count]');
    if (!list) return;
    const items = await Api.notifications.list(session);
    const unread = items.filter(n => n.unread).length;
    counter.hidden = unread === 0;
    counter.textContent = unread > 9 ? '9+' : String(unread);
    list.innerHTML = items.length
      ? items.map(n => {
        const [tone, icon] = NOTIF_STYLE[n.status] || ['blue', 'fa-bell'];
        return `<a class="notif-item${n.unread ? ' is-unread' : ''}" href="${NAV[layout].notifHref(n.id)}">
            <span class="notif-icon tone-${tone}"><i class="fa-solid ${icon}"></i></span>
            <span class="notif-body"><span class="notif-title">${esc(n.title)}</span><span class="notif-text">${esc(n.text)}</span><span class="notif-time">${timeAgo(n.at)}</span></span>
          </a>`;
      }).join('')
      : emptyState({ icon: 'fa-bell-slash', title: 'You are all caught up', text: 'New complaint updates will appear here.' });
  }

  function bindChrome(layout, session) {
    const shell = $('.app-shell');
    const desktop = () => window.matchMedia('(min-width: 992px)').matches;
    if (Api.store.get('ui.sidebarCollapsed', false)) shell.classList.add('is-collapsed');

    let backdrop = $('.sidebar-backdrop');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'sidebar-backdrop';
      shell.appendChild(backdrop);
    }
    const close = () => shell.classList.remove('sidebar-open');

    $$('[data-sidebar-toggle]').forEach(btn => btn.addEventListener('click', () => {
      if (desktop()) Api.store.set('ui.sidebarCollapsed', shell.classList.toggle('is-collapsed'));
      else shell.classList.toggle('sidebar-open');
    }));
    $$('[data-sidebar-close]').forEach(btn => btn.addEventListener('click', close));
    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });

    const search = $('[data-topbar-search]');
    search.addEventListener('submit', e => {
      e.preventDefault();
      const q = search.q.value.trim();
      window.location.href = NAV[layout].searchHref + (q ? `?q=${encodeURIComponent(q)}` : '');
    });
    document.addEventListener('keydown', e => {
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName);
      if (e.key === '/' && !typing && search.offsetParent) { e.preventDefault(); search.q.focus(); }
    });

    $('[data-notif-read]').addEventListener('click', async () => {
      await Api.notifications.markAllRead(session.role);
      loadNotifications(layout, session);
    });
  }

  /* ---------------- Global delegated listeners ---------------- */
  document.addEventListener('click', async e => {
    const logout = e.target.closest('[data-action="logout"]');
    if (logout) {
      e.preventDefault();
      const ok = await confirm({
        title: 'Log out of SmartCampus?', message: 'You will need to sign in again to access your dashboard.',
        confirmText: 'Log out', variant: 'danger', icon: 'fa-arrow-right-from-bracket'
      });
      if (ok) { Api.auth.logout(); window.location.href = logout.getAttribute('href'); }
      return;
    }
    const toggle = e.target.closest('[data-toggle-password]');
    if (toggle) {
      const input = document.getElementById(toggle.dataset.togglePassword);
      if (!input) return;
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      toggle.innerHTML = `<i class="fa-regular ${show ? 'fa-eye-slash' : 'fa-eye'}"></i>`;
      toggle.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
    }
  });

  /* ---------------- Boot ---------------- */
  function boot(pages) {
    const { layout, page } = document.body.dataset;
    const session = Api.auth.current();

    if (layout === 'student' || layout === 'admin') {
      if (!session || session.role !== layout) {
        window.location.replace(
          layout === 'admin' ? '/admin/login' : '/student/login'
        );
        return;
      } const shell = $('.app-shell');
      shell.classList.add('is-booting');
      $('#sidebar').innerHTML = renderSidebar(layout, page, session);
      $('#topbar').innerHTML = renderTopbar(layout, page, session);
      bindChrome(layout, session);
      loadNotifications(layout, session);
      requestAnimationFrame(() => requestAnimationFrame(() => shell.classList.remove('is-booting')));
    }

    const init = pages[page];
    if (typeof init === 'function') {
      Promise.resolve()
        .then(() => init(session))
        .catch(err => {
          console.error(err);
          toast(err.message || 'Something went wrong while loading this page.', 'error', 'Unable to load data');
        });
    }
  }

  /* Updates the visible user name after a profile edit */
  const refreshUserName = name => $$('[data-user-name]').forEach(el => { el.textContent = name; });

  global.UI = {
    $, $$, esc, category, status, priority, impact, formatDate, timeAgo, formatDuration, initials, avatar, greeting,
    statusBadge, priorityBadge, categoryChip, accountBadge, stars, emptyState, loadingRow, hydrate, animateCount,
    stepper, timeline, toast, modal, confirm, setLoading, paginate, renderPagination, createTable, matches,
    fillSelect, debounce, getParam, setParam, downloadCSV, forgotPasswordDialog, bindLogin, bindAccountSettings,
    refreshUserName, STATUS_TONE
  };
  global.App = { boot, NAV };
})(window);
