(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});
  NA.views = NA.views || {};

  // Geographic Archipelago Cartogram coordinates (col, row) for all 38 Indonesian provinces
  var CARTOGRAM_LAYOUT = [
    // Sumatra (10)
    { abbr: 'AC', col: 0, row: 0, region: 'Sumatra', names: ['aceh', 'nad'] },
    { abbr: 'SU', col: 0, row: 1, region: 'Sumatra', names: ['north sumatra', 'sumatera utara', 'sumut'] },
    { abbr: 'KR', col: 1, row: 1, region: 'Sumatra', names: ['riau islands', 'kepulauan riau', 'kepri'] },
    { abbr: 'SB', col: 0, row: 2, region: 'Sumatra', names: ['west sumatra', 'sumatera barat', 'sumbar'] },
    { abbr: 'RI', col: 1, row: 2, region: 'Sumatra', names: ['riau'] },
    { abbr: 'JA', col: 1, row: 3, region: 'Sumatra', names: ['jambi'] },
    { abbr: 'BB', col: 2, row: 3, region: 'Sumatra', names: ['bangka belitung', 'bangka belitung islands', 'kepulauan bangka belitung'] },
    { abbr: 'BE', col: 1, row: 4, region: 'Sumatra', names: ['bengkulu'] },
    { abbr: 'SS', col: 2, row: 4, region: 'Sumatra', names: ['south sumatra', 'sumatera selatan', 'sumsel'] },
    { abbr: 'LA', col: 2, row: 5, region: 'Sumatra', names: ['lampung'] },

    // Java (6)
    { abbr: 'BT', col: 2, row: 6, region: 'Java', names: ['banten'] },
    { abbr: 'JK', col: 3, row: 5, region: 'Java', names: ['dki jakarta', 'jakarta'] },
    { abbr: 'JB', col: 3, row: 6, region: 'Java', names: ['west java', 'jawa barat', 'jabar'] },
    { abbr: 'JT', col: 4, row: 6, region: 'Java', names: ['central java', 'jawa tengah', 'jateng'] },
    { abbr: 'YO', col: 4, row: 7, region: 'Java', names: ['di yogyakarta', 'yogyakarta', 'diy'] },
    { abbr: 'JI', col: 5, row: 6, region: 'Java', names: ['east java', 'jawa timur', 'jatim'] },

    // Bali & Nusa Tenggara (3)
    { abbr: 'BA', col: 6, row: 6, region: 'Bali & Nusa Tenggara', names: ['bali'] },
    { abbr: 'NB', col: 7, row: 6, region: 'Bali & Nusa Tenggara', names: ['west nusa tenggara', 'nusa tenggara barat', 'ntb'] },
    { abbr: 'NT', col: 8, row: 6, region: 'Bali & Nusa Tenggara', names: ['east nusa tenggara', 'nusa tenggara timur', 'ntt'] },

    // Kalimantan (5)
    { abbr: 'KU', col: 6, row: 1, region: 'Kalimantan', names: ['north kalimantan', 'kalimantan utara', 'kaltara'] },
    { abbr: 'KB', col: 5, row: 2, region: 'Kalimantan', names: ['west kalimantan', 'kalimantan barat', 'kalbar'] },
    { abbr: 'KT', col: 6, row: 2, region: 'Kalimantan', names: ['central kalimantan', 'kalimantan tengah', 'kalteng'] },
    { abbr: 'KI', col: 7, row: 2, region: 'Kalimantan', names: ['east kalimantan', 'kalimantan timur', 'kaltim'] },
    { abbr: 'KS', col: 6, row: 3, region: 'Kalimantan', names: ['south kalimantan', 'kalimantan selatan', 'kalsel'] },

    // Sulawesi (6)
    { abbr: 'GO', col: 10, row: 1, region: 'Sulawesi', names: ['gorontalo'] },
    { abbr: 'SA', col: 11, row: 1, region: 'Sulawesi', names: ['north sulawesi', 'sulawesi utara', 'sulut'] },
    { abbr: 'ST', col: 9, row: 2, region: 'Sulawesi', names: ['central sulawesi', 'sulawesi tengah', 'sulteng'] },
    { abbr: 'SR', col: 9, row: 3, region: 'Sulawesi', names: ['west sulawesi', 'sulawesi barat', 'sulbar'] },
    { abbr: 'SG', col: 10, row: 3, region: 'Sulawesi', names: ['southeast sulawesi', 'sulawesi tenggara', 'sultra'] },
    { abbr: 'SN', col: 9, row: 4, region: 'Sulawesi', names: ['south sulawesi', 'sulawesi selatan', 'sulsel'] },

    // Maluku (2)
    { abbr: 'MU', col: 12, row: 2, region: 'Maluku', names: ['north maluku', 'maluku utara', 'malut'] },
    { abbr: 'MA', col: 12, row: 4, region: 'Maluku', names: ['maluku'] },

    // Papua (6)
    { abbr: 'PD', col: 14, row: 2, region: 'Papua', names: ['southwest papua', 'papua barat daya'] },
    { abbr: 'PB', col: 15, row: 2, region: 'Papua', names: ['west papua', 'papua barat'] },
    { abbr: 'PA', col: 15, row: 3, region: 'Papua', names: ['papua'] },
    { abbr: 'PT', col: 14, row: 4, region: 'Papua', names: ['central papua', 'papua tengah'] },
    { abbr: 'PP', col: 15, row: 4, region: 'Papua', names: ['highland papua', 'papua pegunungan'] },
    { abbr: 'PS', col: 15, row: 5, region: 'Papua', names: ['south papua', 'papua selatan'] }
  ];

  var METRICS = [
    { key: 'hdi', label: 'Human Development Index (IPM)', short: 'HDI', unit: 'Index (0–100)', decimals: 2, invert: false },
    { key: 'grdp_billion_idr', label: 'GRDP (Current Prices)', short: 'GRDP', unit: 'Billion IDR', decimals: 0, invert: false },
    { key: 'grdp_per_capita_thousand_idr', label: 'GRDP per Capita', short: 'GRDP/Capita', unit: 'Thousand IDR', decimals: 0, invert: false },
    { key: 'grdp_growth_pct', label: 'GRDP Real Growth Rate', short: 'GRDP Growth', unit: '%', decimals: 2, invert: false },
    { key: 'population', label: 'Population', short: 'Population', unit: 'People', decimals: 0, invert: false },
    { key: 'poverty_rate_pct', label: 'Poverty Rate (P0)', short: 'Poverty', unit: '%', decimals: 2, invert: true },
    { key: 'life_expectancy_years', label: 'Life Expectancy at Birth', short: 'Life Exp.', unit: 'Years', decimals: 2, invert: false },
    { key: 'unemployment_rate_pct', label: 'Open Unemployment Rate', short: 'Unemp.', unit: '%', decimals: 2, invert: true },
    { key: 'mean_years_schooling', label: 'Mean Years of Schooling', short: 'Schooling', unit: 'Years', decimals: 2, invert: false },
    { key: 'literacy_rate_pct', label: 'Adult Literacy Rate', short: 'Literacy', unit: '%', decimals: 2, invert: false },
    { key: 'gini_ratio', label: 'Gini Ratio', short: 'Gini', unit: 'Index (0–1)', decimals: 3, invert: true }
  ];

  var ISLAND_REGIONS = ['All', 'Sumatra', 'Java', 'Bali & Nusa Tenggara', 'Kalimantan', 'Sulawesi', 'Maluku', 'Papua'];

  var SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, text) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (var k in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, k) && attrs[k] !== undefined && attrs[k] !== null) {
          el.setAttribute(k, String(attrs[k]));
        }
      }
    }
    if (text !== undefined && text !== null) el.textContent = String(text);
    return el;
  }

  function isFiniteNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function normalizeName(s) {
    return String(s || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function findLayoutForProvince(prov) {
    var pNorm = normalizeName(prov.name);
    var pCode = String(prov.code || '').toUpperCase();
    for (var i = 0; i < CARTOGRAM_LAYOUT.length; i += 1) {
      var slot = CARTOGRAM_LAYOUT[i];
      if (pCode && slot.abbr === pCode) return slot;
      for (var j = 0; j < slot.names.length; j += 1) {
        if (pNorm === slot.names[j]) return slot;
      }
    }
    for (var k = 0; k < CARTOGRAM_LAYOUT.length; k += 1) {
      var s2 = CARTOGRAM_LAYOUT[k];
      for (var m = 0; m < s2.names.length; m += 1) {
        if (pNorm.indexOf(s2.names[m]) !== -1) return s2;
      }
    }
    return null;
  }

  function getMetricValue(prov, key) {
    if (!prov || !prov.indicators) return null;
    var v = prov.indicators[key];
    return (v === null || v === undefined || !isFinite(Number(v))) ? null : Number(v);
  }

  function formatCompactTile(val, metric) {
    if (!isFiniteNum(val)) return 'N/A';
    if (metric.key === 'population') {
      if (val >= 1e6) return (val / 1e6).toFixed(1) + 'M';
      if (val >= 1e3) return (val / 1e3).toFixed(0) + 'K';
      return String(Math.round(val));
    }
    if (metric.key === 'grdp_billion_idr') {
      if (val >= 1e3) return Math.round(val / 1e3) + 'T';
      return Math.round(val) + 'B';
    }
    if (metric.key === 'grdp_per_capita_thousand_idr') {
      return Math.round(val / 1000) + 'M';
    }
    if (metric.key === 'gini_ratio') return val.toFixed(2);
    if (metric.unit === '%') return val.toFixed(1) + '%';
    return val.toFixed(1);
  }

  function interpolateColor(ratio, invert) {
    var r = Math.max(0, Math.min(1, ratio));
    var stops = invert
      ? [
          [254, 243, 199], // soft cream
          [245, 158, 11],  // warm amber
          [192, 86, 75],   // terracotta
          [127, 29, 29]    // deep crimson
        ]
      : [
          [220, 234, 247], // soft ice blue
          [110, 168, 218], // sky atlas
          [52, 120, 184],  // atlas blue
          [23, 44, 70]     // deep navy
        ];
    var scaled = r * (stops.length - 1);
    var idx = Math.min(stops.length - 2, Math.floor(scaled));
    var t = scaled - idx;
    var c0 = stops[idx];
    var c1 = stops[idx + 1];
    var rr = Math.round(c0[0] + (c1[0] - c0[0]) * t);
    var gg = Math.round(c0[1] + (c1[1] - c0[1]) * t);
    var bb = Math.round(c0[2] + (c1[2] - c0[2]) * t);
    return 'rgb(' + rr + ',' + gg + ',' + bb + ')';
  }

  NA.views.renderRegions = function (container) {
    if (!container) return;
    container.innerHTML = '';

    var regData = NA.data.getRegions();
    var provinces = (regData && Array.isArray(regData.provinces)) ? regData.provinces.slice() : [];
    var national = (regData && regData.national) ? regData.national : null;

    var availableMetrics = METRICS.filter(function (m) {
      return provinces.some(function (p) { return isFiniteNum(getMetricValue(p, m.key)); });
    });
    if (availableMetrics.length === 0) availableMetrics = METRICS.slice();

    // Default selected province: DKI Jakarta or first province
    var defaultProv = provinces.filter(function (p) {
      return normalizeName(p.name).indexOf('jakarta') !== -1;
    })[0] || provinces[0] || null;

    var state = {
      metricKey: availableMetrics[0].key,
      regionFilter: 'All',
      searchQuery: '',
      selectedCode: defaultProv ? (defaultProv.code || defaultProv.name) : null,
      compareList: provinces.slice(0, 2).map(function (p) { return p.code || p.name; })
    };

    var root = document.createElement('div');
    root.className = 'view-stack';
    container.appendChild(root);

    // Header
    var header = document.createElement('header');
    header.className = 'section-header';
    header.innerHTML =
      '<div>' +
      '<p class="section-eyebrow">Archipelago &amp; Subnational Atlas</p>' +
      '<h1 class="section-title">Regional Statistics: All 38 Provinces</h1>' +
      '<p class="section-lead">Provincial disparities across Indonesia’s 7 island regions (including the 38-province administrative structure established in 2022). Explore the schematic archipelago cartogram, inspect individual provinces, and compare up to 3 provinces side by side.</p>' +
      '</div>' +
      '<div class="section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="reg-export-csv">Export 38 Provinces CSV</button>' +
      '</div>';
    root.appendChild(header);

    // Filter Controls
    var filterHost = document.createElement('div');
    root.appendChild(filterHost);

    // Cartogram + Detail Workspace
    var workspace = document.createElement('div');
    workspace.className = 'regional-workspace';
    var cartoPanel = document.createElement('section');
    cartoPanel.className = 'cartogram-panel';
    var detailPanel = document.createElement('aside');
    detailPanel.className = 'province-detail-panel';
    detailPanel.setAttribute('aria-label', 'Selected province details');
    workspace.appendChild(cartoPanel);
    workspace.appendChild(detailPanel);
    root.appendChild(workspace);

    // Multi-province comparison section
    var compareSection = document.createElement('section');
    compareSection.className = 'panel-card';
    root.appendChild(compareSection);

    // Island Region Heatmap + Top/Bottom Ranking
    var subGrid = document.createElement('div');
    subGrid.className = 'grid-2';
    var heatmapHost = document.createElement('div');
    var rankChartHost = document.createElement('div');
    subGrid.appendChild(heatmapHost);
    subGrid.appendChild(rankChartHost);
    root.appendChild(subGrid);

    // Full 38-province sortable table
    var tableHost = document.createElement('div');
    root.appendChild(tableHost);

    function provKey(p) {
      return p.code || p.name;
    }

    function getSelectedProvince() {
      return provinces.filter(function (p) { return provKey(p) === state.selectedCode; })[0] || provinces[0] || null;
    }

    function getFilteredProvinces() {
      var q = state.searchQuery.trim().toLowerCase();
      return provinces.filter(function (p) {
        if (state.regionFilter !== 'All' && p.island_region !== state.regionFilter) return false;
        if (q) {
          var hay = (p.name + ' ' + (p.capital || '') + ' ' + (p.island_region || '') + ' ' + (p.code || '')).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
    }

    function getActiveMetric() {
      return availableMetrics.filter(function (m) { return m.key === state.metricKey; })[0] || availableMetrics[0];
    }

    NA.filters.createFilterBar(filterHost, {
      ariaLabel: 'Regional filters and map metric selector',
      search: {
        id: 'searchQuery',
        label: 'Search Province or Capital',
        placeholder: 'e.g. Jakarta, Bali, Papua, Surabaya...',
        value: state.searchQuery
      },
      selects: [
        {
          id: 'metricKey',
          label: 'Cartogram & Ranking Metric',
          value: state.metricKey,
          options: availableMetrics.map(function (m) {
            return { value: m.key, label: m.label + ' (' + m.unit + ')' };
          })
        },
        {
          id: 'regionFilter',
          label: 'Island Region',
          value: state.regionFilter,
          options: ISLAND_REGIONS.map(function (r) {
            var cnt = r === 'All' ? provinces.length : provinces.filter(function (p) { return p.island_region === r; }).length;
            return { value: r, label: r + ' (' + cnt + ')' };
          })
        }
      ],
      showReset: true
    }, function (next) {
      state.searchQuery = next.searchQuery || '';
      state.metricKey = next.metricKey || availableMetrics[0].key;
      state.regionFilter = next.regionFilter || 'All';
      renderAll();
    });

    function renderCartogram() {
      cartoPanel.innerHTML = '';
      var metric = getActiveMetric();
      var vals = provinces.map(function (p) { return getMetricValue(p, metric.key); }).filter(isFiniteNum);
      var minV = vals.length ? Math.min.apply(null, vals) : 0;
      var maxV = vals.length ? Math.max.apply(null, vals) : 1;

      var headDiv = document.createElement('div');
      headDiv.className = 'chart-header';
      headDiv.style.marginBottom = '10px';
      headDiv.innerHTML =
        '<div class="chart-title-group">' +
        '<h2 class="chart-title">Schematic Regional Cartogram of Indonesia (38 Provinces)</h2>' +
        '<p class="chart-subtitle">Schematic archipelago tile map colored by <strong>' + escapeHtml(metric.label) + '</strong>. Tile positions reflect relative geography across 7 island regions (not land area or administrative boundary polygons).</p>' +
        '</div>' +
        '<span class="chart-unit">' + escapeHtml(metric.unit) + '</span>';
      cartoPanel.appendChild(headDiv);

      var stage = document.createElement('div');
      stage.className = 'chart-body';
      var tooltip = document.createElement('div');
      tooltip.className = 'chart-tooltip is-hidden';
      tooltip.setAttribute('role', 'status');
      tooltip.setAttribute('aria-live', 'polite');
      stage.appendChild(tooltip);

      var cellW = 54;
      var cellH = 48;
      var gap = 5;
      var padX = 16;
      var padY = 26;
      var W = padX * 2 + 16 * (cellW + gap);
      var H = padY * 2 + 8 * (cellH + gap) + 18;

      var svg = svgEl('svg', {
        viewBox: '0 0 ' + W + ' ' + H,
        class: 'chart-svg',
        role: 'img',
        'aria-label': 'Schematic Regional Cartogram of Indonesia showing all 38 provinces colored by ' + metric.label
      });

      // Island-region guide labels
      var islandGuides = [
        { label: 'SUMATRA', x: padX + 0.5 * (cellW + gap), y: 16 },
        { label: 'KALIMANTAN', x: padX + 5.2 * (cellW + gap), y: 16 },
        { label: 'SULAWESI', x: padX + 9.4 * (cellW + gap), y: 16 },
        { label: 'MALUKU', x: padX + 12 * (cellW + gap), y: 54 },
        { label: 'PAPUA', x: padX + 14.3 * (cellW + gap), y: 54 },
        { label: 'JAVA', x: padX + 3.2 * (cellW + gap), y: padY + 7.75 * (cellH + gap) },
        { label: 'BALI & NUSA TENGGARA', x: padX + 6.2 * (cellW + gap), y: padY + 7.75 * (cellH + gap) }
      ];
      islandGuides.forEach(function (g) {
        svg.appendChild(svgEl('text', {
          x: g.x, y: g.y,
          class: 'chart-axis-text',
          style: 'font-size:10px;font-weight:700;letter-spacing:0.06em;'
        }, g.label));
      });

      var filteredSet = {};
      getFilteredProvinces().forEach(function (p) { filteredSet[provKey(p)] = true; });

      var hasNull = false;
      provinces.forEach(function (prov) {
        var slot = findLayoutForProvince(prov);
        if (!slot) return;
        var val = getMetricValue(prov, metric.key);
        if (!isFiniteNum(val)) hasNull = true;

        var x = padX + slot.col * (cellW + gap);
        var y = padY + slot.row * (cellH + gap);
        var isMatch = filteredSet[provKey(prov)];
        var isSelected = provKey(prov) === state.selectedCode;

        var ratio = (isFiniteNum(val) && maxV > minV) ? (val - minV) / (maxV - minV) : 0.5;
        var fillColor = isFiniteNum(val) ? interpolateColor(ratio, metric.invert) : 'var(--bg-surface-alt, #EDF0EC)';
        var isDarkTile = isFiniteNum(val) && ((!metric.invert && ratio > 0.52) || (metric.invert && ratio > 0.55));
        var txtColor = isDarkTile ? '#FFFFFF' : '#101D2E';
        if (!isFiniteNum(val)) txtColor = 'var(--text-muted, #5A6B7E)';

        var group = svgEl('g', {
          class: 'province-tile' + (isSelected ? ' is-selected' : ''),
          opacity: isMatch ? '1' : '0.28',
          tabindex: '0',
          role: 'button',
          'aria-label': prov.name + ' (' + prov.island_region + ') — ' + metric.short + ': ' +
            (isFiniteNum(val) ? NA.data.formatNumber(val, metric.unit, metric.decimals) : 'N/A')
        });

        var rect = svgEl('rect', {
          x: x, y: y, width: cellW, height: cellH, rx: 7,
          fill: fillColor,
          stroke: isSelected ? '#D5A64A' : 'rgba(16,29,46,0.22)',
          'stroke-width': isSelected ? 3 : 1,
          'stroke-dasharray': isFiniteNum(val) ? null : '3 2'
        });
        group.appendChild(rect);

        group.appendChild(svgEl('text', {
          x: x + cellW / 2, y: y + 19,
          'text-anchor': 'middle',
          fill: txtColor,
          style: 'font-size:11px;font-weight:800;pointer-events:none;'
        }, slot.abbr));

        group.appendChild(svgEl('text', {
          x: x + cellW / 2, y: y + 35,
          'text-anchor': 'middle',
          fill: txtColor,
          style: 'font-size:10px;font-weight:600;font-variant-numeric:tabular-nums;pointer-events:none;'
        }, formatCompactTile(val, metric)));

        function showTip() {
          var svgRect = svg.getBoundingClientRect();
          var ax = ((x + cellW / 2) / W) * svgRect.width;
          var ay = (y / H) * svgRect.height;
          var fmtVal = isFiniteNum(val) ? NA.data.formatNumber(val, metric.unit, metric.decimals) : '';
          var valTxt = isFiniteNum(val) ? (fmtVal + (metric.unit && metric.unit !== '%' ? ' ' + metric.unit : '')) : 'N/A (not separately published)';
          tooltip.innerHTML =
            '<div class="nda-tip-title">' + escapeHtml(prov.name) + '</div>' +
            '<div class="nda-tip-row"><span class="nda-tip-name">' + escapeHtml(prov.island_region) + '</span>' +
            '<strong class="nda-tip-val">' + escapeHtml(valTxt) + '</strong></div>' +
            '<div class="nda-tip-note">Click to inspect full provincial profile</div>';
          tooltip.classList.remove('is-hidden');
          var tipRect = tooltip.getBoundingClientRect();
          var left = Math.max(8, Math.min(svgRect.width - tipRect.width - 8, ax - tipRect.width / 2));
          var top = Math.max(8, ay - tipRect.height - 8);
          tooltip.style.left = left + 'px';
          tooltip.style.top = top + 'px';
        }

        function hideTip() {
          tooltip.classList.add('is-hidden');
        }

        function selectProv() {
          state.selectedCode = provKey(prov);
          renderCartogram();
          renderDetailPanel();
        }

        group.addEventListener('mouseenter', showTip);
        group.addEventListener('focus', showTip);
        group.addEventListener('mouseleave', hideTip);
        group.addEventListener('blur', hideTip);
        group.addEventListener('click', selectProv);
        group.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectProv();
          }
        });
        svg.appendChild(group);
      });

      stage.appendChild(svg);
      cartoPanel.appendChild(stage);

      // Legend & Attribution Footer
      var legendBar = document.createElement('div');
      legendBar.className = 'chart-footer';
      legendBar.style.marginTop = '10px';
      var minTxt = vals.length ? NA.data.formatNumber(minV, metric.unit, metric.decimals) : 'N/A';
      var maxTxt = vals.length ? NA.data.formatNumber(maxV, metric.unit, metric.decimals) : 'N/A';
      legendBar.innerHTML =
        '<span style="display:inline-flex;align-items:center;gap:8px;">' +
        '<span>Low (' + escapeHtml(minTxt) + ')</span>' +
        '<span style="display:inline-block;width:90px;height:10px;border-radius:99px;background:linear-gradient(90deg,' +
        interpolateColor(0, metric.invert) + ',' + interpolateColor(0.5, metric.invert) + ',' + interpolateColor(1, metric.invert) + ');"></span>' +
        '<span>High (' + escapeHtml(maxTxt) + ')</span>' +
        (hasNull ? '<span>&bull; Dashed = N/A</span>' : '') +
        '</span>' +
        '<span>Source: BPS Statistics Indonesia (38 Provinces)</span>';
      cartoPanel.appendChild(legendBar);
    }

    function renderDetailPanel() {
      var prov = getSelectedProvince();
      if (!prov) {
        detailPanel.innerHTML = '<div class="chart-empty">No provincial data available.</div>';
        return;
      }
      var pId = provKey(prov);
      var inCompare = state.compareList.indexOf(pId) !== -1;

      var rowsHtml = availableMetrics.map(function (m) {
        var val = getMetricValue(prov, m.key);
        var yr = prov.year_map && prov.year_map[m.key] ? prov.year_map[m.key] : '';
        var natVal = national && national.indicators ? national.indicators[m.key] : null;
        var bench = '';
        if (isFiniteNum(val) && isFiniteNum(natVal) && m.key !== 'population' && m.key !== 'grdp_billion_idr') {
          var diff = val - natVal;
          bench = ' <span style="font-size:0.72rem;color:var(--text-muted);">(' + (diff >= 0 ? '+' : '') + diff.toFixed(2) + ' vs IDN)</span>';
        }
        var formattedVal = isFiniteNum(val) ? NA.data.formatNumber(val, m.unit, m.decimals) : 'N/A';
        var unitSuffixHtml = (isFiniteNum(val) && m.unit && m.unit !== '%')
          ? ' <span style="font-size:0.72rem;color:var(--text-muted);">' + escapeHtml(m.unit) + '</span>'
          : '';
        return '<tr>' +
          '<td>' + escapeHtml(m.short) + (yr ? ' <span style="color:var(--text-muted);font-size:0.72rem;">(' + yr + ')</span>' : '') + '</td>' +
          '<td class="is-numeric' + (isFiniteNum(val) ? '' : ' is-na') + '">' +
          (isFiniteNum(val) ? escapeHtml(formattedVal) + unitSuffixHtml + bench : 'N/A') +
          '</td></tr>';
      }).join('');

      detailPanel.innerHTML =
        '<div class="kpi-card-top">' +
        '<span class="badge badge-blue">' + escapeHtml(prov.island_region || 'Indonesia') + '</span>' +
        '<span class="kpi-year">Code: ' + escapeHtml(prov.code || '—') + '</span>' +
        '</div>' +
        '<h2 class="subsection-heading" style="margin:2px 0 0;">' + escapeHtml(prov.name) + '</h2>' +
        '<p class="chart-subtitle" style="margin:0;">Capital: <strong>' + escapeHtml(prov.capital || 'N/A') + '</strong></p>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-sm ' + (inCompare ? 'btn-gold' : 'btn-primary') + '" id="reg-toggle-compare">' +
        (inCompare ? 'Remove from Comparison' : '+ Add to Comparison (' + state.compareList.length + '/3)') +
        '</button>' +
        '</div>' +
        '<div class="data-table-wrap"><table class="data-table"><thead><tr><th>Metric</th><th style="text-align:right;">Value</th></tr></thead>' +
        '<tbody>' + rowsHtml + '</tbody></table></div>' +
        '<p class="kpi-note" style="font-size:0.76rem;">' + escapeHtml(prov.methodology_note || 'Official BPS provincial dataset.') + '</p>';

      var cmpBtn = document.getElementById('reg-toggle-compare');
      if (cmpBtn) {
        cmpBtn.addEventListener('click', function () {
          var idx = state.compareList.indexOf(pId);
          if (idx !== -1) {
            state.compareList.splice(idx, 1);
          } else {
            if (state.compareList.length >= 3) {
              state.compareList.shift();
            }
            state.compareList.push(pId);
          }
          renderDetailPanel();
          renderComparison();
        });
      }
    }

    function renderComparison() {
      compareSection.innerHTML = '';
      var metric = getActiveMetric();
      var selectedProvs = state.compareList.map(function (id) {
        return provinces.filter(function (p) { return provKey(p) === id; })[0];
      }).filter(Boolean);

      var topRow = document.createElement('div');
      topRow.className = 'chart-header';
      topRow.style.marginBottom = '12px';
      topRow.innerHTML =
        '<div class="chart-title-group">' +
        '<h2 class="chart-title">Multi-Province Side-by-Side Comparison (Up to 3 Provinces)</h2>' +
        '<p class="chart-subtitle">Select provinces from the cartogram or dropdowns below to benchmark development, income, poverty, and education.</p>' +
        '</div>';
      compareSection.appendChild(topRow);

      var selectorRow = document.createElement('div');
      selectorRow.className = 'comparison-grid';
      selectorRow.style.marginBottom = '14px';

      for (var slot = 0; slot < 3; slot += 1) {
        (function (slotIdx) {
          var grp = document.createElement('div');
          grp.className = 'filter-group';
          var lbl = document.createElement('label');
          lbl.className = 'filter-label';
          lbl.textContent = 'Province Slot ' + (slotIdx + 1);
          var sel = document.createElement('select');
          sel.className = 'form-select';
          var emptyOpt = document.createElement('option');
          emptyOpt.value = '';
          emptyOpt.textContent = '— None —';
          sel.appendChild(emptyOpt);

          provinces.forEach(function (p) {
            var opt = document.createElement('option');
            opt.value = provKey(p);
            opt.textContent = p.name + ' (' + p.island_region + ')';
            if (state.compareList[slotIdx] === opt.value) opt.selected = true;
            sel.appendChild(opt);
          });
          sel.addEventListener('change', function () {
            var next = state.compareList.slice();
            next[slotIdx] = sel.value;
            state.compareList = next.filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; });
            renderComparison();
            renderDetailPanel();
          });
          grp.appendChild(lbl);
          grp.appendChild(sel);
          selectorRow.appendChild(grp);
        }(slot));
      }
      compareSection.appendChild(selectorRow);

      if (selectedProvs.length === 0) {
        var empty = document.createElement('div');
        empty.className = 'chart-empty';
        empty.textContent = 'Choose at least one province above or click "+ Add to Comparison" on any province.';
        compareSection.appendChild(empty);
        return;
      }

      var compareLayout = document.createElement('div');
      compareLayout.className = 'grid-2';
      var chartSlot = document.createElement('div');
      var cardsSlot = document.createElement('div');
      cardsSlot.className = 'comparison-grid';
      compareLayout.appendChild(chartSlot);
      compareLayout.appendChild(cardsSlot);
      compareSection.appendChild(compareLayout);

      NA.charts.horizontalBar(chartSlot, {
        title: 'Selected Provinces: ' + metric.short,
        unit: metric.unit,
        source: 'BPS Statistics Indonesia',
        decimals: metric.decimals,
        items: selectedProvs.map(function (p, i) {
          return {
            label: p.name,
            value: getMetricValue(p, metric.key),
            color: NA.charts.PALETTE[i % NA.charts.PALETTE.length]
          };
        })
      });

      selectedProvs.forEach(function (p) {
        var card = document.createElement('div');
        card.className = 'kpi-card';
        var hdi = getMetricValue(p, 'hdi');
        var pov = getMetricValue(p, 'poverty_rate_pct');
        var grdpPc = getMetricValue(p, 'grdp_per_capita_thousand_idr');
        var pop = getMetricValue(p, 'population');
        card.innerHTML =
          '<div class="kpi-card-top"><span class="kpi-category">' + escapeHtml(p.island_region) + '</span>' +
          '<span class="kpi-year">' + escapeHtml(p.code || '') + '</span></div>' +
          '<h3 class="kpi-title">' + escapeHtml(p.name) + '</h3>' +
          '<div style="font-size:0.82rem;display:grid;gap:4px;margin-top:4px;">' +
          '<div>Population: <strong class="tabular">' + (isFiniteNum(pop) ? NA.data.formatNumber(pop, 'People', 0) : 'N/A') + '</strong></div>' +
          '<div>HDI (IPM): <strong class="tabular">' + (isFiniteNum(hdi) ? hdi.toFixed(2) : 'N/A') + '</strong></div>' +
          '<div>Poverty Rate: <strong class="tabular">' + (isFiniteNum(pov) ? pov.toFixed(2) + '%' : 'N/A') + '</strong></div>' +
          '<div>GRDP/Capita: <strong class="tabular">' + (isFiniteNum(grdpPc) ? NA.data.formatNumber(grdpPc, 'Thousand IDR', 0) + 'k IDR' : 'N/A') + '</strong></div>' +
          '</div>';
        cardsSlot.appendChild(card);
      });
    }

    function renderRegionAnalytics() {
      var metric = getActiveMetric();
      var regionsList = ISLAND_REGIONS.slice(1);
      var heatMetrics = availableMetrics.filter(function (m) {
        return ['hdi', 'poverty_rate_pct', 'life_expectancy_years', 'unemployment_rate_pct', 'mean_years_schooling'].indexOf(m.key) !== -1;
      });
      if (heatMetrics.length === 0) heatMetrics = availableMetrics.slice(0, 4);

      var cells = [];
      var invertMap = {};
      heatMetrics.forEach(function (m) {
        if (m.invert) invertMap[m.short] = true;
        regionsList.forEach(function (reg) {
          var regProvs = provinces.filter(function (p) { return p.island_region === reg; });
          var vals = regProvs.map(function (p) { return getMetricValue(p, m.key); }).filter(isFiniteNum);
          var avg = vals.length ? vals.reduce(function (a, b) { return a + b; }, 0) / vals.length : null;
          cells.push({
            row: reg,
            col: m.short,
            value: avg,
            formatted: isFiniteNum(avg) ? avg.toFixed(m.decimals > 0 ? 1 : 0) : 'N/A',
            note: 'Unweighted mean across ' + vals.length + ' reporting provinces in ' + reg
          });
        });
      });

      NA.charts.heatmap(heatmapHost, {
        title: 'Island-Region Development Matrix (Mean Across Provinces)',
        subtitle: 'Non-color numeric labels shown in every cell',
        source: 'BPS Statistics Indonesia',
        rows: regionsList,
        cols: heatMetrics.map(function (m) { return m.short; }),
        cells: cells,
        invertCols: invertMap,
        decimals: 1
      });

      var filtered = getFilteredProvinces();
      var rankedItems = filtered.slice().sort(function (a, b) {
        var va = getMetricValue(a, metric.key);
        var vb = getMetricValue(b, metric.key);
        if (!isFiniteNum(va)) return 1;
        if (!isFiniteNum(vb)) return -1;
        return metric.invert ? (va - vb) : (vb - va);
      }).slice(0, 12).map(function (p) {
        return {
          label: p.name,
          value: getMetricValue(p, metric.key),
          highlight: provKey(p) === state.selectedCode,
          color: NA.charts.PALETTE[0],
          note: p.island_region
        };
      });

      NA.charts.horizontalBar(rankChartHost, {
        title: 'Top ' + rankedItems.length + ' Provinces — ' + metric.short,
        subtitle: state.regionFilter === 'All' ? 'All island regions' : ('Filtered to ' + state.regionFilter),
        unit: metric.unit,
        source: 'BPS Statistics Indonesia',
        sort: 'none',
        decimals: metric.decimals,
        items: rankedItems
      });
    }

    function renderRankingTable() {
      var filtered = getFilteredProvinces();
      var rows = filtered.map(function (p) {
        return {
          _raw: p,
          name: p.name,
          island_region: p.island_region,
          capital: p.capital,
          population: getMetricValue(p, 'population'),
          grdp_billion_idr: getMetricValue(p, 'grdp_billion_idr'),
          hdi: getMetricValue(p, 'hdi'),
          poverty_rate_pct: getMetricValue(p, 'poverty_rate_pct'),
          life_expectancy_years: getMetricValue(p, 'life_expectancy_years'),
          unemployment_rate_pct: getMetricValue(p, 'unemployment_rate_pct')
        };
      });

      NA.charts.table(tableHost, {
        title: 'Provincial Statistical Directory (' + filtered.length + ' of ' + provinces.length + ' Provinces)',
        subtitle: 'Click any column header to sort; click any province row to focus it on the cartogram',
        source: 'BPS Statistics Indonesia',
        columns: [
          { key: 'name', label: 'Province', numeric: false },
          { key: 'island_region', label: 'Island Region', numeric: false },
          { key: 'capital', label: 'Capital', numeric: false },
          { key: 'population', label: 'Population', numeric: true, decimals: 0 },
          { key: 'grdp_billion_idr', label: 'GRDP (B IDR)', numeric: true, decimals: 0 },
          { key: 'hdi', label: 'HDI', numeric: true, decimals: 2 },
          { key: 'poverty_rate_pct', label: 'Poverty (%)', numeric: true, decimals: 2 },
          { key: 'life_expectancy_years', label: 'Life Exp. (yr)', numeric: true, decimals: 2 },
          { key: 'unemployment_rate_pct', label: 'Unemp. (%)', numeric: true, decimals: 2 }
        ],
        rows: rows,
        defaultSortKey: state.metricKey === 'hdi' || state.metricKey === 'population' || state.metricKey === 'grdp_billion_idr' || state.metricKey === 'poverty_rate_pct' ? state.metricKey : 'hdi',
        defaultSortDir: getActiveMetric().invert ? 'asc' : 'desc',
        onRowClick: function (r) {
          state.selectedCode = provKey(r._raw);
          renderCartogram();
          renderDetailPanel();
          cartoPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    function renderAll() {
      renderCartogram();
      renderDetailPanel();
      renderComparison();
      renderRegionAnalytics();
      renderRankingTable();
    }

    var exportBtn = document.getElementById('reg-export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var csvRows = getFilteredProvinces().map(function (p) {
          var row = {
            code: p.code || '',
            province: p.name,
            island_region: p.island_region,
            capital: p.capital || ''
          };
          availableMetrics.forEach(function (m) {
            row[m.key] = getMetricValue(p, m.key);
          });
          row.source_name = p.source_name || 'BPS Statistics Indonesia';
          return row;
        });
        NA.export.toCSV(csvRows, 'indonesia-38-provinces-statistics.csv');
      });
    }

    renderAll();
  };
}(window));
