/**
 * SmartCampus — Form validation & form enhancements
 * ------------------------------------------------------------------
 * Rules are declared in HTML so Laravel Blade templates can keep them:
 *   required · minlength · maxlength · min · max        (native attributes)
 *   data-rule="email | uniEmail | studentId | identifier | password | phone | name | image"
 *   data-match="password"          value must equal another field
 *   data-differs="currentPassword" value must differ from another field
 *   data-label="Email"             friendly field name used in messages
 *   data-msg-required / data-msg   custom messages
 *   data-max-mb="5"                size limit for data-rule="image"
 *
 * Enhancements:
 *   <textarea id="x" data-counter maxlength="1000"> + <span data-counter-for="x">
 *   <div data-strength-for="passwordId">   password strength meter
 *
 * Usage:   Validation.attach(form, async (data, submitButton, form) => { … })
 * Laravel: Validation.applyServerErrors(form, response.errors) maps a 422
 *          response ({ field_name: ['message'] }) onto the same field UI.
 *
 * Hidden inputs updated by script (e.g. the star rating) should dispatch
 * a `change` event so live validation picks up the new value.
 */
(function (global) {
  'use strict';

  const DOMAIN = MockData.reference.university.domain;
  const SKIP_TYPES = ['button', 'submit', 'reset', 'image'];
  const states = new WeakMap();

  const PATTERNS = {
    email: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
    studentId: /^(FA|SP)\d{2}-[A-Z]{2,5}-\d{3}$/i,
    phone: /^\+?\d[\d\s-]{7,16}\d$/,
    name: /^[A-Za-z][A-Za-z\s.'-]{1,79}$/
  };

  /* ---------------- Password strength ---------------- */
  function strength(value) {
    const v = String(value || '');
    const checks = {
      length: v.length >= 8,
      cases: /[a-z]/.test(v) && /[A-Z]/.test(v),
      number: /\d/.test(v),
      symbol: /[^A-Za-z0-9\s]/.test(v)
    };
    const score = v ? Object.values(checks).filter(Boolean).length : 0;
    let hint = 'Use 8+ characters with upper- and lower-case letters and a number.';
    if (v) {
      if (!checks.length) hint = `${8 - v.length} more character${8 - v.length === 1 ? '' : 's'} needed.`;
      else if (!checks.cases) hint = 'Add both upper- and lower-case letters.';
      else if (!checks.number) hint = 'Add at least one number.';
      else if (!checks.symbol) hint = 'Add a symbol (e.g. @ or #) for extra strength.';
      else hint = 'Great — this is a strong password.';
    }
    return {
      score,
      label: v ? ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][score] : '',
      hint,
      valid: checks.length && checks.cases && checks.number
    };
  }

  /* ---------------- Rule library ---------------- */
  const RULES = {
    email: v => PATTERNS.email.test(v) || 'Enter a valid email address.',
    uniEmail: v => (PATTERNS.email.test(v) && v.toLowerCase().endsWith(`@${DOMAIN}`)) || `Use your university email address ending in @${DOMAIN}.`,
    studentId: v => PATTERNS.studentId.test(v) || 'Use the format FA24-BSCS-112 (session-programme-roll number).',
    identifier: v => PATTERNS.email.test(v) || PATTERNS.studentId.test(v) || 'Enter your university email or student ID, e.g. FA24-BSCS-112.',
    password: v => strength(v).valid || 'Use at least 8 characters with upper- and lower-case letters and a number.',
    phone: v => PATTERNS.phone.test(v) || 'Enter a valid phone number, e.g. +92 300 1234567.',
    name: v => PATTERNS.name.test(v) || 'Use letters, spaces, dots, apostrophes and hyphens only.'
  };

  /* ---------------- Field helpers ---------------- */
  const isEmpty = v => v === '' || v === false || v == null || (Array.isArray(v) && v.length === 0);
  const article = word => (/^[aeiou]/i.test(word) ? 'an' : 'a');
  const isField = el => el instanceof Element && el.matches('input, select, textarea') && !!el.name && !SKIP_TYPES.includes(el.type);
  const holderOf = field => field.closest('.form-field') || field.parentElement;
  const isGroupType = field => field.type === 'radio' || field.type === 'checkbox';

  function groupOf(field) {
    const named = field.form && field.name ? field.form.elements.namedItem(field.name) : null;
    if (named && typeof named.length === 'number' && !named.tagName) return Array.from(named);
    return [field];
  }

  function fieldByName(form, name) {
    const named = form.elements.namedItem(name);
    if (!named) return null;
    return typeof named.length === 'number' && !named.tagName ? named[0] : named;
  }

  function valueOf(field) {
    if (field.type === 'checkbox') {
      const group = groupOf(field);
      return group.length > 1 ? group.filter(f => f.checked).map(f => f.value) : field.checked;
    }
    if (field.type === 'radio') {
      const checked = groupOf(field).find(f => f.checked);
      return checked ? checked.value : '';
    }
    if (field.type === 'file') return Array.from(field.files || []);
    if (field.tagName === 'SELECT' && field.multiple) return Array.from(field.selectedOptions).map(o => o.value);
    return field.type === 'password' ? field.value : field.value.trim();
  }

  function labelOf(field) {
    if (field.dataset.label) return field.dataset.label;
    const holder = field.closest('.form-field');
    const grouped = field.type === 'radio' || (field.type === 'checkbox' && groupOf(field).length > 1);
    let label = !grouped && field.id ? document.querySelector(`label[for="${CSS.escape(field.id)}"]`) : null;
    if (!label && holder) label = holder.querySelector('.form-label, legend');
    if (!label) return 'This field';
    const copy = label.cloneNode(true);
    copy.querySelectorAll('.req, .optional, .form-hint, i').forEach(n => n.remove());
    return copy.textContent.replace(/[*:]/g, '').replace(/\s+/g, ' ').trim() || 'This field';
  }

  function skipped(field) {
    return field.disabled ||
      field.closest('[hidden], [data-novalidate]') !== null ||
      (field.type === 'hidden' && !field.required && !field.dataset.rule);
  }

  /* Returns an error message, or '' when the field is valid */
  function check(field) {
    const value = valueOf(field);
    const label = labelOf(field);
    const isChoice = field.tagName === 'SELECT' || field.type === 'radio' || field.type === 'hidden';

    if (field.required && isEmpty(value)) {
      if (field.dataset.msgRequired) return field.dataset.msgRequired;
      if (field.type === 'checkbox') {
        return Array.isArray(value) ? `Select at least one option for ${label.toLowerCase()}.` : 'Please tick this box to continue.';
      }
      if (field.type === 'file') return `Please attach ${article(label)} ${label.toLowerCase()}.`;
      if (isChoice) return `Please select ${article(label)} ${label.toLowerCase()}.`;
      return `${label} is required.`;
    }
    if (isEmpty(value)) return '';

    if (typeof value === 'string') {
      const min = Number(field.getAttribute('minlength')) || 0;
      const max = Number(field.getAttribute('maxlength')) || 0;
      if (min && value.length < min) return `${label} must be at least ${min} characters (currently ${value.length}).`;
      if (max && value.length > max) return `${label} must be ${max} characters or fewer.`;

      if (field.type === 'number') {
        const n = Number(value);
        const lo = field.min !== '' ? Number(field.min) : null;
        const hi = field.max !== '' ? Number(field.max) : null;
        if (Number.isNaN(n)) return `${label} must be a number.`;
        if (lo !== null && hi !== null && (n < lo || n > hi)) return `${label} must be between ${lo} and ${hi}.`;
        if (lo !== null && n < lo) return `${label} must be at least ${lo}.`;
        if (hi !== null && n > hi) return `${label} must be ${hi} or less.`;
      }
    }

    const rules = (field.dataset.rule || '').split(/\s+/).filter(Boolean);
    for (const rule of rules) {
      if (rule === 'image') {
        const file = value[0];
        const maxMb = Number(field.dataset.maxMb) || 5;
        if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return 'Upload a JPG, PNG or WebP image.';
        if (file.size > maxMb * 1048576) return `Image must be ${maxMb} MB or smaller (this file is ${(file.size / 1048576).toFixed(1)} MB).`;
      } else if (RULES[rule]) {
        const result = RULES[rule](String(value));
        if (result !== true) return field.dataset.msg || result;
      }
    }

    const form = field.form;
    if (form && field.dataset.match) {
      const other = form.elements.namedItem(field.dataset.match);
      if (other && value !== other.value) return field.dataset.msgMatch || 'Passwords do not match.';
    }
    if (form && field.dataset.differs) {
      const other = form.elements.namedItem(field.dataset.differs);
      if (other && other.value && value === other.value) return field.dataset.msgDiffers || 'Choose a value different from your current one.';
    }
    return '';
  }

  /* ---------------- Error UI ---------------- */
  const errorId = field => `${(field.form && field.form.id) || 'form'}-${isGroupType(field) ? field.name : (field.id || field.name)}-error`;

  function describe(field, id, add) {
    const ids = new Set((field.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean));
    if (add) ids.add(id); else ids.delete(id);
    if (ids.size) field.setAttribute('aria-describedby', [...ids].join(' '));
    else field.removeAttribute('aria-describedby');
  }

  function setFieldError(field, message) {
    const holder = holderOf(field);
    const id = errorId(field);
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.className = 'field-error';
      el.id = id;
      holder.appendChild(el);
    }
    if (!el.lastElementChild || el.lastElementChild.textContent !== message) {
      el.innerHTML = '<i class="fa-solid fa-circle-exclamation" aria-hidden="true"></i><span></span>';
      el.lastElementChild.textContent = message;
    }
    holder.classList.add('has-error');
    groupOf(field).forEach(f => {
      f.classList.add('is-invalid');
      f.setAttribute('aria-invalid', 'true');
      describe(f, id, true);
    });
  }

  function clearFieldError(field) {
    const id = errorId(field);
    const el = document.getElementById(id);
    if (el) el.remove();
    const holder = holderOf(field);
    if (holder && !holder.querySelector('.field-error')) holder.classList.remove('has-error');
    groupOf(field).forEach(f => {
      f.classList.remove('is-invalid');
      f.removeAttribute('aria-invalid');
      describe(f, id, false);
    });
  }

  function validateField(field) {
    if (!isField(field)) return true;
    if (skipped(field)) { clearFieldError(field); return true; }
    const message = check(field);
    if (message) setFieldError(field, message); else clearFieldError(field);
    return !message;
  }

  /* One entry per field; radio/checkbox groups count once */
  function fieldsOf(form) {
    const seen = new Set();
    return Array.from(form.elements).filter(el => {
      if (!isField(el)) return false;
      const key = isGroupType(el) ? `group:${el.name}` : el;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  function validateForm(form) {
    let first = null;
    fieldsOf(form).forEach(field => { if (!validateField(field) && !first) first = field; });
    return { valid: !first, first };
  }

  /* Serialises the form into a plain object (checkbox groups → arrays, single checkbox → boolean) */
  function collect(form) {
    const data = {};
    fieldsOf(form).forEach(field => {
      if (field.disabled) return;
      const value = valueOf(field);
      data[field.name] = field.type === 'file' ? (value[0] || null) : value;
    });
    return data;
  }

  function focusField(field) {
    if (!field) return;
    const holder = holderOf(field);
    const target = field.type === 'hidden' || field.offsetParent === null
      ? holder.querySelector('button, [tabindex]:not([tabindex="-1"]), input:not([type="hidden"]), select, textarea') || field
      : field;
    holder.scrollIntoView({ behavior: 'smooth', block: 'center' });
    try { target.focus({ preventScroll: true }); } catch (e) { /* element not focusable */ }
  }

  /* Form-level message box. type: 'error' | 'success' | 'info' | 'warning' | null (hide) */
  function alert(form, type, message = '') {
    if (!form) return;
    let box = form.querySelector('[data-form-alert]');
    if (!type) {
      if (box) { box.hidden = true; box.innerHTML = ''; }
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.setAttribute('data-form-alert', '');
      form.prepend(box);
    }
    const icons = { error: 'fa-circle-exclamation', success: 'fa-circle-check', info: 'fa-circle-info', warning: 'fa-triangle-exclamation' };
    box.className = `form-alert is-${type}`;
    box.setAttribute('role', type === 'error' ? 'alert' : 'status');
    box.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}" aria-hidden="true"></i><div></div>`;
    box.lastElementChild.textContent = message;
    box.hidden = false;
    if (box.getBoundingClientRect().top < 0) box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function reset(form) {
    if (!form) return;
    form.querySelectorAll('.field-error').forEach(el => el.remove());
    form.querySelectorAll('.has-error').forEach(el => el.classList.remove('has-error'));
    form.querySelectorAll('.is-invalid').forEach(el => { el.classList.remove('is-invalid'); el.removeAttribute('aria-invalid'); });
    form.querySelectorAll('[aria-describedby]').forEach(el => {
      const ids = el.getAttribute('aria-describedby').split(/\s+/).filter(id => id && !id.endsWith('-error'));
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' ')); else el.removeAttribute('aria-describedby');
    });
    alert(form, null);
    const state = states.get(form);
    if (state) { state.submitted = false; state.touched = new WeakSet(); }
    form.querySelectorAll('[data-counter], [data-strength-source]').forEach(el => el.dispatchEvent(new CustomEvent('sc:refresh')));
  }

  /* Accepts Laravel's 422 `errors` object; snake_case names map to camelCase inputs */
  function applyServerErrors(form, errors = {}) {
    const unmatched = [];
    let first = null;
    Object.entries(errors).forEach(([name, messages]) => {
      const message = Array.isArray(messages) ? messages[0] : String(messages);
      const camel = name.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
      const field = fieldByName(form, name) || fieldByName(form, camel);
      if (field) { setFieldError(field, message); first = first || field; } else unmatched.push(message);
    });
    if (unmatched.length) alert(form, 'error', unmatched.join(' '));
    focusField(first);
  }

  /* ---------------- Enhancements: counters & strength meters ---------------- */
  function bindCounter(field) {
    if (field.dataset.counterReady) return;
    const out = document.querySelector(`[data-counter-for="${field.id}"]`);
    if (!out) return;
    field.dataset.counterReady = 'true';
    const max = Number(field.getAttribute('maxlength')) || 0;
    const min = Number(field.getAttribute('minlength')) || 0;
    const update = () => {
      const len = field.value.length;
      let text = max ? `${len} / ${max}` : String(len);
      if (min && len > 0 && len < min) text = `${min - len} more character${min - len === 1 ? '' : 's'} needed · ${text}`;
      out.textContent = text;
      out.classList.toggle('is-near', !!max && len >= max * 0.9 && len < max);
      out.classList.toggle('is-limit', !!max && len >= max);
    };
    field.addEventListener('input', update);
    field.addEventListener('sc:refresh', update);
    update();
  }

  function bindStrength(meter) {
    const field = document.getElementById(meter.dataset.strengthFor);
    if (!field || meter.dataset.strengthReady) return;
    meter.dataset.strengthReady = 'true';
    field.dataset.strengthSource = 'true';
    meter.classList.add('strength');
    meter.innerHTML = '<div class="strength-bar" aria-hidden="true"><span></span><span></span><span></span><span></span></div><div class="strength-meta"><span data-strength-hint></span><strong data-strength-label></strong></div>';
    const hint = meter.querySelector('[data-strength-hint]');
    const label = meter.querySelector('[data-strength-label]');
    const update = () => {
      const s = strength(field.value);
      meter.dataset.score = String(s.score);
      hint.textContent = s.hint;
      label.textContent = s.label;
    };
    field.addEventListener('input', update);
    field.addEventListener('sc:refresh', update);
    update();
  }

  function enhance(root = document) {
    root.querySelectorAll('[data-counter]').forEach(bindCounter);
    root.querySelectorAll('[data-strength-for]').forEach(bindStrength);
  }

  /* ---------------- Attach ---------------- */
  function attach(form, onSubmit, options = {}) {
    if (!form || states.has(form)) return form;
    form.noValidate = true;
    const state = { submitted: false, busy: false, touched: new WeakSet() };
    states.set(form, state);
    enhance(form);

    const dependants = field => form.querySelectorAll(`[data-match="${field.name}"], [data-differs="${field.name}"]`);

    // Validate on leaving a field (only once the user has typed something)
    form.addEventListener('focusout', e => {
      const field = e.target;
      if (!isField(field) || isGroupType(field)) return;
      if (state.submitted || !isEmpty(valueOf(field))) {
        state.touched.add(field);
        validateField(field);
      }
    });

    // Live re-validation after the first touch / submit attempt
    const live = e => {
      const field = e.target;
      if (!isField(field)) return;
      const immediate = e.type === 'change' && (field.tagName === 'SELECT' || ['radio', 'checkbox', 'file', 'hidden'].includes(field.type));
      if (immediate || state.submitted || state.touched.has(field) || field.classList.contains('is-invalid')) validateField(field);
      dependants(field).forEach(dep => { if (dep.value) validateField(dep); });
    };
    form.addEventListener('input', live);
    form.addEventListener('change', live);
    form.addEventListener('reset', () => setTimeout(() => reset(form)));

    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (state.busy) return;
      state.submitted = true;
      alert(form, null);

      let { valid, first } = validateForm(form);
      const data = collect(form);

      if (valid && typeof options.validate === 'function') {
        const extra = options.validate(data, form) || {};
        Object.entries(extra).forEach(([name, message]) => {
          const field = fieldByName(form, name);
          if (!message || !field) return;
          setFieldError(field, message);
          valid = false;
          first = first || field;
        });
      }

      if (!valid) {
        const count = form.querySelectorAll('.field-error').length;
        if (count >= 3) alert(form, 'error', `Please correct the ${count} highlighted fields before continuing.`);
        focusField(first);
        return;
      }

      const button = e.submitter ||
        form.querySelector('[type="submit"]') ||
        (form.id ? document.querySelector(`[type="submit"][form="${form.id}"]`) : null);

      state.busy = true;
      try {
        await onSubmit(data, button, form);
      } catch (err) {
        console.error(err);
        alert(form, 'error', err && err.message ? err.message : 'Something went wrong. Please try again.');
        if (button && global.UI) global.UI.setLoading(button, false);
      } finally {
        state.busy = false;
      }
    });

    return form;
  }

  global.Validation = Object.freeze({
    attach, validateField, validateForm, collect, alert, reset,
    setFieldError, clearFieldError, applyServerErrors, enhance, strength,
    rules: RULES, patterns: PATTERNS
  });
})(window);
