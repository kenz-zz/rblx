# Roblox Social Monitor (Global & Regional)

Aplikasi web statis untuk memantau seluruh akun dan postingan terbaru dari **Roblox** di media sosial resmi (X/Twitter, YouTube, Instagram, TikTok, LinkedIn, Newsroom) termasuk pantauan wilayah/region lain (Indonesia, Jepang, Korea Selatan, Brasil, LATAM/Spanyol, dan Eropa/UK).

## Isi File
- `index.html` — Antarmuka utama dasbor
- `styles.css` — Tema gelap modern & responsif
- `app.js` — Logika filter region/platform, pencarian, favorit (`localStorage`), tambah akun manual, export JSON, dan pembaca feed RSS via `rss2json`
- `accounts.json` — Daftar direktori awal kanal resmi Roblox global & regional

## Cara Menjalankan
1. Ekstrak file `roblox-social-monitor.zip`.
2. Untuk fitur penuh (termasuk pembacaan otomatis `accounts.json`), jalankan server lokal sederhana di folder hasil ekstrak:
   - **Python:** `python -m http.server 8000` lalu buka `http://localhost:8000` di browser.
   - **VS Code:** Gunakan ekstensi **Live Server**.
   - Atau langsung klik dua kali `index.html` (catatan: beberapa browser membatasi `fetch('accounts.json')` lewat `file://`).

## Cara Menarik Postingan Terbaru Secara Otomatis (Live RSS)
1. Klik tombol **⚡ Tambah Feed RSS** di sidebar.
2. Masukkan nama dan URL RSS publik, misalnya:
   - YouTube Resmi Roblox: `https://www.youtube.com/feeds/videos.xml?user=roblox`
   - Atau RSS dari layanan seperti RSSHub / Nitter / FetchRSS untuk memantau X, Instagram, atau TikTok.
3. Klik **Simpan & Ambil Feed**.
