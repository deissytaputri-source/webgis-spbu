// ============================================================
// status.js (versi 4 - redesign)
// peta full-screen, panel kaca melayang, cluster, status buka/tutup,
// pencarian, filter, dan SPBU terdekat yang buka
// ============================================================

var layerSPBU = layer_SPBUdanPertashop_6;   // samakan dengan nama layer di index.html

var CARTO_KEY = "";                                   // opsional (kosong = pakai OSM)
var FILTER_BASEMAP = "grayscale(35%) brightness(1.04)"; // isi "none" kalau mau warna asli

var C = { dark: "#0F292E", acc: "#059669", accHover: "#047857" };

// warna titik di peta
var WARNA = {
  "Buka": "#16a34a",
  "Segera tutup": "#f59e0b",
  "Tutup": "#dc2626",
  "Tidak ada data": "#6b7280"
};

// warna badge pastel di panel
var BADGE = {
  "Buka": { bg: "#DCFCE7", fg: "#15803D" },
  "Segera tutup": { bg: "#FEF3C7", fg: "#B45309" },
  "Tutup": { bg: "#FEE2E2", fg: "#B91C1C" },
  "Tidak ada data": { bg: "#F1F5F9", fg: "#475569" }
};

// ikon SVG sederhana
var ICON = {
  cari: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  jam: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pompa: '<path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M3 21h13"/><rect x="6.5" y="6" width="4.5" height="4" rx="1"/><path d="M14 9h2a2 2 0 0 1 2 2v5a1.6 1.6 0 0 0 3.2 0V8.5L18.5 6"/>',
  chev: '<path d="m6 9 6 6 6-6"/>'
};
function ikon(path, ukuran) {
  return '<svg width="' + ukuran + '" height="' + ukuran + '" viewBox="0 0 24 24" fill="none" ' +
         'stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ' +
         'style="flex-shrink:0">' + path + '</svg>';
}

function muatCSS(url) {
  var l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = url;
  document.head.appendChild(l);
}
function muatJS(url, sukses, gagal) {
  var s = document.createElement("script");
  s.src = url;
  s.onload = sukses;
  s.onerror = gagal;
  document.head.appendChild(s);
}

