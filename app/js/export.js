(function (global) {
  'use strict';

  var NA = (global.NusantaraAtlas = global.NusantaraAtlas || {});
  var toastTimer = null;

  function showToast(msg) {
    var region = document.getElementById('toast-region');
    if (!region || !msg) return;
    region.innerHTML = '';
    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = String(msg);
    region.appendChild(toast);

    if (toastTimer) {
      global.clearTimeout(toastTimer);
    }
    toastTimer = global.setTimeout(function () {
      if (region) region.innerHTML = '';
    }, 3200);
  }

  function escapeCsvCell(val) {
    if (val === null || val === undefined) return '';
    var str = String(val);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function toCSV(rows, filename, columns) {
    if (!Array.isArray(rows) || rows.length === 0) {
      showToast('No data rows available for CSV export.');
      return false;
    }

    var lines = [];
    if (Array.isArray(rows[0])) {
      for (var r = 0; r < rows.length; r += 1) {
        lines.push(rows[r].map(escapeCsvCell).join(','));
      }
    } else {
      var cols = Array.isArray(columns) && columns.length > 0
        ? columns
        : Object.keys(rows[0]);
      lines.push(cols.map(escapeCsvCell).join(','));
      for (var i = 0; i < rows.length; i += 1) {
        var rowObj = rows[i] || {};
        lines.push(cols.map(function (c) { return escapeCsvCell(rowObj[c]); }).join(','));
      }
    }

    var csvString = '\uFEFF' + lines.join('\r\n');
    var safeName = (filename || 'nusantara-data-atlas.csv').replace(/[^A-Za-z0-9._-]/g, '-');
    if (safeName.toLowerCase().slice(-4) !== '.csv') safeName += '.csv';

    try {
      var blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
      var url = URL.createObjectURL(blob);
      var link = document.createElement('a');
      link.href = url;
      link.download = safeName;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      global.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
      showToast('Downloaded ' + safeName + ' (' + rows.length + ' rows)');
      return true;
    } catch (e) {
      showToast('CSV export is unavailable in this browser context.');
      return false;
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  function copyText(text, triggerEl) {
    var content = String(text || '');
    if (!content) return Promise.resolve(false);

    function markCopied(ok) {
      if (!ok) {
        showToast('Could not copy text automatically.');
        return false;
      }
      if (triggerEl && triggerEl.textContent !== undefined) {
        var prev = triggerEl.getAttribute('data-prev-label') || triggerEl.textContent;
        triggerEl.setAttribute('data-prev-label', prev);
        triggerEl.textContent = 'Copied';
        global.setTimeout(function () {
          if (triggerEl) triggerEl.textContent = prev;
        }, 1600);
      }
      showToast('Copied to clipboard.');
      return true;
    }

    if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
      return global.navigator.clipboard.writeText(content)
        .then(function () { return markCopied(true); })
        .catch(function () { return markCopied(fallbackCopy(content)); });
    }
    return Promise.resolve(markCopied(fallbackCopy(content)));
  }

  NA.export = {
    toCSV: toCSV,
    copyText: copyText,
    showToast: showToast
  };
}(window));
