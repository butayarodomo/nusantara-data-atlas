(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});
  NA.views = NA.views || {};

  var PROV_METRICS = [
    { key: 'hdi', name: 'Provincial Human Development Index (IPM)', unit: 'Index (0–100)' },
    { key: 'population', name: 'Provincial Population', unit: 'People' },
    { key: 'grdp_billion_idr', name: 'Provincial GRDP (Current Prices)', unit: 'Billion IDR' },
    { key: 'grdp_per_capita_thousand_idr', name: 'Provincial GRDP per Capita', unit: 'Thousand IDR' },
    { key: 'poverty_rate_pct', name: 'Provincial Poverty Rate', unit: '%' },
    { key: 'life_expectancy_years', name: 'Provincial Life Expectancy at Birth', unit: 'Years' },
    { key: 'unemployment_rate_pct', name: 'Provincial Open Unemployment Rate', unit: '%' },
    { key: 'mean_years_schooling', name: 'Provincial Mean Years of Schooling', unit: 'Years' }
  ];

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

  function buildProvincialPseudoIndicators() {
    var reg = NA.data.getRegions();
    if (!reg || !Array.isArray(reg.provinces) || reg.provinces.length === 0) return [];
    return PROV_METRICS.map(function (pm) {
      return {
        indicator_id: 'PROV.' + pm.key.toUpperCase(),
        indicator_name: pm.name + ' (38 Provinces)',
        category: 'Regional',
        subcategory: 'Provincial Cross-Section',
        value: null,
        unit: pm.unit,
        display_unit: pm.unit,
        year: 2024,
        geographic_level: 'provincial',
        geography: '38 Indonesian Provinces',
        source_name: reg.source_name || 'BPS Statistics Indonesia',
        source_url: reg.source_url || '',
        retrieved_at: reg.retrieved_at || '',
        methodology_note: 'Cross-sectional distribution across all 38 provinces in regions.json.',
        _isProvincial: true,
        _provKey: pm.key,
        series: reg.provinces.map(function (p) {
          var raw = p.indicators ? p.indicators[pm.key] : null;
          return {
            year: p.name,
            value: (raw === null || raw === undefined || !isFinite(Number(raw))) ? null : Number(raw)
          };
        })
      };
    });
  }

  function sliceSeries(series, yearFrom, yearTo, isProvincial) {
    if (!Array.isArray(series)) return [];
    if (isProvincial) return series.slice();
    return series.filter(function (pt) {
      var y = Number(pt && pt.year);
      return isFinite(y) && y >= yearFrom && y <= yearTo;
    }).sort(function (a, b) {
      return Number(a.year) - Number(b.year);
    });
  }

  function getLatestValid(ind) {
    if (ind && Array.isArray(ind.series)) {
      for (var i = ind.series.length - 1; i >= 0; i -= 1) {
        var pt = ind.series[i];
        if (pt && pt.value !== null && pt.value !== undefined && isFinite(Number(pt.value))) {
          return { year: pt.year, value: Number(pt.value) };
        }
      }
    }
    if (ind && ind.value !== null && ind.value !== undefined && isFinite(Number(ind.value))) {
      return { year: ind.year, value: Number(ind.value) };
    }
    return null;
  }

  NA.views.renderExplorer = function (container, routeState) {
    if (!container) return;
    container.innerHTML = '';

    var nationalIndicators = NA.data.getAllIndicators();
    var provincialIndicators = buildProvincialPseudoIndicators();
    var allIndicators = nationalIndicators.concat(provincialIndicators);

    var categories = ['all'];
    var catSeen = { all: true };
    allIndicators.forEach(function (ind) {
      var cat = String(ind.category || ind._section || 'Other');
      if (!catSeen[cat.toLowerCase()]) {
        catSeen[cat.toLowerCase()] = true;
        categories.push(cat);
      }
    });

    var minY = 1960;
    var maxY = 2025;
    nationalIndicators.forEach(function (ind) {
      (ind.series || []).forEach(function (pt) {
        var y = Number(pt && pt.year);
        if (isFinite(y)) {
          if (y < minY || minY === 1960) minY = Math.min(minY, y);
          if (y > maxY) maxY = y;
        }
      });
    });

    var initialQ = (routeState && routeState.params && routeState.params.q) ? String(routeState.params.q) : '';
    var initialInd = (routeState && routeState.params && (routeState.params.id || routeState.params.indicator))
      ? String(routeState.params.id || routeState.params.indicator) : '';
    var initialCat = (routeState && routeState.params && routeState.params.category)
      ? String(routeState.params.category) : 'all';
    var matchedCat = categories.filter(function (c) {
      return c.toLowerCase() === initialCat.toLowerCase();
    })[0] || 'all';

    var defaultSelected = [];
    if (initialInd && allIndicators.some(function (i) { return i.indicator_id === initialInd; })) {
      defaultSelected = [initialInd];
    } else if (nationalIndicators.length > 0) {
      var pref = matchedCat !== 'all'
        ? allIndicators.filter(function (i) {
            return String(i.category || '').toLowerCase() === matchedCat.toLowerCase() ||
              String(i._section || '').toLowerCase() === matchedCat.toLowerCase();
          }).slice(0, 2).map(function (i) { return i.indicator_id; })
        : ['NY.GDP.MKTP.KD.ZG', 'FP.CPI.TOTL.ZG'];
      pref.forEach(function (pid) {
        if (nationalIndicators.some(function (i) { return i.indicator_id === pid; })) {
          defaultSelected.push(pid);
        }
      });
      if (defaultSelected.length === 0) defaultSelected = [nationalIndicators[0].indicator_id];
    }

    var state = {
      q: initialQ,
      category: matchedCat,
      geoLevel: 'all',
      yearFrom: 2000,
      yearTo: maxY,
      vizType: 'line',
      compareMode: 'indexed',
      selectedIds: defaultSelected
    };

    var root = document.createElement('div');
    root.className = 'view-stack';
    container.appendChild(root);

    // Header
    var header = document.createElement('header');
    header.className = 'section-header';
    header.innerHTML =
      '<div>' +
      '<p class="section-eyebrow">Interactive Data Workbench</p>' +
      '<h1 class="section-title">Indonesia Data Explorer</h1>' +
      '<p class="section-lead">Search ' + allIndicators.length + ' national and provincial series, compare up to 3 indicators, inspect raw values, and export CSV/JSON offline.</p>' +
      '</div>' +
      '<div class="section-actions">' +
      '<button type="button" class="btn btn-primary btn-sm" id="exp-export-csv">Export Selected CSV</button>' +
      '<button type="button" class="btn btn-sm" id="exp-copy-json">Copy Provenance JSON</button>' +
      '</div>';
    root.appendChild(header);

    // Filter Bar
    var filterHost = document.createElement('div');
    root.appendChild(filterHost);

    // Main Explorer Split Layout
    var layout = document.createElement('div');
    layout.className = 'explorer-layout';

    var listPanel = document.createElement('aside');
    listPanel.className = 'panel-card';
    listPanel.style.padding = '12px 14px';
    listPanel.setAttribute('aria-label', 'Indicator selector list');

    var stagePanel = document.createElement('div');
    stagePanel.className = 'view-stack';
    stagePanel.style.gap = '12px';

    layout.appendChild(listPanel);
    layout.appendChild(stagePanel);
    root.appendChild(layout);

    // Visualization controls + Chart Host + Raw Values Inspector
    var toolbarCard = document.createElement('div');
    toolbarCard.className = 'panel-card';
    toolbarCard.style.padding = '10px 14px';
    var chartHost = document.createElement('div');
    var rawTableHost = document.createElement('div');
    var provenanceBox = document.createElement('div');
    provenanceBox.className = 'panel-card';
    stagePanel.appendChild(toolbarCard);
    stagePanel.appendChild(chartHost);
    stagePanel.appendChild(rawTableHost);
    stagePanel.appendChild(provenanceBox);

    function getFilteredList() {
      var terms = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      return allIndicators.filter(function (ind) {
        if (state.category !== 'all') {
          var c1 = String(ind.category || '').toLowerCase();
          var c2 = String(ind._section || '').toLowerCase();
          if (c1 !== state.category.toLowerCase() && c2 !== state.category.toLowerCase()) return false;
        }
        if (state.geoLevel !== 'all') {
          var lvl = String(ind.geographic_level || 'national').toLowerCase();
          if (lvl !== state.geoLevel) return false;
        }
        if (terms.length > 0) {
          var hay = [
            ind.indicator_name,
            ind.indicator_id,
            ind.category,
            ind.subcategory,
            ind.source_name,
            ind.unit,
            ind.display_unit
          ].join(' ').toLowerCase();
          for (var i = 0; i < terms.length; i += 1) {
            if (hay.indexOf(terms[i]) === -1) return false;
          }
        }
        return true;
      });
    }

    function getSelectedIndicators() {
      return state.selectedIds.map(function (id) {
        return allIndicators.filter(function (i) { return i.indicator_id === id; })[0];
      }).filter(Boolean);
    }

    NA.filters.createFilterBar(filterHost, {
      ariaLabel: 'Data Explorer filters',
      search: {
        id: 'q',
        label: 'Search Indicators',
        placeholder: 'Search GDP, literacy, stunting, CO2, poverty, province...',
        value: state.q
      },
      selects: [
        {
          id: 'category',
          label: 'Category',
          value: state.category,
          options: categories.map(function (c) {
            return { value: c, label: c === 'all' ? 'All Categories' : c };
          })
        },
        {
          id: 'geoLevel',
          label: 'Geography',
          value: state.geoLevel,
          options: [
            { value: 'all', label: 'All Geographies' },
            { value: 'national', label: 'National (Indonesia)' },
            { value: 'provincial', label: 'Provincial (38 Provinces)' }
          ]
        }
      ],
      yearRange: {
        min: 1960,
        max: maxY,
        from: state.yearFrom,
        to: state.yearTo
      },
      showReset: true
    }, function (next) {
      state.q = next.q || '';
      state.category = next.category || 'all';
      state.geoLevel = next.geoLevel || 'all';
      state.yearFrom = Math.min(Number(next.yearFrom) || 1960, Number(next.yearTo) || maxY);
      state.yearTo = Math.max(Number(next.yearFrom) || 1960, Number(next.yearTo) || maxY);
      renderList();
      renderStage();
    });

    function renderList() {
      var list = getFilteredList();
      listPanel.innerHTML = '';

      var head = document.createElement('div');
      head.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:8px;';
      head.innerHTML =
        '<div><strong style="font-size:0.92rem;">Indicators (' + list.length + ')</strong>' +
        '<div style="font-size:0.75rem;color:var(--text-muted);">Select up to 3 to compare (' + state.selectedIds.length + '/3)</div></div>' +
        (state.selectedIds.length > 0 ? '<button type="button" class="btn btn-sm" id="exp-clear-sel">Clear</button>' : '');
      listPanel.appendChild(head);

      var clearBtn = document.getElementById('exp-clear-sel');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          state.selectedIds = [];
          renderList();
          renderStage();
        });
      }

      var listWrap = document.createElement('div');
      listWrap.className = 'explorer-list';
      listPanel.appendChild(listWrap);

      if (list.length === 0) {
        listWrap.innerHTML = '<div class="chart-empty">No indicators matched your search criteria.</div>';
        return;
      }

      list.forEach(function (ind) {
        var isSel = state.selectedIds.indexOf(ind.indicator_id) !== -1;
        var latest = getLatestValid(ind);
        var unit = ind.display_unit || ind.unit || '';

        var itemBtn = document.createElement('button');
        itemBtn.type = 'button';
        itemBtn.className = 'explorer-item' + (isSel ? ' is-selected' : '');
        itemBtn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        var unitTail = (unit && unit !== '%') ? (' ' + escapeHtml(unit)) : '';
        itemBtn.innerHTML =
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:3px;">' +
          '<span class="badge ' + (ind._isProvincial ? 'badge-gold' : 'badge-blue') + '">' + escapeHtml(ind.category || ind._section || 'Data') + '</span>' +
          '<span style="font-size:0.72rem;color:var(--text-muted);font-family:var(--font-mono);">' + escapeHtml(ind.indicator_id) + '</span>' +
          '</div>' +
          '<div style="font-weight:700;font-size:0.86rem;line-height:1.3;">' + escapeHtml(ind.indicator_name) + '</div>' +
          '<div style="font-size:0.75rem;color:var(--text-muted);margin-top:4px;display:flex;justify-content:space-between;gap:8px;">' +
          '<span>' + (latest && !ind._isProvincial ? ('Latest (' + latest.year + '): <strong>' + escapeHtml(NA.data.formatNumber(latest.value, unit)) + '</strong>' + unitTail) : escapeHtml(unit)) + '</span>' +
          '<span>' + (isSel ? 'Selected' : '+ Select') + '</span>' +
          '</div>';

        itemBtn.addEventListener('click', function () {
          var idx = state.selectedIds.indexOf(ind.indicator_id);
          if (idx !== -1) {
            state.selectedIds.splice(idx, 1);
          } else {
            if (state.selectedIds.length >= 3) {
              state.selectedIds.shift();
              NA.export.showToast('Maximum 3 indicators selected — replaced oldest selection.');
            }
            state.selectedIds.push(ind.indicator_id);
          }
          renderList();
          renderStage();
        });

        listWrap.appendChild(itemBtn);
      });
    }

    function renderToolbar(selected) {
      toolbarCard.innerHTML = '';
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;';

      // Chart Type Switcher
      var vizWrap = document.createElement('div');
      vizWrap.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
      vizWrap.innerHTML = '<span class="filter-label">Visualization:</span>';
      var vizBtns = document.createElement('div');
      vizBtns.className = 'filter-pills';
      [
        { id: 'line', label: 'Line' },
        { id: 'area', label: 'Area' },
        { id: 'bar', label: 'Bar' },
        { id: 'table', label: 'Table' }
      ].forEach(function (vt) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'filter-pill' + (state.vizType === vt.id ? ' is-active' : '');
        b.textContent = vt.label;
        b.addEventListener('click', function () {
          state.vizType = vt.id;
          renderStage();
        });
        vizBtns.appendChild(b);
      });
      vizWrap.appendChild(vizBtns);
      row.appendChild(vizWrap);

      // Multi-Indicator Comparison Mode (when > 1 selected)
      var hasMixedAxes = selected.some(function (i) { return i._isProvincial; }) &&
        selected.some(function (i) { return !i._isProvincial; });
      if (selected.length > 1) {
        var cmpWrap = document.createElement('div');
        cmpWrap.style.cssText = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;';
        if (hasMixedAxes) {
          cmpWrap.innerHTML = '<span class="badge badge-gold">Mixed National + Provincial Axes: Multi-Panel Active</span>';
        } else {
          cmpWrap.innerHTML = '<span class="filter-label">Multi-Series Mode:</span>';
          var cmpBtns = document.createElement('div');
          cmpBtns.className = 'filter-pills';
          [
            { id: 'indexed', label: 'Index (100)' },
            { id: 'raw', label: 'Raw Overlay' },
            { id: 'panels', label: 'Multi-Panel' }
          ].forEach(function (cm) {
            var b = document.createElement('button');
            b.type = 'button';
            b.className = 'filter-pill' + (state.compareMode === cm.id ? ' is-active' : '');
            b.textContent = cm.label;
            b.addEventListener('click', function () {
              state.compareMode = cm.id;
              renderStage();
            });
            cmpBtns.appendChild(b);
          });
          cmpWrap.appendChild(cmpBtns);
        }
        row.appendChild(cmpWrap);
      }

      toolbarCard.appendChild(row);
    }

    function renderStage() {
      var selected = getSelectedIndicators();
      renderToolbar(selected);
      chartHost.innerHTML = '';
      rawTableHost.innerHTML = '';
      provenanceBox.innerHTML = '';

      if (selected.length === 0) {
        chartHost.innerHTML = '<div class="panel-card"><div class="chart-empty">Select 1 to 3 indicators from the left panel to visualize and inspect underlying values.</div></div>';
        return;
      }

      var allProvincial = selected.every(function (i) { return i._isProvincial; });
      var hasMixedAxes = selected.some(function (i) { return i._isProvincial; }) &&
        selected.some(function (i) { return !i._isProvincial; });
      var seriesList = selected.map(function (ind, idx) {
        return {
          name: ind.indicator_name,
          unit: ind.display_unit || ind.unit || '',
          color: NA.charts.PALETTE[idx % NA.charts.PALETTE.length],
          data: sliceSeries(ind.series, state.yearFrom, state.yearTo, ind._isProvincial)
        };
      });

      var titleStr = selected.length === 1
        ? selected[0].indicator_name
        : ('Comparing ' + selected.length + ' Indicators');
      var sourceStr = selected.map(function (i) { return i.source_name; })
        .filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join('; ');

      if (selected.length > 1 && (state.compareMode === 'panels' || hasMixedAxes) && state.vizType !== 'table') {
        var grid = document.createElement('div');
        grid.className = 'grid-2';
        chartHost.appendChild(grid);
        selected.forEach(function (ind, idx) {
          var slot = document.createElement('div');
          grid.appendChild(slot);
          var cfg = {
            title: ind.indicator_name,
            unit: ind.display_unit || ind.unit || '',
            source: ind.source_name,
            yearRange: ind._isProvincial ? '38 Provinces' : (state.yearFrom + '–' + state.yearTo),
            methodologyNote: ind.methodology_note,
            series: [{
              name: ind.indicator_name,
              unit: ind.display_unit || ind.unit || '',
              color: NA.charts.PALETTE[idx % NA.charts.PALETTE.length],
              data: sliceSeries(ind.series, state.yearFrom, state.yearTo, ind._isProvincial)
            }]
          };
          if (ind._isProvincial && state.vizType !== 'bar') {
            NA.charts.horizontalBar(slot, {
              title: ind.indicator_name,
              unit: ind.display_unit || ind.unit || '',
              source: ind.source_name,
              maxItems: 15,
              items: ind.series.map(function (pt) {
                return { label: pt.year, value: pt.value, color: NA.charts.PALETTE[idx % NA.charts.PALETTE.length] };
              })
            });
          } else {
            NA.charts[state.vizType](slot, cfg);
          }
        });
      } else if (state.vizType === 'table') {
        // Render raw values directly as main table
        chartHost.innerHTML = '';
      } else if (selected.length > 1 && state.compareMode === 'indexed' && !allProvincial) {
        NA.charts.comparative(chartHost, {
          title: titleStr + ' (Normalized Index)',
          subtitle: 'Rebased to 100 at earliest valid observation (' + state.yearFrom + '–' + state.yearTo + ')',
          mode: 'indexed',
          height: 205,
          source: sourceStr,
          yearRange: state.yearFrom + '–' + state.yearTo,
          series: seriesList
        });
      } else if (selected.length === 1 && selected[0]._isProvincial && state.vizType !== 'bar') {
        NA.charts.horizontalBar(chartHost, {
          title: selected[0].indicator_name,
          subtitle: 'Cross-sectional comparison across Indonesian provinces',
          unit: selected[0].display_unit || selected[0].unit || '',
          source: selected[0].source_name,
          maxItems: 20,
          items: selected[0].series.map(function (pt) {
            return { label: pt.year, value: pt.value, color: NA.charts.PALETTE[0] };
          })
        });
      } else {
        var chartFn = NA.charts[state.vizType] || NA.charts.line;
        chartFn(chartHost, {
          title: titleStr,
          subtitle: allProvincial ? 'Provincial cross-section (38 provinces)' : ('Period: ' + state.yearFrom + '–' + state.yearTo),
          unit: selected.length === 1 ? (selected[0].display_unit || selected[0].unit || '') : 'Mixed units',
          height: 205,
          source: sourceStr,
          yearRange: allProvincial ? '38 Provinces' : (state.yearFrom + '–' + state.yearTo),
          methodologyNote: selected.length === 1 ? selected[0].methodology_note : undefined,
          series: seriesList
        });
      }

      // Raw Underlying Values Inspector Table
      if (hasMixedAxes) {
        var rawGrid = document.createElement('div');
        rawGrid.className = 'grid-2';
        rawTableHost.appendChild(rawGrid);
        selected.forEach(function (ind) {
          var tblSlot = document.createElement('div');
          rawGrid.appendChild(tblSlot);
          var u = ind.display_unit || ind.unit || '';
          var sliced = sliceSeries(ind.series, state.yearFrom, state.yearTo, ind._isProvincial);
          NA.charts.table(tblSlot, {
            title: 'Raw Observations: ' + ind.indicator_name,
            subtitle: ind._isProvincial ? '38 Indonesian provinces' : ('Years ' + state.yearFrom + '–' + state.yearTo),
            source: ind.source_name,
            columns: [
              { key: 'period', label: ind._isProvincial ? 'Province' : 'Year', numeric: false },
              { key: 'value', label: 'Value' + (u ? ' (' + u + ')' : ''), numeric: true, unit: u }
            ],
            rows: sliced.map(function (pt) { return { period: pt.year, value: pt.value }; }),
            defaultSortKey: 'period',
            defaultSortDir: ind._isProvincial ? 'asc' : 'desc'
          });
        });
      } else {
        var rawCols = [{ key: 'period', label: allProvincial ? 'Province' : 'Year', numeric: false }];
        selected.forEach(function (ind, idx) {
          var u = ind.display_unit || ind.unit || '';
          rawCols.push({
            key: 'v_' + idx,
            label: ind.indicator_name + (u ? ' (' + u + ')' : ''),
            numeric: true,
            unit: u
          });
        });

        var periodOrder = [];
        var periodSeen = {};
        var valueMaps = selected.map(function (ind) {
          var map = {};
          sliceSeries(ind.series, state.yearFrom, state.yearTo, ind._isProvincial).forEach(function (pt) {
            var k = String(pt.year);
            if (!periodSeen[k]) {
              periodSeen[k] = true;
              periodOrder.push(pt.year);
            }
            map[k] = (pt.value === null || pt.value === undefined || !isFinite(Number(pt.value))) ? null : Number(pt.value);
          });
          return map;
        });

        if (!allProvincial && periodOrder.every(function (p) { return isFinite(Number(p)); })) {
          periodOrder.sort(function (a, b) { return Number(b) - Number(a); });
        }

        var rawRows = periodOrder.map(function (p) {
          var row = { period: p };
          selected.forEach(function (ind, idx) {
            row['v_' + idx] = valueMaps[idx][String(p)] !== undefined ? valueMaps[idx][String(p)] : null;
          });
          return row;
        });

        NA.charts.table(rawTableHost, {
          title: 'Raw Underlying Observations',
          subtitle: 'Exact stored values without interpolation; N/A indicates missing official observations',
          source: sourceStr,
          columns: rawCols,
          rows: rawRows,
          defaultSortKey: 'period',
          defaultSortDir: allProvincial ? 'asc' : 'desc'
        });
      }

      // Provenance & Methodology Panel
      provenanceBox.innerHTML =
        '<h3 class="subsection-heading" style="margin-bottom:8px;">Indicator Provenance &amp; Methodology</h3>' +
        selected.map(function (ind) {
          return '<div style="padding:10px 0;border-bottom:1px solid var(--border-subtle);">' +
            '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">' +
            '<strong>' + escapeHtml(ind.indicator_name) + '</strong>' +
            '<span class="badge">' + escapeHtml(ind.indicator_id) + '</span>' +
            '</div>' +
            '<div style="font-size:0.82rem;color:var(--text-secondary);margin-top:4px;">' +
            escapeHtml(ind.methodology_note || 'No additional methodology note.') + '</div>' +
            '<div style="font-size:0.76rem;color:var(--text-muted);margin-top:4px;">' +
            'Source: ' + escapeHtml(ind.source_name || 'N/A') +
            (ind.source_url ? ' &bull; Reference: <code>' + escapeHtml(ind.source_url) + '</code>' : '') +
            (ind.retrieved_at ? ' &bull; Retrieved: ' + escapeHtml(ind.retrieved_at) : '') +
            '</div></div>';
        }).join('');
    }

    var exportBtn = document.getElementById('exp-export-csv');
    if (exportBtn) {
      exportBtn.addEventListener('click', function () {
        var selected = getSelectedIndicators();
        if (selected.length === 0) {
          NA.export.showToast('Select at least one indicator first.');
          return;
        }
        var rows = [];
        selected.forEach(function (ind) {
          sliceSeries(ind.series, state.yearFrom, state.yearTo, ind._isProvincial).forEach(function (pt) {
            rows.push({
              indicator_id: ind.indicator_id,
              indicator_name: ind.indicator_name,
              category: ind.category || ind._section || '',
              geography: ind._isProvincial ? pt.year : (ind.geography || 'Indonesia'),
              year_or_region: pt.year,
              value: pt.value,
              unit: ind.display_unit || ind.unit || '',
              source_name: ind.source_name || ''
            });
          });
        });
        NA.export.toCSV(rows, 'nusantara-explorer-export.csv');
      });
    }

    var copyBtn = document.getElementById('exp-copy-json');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var selected = getSelectedIndicators();
        if (selected.length === 0) {
          NA.export.showToast('Select at least one indicator first.');
          return;
        }
        var payload = selected.map(function (ind) {
          return {
            indicator_id: ind.indicator_id,
            indicator_name: ind.indicator_name,
            category: ind.category,
            unit: ind.display_unit || ind.unit,
            source_name: ind.source_name,
            source_url: ind.source_url,
            retrieved_at: ind.retrieved_at,
            methodology_note: ind.methodology_note,
            observations: sliceSeries(ind.series, state.yearFrom, state.yearTo, ind._isProvincial)
          };
        });
        NA.export.copyText(JSON.stringify(payload, null, 2), copyBtn);
      });
    }

    renderList();
    renderStage();
  };
}(window));