function mulai() {
  var kluster = typeof L.markerClusterGroup === "function";

  // ---------- 1. BASEMAP ----------
  if (CARTO_KEY) {
    L.tileLayer("https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=" + CARTO_KEY, {
      attribution: "&copy; OpenStreetMap contributors &copy; CARTO",
      maxZoom: 19
    }).addTo(map).bringToBack();
  } else {
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
      className: "basemap-muted"
    }).addTo(map).bringToBack();
  }

  // ---------- 2. CSS ----------
  var css = document.createElement("style");
  css.innerHTML = `
  html, body { margin: 0; padding: 0; height: 100%; overflow: hidden;
    font-family: "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif; color: ${C.dark}; }
  button, input, select { font-family: inherit; }
  #map { position: fixed !important; top: 0; left: 0; right: 0; bottom: 0;
    width: 100vw !important; height: 100vh !important; }
  .leaflet-container { font-family: inherit; }
  .basemap-muted { filter: ${FILTER_BASEMAP}; }

  /* sembunyikan kontrol bawaan qgis2web di sisi kiri (sudah digantikan panel) */
  .leaflet-top.leaflet-left, .leaflet-bottom.leaflet-left { display: none !important; }
  .leaflet-top.leaflet-right { top: 48px; }

  /* ---------- panel kaca kiri ---------- */
  #panel { position: fixed; top: 16px; left: 16px; bottom: 16px; width: 380px; max-width: calc(100vw - 32px);
    background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    border-radius: 20px; box-shadow: 0 12px 32px rgba(0,0,0,.12); border: 1px solid rgba(255,255,255,.7);
    z-index: 1100; display: flex; flex-direction: column; overflow: hidden; }
  .p-head { display: flex; align-items: center; gap: 12px; padding: 18px 18px 14px; }
  .logo { width: 42px; height: 42px; border-radius: 13px; color: #fff; flex-shrink: 0;
    background: linear-gradient(135deg, ${C.dark}, ${C.acc});
    display: flex; align-items: center; justify-content: center; }
  .p-head h1 { margin: 0; font-size: 17px; font-weight: 800; letter-spacing: -.01em; line-height: 1.2; }
  .p-head p { margin: 2px 0 0; font-size: 12px; color: #64748b; font-weight: 500; }
  #pBody { flex: 1; overflow-y: auto; padding: 0 18px 18px; }
  #pBody::-webkit-scrollbar { width: 8px; }
  #pBody::-webkit-scrollbar-thumb { background: rgba(15,41,46,.18); border-radius: 8px; }

  .cari { position: relative; margin-bottom: 14px; }
  .cari svg { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .cari input { width: 100%; box-sizing: border-box; padding: 11px 14px 11px 38px; border: 1px solid transparent;
    background: #EEF2F3; border-radius: 14px; font-size: 13px; color: ${C.dark}; outline: none;
    transition: all .15s; }
  .cari input:focus { background: #fff; border-color: ${C.acc}; box-shadow: 0 0 0 3px rgba(5,150,105,.15); }
  .lbl { font-size: 10.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
    color: #94a3b8; margin: 0 0 6px 2px; }
  .seg { display: flex; gap: 2px; background: #E7EDEE; border-radius: 12px; padding: 3px; margin-bottom: 12px; }
  .seg button { flex: 1; border: 0; background: transparent; font-size: 12px; font-weight: 600; color: #64748b;
    padding: 7px 4px; border-radius: 9px; cursor: pointer; transition: all .18s; }
  .seg button.aktif { background: #fff; color: ${C.dark}; box-shadow: 0 1px 3px rgba(15,41,46,.15); }
  .sel { position: relative; margin-bottom: 4px; }
  .sel > svg { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: ${C.acc}; pointer-events: none; }
  .sel select { width: 100%; box-sizing: border-box; appearance: none; -webkit-appearance: none;
    padding: 11px 36px 11px 38px; border: 1px solid transparent; background-color: #EEF2F3; border-radius: 14px;
    font-size: 13px; font-weight: 600; color: ${C.dark}; cursor: pointer; outline: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 12px center; transition: all .15s; }
  .sel select:focus { background-color: #fff; border-color: ${C.acc}; box-shadow: 0 0 0 3px rgba(5,150,105,.15); }

  .stats { display: flex; gap: 18px; margin: 16px 2px 16px; }
  .stat { flex: 1; }
  .stat b { display: block; font-size: 24px; font-weight: 800; line-height: 1; letter-spacing: -.02em; }
  .stat span { display: block; font-size: 11px; color: #64748b; font-weight: 600; margin-top: 5px; }
  .stat i { display: block; height: 3px; border-radius: 3px; margin-top: 8px; background: var(--c); }

  #btnTerdekat { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
    border: 0; border-radius: 14px; padding: 13px; background: ${C.acc}; color: #fff;
    font-size: 13.5px; font-weight: 700; cursor: pointer; box-shadow: 0 6px 16px rgba(5,150,105,.28);
    transition: transform .15s, background .15s, box-shadow .15s; }
  #btnTerdekat:hover { background: ${C.accHover}; transform: translateY(-1px); box-shadow: 0 10px 22px rgba(5,150,105,.35); }
  #btnTerdekat:active { transform: translateY(0); }
  #hasilTerdekat { margin-top: 12px; font-size: 12px; color: #475569; }
  #hasilTerdekat .stack { display: flex; flex-direction: column; gap: 10px; }
  .judul-hasil { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700;
    color: ${C.dark}; margin-bottom: 8px; font-size: 12.5px; }
  .judul-hasil a { font-weight: 600; color: #94a3b8; text-decoration: none; }
  .judul-hasil a:hover { color: #dc2626; }
  .catatan { color: #b45309; margin-bottom: 8px; }

  .list-head { display: flex; justify-content: space-between; align-items: baseline;
    margin: 20px 2px 10px; font-size: 12.5px; font-weight: 800; }
  .list-head span { color: #94a3b8; font-weight: 600; }
  #daftar { display: flex; flex-direction: column; gap: 10px; }
  .kosong { padding: 22px 10px; text-align: center; color: #94a3b8; font-size: 12.5px; }

  /* ---------- kartu ---------- */
  .item { background: #fff; border-radius: 14px; padding: 12px 12px 10px; cursor: pointer;
    border: 1px solid rgba(15,41,46,.06); box-shadow: 0 1px 2px rgba(15,41,46,.04);
    transition: transform .15s, box-shadow .15s; }
  .item:hover { transform: translateY(-2px); box-shadow: 0 10px 20px rgba(15,41,46,.10); }
  .item .r1 { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
  .item .nm { font-size: 13.5px; font-weight: 700; line-height: 1.3; }
  .item .meta { font-size: 12px; color: #64748b; margin: 4px 0 10px; line-height: 1.4; }
  .item .r3 { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
  .item .stt { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; min-width: 0; }
  .item .inf { font-size: 11px; color: #64748b; font-weight: 500; }
  .kode { font-family: ui-monospace, "SFMono-Regular", Consolas, monospace; font-size: 10.5px; font-weight: 600;
    background: #F1F5F9; color: #475569; padding: 2px 6px; border-radius: 6px; white-space: nowrap; }
  .pill { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px;
    font-size: 11px; font-weight: 700; white-space: nowrap; }
  .pill::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
  .rute-pill { display: inline-flex; align-items: center; gap: 4px; padding: 5px 11px; border-radius: 999px;
    background: #ECFDF5; color: ${C.accHover}; border: 1px solid rgba(5,150,105,.3);
    font-size: 11.5px; font-weight: 700; text-decoration: none; white-space: nowrap; flex-shrink: 0;
    transition: background .15s; }
  .rute-pill:hover { background: #D1FAE5; }

  /* ---------- marker dan cluster ---------- */
  .pin-wrap { background: none; border: none; }
  .pin { display: block; width: 9px; height: 9px; border: 2px solid #fff; box-shadow: 0 0 3px rgba(0,0,0,.7); }
  .pin.bulat { border-radius: 50%; }
  .pin.belah { transform: rotate(45deg); border-radius: 2px; }
  .pin.pompa { width: 22px; height: 22px; border: 0; box-shadow: none;
    filter: drop-shadow(0 0 3px #fff) drop-shadow(0 0 2px #fff) drop-shadow(0 1px 2px rgba(15,41,46,.65));
    -webkit-mask: url("markers/SPBUdanPertashop_6.svg") center / contain no-repeat;
    mask: url("markers/SPBUdanPertashop_6.svg") center / contain no-repeat; }
  .pin.pompa.kecil { width: 13px; height: 13px; }
  .klaster-wrap { background: none; border: none; overflow: visible; }
  .klaster { position: relative; width: 100%; height: 100%; }
  .klaster .ring { position: absolute; top: -7px; left: -7px; right: -7px; bottom: -7px; border-radius: 50%;
    background: rgba(5,150,105,.28); animation: napas 2.4s ease-out infinite; }
  .klaster .num { position: relative; width: 100%; height: 100%; border-radius: 50%; box-sizing: border-box;
    background: ${C.dark}; color: #fff; font-weight: 800; font-size: 12.5px; border: 2.5px solid #fff;
    box-shadow: 0 2px 8px rgba(15,41,46,.35); display: flex; align-items: center; justify-content: center; }
  @keyframes napas { 0% { transform: scale(.85); opacity: .9; } 70% { transform: scale(1.3); opacity: 0; } 100% { opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .klaster .ring { animation: none; } }
  .marker-cluster-small, .marker-cluster-medium, .marker-cluster-large { background-color: rgba(5,150,105,.25) !important; }
  .marker-cluster-small div, .marker-cluster-medium div, .marker-cluster-large div {
    background-color: ${C.dark} !important; color: #fff !important; font-weight: 700 !important; }
  .sorot .pin { outline: 3px solid ${C.acc}; outline-offset: 2px; animation: denyut .9s infinite; }
  .sorot .num { outline: 3px solid #f59e0b; }
  @keyframes denyut { 0% { box-shadow: 0 0 0 0 rgba(5,150,105,.7); } 100% { box-shadow: 0 0 0 14px rgba(5,150,105,0); } }

  /* ---------- popup ---------- */
  .leaflet-popup-content-wrapper { border-radius: 16px; box-shadow: 0 12px 32px rgba(15,41,46,.2); padding: 2px; }
  .leaflet-popup-content { margin: 12px 14px; font-family: inherit; }
  .leaflet-popup-tip { box-shadow: none; }
  .pop { font-size: 12px; min-width: 220px; color: ${C.dark}; }
  .pop-judul { font-size: 14.5px; font-weight: 800; margin-bottom: 6px; }
  .pop table { margin-top: 10px; border-collapse: collapse; }
  .pop td { padding: 3px 10px 3px 0; vertical-align: top; }
  .pop td:first-child { color: #94a3b8; font-weight: 600; white-space: nowrap; }
  .pop .rute-pill { margin-top: 10px; }

  /* ---------- pill waktu, kontrol, legend ---------- */
  #pillWaktu { position: fixed; top: 16px; right: 16px; z-index: 1200; display: flex; align-items: center; gap: 7px;
    padding: 8px 14px; border-radius: 999px; background: rgba(255,255,255,.92);
    -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    box-shadow: 0 8px 24px rgba(0,0,0,.12); font-size: 12px; font-weight: 700; }
  #pillWaktu svg { color: ${C.acc}; }
  .leaflet-control-layers { border: none !important; border-radius: 14px !important;
    box-shadow: 0 8px 24px rgba(0,0,0,.12) !important; background: rgba(255,255,255,.92) !important; }
  .leaflet-bar { border: none !important; border-radius: 14px !important; overflow: hidden;
    box-shadow: 0 8px 24px rgba(0,0,0,.12) !important; }
  .leaflet-bar a { background: rgba(255,255,255,.95); color: ${C.dark}; width: 38px; height: 38px;
    line-height: 38px; font-size: 19px; border-bottom: 1px solid rgba(15,41,46,.08); }
  .leaflet-bar a:hover { background: #fff; color: ${C.acc}; }
  .legenda { background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    border-radius: 14px; box-shadow: 0 8px 24px rgba(0,0,0,.12); font-size: 11.5px; color: ${C.dark};
    min-width: 150px; overflow: hidden; }
  .leg-head { display: flex; justify-content: space-between; align-items: center; gap: 14px;
    padding: 9px 12px; cursor: pointer; font-weight: 800; font-size: 12px; user-select: none; }
  .leg-head svg { transition: transform .2s; color: #64748b; }
  .legenda.tutup .leg-head svg { transform: rotate(180deg); }
  .leg-body { padding: 0 12px 11px; display: grid; gap: 7px; }
  .legenda.tutup .leg-body { display: none; }
  .leg-row { display: flex; align-items: center; gap: 9px; font-weight: 500; color: #334155; }
  .leg-row .pin { flex-shrink: 0; }
  .leg-sep { height: 1px; background: #E2E8F0; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
  .info-btn { width: 36px; height: 36px; line-height: 36px; text-align: center; background: rgba(255,255,255,.95);
    border-radius: 14px; box-shadow: 0 8px 24px rgba(0,0,0,.12); font-weight: 700;
    font-family: Georgia, serif; font-style: italic; color: ${C.acc}; cursor: pointer; }
  .info-box { display: none; position: absolute; top: 0; right: 44px; width: 210px; background: rgba(255,255,255,.96);
    padding: 10px 12px; border-radius: 14px; font-size: 12px; color: #334155; line-height: 1.45;
    box-shadow: 0 8px 24px rgba(0,0,0,.14); }
  .info-box.buka { display: block; }

  @media (max-width: 760px) {
    #panel { top: auto; left: 8px; right: 8px; bottom: 8px; width: auto; max-width: none;
      height: 48vh; border-radius: 18px; }
    #pillWaktu { top: 10px; right: 10px; font-size: 11px; padding: 6px 10px; }
    .leaflet-top.leaflet-right { top: 40px; }
    .leaflet-bottom.leaflet-right { margin-bottom: calc(48vh + 8px); }
  }
  `;
  document.head.appendChild(css);

  // ---------- 3. ELEMEN HALAMAN ----------
  var elPill = document.createElement("div");
  elPill.id = "pillWaktu";
  elPill.innerHTML = ikon(ICON.jam, 14) + '<span id="jam"></span>';
  document.body.appendChild(elPill);

  var elPanel = document.createElement("div");
  elPanel.id = "panel";
  elPanel.innerHTML =
    '<div class="p-head">' +
      '<div class="logo">' + ikon(ICON.pompa, 22) + '</div>' +
      '<div><h1>WebGIS SPBU &amp; Pertashop</h1><p>Kawasan Banjar Bakula</p></div>' +
    '</div>' +
    '<div id="pBody">' +
      '<div class="cari">' + ikon(ICON.cari, 16) +
        '<input id="cari" type="text" placeholder="Cari nama, kode, alamat, atau kecamatan..."></div>' +
      '<div class="lbl">Jenis</div>' +
      '<div class="seg" id="grupJenis">' +
        '<button class="seg-btn aktif" data-v="semua">Semua</button>' +
        '<button class="seg-btn" data-v="spbu">SPBU</button>' +
        '<button class="seg-btn" data-v="pertashop">Pertashop</button>' +
      '</div>' +
      '<div class="lbl">Status</div>' +
      '<div class="seg" id="grupStatus">' +
        '<button class="seg-btn aktif" data-v="semua">Semua</button>' +
        '<button class="seg-btn" data-v="buka">Buka</button>' +
        '<button class="seg-btn" data-v="tutup">Tutup</button>' +
        '<button class="seg-btn" data-v="24jam">24 jam</button>' +
      '</div>' +
      '<div class="sel">' + ikon(ICON.pin, 16) +
        '<select id="pilihDaerah"><option value="">Semua daerah</option></select></div>' +
        '<div id="statsBox"></div>' +
      '<button id="btnTerdekat">' + ikon(ICON.nav, 17) + 'Cari yang terdekat dan sedang buka</button>' +
      '<div id="hasilTerdekat"></div>' +
      '<div class="list-head">Daftar lokasi <span id="jmlDaftar"></span></div>' +
      '<div id="daftar"></div>' +
    '</div>';
  document.body.appendChild(elPanel);

  // ikon (i) pengganti teks instruksi layer
  var info = L.control({ position: "topright" });
  info.onAdd = function () {
    var d = L.DomUtil.create("div", "info-ctl");
    d.innerHTML = '<div class="info-btn" title="Info layer">i</div>' +
      '<div class="info-box">Nyalakan layer buffer 3 km, area luar jangkauan, dan persen per daerah lewat ikon layer di atas.</div>';
    L.DomEvent.disableClickPropagation(d);
    d.querySelector(".info-btn").addEventListener("click", function () {
      d.querySelector(".info-box").classList.toggle("buka");
    });
    return d;
  };
  info.addTo(map);

  // ---------- 4. FUNGSI WAKTU DAN STATUS ----------
  function jamWITA() {
    var now = new Date();
    var menitUTC = now.getUTCHours() * 60 + now.getUTCMinutes();
    return (menitUTC + 8 * 60) % (24 * 60);
  }

  function teksJam() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    var hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    var bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return hari[d.getUTCDay()] + ", " + d.getUTCDate() + " " + bulan[d.getUTCMonth()] + " " +
           d.getUTCFullYear() + " \u00b7 " + p(d.getUTCHours()) + "." + p(d.getUTCMinutes()) + " WITA";
  }

  function formatMenit(m) {
    if (m < 60) return m + " menit";
    var j = Math.floor(m / 60);
    var s = m % 60;
    return j + " jam" + (s ? " " + s + " menit" : "");
  }

  function ambilJam(p) {
    return p["jam_operasional"] || p["jam_operas"] || "";
  }

  function infoJam(teks) {
    var hasil = { status: "Tidak ada data", info: "", is24: false };
    if (!teks) return hasil;

    if (teks.toLowerCase().indexOf("tutup") !== -1) {
      hasil.status = "Tutup";
      hasil.info = "Tutup sementara";
      return hasil;
    }

    var m = teks.match(/(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/);
    if (!m) return hasil;

    var buka = parseInt(m[1]) * 60 + parseInt(m[2]);
    var tutup = parseInt(m[3]) * 60 + parseInt(m[4]);
    var skrg = jamWITA();

    if (buka === 0 && tutup === 1440) {
      hasil.status = "Buka";
      hasil.is24 = true;
      hasil.info = "Buka 24 jam";
      return hasil;
    }

    var isBuka;
    if (tutup > buka) {
      isBuka = skrg >= buka && skrg < tutup;
    } else {
      isBuka = skrg >= buka || skrg < tutup;
    }

    if (isBuka) {
      var sisa = ((tutup % 1440) - skrg + 1440) % 1440;
      hasil.status = sisa <= 60 ? "Segera tutup" : "Buka";
      hasil.info = "Tutup " + formatMenit(sisa) + " lagi";
    } else {
      var tunggu = (buka - skrg + 1440) % 1440;
      hasil.status = "Tutup";
      hasil.info = "Buka " + formatMenit(tunggu) + " lagi";
    }
    return hasil;
  }

  function sedangBuka(t) {
    return t.status === "Buka" || t.status === "Segera tutup";
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // ---------- 5. DATA TITIK ----------
  var daftarTitik = [];
  var filter = { jenis: "semua", status: "semua", daerah: "", teks: "" };
  var posisiUser = null, markerUser = null, garisUser = null, mauCari = false;

  var semuaMarker = [];
  layerSPBU.eachLayer(function (l) { semuaMarker.push(l); });

  semuaMarker.forEach(function (l, i) {
    var p = l.feature.properties;
    var t = {
      idx: i, layer: l, p: p,
      nama: p["nama"] || "-",
      kode: p["kode"] || "",
      jenis: p["jenis"] || "-",
      alamat: p["alamat"] || "-",
      kec: p["kecamatan"] || "-",
      kab: p["kab_kota"] || "-",
      jam: ambilJam(p),
      status: "Tidak ada data", info: "", is24: false,
      jarak: null, tampil: true
    };
    t.teks = (t.nama + " " + t.kode + " " + t.alamat + " " + t.kec + " " + t.kab + " " + t.jenis).toLowerCase();
    daftarTitik.push(t);
    l.bindPopup(function () { return buatPopup(t); });
  });

  // ---------- 6. CLUSTER ----------
  var grup;
  if (kluster) {
    layerSPBU.clearLayers();
    grup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 40,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: function (c) {
        var n = c.getChildCount();
        var u = n < 10 ? 28 : (n < 50 ? 34 : 40);
        return L.divIcon({
          html: '<div class="klaster"><span class="ring"></span><div class="num">' + n + '</div></div>',
          className: "klaster-wrap",
          iconSize: [u, u]
        });
      }
    });
    grup.addLayers(semuaMarker);
    map.addLayer(grup);
  } else {
    grup = layerSPBU;   // cadangan kalau plugin cluster gagal dimuat (offline)
  }

  function tambahMarker(arr) {
    if (kluster) grup.addLayers(arr);
    else arr.forEach(function (m) { grup.addLayer(m); });
  }
  function hapusMarker(arr) {
    if (kluster) grup.removeLayers(arr);
    else arr.forEach(function (m) { grup.removeLayer(m); });
  }

  // ---------- 7. IKON, POPUP, KARTU ----------
  function buatIkon(jenis, warna) {
    var pertashop = jenis.toLowerCase().indexOf("pertashop") !== -1;
    var ukuran = pertashop ? 13 : 24;
    return L.divIcon({
      className: "pin-wrap",
      html: '<span class="pin pompa' + (pertashop ? ' kecil' : '') + '" style="background:' + warna + '"></span>',
      iconSize: [ukuran, ukuran], iconAnchor: [ukuran / 2, ukuran / 2], popupAnchor: [0, -ukuran / 2]
    });
  }

  function setIkon(t) {
    var warna = WARNA[t.status];
    if (t.layer.setIcon) {
      t.layer.setIcon(buatIkon(t.jenis, warna));
    } else if (t.layer.setStyle) {
      t.layer.setStyle({ fillColor: warna, color: "#fff", weight: 2, fillOpacity: 1 });
    }
  }

  function linkRute(t) {
    var ll = t.layer.getLatLng();
    return "https://www.google.com/maps/dir/?api=1&destination=" + ll.lat + "," + ll.lng;
  }

  function badge(status) {
    var b = BADGE[status];
    return '<span class="pill" style="background:' + b.bg + ';color:' + b.fg + '">' + status + '</span>';
  }

  function buatPopup(t) {
    return '<div class="pop">' +
      '<div class="pop-judul">' + esc(t.nama) + '</div>' +
      badge(t.status) + ' <span style="color:#64748b">' + esc(t.info) + '</span>' +
      '<table>' +
        '<tr><td>Jenis</td><td>' + esc(t.jenis) + '</td></tr>' +
        (t.kode ? '<tr><td>Kode</td><td><span class="kode">' + esc(t.kode) + '</span></td></tr>' : '') +
        '<tr><td>Alamat</td><td>' + esc(t.alamat) + '</td></tr>' +
        '<tr><td>Kecamatan</td><td>' + esc(t.kec) + ', ' + esc(t.kab) + '</td></tr>' +
        '<tr><td>Jam buka</td><td>' + esc(t.jam || "-") + '</td></tr>' +
      '</table>' +
      '<a class="rute-pill" target="_blank" href="' + linkRute(t) + '">\u2197 Rute</a>' +
    '</div>';
  }

  function kartu(t, nomor) {
    var bagian = [];
    if (t.info) bagian.push(esc(t.info));
    if (t.jarak !== null) bagian.push((t.jarak / 1000).toFixed(1) + " km");
    return '<div class="item" data-i="' + t.idx + '">' +
      '<div class="r1"><div class="nm">' + (nomor ? nomor + '. ' : '') + esc(t.nama) + '</div>' +
        (t.kode ? '<span class="kode">' + esc(t.kode) + '</span>' : '') + '</div>' +
      '<div class="meta">' + esc(t.jenis) + ' \u00b7 ' + esc(t.alamat) + ', ' + esc(t.kec) + '</div>' +
      '<div class="r3">' +
        '<div class="stt">' + badge(t.status) + '<span class="inf">' + bagian.join(" \u00b7 ") + '</span></div>' +
        '<a class="rute-pill" target="_blank" href="' + linkRute(t) + '">\u2197 Rute</a>' +
      '</div>' +
    '</div>';
  }

  // ---------- 8. FILTER DAN DAFTAR ----------
  function lolos(t) {
    if (filter.jenis !== "semua" && t.jenis.toLowerCase().indexOf(filter.jenis) === -1) return false;
    if (filter.status === "buka" && !sedangBuka(t)) return false;
    if (filter.status === "tutup" && t.status !== "Tutup") return false;
    if (filter.status === "24jam" && !t.is24) return false;
    if (filter.daerah && t.kab !== filter.daerah) return false;
    if (filter.teks && t.teks.indexOf(filter.teks) === -1) return false;
    return true;
  }

  function terapkanFilter() {
    var tambah = [], buang = [];
    daftarTitik.forEach(function (t) {
      var ok = lolos(t);
      if (ok && !t.tampil) tambah.push(t.layer);
      if (!ok && t.tampil) buang.push(t.layer);
      t.tampil = ok;
    });
    if (tambah.length) tambahMarker(tambah);
    if (buang.length) hapusMarker(buang);
    renderDaftar();
    updateStat();
  }

  function renderDaftar() {
    var el = document.getElementById("daftar");
    var sc = document.getElementById("pBody");
    var y = sc.scrollTop;
    var data = daftarTitik.filter(function (t) { return t.tampil; });
    data.sort(function (a, b) {
      if (posisiUser) return a.jarak - b.jarak;
      return (a.kab + a.kec + a.alamat).localeCompare(b.kab + b.kec + b.alamat);
    });

    document.getElementById("jmlDaftar").innerHTML = data.length + " titik";

    if (data.length === 0) {
      el.innerHTML = '<div class="kosong">Tidak ada hasil.<br>Coba ubah kata kunci atau filter.</div>';
      return;
    }
    var html = "";
    data.forEach(function (t) { html += kartu(t, 0); });
    el.innerHTML = html;
    sc.scrollTop = y;
  }

    // ---------- STATISTIK DINAMIS (mengikuti filter aktif) ----------
  var cssStat = document.createElement("style");
  cssStat.innerHTML = `
  .ctx { display: flex; align-items: center; justify-content: space-between; gap: 8px;
    margin: -6px 2px 16px; font-size: 11.5px; color: #64748b; font-weight: 500; line-height: 1.4; }
  .reset-mini { flex-shrink: 0; border: 1px solid rgba(5,150,105,.3); background: #ECFDF5; color: #047857;
    font-size: 11px; font-weight: 700; padding: 4px 11px; border-radius: 999px; cursor: pointer;
    transition: background .15s; }
  .reset-mini:hover { background: #D1FAE5; }
  .hero { margin: 16px 2px; padding: 14px 14px 12px; border-radius: 16px; background: #fff;
    border: 1px solid rgba(15,41,46,.06); box-shadow: 0 1px 2px rgba(15,41,46,.04); }
  .hero .atas { display: flex; align-items: baseline; gap: 8px; }
  .hero .atas b { font-size: 34px; font-weight: 800; line-height: 1; letter-spacing: -.02em; color: var(--w); }
  .hero .atas span { font-size: 14px; font-weight: 700; color: #0F292E; }
  .hero .bar { height: 6px; border-radius: 6px; background: #E2E8F0; margin: 12px 0 8px; overflow: hidden; }
  .hero .bar i { display: block; height: 100%; border-radius: 6px; background: var(--w); transition: width .3s; }
  .hero .bawah { display: flex; justify-content: space-between; align-items: center; gap: 8px;
    font-size: 11.5px; color: #64748b; font-weight: 500; line-height: 1.4; }
  `;
  document.head.appendChild(cssStat);

  var LABEL_STATUS = { buka: "Buka", tutup: "Tutup", "24jam": "24 Jam" };
  var WARNA_STATUS = { buka: "#059669", tutup: "#DC2626", "24jam": "#0F766E" };

  function namaJenis() {
    if (filter.jenis === "spbu") return "SPBU";
    if (filter.jenis === "pertashop") return "Pertashop";
    return "";
  }

  // sama seperti lolos(), tapi tanpa filter status (untuk pembanding persentase)
  function cocokTanpaStatus(t) {
    if (filter.jenis !== "semua" && t.jenis.toLowerCase().indexOf(filter.jenis) === -1) return false;
    if (filter.daerah && t.kab !== filter.daerah) return false;
    if (filter.teks && t.teks.indexOf(filter.teks) === -1) return false;
    return true;
  }

  function kotakStat(angka, label, garis, warnaAngka) {
    return '<div class="stat" style="--c:' + garis + '"><b style="color:' + warnaAngka + '">' + angka +
           '</b><span>' + label + '</span><i></i></div>';
  }

  function updateStat() {
    var box = document.getElementById("statsBox");
    var hasil = daftarTitik.filter(lolos);
    var aktif = filter.jenis !== "semua" || filter.status !== "semua" ||
                filter.daerah !== "" || filter.teks !== "";
    var html = "";

    if (filter.status === "semua") {
      // tanpa filter, atau hanya filter jenis / daerah / pencarian
      var buka = 0, tutup = 0, kosong = 0;
      hasil.forEach(function (t) {
        if (sedangBuka(t)) buka++;
        else if (t.status === "Tutup") tutup++;
        else kosong++;
      });

      var judul = !aktif ? "Total" : (namaJenis() ? namaJenis() + " Ditemukan" : "Hasil Filter");
      html += '<div class="stats">' +
        kotakStat(hasil.length, judul, "#94A3B8", "#0F292E") +
        kotakStat(buka, "Buka", "#059669", "#059669") +
        kotakStat(tutup, "Tutup", "#DC2626", "#DC2626") +
      '</div>';

      var ket = [];
      if (namaJenis()) ket.push(namaJenis());
      if (filter.daerah) ket.push(esc(filter.daerah));
      if (filter.teks) ket.push('pencarian \u201c' + esc(filter.teks) + '\u201d');
      if (kosong) ket.push(kosong + " tanpa data jam");
      if (ket.length) {
        html += '<div class="ctx"><span>' + ket.join(" \u00b7 ") + '</span>' +
          (aktif ? '<button class="reset-mini" data-reset="1">Reset filter</button>' : '') + '</div>';
      }
    } else {
      // filter status dipilih (Buka / Tutup / 24 jam): tampilkan ringkasan hasil
      var dasar = daftarTitik.filter(cocokTanpaStatus);
      var kata = namaJenis() || "titik";
      var judulKata = namaJenis() || "Titik";
      var warna = WARNA_STATUS[filter.status];
      var persen = dasar.length ? Math.round(hasil.length / dasar.length * 100) : 0;
      var teksBawah = dasar.length
        ? persen + "% dari total " + dasar.length + " " + kata +
          (filter.daerah ? " di " + esc(filter.daerah) : "") +
          (filter.teks ? ' untuk pencarian \u201c' + esc(filter.teks) + '\u201d' : "")
        : "Tidak ada titik yang cocok dengan filter ini";

      html = '<div class="hero" style="--w:' + warna + '">' +
        '<div class="atas"><b>' + hasil.length + '</b><span>' + judulKata + ' ' + LABEL_STATUS[filter.status] + '</span></div>' +
        '<div class="bar"><i style="width:' + persen + '%"></i></div>' +
        '<div class="bawah"><span>' + teksBawah + '</span>' +
        '<button class="reset-mini" data-reset="1">Reset filter</button></div>' +
      '</div>';
    }

    box.innerHTML = html;
  }

  // tombol "Reset filter"
  document.getElementById("statsBox").addEventListener("click", function (e) {
    if (e.target.closest("[data-reset]")) {
      resetFilter();
      terapkanFilter();
    }
  });

    // ---------- STATISTIK DINAMIS (mengikuti filter aktif) ----------
  var cssStat = document.createElement("style");
  cssStat.innerHTML = `
  .ctx { display: flex; align-items: center; justify-content: space-between; gap: 8px;
    margin: -6px 2px 16px; font-size: 11.5px; color: #64748b; font-weight: 500; line-height: 1.4; }
  .reset-mini { flex-shrink: 0; border: 1px solid rgba(5,150,105,.3); background: #ECFDF5; color: #047857;
    font-size: 11px; font-weight: 700; padding: 4px 11px; border-radius: 999px; cursor: pointer;
    transition: background .15s; }
  .reset-mini:hover { background: #D1FAE5; }
  .hero { margin: 16px 2px; padding: 14px 14px 12px; border-radius: 16px; background: #fff;
    border: 1px solid rgba(15,41,46,.06); box-shadow: 0 1px 2px rgba(15,41,46,.04); }
  .hero .atas { display: flex; align-items: baseline; gap: 8px; }
  .hero .atas b { font-size: 34px; font-weight: 800; line-height: 1; letter-spacing: -.02em; color: var(--w); }
  .hero .atas span { font-size: 14px; font-weight: 700; color: #0F292E; }
  .hero .bar { height: 6px; border-radius: 6px; background: #E2E8F0; margin: 12px 0 8px; overflow: hidden; }
  .hero .bar i { display: block; height: 100%; border-radius: 6px; background: var(--w); transition: width .3s; }
  .hero .bawah { display: flex; justify-content: space-between; align-items: center; gap: 8px;
    font-size: 11.5px; color: #64748b; font-weight: 500; line-height: 1.4; }
  `;
  document.head.appendChild(cssStat);

  var LABEL_STATUS = { buka: "Buka", tutup: "Tutup", "24jam": "24 Jam" };
  var WARNA_STATUS = { buka: "#059669", tutup: "#DC2626", "24jam": "#0F766E" };

  function namaJenis() {
    if (filter.jenis === "spbu") return "SPBU";
    if (filter.jenis === "pertashop") return "Pertashop";
    return "";
  }

  // sama seperti lolos(), tapi tanpa filter status (untuk pembanding persentase)
  function cocokTanpaStatus(t) {
    if (filter.jenis !== "semua" && t.jenis.toLowerCase().indexOf(filter.jenis) === -1) return false;
    if (filter.daerah && t.kab !== filter.daerah) return false;
    if (filter.teks && t.teks.indexOf(filter.teks) === -1) return false;
    return true;
  }

  function kotakStat(angka, label, garis, warnaAngka) {
    return '<div class="stat" style="--c:' + garis + '"><b style="color:' + warnaAngka + '">' + angka +
           '</b><span>' + label + '</span><i></i></div>';
  }

  function updateStat() {
    var box = document.getElementById("statsBox");
    var hasil = daftarTitik.filter(lolos);
    var aktif = filter.jenis !== "semua" || filter.status !== "semua" ||
                filter.daerah !== "" || filter.teks !== "";
    var html = "";

    if (filter.status === "semua") {
      // tanpa filter, atau hanya filter jenis / daerah / pencarian
      var buka = 0, tutup = 0, kosong = 0;
      hasil.forEach(function (t) {
        if (sedangBuka(t)) buka++;
        else if (t.status === "Tutup") tutup++;
        else kosong++;
      });

      var judul = !aktif ? "Total" : (namaJenis() ? namaJenis() + " Ditemukan" : "Hasil Filter");
      html += '<div class="stats">' +
        kotakStat(hasil.length, judul, "#94A3B8", "#0F292E") +
        kotakStat(buka, "Buka", "#059669", "#059669") +
        kotakStat(tutup, "Tutup", "#DC2626", "#DC2626") +
      '</div>';

      var ket = [];
      if (namaJenis()) ket.push(namaJenis());
      if (filter.daerah) ket.push(esc(filter.daerah));
      if (filter.teks) ket.push('pencarian \u201c' + esc(filter.teks) + '\u201d');
      if (kosong) ket.push(kosong + " tanpa data jam");
      if (ket.length) {
        html += '<div class="ctx"><span>' + ket.join(" \u00b7 ") + '</span>' +
          (aktif ? '<button class="reset-mini" data-reset="1">Reset filter</button>' : '') + '</div>';
      }
    } else {
      // filter status dipilih (Buka / Tutup / 24 jam): tampilkan ringkasan hasil
      var dasar = daftarTitik.filter(cocokTanpaStatus);
      var kata = namaJenis() || "titik";
      var judulKata = namaJenis() || "Titik";
      var warna = WARNA_STATUS[filter.status];
      var persen = dasar.length ? Math.round(hasil.length / dasar.length * 100) : 0;
      var teksBawah = dasar.length
        ? persen + "% dari total " + dasar.length + " " + kata +
          (filter.daerah ? " di " + esc(filter.daerah) : "") +
          (filter.teks ? ' untuk pencarian \u201c' + esc(filter.teks) + '\u201d' : "")
        : "Tidak ada titik yang cocok dengan filter ini";

      html = '<div class="hero" style="--w:' + warna + '">' +
        '<div class="atas"><b>' + hasil.length + '</b><span>' + judulKata + ' ' + LABEL_STATUS[filter.status] + '</span></div>' +
        '<div class="bar"><i style="width:' + persen + '%"></i></div>' +
        '<div class="bawah"><span>' + teksBawah + '</span>' +
        '<button class="reset-mini" data-reset="1">Reset filter</button></div>' +
      '</div>';
    }

    box.innerHTML = html;
  }

  // tombol "Reset filter"
  document.getElementById("statsBox").addEventListener("click", function (e) {
    if (e.target.closest("[data-reset]")) {
      resetFilter();
      terapkanFilter();
    }
  });

  function resetFilter() {
    filter = { jenis: "semua", status: "semua", daerah: "", teks: "" };
    document.getElementById("cari").value = "";
    document.getElementById("pilihDaerah").value = "";
    ["grupJenis", "grupStatus"].forEach(function (id) {
      var bs = document.getElementById(id).querySelectorAll(".seg-btn");
      Array.prototype.forEach.call(bs, function (c, i) { c.classList.toggle("aktif", i === 0); });
    });
  }

  // ---------- 9. KLIK DAN HOVER PADA KARTU ----------
  // geser tujuan supaya titik tidak ketutup panel kiri / bottom sheet
  function terbang(ll, z) {
    var pusat = map.project(ll, z);
    if (window.innerWidth > 760) pusat = pusat.subtract([190, 0]);
    else pusat = pusat.add([0, Math.round(window.innerHeight * 0.24)]);
    map.flyTo(map.unproject(pusat, z), z, { duration: 0.8 });
  }

  // padding fitBounds: sisakan ruang untuk panel
  function opsiBatas() {
    if (window.innerWidth > 760) {
      return { paddingTopLeft: [420, 70], paddingBottomRight: [70, 60], maxZoom: 15 };
    }
    return { paddingTopLeft: [30, 60], paddingBottomRight: [30, Math.round(window.innerHeight * 0.5)], maxZoom: 15 };
  }

  function bukaPopup(t) {
    if (kluster) grup.zoomToShowLayer(t.layer, function () { t.layer.openPopup(); });
    else t.layer.openPopup();
  }

  function klikItem(e) {
    if (e.target.closest("a")) return;   // biarkan tombol Rute jalan sendiri
    var el = e.target.closest(".item");
    if (!el) return;
    var t = daftarTitik[parseInt(el.getAttribute("data-i"))];
    terbang(t.layer.getLatLng(), 16);
    setTimeout(function () { bukaPopup(t); }, 900);
  }

  function sorot(e, nyala) {
    var el = e.target.closest ? e.target.closest(".item") : null;
    if (!el) return;
    var t = daftarTitik[parseInt(el.getAttribute("data-i"))];
    var target = t.layer;
    if (kluster) {
      var v = grup.getVisibleParent(t.layer);
      if (v) target = v;
    }
    var elm = target.getElement ? target.getElement() : null;
    if (elm) elm.classList.toggle("sorot", nyala);
    if (target.setZIndexOffset) target.setZIndexOffset(nyala ? 1000 : 0);
  }

  ["daftar", "hasilTerdekat"].forEach(function (id) {
    var d = document.getElementById(id);
    d.addEventListener("mouseover", function (e) { sorot(e, true); });
    d.addEventListener("mouseout", function (e) { sorot(e, false); });
  });

  document.getElementById("daftar").addEventListener("click", klikItem);
  document.getElementById("hasilTerdekat").addEventListener("click", function (e) {
    if (e.target.id === "hapusTerdekat") {
      e.preventDefault();
      hapusHasil();
      return;
    }
    klikItem(e);
  });

  // pencarian, segmented filter, dropdown daerah
  document.getElementById("cari").addEventListener("input", function () {
    filter.teks = this.value.toLowerCase().trim();
    terapkanFilter();
  });

  function pasangSeg(idGrup, kunci) {
    var g = document.getElementById(idGrup);
    g.addEventListener("click", function (e) {
      var b = e.target.closest(".seg-btn");
      if (!b) return;
      Array.prototype.forEach.call(g.querySelectorAll(".seg-btn"), function (c) { c.classList.remove("aktif"); });
      b.classList.add("aktif");
      filter[kunci] = b.getAttribute("data-v");
      terapkanFilter();
    });
  }
  pasangSeg("grupJenis", "jenis");
  pasangSeg("grupStatus", "status");

  var kabList = [];
  daftarTitik.forEach(function (t) {
    if (t.kab !== "-" && kabList.indexOf(t.kab) === -1) kabList.push(t.kab);
  });
  kabList.sort();
  var sel = document.getElementById("pilihDaerah");
  kabList.forEach(function (k) {
    var o = document.createElement("option");
    o.value = k;
    o.textContent = k;
    sel.appendChild(o);
  });
  sel.addEventListener("change", function () {
    filter.daerah = this.value;
    terapkanFilter();
  });

  // ---------- 10. SPBU TERDEKAT YANG BUKA ----------
  document.getElementById("btnTerdekat").addEventListener("click", function () {
    mauCari = true;
    document.getElementById("hasilTerdekat").innerHTML = "Mencari lokasi kamu...";
    map.locate({ enableHighAccuracy: true, timeout: 10000 });
  });

  map.on("locationfound", function (e) {
    if (mauCari) { mauCari = false; hitungTerdekat(e.latlng, false); }
  });
  map.on("locationerror", function () {
    if (mauCari) { mauCari = false; hitungTerdekat(map.getCenter(), true); }
  });

  function hapusHasil() {
    if (markerUser) map.removeLayer(markerUser);
    if (garisUser) map.removeLayer(garisUser);
    markerUser = null;
    garisUser = null;
    posisiUser = null;
    daftarTitik.forEach(function (t) { t.jarak = null; });
    document.getElementById("hasilTerdekat").innerHTML = "";
    renderDaftar();
  }

  function hitungTerdekat(ll, pakaiTengah) {
    resetFilter();
    posisiUser = ll;
    daftarTitik.forEach(function (t) { t.jarak = ll.distanceTo(t.layer.getLatLng()); });
    terapkanFilter();

    if (markerUser) map.removeLayer(markerUser);
    if (garisUser) map.removeLayer(garisUser);
    markerUser = L.circleMarker(ll, { radius: 8, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 })
      .addTo(map).bindTooltip(pakaiTengah ? "Titik tengah peta" : "Lokasi kamu");

    var hasil = document.getElementById("hasilTerdekat");
    var buka = daftarTitik.filter(sedangBuka).sort(function (a, b) { return a.jarak - b.jarak; });
    if (buka.length === 0) {
      hasil.innerHTML = "Tidak ada SPBU/Pertashop yang sedang buka.";
      return;
    }

    var tiga = buka.slice(0, 3);
    var html = pakaiTengah
      ? '<div class="catatan">Lokasi tidak bisa diakses, jarak dihitung dari titik tengah peta.</div>'
      : "";
    html += '<div class="judul-hasil"><span>3 terdekat yang sedang buka (garis lurus)</span>' +
            '<a href="#" id="hapusTerdekat">Hapus</a></div><div class="stack">';
    tiga.forEach(function (t, n) { html += kartu(t, n + 1); });
    html += '</div>';
    hasil.innerHTML = html;

    var tujuan = tiga[0].layer.getLatLng();
    garisUser = L.polyline([ll, tujuan], { color: C.acc, weight: 3, dashArray: "6 6" }).addTo(map);
    map.fitBounds(L.latLngBounds([ll, tujuan]), opsiBatas());
    setTimeout(function () { bukaPopup(tiga[0]); }, 700);
  }

  // ---------- 11. LEGEND (kaca, bisa di-collapse) ----------
  var legenda = L.control({ position: "bottomright" });
  legenda.onAdd = function () {
    var d = L.DomUtil.create("div", "legenda");
    if (window.innerWidth < 760) d.classList.add("tutup");
    d.innerHTML =
      '<div class="leg-head"><span>Keterangan</span>' + ikon(ICON.chev, 14) + '</div>' +
      '<div class="leg-body">' +
        '<div class="leg-row"><span class="pin pompa" style="background:#94a3b8"></span>SPBU</div>' +
        '<div class="leg-row"><span class="pin pompa kecil" style="background:#94a3b8"></span>Pertashop</div>' +
        '<div class="leg-sep"></div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Buka"] + '"></span>Buka</div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Segera tutup"] + '"></span>Segera tutup</div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Tutup"] + '"></span>Tutup</div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Tidak ada data"] + '"></span>Tidak ada data</div>' +
      '</div>';
    L.DomEvent.disableClickPropagation(d);
    d.querySelector(".leg-head").addEventListener("click", function () {
      d.classList.toggle("tutup");
    });
    return d;
  };
  legenda.addTo(map);

  // zoom dipindah ke kanan bawah, tepat di atas legend
  if (map.zoomControl) map.zoomControl.setPosition("bottomright");
  else L.control.zoom({ position: "bottomright" }).addTo(map);

  // ---------- 12. JALANKAN ----------
  function perbarui() {
    daftarTitik.forEach(function (t) {
      var h = infoJam(t.jam);
      t.status = h.status;
      t.info = h.info;
      t.is24 = h.is24;
      setIkon(t);
    });
    updateStat();
    terapkanFilter();
    document.getElementById("jam").innerHTML = teksJam();
  }

  perbarui();
  setInterval(perbarui, 60000);

  setTimeout(function () {
    map.invalidateSize();
    try {
      var batas = L.latLngBounds(semuaMarker.map(function (m) { return m.getLatLng(); }));
      map.fitBounds(batas, opsiBatas());
    } catch (e) {}
  }, 300);
}

// ---------- MUAT FONT + PLUGIN CLUSTER, LALU JALANKAN ----------
var sudahMulai = false;
function jalankan() {
  if (sudahMulai) return;
  sudahMulai = true;
  mulai();
}
muatCSS("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap");
var CDN = "https://cdnjs.cloudflare.com/ajax/libs/leaflet.markercluster/1.5.3/";
muatCSS(CDN + "MarkerCluster.css");
muatJS(CDN + "leaflet.markercluster.js", jalankan, jalankan);