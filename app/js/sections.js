(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});
  NA.views = NA.views || {};

  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmt(val, unit, decimals) {
    if (NA.data && typeof NA.data.formatNumber === 'function') {
      return NA.data.formatNumber(val, unit, decimals);
    }
    if (val === null || val === undefined || val === '') return 'N/A';
    return String(val);
  }

  function getIndicatorsList(sectionName) {
    var sec = NA.data.getSection(sectionName);
    if (!sec) return [];
    if (Array.isArray(sec)) return sec;
    if (Array.isArray(sec.indicators)) return sec.indicators;
    if (Array.isArray(sec.headline_indicators)) return sec.headline_indicators;
    if (sec.indicators && typeof sec.indicators === 'object') {
      return Object.keys(sec.indicators).map(function (k) { return sec.indicators[k]; });
    }
    return [];
  }

  function findIndicator(list, patterns) {
    if (!Array.isArray(list)) return null;
    for (var p = 0; p < patterns.length; p += 1) {
      var pat = String(patterns[p]).toLowerCase();
      for (var i = 0; i < list.length; i += 1) {
        var ind = list[i];
        if (!ind) continue;
        var id = String(ind.indicator_id || '').toLowerCase();
        var name = String(ind.indicator_name || '').toLowerCase();
        var sub = String(ind.subcategory || '').toLowerCase();
        if (id === pat || id.indexOf(pat) !== -1 || name.indexOf(pat) !== -1 || sub.indexOf(pat) !== -1) {
          return ind;
        }
      }
    }
    return null;
  }

  function computeDelta(ind) {
    if (!ind) return null;
    if (ind.delta !== undefined && ind.delta !== null && isFinite(Number(ind.delta))) {
      return {
        diff: Number(ind.delta),
        label: ind.delta_label || 'vs prior period',
        unit: ind.display_unit || ind.unit || ''
      };
    }
    var series = Array.isArray(ind.series) ? ind.series : [];
    var valid = series.filter(function (pt) {
      return pt && pt.value !== null && pt.value !== undefined && isFinite(Number(pt.value));
    }).sort(function (a, b) {
      return Number(a.year) - Number(b.year);
    });
    if (valid.length < 2) return null;
    var latest = valid[valid.length - 1];
    var prev = valid[valid.length - 2];
    var diff = Number(latest.value) - Number(prev.value);
    return {
      diff: diff,
      prevYear: prev.year,
      latestYear: latest.year,
      label: 'vs ' + prev.year,
      unit: ind.display_unit || ind.unit || ''
    };
  }

  var KPI_EDITORIAL_NOTES = {
    'SP.POP.TOTL': 'Midyear de facto resident count across the Indonesian archipelago, now the world’s fourth largest nation.',
    'NY.GDP.MKTP.CD': 'Total nominal economic output at prevailing US dollar exchange rates across production, expenditure, and income.',
    'NY.GDP.MKTP.KD.ZG': 'Annual real expansion of constant-price domestic output, sustaining ~5% growth after the 2020 downturn.',
    'NY.GDP.PCAP.CD': 'Nominal gross domestic product divided by midyear population, tracking Indonesia’s upper-middle-income trajectory.',
    'FP.CPI.TOTL.ZG': 'Annual percentage change in the consumer price basket, remaining anchored near Bank Indonesia’s target corridor.',
    'SL.UEM.TOTL.ZS': 'Share of the active labor force without work and seeking employment (ILO modeled comparable national estimate).',
    'SI.POV.NAHC': 'Share of residents living below Indonesia’s official national consumption-based poverty line (BPS Susenas).',
    'SP.DYN.LE00.IN': 'Expected years of life at birth under prevailing age-specific mortality patterns across all regions.',
    'SE.ADT.LITR.ZS': 'Share of adults ages 15 and older able to read and write with understanding (latest UNESCO/BPS cycle).',
    'UNDP.HDI': 'Composite achievement across longevity, schooling, and GNI per capita (UNDP HDR High Human Development tier).'
  };

  function renderKpiCardHtml(ind) {
    var val = ind.value !== undefined && ind.value !== null ? ind.value : null;
    var unit = ind.display_unit || ind.unit || '';
    var delta = computeDelta(ind);
    var deltaHtml = '';
    if (delta) {
      var sign = delta.diff > 0 ? '+' : '';
      var cls = delta.diff > 0 ? 'is-positive' : (delta.diff < 0 ? 'is-negative' : 'is-neutral');
      var diffText = sign + fmt(delta.diff, unit === '%' ? '%' : unit);
      deltaHtml = '<span class="kpi-delta ' + cls + ' tabular">' + esc(diffText) + ' ' + esc(delta.label) + '</span>';
    } else {
      deltaHtml = '<span class="kpi-delta is-neutral">Latest official figure</span>';
    }

    var note = ind.explanation || KPI_EDITORIAL_NOTES[ind.indicator_id] || ind.methodology_note || 'Verified national series.';
    if (note.length > 140) note = note.slice(0, 137) + '...';

    return '<article class="kpi-card">' +
      '<div class="kpi-card-top">' +
        '<span class="kpi-category">' + esc(ind.category || ind._section || 'National') + '</span>' +
        '<span class="kpi-year tabular">' + esc(ind.year || 'N/A') + '</span>' +
      '</div>' +
      '<h3 class="kpi-title">' + esc(ind.indicator_name || ind.indicator_id) + '</h3>' +
      '<div class="kpi-value-row">' +
        '<span class="kpi-value tabular">' + esc(fmt(val, unit, ind.decimals)) + '</span>' +
        (unit && unit !== '%' ? '<span class="kpi-unit">' + esc(unit) + '</span>' : '') +
      '</div>' +
      deltaHtml +
      '<p class="kpi-note">' + esc(note) + '</p>' +
      '<div class="kpi-source">' +
        '<span>' + esc(ind.source_name || 'Official Statistics') + '</span>' +
        '<a class="kpi-explore-link" href="#/explorer?id=' + encodeURIComponent(ind.indicator_id || '') + '">Explore &rarr;</a>' +
      '</div>' +
    '</article>';
  }

  function renderChartSafe(el, type, config) {
    if (!el) return;
    var charts = NA.charts;
    if (charts && typeof charts[type] === 'function') {
      charts[type](el, config);
      return;
    }
    el.innerHTML =
      '<div class="nda-chart-card">' +
      '<div class="nda-chart-header"><div class="nda-chart-title-wrap"><h3 class="nda-chart-title">' +
      esc(config.title || 'Statistical Series') + '</h3>' +
      (config.subtitle ? '<p class="nda-chart-subtitle">' + esc(config.subtitle) + '</p>' : '') +
      '</div></div>' +
      '<div class="nda-chart-empty">Visualization module unavailable. View underlying figures in <a href="#/explorer">Data Explorer</a>.</div>' +
      '</div>';
  }

  function renderIndicatorTableSection(container, indicators, filenamePrefix) {
    var wrap = document.createElement('section');
    wrap.className = 'panel-card';
    var header = document.createElement('div');
    header.className = 'section-header';
    header.style.marginBottom = '14px';
    header.innerHTML =
      '<div><h2 class="subsection-heading">Domain Indicator Registry</h2>' +
      '<p class="subsection-sub">Complete observations, units, reference years, and source provenance (' + indicators.length + ' indicators).</p></div>';

    var actions = document.createElement('div');
    actions.className = 'section-actions';
    var csvBtn = document.createElement('button');
    csvBtn.type = 'button';
    csvBtn.className = 'btn btn-sm';
    csvBtn.textContent = 'Export CSV';
    csvBtn.addEventListener('click', function () {
      var rows = indicators.map(function (ind) {
        return {
          indicator_id: ind.indicator_id,
          indicator_name: ind.indicator_name,
          category: ind.category,
          value: ind.value,
          unit: ind.display_unit || ind.unit,
          year: ind.year,
          geography: ind.geography || 'Indonesia',
          source_name: ind.source_name,
          methodology_note: ind.methodology_note
        };
      });
      NA.export.toCSV(rows, (filenamePrefix || 'indonesia-indicators') + '.csv');
    });
    actions.appendChild(csvBtn);
    header.appendChild(actions);
    wrap.appendChild(header);

    var tableMount = document.createElement('div');
    wrap.appendChild(tableMount);
    container.appendChild(wrap);

    var columns = [
      { key: 'indicator_name', label: 'Indicator', numeric: false },
      { key: 'value', label: 'Latest Value', numeric: true },
      { key: 'unit', label: 'Unit', numeric: false },
      { key: 'year', label: 'Year', numeric: true },
      { key: 'source_name', label: 'Source', numeric: false },
      { key: 'action', label: 'Series', numeric: false }
    ];

    var rows = indicators.map(function (ind) {
      var unit = ind.display_unit || ind.unit || '';
      return {
        indicator_name: ind.indicator_name || ind.indicator_id,
        value: ind.value,
        unit: unit || '—',
        year: ind.year || 'N/A',
        source_name: ind.source_name || 'Official source',
        action: Array.isArray(ind.series) && ind.series.length ? (ind.series.length + ' yrs') : 'Point',
        _formattedValue: fmt(ind.value, unit, ind.decimals),
        _id: ind.indicator_id
      };
    });

    if (NA.charts && typeof NA.charts.table === 'function') {
      NA.charts.table(tableMount, {
        title: 'Published Indicators',
        subtitle: 'Click column headers to sort',
        columns: [
          { key: 'indicator_name', label: 'Indicator', numeric: false },
          {
            key: 'value',
            label: 'Latest Value',
            numeric: true,
            format: function (v, r) { return r._formattedValue; }
          },
          { key: 'unit', label: 'Unit', numeric: false },
          { key: 'year', label: 'Year', numeric: true },
          { key: 'source_name', label: 'Source', numeric: false },
          { key: 'action', label: 'Coverage', numeric: false }
        ],
        rows: rows
      });
    } else {
      tableMount.innerHTML = '<div class="data-table-wrap"><table class="data-table"><thead><tr>' +
        columns.map(function (c) { return '<th>' + esc(c.label) + '</th>'; }).join('') +
        '</tr></thead><tbody>' +
        rows.map(function (r) {
          return '<tr><td><a href="#/explorer?id=' + encodeURIComponent(r._id || '') + '">' + esc(r.indicator_name) + '</a></td>' +
            '<td class="num">' + esc(r._formattedValue) + '</td><td>' + esc(r.unit) + '</td>' +
            '<td class="num">' + esc(r.year) + '</td><td>' + esc(r.source_name) + '</td><td>' + esc(r.action) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';
    }
  }

  function buildStories(overview, allIndicators) {
    if (overview && Array.isArray(overview.stories) && overview.stories.length >= 4) {
      return overview.stories.slice(0, 4);
    }

    var gdpGrowth = findIndicator(allIndicators, ['gdp_growth', 'ny.gdp.mktp.kd.zg', 'gdp growth']);
    var gdpNom = findIndicator(allIndicators, ['gdp_current_usd', 'ny.gdp.mktp.cd', 'gdp (current']);
    var popTotal = findIndicator(allIndicators, ['population_total', 'sp.pop.totl', 'total population']);
    var urbanPct = findIndicator(allIndicators, ['urban_population', 'sp.urb.totl.in.zs', 'urban']);
    var povRate = findIndicator(allIndicators, ['poverty_national', 'poverty_rate', 'si.pov.nahc', 'poverty']);
    var hdiInd = findIndicator(allIndicators, ['hdi', 'human_development']);
    var lifeExp = findIndicator(allIndicators, ['life_expectancy', 'sp.dyn.le00']);

    var regions = NA.data.getRegions();
    var provs = regions && Array.isArray(regions.provinces) ? regions.provinces : [];
    var provCount = provs.length || 38;

    return [
      {
        tag: 'Macroeconomic Shift',
        title: "Indonesia's Economic Transformation",
        body: 'From an agrarian archipelago to Southeast Asia’s largest economy, Indonesia has sustained post-pandemic expansion above 5% while broadening industrial value-add and external trade resilience.',
        metrics: [
          gdpNom ? ('Nominal GDP: ' + fmt(gdpNom.value, gdpNom.display_unit || gdpNom.unit) + ' (' + gdpNom.year + ')') : 'G20 Emerging Economy',
          gdpGrowth ? ('Real Growth: ' + fmt(gdpGrowth.value, '%') + ' (' + gdpGrowth.year + ')') : 'Steady 5% Expansion'
        ],
        route: 'economy',
        cta: 'Open Economy & Trade'
      },
      {
        tag: 'Demographic Dividend',
        title: 'A Nation of More Than 280 Million People',
        body: 'With a large working-age cohort (ages 15–64) and steady urbanization across Java and outer-island corridors, demographic structure shapes labor supply, housing, and public services.',
        metrics: [
          popTotal ? ('Population: ' + fmt(popTotal.value, popTotal.display_unit || popTotal.unit) + ' (' + popTotal.year + ')') : 'World’s 4th Largest Nation',
          urbanPct ? ('Urban Share: ' + fmt(urbanPct.value, '%') + ' (' + urbanPct.year + ')') : 'Urbanizing Archipelago'
        ],
        route: 'population',
        cta: 'Inspect Population Pyramid'
      },
      {
        tag: 'Archipelagic Disparities',
        title: 'The Uneven Geography of Development',
        body: 'Across ' + provCount + ' provinces spanning seven island regions, economic output remains concentrated in Java and Sumatra while eastern provinces face distinct infrastructure and poverty-reduction priorities.',
        metrics: [
          provCount + ' Provinces Tracked',
          '7 Island Regions (Sumatra to Papua)'
        ],
        route: 'regions',
        cta: 'Explore 38 Provinces Atlas'
      },
      {
        tag: 'Human Capital',
        title: 'Measuring Human Progress',
        body: 'Long-term declines in national poverty and steady gains in life expectancy and mean years of schooling highlight Indonesia’s human development progress alongside ongoing inequality challenges.',
        metrics: [
          lifeExp ? ('Life Expectancy: ' + fmt(lifeExp.value, lifeExp.display_unit || lifeExp.unit) + ' (' + lifeExp.year + ')') : 'Rising Longevity',
          povRate ? ('National Poverty: ' + fmt(povRate.value, '%') + ' (' + povRate.year + ')') : (hdiInd ? ('HDI: ' + fmt(hdiInd.value, 'index')) : 'Multi-Decade Gains')
        ],
        route: 'poverty',
        cta: 'View Poverty & Human Progress'
      }
    ];
  }

  // 1. Overview
  NA.views.renderOverview = function (container) {
    var overview = NA.data.getSection('national-overview') || {};
    var allIndicators = NA.data.getAllIndicators();
    var regions = NA.data.getRegions() || {};
    var provs = Array.isArray(regions.provinces) ? regions.provinces : [];

    var headline = [];
    if (Array.isArray(overview.headline_indicators) && overview.headline_indicators.length > 0) {
      headline = overview.headline_indicators;
    } else if (Array.isArray(overview.indicators) && overview.indicators.length > 0) {
      headline = overview.indicators;
    } else {
      var candidateIds = [
        'population_total', 'gdp_current_usd', 'gdp_growth_annual', 'gdp_per_capita_usd',
        'inflation_cpi_annual', 'unemployment_rate', 'poverty_rate_national',
        'life_expectancy_birth', 'literacy_rate_adult', 'hdi_national'
      ];
      candidateIds.forEach(function (cid) {
        var found = findIndicator(allIndicators, [cid]);
        if (found && headline.indexOf(found) === -1) headline.push(found);
      });
      for (var i = 0; i < allIndicators.length && headline.length < 10; i += 1) {
        if (headline.indexOf(allIndicators[i]) === -1) headline.push(allIndicators[i]);
      }
    }
    headline = headline.slice(0, 10);

    var popInd = findIndicator(allIndicators, ['population_total', 'sp.pop.totl', 'total population']);
    var gdpInd = findIndicator(allIndicators, ['gdp_current_usd', 'ny.gdp.mktp.cd', 'gdp (current']);
    var hdiInd = findIndicator(allIndicators, ['hdi', 'human development index']);

    var root = document.createElement('div');
    root.className = 'view-stack';

    // Hero Banner
    var hero = document.createElement('section');
    hero.className = 'hero-banner';
    hero.setAttribute('aria-label', 'Indonesia at a Glance');
    hero.innerHTML =
      '<div class="hero-layout">' +
        '<div>' +
          '<div class="hero-eyebrow">Republic of Indonesia &bull; National Statistical Compendium</div>' +
          '<h1 class="hero-title">Indonesia at a Glance</h1>' +
          '<p class="hero-desc">Understanding Indonesia Through Data. Explore verified macroeconomic series, demographic cohorts, human development outcomes, and provincial indicators across all ' +
          (provs.length || 38) + ' provinces — compiled offline from BPS Statistics Indonesia, World Bank WDI, IMF, and UNDP.</p>' +
          '<div class="hero-cta-row">' +
            '<a class="btn btn-gold" href="#/regions">Explore 38 Provinces</a>' +
            '<a class="btn btn-primary" href="#/explorer">Open Data Explorer</a>' +
            '<a class="btn" style="background:rgba(255,255,255,0.12);color:#fff;border-color:rgba(255,255,255,0.3)" href="#/economy">Economic Intelligence</a>' +
          '</div>' +
        '</div>' +
        '<div class="hero-summary-panel" aria-label="Key national summary">' +
          '<div class="hero-stat-row"><span class="hero-stat-label">Population (' + esc(popInd ? popInd.year : 'Latest') + ')</span>' +
            '<span class="hero-stat-val tabular">' + esc(popInd ? fmt(popInd.value, popInd.display_unit || popInd.unit) : '279M+') + '</span></div>' +
          '<div class="hero-stat-row"><span class="hero-stat-label">Nominal GDP (' + esc(gdpInd ? gdpInd.year : 'Latest') + ')</span>' +
            '<span class="hero-stat-val tabular">' + esc(gdpInd ? fmt(gdpInd.value, gdpInd.display_unit || gdpInd.unit) : 'USD 1.37T+') + '</span></div>' +
          '<div class="hero-stat-row"><span class="hero-stat-label">Provinces &amp; Regions</span>' +
            '<span class="hero-stat-val tabular">' + (provs.length || 38) + ' Provinces / 7 Island Regions</span></div>' +
          '<div class="hero-stat-row"><span class="hero-stat-label">' + (hdiInd ? 'Human Development Index' : 'Verified Indicators') + '</span>' +
            '<span class="hero-stat-val tabular">' + (hdiInd ? esc(fmt(hdiInd.value, hdiInd.display_unit || hdiInd.unit) + ' (' + hdiInd.year + ')') : allIndicators.length + ' Series') + '</span></div>' +
        '</div>' +
      '</div>';
    root.appendChild(hero);

    // 10 National Indicator Cards
    var kpiSec = document.createElement('section');
    kpiSec.setAttribute('aria-labelledby', 'kpi-section-heading');
    kpiSec.innerHTML =
      '<div class="section-header" style="margin-bottom:14px">' +
        '<div><h2 id="kpi-section-heading" class="subsection-heading">Key National Indicators</h2>' +
        '<p class="subsection-sub">Headline macroeconomic, demographic, and social indicators with historical change and official provenance.</p></div>' +
        '<div class="section-actions"><a class="btn btn-sm" href="#/methodology">View Source Provenance</a></div>' +
      '</div>' +
      '<div class="kpi-grid">' + headline.map(renderKpiCardHtml).join('') + '</div>';
    root.appendChild(kpiSec);

    // Quick Charts Preview
    var chartPair = document.createElement('section');
    chartPair.className = 'grid-2';
    var leftChartBox = document.createElement('div');
    var rightChartBox = document.createElement('div');
    chartPair.appendChild(leftChartBox);
    chartPair.appendChild(rightChartBox);
    root.appendChild(chartPair);

    var gdpGrowthInd = findIndicator(allIndicators, ['gdp_growth', 'ny.gdp.mktp.kd.zg', 'gdp growth']);
    var popSeriesInd = findIndicator(allIndicators, ['population_total', 'sp.pop.totl', 'total population']);

    if (gdpGrowthInd && Array.isArray(gdpGrowthInd.series) && gdpGrowthInd.series.length > 0) {
      renderChartSafe(leftChartBox, 'bar', {
        title: gdpGrowthInd.indicator_name || 'Real GDP Growth Rate',
        subtitle: 'Annual percentage change in real output',
        unit: gdpGrowthInd.display_unit || gdpGrowthInd.unit || '%',
        source: gdpGrowthInd.source_name,
        indicator: gdpGrowthInd
      });
    } else {
      renderChartSafe(leftChartBox, 'line', { title: 'Real GDP Growth Rate', series: [] });
    }

    if (popSeriesInd && Array.isArray(popSeriesInd.series) && popSeriesInd.series.length > 0) {
      renderChartSafe(rightChartBox, 'area', {
        title: popSeriesInd.indicator_name || 'Total Population Trajectory',
        subtitle: 'Long-term demographic expansion across the archipelago',
        unit: popSeriesInd.display_unit || popSeriesInd.unit || 'People',
        source: popSeriesInd.source_name,
        indicator: popSeriesInd
      });
    } else {
      renderChartSafe(rightChartBox, 'area', { title: 'Population Trajectory', series: [] });
    }

    // 4 Featured Data Stories
    var stories = buildStories(overview, allIndicators);
    var storiesSec = document.createElement('section');
    storiesSec.setAttribute('aria-labelledby', 'stories-heading');
    storiesSec.innerHTML =
      '<div class="section-header" style="margin-bottom:14px">' +
        '<div><h2 id="stories-heading" class="subsection-heading">Featured Data Stories</h2>' +
        '<p class="subsection-sub">Editorial briefings synthesizing Indonesia’s structural economic, demographic, and regional shifts.</p></div>' +
      '</div>' +
      '<div class="stories-grid">' +
      stories.map(function (st) {
        var metricList = Array.isArray(st.metrics) ? st.metrics : [];
        var targetRoute = st.route || 'explorer';
        return '<article class="story-card">' +
          '<span class="story-tag">' + esc(st.tag || 'Data Story') + '</span>' +
          '<h3 class="story-title">' + esc(st.title) + '</h3>' +
          '<p class="story-body">' + esc(st.body || st.summary || '') + '</p>' +
          (metricList.length ? '<div class="story-metrics">' + metricList.map(function (m) {
            return '<span class="story-metric-pill tabular">' + esc(typeof m === 'string' ? m : (m.label + ': ' + m.value)) + '</span>';
          }).join('') + '</div>' : '') +
          '<div class="story-footer">' +
            '<span>Verified National Dataset</span>' +
            '<a class="kpi-explore-link" href="#/' + esc(targetRoute) + '">' + esc(st.cta || 'Open section') + ' &rarr;</a>' +
          '</div>' +
        '</article>';
      }).join('') +
      '</div>';
    root.appendChild(storiesSec);

    container.appendChild(root);
  };

  // 2. Population & Demographics
  NA.views.renderPopulation = function (container) {
    var popList = getIndicatorsList('population');
    var demoSec = NA.data.getSection('demographics') || {};
    var demoList = getIndicatorsList('demographics');
    var combined = popList.concat(demoList.filter(function (d) {
      return !popList.some(function (p) { return p.indicator_id === d.indicator_id; });
    }));

    var root = document.createElement('div');
    root.className = 'view-stack';

    var hdr = document.createElement('div');
    hdr.className = 'section-header';
    hdr.innerHTML =
      '<div><p class="section-eyebrow">Demographic Structure</p>' +
      '<h1 class="section-title">Population &amp; Society</h1>' +
      '<p class="section-lead">Total population trajectory, fertility and mortality dynamics, urbanization, age-dependency shifts, and Indonesia’s 5-year age-sex population pyramid.</p></div>' +
      '<div class="section-actions"><a class="btn btn-sm" href="#/regions">Compare 38 Provinces</a></div>';
    root.appendChild(hdr);

    if (combined.length > 0) {
      var kpiWrap = document.createElement('div');
      kpiWrap.className = 'kpi-grid kpi-grid-compact';
      kpiWrap.innerHTML = combined.slice(0, 6).map(renderKpiCardHtml).join('');
      root.appendChild(kpiWrap);
    }

    // Population Pyramid with unit toggle
    var pyr = demoSec.population_pyramid;
    if (pyr && Array.isArray(pyr.cohorts) && pyr.cohorts.length > 0) {
      var pyrSection = document.createElement('section');
      pyrSection.className = 'panel-card';
      var mode = 'pct';
      var ctrlRow = document.createElement('div');
      ctrlRow.className = 'section-header';
      ctrlRow.style.marginBottom = '12px';
      ctrlRow.innerHTML =
        '<div><h2 class="subsection-heading">Indonesia Population Pyramid (' + esc(pyr.year || 'Latest') + ')</h2>' +
        '<p class="subsection-sub">5-year age cohorts split by sex (male left, female right). Toggle between share (%) and estimated cohort population.</p></div>';
      var btnGroup = document.createElement('div');
      btnGroup.className = 'filter-pills';
      var btnPct = document.createElement('button');
      btnPct.type = 'button';
      btnPct.className = 'filter-pill is-active';
      btnPct.textContent = 'Share (%)';
      var btnPop = document.createElement('button');
      btnPop.type = 'button';
      btnPop.className = 'filter-pill';
      btnPop.textContent = 'Population';
      btnGroup.appendChild(btnPct);
      btnGroup.appendChild(btnPop);
      ctrlRow.appendChild(btnGroup);
      pyrSection.appendChild(ctrlRow);

      var pyrMount = document.createElement('div');
      pyrSection.appendChild(pyrMount);
      root.appendChild(pyrSection);

      function drawPyramid() {
        btnPct.classList.toggle('is-active', mode === 'pct');
        btnPop.classList.toggle('is-active', mode === 'pop');
        renderChartSafe(pyrMount, 'pyramid', {
          title: 'Age-Sex Cohort Distribution (' + (pyr.year || 'Latest') + ')',
          subtitle: mode === 'pct' ? 'Percent of total male / female population' : 'Population count per 5-year age cohort',
          unitMode: mode,
          unit: mode === 'pct' ? '%' : 'People',
          source: pyr.source_name || 'World Bank / UN WPP',
          cohorts: pyr.cohorts
        });
      }
      btnPct.addEventListener('click', function () { mode = 'pct'; drawPyramid(); });
      btnPop.addEventListener('click', function () { mode = 'pop'; drawPyramid(); });
      drawPyramid();
    }

    // Age Brackets & Urbanization Charts
    var chartsGrid = document.createElement('div');
    chartsGrid.className = 'grid-2';
    var ageChartEl = document.createElement('div');
    var urbChartEl = document.createElement('div');
    chartsGrid.appendChild(ageChartEl);
    chartsGrid.appendChild(urbChartEl);
    root.appendChild(chartsGrid);

    var age014 = findIndicator(combined, ['0014', '0_14', '0-14', 'ages 0-14']);
    var age1564 = findIndicator(combined, ['1564', '15_64', '15-64', 'ages 15-64']);
    var age65 = findIndicator(combined, ['65up', '65_plus', '65+', 'ages 65']);
    var ageSeries = [age014, age1564, age65].filter(Boolean);

    if (ageSeries.length > 0) {
      renderChartSafe(ageChartEl, 'line', {
        title: 'Age Structure Transition',
        subtitle: 'Share of population across youth, working-age, and senior cohorts',
        unit: '% of total population',
        source: ageSeries[0].source_name,
        series: ageSeries.map(function (ind) {
          return { name: ind.indicator_name, unit: '%', data: ind.series || [] };
        })
      });
    } else {
      var popTotal = findIndicator(combined, ['population_total', 'sp.pop.totl', 'total population']);
      renderChartSafe(ageChartEl, 'area', {
        title: popTotal ? popTotal.indicator_name : 'Population Growth',
        unit: popTotal ? (popTotal.display_unit || popTotal.unit) : '',
        source: popTotal ? popTotal.source_name : '',
        indicator: popTotal
      });
    }

    var urbanInd = findIndicator(combined, ['urban_population_pct', 'sp.urb.totl.in.zs', 'urban population']);
    var ruralInd = findIndicator(combined, ['rural_population_pct', 'sp.rur.totl.zs', 'rural population']);
    if (urbanInd && ruralInd && isFinite(Number(urbanInd.value)) && isFinite(Number(ruralInd.value))) {
      renderChartSafe(urbChartEl, 'donut', {
        title: 'Urban vs. Rural Share (' + (urbanInd.year || 'Latest') + ')',
        subtitle: 'Distribution of Indonesia’s population across urban and rural areas',
        unit: '%',
        source: urbanInd.source_name,
        centerLabel: 'Urban',
        centerValue: fmt(urbanInd.value, '%'),
        segments: [
          { label: 'Urban Population', value: Number(urbanInd.value) },
          { label: 'Rural Population', value: Number(ruralInd.value) }
        ]
      });
    } else if (urbanInd) {
      renderChartSafe(urbChartEl, 'area', {
        title: urbanInd.indicator_name,
        subtitle: 'Urbanization share over time',
        unit: urbanInd.display_unit || urbanInd.unit || '%',
        source: urbanInd.source_name,
        indicator: urbanInd
      });
    }

    renderIndicatorTableSection(root, combined, 'indonesia-population-demographics');
    container.appendChild(root);
  };

  function renderDomainStandardView(container, cfg) {
    var list = getIndicatorsList(cfg.section);
    var root = document.createElement('div');
    root.className = 'view-stack';

    var hdr = document.createElement('div');
    hdr.className = 'section-header';
    hdr.innerHTML =
      '<div><p class="section-eyebrow">' + esc(cfg.eyebrow) + '</p>' +
      '<h1 class="section-title">' + esc(cfg.title) + '</h1>' +
      '<p class="section-lead">' + esc(cfg.lead) + '</p></div>' +
      '<div class="section-actions"><a class="btn btn-sm" href="#/explorer?category=' + encodeURIComponent(cfg.section) + '">Open in Explorer</a></div>';
    root.appendChild(hdr);

    if (list.length > 0) {
      var kpis = document.createElement('div');
      kpis.className = 'kpi-grid kpi-grid-compact';
      kpis.innerHTML = list.slice(0, 6).map(renderKpiCardHtml).join('');
      root.appendChild(kpis);
    }

    var chartsGrid = document.createElement('div');
    chartsGrid.className = 'grid-2';
    var slotA = document.createElement('div');
    var slotB = document.createElement('div');
    chartsGrid.appendChild(slotA);
    chartsGrid.appendChild(slotB);
    root.appendChild(chartsGrid);

    if (typeof cfg.buildCharts === 'function') {
      cfg.buildCharts(list, slotA, slotB, root);
    }

    renderIndicatorTableSection(root, list, 'indonesia-' + cfg.section);
    container.appendChild(root);
  }

  function buildProvincialBarConfig(metricKey, title, unit, sortDesc) {
    var regions = NA.data.getRegions();
    var provs = regions && Array.isArray(regions.provinces) ? regions.provinces : [];
    var items = provs
      .map(function (p) {
        var val = p.indicators ? p.indicators[metricKey] : null;
        return { label: p.name, value: val !== null && val !== undefined ? Number(val) : null };
      })
      .filter(function (x) { return x.value !== null && isFinite(x.value); })
      .sort(function (a, b) { return sortDesc ? (b.value - a.value) : (a.value - b.value); })
      .slice(0, 12);

    return {
      title: title,
      subtitle: 'Top 12 provinces with published BPS data (' + (regions.year || 'Latest') + ')',
      unit: unit,
      source: 'BPS Statistics Indonesia',
      series: [{
        name: title,
        unit: unit,
        data: items.map(function (it) { return { x: it.label, y: it.value }; })
      }]
    };
  }

  // 3. Education
  NA.views.renderEducation = function (container) {
    renderDomainStandardView(container, {
      section: 'education',
      eyebrow: 'Human Capital',
      title: 'Education & Schooling',
      lead: 'Literacy attainment, mean years of schooling, gross enrollment ratios across primary, secondary, and tertiary tiers, pupil-teacher ratios, and public education spending.',
      buildCharts: function (list, slotA, slotB) {
        var prim = findIndicator(list, ['se.prm.enrr', 'primary']);
        var sec = findIndicator(list, ['se.sec.enrr', 'secondary']);
        var tert = findIndicator(list, ['se.ter.enrr', 'tertiary']);
        var enrollSeries = [prim, sec, tert].filter(Boolean);

        if (enrollSeries.length > 0) {
          renderChartSafe(slotA, 'line', {
            title: 'School Enrollment Across Tiers',
            subtitle: 'Gross enrollment ratios from primary through tertiary education',
            unit: '% gross',
            source: enrollSeries[0].source_name,
            series: enrollSeries.map(function (ind) {
              return { name: ind.indicator_name, unit: '%', data: ind.series || [] };
            })
          });
        } else if (list[0]) {
          renderChartSafe(slotA, 'area', { title: list[0].indicator_name, indicator: list[0], source: list[0].source_name });
        }

        var provCfg = buildProvincialBarConfig('mean_years_schooling', 'Provincial Mean Years of Schooling', 'Years', true);
        if (provCfg.series[0].data.length > 0) {
          renderChartSafe(slotB, 'horizontalBar', provCfg);
        } else {
          var lit = findIndicator(list, ['literacy', 'se.adt.litr']);
          if (lit) renderChartSafe(slotB, 'area', { title: lit.indicator_name, indicator: lit, source: lit.source_name });
        }
      }
    });
  };

  // 4. Health
  NA.views.renderHealth = function (container) {
    renderDomainStandardView(container, {
      section: 'health',
      eyebrow: 'Public Health',
      title: 'Health & Wellbeing',
      lead: 'Life expectancy at birth, infant, under-5, and maternal mortality trends, healthcare capacity, immunization, and nutrition indicators.',
      buildCharts: function (list, slotA, slotB) {
        var life = findIndicator(list, ['life_expectancy', 'sp.dyn.le00']);
        if (life) {
          renderChartSafe(slotA, 'area', {
            title: life.indicator_name,
            subtitle: 'Long-term improvement in national longevity',
            unit: life.display_unit || life.unit || 'Years',
            source: life.source_name,
            indicator: life
          });
        }

        var inf = findIndicator(list, ['infant_mortality', 'sp.dyn.imrt']);
        var u5 = findIndicator(list, ['under5', 'sh.dyn.mort']);
        var mortSeries = [inf, u5].filter(Boolean);
        if (mortSeries.length > 0) {
          renderChartSafe(slotB, 'line', {
            title: 'Child & Infant Mortality Reduction',
            subtitle: 'Deaths per 1,000 live births',
            unit: 'per 1,000 live births',
            source: mortSeries[0].source_name,
            series: mortSeries.map(function (ind) {
              return { name: ind.indicator_name, unit: 'per 1,000', data: ind.series || [] };
            })
          });
        } else {
          var provCfg = buildProvincialBarConfig('life_expectancy_years', 'Provincial Life Expectancy Leaders', 'Years', true);
          renderChartSafe(slotB, 'horizontalBar', provCfg);
        }
      }
    });
  };

  // 5. Poverty & Inequality
  NA.views.renderPoverty = function (container) {
    renderDomainStandardView(container, {
      section: 'poverty',
      eyebrow: 'Social Equity',
      title: 'Poverty & Inequality',
      lead: 'National poverty headcount, international $2.15/$3.65/$6.85 purchasing-power lines, Gini inequality index, and income distribution across quintiles.',
      buildCharts: function (list, slotA, slotB) {
        var nat = findIndicator(list, ['poverty_rate_national', 'si.pov.nahc', 'national poverty']);
        var p215 = findIndicator(list, ['215', '2.15', 'si.pov.dday']);
        var p365 = findIndicator(list, ['365', '3.65', 'si.pov.lmic']);
        var povSeries = [nat, p215, p365].filter(Boolean);

        if (povSeries.length > 0) {
          renderChartSafe(slotA, 'line', {
            title: 'Poverty Headcount Trajectories',
            subtitle: 'National poverty line alongside international PPP thresholds',
            unit: '% of population',
            source: povSeries[0].source_name,
            series: povSeries.map(function (ind) {
              return { name: ind.indicator_name, unit: '%', data: ind.series || [] };
            })
          });
        }

        var provPov = buildProvincialBarConfig('poverty_rate_pct', 'Highest Provincial Poverty Rates', '%', true);
        if (provPov.series[0].data.length > 0) {
          renderChartSafe(slotB, 'horizontalBar', provPov);
        } else {
          var gini = findIndicator(list, ['gini', 'si.pov.gini']);
          if (gini) renderChartSafe(slotB, 'area', { title: gini.indicator_name, indicator: gini, source: gini.source_name });
        }
      }
    });
  };

  // 6. Infrastructure & Digital
  NA.views.renderInfrastructure = function (container) {
    renderDomainStandardView(container, {
      section: 'infrastructure',
      eyebrow: 'Physical & Digital Connectivity',
      title: 'Infrastructure & Digital Access',
      lead: 'Electrification reach, internet and mobile adoption, safe drinking water, basic sanitation, and logistics connectivity across the Indonesian archipelago.',
      buildCharts: function (list, slotA, slotB) {
        var elec = findIndicator(list, ['eg.elc.accs', 'electricity']);
        var net = findIndicator(list, ['it.net.user', 'internet']);
        var water = findIndicator(list, ['sh.h2o.basw', 'drinking water', 'water']);
        var san = findIndicator(list, ['sh.sta.bass', 'basic sanitation', 'sanitation']);
        var accessSeries = [elec, net, water, san].filter(Boolean);

        if (accessSeries.length > 0) {
          renderChartSafe(slotA, 'line', {
            title: 'Essential Infrastructure & Digital Expansion',
            subtitle: 'Share of population with access to electricity, internet, water, and sanitation',
            unit: '% of population',
            source: accessSeries[0].source_name,
            series: accessSeries.map(function (ind) {
              return { name: ind.indicator_name, unit: '%', data: ind.series || [] };
            })
          });
        }

        var mob = findIndicator(list, ['mobile', 'it.cel.sets']);
        if (mob) {
          renderChartSafe(slotB, 'area', {
            title: mob.indicator_name,
            subtitle: 'Subscriptions per 100 residents',
            unit: mob.display_unit || mob.unit || 'per 100 people',
            source: mob.source_name,
            indicator: mob
          });
        } else if (net) {
          renderChartSafe(slotB, 'area', {
            title: net.indicator_name,
            unit: net.display_unit || net.unit || '%',
            source: net.source_name,
            indicator: net
          });
        }
      }
    });
  };

  // 7. Environment & Climate
  NA.views.renderEnvironment = function (container) {
    renderDomainStandardView(container, {
      section: 'environment',
      eyebrow: 'Natural Capital & Sustainability',
      title: 'Environment & Climate',
      lead: 'Forest cover trends, greenhouse gas and CO2 emissions per capita, renewable energy share, and ecological conservation indicators.',
      buildCharts: function (list, slotA, slotB) {
        var co2 = findIndicator(list, ['co2', 'en.atm.co2e', 'emissions']);
        var ren = findIndicator(list, ['renewable', 'eg.fec.rnew']);
        if (co2 && ren) {
          renderChartSafe(slotA, 'comparative', {
            title: 'CO2 Emissions vs. Renewable Energy Share',
            subtitle: 'Indexed comparison (base year = 100) highlighting energy-transition dynamics',
            mode: 'indexed',
            source: co2.source_name,
            series: [
              { name: co2.indicator_name, unit: co2.display_unit || co2.unit || '', data: co2.series || [] },
              { name: ren.indicator_name, unit: ren.display_unit || ren.unit || '', data: ren.series || [] }
            ]
          });
        } else if (co2) {
          renderChartSafe(slotA, 'area', { title: co2.indicator_name, indicator: co2, source: co2.source_name });
        }

        var forest = findIndicator(list, ['forest', 'ag.lnd.frst']);
        if (forest) {
          renderChartSafe(slotB, 'area', {
            title: forest.indicator_name,
            subtitle: 'Share of total land area under forest cover',
            unit: forest.display_unit || forest.unit || '% of land area',
            source: forest.source_name,
            indicator: forest
          });
        } else if (ren) {
          renderChartSafe(slotB, 'line', { title: ren.indicator_name, indicator: ren, source: ren.source_name });
        }
      }
    });
  };

  // 8. Methodology & Sources
  NA.views.renderMethodology = function (container) {
    var meta = NA.data.getMetadata() || {};
    var allIndicators = NA.data.getAllIndicators();
    var regions = NA.data.getRegions() || {};

    var root = document.createElement('div');
    root.className = 'view-stack';

    var hdr = document.createElement('div');
    hdr.className = 'section-header';
    hdr.innerHTML =
      '<div><p class="section-eyebrow">Transparency &amp; Provenance</p>' +
      '<h1 class="section-title">Methodology &amp; Official Sources</h1>' +
      '<p class="section-lead">Complete statistical provenance, retrieval registry, unit conventions, and documented data limitations across all bundled Indonesian datasets.</p></div>';

    var actionRow = document.createElement('div');
    actionRow.className = 'section-actions';
    var copyMetaBtn = document.createElement('button');
    copyMetaBtn.type = 'button';
    copyMetaBtn.className = 'btn btn-sm';
    copyMetaBtn.textContent = 'Copy Provenance JSON';
    copyMetaBtn.addEventListener('click', function () {
      NA.export.copyText(JSON.stringify(meta, null, 2), copyMetaBtn);
    });
    var exportProvBtn = document.createElement('button');
    exportProvBtn.type = 'button';
    exportProvBtn.className = 'btn btn-sm btn-primary';
    exportProvBtn.textContent = 'Export Provenance CSV';

    actionRow.appendChild(copyMetaBtn);
    actionRow.appendChild(exportProvBtn);
    hdr.appendChild(actionRow);
    root.appendChild(hdr);

    // Aggregate distinct source rows
    var sourceMap = Object.create(null);
    allIndicators.forEach(function (ind) {
      var sName = ind.source_name || 'Official Statistics';
      if (!sourceMap[sName]) {
        sourceMap[sName] = {
          source_name: sName,
          source_url: ind.source_url || '',
          categories: {},
          minYear: Infinity,
          maxYear: -Infinity,
          count: 0,
          retrieved_at: ind.retrieved_at || ''
        };
      }
      var rec = sourceMap[sName];
      rec.count += 1;
      if (ind.category) rec.categories[ind.category] = true;
      var y = Number(ind.year);
      if (isFinite(y)) {
        if (y < rec.minYear) rec.minYear = y;
        if (y > rec.maxYear) rec.maxYear = y;
      }
    });

    var provenanceRows = Object.keys(sourceMap).map(function (k) {
      var r = sourceMap[k];
      var cats = Object.keys(r.categories).join(', ') || 'National Statistics';
      var span = isFinite(r.maxYear) ? (r.minYear === r.maxYear ? String(r.maxYear) : r.minYear + '–' + r.maxYear) : 'Multi-year';
      return {
        source_name: r.source_name,
        domains: cats,
        indicators_count: r.count,
        latest_horizon: span,
        retrieved_at: r.retrieved_at ? String(r.retrieved_at).slice(0, 10) : 'Bundled',
        reference: r.source_url || 'Official statistical portal'
      };
    });

    if (Array.isArray(meta.sources)) {
      meta.sources.forEach(function (ms) {
        if (ms && ms.source_name && !sourceMap[ms.source_name]) {
          provenanceRows.push({
            source_name: ms.source_name,
            domains: ms.coverage || ms.domains || 'Regional / Thematic',
            indicators_count: ms.indicator_count || '—',
            latest_horizon: ms.year_range || ms.latest_year || 'Multi-year',
            retrieved_at: ms.retrieved_at ? String(ms.retrieved_at).slice(0, 10) : 'Bundled',
            reference: ms.source_url || ms.note || 'Official statistical portal'
          });
        }
      });
    }

    exportProvBtn.addEventListener('click', function () {
      NA.export.toCSV(provenanceRows, 'nusantara-data-atlas-provenance.csv');
    });

    var tableCard = document.createElement('section');
    tableCard.className = 'panel-card';
    tableCard.innerHTML =
      '<h2 class="subsection-heading">Official Source Provenance Registry</h2>' +
      '<p class="subsection-sub">Every observation in Nusantara Data Atlas traces to its publishing agency, indicator catalog, and retrieval date.</p>' +
      '<div class="data-table-wrap"><table class="data-table">' +
      '<thead><tr><th>Publishing Agency / Source</th><th>Domains Covered</th><th class="num">Indicators</th><th>Reference Horizon</th><th>Retrieved</th><th>Official Reference</th></tr></thead>' +
      '<tbody>' + provenanceRows.map(function (row) {
        return '<tr><td><strong>' + esc(row.source_name) + '</strong></td>' +
          '<td>' + esc(row.domains) + '</td>' +
          '<td class="num">' + esc(row.indicators_count) + '</td>' +
          '<td class="tabular">' + esc(row.latest_horizon) + '</td>' +
          '<td class="tabular">' + esc(row.retrieved_at) + '</td>' +
          '<td><code>' + esc(row.reference) + '</code></td></tr>';
      }).join('') +
      '</tbody></table></div>';
    root.appendChild(tableCard);

    // Methodology & Limitations Notes
    var notesGrid = document.createElement('section');
    notesGrid.className = 'grid-2';
    notesGrid.innerHTML =
      '<article class="panel-card">' +
        '<h2 class="subsection-heading">Provincial Scope &amp; 2022 Papua Expansion</h2>' +
        '<p>Following Indonesia’s 2022 administrative reorganization establishing four new provinces in Papua (<em>Papua Selatan</em>, <em>Papua Tengah</em>, <em>Papua Pegunungan</em>, and <em>Papua Barat Daya</em>), Nusantara Data Atlas covers all <strong>' +
        ((regions.provinces && regions.provinces.length) || 38) + ' provinces</strong> across seven island regions.</p>' +
        '<p>Where BPS Statistics Indonesia has not yet published separate historical or sub-indicator estimates for newly formed provinces, fields are explicitly preserved as <code>null</code> (displayed as <code>N/A</code>) with methodological footnotes rather than interpolated or estimated.</p>' +
      '</article>' +
      '<article class="panel-card">' +
        '<h2 class="subsection-heading">Reporting Lags, Units &amp; Offline Architecture</h2>' +
        '<p>Cross-national series from the World Bank WDI, IMF, and UNDP carry standard 1–2 year publication lags depending on national census and household survey cycles (SUSENAS, SAKERNAS).</p>' +
        '<p>Original currency and physical units (current USD, IDR billions/thousands, %, per 1,000 live births, years) are preserved on every record. All ' +
        allIndicators.length + ' indicators and provincial tables are pre-bundled for zero-network offline use via both <code>file://</code> and local HTTP servers.</p>' +
      '</article>';
    root.appendChild(notesGrid);

    if (Array.isArray(meta.limitations) && meta.limitations.length > 0) {
      var limCard = document.createElement('section');
      limCard.className = 'callout-box';
      limCard.innerHTML =
        '<strong>Dataset-Specific Methodological Notes:</strong><ul style="margin:8px 0 0;padding-left:20px">' +
        meta.limitations.map(function (l) {
          return '<li>' + esc(typeof l === 'string' ? l : (l.title ? l.title + ': ' + l.detail : JSON.stringify(l))) + '</li>';
        }).join('') +
        '</ul>';
      root.appendChild(limCard);
    }

    if (Array.isArray(meta.missing_data) && meta.missing_data.length > 0) {
      var missCard = document.createElement('section');
      missCard.className = 'panel-card';
      missCard.innerHTML =
        '<h2 class="subsection-heading">Logged Missing or Archived Official Series</h2>' +
        '<p class="subsection-sub">Series queried from upstream APIs that returned empty or archived responses are documented explicitly rather than imputed.</p>' +
        '<div class="data-table-wrap"><table class="data-table">' +
        '<thead><tr><th>Indicator Code</th><th>Source</th><th>Reason</th></tr></thead>' +
        '<tbody>' + meta.missing_data.map(function (m) {
          return '<tr><td><code>' + esc(m.indicator_id || m.source_code) + '</code></td>' +
            '<td>' + esc(m.source_name || '') + '</td>' +
            '<td>' + esc(m.reason || 'Unavailable') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      root.appendChild(missCard);
    }

    container.appendChild(root);
  };
}(window));
