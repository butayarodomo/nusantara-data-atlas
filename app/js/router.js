(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});

  var VALID_ROUTES = [
    'overview',
    'economy',
    'population',
    'regions',
    'education',
    'health',
    'poverty',
    'infrastructure',
    'environment',
    'explorer',
    'methodology'
  ];

  var ALIASES = {
    '': 'overview',
    'home': 'overview',
    'national-overview': 'overview',
    'demographics': 'population',
    'regional': 'regions',
    'provinces': 'regions',
    'sources': 'methodology'
  };

  var routeListener = null;

  function parseHash(rawHash) {
    var raw = typeof rawHash === 'string' ? rawHash : (global.location.hash || '');
    var cleaned = raw.replace(/^#\/?/, '');
    var qIndex = cleaned.indexOf('?');
    var pathPart = qIndex === -1 ? cleaned : cleaned.slice(0, qIndex);
    var queryPart = qIndex === -1 ? '' : cleaned.slice(qIndex + 1);

    var segment = pathPart.split('/')[0].trim().toLowerCase();
    var normalized = ALIASES[segment] || segment;
    if (VALID_ROUTES.indexOf(normalized) === -1) {
      normalized = 'overview';
    }

    var params = {};
    if (queryPart) {
      queryPart.split('&').forEach(function (pair) {
        if (!pair) return;
        var eq = pair.indexOf('=');
        var k = eq === -1 ? pair : pair.slice(0, eq);
        var v = eq === -1 ? '' : pair.slice(eq + 1);
        try {
          params[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
        } catch (e) {
          params[k] = v;
        }
      });
    }

    return {
      route: normalized,
      path: pathPart,
      params: params,
      rawHash: raw
    };
  }

  function navigate(route) {
    var target = String(route || 'overview').replace(/^#\/?/, '');
    var nextHash = '#/' + target;
    if (global.location.hash === nextHash) {
      if (typeof routeListener === 'function') {
        routeListener(parseHash(nextHash));
      }
      return;
    }
    global.location.hash = nextHash;
  }

  function current() {
    return parseHash(global.location.hash);
  }

  function start(onRoute) {
    routeListener = onRoute;
    global.addEventListener('hashchange', function () {
      if (typeof routeListener === 'function') {
        routeListener(current());
      }
    });
    if (typeof routeListener === 'function') {
      routeListener(current());
    }
  }

  NA.router = {
    VALID_ROUTES: VALID_ROUTES.slice(),
    navigate: navigate,
    current: current,
    start: start
  };
}(window));
