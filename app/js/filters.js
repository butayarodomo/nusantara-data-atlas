(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});
  var filterIdCounter = 0;

  function resolveEl(container) {
    if (!container) return null;
    if (typeof container === 'string') return document.querySelector(container);
    return container;
  }

  function createFilterBar(container, config, onChange) {
    var root = resolveEl(container);
    if (!root) return null;

    var cfg = config || {};
    var state = {};
    var defaults = {};
    var controls = {};

    root.innerHTML = '';
    var bar = document.createElement('div');
    bar.className = 'filter-bar';
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', cfg.ariaLabel || 'Filter controls');

    function emitChange() {
      if (typeof onChange === 'function') {
        onChange(getState());
      }
    }

    if (cfg.search) {
      var sCfg = typeof cfg.search === 'object' ? cfg.search : {};
      var sId = sCfg.id || 'q';
      filterIdCounter += 1;
      var inputId = 'nda-filter-' + filterIdCounter;
      defaults[sId] = sCfg.value || '';
      state[sId] = defaults[sId];

      var sGroup = document.createElement('div');
      sGroup.className = 'filter-group filter-group-search';
      var sLabel = document.createElement('label');
      sLabel.className = 'filter-label';
      sLabel.setAttribute('for', inputId);
      sLabel.textContent = sCfg.label || 'Search';
      var sInput = document.createElement('input');
      sInput.type = 'search';
      sInput.id = inputId;
      sInput.className = 'filter-control';
      sInput.placeholder = sCfg.placeholder || 'Filter by keyword...';
      sInput.value = state[sId];
      sInput.addEventListener('input', function () {
        state[sId] = sInput.value;
        emitChange();
      });
      sGroup.appendChild(sLabel);
      sGroup.appendChild(sInput);
      bar.appendChild(sGroup);
      controls[sId] = { type: 'input', el: sInput };
    }

    if (Array.isArray(cfg.selects)) {
      cfg.selects.forEach(function (sel) {
        var key = sel.id;
        if (!key) return;
        filterIdCounter += 1;
        var selId = 'nda-filter-' + filterIdCounter;
        var opts = Array.isArray(sel.options) ? sel.options : [];
        defaults[key] = sel.value !== undefined ? sel.value : (opts[0] ? opts[0].value : '');
        state[key] = defaults[key];

        var group = document.createElement('div');
        group.className = 'filter-group';
        var label = document.createElement('label');
        label.className = 'filter-label';
        label.setAttribute('for', selId);
        label.textContent = sel.label || key;

        var selectEl = document.createElement('select');
        selectEl.id = selId;
        selectEl.className = 'filter-control';
        opts.forEach(function (opt) {
          var o = document.createElement('option');
          o.value = opt.value !== undefined ? String(opt.value) : String(opt);
          o.textContent = opt.label !== undefined ? String(opt.label) : String(opt);
          if (o.value === String(state[key])) o.selected = true;
          selectEl.appendChild(o);
        });
        selectEl.addEventListener('change', function () {
          state[key] = selectEl.value;
          emitChange();
        });

        group.appendChild(label);
        group.appendChild(selectEl);
        bar.appendChild(group);
        controls[key] = { type: 'select', el: selectEl };
      });
    }

    if (cfg.yearRange) {
      var yr = cfg.yearRange;
      var minY = Number(yr.min) || 1960;
      var maxY = Number(yr.max) || 2025;
      defaults.yearFrom = yr.from !== undefined ? Number(yr.from) : minY;
      defaults.yearTo = yr.to !== undefined ? Number(yr.to) : maxY;
      state.yearFrom = defaults.yearFrom;
      state.yearTo = defaults.yearTo;

      [
        { key: 'yearFrom', label: yr.labelFrom || 'From Year', val: state.yearFrom },
        { key: 'yearTo', label: yr.labelTo || 'To Year', val: state.yearTo }
      ].forEach(function (item) {
        filterIdCounter += 1;
        var yId = 'nda-filter-' + filterIdCounter;
        var grp = document.createElement('div');
        grp.className = 'filter-group';
        grp.style.maxWidth = '130px';
        var lbl = document.createElement('label');
        lbl.className = 'filter-label';
        lbl.setAttribute('for', yId);
        lbl.textContent = item.label;

        var inp = document.createElement('input');
        inp.type = 'number';
        inp.id = yId;
        inp.className = 'filter-control tabular';
        inp.min = String(minY);
        inp.max = String(maxY);
        inp.value = String(item.val);
        inp.addEventListener('change', function () {
          var v = Number(inp.value);
          if (isFinite(v)) {
            state[item.key] = Math.max(minY, Math.min(maxY, v));
            inp.value = String(state[item.key]);
            emitChange();
          }
        });

        grp.appendChild(lbl);
        grp.appendChild(inp);
        bar.appendChild(grp);
        controls[item.key] = { type: 'number', el: inp };
      });
    }

    if (cfg.pills && Array.isArray(cfg.pills.options)) {
      var pKey = cfg.pills.id || 'mode';
      defaults[pKey] = cfg.pills.value !== undefined ? cfg.pills.value : cfg.pills.options[0].value;
      state[pKey] = defaults[pKey];

      var pGrp = document.createElement('div');
      pGrp.className = 'filter-group';
      var pLbl = document.createElement('span');
      pLbl.className = 'filter-label';
      pLbl.textContent = cfg.pills.label || 'View';
      var pWrap = document.createElement('div');
      pWrap.className = 'filter-pills';
      var pillBtns = [];

      cfg.pills.options.forEach(function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'filter-pill' + (String(opt.value) === String(state[pKey]) ? ' is-active' : '');
        btn.textContent = opt.label;
        btn.setAttribute('data-value', String(opt.value));
        btn.setAttribute('aria-pressed', String(opt.value) === String(state[pKey]) ? 'true' : 'false');
        btn.addEventListener('click', function () {
          state[pKey] = opt.value;
          pillBtns.forEach(function (b) {
            var active = b.getAttribute('data-value') === String(state[pKey]);
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          emitChange();
        });
        pillBtns.push(btn);
        pWrap.appendChild(btn);
      });

      pGrp.appendChild(pLbl);
      pGrp.appendChild(pWrap);
      bar.appendChild(pGrp);
      controls[pKey] = { type: 'pills', buttons: pillBtns };
    }

    if (cfg.showReset !== false) {
      var resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'btn btn-sm';
      resetBtn.textContent = cfg.resetLabel || 'Reset';
      resetBtn.addEventListener('click', function () {
        reset();
      });
      bar.appendChild(resetBtn);
    }

    root.appendChild(bar);

    function getState() {
      var copy = {};
      for (var k in state) {
        if (Object.prototype.hasOwnProperty.call(state, k)) copy[k] = state[k];
      }
      return copy;
    }

    function setState(next) {
      if (!next || typeof next !== 'object') return;
      for (var k in next) {
        if (!Object.prototype.hasOwnProperty.call(next, k)) continue;
        state[k] = next[k];
        var ctrl = controls[k];
        if (!ctrl) continue;
        if (ctrl.type === 'input' || ctrl.type === 'select' || ctrl.type === 'number') {
          ctrl.el.value = String(next[k]);
        } else if (ctrl.type === 'pills') {
          ctrl.buttons.forEach(function (b) {
            var active = b.getAttribute('data-value') === String(next[k]);
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
        }
      }
    }

    function reset() {
      setState(defaults);
      emitChange();
    }

    function destroy() {
      root.innerHTML = '';
    }

    return {
      getState: getState,
      setState: setState,
      reset: reset,
      destroy: destroy
    };
  }

  NA.filters = {
    createFilterBar: createFilterBar
  };
}(window));
