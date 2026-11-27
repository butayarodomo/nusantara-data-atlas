(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});

  var ROUTE_META = {
    overview: { title: 'National Overview', renderKey: 'renderOverview' },
    economy: { title: 'Economy & Trade', renderKey: 'renderEconomy' },
    population: { title: 'Population & Society', renderKey: 'renderPopulation' },
    regions: { title: '38 Provinces Atlas', renderKey: 'renderRegions' },
    education: { title: 'Education', renderKey: 'renderEducation' },
    health: { title: 'Health & Wellbeing', renderKey: 'renderHealth' },
    poverty: { title: 'Poverty & Inequality', renderKey: 'renderPoverty' },
    infrastructure: { title: 'Infrastructure & Digital', renderKey: 'renderInfrastructure' },
    environment: { title: 'Environment & Climate', renderKey: 'renderEnvironment' },
    explorer: { title: 'Data Explorer', renderKey: 'renderExplorer' },
    methodology: { title: 'Methodology & Sources', renderKey: 'renderMethodology' }
  };

  function setupThemeToggle() {
    var btn = document.getElementById('theme-toggle');
    var label = document.getElementById('theme-toggle-label');
    if (!btn) return;

    function applyTheme(theme) {
      var dark = theme === 'dark';
      document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
      btn.setAttribute('aria-pressed', dark ? 'true' : 'false');
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      if (label) label.textContent = dark ? 'Light' : 'Dark';
      try {
        localStorage.setItem('nda-theme', dark ? 'dark' : 'light');
      } catch (e) {}
    }

    var currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
    applyTheme(currentTheme);

    btn.addEventListener('click', function () {
      var next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
    });
  }

  function setupMobileDrawer() {
    var sidebar = document.getElementById('site-sidebar');
    var openBtn = document.getElementById('nav-drawer-toggle');
    var closeBtn = document.getElementById('sidebar-close-btn');
    var backdrop = document.getElementById('sidebar-backdrop');
    if (!sidebar || !openBtn) return function () {};

    function setOpen(isOpen) {
      sidebar.classList.toggle('is-open', isOpen);
      openBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (backdrop) {
        backdrop.hidden = !isOpen;
        backdrop.classList.toggle('is-visible', isOpen);
      }
      if (isOpen && closeBtn) {
        closeBtn.focus();
      }
    }

    openBtn.addEventListener('click', function () {
      setOpen(!sidebar.classList.contains('is-open'));
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setOpen(false);
        openBtn.focus();
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', function () {
        setOpen(false);
      });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && sidebar.classList.contains('is-open')) {
        setOpen(false);
        openBtn.focus();
      }
    });

    return function closeDrawer() {
      setOpen(false);
    };
  }

  function setupGlobalSearch() {
    var form = document.getElementById('global-search-form');
    var input = document.getElementById('global-search-input');
    if (!form || !input) return;

    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var q = input.value.trim();
      if (q) {
        NA.router.navigate('explorer?q=' + encodeURIComponent(q));
      } else {
        NA.router.navigate('explorer');
      }
    });
  }

  function updateActiveNav(route) {
    var links = document.querySelectorAll('.site-sidebar .nav-link');
    for (var i = 0; i < links.length; i += 1) {
      var link = links[i];
      var isMatch = link.getAttribute('data-route') === route;
      link.classList.toggle('is-active', isMatch);
      if (isMatch) {
        link.setAttribute('aria-current', 'page');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }

  function updateSidebarStats() {
    var statusEl = document.getElementById('sidebar-dataset-status');
    if (!statusEl || !NA.data) return;
    var all = NA.data.getAllIndicators();
    var regions = NA.data.getRegions();
    var provCount = regions && Array.isArray(regions.provinces) ? regions.provinces.length : 38;
    statusEl.innerHTML =
      '<strong>Offline-Ready Compendium</strong>' +
      '<span>' + all.length + ' verified indicators &bull; ' + provCount + ' provinces &bull; Zero network dependency</span>';
  }

  function renderFallbackView(container, meta) {
    container.innerHTML =
      '<section class="view-stack">' +
      '<div class="section-header">' +
      '<div><p class="section-eyebrow">Nusantara Data Atlas</p><h1 class="section-title">' + meta.title + '</h1></div>' +
      '</div>' +
      '<div class="callout-box"><strong>Module Notice:</strong> The interactive renderer for <code>' +
      meta.title + '</code> is loading or unavailable. Explore all datasets directly in <a href="#/explorer">Data Explorer</a>.</div>' +
      '</section>';
  }

  function init() {
    setupThemeToggle();
    var closeDrawer = setupMobileDrawer();
    setupGlobalSearch();

    var viewEl = document.getElementById('app-view');
    if (!viewEl) return;

    NA.data.ensureLoaded().then(function () {
      updateSidebarStats();

      NA.router.start(function (state) {
        global.__shotReady = false;
        var route = state.route;
        var meta = ROUTE_META[route] || ROUTE_META.overview;

        updateActiveNav(route);
        closeDrawer();
        document.title = meta.title + ' | Nusantara Data Atlas';

        var views = NA.views || {};
        var renderer = views[meta.renderKey];
        viewEl.innerHTML = '';

        try {
          if (typeof renderer === 'function') {
            renderer(viewEl, state);
          } else {
            renderFallbackView(viewEl, meta);
          }
        } catch (err) {
          viewEl.innerHTML =
            '<div class="callout-box"><strong>Render Error:</strong> Unable to display ' +
            meta.title + '. Please try <a href="#/overview">National Overview</a>.</div>';
        }

        global.scrollTo(0, 0);
        global.__shotReady = true;
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
}(window));
