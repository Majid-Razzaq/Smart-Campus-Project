/**
 * SmartCampus — Frontend service layer
 * ------------------------------------------------------------------
 * Pages read and write data ONLY through `Api`. Every method returns a
 * Promise, so each one can later be swapped for a real HTTP call
 * (fetch / axios) without touching page code.
 *
 * Search for "INTEGRATION:" to find the planned Laravel / Flask endpoints.
 *
 * localStorage is used only to keep demo interactions between page loads.
 * It is NOT a replacement for the Oracle 19c database.
 */
(function (global) {
  'use strict';

  const DEMO_VERSION = '2026.11.1';
  const NS = 'smartcampus.';
  const SESSION_KEY = NS + 'session';
  const memory = {};
  const ref = MockData.reference;

  /* ---------------- Demo persistence ---------------- */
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

  /* Session: localStorage when "Remember me" is ticked, otherwise sessionStorage.
     INTEGRATION: Laravel session cookie / Sanctum token replaces this object. */
  const Session = {
    get() {
      try {
        const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
        if (raw) return JSON.parse(raw);
      } catch (e) { /* ignore */ }
      return memory.__session || null;
    },
    set(data, remember) {
      const value = { ...data, remember: !!remember };
      memory.__session = value;
      this.clearStorage();
      try { (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(value)); } catch (e) { /* ignore */ }
    },
    update(patch) {
      const current = this.get();
      if (current) this.set({ ...current, ...patch }, current.remember);
    },
    clearStorage() {
      try { localStorage.removeItem(SESSION_KEY); sessionStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    },
    clear() { delete memory.__session; this.clearStorage(); }
  };

  /* ---------------- Helpers ---------------- */
  const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const respond = (data, ms = 250) => new Promise(resolve => setTimeout(() => resolve(clone(data)), ms));
  const reject = (message, ms = 300) => new Promise((_, fail) => setTimeout(() => fail(new Error(message)), ms));
  const nowISO = () => new Date().toISOString();
  const all = key => Store.get(key, []);
  const save = (key, value) => Store.set(key, value);
  const withoutPassword = ({ password, ...rest }) => rest;
  const round2 = n => Math.round(n * 100) / 100;
  const byNewest = (a, b) => b.createdAt.localeCompare(a.createdAt);
  const indexBy = list => list.reduce((map, item) => { map[item.id] = item; return map; }, {});
  const statusLabel = id => (ref.statuses.find(s => s.id === id) || { label: id }).label;
  const categoryName = id => (ref.categories.find(c => c.id === id) || { name: id }).name;
  const hoursBetween = (a, b) => (new Date(b) - new Date(a)) / 36e5;

  function seed(force = false) {
    if (!force && Store.get('version') === DEMO_VERSION && Array.isArray(Store.get('complaints'))) return;
    const data = MockData.buildSeed(new Date());
    ['students', 'departments', 'complaints', 'admin'].forEach(key => save(key, data[key]));
    save('activity', []);
    Store.remove('notifRead.student');
    Store.remove('notifRead.admin');
    save('version', DEMO_VERSION);
  }
  seed();

  /* Joins names onto complaints, mirroring what a Laravel API Resource would return. */
  function enrich(list) {
    const depts = indexBy(all('departments'));
    const students = indexBy(all('students'));
    return list.map(c => ({
      ...c,
      studentName: students[c.studentId] ? students[c.studentId].name : 'Former student',
      departmentName: c.department && depts[c.department] ? depts[c.department].name : 'Not assigned',
      aiDepartmentName: c.aiDepartment && depts[c.aiDepartment] ? depts[c.aiDepartment].name : 'Not mapped'
    }));
  }

  function logActivity(entry) {
    const list = all('activity');
    list.unshift({ at: nowISO(), ...entry });
    save('activity', list.slice(0, 50));
  }

  /* ==================================================================
     SAMPLE AI ENGINE (browser placeholder)
     Simple keyword scoring + bag-of-words cosine similarity, used ONLY
     to make the demo coherent. Production replaces it with:
       • Sentence Transformers embeddings  • ChromaDB similarity search
       • Scikit-learn classifier           (served by Python Flask)
     ================================================================== */
  const AI = (() => {
    const PRIORITIES = ['low', 'medium', 'high', 'critical'];
    const STOP = new Set('the and for are was were been with from that this have has had not but its into out our your their there they them also very only just than then when what which while who will would should could can cannot about after before during since still near over under more most some any each every few other same such both all again here how why where students student please'.split(' '));
    const stem = w => (w.length <= 3 ? w : w.replace(/(ing|ed)$/, '').replace(/([^s])s$/, '$1'));
    const tokenize = text => String(text || '').toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/)
      .filter(w => w.length > 2 && !STOP.has(w)).map(raw => ({ raw, stem: stem(raw) }));

    const DICT = {
      it: 'wifi wi-fi internet network lms portal projector hdmi vga computer login dns router printer multimedia signal connect disconnect laptop software online campusnet email',
      electrical: 'light tube bulb switch switchboard socket outlet power spark wiring wire electric electrical voltage fan ups generator breaker choke charge',
      maintenance: 'door lock ceiling tile wall paint window repair conditioner roof crack hinge stair renovation cooling',
      lab: 'lab laboratory oscilloscope microscope fume hood equipment instrument chemical experiment probe calibrat apparatus multimeter lens objective',
      furniture: 'chair desk table bench whiteboard board cupboard shelf seat armrest furniture wobbly',
      plumbing: 'water leak leakage tap pipe sink drain cooler washroom toilet flush drip dripping blocked flood',
      cleaning: 'clean cleaned dirty garbage trash bin dust dusty smell hygiene soap sweep waste mess overflow debris',
      security: 'security guard cctv camera theft stolen unidentified stranger emergency exit harass unsafe gate intruder',
      other: 'notice seating schedule request suggestion dog stray timing hours'
    };
    const KEYWORDS = Object.fromEntries(Object.entries(DICT).map(([k, v]) => [k, new Set(v.split(' ').map(stem))]));
    const URGENT = ['spark', 'fire', 'smoke', 'burn', 'fume', 'shock', 'flood', 'injur', 'unsafe', 'stolen', 'theft', 'intruder', 'unidentified', 'emergency', 'danger', 'risk', 'slipp', 'gas'];

    function analyze(input, departments) {
      const toks = tokenize(`${input.title} ${input.description}`);
      const matched = {};
      const scores = {};
      Object.entries(KEYWORDS).forEach(([cat, words]) => {
        matched[cat] = [...new Set(toks.filter(t => words.has(t.stem)).map(t => t.raw))];
        scores[cat] = matched[cat].length + (cat === input.category ? 1.5 : 0);
      });
      const ranked = Object.entries(scores).sort((a, b) => b[1] - a[1]);
      const [top, topScore] = ranked[0];
      const category = topScore > 0 ? top : (input.category || 'other');
      const total = ranked.reduce((sum, [, v]) => sum + v, 0);
      const confidence = Math.min(0.97, round2(0.55 + 0.32 * (topScore / (total + 1)) + Math.min(0.1, (matched[category] || []).length * 0.025)));
      const urgent = [...new Set(toks.filter(t => URGENT.some(u => t.raw.startsWith(u))).map(t => t.raw))];

      let level = { individual: 0, group: 1, safety: 2 }[input.impact] ?? 0;
      if (urgent.length) level = input.impact === 'safety' ? 3 : Math.max(level + 1, 2);
      else if (level === 0 && toks.some(t => /^(exam|lecture|quiz|class)/.test(t.raw))) level = 1;

      return {
        category,
        priority: PRIORITIES[Math.min(level, 3)],
        department: MockData.deptForCategory(departments, category),
        confidence,
        keywords: matched[category] || [],
        matched,
        urgent,
        scores
      };
    }

    const vector = toks => toks.reduce((m, t) => m.set(t.stem, (m.get(t.stem) || 0) + 1), new Map());
    function cosine(a, b) {
      let dot = 0; let na = 0; let nb = 0;
      a.forEach((v, k) => { na += v * v; if (b.has(k)) dot += v * b.get(k); });
      b.forEach(v => { nb += v * v; });
      return na && nb ? dot / Math.sqrt(na * nb) : 0;
    }

    function similar(text, list, { limit = 3, excludeId = null } = {}) {
      const query = vector(tokenize(text));
      const seen = new Set();
      return list
        .filter(c => c.id !== excludeId)
        .map(c => ({ complaint: c, score: cosine(query, vector(tokenize(`${c.title} ${c.description}`))) }))
        .filter(r => r.score > 0.12)
        .sort((a, b) => b.score - a.score)
        .filter(r => (seen.has(r.complaint.title) ? false : seen.add(r.complaint.title)))
        .slice(0, limit)
        .map(r => ({ complaint: r.complaint, score: round2(r.score) }));
    }

    function explain(c, similarList, departments) {
      const live = analyze(c, departments);
      const words = live.matched[c.aiCategory] || [];
      const cat = categoryName(c.aiCategory);
      const impact = (ref.impacts.find(i => i.id === c.impact) || { label: 'Not specified' }).label;
      const dept = departments.find(d => d.id === c.aiDepartment);
      const reasons = [
        words.length
          ? `Found ${words.length} term${words.length > 1 ? 's' : ''} commonly used in ${cat} reports.`
          : "No strong keywords found; the category relies on the student's selection and similar reports."
      ];
      if (c.studentCategory && c.studentCategory !== c.aiCategory) {
        reasons.push(`The student selected “${categoryName(c.studentCategory)}”, but the wording matches “${cat}” more closely.`);
      }
      reasons.push(live.urgent.length
        ? `Safety-related wording (${live.urgent.slice(0, 3).join(', ')}) raised the recommended priority.`
        : `No safety-related wording detected, so priority mainly follows the reported impact (“${impact}”).`);
      reasons.push(similarList.length
        ? `${similarList.length} similar past complaint${similarList.length > 1 ? 's' : ''} found; the closest is ${Math.round(similarList[0].score * 100)}% similar.`
        : 'No closely matching past complaints were found.');
      reasons.push(dept
        ? `${cat} complaints are routed to ${dept.name} in the current category mapping.`
        : `${cat} is not mapped to any department yet. An administrator must assign it manually.`);

      // Probability-style breakdown: predicted category + two runners-up
      const others = Object.entries(live.scores).filter(([k]) => k !== c.aiCategory).sort((a, b) => b[1] - a[1]).slice(0, 2);
      const rest = 1 - c.confidence;
      const sum = others.reduce((s, [, v]) => s + v, 0);
      const distribution = [{ category: c.aiCategory, value: c.confidence }].concat(
        others.map(([k, v], i) => ({ category: k, value: round2(sum ? rest * (v / sum) : rest * (i === 0 ? 0.6 : 0.4)) }))
      );
      return { keywords: words, urgent: live.urgent, reasons, distribution };
    }

    return { analyze, similar, explain };
  })();

  /* ==================================================================
     PUBLIC API
     ================================================================== */
  const Api = {
    store: Store,

    resetDemo() {
      seed(true);
      const session = Session.get();
      if (session && session.role === 'student' && !all('students').some(s => s.id === session.userId)) Session.clear();
      return respond(true, 500);
    },

    /* Synchronous counts for sidebar badges */
    navCounts(session) {
      const list = all('complaints');
      if (session.role === 'student') {
        return { 'complaint-tracking': list.filter(c => c.studentId === session.userId && c.status !== 'resolved').length };
      }
      return {
        complaints: list.filter(c => c.status === 'submitted').length,
        'ai-management': list.filter(c => !c.aiReviewed).length
      };
    },

    auth: {
      current: () => Session.get(),

      login({ role, identifier, password, remember }) {
        // INTEGRATION: POST /login (Laravel) → session cookie + user payload
        const id = String(identifier || '').trim().toLowerCase();
        if (role === 'admin') {
          const admin = Store.get('admin');
          if (!admin || admin.email.toLowerCase() !== id || admin.password !== password) return reject('Incorrect email or password.');
          const session = { role: 'admin', userId: admin.id, name: admin.name, email: admin.email };
          Session.set(session, remember);
          return respond(session, 500);
        }
        const student = all('students').find(s => s.email.toLowerCase() === id || s.id.toLowerCase() === id);
        if (!student || student.password !== password) return reject('Incorrect student ID/email or password.');
        if (student.status !== 'active') return reject('This account is deactivated. Please contact the Student Affairs office.');
        const session = { role: 'student', userId: student.id, name: student.name, email: student.email };
        Session.set(session, remember);
        return respond(session, 500);
      },

      register(data) {
        // INTEGRATION: POST /register (Laravel validation + hashed password)
        const students = all('students');
        const email = data.email.trim().toLowerCase();
        const id = data.studentId.trim().toUpperCase();
        if (students.some(s => s.email.toLowerCase() === email)) return reject('An account with this university email already exists.');
        if (students.some(s => s.id.toUpperCase() === id)) return reject('This student ID is already registered.');
        const student = {
          id, name: data.name.trim(), email, phone: '', department: data.department,
          semester: Number(data.semester), status: 'active', registeredAt: nowISO(), password: data.password
        };
        students.push(student);
        save('students', students);
        return respond(withoutPassword(student), 700);
      },

      requestPasswordReset(email) {
        // INTEGRATION: POST /forgot-password (Laravel password broker)
        return respond({ email }, 600);
      },

      logout() {
        // INTEGRATION: POST /logout
        Session.clear();
      },

      profile(session) {
        // INTEGRATION: GET /api/profile
        if (session.role === 'admin') return respond(withoutPassword(Store.get('admin')));
        const student = all('students').find(s => s.id === session.userId);
        return student ? respond(withoutPassword(student)) : reject('Student record not found.');
      },

      updateProfile(session, data) {
        // INTEGRATION: PUT /api/profile
        if (session.role === 'admin') {
          const admin = Store.get('admin');
          Object.assign(admin, { name: data.name.trim(), email: data.email.trim(), phone: (data.phone || '').trim() });
          Store.set('admin', admin);
          Session.update({ name: admin.name, email: admin.email });
          return respond(withoutPassword(admin), 400);
        }
        const students = all('students');
        const student = students.find(s => s.id === session.userId);
        if (!student) return reject('Student record not found.');
        Object.assign(student, { name: data.name.trim(), phone: (data.phone || '').trim(), department: data.department, semester: Number(data.semester) });
        save('students', students);
        Session.update({ name: student.name });
        return respond(withoutPassword(student), 400);
      },

      changePassword(session, current, next) {
        // INTEGRATION: PUT /api/profile/password
        if (session.role === 'admin') {
          const admin = Store.get('admin');
          if (admin.password !== current) return reject('Your current password is incorrect.');
          admin.password = next;
          Store.set('admin', admin);
          return respond(true, 500);
        }
        const students = all('students');
        const student = students.find(s => s.id === session.userId);
        if (!student || student.password !== current) return reject('Your current password is incorrect.');
        student.password = next;
        save('students', students);
        return respond(true, 500);
      }
    },

    students: {
      list() {
        // INTEGRATION: GET /api/admin/students
        return respond(all('students').map(withoutPassword).sort((a, b) => b.registeredAt.localeCompare(a.registeredAt)));
      },
      get(id) {
        const student = all('students').find(s => s.id === id);
        return student ? respond(withoutPassword(student)) : reject('Student not found.');
      },
      create(data) {
        // INTEGRATION: POST /api/admin/students
        const students = all('students');
        const id = data.id.trim().toUpperCase();
        const email = data.email.trim().toLowerCase();
        if (students.some(s => s.id.toUpperCase() === id)) return reject('A student with this ID already exists.');
        if (students.some(s => s.email.toLowerCase() === email)) return reject('This email is already used by another student.');
        const student = {
          id, email, name: data.name.trim(), phone: (data.phone || '').trim(), department: data.department,
          semester: Number(data.semester), status: data.status || 'active', registeredAt: nowISO(), password: 'Student@123'
        };
        students.push(student);
        save('students', students);
        logActivity({ actor: 'Administrator', action: `added student ${student.name} (${student.id})`, icon: 'fa-user-plus', tone: 'blue' });
        return respond(withoutPassword(student), 500);
      },
      update(id, data) {
        // INTEGRATION: PUT /api/admin/students/{id}
        const students = all('students');
        const student = students.find(s => s.id === id);
        if (!student) return reject('Student not found.');
        const email = data.email.trim().toLowerCase();
        if (students.some(s => s.id !== id && s.email.toLowerCase() === email)) return reject('This email is already used by another student.');
        Object.assign(student, { name: data.name.trim(), email, phone: (data.phone || '').trim(), department: data.department, semester: Number(data.semester), status: data.status });
        save('students', students);
        logActivity({ actor: 'Administrator', action: `updated the profile of ${student.name}`, icon: 'fa-user-pen', tone: 'slate' });
        return respond(withoutPassword(student), 500);
      },
      setStatus(id, status) {
        // INTEGRATION: PATCH /api/admin/students/{id}/status
        const students = all('students');
        const student = students.find(s => s.id === id);
        if (!student) return reject('Student not found.');
        student.status = status;
        save('students', students);
        logActivity({ actor: 'Administrator', action: `${status === 'active' ? 'activated' : 'deactivated'} the account of ${student.name}`, icon: status === 'active' ? 'fa-user-check' : 'fa-user-slash', tone: status === 'active' ? 'green' : 'red' });
        return respond(withoutPassword(student), 400);
      }
    },

    complaints: {
      list(filter = {}) {
        // INTEGRATION: GET /api/complaints (students) · GET /api/admin/complaints (admins)
        let list = all('complaints');
        if (filter.studentId) list = list.filter(c => c.studentId === filter.studentId);
        return respond(enrich(list).sort(byNewest), filter.studentId ? 250 : 350);
      },
      get(id) {
        const complaint = all('complaints').find(c => c.id === id);
        return complaint ? respond(enrich([complaint])[0]) : reject('Complaint not found.');
      },
      create(payload, session) {
        // INTEGRATION: POST /api/complaints (multipart; image stored by Laravel)
        // Laravel then calls Flask: POST /ai/analyze → { category, priority, department, confidence }
        const list = all('complaints');
        const prediction = AI.analyze(payload, all('departments'));
        const at = nowISO();
        const next = list.reduce((max, c) => Math.max(max, Number(c.id.split('-')[1]) || 0), 1000) + 1;
        const complaint = {
          id: `CMP-${next}`,
          title: payload.title.trim(),
          description: payload.description.trim(),
          category: payload.category,
          studentCategory: payload.category,
          priority: prediction.priority,
          impact: payload.impact,
          campus: payload.campus,
          building: payload.building,
          room: payload.room.trim(),
          studentId: session.userId,
          status: 'submitted',
          department: null,
          aiCategory: prediction.category,
          aiPriority: prediction.priority,
          aiDepartment: prediction.department,
          confidence: prediction.confidence,
          aiReviewed: false,
          createdAt: at,
          updatedAt: at,
          resolvedAt: null,
          resolution: '',
          timeline: [{ status: 'submitted', at, by: session.name, note: 'Complaint submitted through the student portal.' }],
          notes: [],
          feedback: null,
          attachment: payload.attachment || null
        };
        list.unshift(complaint);
        save('complaints', list);
        return respond(enrich([complaint])[0], 900);
      },
      update(id, changes, actorName) {
        // INTEGRATION: PATCH /api/admin/complaints/{id}
        const list = all('complaints');
        const c = list.find(x => x.id === id);
        if (!c) return reject('Complaint not found.');
        const at = nowISO();
        const depts = indexBy(all('departments'));
        const edited = [];

        ['category', 'priority', 'department'].forEach(field => {
          if (changes[field] !== undefined && (changes[field] || null) !== c[field]) {
            c[field] = changes[field] || null;
            edited.push(field);
          }
        });
        c.aiReviewed = true;

        const deptName = c.department && depts[c.department] ? depts[c.department].name : 'the responsible department';
        if (changes.status && changes.status !== c.status) {
          const defaults = {
            'submitted': 'Complaint re-opened by the complaint desk.',
            'under-review': 'Complaint is being reviewed by the complaint desk.',
            'assigned': `Complaint assigned to ${deptName}.`,
            'in-progress': `${deptName} has started work on this complaint.`,
            'resolved': 'Complaint marked as resolved.'
          };
          c.status = changes.status;
          c.timeline.push({ status: c.status, at, by: actorName, note: (changes.update || '').trim() || defaults[c.status] });
          c.resolvedAt = c.status === 'resolved' ? at : null;
          if (c.status !== 'resolved') c.resolution = '';
        } else if ((changes.update || '').trim()) {
          c.timeline.push({ status: c.status, at, by: actorName, note: changes.update.trim() });
        } else if (edited.length) {
          logActivity({ actor: actorName, action: `updated ${edited.join(', ')} of ${c.id}`, icon: 'fa-pen-to-square', tone: 'slate' });
        }

        if (c.status === 'resolved' && changes.resolution !== undefined && changes.resolution.trim()) c.resolution = changes.resolution.trim();
        if ((changes.note || '').trim()) c.notes.push({ text: changes.note.trim(), by: actorName, at });
        c.updatedAt = at;
        save('complaints', list);
        return respond(enrich([c])[0], 450);
      },
      addFeedback(id, { rating, comment }, studentId) {
        // INTEGRATION: POST /api/complaints/{id}/feedback
        const list = all('complaints');
        const c = list.find(x => x.id === id);
        if (!c || c.studentId !== studentId) return reject('Complaint not found.');
        if (c.status !== 'resolved') return reject('Feedback can only be given for resolved complaints.');
        if (c.feedback) return reject('Feedback has already been submitted for this complaint.');
        c.feedback = { rating: Number(rating), comment: comment.trim(), at: nowISO() };
        save('complaints', list);
        return respond(enrich([c])[0], 500);
      }
    },

    departments: {
      list() {
        // INTEGRATION: GET /api/admin/departments (with aggregate counts)
        const complaints = all('complaints');
        return respond(all('departments').map(d => {
          const mine = complaints.filter(c => c.department === d.id);
          const resolved = mine.filter(c => c.status === 'resolved');
          const hours = resolved.map(c => hoursBetween(c.createdAt, c.resolvedAt));
          return {
            ...d,
            assigned: mine.length,
            resolved: resolved.length,
            open: mine.length - resolved.length,
            avgHours: hours.length ? hours.reduce((a, b) => a + b, 0) / hours.length : 0
          };
        }));
      },
      save(data) {
        // INTEGRATION: POST /api/admin/departments · PUT /api/admin/departments/{id}
        const list = all('departments');
        const code = data.code.trim().toUpperCase();
        const name = data.name.trim();
        if (list.some(d => d.id !== data.id && d.code === code)) return reject(`Department code ${code} is already in use.`);
        if (list.some(d => d.id !== data.id && d.name.toLowerCase() === name.toLowerCase())) return reject('A department with this name already exists.');
        // A category can only be routed to one department
        list.forEach(d => { if (d.id !== data.id) d.categories = d.categories.filter(c => !data.categories.includes(c)); });
        const fields = {
          name, code, description: data.description.trim(), categories: data.categories, head: data.head.trim(),
          email: data.email.trim(), phone: data.phone.trim(), location: (data.location || '').trim(), status: data.status
        };
        let dept = list.find(d => d.id === data.id);
        if (dept) {
          Object.assign(dept, fields);
        } else {
          const next = list.reduce((max, d) => Math.max(max, Number(d.id.split('-')[1]) || 0), 0) + 1;
          dept = { id: `DEP-${String(next).padStart(2, '0')}`, ...fields };
          list.push(dept);
        }
        save('departments', list);
        logActivity({ actor: 'Administrator', action: `${data.id ? 'updated' : 'created'} department ${dept.name}`, icon: 'fa-building', tone: 'blue' });
        return respond(dept, 500);
      },
      setStatus(id, status) {
        // INTEGRATION: PATCH /api/admin/departments/{id}/status
        const list = all('departments');
        const dept = list.find(d => d.id === id);
        if (!dept) return reject('Department not found.');
        dept.status = status;
        save('departments', list);
        logActivity({ actor: 'Administrator', action: `${status === 'active' ? 'activated' : 'deactivated'} department ${dept.name}`, icon: 'fa-building', tone: status === 'active' ? 'green' : 'red' });
        return respond(dept, 400);
      }
    },

    ai: {
      analysisFor(id) {
        // INTEGRATION: GET /api/complaints/{id}/analysis (Laravel proxies the Flask AI service)
        const list = enrich(all('complaints'));
        const c = list.find(x => x.id === id);
        if (!c) return reject('Complaint not found.');
        const similar = AI.similar(`${c.title} ${c.description}`, list, { limit: 3, excludeId: c.id });
        return respond({ complaint: c, similar, ...AI.explain(c, similar, all('departments')) }, 650);
      },
      similar(text, limit = 5) {
        // INTEGRATION: POST /ai/similar → ChromaDB query (cosine distance on embeddings)
        return respond(AI.similar(text, enrich(all('complaints')), { limit }), 700);
      },
      review(id, category, actorName) {
        // INTEGRATION: POST /api/admin/ai/predictions/{id}/review (stored as training feedback)
        const list = all('complaints');
        const c = list.find(x => x.id === id);
        if (!c) return reject('Complaint not found.');
        c.category = category;
        c.aiReviewed = true;
        c.updatedAt = nowISO();
        save('complaints', list);
        const correct = category === c.aiCategory;
        logActivity({ actor: actorName, action: correct ? `confirmed the AI prediction for ${c.id}` : `corrected the AI category of ${c.id} to ${categoryName(category)}`, icon: 'fa-wand-magic-sparkles', tone: correct ? 'green' : 'amber' });
        return respond(enrich([c])[0], 400);
      },
      saveMapping(mapping) {
        // INTEGRATION: PUT /api/admin/category-mapping
        const list = all('departments');
        list.forEach(d => { d.categories = Object.keys(mapping).filter(cat => mapping[cat] === d.id); });
        save('departments', list);
        logActivity({ actor: 'Administrator', action: 'updated the category → department mapping', icon: 'fa-sitemap', tone: 'violet' });
        return respond(list, 500);
      }
    },

    notifications: {
      list(session) {
        // INTEGRATION: GET /api/notifications
        const readAt = Store.get(`notifRead.${session.role}`, '1970-01-01T00:00:00.000Z');
        const complaints = all('complaints');
        let items;
        if (session.role === 'student') {
          items = complaints.filter(c => c.studentId === session.userId).flatMap(c =>
            c.timeline.filter(t => t.status !== 'submitted').map(t => ({
              id: c.id, at: t.at, status: t.status,
              title: `${c.id} is now ${statusLabel(t.status)}`,
              text: c.title
            })));
        } else {
          items = complaints
            .filter(c => c.status === 'submitted' || (c.priority === 'critical' && c.status !== 'resolved'))
            .map(c => ({
              id: c.id, at: c.createdAt, status: c.priority === 'critical' ? 'critical' : 'submitted',
              title: c.priority === 'critical' ? `Critical: ${c.id}` : `New complaint ${c.id}`,
              text: c.title
            }));
        }
        items = items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8).map(n => ({ ...n, unread: n.at > readAt }));
        return respond(items, 200);
      },
      markAllRead(role) {
        // INTEGRATION: POST /api/notifications/read-all
        Store.set(`notifRead.${role}`, nowISO());
        return respond(true, 150);
      }
    },

    activity: {
      recent(limit = 8) {
        // INTEGRATION: GET /api/admin/activity
        const depts = indexBy(all('departments'));
        const verbs = {
          'under-review': ['started reviewing', 'fa-magnifying-glass', 'violet'],
          'assigned': ['assigned', 'fa-user-check', 'blue'],
          'in-progress': ['started work on', 'fa-screwdriver-wrench', 'amber'],
          'resolved': ['resolved', 'fa-circle-check', 'green']
        };
        const derived = all('complaints').flatMap(c => c.timeline.filter(t => verbs[t.status]).map(t => {
          const [verb, icon, tone] = verbs[t.status];
          const target = t.status === 'assigned' && c.department && depts[c.department] ? `${c.id} to ${depts[c.department].name}` : c.id;
          return { at: t.at, actor: t.by, action: `${verb} ${target}`, icon, tone };
        }));
        return respond(all('activity').concat(derived).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit), 250);
      }
    }
  };

  global.Api = Api;
})(window);
