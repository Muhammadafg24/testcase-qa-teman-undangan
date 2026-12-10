// Tracker Test Case QA — Teman Undangan
// Muat testcases.csv, tampilkan tabel, filter, ubah status (localStorage), export CSV.
(function () {
  "use strict";

  var STATUSES = ["Belum dites", "Lulus", "Gagal"];
  var STORAGE_KEY = "qa-teman-undangan-status-v1";
  var cases = [];
  var saved = {};

  function loadSaved() {
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") || {};
    } catch (e) {
      saved = {};
    }
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (e) { /* penyimpanan penuh / privat: abaikan */ }
  }

  function statusOf(c) {
    return saved[c.id] || c.status_awal;
  }

  // Parser CSV sederhana: dukung field ber-quote dan koma di dalam quote.
  function parseCSV(text) {
    var rows = [];
    var row = [];
    var field = "";
    var inQuotes = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; }
          else { inQuotes = false; }
        } else { field += ch; }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(field); field = "";
      } else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); field = "";
        if (row.length > 1 || row[0] !== "") rows.push(row);
        row = [];
      } else {
        field += ch;
      }
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows;
  }

  function escCSV(value) {
    value = String(value == null ? "" : value);
    return /[",\n]/.test(value) ? '"' + value.replace(/"/g, '""') + '"' : value;
  }

  function escHTML(value) {
    return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function loadCases() {
    return fetch("testcases.csv")
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.text(); })
      .then(function (text) {
        var rows = parseCSV(text.replace(/^\uFEFF/, ""));
        var header = rows[0];
        cases = rows.slice(1).map(function (r) {
          var o = {};
          header.forEach(function (h, i) { o[h.trim()] = (r[i] || "").trim(); });
          return o;
        }).filter(function (c) { return c.id; });
      });
  }

  function renderModuleFilter() {
    var sel = document.getElementById("filter-module");
    var modules = [];
    cases.forEach(function (c) { if (modules.indexOf(c.modul) === -1) modules.push(c.modul); });
    modules.forEach(function (m) {
      var opt = document.createElement("option");
      opt.value = m; opt.textContent = m;
      sel.appendChild(opt);
    });
  }

  function filteredCases() {
    var mod = document.getElementById("filter-module").value;
    var st = document.getElementById("filter-status").value;
    var q = document.getElementById("search").value.trim().toLowerCase();
    return cases.filter(function (c) {
      if (mod !== "Semua" && c.modul !== mod) return false;
      if (st !== "Semua" && statusOf(c) !== st) return false;
      if (q && (c.id + " " + c.skenario + " " + c.modul).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function renderSummary() {
    var total = cases.length, pass = 0, fail = 0;
    cases.forEach(function (c) {
      var s = statusOf(c);
      if (s === "Lulus") pass++;
      else if (s === "Gagal") fail++;
    });
    var pending = total - pass - fail;
    var done = pass + fail;
    var pct = total ? Math.round((done / total) * 100) : 0;

    document.getElementById("stat-total").textContent = total;
    document.getElementById("stat-pass").textContent = pass;
    document.getElementById("stat-fail").textContent = fail;
    document.getElementById("stat-pending").textContent = pending;
    document.getElementById("progress-fill").style.width = pct + "%";
    document.getElementById("progress-bar").setAttribute("aria-valuenow", String(pct));
    document.getElementById("progress-text").textContent =
      pct + "% selesai (" + done + " dari " + total + " kasus sudah dites, " + pass + " lulus)";

    // Progres per modul
    var wrap = document.getElementById("module-progress");
    wrap.innerHTML = "";
    var modules = [];
    cases.forEach(function (c) { if (modules.indexOf(c.modul) === -1) modules.push(c.modul); });
    modules.forEach(function (m) {
      var list = cases.filter(function (c) { return c.modul === m; });
      var doneM = list.filter(function (c) { return statusOf(c) !== "Belum dites"; }).length;
      var pctM = list.length ? Math.round((doneM / list.length) * 100) : 0;
      var row = document.createElement("div");
      row.className = "module-row";
      row.innerHTML =
        '<span>' + escHTML(m) + '</span>' +
        '<span class="bar"><i style="width:' + pctM + '%"></i></span>' +
        '<span class="pct">' + doneM + '/' + list.length + ' &middot; ' + pctM + '%</span>';
      wrap.appendChild(row);
    });
  }

  function renderTable() {
    var tbody = document.getElementById("cases-body");
    var list = filteredCases();
    document.getElementById("empty-msg").hidden = list.length !== 0;
    tbody.innerHTML = list.map(function (c) {
      var st = statusOf(c);
      return "<tr>" +
        "<td><strong>" + escHTML(c.id) + "</strong></td>" +
        "<td>" + escHTML(c.modul) + "</td>" +
        "<td>" + escHTML(c.skenario) + "</td>" +
        "<td>" + escHTML(c.langkah) + "</td>" +
        "<td>" + escHTML(c.hasil_yang_diharapkan) + "</td>" +
        '<td><span class="prio-' + escHTML(c.prioritas.toLowerCase()) + '">' + escHTML(c.prioritas) + "</span></td>" +
        '<td><button type="button" class="status-btn" data-id="' + escHTML(c.id) + '" data-status="' + escHTML(st) + '">' + escHTML(st) + "</button></td>" +
        "</tr>";
    }).join("");
  }

  function renderAll() { renderSummary(); renderTable(); }

  function cycleStatus(id) {
    var cur = statusOf(cases.find(function (c) { return c.id === id; }));
    var next = STATUSES[(STATUSES.indexOf(cur) + 1) % STATUSES.length];
    saved[id] = next;
    persist();
    renderAll();
  }

  function exportCSV() {
    var header = ["id", "modul", "skenario", "langkah", "hasil_yang_diharapkan", "prioritas", "status"];
    var lines = [header.map(escCSV).join(",")];
    cases.forEach(function (c) {
      lines.push([c.id, c.modul, c.skenario, c.langkah, c.hasil_yang_diharapkan, c.prioritas, statusOf(c)].map(escCSV).join(","));
    });
    var blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "testcases-status-terbaru.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function resetAll() {
    if (!confirm("Kembalikan semua status ke 'Belum dites'?")) return;
    saved = {};
    persist();
    renderAll();
  }

  document.addEventListener("DOMContentLoaded", function () {
    loadSaved();
    loadCases().then(function () {
      renderModuleFilter();
      renderAll();
    }).catch(function (err) {
      document.getElementById("cases-body").innerHTML =
        '<tr><td colspan="7">Gagal memuat testcases.csv (' + escHTML(err.message) + '). Buka lewat server lokal, bukan file:// langsung.</td></tr>';
    });

    document.getElementById("filter-module").addEventListener("change", renderTable);
    document.getElementById("filter-status").addEventListener("change", renderTable);
    document.getElementById("search").addEventListener("input", renderTable);
    document.getElementById("btn-export").addEventListener("click", exportCSV);
    document.getElementById("btn-reset").addEventListener("click", resetAll);
    document.getElementById("cases-body").addEventListener("click", function (e) {
      var btn = e.target.closest(".status-btn");
      if (btn) cycleStatus(btn.getAttribute("data-id"));
    });
  });
})();
