(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});

  var SECTION_KEYS = [
    'national-overview',
    'economy',
    'population',
    'demographics',
    'regions',
    'education',
    'health',
    'poverty',
    'infrastructure',
    'environment',
    'metadata'
  ];

  var store = {};
  var ready = false;
  var loadingPromise = null;
  var cachedIndicators = null;

  function cloneSectionMap(bundle) {
    if (!bundle || typeof bundle !== 'object') return false;
    var count = 0;
    for (var i = 0; i < SECTION_KEYS.length; i += 1) {
      var key = SECTION_KEYS[i];
      if (bundle[key] !== undefined && bundle[key] !== null) {
        store[key] = bundle[key];
        count += 1;
      }
    }
    if (count > 0) {
      ready = true;
      cachedIndicators = null;
      return true;
    }
    return false;
  }

  // Hydrate synchronously if bundled script already loaded
  cloneSectionMap(global.__NUSANTARA_DATA__);

  function normalizeSectionName(name) {
    if (!name) return '';
    var key = String(name).trim().toLowerCase();
    if (key === 'overview' || key === 'national_overview') return 'national-overview';
    return key;
  }

  function ensureLoaded() {
    if (ready) return Promise.resolve(true);
    if (cloneSectionMap(global.__NUSANTARA_DATA__)) {
      return Promise.resolve(true);
    }
    if (loadingPromise) return loadingPromise;

    // Never call fetch() when running directly via file://
    if (global.location && global.location.protocol === 'file:') {
      ready = true;
      return Promise.resolve(false);
    }

    if (typeof global.fetch !== 'function') {
      ready = true;
      return Promise.resolve(false);
    }

    loadingPromise = Promise.all(
      SECTION_KEYS.map(function (key) {
        return global.fetch('data/' + key + '.json')
          .then(function (res) {
            if (!res.ok) return null;
            return res.json();
          })
          .then(function (json) {
            if (json) store[key] = json;
          })
          .catch(function () {
            return null;
          });
      })
    ).then(function () {
      ready = true;
      cachedIndicators = null;
      return Object.keys(store).length > 0;
    });

    return loadingPromise;
  }

  function isReady() {
    if (!ready && global.__NUSANTARA_DATA__) {
      cloneSectionMap(global.__NUSANTARA_DATA__);
    }
    return ready;
  }

  function getSection(name) {
    if (!isReady() && global.__NUSANTARA_DATA__) {
      cloneSectionMap(global.__NUSANTARA_DATA__);
    }
    var key = normalizeSectionName(name);
    return store[key] || null;
  }

  function collectIndicatorsFromSection(sec, sectionKey, out, seen) {
    if (!sec) return;
    var list = null;
    if (Array.isArray(sec)) {
      list = sec;
    } else if (Array.isArray(sec.indicators)) {
      list = sec.indicators;
    } else if (Array.isArray(sec.headline_indicators)) {
      list = sec.headline_indicators;
    } else if (sec.indicators && typeof sec.indicators === 'object') {
      list = Object.keys(sec.indicators).map(function (k) { return sec.indicators[k]; });
    }
    if (!Array.isArray(list)) return;

    for (var i = 0; i < list.length; i += 1) {
      var item = list[i];
      if (!item || !item.indicator_id) continue;
      if (seen[item.indicator_id]) {
        var existing = seen[item.indicator_id];
        var existingLen = Array.isArray(existing.series) ? existing.series.length : 0;
        var nextLen = Array.isArray(item.series) ? item.series.length : 0;
        if (nextLen > existingLen) {
          var idx = out.indexOf(existing);
          if (idx !== -1) {
            item._section = item._section || sectionKey;
            out[idx] = item;
            seen[item.indicator_id] = item;
          }
        }
        continue;
      }
      if (!item._section) item._section = sectionKey;
      seen[item.indicator_id] = item;
      out.push(item);
    }
  }

  function getAllIndicators() {
    if (!isReady() && global.__NUSANTARA_DATA__) {
      cloneSectionMap(global.__NUSANTARA_DATA__);
    }
    if (cachedIndicators && cachedIndicators.length > 0) return cachedIndicators.slice();

    var out = [];
    var seen = Object.create(null);
    var domainKeys = [
      'economy',
      'population',
      'demographics',
      'education',
      'health',
      'poverty',
      'infrastructure',
      'environment',
      'national-overview'
    ];
    for (var i = 0; i < domainKeys.length; i += 1) {
      collectIndicatorsFromSection(store[domainKeys[i]], domainKeys[i], out, seen);
    }
    var overview = store['national-overview'];
    if (overview && Array.isArray(overview.headline_indicators)) {
      collectIndicatorsFromSection({ indicators: overview.headline_indicators }, 'national-overview', out, seen);
    }
    cachedIndicators = out;
    return out.slice();
  }

  function getIndicator(id) {
    if (!id) return null;
    var all = getAllIndicators();
    for (var i = 0; i < all.length; i += 1) {
      if (all[i].indicator_id === id) return all[i];
    }
    return null;
  }

  function getRegions() {
    return getSection('regions');
  }

  function getMetadata() {
    return getSection('metadata');
  }

  function searchIndicators(q, filters) {
    var items = getAllIndicators();
    var opts = filters || {};
    var terms = String(q || '')
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);

    return items.filter(function (ind) {
      if (opts.category && opts.category !== 'all') {
        var catMatch = String(ind.category || '').toLowerCase() === String(opts.category).toLowerCase() ||
          String(ind._section || '').toLowerCase() === String(opts.category).toLowerCase();
        if (!catMatch) return false;
      }
      if (opts.subcategory && opts.subcategory !== 'all') {
        if (String(ind.subcategory || '').toLowerCase() !== String(opts.subcategory).toLowerCase()) {
          return false;
        }
      }
      if (opts.geographic_level && opts.geographic_level !== 'all') {
        if (String(ind.geographic_level || '').toLowerCase() !== String(opts.geographic_level).toLowerCase()) {
          return false;
        }
      }
      if (opts.geography && opts.geography !== 'all') {
        if (String(ind.geography || '').toLowerCase().indexOf(String(opts.geography).toLowerCase()) === -1) {
          return false;
        }
      }
      if (opts.yearFrom || opts.yearTo) {
        var yFrom = Number(opts.yearFrom) || -Infinity;
        var yTo = Number(opts.yearTo) || Infinity;
        var series = Array.isArray(ind.series) ? ind.series : [];
        var hasInRange = series.some(function (pt) {
          var y = Number(pt && pt.year);
          return isFinite(y) && y >= yFrom && y <= yTo && pt.value !== null && pt.value !== undefined;
        });
        var mainYr = Number(ind.year);
        if (!hasInRange && !(isFinite(mainYr) && mainYr >= yFrom && mainYr <= yTo)) {
          return false;
        }
      }
      if (opts.hasSeries) {
        if (!Array.isArray(ind.series) || ind.series.length === 0) return false;
      }
      if (terms.length > 0) {
        var haystack = [
          ind.indicator_name,
          ind.indicator_id,
          ind.category,
          ind.subcategory,
          ind.geography,
          ind.source_name,
          ind.methodology_note,
          ind.unit,
          ind.display_unit
        ].join(' ').toLowerCase();
        for (var t = 0; t < terms.length; t += 1) {
          if (haystack.indexOf(terms[t]) === -1) return false;
        }
      }
      return true;
    });
  }

  function formatNumber(val, unit, decimals) {
    if (val === null || val === undefined || val === '') return 'N/A';
    var num = typeof val === 'number' ? val : Number(val);
    if (!isFinite(num)) return String(val);

    var u = unit ? String(unit) : '';
    var uLower = u.toLowerCase();
    var abs = Math.abs(num);

    var hasExplicitScale = (
      uLower.indexOf('thousand') !== -1 ||
      uLower.indexOf('million') !== -1 ||
      uLower.indexOf('billion') !== -1 ||
      uLower.indexOf('trillion') !== -1 ||
      uLower.indexOf('%') !== -1 ||
      uLower.indexOf('percent') !== -1 ||
      uLower.indexOf('index') !== -1 ||
      uLower.indexOf('year') !== -1 ||
      uLower.indexOf('per ') !== -1
    );

    if (!hasExplicitScale && abs >= 1e6) {
      if (abs >= 1e12) {
        return (num / 1e12).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + 'T';
      }
      if (abs >= 1e9) {
        return (num / 1e9).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + 'B';
      }
      return (num / 1e6).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + 'M';
    }

    var maxDec;
    if (typeof decimals === 'number') {
      maxDec = decimals;
    } else if (uLower.indexOf('index') !== -1 || abs < 1) {
      maxDec = 3;
    } else if (abs >= 1000) {
      maxDec = 0;
    } else if (abs >= 10) {
      maxDec = 1;
    } else {
      maxDec = 2;
    }

    var formatted = num.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: maxDec
    });

    if (u === '%') {
      return formatted + '%';
    }
    return formatted;
  }

  NA.data = {
    isReady: isReady,
    ensureLoaded: ensureLoaded,
    getSection: getSection,
    getAllIndicators: getAllIndicators,
    getIndicator: getIndicator,
    getRegions: getRegions,
    getMetadata: getMetadata,
    searchIndicators: searchIndicators,
    formatNumber: formatNumber
  };
}(window));
