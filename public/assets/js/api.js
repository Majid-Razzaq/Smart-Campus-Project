/**
 * SmartCampus — Frontend service layer (Laravel edition)
 * ------------------------------------------------------------------
 * Same public surface as the prototype's mock Api, now backed by the
 * Laravel backend. Pages (student.js / admin.js / main.js) are unchanged:
 * they still read and write data ONLY through `Api`.
 *
 * - Session & nav badge counts arrive server-side in #boot-data
 *   (resources/views/partials/boot.blade.php) and are read synchronously.
 * - Every request carries the CSRF token and the session cookie.
 * - localStorage keeps UI-only preferences (sidebar state, remembered ID).
 */
(function (global) {
  'use strict';

  const NS = 'smartcampus.';
  const memory = {};

  /* ---------------- UI preference storage (client-side only) ---------------- */
  const Store = {
    get(key, fallback = null) {
      try {
        const raw = localStorage.getItem(NS + key);
        if (raw !== null) return JSON.parse(raw);
      } catch (e) { /* storage disabled – use memory */ }
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    },
    set(key, value) {
      memory[key] = value;
      try { localStorage.setItem(NS + key, JSON.stringify(value)); } catch (e) { /* quota / privacy mode */ }
    },
    remove(key) {
      delete memory[key];
      try { localStorage.removeItem(NS + key); } catch (e) { /* ignore */ }
    }
  };

  /* ---------------- Server boot data (session, nav counts, base URL) ---------------- */
  const bootEl = document.getElementById('boot-data');
  const boot = (() => {
    try { return bootEl ? JSON.parse(bootEl.textContent) : {}; } catch (e) { return {}; }
  })();
  const BASE = (boot.base || '').replace(/\/$/, '');
  const csrf = () => {
    const meta = document.querySelector('meta[name="csrf-token"]');
    return meta ? meta.content : '';
  };

  /* ---------------- HTTP helpers ---------------- */
  async function request(method, path, body) {
    let response;
    try {
      response = await fetch(BASE + path, {
        method,
        credentials: 'same-origin',
        headers: {
          'Accept': 'application/json',
          'X-CSRF-TOKEN': csrf(),
          'X-Requested-With': 'XMLHttpRequest',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {})
        },
        body: body !== undefined ? JSON.stringify(body) : undefined
      });
    } catch (e) {
      throw new Error('Could not reach the server. Check your connection and try again.');
    }

    if (response.status === 401 || response.status === 419) {
      // Session expired: send the user back to the right login page.
      window.location.href = BASE + (window.location.pathname.includes('/admin/') ? '/admin/login' : '/student/login');
      throw new Error('Your session has expired. Please sign in again.');
    }

    let payload = null;
    try { payload = await response.json(); } catch (e) { /* empty body */ }

    if (!response.ok) {
      throw new Error((payload && payload.message) || 'Something went wrong. Please try again.');
    }
    return payload;
  }

  const get = path => request('GET', path);
  const post = (path, body) => request('POST', path, body);
  const put = (path, body) => request('PUT', path, body);
  const patch = (path, body) => request('PATCH', path, body);

  /* ==================================================================
     PUBLIC API — same shape as the prototype's mock service layer
     ================================================================== */
  const Api = {
    store: Store,

    resetDemo() {
      return post('/api/demo/reset');
    },

    /* Synchronous counts for sidebar badges (computed server-side per page load) */
    navCounts() {
      return boot.navCounts || {};
    },

    auth: {
      current: () => boot.session || null,

      login({ role, identifier, password, remember }) {
        return post(role === 'admin' ? '/admin/login' : '/student/login', { identifier, password, remember: !!remember });
      },

      register(data) {
        return post('/student/register', data);
      },

      requestPasswordReset(email) {
        return post('/forgot-password', { email });
      },

      logout() {
        // keepalive lets the request finish while the browser navigates away
        fetch(BASE + '/logout', {
          method: 'POST',
          credentials: 'same-origin',
          keepalive: true,
          headers: { 'X-CSRF-TOKEN': csrf(), 'Accept': 'application/json' }
        }).catch(() => { /* navigating away */ });
      },

      profile() {
        return get('/api/profile');
      },

      updateProfile(session, data) {
        return put('/api/profile', data);
      },

      changePassword(session, current, next) {
        return put('/api/profile/password', { currentPassword: current, newPassword: next });
      }
    },

    students: {
      list() {
        return get('/api/admin/students');
      },
      create(data) {
        return post('/api/admin/students', data);
      },
      update(id, data) {
        return put(`/api/admin/students/${encodeURIComponent(id)}`, data);
      },
      setStatus(id, status) {
        return patch(`/api/admin/students/${encodeURIComponent(id)}/status`, { status });
      }
    },

    complaints: {
      list(filter = {}) {
        const admin = boot.session && boot.session.role === 'admin';
        return get(admin ? '/api/admin/complaints' : '/api/complaints');
      },
      get(id) {
        return get(`/api/complaints/${encodeURIComponent(id)}`);
      },
      create(payload) {
        return post('/api/complaints', payload);
      },
      update(id, changes) {
        return patch(`/api/admin/complaints/${encodeURIComponent(id)}`, changes);
      },
      addFeedback(id, { rating, comment }) {
        return post(`/api/complaints/${encodeURIComponent(id)}/feedback`, { rating, comment });
      }
    },

    departments: {
      list() {
        return get('/api/admin/departments');
      },
      save(data) {
        return data.id
          ? put(`/api/admin/departments/${encodeURIComponent(data.id)}`, data)
          : post('/api/admin/departments', data);
      },
      setStatus(id, status) {
        return patch(`/api/admin/departments/${encodeURIComponent(id)}/status`, { status });
      }
    },

    ai: {
      analysisFor(id) {
        return get(`/api/complaints/${encodeURIComponent(id)}/analysis`);
      },
      similar(text, limit = 5) {
        return post('/api/admin/ai/similar', { text, limit });
      },
      review(id, category) {
        return post(`/api/admin/ai/predictions/${encodeURIComponent(id)}/review`, { category });
      },
      saveMapping(mapping) {
        return put('/api/admin/category-mapping', { mapping });
      }
    },

    notifications: {
      list() {
        return get('/api/notifications');
      },
      markAllRead() {
        return post('/api/notifications/read-all');
      }
    },

    activity: {
      recent(limit = 8) {
        return get(`/api/admin/activity?limit=${limit}`);
      }
    }
  };

  global.Api = Api;
})(window);
