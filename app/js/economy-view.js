(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});
  NA.views = NA.views || {};

  var TOPICS = [
    {
      id: 'gdp',
      label: 'GDP',
      ids: ['NY.GDP.MKTP.CD', 'NY.GDP.MKTP.CN'],
      keywords: ['gdp (current', 'gross domestic product']
    },
    {
      id: 'gdp_growth',
      label: 'GDP Growth',
      ids: ['NY.GDP.MKTP.KD.ZG'],
      keywords: ['gdp growth']
    },
    {
      id: 'gdp_per_capita',
      label: 'GDP per Capita',
      ids: ['NY.GDP.PCAP.CD', 'NY.GDP.PCAP.PP.CD', 'NY.GDP.PCAP.KD.ZG'],
      keywords: ['gdp per capita']
    },
    {
      id: 'inflation',
      label: 'Inflation',
      ids: ['FP.CPI.TOTL.ZG', 'NY.GDP.DEFL.KD.ZG'],
      keywords: ['inflation', 'deflator']
    },
    {
      id: 'cpi',
      label: 'CPI',
      ids: ['FP.CPI.TOTL'],
      keywords: ['consumer price index']
    },
    {
      id: 'unemployment',
      label: 'Unemployment',
      ids: ['SL.UEM.TOTL.ZS', 'BPS.TPT.NATIONAL', 'SL.UEM.TOTL.NE.ZS', 'SL.UEM.1524.ZS'],
      keywords: ['unemployment']
    },
    {
      id: 'labor_force',
      label: 'Labor Force Participation',
      ids: ['SL.TLF.CACT.ZS', 'SL.TLF.CACT.FE.ZS', 'SL.TLF.CACT.MA.ZS', 'SL.TLF.TOTL.IN'],
      keywords: ['labor force']
    },
    {
      id: 'gov_expenditure',
      label: 'Gov Expenditure',
      ids: ['IMF.GOV.EXP.GD.ZS', 'GC.XPN.TOTL.GD.ZS', 'NE.CON.GOVT.ZS', 'GC.REV.XGRT.GD.ZS', 'GC.TAX.TOTL.GD.ZS'],
      keywords: ['expense', 'government', 'consumption expenditure', 'tax revenue']
    },
    {
      id: 'national_debt',
      label: 'National Debt',
      ids: ['WB.QPSD.GOV.DEBT.GD.ZS', 'GC.DOD.TOTL.GD.ZS', 'DT.DOD.DECT.GN.ZS', 'DT.DOD.DECT.CD'],
      keywords: ['debt']
    },
    {
      id: 'fdi',
      label: 'FDI',
      ids: ['BX.KLT.DINV.CD.WD', 'BX.KLT.DINV.WD.GD.ZS'],
      keywords: ['foreign direct investment']
    },
    {
      id: 'exports_imports',
      label: 'Exports & Imports',
      ids: ['NE.EXP.GNFS.CD', 'NE.IMP.GNFS.CD', 'NE.EXP.GNFS.ZS', 'NE.IMP.GNFS.ZS'],
      keywords: ['exports', 'imports']
    },
    {
      id: 'trade_balance',
      label: 'Trade Balance',
      ids: ['NE.RSB.GNFS.CD', 'BN.CAB.XOKA.GD.ZS'],
      keywords: ['external balance', 'trade balance', 'current account']
    },
    {
      id: 'currency',
      label: 'Currency & Monetary',
      ids: ['PA.NUS.FCRF', 'FI.RES.TOTL.CD', 'BX.TRF.PWKR.CD.DT'],
      keywords: ['exchange rate', 'reserves', 'remittances']
    }
  ];

  function isFiniteNum(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function getEconomyIndicators() {
    var sec = NA.data.getSection('economy');
    var list = [];
    if (sec && Array.isArray(sec.indicators)) {
      list = sec.indicators.slice();
    } else if (Array.isArray(sec)) {
      list = sec.slice();
    }
    if (list.length === 0) {
      list = NA.data.searchIndicators('', { category: 'economy' });
    }
    return list;
  }

  function findById(indicators, id) {
    for (var i = 0; i < indicators.length; i += 1) {
      if (indicators[i].indicator_id === id) return indicators[i];
    }
    return NA.data.getIndicator(id);
  }

  function resolveTopicIndicators(topic, indicators) {
    var matched = [];
    var seen = {};
    topic.ids.forEach(function (id) {
      var found = findById(indicators, id);
      if (found && !seen[found.indicator_id]) {
        seen[found.indicator_id] = true;
        matched.push(found);
      }
    });
    if (matched.length === 0 && topic.keywords) {
      indicators.forEach(function (ind) {
        if (seen[ind.indicator_id]) return;
        var name = String(ind.indicator_name || '').toLowerCase();
        var sub = String(ind.subcategory || '').toLowerCase();
        var hit = topic.keywords.some(function (kw) {
          return name.indexOf(kw) !== -1 || sub.indexOf(kw) !== -1;
        });
        if (hit) {
          seen[ind.indicator_id] = true;
          matched.push(ind);
        }
      });
    }
    return matched;
  }

  function sliceSeries(series, yearFrom, yearTo) {
    if (!Array.isArray(series)) return [];
    return series.filter(function (pt) {
      var y = Number(pt && pt.year);
      return isFinite(y) && y >= yearFrom && y <= yearTo;
    }).sort(function (a, b) {
      return Number(a.year) - Number(b.year);
    });
  }

  function getLatestValid(series) {
    if (!Array.isArray(series)) return null;
    for (var i = series.length - 1; i >= 0; i -= 1) {
      if (series[i] && isFiniteNum(Number(series[i].value)) && series[i].value !== null) {
        return { year: Number(series[i].year), value: Number(series[i].value) };
      }
    }
    return null;
  }

  function getPreviousValid(series, beforeYear) {
    if (!Array.isArray(series)) return null;
    for (var i = series.length - 1; i >= 0; i -= 1) {
      var pt = series[i];
      if (pt && Number(pt.year) < beforeYear && pt.value !== null && isFiniteNum(Number(pt.value))) {
        return { year: Number(pt.year), value: Number(pt.value) };
      }
    }
    return null;
  }

  function computeMinMaxYears(indicators) {
    var minY = Infinity;
    var maxY = -Infinity;
    indicators.forEach(function (ind) {
      (ind.series || []).forEach(function (pt) {
        var y = Number(pt && pt.year);
        if (isFinite(y)) {
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      });
    });
    if (!isFinite(minY)) minY = 1990;
    if (!isFinite(maxY)) maxY = 2024;
    return { min: minY, max: maxY };
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  NA.views.renderEconomy = function (container) {
    if (!container) return;
    container.innerHTML = '';

    var indicators = getEconomyIndicators();
    var bounds = computeMinMaxYears(indicators);

    var state = {
      topicId: TOPICS[0].id,
      indicatorId: null,
      yearFrom: Math.max(bounds.min, 2000),
      yearTo: bounds.max,
      preset: '2000'
    };

    var firstMatched = resolveTopicIndicators(TOPICS[0], indicators);
    state.indicatorId = firstMatched[0] ? firstMatched[0].indicator_id : (indicators[0] && indicators[0].indicator_id);

    var root = document.createElement('div');
    root.className = 'view-stack';
    container.appendChild(root);

    // Header
    var header = document.createElement('header');
    header.className = 'section-header';
    header.innerHTML =
      '<div>' +
      '<p class="section-eyebrow">Macroeconomic Intelligence</p>' +
      '<h1 class="section-title">Economy, Trade &amp; Labor Markets</h1>' +
      '<p class="section-lead">Verified Indonesian macroeconomic series: output, prices, fiscal balance, trade, FDI, exchange rates, and labor participation.</p>' +
      '</div>' +
      '<div class="section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="econ-export-csv">Export Filtered CSV</button>' +
      '<a href="#/explorer" class="btn btn-sm">Open in Data Explorer</a>' +
      '</div>';
    root.appendChild(header);

    // Topic Switcher Strip (all 13 topics)
    var topicCard = document.createElement('section');
    topicCard.className = 'panel-card';
    topicCard.style.padding = '10px 14px';
    topicCard.setAttribute('aria-label', 'Economic topic selector');
    var topicRow = document.createElement('div');
    topicRow.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;';
    var topicTitle = document.createElement('span');
    topicTitle.className = 'filter-label';
    topicTitle.style.marginRight = '4px';
    topicTitle.textContent = 'Topics:';
    topicRow.appendChild(topicTitle);

    var topicPills = document.createElement('div');
    topicPills.className = 'filter-pills';
    topicRow.appendChild(topicPills);
    topicCard.appendChild(topicRow);
    root.appendChild(topicCard);

    // Filter bar for Indicator within Topic + Year Range
    var filterHost = document.createElement('div');
    root.appendChild(filterHost);

    // Spotlight (KPI + Main Chart)
    var spotlightGrid = document.createElement('div');
    spotlightGrid.className = 'grid-2';
    var kpiPanel = document.createElement('div');
    kpiPanel.className = 'panel-card';
    var mainChartHost = document.createElement('div');
    spotlightGrid.appendChild(kpiPanel);
    spotlightGrid.appendChild(mainChartHost);
    root.appendChild(spotlightGrid);

    // 4 Core Macro Deep-Dives
    var macroHeading = document.createElement('div');
    macroHeading.innerHTML =
      '<h2 class="subsection-heading">Structural &amp; Macroeconomic Dashboards</h2>' +
      '<p class="subsection-sub">All charts dynamically reflect the selected year range (' +
      '<span id="econ-range-lbl">' + state.yearFrom + '–' + state.yearTo + '</span>) and toggle to accessible data tables.</p>';
    root.appendChild(macroHeading);

    var chartsGrid = document.createElement('div');
    chartsGrid.className = 'grid-2';
    var growthChartHost = document.createElement('div');
    var sectorChartHost = document.createElement('div');
    var tradeChartHost = document.createElement('div');
    var laborChartHost = document.createElement('div');
    chartsGrid.appendChild(growthChartHost);
    chartsGrid.appendChild(sectorChartHost);
    chartsGrid.appendChild(tradeChartHost);
    chartsGrid.appendChild(laborChartHost);
    root.appendChild(chartsGrid);

    // All 13 Topics Table
    var tableHost = document.createElement('div');
    root.appendChild(tableHost);

    function renderTopicButtons() {
      topicPills.innerHTML = '';
      TOPICS.forEach(function (t) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'filter-pill' + (t.id === state.topicId ? ' is-active' : '');
        btn.setAttribute('aria-pressed', t.id === state.topicId ? 'true' : 'false');
        btn.textContent = t.label;
        btn.addEventListener('click', function () {
          state.topicId = t.id;
          var list = resolveTopicIndicators(t, indicators);
          state.indicatorId = list[0] ? list[0].indicator_id : state.indicatorId;
          renderTopicButtons();
          buildControlsBar();
          renderSpotlight();
        });
        topicPills.appendChild(btn);
      });
    }

    function buildControlsBar() {
      var activeTopic = TOPICS.filter(function (t) { return t.id === state.topicId; })[0] || TOPICS[0];
      var topicInds = resolveTopicIndicators(activeTopic, indicators);
      var selectOpts = (topicInds.length > 0 ? topicInds : indicators).map(function (ind) {
        var u = ind.display_unit || ind.unit || '';
        var hasUnitInName = u && ind.indicator_name.toLowerCase().indexOf(u.toLowerCase()) !== -1;
        return { value: ind.indicator_id, label: hasUnitInName || !u ? ind.indicator_name : (ind.indicator_name + ' (' + u + ')') };
      });
      if (!selectOpts.some(function (o) { return o.value === state.indicatorId; }) && selectOpts[0]) {
        state.indicatorId = selectOpts[0].value;
      }

      NA.filters.createFilterBar(filterHost, {
        ariaLabel: 'Indicator and year range filters',
        selects: [
          {
            id: 'indicatorId',
            label: 'Series Indicator (' + activeTopic.label + ')',
            value: state.indicatorId,
            options: selectOpts
          }
        ],
        yearRange: {
          min: bounds.min,
          max: bounds.max,
          from: state.yearFrom,
          to: state.yearTo
        },
        pills: {
          id: 'preset',
          label: 'Quick Span',
          value: state.preset,
          options: [
            { value: 'all', label: 'All' },
            { value: '2000', label: '2000+' },
            { value: '2010', label: '2010+' },
            { value: '2015', label: '2015+' }
          ]
        },
        showReset: false
      }, function (next) {
        var rangeChanged = false;
        if (next.preset !== state.preset) {
          state.preset = next.preset;
          if (next.preset === 'all') state.yearFrom = bounds.min;
          else state.yearFrom = Math.max(bounds.min, Number(next.preset));
          state.yearTo = bounds.max;
          rangeChanged = true;
          buildControlsBar();
        } else {
          if (Number(next.yearFrom) !== state.yearFrom || Number(next.yearTo) !== state.yearTo) {
            state.yearFrom = Math.min(Number(next.yearFrom), Number(next.yearTo));
            state.yearTo = Math.max(Number(next.yearFrom), Number(next.yearTo));
            rangeChanged = true;
          }
        }
        state.indicatorId = next.indicatorId;
        renderSpotlight();
        if (rangeChanged) {
          renderDashboards();
        }
      });
    }

    function renderSpotlight() {
      var ind = findById(indicators, state.indicatorId) || indicators[0];
      if (!ind) {
        kpiPanel.innerHTML = '<div class="chart-empty">No economic indicator dataset loaded.</div>';
        mainChartHost.innerHTML = '';
        return;
      }

      var sliced = sliceSeries(ind.series, state.yearFrom, state.yearTo);
      var latest = getLatestValid(sliced) || getLatestValid(ind.series);
      var prev = latest ? getPreviousValid(ind.series, latest.year) : null;
      var unitLabel = ind.display_unit || ind.unit || '';

      var deltaHtml = '<span class="kpi-delta is-neutral">No prior observation</span>';
      if (latest && prev) {
        var diff = latest.value - prev.value;
        var sign = diff > 0 ? '+' : '';
        var cls = diff > 0 ? 'is-positive' : (diff < 0 ? 'is-negative' : 'is-neutral');
        deltaHtml = '<span class="kpi-delta ' + cls + '">' +
          escapeHtml(sign + NA.data.formatNumber(diff, unitLabel) + ' vs ' + prev.year) + '</span>';
      }

      var shortNote = ind.methodology_note || 'Official statistical series for Indonesia.';
      if (shortNote.length > 210) shortNote = shortNote.slice(0, 207).replace(/\s+\S*$/, '') + '…';

      kpiPanel.innerHTML =
        '<div class="kpi-card-top">' +
        '<span class="kpi-category">' + escapeHtml(ind.subcategory || ind.category || 'Economy') + '</span>' +
        '<span class="kpi-year">' + escapeHtml(latest ? String(latest.year) : (ind.year || 'N/A')) + '</span>' +
        '</div>' +
        '<h2 class="subsection-heading" style="margin-top:6px;">' + escapeHtml(ind.indicator_name) + '</h2>' +
        '<div class="kpi-value-row" style="margin:6px 0;">' +
        '<span class="kpi-value tabular">' + escapeHtml(latest ? NA.data.formatNumber(latest.value, unitLabel) : 'N/A') + '</span>' +
        '<span class="kpi-unit">' + escapeHtml(unitLabel) + '</span>' +
        '</div>' +
        deltaHtml +
        '<p class="kpi-note" style="margin-top:10px;">' + escapeHtml(shortNote) + '</p>' +
        '<div class="kpi-source" style="margin-top:12px;">' +
        '<span>Source: ' + escapeHtml(ind.source_name || 'World Bank / BPS') + ' &bull; Code: <code>' + escapeHtml(ind.indicator_id) + '</code></span>' +
        '<button type="button" class="btn btn-sm" id="econ-copy-ind" style="white-space:nowrap;flex-shrink:0;">Copy JSON</button>' +
        '</div>';

      var copyBtn = document.getElementById('econ-copy-ind');
      if (copyBtn) {
        copyBtn.addEventListener('click', function () {
          NA.export.copyText(JSON.stringify(ind, null, 2), copyBtn);
        });
      }

      NA.charts.area(mainChartHost, {
        title: ind.indicator_name,
        subtitle: 'Selected series (' + state.yearFrom + '–' + state.yearTo + ')',
        unit: unitLabel,
        height: 225,
        source: ind.source_name,
        yearRange: state.yearFrom + '–' + state.yearTo,
        series: [{
          name: ind.indicator_name,
          unit: unitLabel,
          color: NA.charts.PALETTE[0],
          data: sliced
        }]
      });
    }

    function renderDashboards() {
      var lbl = document.getElementById('econ-range-lbl');
      if (lbl) lbl.textContent = state.yearFrom + '–' + state.yearTo;

      // 1. GDP Growth vs Inflation
      var gdpG = findById(indicators, 'NY.GDP.MKTP.KD.ZG');
      var inf = findById(indicators, 'FP.CPI.TOTL.ZG');
      var growthSeries = [];
      if (gdpG) {
        growthSeries.push({
          name: 'Real GDP Growth (%)',
          unit: '%',
          color: NA.charts.PALETTE[0],
          data: sliceSeries(gdpG.series, state.yearFrom, state.yearTo)
        });
      }
      if (inf) {
        growthSeries.push({
          name: 'CPI Inflation (%)',
          unit: '%',
          color: NA.charts.PALETTE[4],
          data: sliceSeries(inf.series, state.yearFrom, state.yearTo)
        });
      }
      NA.charts.line(growthChartHost, {
        title: 'GDP Growth vs. Consumer Price Inflation',
        subtitle: 'Annual percentage change across macroeconomic cycles',
        unit: '% annual',
        source: (gdpG && gdpG.source_name) || 'World Bank WDI',
        yearRange: state.yearFrom + '–' + state.yearTo,
        includeZero: true,
        series: growthSeries
      });

      // 2. Sector Composition Donut
      var agr = findById(indicators, 'NV.AGR.TOTL.ZS');
      var indSec = findById(indicators, 'NV.IND.TOTL.ZS');
      var srv = findById(indicators, 'NV.SRV.TOTL.ZS');
      var manf = findById(indicators, 'NV.IND.MANF.ZS');
      var latestAgr = agr && getLatestValid(sliceSeries(agr.series, state.yearFrom, state.yearTo));
      var latestInd = indSec && getLatestValid(sliceSeries(indSec.series, state.yearFrom, state.yearTo));
      var latestSrv = srv && getLatestValid(sliceSeries(srv.series, state.yearFrom, state.yearTo));
      var latestManf = manf && getLatestValid(sliceSeries(manf.series, state.yearFrom, state.yearTo));
      var refYear = (latestSrv && latestSrv.year) || (latestInd && latestInd.year) || '';

      NA.charts.donut(sectorChartHost, {
        title: 'Economic Structure by Value Added',
        subtitle: 'Share of GDP across primary, secondary, and tertiary sectors' +
          (latestManf ? ' (Manufacturing alone: ' + latestManf.value.toFixed(1) + '%)' : ''),
        unit: '% of GDP',
        source: (srv && srv.source_name) || 'World Bank WDI / BPS',
        yearRange: refYear ? String(refYear) : '',
        centerLabel: 'Ref Year',
        centerValue: refYear ? String(refYear) : 'N/A',
        decimals: 1,
        segments: [
          { label: 'Services', value: latestSrv ? latestSrv.value : null, color: NA.charts.PALETTE[0] },
          { label: 'Industry (incl. Manufacturing)', value: latestInd ? latestInd.value : null, color: NA.charts.PALETTE[1] },
          { label: 'Agriculture, Forestry & Fishing', value: latestAgr ? latestAgr.value : null, color: NA.charts.PALETTE[2] }
        ]
      });

      // 3. Exports vs Imports & Trade Balance
      var exp = findById(indicators, 'NE.EXP.GNFS.CD');
      var imp = findById(indicators, 'NE.IMP.GNFS.CD');
      var bal = findById(indicators, 'NE.RSB.GNFS.CD');
      var tradeSeries = [];
      if (exp) {
        tradeSeries.push({
          name: 'Exports (Goods & Services)',
          unit: 'USD',
          color: NA.charts.PALETTE[1],
          data: sliceSeries(exp.series, state.yearFrom, state.yearTo)
        });
      }
      if (imp) {
        tradeSeries.push({
          name: 'Imports (Goods & Services)',
          unit: 'USD',
          color: NA.charts.PALETTE[0],
          data: sliceSeries(imp.series, state.yearFrom, state.yearTo)
        });
      }
      if (bal) {
        tradeSeries.push({
          name: 'External Trade Balance',
          unit: 'USD',
          color: NA.charts.PALETTE[2],
          dashed: true,
          data: sliceSeries(bal.series, state.yearFrom, state.yearTo)
        });
      }
      NA.charts.line(tradeChartHost, {
        title: 'External Trade: Exports, Imports & Balance',
        subtitle: 'Goods and services trade flows in current US Dollars',
        unit: 'Current USD',
        source: (exp && exp.source_name) || 'World Bank WDI',
        yearRange: state.yearFrom + '–' + state.yearTo,
        includeZero: true,
        series: tradeSeries
      });

      // 4. Labor Market Trends
      var lfp = findById(indicators, 'SL.TLF.CACT.ZS');
      var lfpF = findById(indicators, 'SL.TLF.CACT.FE.ZS');
      var lfpM = findById(indicators, 'SL.TLF.CACT.MA.ZS');
      var uem = findById(indicators, 'SL.UEM.TOTL.ZS');
      var laborSeries = [];
      if (lfpM) laborSeries.push({ name: 'Male Labor Force (%)', unit: '%', color: NA.charts.PALETTE[0], data: sliceSeries(lfpM.series, state.yearFrom, state.yearTo) });
      if (lfp) laborSeries.push({ name: 'Total Labor Force (%)', unit: '%', color: NA.charts.PALETTE[3], data: sliceSeries(lfp.series, state.yearFrom, state.yearTo) });
      if (lfpF) laborSeries.push({ name: 'Female Labor Force (%)', unit: '%', color: NA.charts.PALETTE[1], data: sliceSeries(lfpF.series, state.yearFrom, state.yearTo) });
      if (uem) laborSeries.push({ name: 'Unemployment Rate (%)', unit: '%', color: NA.charts.PALETTE[4], dashed: true, data: sliceSeries(uem.series, state.yearFrom, state.yearTo) });

      NA.charts.line(laborChartHost, {
        title: 'Labor Force Participation & Unemployment',
        subtitle: 'Modeled ILO estimates (% of population ages 15+ / total labor force)',
        unit: '%',
        source: (lfp && lfp.source_name) || 'World Bank WDI / ILO',
        yearRange: state.yearFrom + '–' + state.yearTo,
        series: laborSeries
      });
    }

    function renderTopicSummaryTable() {
      var rows = [];
      TOPICS.forEach(function (topic) {
        var matched = resolveTopicIndicators(topic, indicators);
        var primary = matched[0];
        if (!primary) return;
        var latest = getLatestValid(primary.series);
        var prev = latest ? getPreviousValid(primary.series, latest.year) : null;
        rows.push({
          topicId: topic.id,
          indicatorId: primary.indicator_id,
          topic: topic.label,
          indicator: primary.indicator_name,
          value: latest ? latest.value : null,
          unit: primary.display_unit || primary.unit || '',
          year: latest ? latest.year : primary.year,
          delta: (latest && prev) ? (latest.value - prev.value) : null,
          source: primary.source_name || ''
        });
      });

      NA.charts.table(tableHost, {
        title: 'All 13 Economic Topics — Latest Official Snapshot',
        subtitle: 'Click any row to load that series into the interactive Spotlight above',
        source: 'World Bank WDI / BPS Statistics Indonesia',
        yearRange: bounds.min + '–' + bounds.max,
        columns: [
          { key: 'topic', label: 'Topic', numeric: false },
          { key: 'indicator', label: 'Indicator', numeric: false },
          {
            key: 'value',
            label: 'Latest Value',
            numeric: true,
            format: function (v, r) { return NA.data.formatNumber(v, r.unit); }
          },
          { key: 'unit', label: 'Unit', numeric: false },
          { key: 'year', label: 'Year', numeric: true, decimals: 0 },
          {
            key: 'delta',
            label: 'YoY Change',
            numeric: true,
            format: function (v, r) {
              var sign = v > 0 ? '+' : '';
              return sign + NA.data.formatNumber(v, r.unit);
            }
          },
          { key: 'source', label: 'Source', numeric: false }
        ],
        rows: rows,
        defaultSortKey: null,
        onRowClick: function (row) {
          state.topicId = row.topicId;
          state.indicatorId = row.indicatorId;
          renderTopicButtons();
          buildControlsBar();
          renderSpotlight();
          kpiPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      });
    }

    var exportBtn = document.getElementById('econ-export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var activeInd = findById(indicators, state.indicatorId);
        var csvRows = [];
        var list = activeInd ? [activeInd] : indicators;
        list.forEach(function (ind) {
          sliceSeries(ind.series, state.yearFrom, state.yearTo).forEach(function (pt) {
            csvRows.push({
              indicator_id: ind.indicator_id,
              indicator_name: ind.indicator_name,
              geography: ind.geography || 'Indonesia',
              year: pt.year,
              value: pt.value,
              unit: ind.display_unit || ind.unit || '',
              source_name: ind.source_name || ''
            });
          });
        });
        NA.export.toCSV(csvRows, 'indonesia-economy-' + (activeInd ? activeInd.indicator_id : 'all') + '.csv');
      });
    }

    renderTopicButtons();
    buildControlsBar();
    renderSpotlight();
    renderDashboards();
    renderTopicSummaryTable();
  };
}(window));
