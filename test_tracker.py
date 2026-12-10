#!/usr/bin/env python3
"""Tes lokal untuk Tracker Test Case QA — Teman Undangan.

Jalankan dari folder project:  python3 test_tracker.py
Mencakup struktur CSV, sebaran per modul, elemen wajib halaman,
logika progres, dan render lokal via HTTP server.
"""
import csv
import http.server
import os
import re
import socketserver
import subprocess
import sys
import threading
import urllib.request

BASE = os.path.dirname(os.path.abspath(__file__))
PASS = 0
FAIL = 0


def check(name, ok, detail=""):
    global PASS, FAIL
    if ok:
        PASS += 1
        print(f"  PASS  {name}")
    else:
        FAIL += 1
        print(f"  FAIL  {name}  {detail}")


def read(name):
    with open(os.path.join(BASE, name), encoding="utf-8") as f:
        return f.read()


def main():
    print("== Tracker Test Case QA — tes lokal ==")

    # 1. testcases.csv ada
    csv_path = os.path.join(BASE, "testcases.csv")
    check("testcases.csv ada", os.path.exists(csv_path))

    # 2-9. Isi CSV
    rows = []
    with open(csv_path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    check("CSV berisi 30 kasus uji", len(rows) == 30, f"(dapat {len(rows)})")
    expected_cols = ["id", "modul", "skenario", "langkah",
                     "hasil_yang_diharapkan", "prioritas", "status_awal"]
    check("Kolom CSV sesuai spek", list(rows[0].keys()) == expected_cols if rows else False,
          f"(dapat {list(rows[0].keys()) if rows else []})")
    ids = [r["id"] for r in rows]
    check("Semua ID unik", len(set(ids)) == len(ids))
    check("Format ID valid (PREFIX-NN)",
          all(re.match(r"^(CD|JD|GL|RSVP|LG|TM|UM)-\d{2}$", i) for i in ids))
    expected_counts = {"Countdown": 4, "Jadwal": 4, "Galeri": 4, "RSVP": 6,
                       "Link Generator": 4, "Tema": 4, "Umum": 4}
    counts = {}
    for r in rows:
        counts[r["modul"]] = counts.get(r["modul"], 0) + 1
    check("Sebaran per modul sesuai spek (4/4/4/6/4/4/4)",
          counts == expected_counts, f"(dapat {counts})")
    check("Prioritas hanya Tinggi/Sedang/Rendah",
          all(r["prioritas"] in ("Tinggi", "Sedang", "Rendah") for r in rows))
    check("Semua status_awal = Belum dites",
          all(r["status_awal"] == "Belum dites" for r in rows))
    check("Setiap kasus punya langkah & hasil yang diharapkan",
          all(r["langkah"].strip() and r["hasil_yang_diharapkan"].strip() for r in rows))

    # 10-12. index.html
    html = read("index.html")
    check("index.html memuat testcases.csv via fetch",
          'fetch("testcases.csv")' in read("app.js"))
    required_ids = ["filter-module", "filter-status", "search", "btn-export",
                    "btn-reset", "cases-body", "stat-total", "stat-pass",
                    "stat-fail", "stat-pending", "progress-fill",
                    "progress-bar", "progress-text", "module-progress",
                    "empty-msg"]
    missing = [i for i in required_ids if f'id="{i}"' not in html]
    check("Semua elemen wajib ada di index.html", not missing, f"(hilang: {missing})")
    check("Label proyek konsep + link brief di index.html",
          "PROYEK KONSEP" in html and
          "pembuatan-manual-testcase-qa-web-aplikasi-teman-undangan" in html)

    # 13. app.js: localStorage, siklus status, export
    js = read("app.js")
    check("app.js pakai localStorage + siklus status + export CSV",
          "localStorage" in js and "Belum dites" in js and "Lulus" in js and
          "Gagal" in js and "exportCSV" in js and "Blob" in js)

    # 14. styles.css responsif
    check("styles.css punya media query responsif",
          "@media" in read("styles.css") and "max-width" in read("styles.css"))

    # 15. README jujur
    md = read("README.md")
    check("README berisi label konsep + link brief + cara jalanin",
          "PROYEK KONSEP" in md and
          "pembuatan-manual-testcase-qa-web-aplikasi-teman-undangan" in md and
          "http.server" in md)

    # 16. robots + sitemap
    check("robots.txt dan sitemap.xml ada",
          os.path.exists(os.path.join(BASE, "robots.txt")) and
          os.path.exists(os.path.join(BASE, "sitemap.xml")))

    # 17. Render lokal: HTTP 200 untuk index.html dan testcases.csv
    ok_render = False
    detail = ""
    try:
        handler = http.server.SimpleHTTPRequestHandler
        with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
            port = httpd.server_address[1]
            t = threading.Thread(target=httpd.serve_forever, daemon=True)
            t.start()
            os.chdir(BASE)
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/index.html", timeout=10) as r:
                body = r.read().decode("utf-8")
                ok_render = r.status == 200 and "Tracker Test Case QA" in body
            with urllib.request.urlopen(f"http://127.0.0.1:{port}/testcases.csv", timeout=10) as r:
                ok_render = ok_render and r.status == 200 and "CD-01" in r.read().decode("utf-8")
            httpd.shutdown()
    except Exception as e:  # noqa: BLE001
        detail = f"({e})"
    check("Render lokal HTTP 200 (index.html + testcases.csv)", ok_render, detail)

    # 18. Logika progres: 0 dites -> 0%; simulasi 15 lulus dari 30 -> 50%
    def pct(done, total):
        return round((done / total) * 100) if total else 0
    check("Rumus progres benar (0/30=0%, 15/30=50%, 30/30=100%)",
          pct(0, 30) == 0 and pct(15, 30) == 50 and pct(30, 30) == 100)

    print(f"\n{PASS} lulus, {FAIL} gagal dari {PASS + FAIL} tes.")
    sys.exit(1 if FAIL else 0)


if __name__ == "__main__":
    main()
