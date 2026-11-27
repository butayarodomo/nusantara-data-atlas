(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});

  var PALETTE = [
    '#3478B8', // Atlas Blue
    '#159B79', // Emerald
    '#D5A64A', // Warm Gold
    '#172C46', // Deep Blue
    '#C0564B', // Terracotta
    '#6B5B95', // Indigo Slate
    '#2E8B57', // Sea Green
    '#77879A'  // Muted Slate
  ];

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var uidCounter = 0;

  function ensureChartStyles() {
    if (document.getElementById('nda-chart-microstyles')) return;
    var style = document.createElement('style');
    style.id = 'nda-chart-microstyles';
    style.textContent = [
      '.nda-grid-zero{stroke:var(--border-strong,#B9C5D2);stroke-width:1.4;stroke-dasharray:4 3}',
      '.nda-chart-crosshair{stroke:var(--accent-primary,#3478B8);stroke-width:1.2;stroke-dasharray:3 3;pointer-events:none}',
      '.nda-chart-bar,.nda-donut-slice,.nda-heatmap-cell{cursor:pointer;transition:opacity 120ms ease}',
      '.nda-chart-bar:hover,.nda-chart-bar:focus-visible,.nda-donut-slice:hover,.nda-donut-slice:focus-visible,.nda-heatmap-cell:hover,.nda-heatmap-cell:focus-visible{opacity:0.86;outline:none}',
      '.nda-axis-label.is-strong{font-weight:700;fill:var(--text-primary,#101D2E)}',
      '.nda-na-tag{fill:var(--text-muted,#77879A);font-style:italic}',
      '.nda-donut-center-label{fill:var(--text-muted,#5A6B7E);font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:.05em}',
      '.nda-donut-center-val{fill:var(--text-primary,#101D2E);font-size:16px;font-weight:800;font-variant-numeric:tabular-nums}',
      '.nda-donut-legend-label{fill:var(--text-secondary,#334357);font-size:11.5px}',
      '.nda-donut-legend-val{fill:var(--text-primary,#101D2E);font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums}',
      '.nda-heatmap-val{font-size:11.5px;font-weight:700;font-variant-numeric:tabular-nums;pointer-events:none}',
      '.nda-tip-title{font-weight:700;color:#D5A64A;margin-bottom:4px;border-bottom:1px solid rgba(255,255,255,.16);padding-bottom:3px}',
      '.nda-tip-row{display:flex;align-items:center;justify-content:space-between;gap:10px}',
      '.nda-tip-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}',
      '.nda-tip-name{color:#CBD5E1;flex:1 1 auto}',
      '.nda-tip-val{color:#FFFFFF;font-weight:700}',
      '.nda-tip-note{margin-top:4px;font-size:.72rem;color:#C6D2E0}',
      '.data-table th.is-numeric,.data-table td.is-numeric{text-align:right;font-variant-numeric:tabular-nums}',
      '.data-table td.is-na{color:var(--text-muted,#77879A);font-style:italic}',
      '.data-table tbody tr.is-clickable{cursor:pointer}',
      '.nda-sparkline-svg{width:100%;height:auto;display:block}',
      '.nda-sparkline-na{font-size:.75rem;color:var(--text-muted,#77879A);font-style:italic}'
    ].join('');
    document.head.appendChild(style);
  }

  function nextId(prefix) {
    uidCounter += 1;
    return (prefix || 'nda-c') + '-' + uidCounter;
  }

  function resolveContainer(container) {
    if (!container) return null;
    if (typeof container === 'string') return document.querySelector(container);
    return container;
  }

  function isFiniteNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function svgEl(tag, attrs, textContent) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== undefined && attrs[k] !== null) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (textContent !== undefined && textContent !== null) {
      el.textContent = String(textContent);
    }
    return el;
  }

  function formatValue(val, unit, decimals) {
    if (!isFiniteNum(val)) return 'N/A';
    if (NA.data && typeof NA.data.formatNumber === 'function') {
      try {
        return NA.data.formatNumber(val, unit, decimals);
      } catch (e) {
        // Fallback below
      }
    }
    var abs = Math.abs(val);
    var dec = typeof decimals === 'number' ? decimals : (abs >= 1000 ? 0 : abs >= 10 ? 1 : 2);
    if (abs >= 1e12) return (val / 1e12).toFixed(2) + 'T';
    if (abs >= 1e9) return (val / 1e9).toFixed(2) + 'B';
    if (abs >= 1e6 && (!unit || String(unit).toLowerCase().indexOf('million') === -1)) {
      return (val / 1e6).toFixed(2) + 'M';
    }
    return val.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: dec
    });
  }

  function formatWithUnit(formatted, unit) {
    if (!unit) return formatted;
    var u = String(unit);
    if (u === '%' && formatted.slice(-1) === '%') return formatted;
    return formatted + ' ' + u;
  }

  function formatAxisTick(val) {
    if (!isFiniteNum(val)) return '';
    var abs = Math.abs(val);
    if (abs >= 1e12) return (val / 1e12).toFixed(1).replace(/\.0$/, '') + 'T';
    if (abs >= 1e9) return (val / 1e9).toFixed(1).replace(/\.0$/, '') + 'B';
    if (abs >= 1e6) return (val / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    if (abs >= 1e4) return (val / 1e3).toFixed(0) + 'K';
    if (abs === 0) return '0';
    if (abs < 1) return val.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    if (abs < 10) return val.toFixed(1).replace(/\.0$/, '');
    return Math.round(val).toLocaleString('en-US');
  }

  function niceTicks(minVal, maxVal, count, includeZero) {
    var desired = count || 5;
    var lo = isFiniteNum(minVal) ? minVal : 0;
    var hi = isFiniteNum(maxVal) ? maxVal : 1;
    if (includeZero) {
      if (lo > 0) lo = 0;
      if (hi < 0) hi = 0;
    }
    if (lo === hi) {
      if (lo === 0) {
        hi = 1;
      } else {
        var pad = Math.abs(lo) * 0.1 || 1;
        lo -= pad;
        hi += pad;
      }
    }
    var range = hi - lo;
    var rawStep = range / Math.max(1, desired - 1);
    var mag = Math.pow(10, Math.floor(Math.log(rawStep) / Math.LN10));
    var norm = rawStep / mag;
    var step;
    if (norm <= 1) step = 1 * mag;
    else if (norm <= 2) step = 2 * mag;
    else if (norm <= 2.5) step = 2.5 * mag;
    else if (norm <= 5) step = 5 * mag;
    else step = 10 * mag;

    var niceMin = Math.floor(lo / step) * step;
    var niceMax = Math.ceil(hi / step) * step;
    var ticks = [];
    var guard = 0;
    for (var v = niceMin; v <= niceMax + step * 0.001 && guard < 20; v += step, guard += 1) {
      ticks.push(Math.abs(v) < 1e-12 ? 0 : Number(v.toFixed(10)));
    }
    return { min: niceMin, max: niceMax, ticks: ticks };
  }

  // Normalize time/category series from flexible config shapes
  function normalizeSeriesConfig(config) {
    var rawSeries = [];
    if (Array.isArray(config.series) && config.series.length > 0) {
      if (typeof config.series[0].year !== 'undefined' && !Array.isArray(config.series[0].data)) {
        rawSeries = [{
          name: config.title || config.indicator_name || 'Value',
          unit: config.unit || config.display_unit || '',
          color: (config.colors && config.colors[0]) || PALETTE[0],
          data: config.series
        }];
      } else {
        rawSeries = config.series;
      }
    } else if (config.indicator && Array.isArray(config.indicator.series)) {
      rawSeries = [{
        name: config.indicator.indicator_name || 'Value',
        unit: config.indicator.display_unit || config.indicator.unit || '',
        color: (config.colors && config.colors[0]) || PALETTE[0],
        data: config.indicator.series
      }];
    } else if (Array.isArray(config.labels) && Array.isArray(config.datasets)) {
      rawSeries = config.datasets.map(function (ds, idx) {
        return {
          name: ds.label || ds.name || 'Series ' + (idx + 1),
          color: ds.color || (config.colors && config.colors[idx]) || PALETTE[idx % PALETTE.length],
          data: config.labels.map(function (lbl, i) {
            return { x: lbl, y: ds.data ? ds.data[i] : null };
          })
        };
      });
    } else if (Array.isArray(config.data)) {
      rawSeries = [{
        name: config.seriesName || config.title || 'Value',
        unit: config.unit || '',
        color: (config.colors && config.colors[0]) || PALETTE[0],
        data: config.data
      }];
    }

    var colors = config.colors || PALETTE;
    var xOrder = [];
    var xSeen = {};
    var normalized = rawSeries.map(function (s, idx) {
      var pts = (s.data || []).map(function (d) {
        var xVal = d.x !== undefined ? d.x : (d.year !== undefined ? d.year : d.label);
        var yRaw = d.y !== undefined ? d.y : d.value;
        var yVal = (yRaw === null || yRaw === undefined || yRaw === '' || !isFinite(Number(yRaw))) ? null : Number(yRaw);
        var xKey = String(xVal);
        if (!xSeen[xKey]) {
          xSeen[xKey] = true;
          xOrder.push(xVal);
        }
        return { x: xVal, y: yVal, note: d.note || null };
      });
      return {
        name: s.name || s.label || ('Series ' + (idx + 1)),
        unit: s.unit || config.unit || '',
        color: s.color || colors[idx % colors.length],
        dashed: Boolean(s.dashed),
        data: pts
      };
    });

    // Sort numeric years ascending if all x values look like years
    var allNumeric = xOrder.length > 0 && xOrder.every(function (v) { return isFinite(Number(v)); });
    if (allNumeric && config.sortX !== false) {
      xOrder.sort(function (a, b) { return Number(a) - Number(b); });
    }

    var hasMissing = false;
    var aligned = normalized.map(function (s) {
      var map = {};
      s.data.forEach(function (pt) { map[String(pt.x)] = pt; });
      var pts = xOrder.map(function (xv) {
        var found = map[String(xv)];
        if (!found || !isFiniteNum(found.y)) {
          hasMissing = true;
          return { x: xv, y: null, note: found ? found.note : null };
        }
        return found;
      });
      return {
        name: s.name,
        unit: s.unit,
        color: s.color,
        dashed: s.dashed,
        data: pts
      };
    });

    return { xValues: xOrder, series: aligned, hasMissing: hasMissing };
  }

  function createCardShell(container, config, options) {
    var root = resolveContainer(container);
    if (!root) return null;
    ensureChartStyles();
    root.innerHTML = '';

    var opts = options || {};
    var card = document.createElement('section');
    card.className = 'chart-card nda-chart-card' + (config.className ? ' ' + config.className : '');
    var chartId = nextId('nda-chart');
    card.setAttribute('data-chart-id', chartId);

    // Header
    var header = document.createElement('div');
    header.className = 'chart-header nda-chart-header';

    var titleWrap = document.createElement('div');
    titleWrap.className = 'chart-title-group nda-chart-title-wrap';

    var titleEl = document.createElement('h3');
    titleEl.className = 'chart-title nda-chart-title';
    titleEl.textContent = config.title || (config.indicator && config.indicator.indicator_name) || 'Statistical Chart';
    titleWrap.appendChild(titleEl);

    if (config.subtitle) {
      var subEl = document.createElement('p');
      subEl.className = 'chart-subtitle nda-chart-subtitle';
      subEl.textContent = config.subtitle;
      titleWrap.appendChild(subEl);
    }
    var unitText = config.unit || (config.indicator && (config.indicator.display_unit || config.indicator.unit));
    if (unitText) {
      var unitBadge = document.createElement('span');
      unitBadge.className = 'chart-unit nda-chart-unit';
      unitBadge.textContent = unitText;
      titleWrap.appendChild(unitBadge);
    }
    header.appendChild(titleWrap);

    var controls = document.createElement('div');
    controls.className = 'chart-controls nda-chart-controls';

    var allowToggle = config.allowTableToggle !== false && !opts.noToggle;
    var viewState = config.initialView === 'table' ? 'table' : 'chart';
    var chartBtn = null;
    var tableBtn = null;

    if (allowToggle) {
      var toggleGroup = document.createElement('div');
      toggleGroup.className = 'chart-controls nda-chart-toggle';
      toggleGroup.setAttribute('role', 'group');
      toggleGroup.setAttribute('aria-label', 'View mode');

      chartBtn = document.createElement('button');
      chartBtn.type = 'button';
      chartBtn.className = 'chart-toggle-btn nda-chart-toggle-btn' + (viewState === 'chart' ? ' is-active' : '');
      chartBtn.setAttribute('aria-pressed', viewState === 'chart' ? 'true' : 'false');
      chartBtn.textContent = 'Chart';

      tableBtn = document.createElement('button');
      tableBtn.type = 'button';
      tableBtn.className = 'chart-toggle-btn nda-chart-toggle-btn' + (viewState === 'table' ? ' is-active' : '');
      tableBtn.setAttribute('aria-pressed', viewState === 'table' ? 'true' : 'false');
      tableBtn.textContent = 'Table';

      toggleGroup.appendChild(chartBtn);
      toggleGroup.appendChild(tableBtn);
      controls.appendChild(toggleGroup);
    }

    header.appendChild(controls);
    card.appendChild(header);

    // Legend slot (filled by chart renderer)
    var legendEl = document.createElement('div');
    legendEl.className = 'chart-legend nda-chart-legend';
    legendEl.hidden = true;
    card.appendChild(legendEl);

    // Stage
    var stage = document.createElement('div');
    stage.className = 'chart-body nda-chart-stage';
    card.appendChild(stage);

    // Table panel (for toggle)
    var tableWrap = document.createElement('div');
    tableWrap.className = 'nda-chart-table-wrap';
    tableWrap.hidden = viewState !== 'table';
    if (viewState === 'table') stage.hidden = true;
    card.appendChild(tableWrap);

    // Tooltip
    var tooltip = document.createElement('div');
    tooltip.className = 'chart-tooltip nda-chart-tooltip is-hidden';
    tooltip.setAttribute('role', 'status');
    tooltip.setAttribute('aria-live', 'polite');
    tooltip.hidden = true;
    stage.appendChild(tooltip);

    // Footer
    var footer = document.createElement('div');
    footer.className = 'chart-footer nda-chart-footer';

    var sourceText = config.source || (config.indicator && config.indicator.source_name) || 'Official National & International Datasets';
    var yearText = config.yearRange || (config.indicator && config.indicator.year ? String(config.indicator.year) : '');
    var metaLeft = document.createElement('span');
    metaLeft.className = 'nda-chart-source';
    metaLeft.textContent = 'Source: ' + sourceText + (yearText ? ' (' + yearText + ')' : '');
    footer.appendChild(metaLeft);

    var footnoteEl = document.createElement('span');
    footnoteEl.className = 'nda-chart-footnote';
    if (config.methodologyNote) {
      footnoteEl.textContent = config.methodologyNote;
    }
    footer.appendChild(footnoteEl);
    card.appendChild(footer);

    root.appendChild(card);

    return {
      root: root,
      card: card,
      header: header,
      legend: legendEl,
      stage: stage,
      tableWrap: tableWrap,
      tooltip: tooltip,
      footer: footer,
      footnote: footnoteEl,
      chartBtn: chartBtn,
      tableBtn: tableBtn,
      setFootnote: function (msg) {
        if (!msg) return;
        footnoteEl.textContent = config.methodologyNote ? (config.methodologyNote + ' · ' + msg) : msg;
      },
      bindTableToggle: function (renderTableFn) {
        if (!allowToggle || !chartBtn || !tableBtn) return;
        var tableRendered = false;
        function setMode(mode) {
          var isTable = mode === 'table';
          chartBtn.classList.toggle('is-active', !isTable);
          tableBtn.classList.toggle('is-active', isTable);
          chartBtn.setAttribute('aria-pressed', isTable ? 'false' : 'true');
          tableBtn.setAttribute('aria-pressed', isTable ? 'true' : 'false');
          stage.hidden = isTable;
          legendEl.hidden = isTable || legendEl.childNodes.length === 0;
          tableWrap.hidden = !isTable;
          if (isTable && !tableRendered) {
            tableRendered = true;
            renderTableFn(tableWrap);
          }
        }
        if (viewState === 'table') {
          tableRendered = true;
          renderTableFn(tableWrap);
        }
        chartBtn.addEventListener('click', function () { setMode('chart'); });
        tableBtn.addEventListener('click', function () { setMode('table'); });
      }
    };
  }

  function showTooltip(shell, html, anchorX, anchorY) {
    var tip = shell.tooltip;
    tip.innerHTML = html;
    tip.classList.remove('is-hidden');
    tip.hidden = false;
    var stageRect = shell.stage.getBoundingClientRect();
    var tipRect = tip.getBoundingClientRect();
    var left = anchorX + 12;
    var top = anchorY - tipRect.height - 10;
    if (left + tipRect.width > stageRect.width - 8) {
      left = Math.max(8, anchorX - tipRect.width - 12);
    }
    if (left < 8) left = 8;
    if (top < 6) top = Math.min(stageRect.height - tipRect.height - 6, anchorY + 14);
    if (top < 6) top = 6;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }

  function hideTooltip(shell) {
    shell.tooltip.classList.add('is-hidden');
    shell.tooltip.hidden = true;
  }

  function renderLegend(shell, items) {
    shell.legend.innerHTML = '';
    if (!items || items.length === 0) {
      shell.legend.hidden = true;
      return;
    }
    shell.legend.hidden = false;
    items.forEach(function (it) {
      var item = document.createElement('span');
      item.className = 'chart-legend-item nda-chart-legend-item';
      var swatch = document.createElement('span');
      swatch.className = 'chart-legend-swatch nda-chart-legend-swatch';
      swatch.style.backgroundColor = it.color;
      var label = document.createElement('span');
      label.textContent = it.name;
      item.appendChild(swatch);
      item.appendChild(label);
      shell.legend.appendChild(item);
    });
  }

  function renderEmptyState(shell, message) {
    var empty = document.createElement('div');
    empty.className = 'chart-empty nda-chart-empty';
    empty.setAttribute('role', 'status');
    empty.textContent = message || 'No published observations available for the selected filters (N/A).';
    shell.stage.appendChild(empty);
  }

  // Accessible sortable HTML table renderer (used standalone and for Chart/Table toggle)
  function buildDataTable(container, columns, rows, options) {
    var opts = options || {};
    var sortKey = opts.defaultSortKey || null;
    var sortDir = opts.defaultSortDir || 'desc';

    var wrap = document.createElement('div');
    wrap.className = 'data-table-wrap nda-table-scroll';
    var tableEl = document.createElement('table');
    tableEl.className = 'data-table nda-data-table';
    if (opts.caption) {
      var cap = document.createElement('caption');
      cap.className = 'sr-only';
      cap.textContent = opts.caption;
      tableEl.appendChild(cap);
    }

    var thead = document.createElement('thead');
    var tbody = document.createElement('tbody');
    tableEl.appendChild(thead);
    tableEl.appendChild(tbody);
    wrap.appendChild(tableEl);
    container.innerHTML = '';
    container.appendChild(wrap);

    function renderRows() {
      var sorted = rows.slice();
      if (sortKey) {
        sorted.sort(function (a, b) {
          var va = a[sortKey];
          var vb = b[sortKey];
          var na = va === null || va === undefined || va === '';
          var nb = vb === null || vb === undefined || vb === '';
          if (na && nb) return 0;
          if (na) return 1;
          if (nb) return -1;
          if (typeof va === 'number' && typeof vb === 'number') {
            return sortDir === 'asc' ? va - vb : vb - va;
          }
          var sa = String(va).toLowerCase();
          var sb = String(vb).toLowerCase();
          if (sa < sb) return sortDir === 'asc' ? -1 : 1;
          if (sa > sb) return sortDir === 'asc' ? 1 : -1;
          return 0;
        });
      }

      thead.innerHTML = '';
      var headRow = document.createElement('tr');
      columns.forEach(function (col) {
        var th = document.createElement('th');
        th.scope = 'col';
        if (col.numeric) th.className = 'is-numeric';
        if (col.sortable !== false) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sort-btn nda-table-sort-btn' + (sortKey === col.key ? ' is-sorted' : '');
          var arrow = sortKey === col.key ? (sortDir === 'asc' ? ' ▲' : ' ▼') : ' ↕';
          btn.textContent = col.label + arrow;
          btn.setAttribute('aria-label', 'Sort by ' + col.label);
          btn.addEventListener('click', function () {
            if (sortKey === col.key) {
              sortDir = sortDir === 'asc' ? 'desc' : 'asc';
            } else {
              sortKey = col.key;
              sortDir = col.numeric ? 'desc' : 'asc';
            }
            renderRows();
          });
          th.appendChild(btn);
        } else {
          th.textContent = col.label;
        }
        headRow.appendChild(th);
      });
      thead.appendChild(headRow);

      tbody.innerHTML = '';
      if (sorted.length === 0) {
        var emptyTr = document.createElement('tr');
        var emptyTd = document.createElement('td');
        emptyTd.colSpan = Math.max(1, columns.length);
        emptyTd.className = 'nda-table-empty';
        emptyTd.textContent = 'No rows available.';
        emptyTr.appendChild(emptyTd);
        tbody.appendChild(emptyTr);
        return;
      }

      sorted.forEach(function (row) {
        var tr = document.createElement('tr');
        if (opts.onRowClick) {
          tr.className = 'is-clickable';
          tr.tabIndex = 0;
          tr.addEventListener('click', function () { opts.onRowClick(row); });
          tr.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              opts.onRowClick(row);
            }
          });
        }
        columns.forEach(function (col) {
          var td = document.createElement('td');
          if (col.numeric) td.className = 'is-numeric';
          var raw = row[col.key];
          if (raw === null || raw === undefined || raw === '' || (typeof raw === 'number' && !isFinite(raw))) {
            td.textContent = 'N/A';
            td.classList.add('is-na');
          } else if (typeof col.format === 'function') {
            td.textContent = col.format(raw, row);
          } else if (typeof raw === 'number' && col.numeric) {
            td.textContent = formatValue(raw, col.unit, col.decimals);
          } else {
            td.textContent = String(raw);
          }
          tr.appendChild(td);
        });
        tbody.appendChild(tr);
      });
    }

    renderRows();
  }

  function seriesToTableColumnsAndRows(norm, config) {
    var cols = [{ key: 'x', label: config.xLabel || 'Year / Period', numeric: false }];
    norm.series.forEach(function (s, idx) {
      cols.push({
        key: 's_' + idx,
        label: s.name + (s.unit ? ' (' + s.unit + ')' : ''),
        numeric: true,
        unit: s.unit || config.unit,
        decimals: config.decimals,
        format: config.formatValue ? function (v) { return config.formatValue(v, s); } : undefined
      });
    });
    var rows = norm.xValues.map(function (xv, xi) {
      var r = { x: xv };
      norm.series.forEach(function (s, si) {
        r['s_' + si] = s.data[xi] ? s.data[xi].y : null;
      });
      return r;
    });
    return { columns: cols, rows: rows };
  }

  // 1 & 2. Line and Area Charts
  function renderLineOrArea(container, config, isArea) {
    var shell = createCardShell(container, config);
    if (!shell) return;

    var norm = normalizeSeriesConfig(config);
    var allVals = [];
    norm.series.forEach(function (s) {
      s.data.forEach(function (pt) {
        if (isFiniteNum(pt.y)) allVals.push(pt.y);
      });
    });

    var tableData = seriesToTableColumnsAndRows(norm, config);
    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableData.columns, tableData.rows, {
        caption: config.title || 'Data table',
        defaultSortKey: 'x',
        defaultSortDir: 'desc'
      });
    });

    if (norm.xValues.length === 0 || allVals.length === 0) {
      renderEmptyState(shell);
      return;
    }

    if (norm.series.length > 1) {
      renderLegend(shell, norm.series);
    }
    if (norm.hasMissing) {
      shell.setFootnote('Gaps / N/A indicate years without published official observations.');
    }

    var W = 720;
    var H = config.height || 310;
    var pad = { top: 20, right: 24, bottom: 40, left: 62 };
    var plotW = W - pad.left - pad.right;
    var plotH = H - pad.top - pad.bottom;

    var minY = Math.min.apply(null, allVals);
    var maxY = Math.max.apply(null, allVals);
    var includeZero = isArea ? minY >= 0 : Boolean(config.includeZero);
    var yAxis = niceTicks(minY, maxY, 5, includeZero);

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || ((config.title || 'Trend chart') + ' from ' + norm.xValues[0] + ' to ' + norm.xValues[norm.xValues.length - 1])
    });

    var defs = svgEl('defs');
    norm.series.forEach(function (s, idx) {
      var grad = svgEl('linearGradient', {
        id: 'nda-grad-' + idx + '-' + uidCounter,
        x1: '0', y1: '0', x2: '0', y2: '1'
      });
      grad.appendChild(svgEl('stop', { offset: '0%', 'stop-color': s.color, 'stop-opacity': isArea ? '0.32' : '0.14' }));
      grad.appendChild(svgEl('stop', { offset: '100%', 'stop-color': s.color, 'stop-opacity': '0.02' }));
      defs.appendChild(grad);
    });
    svg.appendChild(defs);

    function xPos(i) {
      if (norm.xValues.length <= 1) return pad.left + plotW / 2;
      return pad.left + (i / (norm.xValues.length - 1)) * plotW;
    }
    function yPos(val) {
      return pad.top + plotH - ((val - yAxis.min) / (yAxis.max - yAxis.min)) * plotH;
    }

    // Gridlines + Y ticks
    yAxis.ticks.forEach(function (t) {
      var py = yPos(t);
      svg.appendChild(svgEl('line', {
        x1: pad.left, y1: py, x2: W - pad.right, y2: py,
        class: t === 0 ? 'nda-grid-zero' : 'chart-grid-line nda-grid-line'
      }));
      svg.appendChild(svgEl('text', {
        x: pad.left - 10, y: py + 4,
        'text-anchor': 'end',
        class: 'chart-axis-text nda-axis-label'
      }, formatAxisTick(t)));
    });

    // X ticks (smart thinning)
    var maxXTicks = 8;
    var stepX = Math.max(1, Math.ceil(norm.xValues.length / maxXTicks));
    norm.xValues.forEach(function (xv, i) {
      if (i === 0 || i === norm.xValues.length - 1 || i % stepX === 0) {
        if (i !== norm.xValues.length - 1 && (norm.xValues.length - 1 - i) < stepX * 0.45 && norm.xValues.length > 3) {
          return;
        }
        var px = xPos(i);
        svg.appendChild(svgEl('text', {
          x: px, y: H - 14,
          'text-anchor': 'middle',
          class: 'chart-axis-text nda-axis-label'
        }, String(xv)));
      }
    });

    // Series paths (split across null gaps)
    var baselineY = yPos(Math.max(yAxis.min, Math.min(yAxis.max, 0)));
    norm.series.forEach(function (s, sIdx) {
      var segments = [];
      var current = [];
      s.data.forEach(function (pt, i) {
        if (isFiniteNum(pt.y)) {
          current.push({ x: xPos(i), y: yPos(pt.y), raw: pt });
        } else if (current.length > 0) {
          segments.push(current);
          current = [];
        }
      });
      if (current.length > 0) segments.push(current);

      segments.forEach(function (seg) {
        if (seg.length === 1) {
          svg.appendChild(svgEl('circle', {
            cx: seg[0].x, cy: seg[0].y, r: 4,
            fill: s.color, stroke: '#ffffff', 'stroke-width': 1.5
          }));
          return;
        }
        var dLine = seg.map(function (p, k) {
          return (k === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1);
        }).join(' ');

        if (isArea) {
          var dArea = dLine +
            ' L' + seg[seg.length - 1].x.toFixed(1) + ',' + baselineY.toFixed(1) +
            ' L' + seg[0].x.toFixed(1) + ',' + baselineY.toFixed(1) + ' Z';
          svg.appendChild(svgEl('path', {
            d: dArea,
            fill: 'url(#nda-grad-' + sIdx + '-' + uidCounter + ')'
          }));
        }

        svg.appendChild(svgEl('path', {
          d: dLine,
          fill: 'none',
          stroke: s.color,
          'stroke-width': 2.5,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-dasharray': s.dashed ? '6 4' : null
        }));
      });

      // Highlight latest valid point
      for (var k = s.data.length - 1; k >= 0; k -= 1) {
        if (isFiniteNum(s.data[k].y)) {
          svg.appendChild(svgEl('circle', {
            cx: xPos(k), cy: yPos(s.data[k].y), r: 3.5,
            fill: s.color, stroke: '#ffffff', 'stroke-width': 1.5
          }));
          break;
        }
      }
    });

    // Crosshair & interactive targets
    var crosshair = svgEl('line', {
      x1: pad.left, y1: pad.top, x2: pad.left, y2: pad.top + plotH,
      class: 'nda-chart-crosshair',
      visibility: 'hidden'
    });
    svg.appendChild(crosshair);

    var focusDots = norm.series.map(function (s) {
      var dot = svgEl('circle', {
        cx: 0, cy: 0, r: 5,
        fill: s.color, stroke: '#ffffff', 'stroke-width': 2,
        visibility: 'hidden'
      });
      svg.appendChild(dot);
      return dot;
    });

    var colWidth = norm.xValues.length > 1 ? plotW / (norm.xValues.length - 1) : plotW;
    function activateIndex(idx) {
      var px = xPos(idx);
      crosshair.setAttribute('x1', px);
      crosshair.setAttribute('x2', px);
      crosshair.setAttribute('visibility', 'visible');

      var rowsHtml = '';
      var firstValidY = pad.top + plotH * 0.35;
      norm.series.forEach(function (s, sIdx) {
        var pt = s.data[idx];
        var valStr = 'N/A';
        if (pt && isFiniteNum(pt.y)) {
          var formatted = config.formatValue
            ? config.formatValue(pt.y, s)
            : formatValue(pt.y, s.unit || config.unit, config.decimals);
          valStr = formatWithUnit(formatted, s.unit);
          var py = yPos(pt.y);
          focusDots[sIdx].setAttribute('cx', px);
          focusDots[sIdx].setAttribute('cy', py);
          focusDots[sIdx].setAttribute('visibility', 'visible');
          firstValidY = py;
        } else {
          focusDots[sIdx].setAttribute('visibility', 'hidden');
        }
        rowsHtml += '<div class="nda-tip-row">' +
          '<span class="nda-tip-dot" style="background:' + escapeHtml(s.color) + '"></span>' +
          '<span class="nda-tip-name">' + escapeHtml(s.name) + '</span>' +
          '<strong class="nda-tip-val">' + escapeHtml(valStr) + '</strong>' +
          '</div>';
      });

      var rect = svg.getBoundingClientRect();
      var anchorX = (px / W) * rect.width;
      var anchorY = (firstValidY / H) * rect.height;
      showTooltip(
        shell,
        '<div class="nda-tip-title">' + escapeHtml(norm.xValues[idx]) + '</div>' + rowsHtml,
        anchorX,
        anchorY
      );
    }

    function deactivate() {
      crosshair.setAttribute('visibility', 'hidden');
      focusDots.forEach(function (d) { d.setAttribute('visibility', 'hidden'); });
      hideTooltip(shell);
    }

    norm.xValues.forEach(function (xv, idx) {
      var px = xPos(idx);
      var hitX = Math.max(pad.left, px - colWidth / 2);
      var hitRight = Math.min(W - pad.right, px + colWidth / 2);
      var hitW = Math.max(6, hitRight - hitX);
      var ariaParts = norm.series.map(function (s) {
        var pt = s.data[idx];
        return s.name + ': ' + (pt && isFiniteNum(pt.y) ? formatValue(pt.y, s.unit, config.decimals) : 'N/A');
      });
      var hit = svgEl('rect', {
        x: hitX, y: pad.top, width: hitW, height: plotH,
        fill: 'transparent',
        class: 'nda-chart-hit',
        tabindex: '0',
        role: 'button',
        'aria-label': xv + ' — ' + ariaParts.join(', ')
      });
      hit.addEventListener('mouseenter', function () { activateIndex(idx); });
      hit.addEventListener('focus', function () { activateIndex(idx); });
      hit.addEventListener('blur', deactivate);
      svg.appendChild(hit);
    });

    svg.addEventListener('mouseleave', deactivate);
    shell.stage.appendChild(svg);
  }

  // 3. Vertical Grouped / Comparative Bar Chart
  function renderBar(container, config) {
    var shell = createCardShell(container, config);
    if (!shell) return;

    var norm = normalizeSeriesConfig(config);
    var allVals = [];
    norm.series.forEach(function (s) {
      s.data.forEach(function (pt) {
        if (isFiniteNum(pt.y)) allVals.push(pt.y);
      });
    });

    var tableData = seriesToTableColumnsAndRows(norm, config);
    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableData.columns, tableData.rows, {
        caption: config.title || 'Bar chart table'
      });
    });

    if (norm.xValues.length === 0 || allVals.length === 0) {
      renderEmptyState(shell);
      return;
    }

    if (norm.series.length > 1) renderLegend(shell, norm.series);
    if (norm.hasMissing) shell.setFootnote('N/A indicates years or categories with no published official observation.');

    var W = 720;
    var H = config.height || 310;
    var pad = { top: 20, right: 20, bottom: 44, left: 62 };
    var plotW = W - pad.left - pad.right;
    var plotH = H - pad.top - pad.bottom;

    var minY = Math.min.apply(null, allVals);
    var maxY = Math.max.apply(null, allVals);
    var yAxis = niceTicks(minY, maxY, 5, true);
    var zeroY = pad.top + plotH - ((0 - yAxis.min) / (yAxis.max - yAxis.min)) * plotH;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || (config.title || 'Bar chart')
    });

    function yPos(val) {
      return pad.top + plotH - ((val - yAxis.min) / (yAxis.max - yAxis.min)) * plotH;
    }

    yAxis.ticks.forEach(function (t) {
      var py = yPos(t);
      svg.appendChild(svgEl('line', {
        x1: pad.left, y1: py, x2: W - pad.right, y2: py,
        class: t === 0 ? 'nda-grid-zero' : 'chart-grid-line nda-grid-line'
      }));
      svg.appendChild(svgEl('text', {
        x: pad.left - 10, y: py + 4,
        'text-anchor': 'end',
        class: 'chart-axis-text nda-axis-label'
      }, formatAxisTick(t)));
    });

    var nCats = norm.xValues.length;
    var nSer = norm.series.length;
    var groupSlot = plotW / nCats;
    var groupPad = Math.min(18, groupSlot * 0.22);
    var availGroupW = Math.max(8, groupSlot - groupPad);
    var barGap = nSer > 1 ? 3 : 0;
    var barW = Math.max(4, Math.min(44, (availGroupW - barGap * (nSer - 1)) / nSer));
    var totalBarsW = barW * nSer + barGap * (nSer - 1);

    var labelStep = Math.max(1, Math.ceil(nCats / 10));

    norm.xValues.forEach(function (xv, ci) {
      var groupLeft = pad.left + ci * groupSlot + (groupSlot - totalBarsW) / 2;
      if (ci === 0 || ci === nCats - 1 || ci % labelStep === 0) {
        svg.appendChild(svgEl('text', {
          x: pad.left + ci * groupSlot + groupSlot / 2,
          y: H - 14,
          'text-anchor': 'middle',
          class: 'chart-axis-text nda-axis-label'
        }, String(xv)));
      }

      norm.series.forEach(function (s, si) {
        var pt = s.data[ci];
        var bx = groupLeft + si * (barW + barGap);
        if (!pt || !isFiniteNum(pt.y)) {
          svg.appendChild(svgEl('text', {
            x: bx + barW / 2,
            y: zeroY - 6,
            'text-anchor': 'middle',
            class: 'nda-axis-label nda-na-tag'
          }, 'N/A'));
          return;
        }
        var py = yPos(pt.y);
        var by = pt.y >= 0 ? py : zeroY;
        var bh = Math.max(2, Math.abs(py - zeroY));
        var formatted = config.formatValue
          ? config.formatValue(pt.y, s)
          : formatValue(pt.y, s.unit || config.unit, config.decimals);

        var rect = svgEl('rect', {
          x: bx, y: by, width: barW, height: bh, rx: 3,
          fill: s.color,
          class: 'nda-chart-bar',
          tabindex: '0',
          role: 'button',
          'aria-label': xv + ' — ' + s.name + ': ' + formatWithUnit(formatted, s.unit)
        });

        function handleEnter() {
          var svgRect = svg.getBoundingClientRect();
          var ax = ((bx + barW / 2) / W) * svgRect.width;
          var ay = (by / H) * svgRect.height;
          showTooltip(
            shell,
            '<div class="nda-tip-title">' + escapeHtml(xv) + '</div>' +
              '<div class="nda-tip-row"><span class="nda-tip-dot" style="background:' + escapeHtml(s.color) + '"></span>' +
              '<span class="nda-tip-name">' + escapeHtml(s.name) + '</span>' +
              '<strong class="nda-tip-val">' + escapeHtml(formatWithUnit(formatted, s.unit)) + '</strong></div>',
            ax,
            ay
          );
        }

        rect.addEventListener('mouseenter', handleEnter);
        rect.addEventListener('focus', handleEnter);
        rect.addEventListener('mouseleave', function () { hideTooltip(shell); });
        rect.addEventListener('blur', function () { hideTooltip(shell); });
        svg.appendChild(rect);
      });
    });

    shell.stage.appendChild(svg);
  }

  // 4. Horizontal Ranking Bar Chart
  function renderHorizontalBar(container, config) {
    var shell = createCardShell(container, config);
    if (!shell) return;

    var sourceList = config.items || config.data ||
      (Array.isArray(config.series) && config.series[0] && config.series[0].data) || [];
    var rawItems = sourceList.map(function (it) {
      var rawV = it.value !== undefined ? it.value : it.y;
      var val = (rawV === null || rawV === undefined || rawV === '' || !isFinite(Number(rawV))) ? null : Number(rawV);
      return {
        label: it.label || it.name || it.x || 'Unknown',
        value: val,
        color: it.color || (config.colors && config.colors[0]) || PALETTE[0],
        highlight: Boolean(it.highlight),
        note: it.note || ''
      };
    });

    var sortMode = config.sort || (Array.isArray(config.series) ? 'none' : 'desc');
    if (sortMode === 'asc') {
      rawItems.sort(function (a, b) {
        if (!isFiniteNum(a.value)) return 1;
        if (!isFiniteNum(b.value)) return -1;
        return a.value - b.value;
      });
    } else if (sortMode !== 'none') {
      rawItems.sort(function (a, b) {
        if (!isFiniteNum(a.value)) return 1;
        if (!isFiniteNum(b.value)) return -1;
        return b.value - a.value;
      });
    }

    if (config.maxItems && rawItems.length > config.maxItems) {
      rawItems = rawItems.slice(0, config.maxItems);
    }

    var tableCols = [
      { key: 'rank', label: '#', numeric: true },
      { key: 'label', label: config.labelHeader || 'Category', numeric: false },
      {
        key: 'value',
        label: config.valueHeader || ('Value' + (config.unit ? ' (' + config.unit + ')' : '')),
        numeric: true,
        unit: config.unit,
        decimals: config.decimals,
        format: config.formatValue
      }
    ];
    var tableRows = rawItems.map(function (it, idx) {
      return { rank: idx + 1, label: it.label, value: it.value };
    });

    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableCols, tableRows, { caption: config.title || 'Ranking table' });
    });

    var validVals = rawItems.filter(function (i) { return isFiniteNum(i.value); }).map(function (i) { return i.value; });
    if (rawItems.length === 0 || validVals.length === 0) {
      renderEmptyState(shell);
      return;
    }

    if (rawItems.some(function (i) { return !isFiniteNum(i.value); })) {
      shell.setFootnote('N/A indicates entries with unpublished official values.');
    }

    var W = 720;
    var rowH = 30;
    var pad = { top: 12, right: 92, bottom: 26, left: config.labelWidth || 165 };
    var H = Math.max(180, pad.top + pad.bottom + rawItems.length * rowH);
    var plotW = W - pad.left - pad.right;

    var maxV = Math.max.apply(null, validVals);
    var minV = Math.min(0, Math.min.apply(null, validVals));
    var xAxis = niceTicks(minV, maxV, 4, true);

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || (config.title || 'Horizontal ranking bar chart')
    });

    function xPos(v) {
      return pad.left + ((v - xAxis.min) / (xAxis.max - xAxis.min)) * plotW;
    }

    xAxis.ticks.forEach(function (t) {
      var px = xPos(t);
      svg.appendChild(svgEl('line', {
        x1: px, y1: pad.top, x2: px, y2: H - pad.bottom,
        class: t === 0 ? 'nda-grid-zero' : 'chart-grid-line nda-grid-line'
      }));
      svg.appendChild(svgEl('text', {
        x: px, y: H - 8,
        'text-anchor': 'middle',
        class: 'chart-axis-text nda-axis-label'
      }, formatAxisTick(t)));
    });

    var zeroX = xPos(0);
    rawItems.forEach(function (it, idx) {
      var cy = pad.top + idx * rowH + rowH / 2;
      var truncLabel = it.label.length > 24 ? it.label.slice(0, 22) + '…' : it.label;
      svg.appendChild(svgEl('text', {
        x: pad.left - 10, y: cy + 4,
        'text-anchor': 'end',
        class: 'chart-axis-text nda-axis-label' + (it.highlight ? ' is-strong' : '')
      }, truncLabel));

      if (!isFiniteNum(it.value)) {
        svg.appendChild(svgEl('text', {
          x: zeroX + 8, y: cy + 4,
          class: 'nda-bar-val-label nda-na-tag'
        }, 'N/A'));
        return;
      }

      var vx = xPos(it.value);
      var bx = Math.min(zeroX, vx);
      var bw = Math.max(3, Math.abs(vx - zeroX));
      var bh = 18;
      var by = cy - bh / 2;
      var formatted = config.formatValue
        ? config.formatValue(it.value)
        : formatValue(it.value, config.unit, config.decimals);

      var rect = svgEl('rect', {
        x: bx, y: by, width: bw, height: bh, rx: 3,
        fill: it.highlight ? PALETTE[2] : it.color,
        class: 'nda-chart-bar',
        tabindex: '0',
        role: 'button',
        'aria-label': it.label + ': ' + formatWithUnit(formatted, config.unit)
      });

      svg.appendChild(rect);
      svg.appendChild(svgEl('text', {
        x: (it.value >= 0 ? bx + bw + 6 : bx - 6),
        y: cy + 4,
        'text-anchor': it.value >= 0 ? 'start' : 'end',
        class: 'chart-value-label nda-bar-val-label'
      }, formatted));

      function handleEnter() {
        var svgRect = svg.getBoundingClientRect();
        var ax = ((bx + bw) / W) * svgRect.width;
        var ay = (cy / H) * svgRect.height;
        showTooltip(
          shell,
          '<div class="nda-tip-title">' + escapeHtml(it.label) + '</div>' +
            '<div class="nda-tip-row"><strong class="nda-tip-val">' +
            escapeHtml(formatWithUnit(formatted, config.unit)) + '</strong></div>' +
            (it.note ? '<div class="nda-tip-note">' + escapeHtml(it.note) + '</div>' : ''),
          ax,
          ay
        );
      }

      rect.addEventListener('mouseenter', handleEnter);
      rect.addEventListener('focus', handleEnter);
      rect.addEventListener('mouseleave', function () { hideTooltip(shell); });
      rect.addEventListener('blur', function () { hideTooltip(shell); });
    });

    shell.stage.appendChild(svg);
  }

  // 5. Donut Chart
  function renderDonut(container, config) {
    var shell = createCardShell(container, config);
    if (!shell) return;

    var rawSegs = (config.segments || config.items || config.data || []).map(function (s, idx) {
      var val = (s.value === null || s.value === undefined || !isFinite(Number(s.value))) ? null : Math.max(0, Number(s.value));
      return {
        label: s.label || s.name || ('Segment ' + (idx + 1)),
        value: val,
        color: s.color || (config.colors && config.colors[idx]) || PALETTE[idx % PALETTE.length]
      };
    });

    var validSegs = rawSegs.filter(function (s) { return isFiniteNum(s.value) && s.value > 0; });
    var total = validSegs.reduce(function (acc, s) { return acc + s.value; }, 0);

    var tableCols = [
      { key: 'label', label: config.labelHeader || 'Category', numeric: false },
      { key: 'value', label: 'Value' + (config.unit ? ' (' + config.unit + ')' : ''), numeric: true, unit: config.unit, decimals: config.decimals },
      { key: 'share', label: 'Share (%)', numeric: true, decimals: 1 }
    ];
    var tableRows = rawSegs.map(function (s) {
      return {
        label: s.label,
        value: s.value,
        share: (isFiniteNum(s.value) && total > 0) ? (s.value / total) * 100 : null
      };
    });

    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableCols, tableRows, { caption: config.title || 'Composition table' });
    });

    if (validSegs.length === 0 || total <= 0) {
      renderEmptyState(shell);
      return;
    }

    var W = 540;
    var H = config.height || 290;
    var cx = 148;
    var cy = H / 2;
    var rOuter = Math.min(108, cy - 16);
    var rInner = rOuter * 0.58;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || (config.title || 'Composition donut chart')
    });

    function polarToCartesian(x, y, r, angleDeg) {
      var rad = ((angleDeg - 90) * Math.PI) / 180;
      return { x: x + r * Math.cos(rad), y: y + r * Math.sin(rad) };
    }

    function describeArcSlice(x, y, r1, r2, startAngle, endAngle) {
      var span = endAngle - startAngle;
      if (span >= 359.99) span = 359.99;
      var p1 = polarToCartesian(x, y, r2, startAngle);
      var p2 = polarToCartesian(x, y, r2, startAngle + span);
      var p3 = polarToCartesian(x, y, r1, startAngle + span);
      var p4 = polarToCartesian(x, y, r1, startAngle);
      var largeArc = span > 180 ? 1 : 0;
      return [
        'M', p1.x.toFixed(2), p1.y.toFixed(2),
        'A', r2, r2, 0, largeArc, 1, p2.x.toFixed(2), p2.y.toFixed(2),
        'L', p3.x.toFixed(2), p3.y.toFixed(2),
        'A', r1, r1, 0, largeArc, 0, p4.x.toFixed(2), p4.y.toFixed(2),
        'Z'
      ].join(' ');
    }

    var angle = 0;
    validSegs.forEach(function (seg, idx) {
      var share = seg.value / total;
      var sweep = share * 360;
      var midAngle = angle + sweep / 2;
      var path = svgEl('path', {
        d: describeArcSlice(cx, cy, rInner, rOuter, angle, angle + sweep),
        fill: seg.color,
        stroke: '#ffffff',
        'stroke-width': 2,
        class: 'nda-donut-slice',
        tabindex: '0',
        role: 'button',
        'aria-label': seg.label + ': ' + formatValue(seg.value, config.unit, config.decimals) + ' (' + (share * 100).toFixed(1) + '%)'
      });

      function onEnter() {
        var svgRect = svg.getBoundingClientRect();
        var pt = polarToCartesian(cx, cy, (rInner + rOuter) / 2, midAngle);
        showTooltip(
          shell,
          '<div class="nda-tip-title">' + escapeHtml(seg.label) + '</div>' +
            '<div class="nda-tip-row"><span class="nda-tip-dot" style="background:' + escapeHtml(seg.color) + '"></span>' +
            '<strong class="nda-tip-val">' + escapeHtml(formatValue(seg.value, config.unit, config.decimals)) +
            ' (' + (share * 100).toFixed(1) + '%)</strong></div>',
          (pt.x / W) * svgRect.width,
          (pt.y / H) * svgRect.height
        );
      }

      path.addEventListener('mouseenter', onEnter);
      path.addEventListener('focus', onEnter);
      path.addEventListener('mouseleave', function () { hideTooltip(shell); });
      path.addEventListener('blur', function () { hideTooltip(shell); });
      svg.appendChild(path);

      // Right-hand embedded SVG legend
      var ly = 34 + idx * 28;
      if (ly < H - 16) {
        svg.appendChild(svgEl('rect', { x: 288, y: ly - 10, width: 12, height: 12, rx: 3, fill: seg.color }));
        var lblTxt = seg.label.length > 22 ? seg.label.slice(0, 20) + '…' : seg.label;
        svg.appendChild(svgEl('text', { x: 308, y: ly, class: 'nda-donut-legend-label' }, lblTxt));
        svg.appendChild(svgEl('text', { x: W - 12, y: ly, 'text-anchor': 'end', class: 'nda-donut-legend-val' }, (share * 100).toFixed(1) + '%'));
      }

      angle += sweep;
    });

    // Center Total
    svg.appendChild(svgEl('text', {
      x: cx, y: cy - 6, 'text-anchor': 'middle', class: 'nda-donut-center-label'
    }, config.centerLabel || 'Total'));
    svg.appendChild(svgEl('text', {
      x: cx, y: cy + 16, 'text-anchor': 'middle', class: 'nda-donut-center-val'
    }, config.centerValue || formatValue(total, config.unit, config.decimals)));

    shell.stage.appendChild(svg);
  }

  // 6. Population Pyramid (Male Left, Female Right, 5-year cohorts)
  function renderPyramid(container, config) {
    var shell = createCardShell(container, config);
    if (!shell) return;

    var rawCohorts = (config.cohorts || config.data || []).map(function (c) {
      var usePop = config.unitMode === 'pop' && isFiniteNum(c.male_pop) && isFiniteNum(c.female_pop);
      return {
        age_group: c.age_group || c.label || '',
        male: usePop ? c.male_pop : (isFiniteNum(c.male_pct) ? c.male_pct : (isFiniteNum(c.male) ? c.male : null)),
        female: usePop ? c.female_pop : (isFiniteNum(c.female_pct) ? c.female_pct : (isFiniteNum(c.female) ? c.female : null)),
        male_pop: isFiniteNum(c.male_pop) ? c.male_pop : null,
        female_pop: isFiniteNum(c.female_pop) ? c.female_pop : null
      };
    });

    var unitSuffix = config.unitMode === 'pop' ? '' : '%';
    var tableCols = [
      { key: 'age_group', label: 'Age Cohort', numeric: false },
      { key: 'male', label: 'Male' + (unitSuffix ? ' (' + unitSuffix + ')' : ''), numeric: true, decimals: config.unitMode === 'pop' ? 0 : 2 },
      { key: 'female', label: 'Female' + (unitSuffix ? ' (' + unitSuffix + ')' : ''), numeric: true, decimals: config.unitMode === 'pop' ? 0 : 2 }
    ];
    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableCols, rawCohorts, {
        caption: config.title || 'Population pyramid table',
        defaultSortKey: null
      });
    });

    if (rawCohorts.length === 0) {
      renderEmptyState(shell);
      return;
    }

    // Order from youngest at bottom to oldest at top (reverse for SVG top-down drawing)
    var ordered = rawCohorts.slice().reverse();
    var maxSide = 0;
    ordered.forEach(function (c) {
      if (isFiniteNum(c.male) && c.male > maxSide) maxSide = c.male;
      if (isFiniteNum(c.female) && c.female > maxSide) maxSide = c.female;
    });
    if (maxSide <= 0) {
      renderEmptyState(shell);
      return;
    }

    var maleColor = (config.colors && config.colors[0]) || '#3478B8';
    var femaleColor = (config.colors && config.colors[1]) || '#159B79';
    renderLegend(shell, [
      { name: 'Male', color: maleColor },
      { name: 'Female', color: femaleColor }
    ]);

    var W = 720;
    var rowH = 21;
    var pad = { top: 28, right: 28, bottom: 32, left: 28 };
    var centerGap = 62;
    var halfW = (W - pad.left - pad.right - centerGap) / 2;
    var H = pad.top + pad.bottom + ordered.length * rowH;
    var leftAxisX = pad.left + halfW;
    var rightAxisX = leftAxisX + centerGap;

    var axisTicks = niceTicks(0, maxSide, 4, true);
    var domainMax = axisTicks.max;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || (config.title || 'Population Pyramid')
    });

    svg.appendChild(svgEl('text', { x: leftAxisX - halfW / 2, y: 16, 'text-anchor': 'middle', class: 'nda-axis-label is-strong' }, 'Male'));
    svg.appendChild(svgEl('text', { x: rightAxisX + halfW / 2, y: 16, 'text-anchor': 'middle', class: 'nda-axis-label is-strong' }, 'Female'));
    svg.appendChild(svgEl('text', { x: W / 2, y: 16, 'text-anchor': 'middle', class: 'chart-axis-text nda-axis-label' }, 'Age'));

    axisTicks.ticks.forEach(function (t) {
      var offset = (t / domainMax) * halfW;
      var lx = leftAxisX - offset;
      var rx = rightAxisX + offset;
      svg.appendChild(svgEl('line', { x1: lx, y1: pad.top, x2: lx, y2: H - pad.bottom, class: t === 0 ? 'nda-grid-zero' : 'chart-grid-line nda-grid-line' }));
      svg.appendChild(svgEl('line', { x1: rx, y1: pad.top, x2: rx, y2: H - pad.bottom, class: t === 0 ? 'nda-grid-zero' : 'chart-grid-line nda-grid-line' }));
      var lbl = formatAxisTick(t) + unitSuffix;
      svg.appendChild(svgEl('text', { x: lx, y: H - 10, 'text-anchor': 'middle', class: 'chart-axis-text nda-axis-label' }, lbl));
      if (t !== 0) {
        svg.appendChild(svgEl('text', { x: rx, y: H - 10, 'text-anchor': 'middle', class: 'chart-axis-text nda-axis-label' }, lbl));
      }
    });

    ordered.forEach(function (c, i) {
      var ry = pad.top + i * rowH;
      var bh = rowH - 5;
      var by = ry + 2.5;

      svg.appendChild(svgEl('text', {
        x: W / 2, y: ry + rowH / 2 + 4,
        'text-anchor': 'middle',
        class: 'chart-axis-text nda-axis-label'
      }, c.age_group));

      function attachCohortTip(rect, sideLabel, val, popVal) {
        function onEnter() {
          var svgRect = svg.getBoundingClientRect();
          var ax = ((sideLabel === 'Male' ? leftAxisX - 24 : rightAxisX + 24) / W) * svgRect.width;
          var ay = (by / H) * svgRect.height;
          var valTxt = formatWithUnit(formatValue(val, unitSuffix, config.unitMode === 'pop' ? 0 : 2), unitSuffix);
          var popExtra = isFiniteNum(popVal) && config.unitMode !== 'pop' ? (' (' + formatValue(popVal, '', 0) + ' people)') : '';
          showTooltip(
            shell,
            '<div class="nda-tip-title">Age ' + escapeHtml(c.age_group) + '</div>' +
              '<div class="nda-tip-row"><span class="nda-tip-dot" style="background:' + (sideLabel === 'Male' ? maleColor : femaleColor) + '"></span>' +
              '<span class="nda-tip-name">' + sideLabel + '</span>' +
              '<strong class="nda-tip-val">' + escapeHtml(valTxt + popExtra) + '</strong></div>',
            ax,
            ay
          );
        }
        rect.addEventListener('mouseenter', onEnter);
        rect.addEventListener('focus', onEnter);
        rect.addEventListener('mouseleave', function () { hideTooltip(shell); });
        rect.addEventListener('blur', function () { hideTooltip(shell); });
      }

      if (isFiniteNum(c.male)) {
        var mw = Math.max(2, (c.male / domainMax) * halfW);
        var mRect = svgEl('rect', {
          x: leftAxisX - mw, y: by, width: mw, height: bh, rx: 2,
          fill: maleColor, class: 'nda-chart-bar', tabindex: '0', role: 'button',
          'aria-label': 'Age ' + c.age_group + ' Male: ' + formatWithUnit(formatValue(c.male, unitSuffix, 2), unitSuffix)
        });
        attachCohortTip(mRect, 'Male', c.male, c.male_pop);
        svg.appendChild(mRect);
      }

      if (isFiniteNum(c.female)) {
        var fw = Math.max(2, (c.female / domainMax) * halfW);
        var fRect = svgEl('rect', {
          x: rightAxisX, y: by, width: fw, height: bh, rx: 2,
          fill: femaleColor, class: 'nda-chart-bar', tabindex: '0', role: 'button',
          'aria-label': 'Age ' + c.age_group + ' Female: ' + formatWithUnit(formatValue(c.female, unitSuffix, 2), unitSuffix)
        });
        attachCohortTip(fRect, 'Female', c.female, c.female_pop);
        svg.appendChild(fRect);
      }
    });

    shell.stage.appendChild(svg);
  }

  // 7. Comparative Chart (Indexed Base=100 or Dual-Axis comparison)
  function renderComparative(container, config) {
    var norm = normalizeSeriesConfig(config);
    var mode = config.mode || 'indexed';

    if (mode === 'indexed') {
      // Find base index where series has a non-zero valid value (prefer config.baseYear if given)
      var indexedSeries = norm.series.map(function (s) {
        var basePt = null;
        if (config.baseYear !== undefined) {
          for (var b = 0; b < s.data.length; b += 1) {
            if (String(s.data[b].x) === String(config.baseYear) && isFiniteNum(s.data[b].y) && s.data[b].y !== 0) {
              basePt = s.data[b];
              break;
            }
          }
        }
        if (!basePt) {
          for (var i = 0; i < s.data.length; i += 1) {
            if (isFiniteNum(s.data[i].y) && s.data[i].y !== 0) {
              basePt = s.data[i];
              break;
            }
          }
        }
        return {
          name: s.name + (basePt ? ' (' + basePt.x + '=100)' : ''),
          unit: 'Index (Base=100)',
          color: s.color,
          data: s.data.map(function (pt) {
            if (!basePt || !isFiniteNum(pt.y)) return { x: pt.x, y: null };
            return { x: pt.x, y: Number(((pt.y / basePt.y) * 100).toFixed(2)) };
          })
        };
      });

      var indexedCfg = Object.assign({}, config, {
        unit: 'Index (Base = 100)',
        series: indexedSeries,
        methodologyNote: (config.methodologyNote ? config.methodologyNote + ' · ' : '') +
          'Indexed to 100 at each series’ earliest valid non-zero observation for cross-unit comparison.'
      });
      renderLineOrArea(container, indexedCfg, false);
      return;
    }

    // Dual-axis comparison for 2 series with different scales
    var shell = createCardShell(container, config);
    if (!shell) return;

    var sA = norm.series[0];
    var sB = norm.series[1];
    if (!sA) {
      renderEmptyState(shell);
      return;
    }
    if (!sB) {
      renderLineOrArea(container, config, false);
      return;
    }

    var tableData = seriesToTableColumnsAndRows(norm, config);
    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableData.columns, tableData.rows, {
        caption: config.title || 'Comparative chart table',
        defaultSortKey: 'x',
        defaultSortDir: 'desc'
      });
    });

    var valsA = sA.data.filter(function (p) { return isFiniteNum(p.y); }).map(function (p) { return p.y; });
    var valsB = sB.data.filter(function (p) { return isFiniteNum(p.y); }).map(function (p) { return p.y; });
    if (valsA.length === 0 && valsB.length === 0) {
      renderEmptyState(shell);
      return;
    }

    renderLegend(shell, [sA, sB]);
    if (norm.hasMissing) shell.setFootnote('Gaps / N/A indicate years without published official observations.');

    var W = 720;
    var H = config.height || 310;
    var pad = { top: 24, right: 62, bottom: 40, left: 62 };
    var plotW = W - pad.left - pad.right;
    var plotH = H - pad.top - pad.bottom;

    var axA = niceTicks(Math.min.apply(null, valsA.length ? valsA : [0]), Math.max.apply(null, valsA.length ? valsA : [1]), 5, false);
    var axB = niceTicks(Math.min.apply(null, valsB.length ? valsB : [0]), Math.max.apply(null, valsB.length ? valsB : [1]), 5, false);

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || (config.title || 'Dual-axis comparative chart')
    });

    function xPos(i) {
      if (norm.xValues.length <= 1) return pad.left + plotW / 2;
      return pad.left + (i / (norm.xValues.length - 1)) * plotW;
    }
    function yPosA(v) { return pad.top + plotH - ((v - axA.min) / (axA.max - axA.min)) * plotH; }
    function yPosB(v) { return pad.top + plotH - ((v - axB.min) / (axB.max - axB.min)) * plotH; }

    axA.ticks.forEach(function (t) {
      var py = yPosA(t);
      svg.appendChild(svgEl('line', { x1: pad.left, y1: py, x2: W - pad.right, y2: py, class: 'chart-grid-line nda-grid-line' }));
      svg.appendChild(svgEl('text', { x: pad.left - 8, y: py + 4, 'text-anchor': 'end', class: 'chart-axis-text nda-axis-label', fill: sA.color }, formatAxisTick(t)));
    });
    axB.ticks.forEach(function (t) {
      var py = yPosB(t);
      svg.appendChild(svgEl('text', { x: W - pad.right + 8, y: py + 4, 'text-anchor': 'start', class: 'chart-axis-text nda-axis-label', fill: sB.color }, formatAxisTick(t)));
    });

    var stepX = Math.max(1, Math.ceil(norm.xValues.length / 8));
    norm.xValues.forEach(function (xv, i) {
      if (i === 0 || i === norm.xValues.length - 1 || i % stepX === 0) {
        svg.appendChild(svgEl('text', { x: xPos(i), y: H - 14, 'text-anchor': 'middle', class: 'chart-axis-text nda-axis-label' }, String(xv)));
      }
    });

    function drawDualSeries(s, yFn, dashed) {
      var segs = [];
      var cur = [];
      s.data.forEach(function (pt, i) {
        if (isFiniteNum(pt.y)) cur.push({ x: xPos(i), y: yFn(pt.y) });
        else if (cur.length) { segs.push(cur); cur = []; }
      });
      if (cur.length) segs.push(cur);
      segs.forEach(function (seg) {
        if (seg.length === 1) {
          svg.appendChild(svgEl('circle', { cx: seg[0].x, cy: seg[0].y, r: 4, fill: s.color }));
          return;
        }
        var d = seg.map(function (p, k) { return (k === 0 ? 'M' : 'L') + p.x.toFixed(1) + ',' + p.y.toFixed(1); }).join(' ');
        svg.appendChild(svgEl('path', {
          d: d, fill: 'none', stroke: s.color, 'stroke-width': 2.5,
          'stroke-dasharray': dashed ? '6 4' : null
        }));
      });
    }

    drawDualSeries(sA, yPosA, false);
    drawDualSeries(sB, yPosB, true);

    var colW = norm.xValues.length > 1 ? plotW / (norm.xValues.length - 1) : plotW;
    norm.xValues.forEach(function (xv, idx) {
      var px = xPos(idx);
      var hit = svgEl('rect', {
        x: Math.max(pad.left, px - colW / 2), y: pad.top,
        width: Math.max(6, colW), height: plotH,
        fill: 'transparent', tabindex: '0', role: 'button',
        'aria-label': xv + ' comparative values'
      });
      function onEnter() {
        var ptA = sA.data[idx];
        var ptB = sB.data[idx];
        var svgRect = svg.getBoundingClientRect();
        showTooltip(
          shell,
          '<div class="nda-tip-title">' + escapeHtml(xv) + '</div>' +
            '<div class="nda-tip-row"><span class="nda-tip-dot" style="background:' + sA.color + '"></span>' +
            '<span class="nda-tip-name">' + escapeHtml(sA.name) + '</span>' +
            '<strong class="nda-tip-val">' + escapeHtml(ptA && isFiniteNum(ptA.y) ? formatValue(ptA.y, sA.unit, config.decimals) : 'N/A') + '</strong></div>' +
            '<div class="nda-tip-row"><span class="nda-tip-dot" style="background:' + sB.color + '"></span>' +
            '<span class="nda-tip-name">' + escapeHtml(sB.name) + '</span>' +
            '<strong class="nda-tip-val">' + escapeHtml(ptB && isFiniteNum(ptB.y) ? formatValue(ptB.y, sB.unit, config.decimals) : 'N/A') + '</strong></div>',
          (px / W) * svgRect.width,
          (pad.top + plotH * 0.35) / H * svgRect.height
        );
      }
      hit.addEventListener('mouseenter', onEnter);
      hit.addEventListener('focus', onEnter);
      hit.addEventListener('blur', function () { hideTooltip(shell); });
      svg.appendChild(hit);
    });
    svg.addEventListener('mouseleave', function () { hideTooltip(shell); });
    shell.stage.appendChild(svg);
  }

  // 8. Matrix Heatmap (with explicit non-color value labels)
  function renderHeatmap(container, config) {
    var shell = createCardShell(container, config);
    if (!shell) return;

    var rowLabels = config.rows || [];
    var colLabels = config.cols || [];
    var cellsMap = {};
    var colStats = {};
    colLabels.forEach(function (c) { colStats[c] = { min: Infinity, max: -Infinity }; });

    (config.cells || []).forEach(function (cell) {
      var k = cell.row + '||' + cell.col;
      var val = (cell.value === null || cell.value === undefined || !isFinite(Number(cell.value))) ? null : Number(cell.value);
      cellsMap[k] = { value: val, formatted: cell.formatted || null, note: cell.note || '' };
      if (isFiniteNum(val) && colStats[cell.col]) {
        if (val < colStats[cell.col].min) colStats[cell.col].min = val;
        if (val > colStats[cell.col].max) colStats[cell.col].max = val;
      }
    });

    var tableCols = [{ key: 'row', label: config.rowHeader || 'Region / Category', numeric: false }].concat(
      colLabels.map(function (c, i) { return { key: 'c_' + i, label: c, numeric: true }; })
    );
    var tableRows = rowLabels.map(function (r) {
      var obj = { row: r };
      colLabels.forEach(function (c, i) {
        var found = cellsMap[r + '||' + c];
        obj['c_' + i] = found ? found.value : null;
      });
      return obj;
    });

    shell.bindTableToggle(function (tWrap) {
      buildDataTable(tWrap, tableCols, tableRows, { caption: config.title || 'Heatmap matrix table' });
    });

    if (rowLabels.length === 0 || colLabels.length === 0) {
      renderEmptyState(shell);
      return;
    }

    var W = Math.max(660, 180 + colLabels.length * 105);
    var rowH = 38;
    var pad = { top: 44, right: 16, bottom: 16, left: 165 };
    var H = pad.top + pad.bottom + rowLabels.length * rowH;
    var cellW = (W - pad.left - pad.right) / colLabels.length;

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'chart-svg nda-chart-svg',
      role: 'img',
      'aria-label': config.ariaLabel || (config.title || 'Matrix heatmap')
    });

    colLabels.forEach(function (c, ci) {
      var cx = pad.left + ci * cellW + cellW / 2;
      var lbl = c.length > 16 ? c.slice(0, 14) + '…' : c;
      svg.appendChild(svgEl('text', {
        x: cx, y: 26, 'text-anchor': 'middle', class: 'nda-axis-label is-strong'
      }, lbl));
    });

    rowLabels.forEach(function (r, ri) {
      var ry = pad.top + ri * rowH;
      var rLbl = r.length > 22 ? r.slice(0, 20) + '…' : r;
      svg.appendChild(svgEl('text', {
        x: pad.left - 10, y: ry + rowH / 2 + 4, 'text-anchor': 'end', class: 'chart-axis-text nda-axis-label'
      }, rLbl));

      colLabels.forEach(function (c, ci) {
        var cx = pad.left + ci * cellW;
        var entry = cellsMap[r + '||' + c] || { value: null };
        var stat = colStats[c];
        var ratio = 0.5;
        if (isFiniteNum(entry.value) && stat && stat.max > stat.min) {
          ratio = (entry.value - stat.min) / (stat.max - stat.min);
        }
        if (config.invertCols && config.invertCols[c]) ratio = 1 - ratio;

        var fillColor = !isFiniteNum(entry.value)
          ? 'rgba(119,135,154,0.16)'
          : 'rgba(52,120,184,' + (0.14 + ratio * 0.72).toFixed(2) + ')';
        var txtColor = (!isFiniteNum(entry.value) || ratio < 0.58) ? 'var(--text-primary, #101D2E)' : '#FFFFFF';
        var displayTxt = !isFiniteNum(entry.value)
          ? 'N/A'
          : (entry.formatted || formatValue(entry.value, '', config.decimals));

        var rect = svgEl('rect', {
          x: cx + 2, y: ry + 2, width: cellW - 4, height: rowH - 4, rx: 5,
          fill: fillColor,
          stroke: 'var(--border-subtle, #DDE3EA)',
          'stroke-width': 1,
          class: 'nda-heatmap-cell',
          tabindex: '0',
          role: 'button',
          'aria-label': r + ' — ' + c + ': ' + displayTxt
        });
        svg.appendChild(rect);
        svg.appendChild(svgEl('text', {
          x: cx + cellW / 2, y: ry + rowH / 2 + 4,
          'text-anchor': 'middle',
          fill: txtColor,
          class: 'nda-heatmap-val'
        }, displayTxt));

        function onEnter() {
          var svgRect = svg.getBoundingClientRect();
          showTooltip(
            shell,
            '<div class="nda-tip-title">' + escapeHtml(r) + '</div>' +
              '<div class="nda-tip-row"><span class="nda-tip-name">' + escapeHtml(c) + '</span>' +
              '<strong class="nda-tip-val">' + escapeHtml(displayTxt) + '</strong></div>' +
              (entry.note ? '<div class="nda-tip-note">' + escapeHtml(entry.note) + '</div>' : ''),
            ((cx + cellW / 2) / W) * svgRect.width,
            (ry / H) * svgRect.height
          );
        }
        rect.addEventListener('mouseenter', onEnter);
        rect.addEventListener('focus', onEnter);
        rect.addEventListener('mouseleave', function () { hideTooltip(shell); });
        rect.addEventListener('blur', function () { hideTooltip(shell); });
      });
    });

    shell.stage.appendChild(svg);
  }

  // 9. Standalone Accessible Sortable Data Table
  function renderTable(container, config) {
    var shell = createCardShell(container, config, { noToggle: true });
    if (!shell) return;
    shell.stage.hidden = true;
    shell.tableWrap.hidden = false;
    buildDataTable(shell.tableWrap, config.columns || [], config.rows || [], {
      caption: config.title || 'Statistical data table',
      defaultSortKey: config.defaultSortKey || null,
      defaultSortDir: config.defaultSortDir || 'desc',
      onRowClick: config.onRowClick
    });
  }

  // 10. Lightweight Sparkline (for KPI cards & compact inline trends)
  function renderSparkline(container, config) {
    var root = resolveContainer(container);
    if (!root) return;
    root.innerHTML = '';

    var pts = (config.series || config.data || []).map(function (d, i) {
      if (typeof d === 'number') return { x: i, y: isFiniteNum(d) ? d : null };
      var val = d.y !== undefined ? d.y : d.value;
      return { x: d.year !== undefined ? d.year : (d.x !== undefined ? d.x : i), y: isFiniteNum(Number(val)) ? Number(val) : null };
    }).filter(function (p) { return isFiniteNum(p.y); });

    if (pts.length < 2) {
      var span = document.createElement('span');
      span.className = 'nda-sparkline-na';
      span.textContent = 'N/A';
      root.appendChild(span);
      return;
    }

    var W = config.width || 120;
    var H = config.height || 34;
    var pad = 4;
    var ys = pts.map(function (p) { return p.y; });
    var minY = Math.min.apply(null, ys);
    var maxY = Math.max.apply(null, ys);
    if (minY === maxY) { minY -= 1; maxY += 1; }
    var color = config.color || PALETTE[0];

    var svg = svgEl('svg', {
      viewBox: '0 0 ' + W + ' ' + H,
      class: 'nda-sparkline-svg',
      role: 'img',
      'aria-label': config.ariaLabel || ('Trend from ' + pts[0].x + ' to ' + pts[pts.length - 1].x)
    });

    var d = pts.map(function (p, i) {
      var px = pad + (i / (pts.length - 1)) * (W - pad * 2);
      var py = pad + (H - pad * 2) - ((p.y - minY) / (maxY - minY)) * (H - pad * 2);
      return (i === 0 ? 'M' : 'L') + px.toFixed(1) + ',' + py.toFixed(1);
    }).join(' ');

    svg.appendChild(svgEl('path', {
      d: d, fill: 'none', stroke: color, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
    }));
    var last = pts[pts.length - 1];
    var lx = W - pad;
    var ly = pad + (H - pad * 2) - ((last.y - minY) / (maxY - minY)) * (H - pad * 2);
    svg.appendChild(svgEl('circle', { cx: lx, cy: ly, r: 2.8, fill: color }));
    root.appendChild(svg);
  }

  NA.charts = {
    PALETTE: PALETTE,
    formatValue: formatValue,
    line: function (container, config) { return renderLineOrArea(container, config || {}, false); },
    area: function (container, config) { return renderLineOrArea(container, config || {}, true); },
    bar: function (container, config) { return renderBar(container, config || {}); },
    horizontalBar: function (container, config) { return renderHorizontalBar(container, config || {}); },
    donut: function (container, config) { return renderDonut(container, config || {}); },
    pyramid: function (container, config) { return renderPyramid(container, config || {}); },
    comparative: function (container, config) { return renderComparative(container, config || {}); },
    heatmap: function (container, config) { return renderHeatmap(container, config || {}); },
    table: function (container, config) { return renderTable(container, config || {}); },
    sparkline: function (container, config) { return renderSparkline(container, config || {}); }
  };
})(window);
