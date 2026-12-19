/**
 * SmartCampus — Reference lists & sample data (frontend phase only)
 * ------------------------------------------------------------------
 * `reference`  : lookup lists (categories, statuses, campuses…). In
 *                production Laravel serves these from Oracle lookup tables.
 * `buildSeed()`: generates deterministic demo records so dashboards look
 *                realistic. It is NOT a database and is replaced by real
 *                API responses during backend integration (see api.js).
 */
(function (global) {
  'use strict';

  const reference = {
    university: { name: 'Northbridge University', domain: 'uni.edu.pk' },
    categories: [
      { id: 'it', name: 'IT & Networking', icon: 'fa-wifi', color: '#2563EB' },
      { id: 'electrical', name: 'Electrical', icon: 'fa-bolt', color: '#D97706' },
      { id: 'maintenance', name: 'Maintenance', icon: 'fa-screwdriver-wrench', color: '#475569' },
      { id: 'lab', name: 'Laboratory Equipment', icon: 'fa-flask', color: '#7C3AED' },
      { id: 'furniture', name: 'Furniture', icon: 'fa-chair', color: '#A16207' },
      { id: 'plumbing', name: 'Plumbing & Water', icon: 'fa-faucet-drip', color: '#0891B2' },
      { id: 'cleaning', name: 'Cleaning', icon: 'fa-broom', color: '#16A34A' },
      { id: 'security', name: 'Security', icon: 'fa-shield-halved', color: '#DC2626' },
      { id: 'other', name: 'Other', icon: 'fa-circle-question', color: '#94A3B8' }
    ],
    statuses: [
      { id: 'submitted', label: 'Submitted', icon: 'fa-paper-plane' },
      { id: 'under-review', label: 'Under Review', icon: 'fa-magnifying-glass' },
      { id: 'assigned', label: 'Assigned', icon: 'fa-user-check' },
      { id: 'in-progress', label: 'In Progress', icon: 'fa-screwdriver-wrench' },
      { id: 'resolved', label: 'Resolved', icon: 'fa-circle-check' }
    ],
    priorities: [
      { id: 'critical', label: 'Critical', weight: 4 },
      { id: 'high', label: 'High', weight: 3 },
      { id: 'medium', label: 'Medium', weight: 2 },
      { id: 'low', label: 'Low', weight: 1 }
    ],
    impacts: [
      { id: 'individual', label: 'Only me', description: 'Inconvenient, but I can continue my work.', icon: 'fa-user' },
      { id: 'group', label: 'A class or group', description: 'Disrupts a lecture, lab session or several students.', icon: 'fa-users' },
      { id: 'safety', label: 'Safety risk / whole building', description: 'Possible injury, fire, flooding or a security threat.', icon: 'fa-triangle-exclamation' }
    ],
    campuses: [
      { id: 'main', name: 'Main Campus', buildings: ['Academic Block A', 'Academic Block B', 'Engineering Block', 'Central Library', 'Student Center'] },
      { id: 'city', name: 'City Campus', buildings: ['Business School', 'Media Sciences Block', 'Administration Block'] },
      { id: 'residence', name: 'Hostels & Residences', buildings: ['Boys Hostel 1', 'Girls Hostel 1', 'Cafeteria Complex'] }
    ],
    programs: [
      { name: 'Computer Science', code: 'BSCS' },
      { name: 'Software Engineering', code: 'BSSE' },
      { name: 'Electrical Engineering', code: 'BSEE' },
      { name: 'Business Administration', code: 'BBA' },
      { name: 'Mathematics', code: 'BSMT' },
      { name: 'Media Sciences', code: 'BSMS' }
    ],
    semesters: [1, 2, 3, 4, 5, 6, 7, 8]
  };

  const DEPARTMENTS = [
    { id: 'DEP-01', code: 'ITS', name: 'IT Services', description: 'Campus network, Wi-Fi, LMS access, computer labs and classroom multimedia.', categories: ['it'], head: 'Engr. Faisal Mehmood', email: 'itservices@uni.edu.pk', phone: '+92 21 3456 7101', location: 'Administration Block, Room 12', status: 'active' },
    { id: 'DEP-02', code: 'EMD', name: 'Electrical & Maintenance', description: 'Electrical faults, lighting, air conditioning and general building repairs.', categories: ['electrical', 'maintenance'], head: 'Mr. Tariq Javed', email: 'maintenance@uni.edu.pk', phone: '+92 21 3456 7102', location: 'Workshop Building', status: 'active' },
    { id: 'DEP-03', code: 'LAB', name: 'Laboratory Services', description: 'Calibration, repair and safety of laboratory instruments and fume hoods.', categories: ['lab'], head: 'Dr. Saima Noor', email: 'labs@uni.edu.pk', phone: '+92 21 3456 7103', location: 'Engineering Block, Ground Floor', status: 'active' },
    { id: 'DEP-04', code: 'EST', name: 'Estate & Furniture', description: 'Classroom furniture, whiteboards, fixtures and space allocation.', categories: ['furniture'], head: 'Mr. Naveed Akhtar', email: 'estate@uni.edu.pk', phone: '+92 21 3456 7104', location: 'Administration Block, Room 4', status: 'active' },
    { id: 'DEP-05', code: 'WSN', name: 'Water & Sanitation', description: 'Plumbing, water coolers, leakages and washroom fittings.', categories: ['plumbing'], head: 'Mr. Rashid Latif', email: 'water@uni.edu.pk', phone: '+92 21 3456 7105', location: 'Utility Building', status: 'active' },
    { id: 'DEP-06', code: 'HSK', name: 'Housekeeping', description: 'Cleaning schedules, waste collection and hygiene supplies.', categories: ['cleaning'], head: 'Ms. Shazia Parveen', email: 'housekeeping@uni.edu.pk', phone: '+92 21 3456 7106', location: 'Student Center, Basement', status: 'active' },
    { id: 'DEP-07', code: 'SEC', name: 'Campus Security', description: 'Guards, CCTV, access control and emergency response.', categories: ['security'], head: 'Maj. (R) Asif Iqbal', email: 'security@uni.edu.pk', phone: '+92 21 3456 7107', location: 'Main Gate Office', status: 'active' },
    { id: 'DEP-08', code: 'SAF', name: 'Student Affairs', description: 'General requests, notices and issues outside other departments.', categories: ['other'], head: 'Dr. Rubina Kazmi', email: 'studentaffairs@uni.edu.pk', phone: '+92 21 3456 7108', location: 'Student Center, First Floor', status: 'active' }
  ];

  /* [title, description, base priority, resolution summary] */
  const TEMPLATES = {
    it: [
      ['Wi-Fi disconnects every few minutes in Library', 'The CampusNet Wi-Fi on the second floor of the library drops every 5–10 minutes, making it impossible to download course material or submit online quizzes.', 'high', 'Faulty access point on the second floor replaced and channel congestion reduced. Signal tested across the reading area.'],
      ['Projector not displaying in Room B-204', 'The ceiling projector turns on but shows "No Signal" for both HDMI and VGA inputs. Two lectures this week were delivered without slides.', 'high', 'HDMI switcher replaced and projector firmware updated. Tested with the lecture-room PC and a laptop.'],
      ['Lab PCs unable to access LMS portal', 'Around 15 computers in Computer Lab 3 cannot open the LMS portal; the browser shows a DNS error while other websites load normally.', 'medium', 'Lab network settings pointed to the correct DNS servers. All PCs can now reach the LMS portal.']
    ],
    electrical: [
      ['Sparking switchboard near lab entrance', 'The switchboard beside the entrance of Electronics Lab 2 produces sparks when the light switch is used. There is a burning smell around it.', 'critical', 'Burnt switchboard replaced with a new insulated unit and wiring checked by the duty electrician.'],
      ['Tube lights not working in Classroom A-108', 'Four of the six tube lights in A-108 have stopped working and the room is too dark for evening classes.', 'medium', 'Four tube lights and one choke replaced. Lighting verified before the evening session.'],
      ['Power outlets dead in Study Hall', 'None of the wall sockets on the left side of the study hall supply power, so students cannot charge laptops.', 'low', 'Tripped breaker reset and a loose neutral wire fixed. All sockets tested.']
    ],
    maintenance: [
      ['Broken door lock in Classroom B-112', 'The door lock of B-112 is jammed and the door cannot be closed during lectures, causing noise from the corridor.', 'medium', 'Lock cylinder replaced and door hinges lubricated.'],
      ['Ceiling tiles falling in corridor', 'Two ceiling tiles near the first-floor stairs have fallen and others look loose. This is a risk for students walking below.', 'high', 'Area cordoned off, damaged tiles replaced and the support grid tightened.'],
      ['Air conditioner leaking and not cooling', 'The split air conditioner in the seminar room leaks water onto the floor and blows warm air even at the lowest setting.', 'medium', 'Drain pipe unclogged and refrigerant refilled. Cooling restored.']
    ],
    lab: [
      ['Oscilloscope giving faulty readings', 'Two digital oscilloscopes in the Electronics Lab show unstable waveforms even with calibrated probes, affecting graded lab experiments.', 'high', 'Both oscilloscopes recalibrated and one faulty probe set replaced.'],
      ['Fume hood exhaust not working in Chemistry Lab', 'The exhaust fan of fume hood 3 is not running, so chemical fumes stay inside the lab during experiments.', 'critical', 'Exhaust motor replaced and airflow certified by the lab safety officer.'],
      ['Microscopes missing objective lenses', 'Three microscopes in the Biology Lab are missing their 40x objective lenses, so students have to share equipment.', 'medium', 'New objective lenses procured and installed on all three microscopes.']
    ],
    furniture: [
      ['Broken chairs in Lecture Hall 2', 'At least eight chairs in Lecture Hall 2 have broken armrests or loose legs. Students are standing during long lectures.', 'medium', 'Eight chairs repaired and three replaced from the central store.'],
      ['Damaged whiteboard in Room A-210', 'The whiteboard surface is cracked and markers no longer erase properly, making the board difficult to read.', 'low', 'Whiteboard replaced with a new glass board.'],
      ['Wobbly desks in Computer Lab 1', 'Several desks in Computer Lab 1 are unstable and monitors shake while typing.', 'low', 'Desk legs levelled and loose screws tightened across the lab.']
    ],
    plumbing: [
      ['Water leakage from washroom ceiling', 'Water is dripping continuously from the ceiling of the ground-floor washroom and the floor stays wet and slippery.', 'high', 'Leaking pipe joint above the washroom replaced and the ceiling patched.'],
      ['Water cooler not dispensing cold water', 'The water cooler near the cafeteria only dispenses warm water and the drip tray is overflowing.', 'medium', 'Compressor relay replaced and drip tray drain cleared.'],
      ['Blocked sink in Girls Hostel kitchen', 'The kitchen sink on the second floor is blocked and dirty water has been standing for two days.', 'medium', 'Drain line cleared and grease trap cleaned.']
    ],
    cleaning: [
      ['Washrooms not cleaned in Engineering Block', 'The first-floor washrooms have not been cleaned since yesterday morning; bins are overflowing and there is no soap.', 'medium', 'Washrooms cleaned and the block cleaning roster updated to twice daily.'],
      ['Garbage piling up near cafeteria', 'Garbage bags have been left beside the cafeteria entrance for two days and are attracting stray animals.', 'medium', 'Garbage removed and an extra daily collection added for the cafeteria area.'],
      ['Dusty classroom after renovation', 'Room B-301 is covered in dust and paint debris after renovation work, but classes have already resumed there.', 'low', 'Deep cleaning completed by the housekeeping team.']
    ],
    security: [
      ['Unidentified person in hostel corridor', 'An unidentified person without a student card was seen in the hostel corridor late at night. The entrance guard was not at the post.', 'critical', 'Guard posted at the hostel entrance overnight and visitor register checks enforced.'],
      ['CCTV camera not working at parking area', 'The CCTV camera covering the motorbike parking area has been off for a week, and two helmets were reported stolen.', 'high', 'Camera power adapter replaced and recording verified in the control room.'],
      ['Emergency exit door blocked', 'The emergency exit on the second floor of the Business School is blocked with stacked furniture.', 'high', 'Furniture removed, exit signage restored and floor wardens informed.']
    ],
    other: [
      ['Notice board information outdated', "The notice board outside the Student Center still shows last semester's exam schedule, which is confusing new students.", 'low', 'Notice board updated with the current semester schedule.'],
      ['Request for more seating in library', 'During exam weeks the library runs out of seats by 10 AM; additional seating or extended hours would help.', 'low', 'Forty additional seats arranged in the library annex during exam weeks.'],
      ['Stray dogs near main gate', 'A group of stray dogs gathers near the main gate in the evening and has chased several students.', 'medium', 'Municipal animal control contacted and gate staff briefed.']
    ]
  };

  const CATEGORY_WEIGHTS = { it: 22, electrical: 14, maintenance: 13, lab: 9, furniture: 11, plumbing: 10, cleaning: 9, security: 7, other: 5 };
  const STATUS_ORDER = reference.statuses.map(s => s.id);
  const PRIORITY_ORDER = ['low', 'medium', 'high', 'critical'];
  const RESOLUTION_HOURS = { critical: [2, 14], high: [6, 48], medium: [20, 96], low: [40, 168] };
  const FLOORS = ['Ground Floor', '1st Floor', '2nd Floor', '3rd Floor'];
  const TOTAL_COMPLAINTS = 240;
  const DAY = 864e5;
  const HOUR = 36e5;

  const DESCRIPTION_SUFFIXES = ['', ' It has been like this since Monday.', ' Several classmates have noticed the same issue.', ' This is the second time this month.', ' Please fix it before the mid-term exams.', ' It mostly affects the evening classes.'];
  const PROGRESS_NOTES = ['Technician visited the site and started work.', 'Work started; replacement parts requested from the central store.', 'Team inspected the issue and scheduled repairs outside class hours.'];
  const ADMIN_NOTES = ['Spare part requested from central store; ETA two working days.', 'Verified on site with the lab supervisor.', 'Linked with two similar reports from the same building.', 'Contractor notified; work scheduled outside class hours.'];
  const FEEDBACK_COMMENTS = ['Issue was fixed quickly and the technician explained what went wrong.', 'Resolved, but it took longer than expected.', 'Very responsive team. Thank you!', 'Fixed properly this time. Appreciate the regular updates.', 'Problem solved, although I had to follow up once.'];

  const STUDENT_NAMES = ['Ayesha Khan', 'Hamza Ali', 'Fatima Siddiqui', 'Usman Tariq', 'Zainab Raza', 'Bilal Ahmed', 'Maryam Javed', 'Ali Hassan', 'Hira Shah', 'Saad Qureshi', 'Noor Fatima', 'Ahmed Raza', 'Sana Iqbal', 'Omar Farooq', 'Mahnoor Abbas', 'Danish Malik', 'Iqra Naveed', 'Hassan Mirza', 'Laiba Aslam', 'Fahad Sheikh', 'Amna Butt', 'Taha Rehman', 'Rabia Anwar', 'Zain Ul Abideen'];

  /* The demo student's own complaints: [category, template, status, days ago, rating] */
  const FEATURED = [
    ['it', 0, 'submitted', 1],
    ['plumbing', 0, 'under-review', 3],
    ['furniture', 0, 'assigned', 5],
    ['it', 1, 'in-progress', 8],
    ['electrical', 1, 'resolved', 14],
    ['it', 2, 'resolved', 27, 5],
    ['cleaning', 0, 'resolved', 52]
  ];

  /* Small seeded PRNG so every reset produces the same demo data */
  function mulberry32(seed) {
    return function () {
      seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function deptForCategory(departments, category) {
    const match = departments.find(d => d.categories.includes(category));
    return match ? match.id : null;
  }

  function shiftPriority(priority, step) {
    const index = PRIORITY_ORDER.indexOf(priority) + step;
    return PRIORITY_ORDER[Math.max(0, Math.min(PRIORITY_ORDER.length - 1, index))];
  }

  function impactFor(priority, rand) {
    if (priority === 'critical') return 'safety';
    if (priority === 'high') return 'group';
    if (priority === 'medium') return rand() < 0.5 ? 'group' : 'individual';
    return 'individual';
  }

  function statusForAge(days, rand) {
    const r = rand();
    if (days <= 2) return r < 0.55 ? 'submitted' : 'under-review';
    if (days <= 6) return r < 0.3 ? 'under-review' : r < 0.65 ? 'assigned' : 'in-progress';
    if (days <= 20) return r < 0.2 ? 'assigned' : r < 0.5 ? 'in-progress' : 'resolved';
    return r < 0.93 ? 'resolved' : 'in-progress';
  }

  function buildStudents() {
    return STUDENT_NAMES.map((name, i) => {
      const program = reference.programs[i % reference.programs.length];
      const semester = i === 0 ? 5 : ((i * 3) % 8) + 1;
      const season = semester % 2 === 1 ? 'FA' : 'SP';
      const year = 26 - Math.floor((semester - 1) / 2);
      return {
        id: i === 0 ? 'FA24-BSCS-112' : `${season}${year}-${program.code}-${String(101 + ((i * 37) % 180)).padStart(3, '0')}`,
        name,
        email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@uni.edu.pk`,
        phone: `+92 3${10 + ((i * 7) % 40)} ${1000000 + ((i * 482713) % 8999999)}`,
        department: program.name,
        semester,
        status: [4, 13, 19].includes(i) ? 'inactive' : 'active',
        registeredAt: new Date(2000 + year, season === 'FA' ? 8 : 1, 3 + (i % 20), 10).toISOString(),
        password: 'Student@123' // demo only — Laravel will store hashed passwords
      };
    });
  }

  function roomLabel(category, rand) {
    if (category === 'lab') return `Lab ${1 + Math.floor(rand() * 6)}`;
    const floor = Math.floor(rand() * FLOORS.length);
    const number = String(1 + Math.floor(rand() * 24)).padStart(2, '0');
    return `${FLOORS[floor]} · Room ${floor === 0 ? 'G' : floor}${number}`;
  }

  function timelineEntry(status, ctx) {
    const map = {
      'submitted': [ctx.student.name, 'Complaint submitted through the student portal.'],
      'under-review': ['Complaint Desk', 'Report received and queued for review together with the AI recommendation.'],
      'assigned': [ctx.admin.name, `Category confirmed and complaint assigned to ${ctx.deptName}.`],
      'in-progress': [ctx.deptName, ctx.progressNote],
      'resolved': [ctx.deptName, ctx.resolution]
    };
    return { by: map[status][0], note: map[status][1] };
  }

  function buildSeed(now = new Date()) {
    const rand = mulberry32(20261129);
    const pick = list => list[Math.floor(rand() * list.length)];
    const between = (min, max) => min + rand() * (max - min);
    const departments = JSON.parse(JSON.stringify(DEPARTMENTS));
    const students = buildStudents();
    const admin = { id: 'ADM-001', name: 'Kamran Haider', email: 'admin@uni.edu.pk', phone: '+92 21 3456 7000', role: 'Campus Operations Administrator', password: 'Admin@123' };
    const categoryIds = Object.keys(TEMPLATES);
    const weightSum = categoryIds.reduce((sum, id) => sum + CATEGORY_WEIGHTS[id], 0);
    const weightedCategory = () => {
      let r = rand() * weightSum;
      for (const id of categoryIds) { r -= CATEGORY_WEIGHTS[id]; if (r <= 0) return id; }
      return 'other';
    };
    const deptName = id => (departments.find(d => d.id === id) || { name: 'Unassigned' }).name;

    const complaints = [];
    for (let i = 0; i < TOTAL_COMPLAINTS; i++) {
      const featured = FEATURED[i];
      const category = featured ? featured[0] : weightedCategory();
      const pool = TEMPLATES[category];
      const [title, description, basePriority, resolution] = pool[featured ? featured[1] : Math.floor(rand() * pool.length)];
      const daysAgo = featured ? featured[3] : Math.floor(Math.pow(rand(), 1.3) * 360) + 1;
      const createdAt = new Date(now.getTime() - daysAgo * DAY - between(1, 9) * HOUR);
      const status = featured ? featured[2] : statusForAge(daysAgo, rand);
      const statusIndex = STATUS_ORDER.indexOf(status);
      const student = featured ? students[0] : students[1 + Math.floor(rand() * (students.length - 1))];
      const campus = pick(reference.campuses);
      const priority = !featured && rand() < 0.18 ? shiftPriority(basePriority, rand() < 0.5 ? -1 : 1) : basePriority;
      const aiCorrect = featured ? true : rand() < 0.88;
      const aiCategory = aiCorrect ? category : pick(categoryIds.filter(id => id !== category && id !== 'other'));
      const departmentId = deptForCategory(departments, category);

      const resolvedAt = status === 'resolved'
        ? new Date(Math.min(createdAt.getTime() + between(...RESOLUTION_HOURS[priority]) * HOUR, now.getTime() - HOUR))
        : null;
      const lastUpdate = resolvedAt || (statusIndex === 0
        ? createdAt
        : new Date(createdAt.getTime() + between(0.4, 0.9) * (now.getTime() - createdAt.getTime())));

      const ctx = { student, admin, deptName: deptName(departmentId), progressNote: pick(PROGRESS_NOTES), resolution };
      const timeline = STATUS_ORDER.slice(0, statusIndex + 1).map((s, step) => {
        const at = step === 0 ? createdAt : new Date(createdAt.getTime() + (lastUpdate.getTime() - createdAt.getTime()) * Math.pow(step / statusIndex, 1.4));
        return { status: s, at: at.toISOString(), ...timelineEntry(s, ctx) };
      });

      let feedback = null;
      if (status === 'resolved') {
        const r = rand();
        const rating = featured ? (featured[4] || 0) : (r < 0.55 ? (r < 0.25 ? 5 : r < 0.44 ? 4 : r < 0.51 ? 3 : 2) : 0);
        if (rating) {
          const at = Math.min(resolvedAt.getTime() + between(2, 30) * HOUR, now.getTime());
          feedback = { rating, comment: pick(FEEDBACK_COMMENTS), at: new Date(at).toISOString() };
        }
      }

      complaints.push({
        title,
        description: description + (featured ? '' : pick(DESCRIPTION_SUFFIXES)),
        category,
        studentCategory: category,
        priority,
        impact: impactFor(priority, rand),
        campus: campus.name,
        building: pick(campus.buildings),
        room: roomLabel(category, rand),
        studentId: student.id,
        status,
        department: statusIndex >= 2 ? departmentId : null,
        aiCategory,
        aiPriority: rand() < 0.84 ? priority : shiftPriority(priority, rand() < 0.5 ? -1 : 1),
        aiDepartment: deptForCategory(departments, aiCategory),
        confidence: Math.round((aiCorrect ? between(0.78, 0.97) : between(0.52, 0.71)) * 100) / 100,
        aiReviewed: statusIndex >= 2,
        createdAt: createdAt.toISOString(),
        updatedAt: timeline[timeline.length - 1].at,
        resolvedAt: resolvedAt ? resolvedAt.toISOString() : null,
        resolution: status === 'resolved' ? resolution : '',
        timeline,
        notes: statusIndex >= 3 && rand() < 0.6 ? [{ text: pick(ADMIN_NOTES), by: admin.name, at: timeline[2].at }] : [],
        feedback,
        attachment: null
      });
    }

    // Oldest complaint gets the lowest number, then list newest first
    complaints.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    complaints.forEach((c, index) => { c.id = `CMP-${1001 + index}`; });
    complaints.reverse();

    return { students, departments, complaints, admin };
  }

  global.MockData = Object.freeze({ reference, buildSeed, deptForCategory });
})(window);
