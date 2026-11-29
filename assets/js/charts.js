/**
 * SmartCampus — Chart.js helpers & aggregation utilities
 * ------------------------------------------------------------------
 * Charts.line / Charts.bar / Charts.doughnut create consistently styled
 * charts and register them, so re-rendering (e.g. after a filter change)
 * destroys the previous instance first.
 *
 * Charts.stats holds small aggregation helpers (counts, monthly buckets,
 * resolution time). In production these numbers come from Laravel
 * reporting endpoints; the chart helpers stay the same.
 */
(function (global) {
  'use strict';

  const hasChart = typeof global.Chart !== 'undefined';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const registry = new Map();
  const DAY = 864e5;
  const FONT = "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

  const COLORS = {
    navy: '#172554', blue: '#2563EB', sky: '#60A5FA', green: '#16A34A', amber: '#F59E0B',
    orange: '#F97316', red: '#DC2626', violet: '#8B5CF6', cyan: '#0891B2', slate: '#94A3B8',
    grid: '#EEF2F7', text: '#64748B', textStrong: '#334155', ink: '#0F172A'
  };
  const PRIORITY = { critical: '#DC2626', high: '#F97316', medium: '#F59E0B', low: '#94A3B8' };
  const STATUS = { 'submitted': '#94A3B8', 'under-review': '#8B5CF6', 'assigned': '#2563EB', 'in-progress': '#F59E0B', 'resolved': '#16A34A' };
  const SERIES = ['#2563EB', '#172554', '#16A34A', '#F59E0B', '#8B5CF6', '#0891B2', '#DC2626', '#94A3B8'];

  const esc = v => String(v ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const pct = (part, total) => (total ? Math.round((part / total) * 100) : 0);
  const fmt = v => (Number.isInteger(v) ? v.toLocaleString() : Number(v).toFixed(1));

  function rgba(hex, alpha) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
  }

  /* ---------------- Global Chart.js defaults ---------------- */
  if (hasChart) {
    const d = Chart.defaults;
    d.font.family = FONT;
    d.font.size = 12;
    d.color = COLORS.text;
    d.borderColor = COLORS.grid;
    Object.assign(d.plugins.tooltip, {
      backgroundColor: COLORS.ink, titleColor: '#FFFFFF', bodyColor: '#E2E8F0',
      padding: 10, cornerRadius: 8, boxPadding: 4, caretSize: 5, usePointStyle: true,
      titleFont: { family: FONT, size: 12, weight: 600 }, bodyFont: { family: FONT, size: 12 }
    });
    Object.assign(d.plugins.legend.labels, {
      usePointStyle: true, pointStyle: 'circle', boxWidth: 8, boxHeight: 8, padding: 16, color: COLORS.textStrong
    });
  }

  /* Draws a value + caption in the middle of a doughnut */
  const centerText = {
    id: 'centerText',
    afterDatasetsDraw(chart, args, opts) {
      if (!opts || opts.value === undefined) return;
      const arc = chart.getDatasetMeta(0).data[0];
      if (!arc) return;
      const { ctx } = chart;
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = COLORS.ink;
      ctx.font = `700 ${opts.size || 22}px ${FONT}`;
      ctx.fillText(String(opts.value), arc.x, opts.label ? arc.y - 8 : arc.y);
      if (opts.label) {
        ctx.fillStyle = COLORS.text;
        ctx.font = `500 11px ${FONT}`;
        ctx.fillText(opts.label, arc.x, arc.y + 13);
      }
      ctx.restore();
    }
  };

  /* ---------------- Registry & shared config ---------------- */
  function resolve(target) {
    if (!target) return null;
    return typeof target === 'string' ? document.getElementById(target) : target;
  }

  function destroy(target) {
    const canvas = resolve(target);
    const chart = canvas && registry.get(canvas);
    if (chart) { chart.destroy(); registry.delete(canvas); }
  }

  function fallback(canvas) {
    const box = canvas.parentElement;
    if (!box || box.querySelector('.chart-fallback')) return;
    canvas.hidden = true;
    const msg = document.createElement('div');
    msg.className = 'chart-fallback';
    msg.innerHTML = '<i class="fa-solid fa-chart-simple" aria-hidden="true"></i><span>Chart unavailable — Chart.js could not be loaded. Check your internet connection and reload.</span>';
    box.appendChild(msg);
  }

  function create(target, config, label) {
    const canvas = resolve(target);
    if (!canvas) return null;
    destroy(canvas);
    if (!hasChart) { fallback(canvas); return null; }
    if (label) { canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', label); }
    const chart = new Chart(canvas, config);
    registry.set(canvas, chart);
    return chart;
  }

  const base = () => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: reduceMotion ? false : { duration: 750, easing: 'easeOutQuart' },
    layout: { padding: { top: 4, right: 6 } }
  });

  const legendOpt = display => ({ display, position: 'top', align: 'end' });

  function axes({ horizontal = false, stacked = false, yTitle = '', suffix = '', max } = {}) {
    const value = {
      beginAtZero: true,
      stacked,
      grid: { color: COLORS.grid, drawTicks: false },
      border: { display: false },
      ticks: { padding: 8, precision: 0, callback: v => `${Number(v).toLocaleString()}${suffix}` }
    };
    if (yTitle) value.title = { display: true, text: yTitle, color: COLORS.text, font: { size: 11, weight: 500 } };
    if (max !== undefined) value.max = max;
    const category = {
      stacked,
      grid: { display: false },
      border: { color: COLORS.grid },
      ticks: { padding: 6, maxRotation: 0, autoSkip: true, autoSkipPadding: 14 }
    };
    return horizontal ? { x: value, y: category } : { x: category, y: value };
  }

  /* Removes helper-only keys before handing a dataset to Chart.js */
  const strip = ({ color, colors, dashed, ...rest }) => rest;

  const gradient = color => context => {
    const { chart } = context;
    const area = chart.chartArea;
    if (!area) return rgba(color, 0.08);
    const g = chart.ctx.createLinearGradient(0, area.top, 0, area.bottom);
    g.addColorStop(0, rgba(color, 0.18));
    g.addColorStop(1, rgba(color, 0));
    return g;
  };

  const tipLabel = (suffixFor, horizontal = false) => c => {
    const value = horizontal ? c.parsed.x : c.parsed.y;
    const name = c.dataset.label ? `${c.dataset.label}: ` : '';
    return ` ${name}${fmt(value)}${suffixFor(c)}`;
  };

  /* ---------------- Chart types ---------------- */
  /**
   * Charts.line('canvasId', { labels, datasets: [{ label, data, color, fill, dashed }], yTitle, suffix, max, legend, label })
   */
  function line(target, { labels = [], datasets = [], yTitle = '', suffix = '', max, legend, stacked = false, label = '' } = {}) {
    return create(target, {
      type: 'line',
      data: {
        labels,
        datasets: datasets.map((ds, i) => {
          const color = ds.color || SERIES[i % SERIES.length];
          return {
            borderColor: color,
            backgroundColor: gradient(color),
            fill: i === 0,
            tension: 0.35,
            borderWidth: 2,
            borderDash: ds.dashed ? [5, 4] : [],
            pointRadius: 0,
            pointHoverRadius: 5,
            pointHitRadius: 12,
            pointBackgroundColor: '#FFFFFF',
            pointBorderColor: color,
            pointBorderWidth: 2,
            ...strip(ds)
          };
        })
      },
      options: {
        ...base(),
        interaction: { mode: 'index', intersect: false },
        scales: axes({ yTitle, suffix, stacked, max }),
        plugins: {
          legend: legendOpt(legend ?? datasets.length > 1),
          tooltip: { callbacks: { label: tipLabel(() => suffix) } }
        }
      }
    }, label);
  }

  /**
   * Charts.bar('canvasId', { labels, datasets: [{ label, data, color | colors, type: 'line' }],
   *   horizontal, stacked, yTitle, suffix, max, secondary: { title, suffix }, legend, label })
   * A dataset with type 'line' is drawn on a right-hand axis (combo chart).
   */
  function bar(target, { labels = [], datasets = [], horizontal = false, stacked = false, yTitle = '', suffix = '', max, secondary = null, legend, label = '' } = {}) {
    const many = datasets.filter(ds => ds.type !== 'line').length > 1;
    const config = {
      type: 'bar',
      data: {
        labels,
        datasets: datasets.map((ds, i) => {
          const color = ds.color || SERIES[i % SERIES.length];
          if (ds.type === 'line') {
            return {
              borderColor: color, backgroundColor: color, borderWidth: 2, tension: 0.35,
              pointRadius: 3, pointHoverRadius: 5, pointBackgroundColor: '#FFFFFF', pointBorderColor: color,
              pointBorderWidth: 2, yAxisID: 'y1', order: 0, ...strip(ds)
            };
          }
          return {
            backgroundColor: ds.colors || color,
            borderRadius: stacked ? 3 : 6,
            borderSkipped: false,
            maxBarThickness: horizontal ? 20 : 36,
            categoryPercentage: many ? 0.7 : 0.62,
            barPercentage: many ? 0.85 : 1,
            order: 1,
            ...strip(ds)
          };
        })
      },
      options: {
        ...base(),
        indexAxis: horizontal ? 'y' : 'x',
        interaction: { mode: 'index', intersect: false, axis: horizontal ? 'y' : 'x' },
        scales: axes({ horizontal, stacked, yTitle, suffix, max }),
        plugins: {
          legend: legendOpt(legend ?? (many || datasets.length > 1)),
          tooltip: { callbacks: { label: tipLabel(c => (c.dataset.yAxisID === 'y1' ? (secondary && secondary.suffix) || '' : suffix), horizontal) } }
        }
      }
    };
    if (secondary && !horizontal) {
      config.options.scales.y1 = {
        position: 'right',
        beginAtZero: true,
        grid: { display: false },
        border: { display: false },
        ticks: { padding: 8, callback: v => `${Number(v).toLocaleString()}${secondary.suffix || ''}` }
      };
      if (secondary.title) config.options.scales.y1.title = { display: true, text: secondary.title, color: COLORS.text, font: { size: 11, weight: 500 } };
    }
    return create(target, config, label);
  }

  /* Interactive HTML legend: click an item to hide/show its slice */
  function renderLegend(el, chart, labels, data, colors, total) {
    el.classList.add('chart-legend');
    el.innerHTML = labels.map((name, i) => `
      <li><button type="button" data-index="${i}" aria-pressed="true">
        <span class="legend-dot" data-color="${esc(colors[i])}"></span>
        <span class="legend-label">${esc(name)}</span>
        <span class="legend-value">${fmt(data[i])}</span>
        <span class="legend-pct">${pct(data[i], total)}%</span>
      </button></li>`).join('');
    el.querySelectorAll('[data-color]').forEach(dot => { dot.style.backgroundColor = dot.dataset.color; });
    if (!chart) return;
    el.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
      const i = Number(btn.dataset.index);
      chart.toggleDataVisibility(i);
      chart.update();
      const visible = chart.getDataVisibility(i);
      btn.classList.toggle('is-off', !visible);
      btn.setAttribute('aria-pressed', String(visible));
    }));
  }

  /**
   * Charts.doughnut('canvasId', { labels, data, colors, center: { value, label }, legendEl, cutout, label })
   */
  function doughnut(target, { labels = [], data = [], colors, center = null, legendEl = null, cutout = '74%', label = '' } = {}) {
    const palette = colors || labels.map((_, i) => SERIES[i % SERIES.length]);
    const total = data.reduce((a, b) => a + b, 0);
    const chart = create(target, {
      type: 'doughnut',
      data: { labels, datasets: [{ data, backgroundColor: palette, borderColor: '#FFFFFF', borderWidth: 2, borderRadius: 3, hoverOffset: 6 }] },
      options: {
        ...base(),
        cutout,
        layout: { padding: 6 },
        plugins: {
          legend: { display: false },
          centerText: center || {},
          tooltip: { callbacks: { label: c => ` ${c.label}: ${fmt(c.parsed)} (${pct(c.parsed, total)}%)` } }
        }
      },
      plugins: [centerText]
    }, label);
    const legend = resolve(legendEl);
    if (legend) renderLegend(legend, chart, labels, data, palette, total);
    return chart;
  }

  /* ---------------- Aggregation helpers ---------------- */
  const MONTH_FMT = new Intl.DateTimeFormat('en-GB', { month: 'short' });
  const DAY_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
  const monthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = (d, withYear) => (withYear ? `${MONTH_FMT.format(d)} ’${String(d.getFullYear()).slice(2)}` : MONTH_FMT.format(d));

  const stats = {
    /** { key: count } using a property name or a function */
    countBy(list, key) {
      const fn = typeof key === 'function' ? key : item => item[key];
      return list.reduce((map, item) => {
        const k = fn(item);
        if (k !== null && k !== undefined) map[k] = (map[k] || 0) + 1;
        return map;
      }, {});
    },

    /** Last n calendar months ending with the current month */
    lastMonths(n, end = new Date()) {
      const out = [];
      for (let i = n - 1; i >= 0; i--) {
        const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
        out.push({ key: monthKey(d), label: monthLabel(d, n > 12), start: d });
      }
      return out;
    },

    /** Counts per month for a date field, aligned with stats.lastMonths() */
    monthly(list, months, field = 'createdAt') {
      const index = Object.fromEntries(months.map((m, i) => [m.key, i]));
      const counts = months.map(() => 0);
      list.forEach(item => {
        if (!item[field]) return;
        const i = index[monthKey(new Date(item[field]))];
        if (i !== undefined) counts[i]++;
      });
      return counts;
    },

    /** Auto-granularity buckets for a date range: daily ≤ 31 days, weekly ≤ 120 days, otherwise monthly */
    buckets(list, from, to, field = 'createdAt') {
      const start = new Date(from); start.setHours(0, 0, 0, 0);
      const end = new Date(to); end.setHours(23, 59, 59, 999);
      const days = Math.max(1, Math.round((end - start) / DAY));
      const unit = days <= 31 ? 'day' : days <= 120 ? 'week' : 'month';
      const slots = [];
      if (unit === 'month') {
        for (let d = new Date(start.getFullYear(), start.getMonth(), 1); d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
          slots.push(monthLabel(d, days > 330));
        }
      } else {
        const step = unit === 'day' ? 1 : 7;
        for (let d = new Date(start); d <= end; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + step)) {
          slots.push(DAY_FMT.format(d));
        }
      }
      const counts = slots.map(() => 0);
      list.forEach(item => {
        if (!item[field]) return;
        const t = new Date(item[field]);
        if (t < start || t > end) return;
        let i;
        if (unit === 'month') {
          i = (t.getFullYear() - start.getFullYear()) * 12 + t.getMonth() - start.getMonth();
        } else {
          const dayIndex = Math.round((new Date(t.getFullYear(), t.getMonth(), t.getDate()) - start) / DAY);
          i = Math.floor(dayIndex / (unit === 'day' ? 1 : 7));
        }
        if (i >= 0 && i < counts.length) counts[i]++;
      });
      return { unit, labels: slots, counts };
    },

    /** Average hours from submission to resolution (resolved items only) */
    avgHours(list) {
      const resolved = list.filter(c => c.resolvedAt);
      if (!resolved.length) return 0;
      return resolved.reduce((sum, c) => sum + (new Date(c.resolvedAt) - new Date(c.createdAt)) / 36e5, 0) / resolved.length;
    },

    pct
  };

  /* Keep charts crisp when printing reports */
  if (hasChart) {
    const resizeAll = () => registry.forEach(chart => chart.resize());
    window.addEventListener('beforeprint', resizeAll);
    window.addEventListener('afterprint', resizeAll);
  }

  global.Charts = Object.freeze({
    available: hasChart,
    COLORS, PRIORITY, STATUS, SERIES,
    rgba, line, bar, doughnut, destroy,
    get: target => registry.get(resolve(target)) || null,
    stats
  });
})(window);
