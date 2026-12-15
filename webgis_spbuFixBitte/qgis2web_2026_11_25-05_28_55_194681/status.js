// ============================================================
// status.js (versi 4 - redesign)
// peta full-screen, panel kaca melayang, cluster, status buka/tutup,
// pencarian, filter, dan SPBU terdekat yang buka
// ============================================================

var layerSPBU = layer_SPBUdanPertashop_6;   // samakan dengan nama layer di peta2d.html

var ESRI_KEY = "AAPTaQWNOxJzHuDky0Mn1foeDFA..a1EauD8IxmaJB_wo0qfWZC9CmZh1x7vBissCWelXmCtXvoUcY7KGjZHM411eK1k6ytCeZ3BeGvXTANSuOes4xKTiIZa1oXNKnaKDycYm_L8g9ZxzzbprX7GdegrWz7dbVFg1r5s1PGY6c_W6_8Yb6K-dnGX4It4vK9eDdRgqCR2BOHgsrVa3UQysAhs4nGx2qUfKVljAbUtEO1W_kODyzNKgxed5egKDT-cqfbulYpVFxDhyuAW16w..AT1_mCNb2uZR"; // API key Public application, khusus basemap
var CARTO_KEY = "";                                   // opsional (kosong = pakai OSM)
var FILTER_BASEMAP = "grayscale(35%) brightness(1.04)"; // isi "none" kalau mau warna asli

var C = { dark: "#0F292E", acc: "#059669", accHover: "#047857" };

// warna titik di peta
var WARNA = {
  "Buka": "#15803d",
  "Segera buka": "#d97706",
  "Tutup": "#b91c1c",
  "Tidak ada data": "#64748b"
};

// warna badge pastel di panel
var BADGE = {
  "Buka": { bg: "#DCFCE7", fg: "#15803D" },
  "Segera buka": { bg: "#FEF3C7", fg: "#B45309" },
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
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/>',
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
  s.onerror = function () {
    console.error("Gagal memuat skrip: " + url);
    if (gagal) gagal();
  };
  document.head.appendChild(s);
}
function mulai() {
  // ---------- 1. BASEMAP ----------
  var basemapStandar = CARTO_KEY ? L.tileLayer("https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=" + CARTO_KEY, {
    attribution: "&copy; OpenStreetMap contributors &copy; CARTO", maxNativeZoom: 19, maxZoom: 28
  }) : L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    maxNativeZoom: 18, maxZoom: 20, className: "basemap-muted"
  });
  var basemapSatelit = null;
  var basemapAktif = basemapStandar;
  basemapStandar.addTo(map).bringToBack();
  if (!map.attributionControl) L.control.attribution({position:"bottomright"}).addTo(map);
  function gantiBasemap(jenis) {
    if (jenis === "satelit" && !modeAllowsSatellite()) jenis = "standar";
    if (jenis === "satelit" && (!ESRI_KEY.trim() || ESRI_KEY === "MASUKKAN_API_KEY_DISINI")) {
      alert("API key Esri belum diisi pada status.js."); jenis = "standar";
    }
    if (jenis === "satelit" && !basemapSatelit) {
      basemapSatelit = L.tileLayer("https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=" + encodeURIComponent(ESRI_KEY.trim()), {
        attribution: '<a href="https://www.esri.com/">Esri</a>, Maxar, Earthstar Geographics, and the GIS User Community',
        maxNativeZoom: 18,
        maxZoom: 28,
        keepBuffer: 4,
        updateWhenZooming: false,
        updateWhenIdle: true,
        referrerPolicy: "strict-origin-when-cross-origin"
      });
      basemapSatelit.on("tileerror", function () {
  if (basemapAktif !== basemapSatelit) return;

  console.warn("Sebagian tile citra satelit gagal dimuat.");
});
    }
    var pilihan = jenis === "satelit" ? basemapSatelit : basemapStandar;
    map.setMaxZoom(28);
    if (pilihan !== basemapAktif) {
      map.removeLayer(basemapAktif);
      basemapAktif = pilihan;
      pilihan.addTo(map).bringToBack();
    }
    if (modePanelBody) modePanelBody.querySelectorAll('input[name="sigapBasemap"]').forEach(function (el) { el.checked = el.value === jenis; });
    applyModeLayers();
    renderLegend();
  }
  function modeAllowsSatellite() { return activeMode === "persebaran" || activeMode === "administrasi"; }
  function syncBasemapMode() {
    if (!modeAllowsSatellite()) gantiBasemap("standar");
    if (modePanelBody) {
      modePanelBody.querySelector("#sigapBasemapOptions").hidden = !modeAllowsSatellite();
      modePanelBody.querySelector("#sigapBasemapFixed").hidden = modeAllowsSatellite();
    }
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
  #sigapBasemapOptions[hidden], #sigapBasemapFixed[hidden] { display: none !important; }
  .road-network-pane path:not(.road-name-guide) {
    filter: none !important;
  }
  .road-name-label {
    fill: #4b5563;
    font-family: "Plus Jakarta Sans", "Segoe UI", sans-serif;
    font-weight: 500;
    paint-order: stroke;
    stroke: rgba(255,255,255,.97);
    stroke-linejoin: round;
    stroke-width: 3px;
    pointer-events: none;
  }
  .road-name-guide {
    fill: none;
    stroke: none;
    pointer-events: none;
  }

  /* sembunyikan kontrol bawaan qgis2web di sisi kiri (sudah digantikan panel) */
  .leaflet-top.leaflet-left, .leaflet-bottom.leaflet-left { display: none !important; }
  .leaflet-top.leaflet-right { top: 48px; }

  /* ---------- panel kaca kiri ---------- */
  #identityPanel { position: fixed; top: 16px; left: 16px; width: 380px; max-width: calc(100vw - 32px);
    box-sizing: border-box; background: rgba(255,255,255,.94); border: 1px solid rgba(255,255,255,.75);
    border-radius: 18px; box-shadow: 0 8px 24px rgba(15,41,46,.12);
    z-index: 1100; }
  #panel { position: fixed; top: 126px; left: 16px; bottom: 16px; width: 380px; max-width: calc(100vw - 32px);
    box-sizing: border-box;
    background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    border-radius: 18px; box-shadow: 0 10px 28px rgba(15,41,46,.12); border: 1px solid rgba(255,255,255,.7);
    z-index: 1100; display: flex; flex-direction: column; overflow: hidden; }
  .view-switch { display: flex; gap: 3px; margin: 0 18px 12px; padding: 3px;
    border-radius: 11px; background: #EEF2F3; }
  .view-switch a, .view-switch span { flex: 1; display: flex; align-items: center; justify-content: center;
    min-height: 32px; border-radius: 8px; color: #64748b; font-size: 12px; font-weight: 700;
    text-decoration: none; }
  .view-switch [aria-current="page"] { background: ${C.dark}; color: #fff;
    box-shadow: 0 1px 3px rgba(15,41,46,.2); }
  .view-switch a:hover { background: #fff; color: ${C.dark}; }
  .p-head { display: flex; align-items: center; gap: 12px; padding: 14px 18px; }
  .logo { width: 42px; height: 42px; border-radius: 13px; color: #fff; flex-shrink: 0;
    background: linear-gradient(135deg, ${C.dark}, ${C.acc});
    display: flex; align-items: center; justify-content: center; }
  .p-head h1 { margin: 0; font-size: 17px; font-weight: 800; letter-spacing: -.01em; line-height: 1.2; }
  .p-head p { margin: 2px 0 0; font-size: 12px; color: #64748b; font-weight: 500; }
  #pBody { flex: 1; overflow-y: auto; padding: 0 18px 18px; }
  #pBody::-webkit-scrollbar { width: 8px; }
  #pBody::-webkit-scrollbar-thumb { background: rgba(15,41,46,.18); border-radius: 8px; }

  .cari { position: relative; margin-bottom: 12px; }
  .cari svg { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: #94a3b8; }
  .cari input { width: 100%; box-sizing: border-box; padding: 11px 14px 11px 38px; border: 1px solid transparent;
    background: #EEF2F3; border-radius: 14px; font-size: 13px; color: ${C.dark}; outline: none;
    transition: all .15s; }
  .cari input:focus { background: #fff; border-color: ${C.acc}; box-shadow: 0 0 0 3px rgba(5,150,105,.15); }
  .lbl { font-size: 10.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase;
    color: #94a3b8; margin: 12px 0 6px 2px; }
  .seg { display: flex; gap: 2px; background: #E7EDEE; border-radius: 12px; padding: 3px; margin-bottom: 10px; }
  .seg button { flex: 1; border: 0; background: transparent; font-size: 12px; font-weight: 600; color: #64748b;
    padding: 7px 4px; border-radius: 9px; cursor: pointer; transition: all .18s; }
  .seg button.aktif { background: #fff; color: ${C.dark}; box-shadow: 0 1px 3px rgba(15,41,46,.15); }
  .sel { position: relative; margin-bottom: 8px; }
  .sel > svg { position: absolute; left: 13px; top: 50%; transform: translateY(-50%); color: ${C.acc}; pointer-events: none; }
  .sel select { width: 100%; box-sizing: border-box; appearance: none; -webkit-appearance: none;
    padding: 11px 36px 11px 38px; border: 1px solid transparent; background-color: #EEF2F3; border-radius: 14px;
    font-size: 13px; font-weight: 600; color: ${C.dark}; cursor: pointer; outline: none;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2364748b' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
    background-repeat: no-repeat; background-position: right 12px center; transition: all .15s; }
  .sel select:focus { background-color: #fff; border-color: ${C.acc}; box-shadow: 0 0 0 3px rgba(5,150,105,.15); }

  .stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; margin: 14px 0; }
  .stat { min-width: 0; padding: 11px 8px 10px; border: 1px solid rgba(15,41,46,.06);
    border-radius: 12px; background: #fff; text-align: center; box-shadow: 0 1px 2px rgba(15,41,46,.04); }
  .stat b { display: block; font-size: 22px; font-weight: 800; line-height: 1; letter-spacing: -.02em; }
  .stat span { display: block; font-size: 10.5px; color: #64748b; font-weight: 700; margin-top: 5px; }
  .stat i { display: block; height: 3px; border-radius: 3px; margin-top: 8px; background: var(--c); }

  #btnTerdekat { width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px;
    border: 0; border-radius: 12px; padding: 12px; background: ${C.acc}; color: #fff;
    font-size: 13.5px; font-weight: 700; cursor: pointer; box-shadow: 0 6px 16px rgba(5,150,105,.28);
    transition: transform .15s, background .15s, box-shadow .15s; }
  #btnTerdekat .location-copy { display: grid; gap: 2px; text-align: left; }
  #btnTerdekat .location-copy small { color: rgba(255,255,255,.84); font-size: 10.5px; font-weight: 500; }
  #btnTerdekat:focus-visible { outline: 3px solid rgba(5,150,105,.3); outline-offset: 2px; }
  #btnTerdekat:hover { background: ${C.accHover}; transform: translateY(-1px); box-shadow: 0 10px 22px rgba(5,150,105,.35); }
  #btnTerdekat:active { transform: translateY(0); }
  #hasilTerdekat { margin-top: 10px; font-size: 12px; color: #475569; }
  #hasilTerdekat .stack { display: flex; flex-direction: column; gap: 10px; }
  .judul-hasil { display: flex; justify-content: space-between; align-items: baseline; font-weight: 700;
    color: ${C.dark}; margin-bottom: 8px; font-size: 12.5px; }
  .judul-hasil a { font-weight: 600; color: #94a3b8; text-decoration: none; }
  .judul-hasil a:hover { color: #dc2626; }
  .catatan { color: #b45309; margin-bottom: 8px; }

  .list-head { display: flex; justify-content: space-between; align-items: baseline;
    margin: 16px 2px 10px; font-size: 12.5px; font-weight: 800; }
  .list-head span { color: #94a3b8; font-weight: 600; }
  #daftar { display: flex; flex-direction: column; gap: 10px; }
  .kosong { padding: 22px 10px; text-align: center; color: #94a3b8; font-size: 12.5px; }
  #facilitySidebar[hidden], #analysisSidebar[hidden] { display: none !important; }
  .analysis-title { margin: 4px 2px 3px; font-size: 15px; font-weight: 800; color: ${C.dark}; }
  .analysis-description { margin: 0 2px 14px; color: #64748b; font-size: 11.5px; line-height: 1.45; }
  .analysis-note { display: block; margin-top: 5px; color: #64748b; font-size: 10.5px; line-height: 1.4; }
  .analysis-select { margin-bottom: 14px; }
  .analysis-select label { display: block; margin: 0 0 6px 2px; color: #94a3b8;
    font-size: 10.5px; font-weight: 700; letter-spacing: .06em; text-transform: uppercase; }
  .analysis-select select { width: 100%; box-sizing: border-box; padding: 11px 12px; border: 1px solid transparent;
    border-radius: 14px; background: #EEF2F3; color: ${C.dark}; font-size: 13px; font-weight: 600; outline: none; }
  .analysis-select select:focus { background: #fff; border-color: ${C.acc}; box-shadow: 0 0 0 3px rgba(5,150,105,.15); }
  .analysis-metrics { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin: 12px 0 18px; }
  .analysis-metrics.is-reach { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .analysis-metric { min-width: 0; padding: 12px; border: 1px solid rgba(15,41,46,.06);
    border-radius: 14px; background: #fff; box-shadow: 0 1px 2px rgba(15,41,46,.04); }
  .analysis-metric span { display: block; color: #64748b; font-size: 10.5px; font-weight: 600; line-height: 1.35; }
  .analysis-metric strong { display: block; margin-top: 6px; color: ${C.dark}; font-size: 17px;
    font-weight: 800; line-height: 1.15; overflow-wrap: anywhere; }
  .analysis-metric small { display: block; margin-top: 3px; color: #94a3b8; font-size: 10px; }
  .analysis-metric.is-out strong { color: #b45309; }
  .analysis-metric.is-percent strong { color: ${C.accHover}; font-size: 22px; }
  .analysis-list-title { display: block;
    margin: 18px 2px 9px; font-size: 12.5px; font-weight: 800; }
  .analysis-list-title span { display: block; margin-top: 4px; color: #94a3b8; font-size: 11px; font-weight: 600; }
  .analysis-list { display: flex; flex-direction: column; gap: 8px; }
  .analysis-item { width: 100%; display: flex; align-items: center; gap: 10px; padding: 11px;
    border: 1px solid rgba(15,41,46,.06); border-radius: 13px; background: #fff; color: ${C.dark};
    text-align: left; cursor: pointer; box-shadow: 0 1px 2px rgba(15,41,46,.04);
    transition: transform .15s, box-shadow .15s; }
  .analysis-item:hover { transform: translateY(-1px); box-shadow: 0 8px 18px rgba(15,41,46,.09); }
  .analysis-rank { display: inline-flex; align-items: center; justify-content: center; flex: 0 0 27px;
    height: 27px; border-radius: 9px; background: #ECFDF5; color: ${C.accHover}; font-size: 12px; font-weight: 800; }
  .analysis-item-main { flex: 1; min-width: 0; }
  .analysis-item-main strong { display: block; font-size: 12.5px; font-weight: 700; line-height: 1.3; }
  .analysis-item-main small { display: block; margin-top: 4px; color: #64748b; font-size: 10.5px; line-height: 1.35; }
  .analysis-percent { flex: 0 0 auto; color: #b45309; font-size: 12px; font-weight: 800; }

  /* ---------- kartu ---------- */
  .item { background: #fff; border-radius: 12px; padding: 11px 12px 10px; cursor: pointer;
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
  .sheet-handle { display: none; }
  .item .detail-pill { display: none; }
  .detail-pill { border: 1px solid rgba(15,41,46,.14); border-radius: 999px;
    padding: 5px 10px; background: #fff; color: ${C.dark}; font-size: 11.5px;
    font-weight: 700; cursor: pointer; }
  .detail-pill:hover { background: #F1F5F5; }
  .mobile-location-button { display: none; }

  /* ---------- marker dan cluster ---------- */
  .pin-wrap { background: none; border: none; }
  .pin { display: block; overflow: visible; }
  .legend-pin { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
  .cluster-wrap { background: none; border: none; }
  .cluster-count { width: 100%; height: 100%; box-sizing: border-box; display: flex; align-items: center;
    justify-content: center; border: 3px solid #fff; border-radius: 50%; background: ${C.dark}; color: #fff;
    box-shadow: 0 2px 8px rgba(15,41,46,.35); font-size: 13px; font-weight: 800; }
  .sorot .pin { filter: drop-shadow(0 0 4px ${C.acc}); }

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
  .mode-control { width: 318px; max-width: calc(100vw - 24px); overflow: hidden;
    box-sizing: border-box;
    border: 1px solid rgba(255,255,255,.75); border-radius: 16px; background: rgba(255,255,255,.94);
    -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    box-shadow: 0 10px 28px rgba(15,41,46,.16); color: ${C.dark}; }
  .leaflet-top.leaflet-right { top: 108px; z-index: 1001; }
  .leaflet-top.leaflet-right .leaflet-control { margin-bottom: 8px; }
  .css_Bataswilayah_2,.css_BatasKecamatan_3 { display:none !important; }
  .aksara-admin-name { background:transparent; border:0; pointer-events:none!important; }
  .aksara-admin-name span { position:absolute; transform:translate(-50%,-50%); white-space:nowrap; color:#111; font-family:Arial,sans-serif; text-shadow:1px 0 #fff,-1px 0 #fff,0 1px #fff,0 -1px #fff,1px 1px #fff,-1px -1px #fff; }
  .aksara-admin-name.county span { font-size:13px; font-weight:800; }
  .aksara-admin-name.district span { font-size:11px; font-weight:600; }
  .map-mode-keterjangkauan .css_Bataswilayah_2 { display: none !important; }
  .map-mode-keterjangkauan .css_BatasKecamatan_3 { display: none !important; }
  .css_Persenluarjangkauanperkabupatenkota_0, .css_Persenluarjangkauanperkecamatan_1 { text-align:center; line-height:1.12; pointer-events:none !important; background:transparent !important; border:0 !important; box-shadow:none !important; text-shadow:none !important; -webkit-text-stroke:0 !important; }
 .css_Persenluarjangkauanperkabupatenkota_0 > div,
.css_Persenluarjangkauanperkecamatan_1 > div {
  font-family: Arial, sans-serif !important;
  font-size: var(--area-label-size,16px) !important;
  font-weight: 900 !important;
  color: #15151a;
  -webkit-text-stroke: 0 !important;
  text-shadow:
    0 0 2px #fff,
    1px 0 0 #fff, -1px 0 0 #fff,
    0 1px 0 #fff, 0 -1px 0 #fff,
    1px 1px 0 #fff, -1px 1px 0 #fff,
    1px -1px 0 #fff, -1px -1px 0 #fff !important;
}
  .css_Persenluarjangkauanperkabupatenkota_0 > div.dark-area,
.css_Persenluarjangkauanperkecamatan_1 > div.dark-area {
  color: #fff !important;
  text-shadow:
    0 0 2px #4a1833,
    1px 0 0 #4a1833, -1px 0 0 #4a1833,
    0 1px 0 #4a1833, 0 -1px 0 #4a1833,
    1px 1px 0 #4a1833, -1px 1px 0 #4a1833,
    1px -1px 0 #4a1833, -1px -1px 0 #4a1833 !important;
}
  .css_Bataswilayah_2, .css_BatasKecamatan_3 { pointer-events:none !important; }
  .css_Bataswilayah_2 > div,
.css_BatasKecamatan_3 > div {
  color: #111827 !important;
  font-weight: 900 !important;
  font-size: var(--area-label-size,16px) !important;
  -webkit-text-stroke: 0 !important;
  text-shadow:
    0 0 2px #fff,
    1px 0 0 #fff, -1px 0 0 #fff,
    0 1px 0 #fff, 0 -1px 0 #fff,
    1px 1px 0 #fff, -1px 1px 0 #fff,
    1px -1px 0 #fff, -1px -1px 0 #fff !important;
}
  .map-kecamatan-labels-hidden .css_BatasKecamatan_3 { display:none !important; }
  .analysis-label-name,.analysis-label-percent { white-space:nowrap; display:block; font-weight:900; }
  .mode-trigger { width: 100%; display: flex; align-items: center; gap: 10px; padding: 12px 14px;
    border: 0; background: transparent; color: ${C.dark}; font-size: 13px; font-weight: 800;
    text-align: left; cursor: pointer; }
  .mode-trigger > span:nth-child(2) { flex: 1; }
  .mode-trigger svg:first-child { color: ${C.acc}; }
  .mode-chevron { color: #64748b; transition: transform .18s; }
  .mode-control.terbuka .mode-chevron { transform: rotate(180deg); }
  .mode-body { display: none; max-height: min(38vh, 300px); overflow-y: auto; padding: 0 12px 13px; }
  .mode-control.terbuka .mode-body { display: block; }
  .mode-section-title { margin: 4px 2px 6px; color: #64748b; font-size: 10px;
    font-weight: 800; letter-spacing: .07em; text-transform: uppercase; }
  .mode-option { display: flex; align-items: flex-start; gap: 9px; padding: 8px;
    border-radius: 11px; cursor: pointer; }
  .mode-option:hover, .mode-support label:hover { background: #F1F5F5; }
  .mode-option input, .mode-support input { flex: 0 0 auto; width: 16px; height: 16px;
    margin: 2px 0 0; accent-color: ${C.acc}; cursor: pointer; }
  .mode-option strong { display: block; font-size: 12px; line-height: 1.35; }
  .mode-option small { display: block; margin-top: 2px; color: #64748b; font-size: 10px; line-height: 1.35; }
  .mode-divider { height: 1px; margin: 8px 2px 10px; background: #E2E8F0; }
  .mode-support { display: grid; gap: 2px; }
  .mode-support label { display: flex; align-items: center; gap: 9px; padding: 7px 8px;
    border-radius: 10px; color: #334155; font-size: 11.5px; font-weight: 600; cursor: pointer; }
  .mode-base { display: flex; align-items: center; gap: 8px; margin: 9px 2px 0;
    padding: 8px; border-radius: 10px; background: #F1F5F5; color: #334155;
    font-size: 11.5px; font-weight: 700; }
  .mode-base-check { display: inline-flex; align-items: center; justify-content: center;
    width: 17px; height: 17px; border-radius: 50%; background: #DCFCE7; color: #15803D; font-size: 11px; }
  .mode-base small { margin-left: auto; color: #64748b; font-size: 10px; font-weight: 500; }
  .mode-foot { margin: 9px 3px 0; color: #64748b; font-size: 10px; line-height: 1.4; }
  .leaflet-bar { border: none !important; border-radius: 14px !important; overflow: hidden;
    box-shadow: 0 8px 24px rgba(0,0,0,.12) !important; }
  .leaflet-bar a { background: rgba(255,255,255,.95); color: ${C.dark}; width: 38px; height: 38px;
    line-height: 38px; font-size: 19px; border-bottom: 1px solid rgba(15,41,46,.08); }
  .leaflet-bar a:hover { background: #fff; color: ${C.acc}; }
  .reset-view-control { position: fixed; top: 62px; right: 60px; z-index: 1200; }
  .reset-view-control a { display: flex !important; align-items: center; justify-content: center;
    width: 36px !important; height: 36px !important; line-height: 36px !important;
    border: 0; border-radius: 14px; background: rgba(255,255,255,.95);
    color: ${C.acc}; font-size: 15px; box-shadow: 0 8px 24px rgba(15,41,46,.12); }
  .legenda { background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
    border-radius: 14px; box-shadow: 0 8px 24px rgba(15,41,46,.12); font-size: 11.5px; color: ${C.dark};
    width: 318px; max-width: calc(100vw - 24px); box-sizing: border-box; overflow: hidden; }
  .leg-head { display: flex; justify-content: space-between; align-items: center; gap: 14px;
    padding: 9px 12px; cursor: pointer; font-weight: 800; font-size: 12px; user-select: none; }
  .leg-head svg { transition: transform .2s; color: #64748b; }
  .legenda.tutup .leg-head svg { transform: rotate(180deg); }
  .leg-body { padding: 0 12px 11px; display: grid; gap: 7px; max-height: min(26vh, 220px); overflow-y: auto; }
  .legenda.tutup .leg-body { display: none; }
  .leg-row { display: flex; align-items: center; gap: 9px; font-weight: 500; color: #334155; }
  .leg-row .pin { flex-shrink: 0; }
  .leg-row .leg-swatch { width: 16px; height: 16px; object-fit: contain; flex: 0 0 16px; }
  .leg-section-title { margin: 2px 0 -2px; font-size: 10px; font-weight: 800; color: #64748b;
    letter-spacing: .05em; text-transform: uppercase; }
  .leg-note { margin: -2px 0 1px; color: #64748b; font-size: 10px; line-height: 1.35; }
  .leg-empty { color: #64748b; font-size: 11px; }
  .leg-sep { height: 1px; background: #E2E8F0; }
  .dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
  .info-ctl { position: fixed; top: 62px; right: 16px; z-index: 1200; }
  .info-btn { width: 36px; height: 36px; line-height: 36px; text-align: center; background: rgba(255,255,255,.95);
    border-radius: 14px; box-shadow: 0 8px 24px rgba(15,41,46,.12); font-weight: 700;
    font-family: Georgia, serif; font-style: italic; color: ${C.acc}; cursor: pointer; }
  .info-box { display: none; position: absolute; top: 0; right: 44px; width: 210px; background: rgba(255,255,255,.96);
    padding: 10px 12px; border-radius: 14px; font-size: 12px; color: #334155; line-height: 1.45;
    box-shadow: 0 8px 24px rgba(0,0,0,.14); }
  .info-box.buka { display: block; }

  @media (max-width: 760px) {
    #map { height: 100dvh !important; }
    #identityPanel { top: 68px; left: 8px; right: 104px; width: auto; max-width: none;
      border-radius: 14px; }
    #panel { --sheet-height: 40vh; top: auto; left: 8px; right: 8px;
      bottom: max(8px, env(safe-area-inset-bottom, 0px)); width: auto; max-width: none;
      height: clamp(250px, 40dvh, 320px); border-radius: 18px 18px 14px 14px;
      transition: height .22s ease; }
    #panel[data-sheet-state="half"] { --sheet-height: 62vh; height: 62dvh; }
    #panel[data-sheet-state="full"] { --sheet-height: 88vh; height: 88dvh; }
    .p-head { gap: 9px; padding: 9px 14px; }
    .logo { width: 36px; height: 36px; border-radius: 11px; }
    .p-head h1 { font-size: 14px; }
    .p-head p { font-size: 10.5px; }
    .sheet-handle { display: flex; width: 48px; height: 20px; align-items: center; justify-content: center;
      margin: 0 auto 2px; padding: 0; border: 0; background: transparent; cursor: grab; touch-action: none; }
    .sheet-handle span { width: 38px; height: 4px; border-radius: 99px; background: #94a3b8; }
    .view-switch { margin: 0 14px 7px; }
    .view-switch a, .view-switch span { min-height: 30px; }
    #pBody { padding: 0 14px 12px; }
    #panel[data-sheet-state="compact"] #pBody { overflow: hidden; }
    #panel[data-sheet-state="compact"] #facilitySidebar > label[for="cari"],
    #panel[data-sheet-state="compact"] #btnTerdekat,
    #panel[data-sheet-state="compact"] #facilitySidebar > .lbl:not([for="cari"]),
    #panel[data-sheet-state="compact"] #grupJenis,
    #panel[data-sheet-state="compact"] #grupStatus,
    #panel[data-sheet-state="compact"] .sel,
    #panel[data-sheet-state="compact"] #statsBox,
    #panel[data-sheet-state="compact"] .list-head,
    #panel[data-sheet-state="compact"] #daftar { display: none; }
    #panel[data-sheet-state="compact"] #hasilTerdekat { margin-top: 1px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .judul-hasil { margin: 0 2px 5px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .item { padding: 4px 8px; border-radius: 9px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .stack { gap: 3px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .item .nm { overflow: hidden; font-size: 11.5px;
      text-overflow: ellipsis; white-space: nowrap; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .item .meta,
    #panel[data-sheet-state="compact"] #hasilTerdekat .item .r3 { display: none; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .catatan { margin: 0 0 4px; font-size: 10px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .center-note { display: none; }
    .mobile-location-button { display: inline-flex; min-height: 30px; align-items: center; gap: 5px;
      padding: 5px 9px; border: 0; border-radius: 999px; background: #ECFDF5;
      color: ${C.accHover}; font-size: 10.5px; font-weight: 800; cursor: pointer; }
    .mobile-location-button svg { width: 13px; height: 13px; }
    .item .detail-pill { display: inline-flex; align-items: center; }
    .cari { position: fixed; z-index: 2000; top: max(10px, env(safe-area-inset-top)); left: 12px; right: 12px;
      margin: 0; pointer-events: auto; }
    .cari input { min-height: 48px; padding-left: 42px; border-color: rgba(15,41,46,.08);
      background: rgba(255,255,255,.97); box-shadow: 0 8px 24px rgba(15,41,46,.16); font-size: 14px;
      pointer-events: auto; touch-action: manipulation; }
    #pillWaktu { top: 68px; left: 12px; right: auto; font-size: 10px; padding: 5px 8px; }
    .reset-view-control { top: calc(68px + env(safe-area-inset-top, 0px)); right: 60px; }
    .info-ctl { top: calc(68px + env(safe-area-inset-top, 0px)); right: 16px; }
    .leaflet-top.leaflet-right { top: calc(132px + env(safe-area-inset-top, 0px)); }
    .leaflet-bottom.leaflet-right {
      margin-bottom: calc(var(--sheet-height, clamp(250px, 40dvh, 320px)) + 12px + env(safe-area-inset-bottom, 0px));
    }
    .mode-control { width: calc(100vw - 24px); }
    .mode-control.terbuka { display: flex; flex-direction: column; min-height: 0;
      max-height: calc(100dvh - var(--sheet-height, clamp(250px, 40dvh, 320px)) -
        144px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)); }
    .mode-control.terbuka .mode-body {
      min-height: 0; max-height: min(58dvh, calc(100dvh - var(--sheet-height, clamp(250px, 40dvh, 320px)) -
        196px - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px)));
      overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
      touch-action: pan-y; pointer-events: auto;
    }
    .legenda { width: calc(100vw - 24px); }
    .leg-body { max-height: 22vh; }
    .leaflet-popup-content { max-width: min(290px, calc(100vw - 54px)); }
    .pop { min-width: 0; font-size: 13px; }
    .pop td { padding-top: 5px; padding-bottom: 5px; }
  }
  @media (max-width: 760px) and (max-height: 520px) {
    #panel { height: 43vh; }
    #panel[data-sheet-state="compact"] { --sheet-height: min(240px, 50vh); height: min(240px, 50vh); }
    #panel[data-sheet-state="half"] { height: 68vh; }
    #panel[data-sheet-state="full"] { height: 91vh; }
    .p-head { gap: 7px; padding: 5px 12px 3px; }
    .logo { width: 30px; height: 30px; }
    .sheet-handle { height: 14px; margin-bottom: 0; }
    .view-switch { margin-bottom: 3px; }
    .view-switch a, .view-switch span { min-height: 26px; }
    #pBody { padding-bottom: 6px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .item { padding-top: 2px; padding-bottom: 2px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .stack { gap: 1px; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .item .nm { font-size: 10px; line-height: 1.1; }
    #panel[data-sheet-state="compact"] #hasilTerdekat .item .kode { padding: 1px 4px; font-size: 9px; }
    .cari { top: 6px; }
    #pillWaktu { display: none; }
  }
  `;
  document.head.appendChild(css);

  // ---------- 3. ELEMEN HALAMAN ----------
  var elPill = document.createElement("div");
  elPill.id = "pillWaktu";
  elPill.innerHTML = ikon(ICON.jam, 14) + '<span id="jam"></span>';
  document.body.appendChild(elPill);

  var elPanel = document.createElement("div");
  var elIdentityPanel = document.createElement("div");
  elIdentityPanel.id = "identityPanel";
  elIdentityPanel.innerHTML =
    '<div class="p-head">' +
      '<div class="logo" style="background:#ffffff !important;box-shadow:none;border:0;padding:0;"><img src="../logo-aksara.png" alt="Logo AKSARA Bakula" style="width:100%;height:100%;object-fit:contain;"></div>' +
      '<div><h1>AKSARA Bakula</h1><p>WebGIS SPBU &amp; Pertashop · Banjar Bakula</p></div>' +
    '</div>';
  document.body.appendChild(elIdentityPanel);

  elPanel.id = "panel";
  elPanel.innerHTML =
    '<button class="sheet-handle" id="sheetHandle" type="button" aria-label="Perluas panel lokasi" aria-expanded="false"><span></span></button>' +
    '<nav class="view-switch" aria-label="Pilih tampilan peta">' +
'<span aria-current="page">2D</span><a href="../3d/peta3d.html">3D</a>' +
'<a class="nav-beranda" href="../index.html" title="Kembali ke halaman utama" aria-label="Kembali ke halaman utama">' +
'<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
'<path d="M3 10l9-7 9 7v10h-6v-6H9v6H3z"/></svg> Beranda</a>' +
    '</nav>' +
    '<div id="pBody">' +
        '<div id="facilitySidebar">' +
      '<label class="lbl" for="cari">Cari SPBU atau Pertashop</label>' +
      '<div class="cari">' + ikon(ICON.cari, 16) +
        '<input id="cari" type="search" aria-label="Cari SPBU atau Pertashop" ' +
          'placeholder="Nama, alamat, kode, atau kecamatan..." autocomplete="off"></div>' +
      '<button id="btnTerdekat">' + ikon(ICON.nav, 17) +
        '<span class="location-copy"><strong>Gunakan Lokasi Saya</strong>' +
        '<small>Lihat lokasi terdekat sesuai filter</small></span></button>' +
      '<div id="hasilTerdekat" aria-live="polite"></div>' +
      '<div class="lbl">Jenis lokasi</div>' +
      '<div class="seg" id="grupJenis">' +
        '<button class="seg-btn aktif" data-v="semua">Semua</button>' +
        '<button class="seg-btn" data-v="spbu">SPBU</button>' +
        '<button class="seg-btn" data-v="pertashop">Pertashop</button>' +
      '</div>' +
      '<div class="lbl">Status buka</div>' +
      '<div class="seg" id="grupStatus">' +
        '<button class="seg-btn aktif" data-v="semua">Semua</button>' +
        '<button class="seg-btn" data-v="buka">Buka</button>' +
        '<button class="seg-btn" data-v="tutup">Tutup</button>' +
        '<button class="seg-btn" data-v="24jam">24 jam</button>' +
      '</div>' +
      '<div class="sel">' + ikon(ICON.pin, 16) +
        '<select id="pilihDaerah"><option value="">Semua daerah</option></select></div>' +
        '<div id="statsBox"></div>' +
      '<div class="list-head">Daftar lokasi <span id="jmlDaftar"></span></div>' +
      '<div id="daftar"></div>' +
      '</div>' +
      '<div id="analysisSidebar" hidden></div>' +
    '</div>';
  document.body.appendChild(elPanel);

  var sheetHandle = document.getElementById("sheetHandle");
  var sheetState = "closed";
  var closeSheetButton = document.createElement("button");
  closeSheetButton.type = "button";
  closeSheetButton.id = "sigapCloseSheet";
  closeSheetButton.setAttribute("aria-label", "Tutup panel bawah");
  closeSheetButton.title = "Tutup panel bawah";
  closeSheetButton.textContent = "×";
  elPanel.insertBefore(closeSheetButton, sheetHandle.nextSibling);
  var openSheetButton = document.createElement("button");
  openSheetButton.type = "button";
  openSheetButton.id = "sigapOpenSheet";
  openSheetButton.setAttribute("aria-controls", "panel");
  openSheetButton.setAttribute("aria-expanded", "false");
  openSheetButton.hidden = true;
  openSheetButton.textContent = "⌃ Buka panel informasi";
  document.body.appendChild(openSheetButton);
  closeSheetButton.addEventListener("click", function () { setSheetState("closed"); openSheetButton.focus({preventScroll:true}); });
  openSheetButton.addEventListener("click", function () { setSheetState("half"); sheetHandle.focus({preventScroll:true}); });
  var sheetPointerStart = null;
  var ignoreHandleClick = false;
  var modePanelOpen = false;
  var sheetStateBeforeMode = null;
  function setSheetState(state) {
    if (window.innerWidth > 760) return;
    if (modePanelOpen && state !== "compact") return;
    if (["closed", "compact", "half", "full"].indexOf(state) === -1) return;
    sheetState = state;
    elPanel.setAttribute("data-sheet-state", state);
    openSheetButton.hidden = state !== "closed";
    openSheetButton.textContent = document.body.classList.contains("sigap-facilities") ? "⌃ Buka daftar lokasi" : "⌃ Buka panel analisis";
    sheetHandle.setAttribute("aria-expanded", state !== "compact" ? "true" : "false");
    sheetHandle.setAttribute("aria-label", state === "full" ? "Ciutkan panel lokasi" : "Perluas panel lokasi");
    var shortViewport = window.innerHeight <= 520;
    var sheetHeights = {
      closed: "0px",
      compact: "clamp(180px, 31dvh, 260px)",
      half: "52dvh",
      full: "78dvh"
    };
    document.documentElement.style.setProperty("--sheet-height", sheetHeights[state]);
    window.setTimeout(function () { map.invalidateSize({ pan: false }); }, 240);
  }
  function siklusSheet() {
    setSheetState(sheetState === "closed" ? "compact" : sheetState === "compact" ? "half" : sheetState === "half" ? "full" : "compact");
  }
  sheetHandle.addEventListener("pointerdown", function (event) {
    sheetPointerStart = event.clientY;
    sheetHandle.setPointerCapture(event.pointerId);
  });
  sheetHandle.addEventListener("pointerup", function (event) {
    if (sheetPointerStart === null) return;
    var delta = event.clientY - sheetPointerStart;
    sheetPointerStart = null;
    if (Math.abs(delta) < 28) return;
    ignoreHandleClick = true;
    window.setTimeout(function () { ignoreHandleClick = false; }, 250);
    if (delta < 0) setSheetState(sheetState === "compact" ? "half" : "full");
    else setSheetState(sheetState === "full" ? "half" : sheetState === "half" ? "compact" : "closed");
  });
  sheetHandle.addEventListener("pointercancel", function () { sheetPointerStart = null; });
  sheetHandle.addEventListener("click", function (event) {
    if (ignoreHandleClick) {
      event.preventDefault();
      return;
    }
    siklusSheet();
  });
  if (window.innerWidth <= 760) setSheetState("closed");
  var mobileSearch = elPanel.querySelector(".cari");
  var searchLabel = elPanel.querySelector('label[for="cari"]');
  var facilitySidebarForSearch = elPanel.querySelector("#facilitySidebar");
  function tempatkanPencarian() {
    if (window.innerWidth <= 760) {
      if (mobileSearch.parentElement !== document.body) document.body.appendChild(mobileSearch);
    } else if (mobileSearch.parentElement !== facilitySidebarForSearch) {
      facilitySidebarForSearch.insertBefore(mobileSearch, searchLabel.nextSibling);
    }
  }
  tempatkanPencarian();
  window.addEventListener("resize", function () {
    tempatkanPencarian();
    if (window.innerWidth > 760) {
      elPanel.removeAttribute("data-sheet-state");
      openSheetButton.hidden = true;
      document.documentElement.style.removeProperty("--sheet-height");
      if (modePanelOpen) {
        modePanelOpen = false;
        sheetStateBeforeMode = null;
      }
      if (lokasiDariTengah && !pesanErrorLokasi) {
        posisiAcuan = null;
        daftarTitik.forEach(function (t) { t.jarak = null; });
        document.getElementById("hasilTerdekat").innerHTML = "";
        renderDaftar();
      } else if (posisiAcuan) {
        renderHasilTerdekat();
      }
    } else {
      if (document.querySelector(".mode-control.terbuka")) {
        if (!modePanelOpen) sheetStateBeforeMode = sheetState;
        modePanelOpen = true;
      }
      setSheetState(modePanelOpen ? "compact" : sheetState);
      if (!posisiAcuan) {
        var titikAwal = fasilitasTerpilih ? fasilitasTerpilih.layer.getLatLng() : map.getCenter();
        hitungTerdekat(titikAwal, true, "", false, !!fasilitasTerpilih);
      }
      else renderHasilTerdekat();
    }
  });

  // ikon (i) pengganti teks instruksi layer
  var info = L.control({ position: "topright" });
  info.onAdd = function () {
    var d = L.DomUtil.create("div", "info-ctl");
    d.innerHTML = '<div class="info-btn" title="Info layer">i</div>' +
      '<div class="info-box">Pilih satu mode analisis, lalu aktifkan layer pendukung melalui menu Mode Tampilan Peta.</div>';
    L.DomEvent.disableClickPropagation(d);
    d.querySelector(".info-btn").addEventListener("click", function () {
      d.querySelector(".info-box").classList.toggle("buka");
    });
    return d;
  };
  info.addTo(map);

  // ---------- 4. FUNGSI WAKTU DAN STATUS ----------
  function teksJam() {
    var d = new Date(Date.now() + 8 * 3600 * 1000);
    var hari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
    var bulan = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return hari[d.getUTCDay()] + ", " + d.getUTCDate() + " " + bulan[d.getUTCMonth()] + " " +
           d.getUTCFullYear() + " \u00b7 " + p(d.getUTCHours()) + "." + p(d.getUTCMinutes()) + " WITA";
  }

  function ambilJam(p) {
    return window.BanjarOperationalStatus.getSchedule(p);
  }

  function infoJam(teks) {
    return window.BanjarOperationalStatus.calculate(teks);
  }

  function sedangBuka(t) {
    return t.status === "Buka";
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  // ---------- 5. DATA TITIK ----------
  var daftarTitik = [];
  var filter = { jenis: "semua", status: "semua", daerah: "", teks: "" };
  var posisiAcuan = null, posisiUser = null, markerUser = null, garisUser = null, mauCari = false;
  var lokasiDariTengah = true, lokasiDariFasilitasTerpilih = false, pesanErrorLokasi = "";
  var fasilitasTerpilih = null;
  var tautanMode3D = elPanel.querySelector(".view-switch a");
  var kunciFasilitasTerpilih = "webgis-banjar-bakula-selected-station";
  // AKSARA_FLOW_REVISION_1: kamera dan pilihan fasilitas tidak saling menimpa.
  // AKSARA_FLOW_REVISION_2
  var aksaraGpsUsed = false;
  var aksaraGpsEpoch = 0, aksaraModeEpoch = 0, aksaraPopupEpoch = 0;
  function aksaraReadView() {
    var raw = new URLSearchParams(window.location.search).get("aksaraView");
    if (!raw) return null;
    var v = raw.split(",").map(Number);
    if (v.length !== 3 || !v.every(Number.isFinite) || Math.abs(v[0]) > 85 || Math.abs(v[1]) > 180 || v[2] < 0 || v[2] > 30) return null;
    return {lat:v[0], lng:v[1], zoom:v[2]};
  }
  var aksaraIncomingView = aksaraReadView();
  function aksaraUpdate3dLink() {
    var c=map.getCenter(), u=new URL("../3d/peta3d.html", window.location.href);
    u.searchParams.set("aksaraView", [c.lat.toFixed(7),c.lng.toFixed(7),map.getZoom().toFixed(3)].join(","));
    // Pilihan fasilitas tetap dapat diteruskan ketika masih terlihat pada zoom detail.
    if (fasilitasTerpilih && map.getZoom() >= 14 && map.getBounds().contains(fasilitasTerpilih.layer.getLatLng())) {
      var p=fasilitasTerpilih.layer.getLatLng();
      u.searchParams.set("stationId",String(fasilitasTerpilih.p.id));
      u.searchParams.set("stationCode",fasilitasTerpilih.kode);
      u.searchParams.set("stationLat",p.lat.toFixed(7));
      u.searchParams.set("stationLng",p.lng.toFixed(7));
      u.searchParams.set("stationUpdatedAt",String(Date.now()));
    }
    tautanMode3D.href=u.href;
  }
  map.on("moveend zoomend",aksaraUpdate3dLink);
  tautanMode3D.addEventListener("click",function(){map.stop();aksaraUpdate3dLink();},true);
  aksaraUpdate3dLink();
  function aksaraOverview() {
    map.stop();
    var bounds = typeof initialBounds !== "undefined" ? initialBounds : layer_Bataswilayah_2.getBounds();
    // Gunakan cakupan administrasi penuh, bukan bounds titik fasilitas.
    // Fit administrative extent into the unobstructed map area, not behind panels.
    var size=map.getSize(), rect=map.getContainer().getBoundingClientRect();
    var left=24,right=24,top=28,bottom=28;
    if(window.innerWidth>760 && size.x>500){
      var lp=document.getElementById("panel");
      var rp=document.querySelector(".mode-control");
      if(lp && lp.getBoundingClientRect().width>0){
        var lr=lp.getBoundingClientRect();
        left=Math.max(left,Math.min(size.x*.32,lr.right-rect.left+24));
      }
      if(rp && rp.getBoundingClientRect().width>0){
        var rr=rp.getBoundingClientRect();
        right=Math.max(right,Math.min(size.x*.32,rect.right-rr.left+24));
      }
    }
    map.fitBounds(bounds,{animate:false,paddingTopLeft:[left,top],paddingBottomRight:[right,bottom]});
  }
  function aksaraSchedulePopup(t, delay) {
    var seq=++aksaraPopupEpoch, epoch=aksaraModeEpoch;
    window.setTimeout(function(){
      if(seq===aksaraPopupEpoch && epoch===aksaraModeEpoch && activeMode==="persebaran" && t && t.tampil!==false && map.hasLayer(layerSPBU)) bukaPopup(t);
    },delay);
  }
  function aksaraSyncGpsLayers() {
    var visible=typeof activeMode==="undefined" || activeMode==="persebaran";
    [markerUser,garisUser].forEach(function(l){if(!l)return;if(visible&&!map.hasLayer(l))map.addLayer(l);else if(!visible&&map.hasLayer(l))map.removeLayer(l);});
  }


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
    l.on("click", function () { pilihFasilitas(t); });
  });

  function bacaPilihanBersama() {
    try {
      var tersimpan = sessionStorage.getItem(kunciFasilitasTerpilih);
      if (!tersimpan) return null;
      var pilihan = JSON.parse(tersimpan);
      if (!pilihan || !pilihan.stationId || !pilihan.stationCode) return null;
      return pilihan;
    } catch (error) {
      console.warn("State lokasi terpilih tidak dapat dibaca dari session storage.", error);
      return null;
    }
  }

  function simpanPilihanBersama(t, diperbaruiPada) {
    var latlng = t.layer.getLatLng();
    var pilihanSebelumnya = bacaPilihanBersama();
    var pilihan = {
      stationId: String(t.p.id),
      stationCode: t.kode,
      stationLat: latlng.lat,
      stationLng: latlng.lng,
      updatedAt: diperbaruiPada || Math.max(
        Date.now(),
        (Number(pilihanSebelumnya && pilihanSebelumnya.updatedAt) || 0) + 1
      )
    };
    try {
      sessionStorage.setItem(kunciFasilitasTerpilih, JSON.stringify(pilihan));
    } catch (error) {
      console.warn("State lokasi terpilih tidak dapat disimpan ke session storage.", error);
    }
    return pilihan;
  }

  function perbaruiUrlPilihan(pilihan) {
    var params = new URLSearchParams(window.location.search);
    params.set("stationId", pilihan.stationId);
    params.set("stationCode", pilihan.stationCode);
    params.set("stationLat", pilihan.stationLat.toFixed(7));
    params.set("stationLng", pilihan.stationLng.toFixed(7));
    params.set("stationUpdatedAt", String(pilihan.updatedAt));
    try {
      window.history.replaceState(window.history.state, "", window.location.pathname + "?" +
        params.toString() + window.location.hash);
    } catch (error) {
      console.warn("URL state lokasi terpilih tidak dapat diperbarui.", error);
    }
    aksaraUpdate3dLink();
  }

  function pilihFasilitas(t, diperbaruiPada) {
    if (!t) return;
    fasilitasTerpilih = t;
    perbaruiUrlPilihan(simpanPilihanBersama(t, diperbaruiPada));
  }

  function temukanFasilitasDariUrl() {
    var params = new URLSearchParams(window.location.search);
    // Beranda / URL tanpa pilihan eksplisit tidak memakai pilihan sesi lama.
    if (!params.get("stationId") && !params.get("stationCode")) return null;
    var waktuUrl = Number(params.get("stationUpdatedAt")) || 0;
    var pilihanBersama = bacaPilihanBersama();
    var pakaiPilihanBersama = false;
    var id = pakaiPilihanBersama ? pilihanBersama.stationId : params.get("stationId");
    var kode = pakaiPilihanBersama ? pilihanBersama.stationCode : params.get("stationCode");
    var waktuPilihan = pakaiPilihanBersama
      ? Number(pilihanBersama.updatedAt)
      : (waktuUrl || Date.now());
    if (!id && !kode) return null;
    var fasilitas = daftarTitik.find(function (t) {
      return (!id || String(t.p.id) === id) && (!kode || t.kode === kode);
    }) || null;
    if (fasilitas) fasilitas.waktuPilihanBersama = waktuPilihan;
    return fasilitas;
  }

  var fasilitasDariUrl = temukanFasilitasDariUrl();
  if (fasilitasDariUrl) pilihFasilitas(fasilitasDariUrl, fasilitasDariUrl.waktuPilihanBersama);

  // ---------- 6. CLUSTER DAN TITIK ----------
  var grup = layerSPBU;
  if (typeof L.markerClusterGroup === "function") {
    grup = L.markerClusterGroup({
      maxClusterRadius: function (zoom) {
        if (zoom === 11) return 25;
        return Math.max(28, Math.min(70, 70 - Math.max(0, zoom - 8) * 7));
      },
      disableClusteringAtZoom: 12,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      animate: true,
      animateAddingMarkers: false,
      iconCreateFunction: function (cluster) {
        var jumlah = cluster.getChildCount();
        var ukuran = jumlah < 10 ? 28 : (jumlah < 50 ? 34 : 40);
        return L.divIcon({
          className: "cluster-wrap",
          html: '<div class="cluster-count">' + jumlah + '</div>',
          iconSize: [ukuran, ukuran]
        });
      }
    });
    layerSPBU.clearLayers();
    grup.addLayers(semuaMarker);
    layerSPBU.addLayer(grup);
  }

  function tambahMarker(arr) {
    arr.forEach(function (m) { grup.addLayer(m); });
  }
  function hapusMarker(arr) {
    arr.forEach(function (m) { grup.removeLayer(m); });
  }

  // ---------- 7. IKON, POPUP, KARTU ----------
  function ukuranMarker() {
    var zoom = map.getZoom();
    if (zoom >= 18) return [35, 48];
    if (zoom >= 16) return [31, 42];
    if (zoom >= 14) return [24, 33];
    if (zoom >= 12) return [18, 24];
    if (zoom <= 10) return [22, 28];
    if (zoom <= 11) return [25, 32];
    return [26, 32.5];
  }

  function buatIkon(jenis, warna, ukuran, idIkon) {
    var pertashop = jenis.toLowerCase().indexOf("pertashop") !== -1;
    ukuran = ukuran || 32;
    var lebar = typeof ukuran === "number" ? ukuran : ukuran[0];
    var tinggi = typeof ukuran === "number" ? ukuran * 44 / 32 : ukuran[1];
    idIkon = idIkon || "legend";
    var gambarIkon = pertashop
      ? '<svg x="8.97" y="6.69" width="13.5" height="13.5" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M5 9.2 9.2 5h5.5l2 3h2.1l2.2 3.1v8.2c0 .9-.7 1.7-1.7 1.7H5.7c-.9 0-1.7-.8-1.7-1.7v-9.2z" fill="' + warna + '"/>' +
        '<path d="M10.1 6.2h3.4l1.1 1.6H8.7z" fill="#fff"/>' +
        '<path d="m9.7 12.5 4.6 4.6m0-4.6-4.6 4.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>'
      : '<svg x="8.1" y="4.7" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">' +
        '<defs><mask id="' + idIkon + '" maskUnits="userSpaceOnUse" x="0" y="0" width="18" height="18" style="mask-type:alpha">' +
        '<image href="markers/SPBUdanPertashop_6.svg" width="18" height="18" preserveAspectRatio="xMidYMid meet"/>' +
        '</mask></defs><rect width="18" height="18" fill="' + warna + '" mask="url(#' + idIkon + ')"/></svg>';
    var svg = '<svg class="pin" width="' + lebar + '" height="' + tinggi + '" viewBox="0 0 32 44" aria-hidden="true">' +
      '<path d="M16 43S2 28.9 2 16a14 14 0 1 1 28 0c0 12.9-14 27-14 27Z" fill="' + warna +
      '" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="16" cy="14" r="8.5" fill="#fff"/>' +
      gambarIkon + '</svg>';
    return L.divIcon({
      className: "pin-wrap",
      html: svg,
      iconSize: [lebar, tinggi], iconAnchor: [lebar / 2, tinggi * 43 / 44], popupAnchor: [0, -tinggi + 3]
    });
  }

  function setIkon(t) {
    var warna = WARNA[t.status] || WARNA["Tidak ada data"];
    if (t.layer.setIcon) {
      t.layer.setIcon(buatIkon(t.jenis, warna, ukuranMarker(), "marker-" + t.idx));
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
      '<a class="rute-pill" target="_blank" rel="noopener noreferrer" href="' + linkRute(t) + '">\u2197 Rute</a>' +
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
        '<button class="detail-pill" type="button" aria-label="Buka detail ' + esc(t.nama) + '">Detail</button>' +
        '<a class="rute-pill" target="_blank" rel="noopener noreferrer" href="' + linkRute(t) + '">\u2197 Rute</a>' +
      '</div>' +
    '</div>';
  }

  // ---------- 8. FILTER DAN DAFTAR ----------
  function lolos(t) {
    if (filter.jenis !== "semua" && t.jenis.toLowerCase().indexOf(filter.jenis) === -1) return false;
    if (filter.status === "buka" && !sedangBuka(t)) return false;
    if (filter.status === "tutup" && t.status !== "Tutup" && t.status !== "Segera buka") return false;
    if (filter.status === "24jam" && !t.is24) return false;
    if (filter.daerah && t.kab !== filter.daerah) return false;
    if (filter.teks && t.teks.indexOf(filter.teks) === -1) return false;
    return true;
  }

  function terapkanFilter(tundaHasilTerdekat) {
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
    if (!tundaHasilTerdekat && posisiAcuan) renderHasilTerdekat();
  }

  function renderDaftar() {
    var el = document.getElementById("daftar");
    var sc = document.getElementById("pBody");
    var y = sc.scrollTop;
    var data = daftarTitik.filter(function (t) { return t.tampil; });
    data.sort(function (a, b) {
      if (posisiAcuan) return a.jarak - b.jarak;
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
    if (typeof activeMode !== "undefined" && activeMode === "jangkauan3km") {
      var totalJangkauan = typeof aggregateAnalysis === "function"
        ? aggregateAnalysis(analysisCounties || [])
        : null;
      if (totalJangkauan) {
        box.innerHTML = '<div class="analysis-metrics">' +
          '<div class="analysis-metric"><span>Total luas wilayah</span><strong>' +
            formatArea(totalJangkauan.Luas_km2) + '</strong></div>' +
          '<div class="analysis-metric"><span>Luas dalam jangkauan</span><strong>' +
            formatArea(totalJangkauan.Dalam_km2) + '</strong></div>' +
          '<div class="analysis-metric is-out"><span>Luas di luar jangkauan</span><strong>' +
            formatArea(totalJangkauan.Luar_km2) + '</strong></div>' +
          '<div class="analysis-metric is-percent"><span>Persentase di luar jangkauan</span><strong>' +
            formatPercent(totalJangkauan.Persen_Luar) + '</strong></div>' +
          '</div>';
        return;
      }
    }
    var hasil = daftarTitik.filter(lolos);
    var aktif = filter.jenis !== "semua" || filter.status !== "semua" ||
                filter.daerah !== "" || filter.teks !== "";
    var html = "";

    if (filter.status === "semua") {
      // tanpa filter, atau hanya filter jenis / daerah / pencarian
      var buka = 0, tutup = 0, kosong = 0;
      hasil.forEach(function (t) {
        if (sedangBuka(t)) buka++;
        else if (t.status === "Tutup" || t.status === "Segera buka") tutup++;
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
    if (window.innerWidth <= 760) setSheetState("closed");
    var pusat = map.project(ll, z);
    if (window.innerWidth > 760) pusat = pusat.subtract([190, 0]);
    else pusat = pusat.add([0, -40]);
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
    if(typeof activeMode!=="undefined" && activeMode!=="persebaran") return;
    t.layer.openPopup();
  }

  function klikItem(e) {
    if (e.target.closest("a")) return;   // biarkan tombol Rute jalan sendiri
    var el = e.target.closest(".item");
    if (!el) return;
    var t = daftarTitik[parseInt(el.getAttribute("data-i"))];
    pilihFasilitas(t);
    terbang(t.layer.getLatLng(), 16);
    aksaraSchedulePopup(t,900);
  }

  function sorot(e, nyala) {
    var el = e.target.closest ? e.target.closest(".item") : null;
    if (!el) return;
    var t = daftarTitik[parseInt(el.getAttribute("data-i"))];
    var target = t.layer;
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
    if (e.target.closest("[data-location]")) {
      mintaLokasi();
      return;
    }
    klikItem(e);
  });

  // pencarian, segmented filter, dropdown daerah
  document.getElementById("cari").addEventListener("input", function () {
    filter.teks = this.value.toLowerCase().trim();
    if (window.innerWidth <= 760 && sheetState === "closed") setSheetState("half");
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
  function pesanKesalahanGeolokasi(error) {
    if (window.isSecureContext === false) {
      return "Browser memerlukan koneksi aman (HTTPS) untuk mengakses GPS. Buka situs melalui HTTPS, lalu coba lagi.";
    }
    if (!navigator.geolocation) {
      return "Fitur lokasi tidak tersedia di browser ini. Izinkan akses lokasi atau pilih pusat peta sebagai acuan.";
    }
    if (error && error.code === 1) {
      return "Izin lokasi ditolak. Aktifkan izin lokasi untuk situs ini di pengaturan browser, lalu coba lagi.";
    }
    if (error && error.code === 2) {
      return "Lokasi tidak tersedia. Periksa GPS dan koneksi perangkat, lalu coba lagi.";
    }
    if (error && error.code === 3) {
      return "Pencarian lokasi melewati batas waktu. Coba lagi di area dengan sinyal GPS lebih baik.";
    }
    return "Lokasi tidak berhasil ditemukan. Periksa pengaturan perangkat, lalu coba lagi.";
  }

  function tampilkanAcuanPeta(pesan) {
    mauCari = false;
    hitungTerdekat(map.getCenter(), true, pesan || "", false);
  }

  function mintaLokasi() {
    if (mauCari) return;
    if (typeof activeMode!=="undefined" && activeMode!=="persebaran") setMapMode("persebaran");
    aksaraGpsUsed = true;
    var requestEpoch=++aksaraGpsEpoch;
    if (window.innerWidth <= 760) setSheetState("half");
    if (window.isSecureContext === false) {
      tampilkanAcuanPeta(pesanKesalahanGeolokasi());
      return;
    }
    if (!navigator.geolocation) {
      tampilkanAcuanPeta(pesanKesalahanGeolokasi());
      return;
    }
    mauCari = true;
    pesanErrorLokasi = "";
    document.getElementById("hasilTerdekat").innerHTML = '<div class="catatan">Meminta izin dan mencari lokasi Anda…</div>';
    navigator.geolocation.getCurrentPosition(function (position) {
      if (!mauCari || requestEpoch!==aksaraGpsEpoch || activeMode!=="persebaran") return;
      mauCari = false;
      hitungTerdekat(L.latLng(position.coords.latitude, position.coords.longitude), false, "", true);
    }, function (error) {
      if (!mauCari || requestEpoch!==aksaraGpsEpoch || activeMode!=="persebaran") return;
      tampilkanAcuanPeta(pesanKesalahanGeolokasi(error));
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  }
  document.getElementById("btnTerdekat").addEventListener("click", mintaLokasi);
  map.on("dragend", function () {
    if (window.innerWidth <= 760 && (lokasiDariTengah || lokasiDariFasilitasTerpilih) &&
        !mauCari && posisiAcuan) {
      tampilkanAcuanPeta("");
    }
  });

  function hapusHasil() {
    ++aksaraGpsEpoch; ++aksaraPopupEpoch; mauCari=false;
    if (markerUser) map.removeLayer(markerUser);
    if (garisUser) map.removeLayer(garisUser);
    markerUser = null;
    garisUser = null;
    posisiUser = null;
    posisiAcuan = null;
    lokasiDariTengah = true;
    pesanErrorLokasi = "";
    daftarTitik.forEach(function (t) { t.jarak = null; });
    tampilkanAcuanPeta("");
  }

  function hitungTerdekat(ll, pakaiTengah, pesanError, arahkanPeta, pakaiFasilitasTerpilih) {
    if (markerUser) map.removeLayer(markerUser);
    if (garisUser) map.removeLayer(garisUser);
    markerUser = null;
    garisUser = null;
    posisiAcuan = ll;
    posisiUser = pakaiTengah ? null : ll;
    lokasiDariFasilitasTerpilih = !!pakaiFasilitasTerpilih;
    lokasiDariTengah = pakaiTengah && !lokasiDariFasilitasTerpilih;
    pesanErrorLokasi = pesanError || "";
    daftarTitik.forEach(function (t) { t.jarak = ll.distanceTo(t.layer.getLatLng()); });
    if (!pakaiTengah) {
      markerUser = L.circleMarker(ll, { interactive:false, radius: 8, color: "#fff", weight: 3, fillColor: "#2563eb", fillOpacity: 1 })
        .addTo(map).bindTooltip("Lokasi Anda");
    }
    terapkanFilter(true);

    var lima = renderHasilTerdekat();
    aksaraSyncGpsLayers();
    if (!arahkanPeta || lima.length === 0) return;
    if (!pakaiTengah) {
      var tujuan = lima[0].layer.getLatLng();
      map.fitBounds(L.latLngBounds([ll, tujuan]), opsiBatas());
      aksaraSchedulePopup(lima[0],700);
    }
  }

  function renderHasilTerdekat() {
    var hasil = document.getElementById("hasilTerdekat");
    var terdekat = daftarTitik.filter(lolos).sort(function (a, b) { return a.jarak - b.jarak; });
    if (garisUser) map.removeLayer(garisUser);
    garisUser = null;
    if (terdekat.length === 0) {
      hasil.innerHTML = "Tidak ada lokasi yang cocok dengan pilihan filter.";
      return [];
    }

    var jumlahRekomendasi = window.innerWidth <= 760 ? 5 : 3;
    var rekomendasi = terdekat.slice(0, jumlahRekomendasi);
    var html = lokasiDariTengah
      ? '<div class="catatan center-note">Jarak dihitung dari titik tengah peta, bukan lokasi GPS Anda.</div>'
      : "";
    if (lokasiDariFasilitasTerpilih) {
      html += '<div class="catatan">Jarak dihitung dari lokasi yang dipilih, bukan GPS Anda.</div>';
    }
    if (pesanErrorLokasi) {
      html += '<div class="catatan" role="alert">' + esc(pesanErrorLokasi) +
        ' <button class="detail-pill" type="button" data-location="1">Coba lagi</button></div>';
    }
    var judulHasil = window.innerWidth <= 760
      ? "5 terdekat " + (lokasiDariTengah
        ? "dari pusat peta"
        : (lokasiDariFasilitasTerpilih ? "dari lokasi terpilih" : "dari lokasi Anda")) +
        " (" + rekomendasi.length + ")"
      : "Lokasi terdekat";
    html += '<div class="judul-hasil"><span>' + judulHasil + '</span>' +
            '<button class="mobile-location-button" type="button" data-location="1">' + ikon(ICON.nav, 13) + ' GPS aktual</button>' +
            '<a href="#" id="hapusTerdekat">Hapus</a></div><div class="stack">';
    rekomendasi.forEach(function (t, n) { html += kartu(t, n + 1); });
    html += '</div>';
    hasil.innerHTML = html;
    if (posisiUser && rekomendasi.length && (typeof activeMode==="undefined" || activeMode==="persebaran")) {
      garisUser = L.polyline([posisiUser, rekomendasi[0].layer.getLatLng()], {
        interactive:false,
        color: C.acc,
        weight: 3,
        dashArray: "6 6"
      }).addTo(map);
    }
    return rekomendasi;
  }

  if (window.innerWidth <= 760) {
    var titikAwal = fasilitasTerpilih ? fasilitasTerpilih.layer.getLatLng() : map.getCenter();
    hitungTerdekat(titikAwal, true, "", false, !!fasilitasTerpilih);
  }

  // ---------- 11. SIDEBAR ANALISIS WILAYAH ----------
  var analysisSidebar = document.getElementById("analysisSidebar");
  var selectedAnalysisCounty = "";
  var analysisFields = ["Luas_km2", "Dalam_km2", "Luar_km2", "Persen_Luar", "Persen_Dalam"];
  var analysisNumberFormat = new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  function ambilRekamanAnalisis(layerGroup, nameField, level) {
    var records = [];
    layerGroup.eachLayer(function (layer) {
      var properties = layer.feature.properties;
      var record = {
        index: records.length,
        layer: layer,
        properties: properties,
        name: properties[nameField],
        parent: properties.NAME_2,
        level: level,
        valid: true
      };
      analysisFields.forEach(function (field) {
        if (typeof properties[field] !== "number" || !isFinite(properties[field])) {
          record.valid = false;
          console.error("Atribut analisis QGIS tidak valid:", field, properties);
        }
      });
      if (typeof record.name !== "string" || !record.name) {
        record.valid = false;
        console.error("Nama wilayah analisis QGIS tidak valid:", properties);
      }
      layer.off("popupopen");
      layer.unbindPopup();
      layer.on("click", function () { if(activeMode === "kabupaten" || activeMode === "kecamatan") pilihAnalisis(record, true); });
      layer.on("mouseover", function () { if(activeMode === "kabupaten" || activeMode === "kecamatan") { layer.setStyle({stroke:true,color:"#F5C451",weight:2.5}); layer.bringToFront(); } });
      layer.on("mouseout", function () { layerGroup.resetStyle(layer); if(activeMode === "kabupaten") layer.setStyle({stroke:supportVisible.Batas_Wilayah,color:"#353535",weight:2.15}); if(activeMode === "kecamatan" && !supportVisible.Batas_Kecamatan) layer.setStyle({stroke:false}); });
      records.push(record);
    });
    return records;
  }

  var analysisCounties = ambilRekamanAnalisis(
    layer_Persenluarjangkauanperkabupatenkota_0, "NAME_2", "Kabupaten/Kota"
  );
  var analysisDistricts = ambilRekamanAnalisis(
    layer_Persenluarjangkauanperkecamatan_1, "NAME_3", "Kecamatan"
  );

  function formatArea(value) {
    return analysisNumberFormat.format(value) + " km²";
  }

  function formatPercent(value) {
    return analysisNumberFormat.format(value) + "%";
  }

  function aggregateAnalysis(records) {
    if (records.some(function (record) { return !record.valid; })) return null;
    var total = { Luas_km2: 0, Dalam_km2: 0, Luar_km2: 0, Persen_Luar: 0, Persen_Dalam: 0 };
    records.forEach(function (record) {
      total.Luas_km2 += record.properties.Luas_km2;
      total.Dalam_km2 += record.properties.Dalam_km2;
      total.Luar_km2 += record.properties.Luar_km2;
    });
    total.Persen_Luar = total.Luas_km2 > 0
      ? total.Luar_km2 / total.Luas_km2 * 100
      : 0;
    total.Persen_Dalam = total.Luas_km2 > 0
      ? total.Dalam_km2 / total.Luas_km2 * 100
      : 0;
    return total;
  }

  function popupAnalisis(record) {
    var properties = record.properties;
    return '<div class="pop">' +
      '<div class="pop-judul">' + esc(namaTampilanWilayah(record.name)) + '</div>' +
      '<div style="color:#64748b">' + record.level +
        (record.level === "Kecamatan" ? ' · ' + esc(namaTampilanWilayah(record.parent)) : '') + '</div>' +
      '<table>' +
        '<tr><td>Total luas</td><td>' + formatArea(properties.Luas_km2) + '</td></tr>' +
        '<tr><td>Dalam jangkauan</td><td>' + formatArea(properties.Dalam_km2) + '</td></tr>' +
        '<tr><td>Di luar jangkauan</td><td>' + formatArea(properties.Luar_km2) + '</td></tr>' +
        '<tr><td>Persentase di luar</td><td>' + formatPercent(properties.Persen_Luar) + '</td></tr>' +
      '</table></div>';
  }

  function diagramJangkauan(total, inside) {
    var n = Math.max(0, Math.min(100, total.Persen_Dalam));
    var focus = inside ? total.Persen_Dalam : total.Persen_Luar;
    return '<div class="uniform-donut"><div class="uniform-ring" role="img" aria-label="'+(inside?'Dalam':'Luar')+' jangkauan '+formatPercent(focus)+'" style="background:conic-gradient(#5BC4AE 0 '+n+'%,#e9a86c '+n+'% 100%)"><div>'+formatPercent(focus)+'</div></div><div class="uniform-donut-copy"><b style="color:#111827">Dalam: '+formatPercent(total.Persen_Dalam)+'</b><b style="color:#111827">Luar: '+formatPercent(total.Persen_Luar)+'</b><span>Radius 3 km (jarak lurus)</span></div></div>';
  }
  function uniformSummary(total, inside) {
    if (!total) return '<div class="kosong">Atribut analisis QGIS tidak lengkap atau tidak valid.</div>';
    var category = inside ? 'dalam' : 'luar';
    var area = inside ? total.Dalam_km2 : total.Luar_km2;
    var percent = inside ? total.Persen_Dalam : total.Persen_Luar;
    function metric(label, value, unit, cls) {
      return '<div class="analysis-metric '+cls+'"><span>'+label+'</span><strong>'+value+'</strong>'+(unit?'<small class="uniform-unit">'+unit+'</small>':'<small class="uniform-unit" aria-hidden="true">&nbsp;</small>')+'</div>';
    }
    return '<div class="uniform-summary '+(inside?'focus-inside':'focus-outside')+'">'+diagramJangkauan(total, inside)+'<div class="analysis-metrics">'+metric('Total luas wilayah',analysisNumberFormat.format(total.Luas_km2),'km²','')+metric('Luas '+category+' jangkauan',analysisNumberFormat.format(area),'km²','')+metric('Persentase '+category+' jangkauan',formatPercent(percent),'','is-percent')+'</div></div>';
  }
  function ringkasanAnalisis(total) { return uniformSummary(total, false); }
  function ringkasanDalamJangkauan(total) { return uniformSummary(total, true); }

  function daftarAnalisis(records, kind) {
    if (!records.length) return '<div class="kosong">Tidak ada wilayah untuk pilihan ini.</div>';
    var html = '<div class="analysis-list">';
    records.forEach(function (record, index) {
      html += '<button type="button" class="analysis-item" data-analysis-kind="' + kind +
        '" data-analysis-index="' + record.index + '">' +
        '<span class="analysis-rank">' + (index + 1) + '</span>' +
        '<span class="analysis-item-main"><strong>' + esc(namaTampilanWilayah(record.name)) + '</strong>' +
        '<small>' + formatArea(record.properties.Luar_km2) + ' di luar dari ' +
          formatArea(record.properties.Luas_km2) + '</small></span>' +
        '<span class="analysis-percent">' + formatPercent(record.properties.Persen_Luar) + '<span style="display:block;width:56px;height:5px;background:#e2e8f0;border-radius:5px;margin-top:5px"><i style="display:block;height:5px;border-radius:5px;background:#e9a86c;width:' + Math.max(0,Math.min(100,record.properties.Persen_Luar)) + '%"></i></span></span>' +
        '</button>';
    });
    return html + '</div>';
  }

  function daftarDalamJangkauan(records) {
    if (!records.length) return '<div class="kosong">Tidak ada wilayah untuk pilihan ini.</div>';
    var html = '<div class="analysis-list">';
    records.forEach(function (record, index) {
      html += '<button type="button" class="analysis-item" data-analysis-kind="kabupaten" ' +
        'data-analysis-index="' + record.index + '">' +
        '<span class="analysis-rank">' + (index + 1) + '</span>' +
        '<span class="analysis-item-main"><strong>' + esc(namaTampilanWilayah(record.name)) + '</strong>' +
        '<small>' + formatArea(record.properties.Dalam_km2) + ' dalam jangkauan dari ' +
          formatArea(record.properties.Luas_km2) + '</small></span>' +
        '<span class="analysis-percent">' + formatPercent(record.properties.Persen_Dalam) + '<span style="display:block;width:56px;height:5px;background:#e2e8f0;border-radius:5px;margin-top:5px"><i style="display:block;height:5px;border-radius:5px;background:#5BC4AE;width:' + Math.max(0,Math.min(100,record.properties.Persen_Dalam)) + '%"></i></span></span>' +
        '</button>';
    });
    return html + '</div>';
  }

  function renderSidebarForMode(mode) {
    var tampilkanAnalisis = mode !== "persebaran";
    document.body.classList.toggle("sigap-facilities", !tampilkanAnalisis);
    openSheetButton.textContent = tampilkanAnalisis ? "⌃ Buka panel analisis" : "⌃ Buka daftar lokasi";
    mobileSearch.style.display = tampilkanAnalisis ? "none" : "";
    document.getElementById("facilitySidebar").hidden = tampilkanAnalisis;
    analysisSidebar.hidden = !tampilkanAnalisis;
    if (!tampilkanAnalisis) return;
    if (mode === "administrasi") {
      analysisSidebar.innerHTML = '<div class="analysis-title">Administrasi Kabupaten/Kota</div>' +
        '<div class="analysis-description">Peta batas administrasi Banjar Bakula. Warna membedakan wilayah, bukan tingkat keterjangkauan.</div>' +
        '<div class="analysis-list-title">5 kabupaten/kota</div>' +
        Object.keys(adminColors).map(function(key){var item=adminColors[key];return '<div class="leg-row"><span class="dot" style="background:'+item[0]+'"></span>'+esc(item[1])+'</div>';}).join('') +
        '<div class="analysis-description">Aktifkan nama wilayah atau batas kecamatan melalui Layer Pendukung.</div>';
      return;
    }

    if (analysisCounties.concat(analysisDistricts).some(function (record) { return !record.valid; })) {
      analysisSidebar.innerHTML = '<div class="analysis-title">Analisis wilayah</div>' +
        '<div class="kosong">Atribut analisis QGIS tidak lengkap atau tidak valid.</div>';
      return;
    }

    if (mode === "jangkauan3km") {
      var orderedByReach = analysisCounties.slice().sort(function (a, b) {
        var percentA = isFinite(a.properties.Persen_Dalam) ? a.properties.Persen_Dalam : 0;
        var percentB = isFinite(b.properties.Persen_Dalam) ? b.properties.Persen_Dalam : 0;
        return percentB - percentA || a.name.localeCompare(b.name, "id");
      }).slice(0, 5);
      analysisSidebar.innerHTML =
        '<div class="analysis-title">Analisis jangkauan 3 km</div>' +
        '<div class="analysis-description">Ringkasan luas dan persentase wilayah yang masuk radius jangkauan 3 km.' +
          '<small class="analysis-note">Ringkasan seluruh kawasan mengacu pada batas kabupaten/kota.</small></div>' +
        ringkasanDalamJangkauan(aggregateAnalysis(analysisCounties)) +
        '<div class="analysis-list-title">Urutan kabupaten/kota berdasarkan persentase tertinggi wilayah dalam jangkauan' +
          '<span>' + orderedByReach.length + ' wilayah</span></div>' +
        '<small class="analysis-note">Diurutkan dari persentase terbesar hingga terkecil berdasarkan luas wilayah dalam radius 3 km.</small>' +
        daftarDalamJangkauan(orderedByReach);
      return;
    }

    if (mode === "kabupaten" || mode === "luar3km") {
      var orderedCounties = analysisCounties.slice().sort(function (a, b) {
        return b.properties.Persen_Luar - a.properties.Persen_Luar ||
          a.name.localeCompare(b.name, "id");
      }).slice(0, 5);
      analysisSidebar.innerHTML =
        '<div class="analysis-title">' + (mode === 'luar3km' ? 'Luar jangkauan 3 km' : 'Analisis kabupaten/kota') + '</div>' +
        '<div class="analysis-description">Ringkasan luas dan persentase wilayah di luar jangkauan.' +
          '<small class="analysis-note">Ringkasan seluruh kawasan mengacu pada batas kabupaten/kota.</small></div>' +
        ringkasanAnalisis(aggregateAnalysis(analysisCounties)) +
        '<div class="analysis-list-title">Urutan kabupaten/kota berdasarkan persentase tertinggi wilayah di luar jangkauan SPBU dan Pertashop' +
          '<span>' + orderedCounties.length + ' wilayah</span></div>' +
        '<small class="analysis-note">Diurutkan dari persentase tertinggi hingga terendah berdasarkan luas wilayah di luar radius 3 km dari SPBU dan Pertashop.</small>' +
        daftarAnalisis(orderedCounties, "kabupaten");
      return;
    }

    var kabupatenNames = analysisCounties.map(function (record) { return record.name; }).sort();
    var filteredDistricts = analysisDistricts.filter(function (record) {
      return !selectedAnalysisCounty || record.parent === selectedAnalysisCounty;
    }).sort(function (a, b) {
      return b.properties.Persen_Luar - a.properties.Persen_Luar ||
        a.name.localeCompare(b.name, "id");
    });
    var districtSummary = selectedAnalysisCounty
      ? aggregateAnalysis(filteredDistricts)
      : aggregateAnalysis(analysisCounties);
    var districtSummaryNote = selectedAnalysisCounty
      ? "Ringkasan dihitung dari batas kecamatan di kabupaten/kota terpilih."
      : "Ringkasan seluruh kawasan mengacu pada batas kabupaten/kota.";
    var options = '<option value="">Semua kabupaten/kota</option>';
    kabupatenNames.forEach(function (name) {
      options += '<option value="' + esc(name) + '"' +
        (selectedAnalysisCounty === name ? ' selected' : '') + '>' + esc(name) + '</option>';
    });
    analysisSidebar.innerHTML =
      '<div class="analysis-title">Analisis kecamatan</div>' +
      '<div class="analysis-description">Pilih kabupaten/kota untuk melihat rincian kecamatannya.' +
        '<small class="analysis-note">' + districtSummaryNote + '</small></div>' +
      '<div class="analysis-select"><label for="analysisCountySelect">Kabupaten/kota</label>' +
        '<select id="analysisCountySelect">' + options + '</select></div>' +
      ringkasanAnalisis(districtSummary) +
      '<div class="analysis-list-title">Urutan kecamatan berdasarkan persentase tertinggi wilayah di luar jangkauan SPBU dan Pertashop' +
        '<span>' + filteredDistricts.length + ' wilayah</span></div>' +
      '<small class="analysis-note">Diurutkan dari persentase tertinggi hingga terendah berdasarkan luas wilayah di luar radius 3 km dari SPBU dan Pertashop.</small>' +
      daftarAnalisis(filteredDistricts, "kecamatan");
  }

  analysisSidebar.addEventListener("change", function (event) {
    if (event.target && event.target.id === "analysisCountySelect") {
      selectedAnalysisCounty = event.target.value;
      renderSidebarForMode("kecamatan");
    }
  });
  analysisSidebar.addEventListener("click", function (event) {
    var item = event.target.closest("[data-analysis-kind]");
    if (!item) return;
    var records = item.getAttribute("data-analysis-kind") === "kabupaten"
      ? analysisCounties : analysisDistricts;
    var record = records[Number(item.getAttribute("data-analysis-index"))];
    if (!record || !record.layer.getBounds) {
      console.error("Wilayah analisis tidak ditemukan untuk dipusatkan:", item);
      return;
    }
    pilihAnalisis(record, true);
  });

  // ---------- 11. MODE TAMPILAN PETA ----------
  var modeLayers = {
    Luar_Jangkauan: layer_Luar_Jangkauan_Wilayah_0,
    Titik_SPBU_Pertashop: layer_SPBUdanPertashop_6,
    Batas_Wilayah: layer_Bataswilayah_2,
    Batas_Kecamatan: layer_BatasKecamatan_3,
    Buffer_Clip: layer_Buffer3km_4,
    Batas_Wilayah_Tingkat: layer_Persenluarjangkauanperkabupatenkota_0,
    Batas_Kecamatan_Tingkat: layer_Persenluarjangkauanperkecamatan_1,
    Jalan_Utama: layer_JalanUtama_5
  };
  var modeSupportKeys = [
    "Titik_SPBU_Pertashop",
    "Batas_Wilayah",
    "Batas_Kecamatan",
    "Jalan_Utama"
  ];
  var adminColors = {
    Banjar: ['#CAE3C3','Kabupaten Banjar'],
    BaritoKuala: ['#E2D3EE','Kabupaten Barito Kuala'],
    TanahLaut: ['#FFF0B3','Kabupaten Tanah Laut'],
    Banjarmasin: ['#F7ACD0','Kota Banjarmasin'],
    BanjarBaru: ['#F8D3AE','Kota Banjarbaru']
  };
  map.createPane('aksaraAdminPane');
  map.getPane('aksaraAdminPane').style.zIndex = 398;
  map.getPane('aksaraAdminPane').style.pointerEvents = 'none';
  var adminFill = L.geoJSON(json_Bataswilayah_2, {
    pane:'aksaraAdminPane', renderer:L.svg({pane:'aksaraAdminPane',padding:0.5}),
    interactive:false, smoothFactor:0,
    style:function(feature){var item=adminColors[feature.properties.NAME_2]; return {stroke:false,fill:true,fillColor:item?item[0]:'#ddd',fillOpacity:0.85,interactive:false};}
  });
  var supportNames = {county:false,district:false};
  var adminNameLabels = L.layerGroup();
  var modeDefinitions = {
    administrasi: {analysis:null,support:{Titik_SPBU_Pertashop:false,Batas_Wilayah:true,Batas_Kecamatan:true,Jalan_Utama:false}},
    persebaran: {
      analysis: null,
      support: {
        Titik_SPBU_Pertashop: true,
        Batas_Wilayah: true,
        Batas_Kecamatan: false,
        Jalan_Utama: false
      }
    },
    jangkauan3km: {
      analysis: "Buffer_Clip",
      support: {
        Titik_SPBU_Pertashop: true,
        Batas_Wilayah: true,
        Batas_Kecamatan: false,
        Jalan_Utama: false
      }
    },
    luar3km: { analysis: "Luar_Jangkauan", support: {Titik_SPBU_Pertashop:false,Batas_Wilayah:true,Batas_Kecamatan:false,Jalan_Utama:false} },
    kabupaten: {
      analysis: "Batas_Wilayah_Tingkat",
      support: {
        Titik_SPBU_Pertashop: false,
        Batas_Wilayah: true,
        Batas_Kecamatan: false,
        Jalan_Utama: false
      }
    },
    kecamatan: {
      analysis: "Batas_Kecamatan_Tingkat",
      support: {
        Titik_SPBU_Pertashop: false,
        Batas_Wilayah: true,
        Batas_Kecamatan: true,
        Jalan_Utama: false
      }
    }
  };
  var activeMode = "persebaran";
  var supportVisible = {
    Titik_SPBU_Pertashop: true,
    Batas_Wilayah: true,
    Batas_Kecamatan: false,
    Jalan_Utama: false
  };

  var modePanelBody = null;
  var legendBody = null;

  // Gaya jalan pendukung: garis tipis, solid, tanpa glow.
  var skalaJalanTerakhir = null;
  function gayaJalanPendukung() {
    if (!map.hasLayer(layer_JalanUtama_5)) return;
    var z = map.getZoom();
    var scale = z < 12 ? 0.7 : z < 16 ? 1 : 1.35;
    if (scale === skalaJalanTerakhir) return;
    skalaJalanTerakhir = scale;
    var styles = {
      trunk: { color: "#2563EB", weight: 2.8 },
      primary: { color: "#2563EB", weight: 2.0 },
      secondary: { color: "#2563EB", weight: 1.3 }
    };
    layer_JalanUtama_5.setStyle(function(feature) {
      var st = styles[feature.properties.highway] || styles.secondary;
      return { color: st.color, weight: st.weight * scale, opacity: 0.92,
        dashArray: "", lineCap: "round", lineJoin: "round" };
    });
  }
  gayaJalanPendukung();

  function setLayerVisibility(layer, visible) {
    if (visible && !map.hasLayer(layer)) {
      layer.addTo(map);
      if (layer === layer_JalanUtama_5) {
        gayaJalanPendukung();
        var prioritasJalan = { secondary: 0, primary: 1, trunk: 2 };
        layer.getLayers().sort(function (a, b) {
          var kelasA = a.feature && a.feature.properties ? a.feature.properties.highway : "";
          var kelasB = b.feature && b.feature.properties ? b.feature.properties.highway : "";
          var urutanA = Object.prototype.hasOwnProperty.call(prioritasJalan, kelasA)
            ? prioritasJalan[kelasA]
            : -1;
          var urutanB = Object.prototype.hasOwnProperty.call(prioritasJalan, kelasB)
            ? prioritasJalan[kelasB]
            : -1;
          return urutanA - urutanB;
        }).forEach(function (ruas) {
          if (ruas.bringToFront) ruas.bringToFront();
        });
      }
    }
    else if (!visible && map.hasLayer(layer)) map.removeLayer(layer);
  }

  map.createPane('analysisSelectionPane');
  map.getPane('analysisSelectionPane').style.zIndex = 440;
  map.getPane('analysisSelectionPane').classList.add('passive-map-pane');
  var selectionRenderer=L.svg({pane:'analysisSelectionPane',padding:0.5});
  var selectionCasing=L.geoJSON(null,{pane:'analysisSelectionPane',renderer:selectionRenderer,smoothFactor:0,interactive:false,style:{color:'#353535',weight:5,opacity:1,fill:false,interactive:false}});
  var selectionGold=L.geoJSON(null,{pane:'analysisSelectionPane',renderer:selectionRenderer,smoothFactor:0,interactive:false,style:{color:'#FFDF45',weight:2.5,opacity:1,fill:false,interactive:false}});
  var selectionOutline=L.layerGroup([selectionCasing,selectionGold]);
  selectionOutline.clearLayers=function(){selectionCasing.clearLayers();selectionGold.clearLayers();return this;};
  selectionOutline.addData=function(feature){selectionCasing.addData(feature);selectionGold.addData(feature);return this;};
  map.getPane('analysisSelectionPane').style.pointerEvents='none';

  var showAreaNames = false;

  var coverageNameLabels = L.layerGroup();

  function arrangeCoverageNames() {
    if (!map.hasLayer(coverageNameLabels)) return;

    requestAnimationFrame(function () {
      var occupied = [];

      coverageNameLabels.eachLayer(function (marker) {
        var element = marker.getElement();
        if (!element) return;

        var text = element.querySelector("span");
        if (!text) return;

        element.style.visibility = "visible";

        var rect = text.getBoundingClientRect();

        var overlap = occupied.some(function (other) {
          return !(rect.right + 4 < other.left ||
                   rect.left - 4 > other.right ||
                   rect.bottom + 4 < other.top ||
                   rect.top - 4 > other.bottom);
        });

        element.style.visibility = overlap
          ? "hidden" : "visible";

        if (!overlap) occupied.push(rect);
      });
    });
  }

  map.on("zoomend moveend resize", arrangeCoverageNames);

  function arrangeAdminNames() {
    if (!map.hasLayer(adminNameLabels)) return;
    requestAnimationFrame(function(){
      if (!map.hasLayer(adminNameLabels)) return;
      var occupied = [];
      map.getContainer().querySelectorAll('.css_Persenluarjangkauanperkabupatenkota_0,.css_Persenluarjangkauanperkecamatan_1,.coverage-name-label span').forEach(function(el){
        var style=getComputedStyle(el), r=el.getBoundingClientRect();
        if(style.display!=='none' && style.visibility!=='hidden' && Number(style.opacity)>0 && r.width && r.height) occupied.push(r);
      });
      adminNameLabels.eachLayer(function(marker){
        var el=marker.getElement(); if(!el) return;
        var span=el.querySelector('span'); if(!span) return;
        el.style.visibility='visible';
        var r=span.getBoundingClientRect();
        var collision=occupied.some(function(o){return !(r.right+3<o.left||r.left-3>o.right||r.bottom+3<o.top||r.top-3>o.bottom);});
        el.style.visibility=collision?'hidden':'visible';
        if(!collision) occupied.push(r);
      });
    });
  }
  function refreshSupportNames() {
    adminNameLabels.clearLayers();
    function add(records,kind){
      records.forEach(function(r){
        var point=r.layer.labelPoint || r.layer.getBounds().getCenter(); if(!point) return;
        var name=kind==='county' && adminColors[r.name]?adminColors[r.name][1]:namaTampilanWilayah(r.name);
        L.marker(point,{pane:'tooltipPane',interactive:false,keyboard:false,icon:L.divIcon({className:'aksara-admin-name '+kind,iconSize:[0,0],iconAnchor:[0,0],html:'<span>'+esc(name)+'</span>'})}).addTo(adminNameLabels);
      });
    }
    if(supportNames.county && activeMode!=='kabupaten') add(analysisCounties,'county');
    if(supportNames.district && activeMode!=='kecamatan') add(analysisDistricts,'district');
    setLayerVisibility(adminNameLabels,adminNameLabels.getLayers().length>0);
    arrangeAdminNames();
  }
  map.on('zoomend',refreshSupportNames);
  map.on('moveend resize',arrangeAdminNames);
  function refreshAreaLabels() {

    var isCoverage =
      activeMode === "jangkauan3km" ||
      activeMode === "luar3km";

    var isPercentage =
      activeMode === "kabupaten" ||
      activeMode === "kecamatan";

    // Menyesuaikan nama checkbox dengan mode aktif.
    var checkbox = document.getElementById("areaNames");

    if (checkbox) {
      var wrapper = checkbox.closest("label");

      wrapper.style.display =
        isCoverage || isPercentage ? "" : "none";

      wrapper.querySelector("span").textContent =
        isCoverage
          ? "Tampilkan nama wilayah"
          : "Tampilkan nama pada label persentase";

      checkbox.checked = showAreaNames;
    }

    // Membersihkan label nama dari mode sebelumnya.
    coverageNameLabels.clearLayers();

    if (map.hasLayer(coverageNameLabels)) {
      map.removeLayer(coverageNameLabels);
    }

    // Mode jangkauan: hanya nama kabupaten/kota.
    if (isCoverage && showAreaNames && !supportNames.county) {

      analysisCounties.forEach(function (r) {

        var position = r.layer.labelPoint ||
                       r.layer.getBounds().getCenter();

        var icon = L.divIcon({
          className: "coverage-name-label",
          iconSize: [0, 0],
          iconAnchor: [0, 0],

          html: '<span style="' +
            'position:absolute;' +
            'transform:translate(-50%,-50%);' +
            'white-space:nowrap;' +
            'pointer-events:none;' +
            'font-size:var(--area-label-size,14px);' +
            'font-weight:800;' +
            'color:#111111;' +
            'text-shadow:' +
            '0.8px 0 #fff,-0.8px 0 #fff,' +
            '0 0.8px #fff,0 -0.8px #fff;' +
            '">' +
            esc(namaTampilanWilayah(r.name)) +
            '</span>'
        });

        L.marker(position, {
          icon: icon,
          pane: "tooltipPane",
          interactive: false,
          keyboard: false
        }).addTo(coverageNameLabels);
      });

      coverageNameLabels.addTo(map);
    }

    // Mode persentase: persentase atau nama + persentase.
    analysisCounties.concat(analysisDistricts)
      .forEach(function (r) {

        var label = r.layer.getTooltip();

        if (label) {
          label.setContent(
            '<div class="analysis-label-percent">' +
            ((showAreaNames || (r.level === "Kabupaten/Kota" ? supportNames.county : supportNames.district)) && isPercentage
              ? '<strong>' +
                esc(namaTampilanWilayah(r.name)) +
                '</strong><br>'
              : '') +
            formatPercent(r.properties.Persen_Luar) +
            '</div>'
          );
        }
      });

    perbaruiLabelWilayah();
    arrangeCoverageNames();
    refreshSupportNames();
  }
  function pilihAnalisis(record, zoom) {
    if(activeMode==='persebaran') return;

    map.closePopup(); selectionOutline.clearLayers(); selectionOutline.addData(record.layer.feature); selectionOutline.addTo(map);
    analysisSidebar.innerHTML='<button type="button" class="reset-mini" data-analysis-back="1">← Kembali ke ringkasan</button>'+ '<div class="analysis-title" style="margin-top:14px">'+esc(namaTampilanWilayah(record.name))+'</div>'+ '<div class="analysis-description">'+esc(record.level)+'</div>'+(activeMode==='jangkauan3km'?ringkasanDalamJangkauan(record.valid?record.properties:null):ringkasanAnalisis(record.valid?record.properties:null));
    if(window.innerWidth<=760 && !modePanelOpen) setSheetState('closed');
    if(zoom) map.flyToBounds(record.layer.getBounds(),Object.assign(opsiBatas(),{duration:0.65}));

  }
  analysisSidebar.addEventListener('click',function(e){if(e.target.closest('[data-analysis-back]')){map.removeLayer(selectionOutline);map.closePopup();renderSidebarForMode(activeMode);}});
  layer_Luar_Jangkauan_Wilayah_0.eachLayer(function(l){l.unbindPopup();l.unbindTooltip();});
  layer_Buffer3km_4.eachLayer(function(l){l.unbindPopup();l.off('popupopen');});
  map.createPane('coverageBasePane');
  map.getPane('coverageBasePane').style.zIndex=399;
  map.getPane('coverageBasePane').style.pointerEvents='none';
  map.createPane('coverageHitPane');
  map.getPane('coverageHitPane').style.zIndex=418;
  var coverageBase=L.geoJSON(null,{pane:'coverageBasePane',renderer:L.svg({pane:'coverageBasePane',padding:0.5}),interactive:false,smoothFactor:0,style:{stroke:false,fillColor:'#E5E5DF',fillOpacity:1,interactive:false}});
  var coverageHit=L.geoJSON(null,{pane:'coverageHitPane',renderer:L.svg({pane:'coverageHitPane',padding:0.5}),smoothFactor:0,style:{stroke:false,fill:true,fillOpacity:0.001,interactive:true},onEachFeature:function(feature,layer){
    var record=analysisCounties.find(function(r){return r.layer.feature===feature;});
    if(record) layer.on('click',function(){pilihAnalisis(record,true);});
  }});
  analysisCounties.forEach(function(r){coverageBase.addData(r.layer.feature);coverageHit.addData(r.layer.feature);});
  function applyModeLayers() {
    var coverage=activeMode==='jangkauan3km'||activeMode==='luar3km';
    setLayerVisibility(adminFill,activeMode==='administrasi');
    if(activeMode==='administrasi') adminFill.setStyle({fillOpacity:basemapSatelit && basemapAktif===basemapSatelit ? 0.40 : 0.85});
    setLayerVisibility(coverageBase,coverage);
    setLayerVisibility(coverageHit,coverage);
    modeSupportKeys.forEach(function(key){
      var visible=supportVisible[key];
      if(key==='Batas_Kecamatan' && activeMode==='kecamatan') visible=false;
      if(key==='Batas_Wilayah' && activeMode==='kabupaten') visible=false;
      setLayerVisibility(modeLayers[key],visible);
    });
    ['Buffer_Clip','Luar_Jangkauan','Batas_Wilayah_Tingkat','Batas_Kecamatan_Tingkat'].forEach(function(key){setLayerVisibility(modeLayers[key],modeDefinitions[activeMode].analysis===key);});
    layer_Buffer3km_4.setStyle({color:'#5BC4AE',weight:1,fillColor:'#5BC4AE',fillOpacity:1,interactive:false});
    layer_Luar_Jangkauan_Wilayah_0.setStyle({color:'#B66B31',weight:1,fillColor:'#E9A86C',fillOpacity:1,interactive:false});
    var isSatelit = basemapSatelit !== null &&
                basemapAktif === basemapSatelit;

layer_Bataswilayah_2.setStyle({
  color: isSatelit ? "#FFFFFF" : "#353535",
  opacity: isSatelit ? 1 : 0.92,
  weight: isSatelit ? 2.5 : 2.15,
  fill: false,
  interactive: false
});

layer_BatasKecamatan_3.setStyle({
  color: isSatelit ? "#D1D5DB" : "#404040",
  opacity: isSatelit ? 1 : 0.85,
  weight: isSatelit ? 1.2 : 0.8,
  fill: false,
  interactive: false
});
    layer_Persenluarjangkauanperkabupatenkota_0.setStyle(style_Persenluarjangkauanperkabupatenkota_0_0);
    layer_Persenluarjangkauanperkecamatan_1.setStyle(style_Persenluarjangkauanperkecamatan_1_0);
    if(activeMode==='kabupaten') layer_Persenluarjangkauanperkabupatenkota_0.setStyle({stroke:supportVisible.Batas_Wilayah,color:'#353535',weight:2.15});
    if(activeMode==='kecamatan' && !supportVisible.Batas_Kecamatan) layer_Persenluarjangkauanperkecamatan_1.setStyle({stroke:false});
    refreshAreaLabels();
  }

  function renderLegend() {
    if (!legendBody) return;
    var html = "";
    var definition = modeDefinitions[activeMode];

    if(activeMode==='jangkauan3km') html+='<div class="leg-row"><span class="dot" style="background:#5BC4AE"></span>Dalam radius 3 km</div>';
    else if(activeMode==='luar3km') html+='<div class="leg-row"><span class="dot" style="background:#E9A86C"></span>Luar radius 3 km</div>';
    else if(activeMode==='administrasi') {
      html+='<div class="leg-note">Warna kategori administrasi, bukan persentase.</div>';
      Object.keys(adminColors).forEach(function(key){var item=adminColors[key];html+='<div class="leg-row"><span class="dot" style="background:'+item[0]+';border:1px solid #999"></span>'+esc(item[1])+'</div>';});
    }
    else if(activeMode==='kabupaten'||activeMode==='kecamatan') {
      html+='<div class="leg-note">Semakin gelap, semakin besar persentase luar jangkauan.</div>';
      [['#FCE5EF','0–20%'],['#F3B6D3','&gt;20–40%'],['#E582B3','&gt;40–60%'],['#CE4C91','&gt;60–80%'],['#A32669','&gt;80–100%']].forEach(function(item){html+='<div class="leg-row"><span class="dot" style="background:'+item[0]+'"></span>'+ item[1] +'</div>';});
    }
    if(activeMode==='jangkauan3km'||activeMode==='luar3km') html+='<div class="leg-row"><span class="dot" style="background:#E5E5DF;border:1px solid #c8c8c0"></span>Wilayah lainnya</div>';
    var isSatelit = basemapSatelit !== null &&
                basemapAktif === basemapSatelit;

if (supportVisible.Batas_Wilayah) {
  html += '<div class="leg-row">' +
    (isSatelit
      ? '<span style="width:20px;border-top:2.5px solid white;background:#353535;box-shadow:0 0 0 3px #353535"></span>'
      : '<img class="leg-swatch" src="legend/Bataswilayah_2.png" alt="">') +
    '<span>Batas kabupaten/kota</span></div>';
}

if (supportVisible.Batas_Kecamatan) {
  html += '<div class="leg-row">' +
    (isSatelit
      ? '<span style="width:20px;border-top:1.2px solid #D1D5DB;background:#353535;box-shadow:0 0 0 3px #353535"></span>'
      : '<img class="leg-swatch" src="legend/BatasKecamatan_3.png" alt="">') +
    '<span>Batas kecamatan' +
    (activeMode === 'kecamatan'
      ? ' (putih / abu-abu adaptif)' : '') +
    '</span></div>';
}
    if (map.hasLayer(modeLayers.Jalan_Utama)) {
      html += '<div class="leg-section-title">Jalan utama</div>';
      [["#2563EB",2.8,"Trunk"],["#2563EB",2.0,"Primary"],["#2563EB",1.3,"Secondary"]].forEach(function(r) {
        html += '<div class="leg-row"><span aria-hidden="true" style="display:inline-block;width:20px;flex:0 0 20px;border-top:'+r[1]+'px solid '+r[0]+'"></span>'+r[2]+'</div>';
      });
    }
    if (map.hasLayer(modeLayers.Titik_SPBU_Pertashop)) {
      html += '<div class="leg-section-title">Titik SPBU dan Pertashop</div>' +
        '<div class="leg-row"><span class="legend-pin">' +
        buatIkon("SPBU", WARNA["Buka"], 22, "legend-spbu").options.html +
        '</span>SPBU</div>' +
        '<div class="leg-row"><span class="legend-pin">' +
        buatIkon("Pertashop", WARNA["Buka"], 22, "legend-pertashop").options.html +
        '</span>Pertashop</div>' +
        '<div class="leg-sep"></div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Buka"] + '"></span>Buka</div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Segera buka"] + '"></span>Segera buka</div>' +
        '<div class="leg-row"><span class="dot" style="background:' + WARNA["Tutup"] +
        '"></span>Tutup</div>';
    }

    legendBody.innerHTML = html || '<div class="leg-empty">Tidak ada layer pendukung aktif.</div>';
  }



  var elemenLabelJalan = [];
  var idLabelJalan = 0;
  function hapusLabelJalan() {
    elemenLabelJalan.forEach(function (element) {
      if (element.parentNode) element.parentNode.removeChild(element);
    });
    elemenLabelJalan = [];
  }

  var konteksUkurLabelJalan = document.createElement("canvas").getContext("2d");
  function buatKandidatLabelJalan(layer, svg, ukuranFont) {
    var nama = layer.feature && layer.feature.properties
      ? layer.feature.properties.name
      : "";
    if (typeof nama !== "string" || !nama.trim()) return null;

    var path = layer.getElement && layer.getElement();
    if (!path || !path.getScreenCTM || !path.getTotalLength) return null;

    var totalLength;
    var transform;
    try {
      totalLength = path.getTotalLength();
      transform = path.getScreenCTM();
    } catch (error) {
      return null;
    }
    if (!totalLength || !transform) return null;

    konteksUkurLabelJalan.font = "500 " + ukuranFont + "px Plus Jakarta Sans, Segoe UI, sans-serif";
    var lebarLabel = konteksUkurLabelJalan.measureText(nama).width;
    if (totalLength < lebarLabel + 24) return null;

    var rect = map.getContainer().getBoundingClientRect();
    var titikSvg = svg.createSVGPoint();
    var setengahLebar = lebarLabel / 2 + 6;
    if (totalLength < setengahLebar * 2) return null;
    var langkah = Math.max(8, Math.min(48, Math.ceil(totalLength / 80)));
    var terbaik = null;
    for (var i = 0; i <= langkah; i++) {
      var jarak = totalLength * i / langkah;
      if (jarak < setengahLebar || jarak > totalLength - setengahLebar) continue;
      var posisi = path.getPointAtLength(jarak);
      titikSvg.x = posisi.x;
      titikSvg.y = posisi.y;
      var titikLayar = titikSvg.matrixTransform(transform);
      if (titikLayar.x < rect.left + lebarLabel / 2 + 8 ||
          titikLayar.x > rect.right - lebarLabel / 2 - 8 ||
          titikLayar.y < rect.top + ukuranFont + 8 ||
          titikLayar.y > rect.bottom - ukuranFont - 8) continue;

      var posisiAwal = path.getPointAtLength(jarak - setengahLebar);
      var posisiAkhir = path.getPointAtLength(jarak + setengahLebar);
      titikSvg.x = posisiAwal.x;
      titikSvg.y = posisiAwal.y;
      var awalLayar = titikSvg.matrixTransform(transform);
      titikSvg.x = posisiAkhir.x;
      titikSvg.y = posisiAkhir.y;
      var akhirLayar = titikSvg.matrixTransform(transform);
      if (Math.abs(akhirLayar.x - awalLayar.x) < lebarLabel * 0.78 ||
          Math.abs(akhirLayar.y - awalLayar.y) > ukuranFont * 3.5) continue;

      var rentangVertikal = 0;
      for (var sampel = 1; sampel < 6; sampel++) {
        var titikSampel = path.getPointAtLength(
          jarak - setengahLebar + 2 * setengahLebar * sampel / 6
        );
        titikSvg.x = titikSampel.x;
        titikSvg.y = titikSampel.y;
        var layarSampel = titikSvg.matrixTransform(transform);
        rentangVertikal = Math.max(
          rentangVertikal,
          Math.abs(layarSampel.y - titikLayar.y)
        );
      }
      if (rentangVertikal > ukuranFont * 3.5) continue;

      var jarakKeTengah = Math.pow(titikLayar.x - (rect.left + rect.width / 2), 2) +
        Math.pow(titikLayar.y - (rect.top + rect.height / 2), 2);
      if (!terbaik || jarakKeTengah < terbaik.jarakKeTengah) {
        terbaik = { jarak: jarak, jarakKeTengah: jarakKeTengah };
      }
    }
    if (!terbaik) return null;

    var awal = Math.max(0, terbaik.jarak - setengahLebar);
    var akhir = Math.min(totalLength, terbaik.jarak + setengahLebar);
    if (akhir - awal < lebarLabel) return null;

    var posisiTengah = path.getPointAtLength(terbaik.jarak);
    titikSvg.x = posisiTengah.x;
    titikSvg.y = posisiTengah.y;
    var titikTengahLayar = titikSvg.matrixTransform(transform);
    var titikLabel = [];
    var jumlahTitik = Math.max(4, Math.ceil((akhir - awal) / 8));
    for (var titik = 0; titik <= jumlahTitik; titik++) {
      var titikJalur = path.getPointAtLength(awal + (akhir - awal) * titik / jumlahTitik);
      titikLabel.push({ x: titikJalur.x, y: titikJalur.y });
    }
    for (var segmen = 1; segmen < titikLabel.length; segmen++) {
      if (Math.hypot(
        titikLabel[segmen].x - titikLabel[segmen - 1].x,
        titikLabel[segmen].y - titikLabel[segmen - 1].y
      ) > 24) return null;
    }
    if (titikLabel[titikLabel.length - 1].x < titikLabel[0].x) titikLabel.reverse();

    return {
      name: nama.trim(),
      highway: layer.feature.properties.highway,
      width: lebarLabel,
      height: ukuranFont + 6,
      center: titikTengahLayar,
      distance: terbaik.jarakKeTengah,
      points: titikLabel,
      length: totalLength
    };
  }

  function buatLabelJalan() {
    hapusLabelJalan();
    if (map.getZoom() < 20 || !map.hasLayer(layer_JalanUtama_5)) return;

    var contohLayer = null;
    layer_JalanUtama_5.eachLayer(function (layer) {
      if (!contohLayer && layer.getElement && layer.getElement()) contohLayer = layer;
    });
    if (!contohLayer) return;
    var svg = contohLayer.getElement().ownerSVGElement;
    if (!svg) return;

    var ukuranFont = Math.min(14, 10.5 + (map.getZoom() - 20) * 0.6);
    var batasPeta = map.getBounds();
    var kandidat = [];
    var selektorLabelWilayah = [
      ".css_Persenluarjangkauanperkabupatenkota_0",
      ".css_Persenluarjangkauanperkecamatan_1",
      ".css_Bataswilayah_2",
      ".css_BatasKecamatan_3"
    ].map(function (className) {
      return ".leaflet-tooltip" + className;
    }).join(",");
    var kotakTerpasang = Array.prototype.map.call(
      Array.prototype.filter.call(map.getContainer().querySelectorAll(selektorLabelWilayah + ",.aksara-admin-name span,.coverage-name-label span"),function(el){var r=el.getBoundingClientRect(),st=getComputedStyle(el);return r.width && r.height && st.visibility!=="hidden" && st.display!=="none" && Number(st.opacity)>0;}),
      function (label) {
        var batas = label.getBoundingClientRect();
        return {
          left: batas.left,
          right: batas.right,
          top: batas.top,
          bottom: batas.bottom
        };
      }
    );
    layer_JalanUtama_5.eachLayer(function (layer) {
      if (!layer.getBounds().intersects(batasPeta)) return;
      var item = buatKandidatLabelJalan(layer, svg, ukuranFont);
      if (item) kandidat.push(item);
    });
    kandidat.sort(function (a, b) {
      var prioritas = { trunk: 0, primary: 1, secondary: 2 };
      var urutanA = Object.prototype.hasOwnProperty.call(prioritas, a.highway)
        ? prioritas[a.highway]
        : 3;
      var urutanB = Object.prototype.hasOwnProperty.call(prioritas, b.highway)
        ? prioritas[b.highway]
        : 3;
      return urutanA - urutanB ||
        a.distance - b.distance || b.length - a.length;
    });

    var namaTerpasang = Object.create(null);
    var namespaceSvg = "http://www.w3.org/2000/svg";
    kandidat.forEach(function (item) {
      if (namaTerpasang[item.name]) return;
      var kotak = {
        left: item.center.x - item.width / 2 - 6,
        right: item.center.x + item.width / 2 + 6,
        top: item.center.y - item.height / 2 - 4,
        bottom: item.center.y + item.height / 2 + 4
      };
      if (kotakTerpasang.some(function (lain) {
        return kotak.left < lain.right && kotak.right > lain.left &&
          kotak.top < lain.bottom && kotak.bottom > lain.top;
      })) return;

      var guide = document.createElementNS(namespaceSvg, "path");
      var id = "jalan-utama-label-guide-" + (++idLabelJalan);
      var pathData = item.points.map(function (point, index) {
        return (index ? "L" : "M") + point.x.toFixed(1) + " " + point.y.toFixed(1);
      }).join(" ");
      guide.setAttribute("id", id);
      guide.setAttribute("d", pathData);
      guide.setAttribute("class", "road-name-guide");
      guide.setAttribute("aria-hidden", "true");

      var label = document.createElementNS(namespaceSvg, "text");
      label.setAttribute("class", "road-name-label");
      label.setAttribute("font-size", ukuranFont);
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("aria-label", item.name);
      label.setAttribute("pointer-events", "none");
      var textPath = document.createElementNS(namespaceSvg, "textPath");
      textPath.setAttribute("href", "#" + id);
      textPath.setAttribute("startOffset", "50%");
      textPath.textContent = item.name;
      label.appendChild(textPath);
      svg.appendChild(guide);
      svg.appendChild(label);
      elemenLabelJalan.push(guide, label);
      namaTerpasang[item.name] = true;
      kotakTerpasang.push(kotak);
    });
  }

  var jadwalLabelJalan = null;
  function jadwalkanLabelJalan() {
    clearTimeout(jadwalLabelJalan);
    if (!map.hasLayer(layer_JalanUtama_5) || map.getZoom() < 20) {
      jadwalLabelJalan = null;
      hapusLabelJalan();
      return;
    }
    jadwalLabelJalan = setTimeout(function () {
      jadwalLabelJalan = null;
      buatLabelJalan();
    }, 350);
  }

  function setMapMode(mode) {
    if (!Object.prototype.hasOwnProperty.call(modeDefinitions, mode)) {
      console.error("Mode peta tidak dikenal:", mode);
      return;
    }
    if(mode === "luar3km" && typeof dataLuarTersedia !== "undefined" && !dataLuarTersedia) {
      alert("File data/Luar_Jangkauan_Wilayah_0.js belum termuat. Periksa folder data.");
      modePanelBody.querySelector('input[value="'+activeMode+'"]').checked=true; return;
    }
    var previousMode = activeMode;
    var aksaraChanged = activeMode !== mode;
    // A fresh document eliminates old GPS popups, timers, and hit-test state.
    // Only do this after a GPS session, not on ordinary mode changes.
    if (aksaraChanged && aksaraGpsUsed && mode !== "persebaran") {
      ++aksaraGpsEpoch; ++aksaraModeEpoch; ++aksaraPopupEpoch;
      mauCari=false;
      map.stop(); map.closePopup();
      var fresh = new URL(window.location.pathname, window.location.origin);
      fresh.searchParams.set("aksaraMode", mode);
      window.location.replace(fresh.href);
      return;
    }
    if (aksaraChanged) {
      ++aksaraModeEpoch; ++aksaraPopupEpoch; ++aksaraGpsEpoch;
      if(mauCari){mauCari=false;document.getElementById("hasilTerdekat").innerHTML="";}
      map.stop();
      selectedAnalysisCounty="";
    }
    activeMode = mode;
    if (mode !== previousMode) {
    supportNames.county = (mode === 'administrasi');
    supportNames.district = false;
    }
    document.body.classList.toggle('aksara-mode-admin',mode === 'administrasi');
    if(aksaraChanged){supportNames.county=(mode==="administrasi");supportNames.district=false;}
    syncBasemapMode();
    map.getContainer().classList.toggle("coverage-clean-labels", mode === "jangkauan3km" || mode === "luar3km");
    if(mode!=="persebaran") { resetFilter(); terapkanFilter(true); }
    map.removeLayer(selectionOutline); map.closePopup();
    map.getContainer().classList.toggle(
      "map-mode-tanpa-nama-wilayah",
      mode === "persebaran"
    );
    map.getContainer().classList.toggle(
      "map-mode-keterjangkauan",
      mode === "kabupaten" || mode === "kecamatan"
    );
    modeSupportKeys.forEach(function (key) {
      supportVisible[key] = modeDefinitions[mode].support[key];
    });
    if (modePanelBody) {
      Array.prototype.forEach.call(modePanelBody.querySelectorAll('input[name="modePeta"]'), function (input) {
        input.checked = input.value === mode;
      });
      modePanelBody.querySelector('#aksaraCountyNames').checked = supportNames.county;
      modePanelBody.querySelector('#aksaraDistrictNames').checked = supportNames.district;
      modeSupportKeys.forEach(function (key) {
        var input = modePanelBody.querySelector('[data-support-layer="' + key + '"]');
        input.checked = supportVisible[key];
      });
    }
    if(modePanelBody && aksaraChanged){
      var cn=modePanelBody.querySelector('#aksaraCountyNames'),dn=modePanelBody.querySelector('#aksaraDistrictNames');
      if(cn)cn.checked=supportNames.county;if(dn)dn.checked=supportNames.district;
    }
    applyModeLayers();
    aksaraSyncGpsLayers();
    if (typeof updateStat === "function") updateStat();
    renderLegend();
    renderSidebarForMode(mode);
    if(aksaraChanged){
      if(mode==="persebaran" && posisiAcuan) renderHasilTerdekat();
      aksaraOverview();
      var epoch=aksaraModeEpoch;
      requestAnimationFrame(function(){requestAnimationFrame(function(){
        if(epoch!==aksaraModeEpoch || activeMode!==mode)return;
        map.invalidateSize({pan:false});
        aksaraOverview();
        refreshAreaLabels();
        arrangeAdminNames();
      });});
    }
    jadwalkanLabelJalan();
  }

  function updateSupportLayer(input) {
    var key = input.getAttribute("data-support-layer");
    if (modeSupportKeys.indexOf(key) === -1) {
      console.error("Layer pendukung tidak dikenal:", key);
      return;
    }
    supportVisible[key] = input.checked;
    applyModeLayers();
    renderLegend();
    jadwalkanLabelJalan();
  }

  var modeControl = L.control({ position: "topright" });
  modeControl.onAdd = function () {
    var d = L.DomUtil.create("div", "mode-control");
    d.innerHTML =
      '<button type="button" class="mode-trigger" aria-expanded="false" aria-controls="modePetaBody">' +
        ikon(ICON.layers, 17) + '<span class="sigap-mode-title"><span class="sigap-wide-label">Mode Tampilan Peta</span><span class="sigap-phone-label">Mode Peta</span></span>' +
        '<span class="mode-chevron">' + ikon(ICON.chev, 14) + '</span></button>' +
      '<div class="mode-body" id="modePetaBody">' +
        '<div class="mode-section-title">Persebaran fasilitas</div>' +
        '<label class="mode-option"><input type="radio" name="modePeta" value="persebaran" checked>' +
          '<span><strong>Persebaran SPBU dan Pertashop</strong>' +
          '<small>Lokasi dan informasi fasilitas pelayanan BBM.</small></span></label>' +
        '<div class="mode-divider"></div><div class="mode-section-title">Jangkauan pelayanan</div>' +
        '<label class="mode-option"><input type="radio" name="modePeta" value="jangkauan3km">' +
          '<span><strong>Wilayah Dalam Jangkauan</strong>' +
          '<small>Area dalam radius pelayanan 3 km.</small></span></label>' +
        '<label class="mode-option"><input type="radio" name="modePeta" value="luar3km"><span><strong>Wilayah Luar Jangkauan</strong><small>Area di luar radius pelayanan 3 km.</small></span></label>' +
        '<div class="mode-divider"></div><div class="mode-section-title">Analisis persentase</div>' +
        '<label class="mode-option"><input type="radio" name="modePeta" value="kabupaten">' +
          '<span><strong>Persentase Luar Jangkauan Kabupaten/Kota</strong>' +
          '<small>Perbandingan keterjangkauan antar kabupaten/kota.</small></span></label>' +
        '<label class="mode-option"><input type="radio" name="modePeta" value="kecamatan">' +
          '<span><strong>Persentase Luar Jangkauan Kecamatan</strong>' +
          '<small>Analisis keterjangkauan tingkat kecamatan.</small></span></label>' +
        '<div class="mode-divider"></div><div class="mode-section-title">Administrasi wilayah</div>' +
        '<label class="mode-option"><input type="radio" name="modePeta" value="administrasi"><span><strong>Administrasi Kabupaten/Kota</strong><small>Lima warna wilayah Banjar Bakula.</small></span></label>' +
        '<div class="mode-divider"></div>' +
        '<label class="mode-option"><input type="checkbox" id="areaNames"><span>Tampilkan nama pada label persentase</span></label>' +
        '<div class="mode-section-title">Layer pendukung</div>' +
        '<div class="mode-support">' +
          '<label><input type="checkbox" data-support-layer="Titik_SPBU_Pertashop" checked>' +
            '<span>Titik SPBU dan Pertashop</span></label>' +
          '<label><input type="checkbox" data-support-layer="Batas_Wilayah">' +
            '<span>Batas kabupaten/kota</span></label>' +
          '<label><input type="checkbox" data-support-layer="Batas_Kecamatan">' +
            '<span>Batas kecamatan</span></label>' +
          '<label><input type="checkbox" id="aksaraCountyNames"><span>Nama kabupaten/kota</span></label>' +
          '<label><input type="checkbox" id="aksaraDistrictNames"><span>Nama kecamatan</span></label>' +
          '<label><input type="checkbox" data-support-layer="Jalan_Utama">' +
            '<span>Jalan utama</span></label>' +
        '</div>' +
        '<div class="mode-divider"></div><div class="mode-section-title">Peta Dasar</div>' +
        '<div id="sigapBasemapOptions">' +
          '<label class="mode-option"><input type="radio" name="sigapBasemap" value="standar" checked><span><strong>Peta Standar</strong><small>OpenStreetMap / CARTO</small></span></label>' +
          '<label class="mode-option"><input type="radio" name="sigapBasemap" value="satelit"><span><strong>Citra Satelit</strong><small>Esri World Imagery · bukan real-time</small></span></label>' +
        '</div><div id="sigapBasemapFixed" hidden><div class="mode-base"><span class="mode-base-check">✓</span><span>Peta Standar</span><small>mode analisis</small></div></div>' +
        '<div class="mode-foot">Mengganti mode mengembalikan tampilan ke seluruh wilayah.</div>' +
        '<div class="mode-foot"><a href="../index.html">← Beranda</a> · <a href="../index.html#informasi">Informasi &amp; keterbatasan data</a></div>' +
        '<div class="mode-foot">Radius 3 km adalah jarak lurus. Status operasional berdasarkan jadwal, bukan real-time. Bukan layanan resmi Pertamina.</div>' +
      '</div>';
    modePanelBody = d.querySelector(".mode-body");
    modePanelBody.querySelectorAll('input[name="sigapBasemap"]').forEach(function (input) {
      input.addEventListener("change", function () { if (this.checked) gantiBasemap(this.value); });
    });
    d.querySelector('#aksaraCountyNames').addEventListener('change',function(){supportNames.county=this.checked;refreshAreaLabels();jadwalkanLabelJalan();});
    d.querySelector('#aksaraDistrictNames').addEventListener('change',function(){supportNames.district=this.checked;refreshAreaLabels();jadwalkanLabelJalan();});
    d.querySelector("#areaNames").addEventListener("change",function(){showAreaNames=this.checked;refreshAreaLabels();});
    if (window.innerWidth > 760) {
      d.classList.add("terbuka");
      d.querySelector(".mode-trigger").setAttribute("aria-expanded", "true");
    }
    L.DomEvent.disableClickPropagation(d);
    L.DomEvent.disableScrollPropagation(d);
    d.querySelector(".mode-trigger").addEventListener("click", function () {
      var membuka = !d.classList.contains("terbuka");
      if (membuka && window.innerWidth <= 760) {
        sheetStateBeforeMode = sheetState;
        modePanelOpen = true;
        setSheetState("compact");
        modePanelBody.scrollTop = 0;
      }
      d.classList.toggle("terbuka", membuka);
      this.setAttribute("aria-expanded", d.classList.contains("terbuka") ? "true" : "false");
      if (!membuka && window.innerWidth <= 760) {
        modePanelOpen = false;
        var stateToRestore = sheetStateBeforeMode || "compact";
        sheetStateBeforeMode = null;
        setSheetState(stateToRestore);
      }
    });
    Array.prototype.forEach.call(modePanelBody.querySelectorAll('input[name="modePeta"]'), function (input) {
      input.addEventListener("change", function () {
        if (this.checked) { if (window.innerWidth <= 760) sheetStateBeforeMode = "closed"; setMapMode(this.value); }
      });
    });
    Array.prototype.forEach.call(modePanelBody.querySelectorAll("[data-support-layer]"), function (input) {
      input.addEventListener("change", function () {
        updateSupportLayer(this);
      });
    });
    return d;
  };
  modeControl.addTo(map);

  // ---------- 12. LEGENDA DINAMIS ----------
  var legenda = L.control({ position: "topright" });
  legenda.onAdd = function () {
    var d = L.DomUtil.create("div", "legenda");
    if (window.innerWidth < 760) d.classList.add("tutup");
    d.innerHTML =
      '<div class="leg-head"><span><span class="sigap-wide-label">Keterangan Peta</span><span class="sigap-phone-label">Legenda</span></span>' + ikon(ICON.chev, 14) + '</div>' +
      '<div class="leg-body"></div>';
    legendBody = d.querySelector(".leg-body");
    L.DomEvent.disableClickPropagation(d);
    d.querySelector(".leg-head").addEventListener("click", function () {
      d.classList.toggle("tutup");
    });
    renderLegend();
    return d;
  };
  legenda.addTo(map);
  var aksaraRequestedMode = new URLSearchParams(window.location.search).get("aksaraMode");
  setMapMode(aksaraRequestedMode && Object.prototype.hasOwnProperty.call(modeDefinitions, aksaraRequestedMode) ? aksaraRequestedMode : "persebaran");
  map.on("zoomend", gayaJalanPendukung);
  map.on("zoomstart", hapusLabelJalan);
  map.on("zoomend moveend resize", jadwalkanLabelJalan);

  // Gunakan kontrol zoom bawaan QGIS, bukan membuat duplikat.
  var sigapZoom = typeof zoomControl !== "undefined" && zoomControl && zoomControl.setPosition
    ? zoomControl : map.zoomControl;
  if (!sigapZoom) sigapZoom = L.control.zoom({position:"bottomright"}).addTo(map);
  else sigapZoom.setPosition("bottomright");
  sigapZoom.getContainer().classList.add("sigap-zoom");
  // Map-first mobile controls. Reuse original navigation and GPS handlers.
  var phoneMenu = document.createElement("button");
  phoneMenu.id = "sigapPhoneMenu";
  phoneMenu.type = "button";
  phoneMenu.setAttribute("aria-label", "Buka navigasi");
  phoneMenu.setAttribute("aria-expanded", "false");
  phoneMenu.innerHTML = ikon('<path d="M4 6h16M4 12h16M4 18h16"/>', 21);
  elIdentityPanel.appendChild(phoneMenu);
  var phoneGPS = document.createElement("button");
  phoneGPS.id = "sigapPhoneGPS";
  phoneGPS.type = "button";
  phoneGPS.title = "Gunakan lokasi saya";
  phoneGPS.setAttribute("aria-label", phoneGPS.title);
  phoneGPS.innerHTML = ikon(ICON.nav, 21);
  document.body.appendChild(phoneGPS);
  function closePhoneNav() {
    document.body.classList.remove("sigap-nav-open");
    phoneMenu.setAttribute("aria-expanded", "false");
  }
  function closeMapMenus() {
    var m = document.querySelector(".mode-control.terbuka .mode-trigger");
    var l = document.querySelector(".legenda:not(.tutup) .leg-head");
    if (m) m.click();
    if (l) l.click();
  }
  phoneMenu.addEventListener("click", function () {
    var next = !document.body.classList.contains("sigap-nav-open");
    closeMapMenus();
    document.body.classList.toggle("sigap-nav-open", next);
    phoneMenu.setAttribute("aria-expanded", String(next));
  });
  phoneGPS.addEventListener("click", function () { closePhoneNav(); closeMapMenus(); mintaLokasi(); });
  document.querySelector(".mode-trigger").addEventListener("click", closePhoneNav);
  document.querySelector(".leg-head").addEventListener("click", closePhoneNav);
  document.getElementById("cari").addEventListener("focus", function () { if (window.innerWidth <= 760) { closePhoneNav(); closeMapMenus(); } });
  map.on("click", closePhoneNav);
  document.addEventListener("keydown", function(e) { if(e.key === "Escape" && window.innerWidth <= 760) { closePhoneNav(); closeMapMenus(); } });
  window.addEventListener("resize", function(){ if(window.innerWidth > 760) closePhoneNav(); });
  var phoneLegendIcon = document.createElement("span");
  phoneLegendIcon.className = "sigap-phone-legend-icon";
  phoneLegendIcon.innerHTML = ikon('<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>', 21);
  document.querySelector(".leg-head").prepend(phoneLegendIcon);
  document.querySelector(".mode-trigger").setAttribute("title", "Mode peta");
  document.querySelector(".leg-head").setAttribute("aria-label", "Legenda peta");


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

  map.on("zoomend", function () {
    daftarTitik.forEach(setIkon);
  });

  perbarui();
  setInterval(perbarui, 60000);

  var aksaraStartupEpoch=aksaraModeEpoch;
  setTimeout(function () {
    if(aksaraStartupEpoch!==aksaraModeEpoch)return;
    map.invalidateSize({pan:false});
    if(aksaraIncomingView){
      map.setView([aksaraIncomingView.lat,aksaraIncomingView.lng],Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),aksaraIncomingView.zoom)),{animate:false});
    } else if(fasilitasTerpilih){
      // Explicit station deep-link still works, unlike implicit session restore.
      var t=fasilitasTerpilih;
      map.setView(t.layer.getLatLng(),16,{animate:false});
      if(grup && typeof grup.zoomToShowLayer==="function")grup.zoomToShowLayer(t.layer,function(){if(aksaraStartupEpoch===aksaraModeEpoch)bukaPopup(t);});
      else bukaPopup(t);
    } else {
      aksaraOverview();
    }
    aksaraUpdate3dLink();
    refreshAreaLabels();
  }, 300);
}

// ---------- MUAT FONT, LALU JALANKAN ----------
var sudahMulai = false;
function jalankan() {
  if (sudahMulai) return;
  sudahMulai = true;
  mulai();
}
muatCSS("https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap");
muatCSS("css/MarkerCluster.css");
if (typeof L.markerClusterGroup === "function") jalankan();
else muatJS("js/leaflet.markercluster.js", jalankan, jalankan);


// ============================================================
// WEBGIS BANJAR BAKULA
// PENYEMPURNAAN VISUAL DESKTOP & MOBILE
// ============================================================

(function () {
  "use strict";

  function upgradeVisual() {
    const panel = document.getElementById("panel");
    const identity = document.getElementById("identityPanel");

    if (!panel || !identity) return false;

    if (document.getElementById("banjar-visual-refinement")) {
      return true;
    }

    const style = document.createElement("style");
    style.id = "banjar-visual-refinement";

    style.textContent = `

    /* ========================================
       1. DESIGN SYSTEM
    ======================================== */

    :root {
      --primary: #0f292e;
      --accent: #059669;
      --accent-hover: #047857;
      --surface: #ffffff;
      --surface-soft: #f4f7f6;
      --border: #e1e9e7;
      --muted: #64748b;
      --shadow: 0 8px 24px rgba(15,41,46,.12);
      --radius: 16px;
    }

    html, body {
      font-family: "Plus Jakarta Sans",
        "Segoe UI", sans-serif;
      margin: 0;
      padding: 0;
    }

    #map {
      padding: 0 !important;
    }

    button, input, select {
      font-family: inherit;
    }

    button {
      -webkit-tap-highlight-color: transparent;
    }

    button:focus-visible,
    a:focus-visible,
    select:focus-visible {
      outline: 2px solid #059669;
      outline-offset: 2px;
    }

    /* ========================================
       2. PANEL UTAMA
    ======================================== */

    #identityPanel,
    #panel,
    .mode-control,
    .legenda {
      background: rgba(255,255,255,.97);
      border: 1px solid var(--border);
      box-shadow: var(--shadow);
    }

    #panel {
      border-radius: 16px;
    }

    #pBody {
      min-height: 0;
      scrollbar-width: thin;
      scrollbar-color: #c6d4d1 transparent;
    }

    #pBody::-webkit-scrollbar {
      width: 5px;
    }

    #pBody::-webkit-scrollbar-thumb {
      background: #c6d4d1;
      border-radius: 10px;
    }

    .p-head h1 {
      font-weight: 800;
      letter-spacing: -.025em;
    }

    .p-head p {
      font-weight: 500;
    }

    .logo {
      border: 1px solid rgba(255,255,255,.18);
    }

    /* ========================================
       3. SEARCH BOX
    ======================================== */

    .cari input {
      border: 1px solid var(--border);
      background: #f4f7f6;
      min-height: 44px;
      border-radius: 11px;
      transition: all .2s ease;
    }

    .cari input:focus {
      background: #ffffff;
      border-color: var(--accent);
      box-shadow: 0 0 0 3px rgba(5,150,105,.12);
    }

    .cari input::placeholder {
      color: #849397;
    }

    .cari svg {
      color: #64748b;
    }

    /* ========================================
       4. FILTER
    ======================================== */

    .lbl,
    .analysis-select label,
    .mode-section-title {
      color: #52656a;
      font-size: 10.5px;
      letter-spacing: .07em;
      font-weight: 800;
    }

    .seg {
      padding: 4px;
      border-radius: 11px;
      background: #edf2f1;
    }

    .seg button {
      min-height: 34px;
      border-radius: 8px;
      font-weight: 700;
    }

    .seg button.aktif {
      background: var(--primary);
      color: #ffffff;
      box-shadow: none;
    }

    .seg button:not(.aktif):hover {
      background: rgba(255,255,255,.8);
      color: var(--primary);
    }

    .sel select,
    .analysis-select select {
      border: 1px solid var(--border);
      background-color: #f4f7f6;
      border-radius: 11px;
      min-height: 42px;
    }

    /* ========================================
       5. TOMBOL GPS
    ======================================== */

    #btnTerdekat {
      background: linear-gradient(
        135deg,
        #059669,
        #047857
      );
      border-radius: 12px;
      padding: 13px;
      min-height: 48px;
      box-shadow: 0 5px 14px rgba(5,150,105,.20);
    }

    #btnTerdekat:hover {
      background: #047857;
      box-shadow: 0 7px 18px rgba(5,150,105,.25);
    }

    #btnTerdekat:active {
      transform: scale(.99);
    }

    /* ========================================
       6. STATISTIK
    ======================================== */

    .stats {
      gap: 8px;
      margin-top: 16px;
      margin-bottom: 16px;
    }

    .stat {
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 7px 10px;
      box-shadow: none;
    }

    .stat b {
      font-size: 26px;
      font-weight: 800;
    }

    .stat span {
      margin-top: 7px;
      font-size: 10px;
      line-height: 1.4;
    }

    .stat i {
      height: 3px;
      border-radius: 10px;
      margin-top: 10px;
    }

    .hero {
      border: 1px solid var(--border);
      border-radius: 14px;
      box-shadow: none;
    }

    .hero .bar {
      height: 7px;
    }

    /* ========================================
       7. KARTU DAFTAR PENYALUR
    ======================================== */

    .list-head {
      font-size: 13px;
      color: var(--primary);
      font-weight: 800;
      padding-bottom: 8px;
      border-bottom: 1px solid var(--border);
    }

    #daftar {
      gap: 9px;
    }

    .item {
      padding: 13px;
      border: 1px solid var(--border);
      border-radius: 13px;
      background: #ffffff;
      box-shadow: none;
      transition: all .18s ease;
    }

    .item:hover {
      border-color: #94c8b7;
      background: #fcfefd;
      box-shadow: 0 5px 15px rgba(15,41,46,.07);
      transform: translateY(-1px);
    }

    .item .nm {
      font-size: 13.5px;
      line-height: 1.45;
      font-weight: 800;
      color: var(--primary);
      overflow-wrap: anywhere;
    }

    .item .meta {
      font-size: 11.5px;
      line-height: 1.5;
      color: #64748b;
    }

    .item .r3 {
      flex-wrap: wrap;
      padding-top: 9px;
      border-top: 1px solid #edf2f1;
    }

    .item .stt {
      flex: 1 1 120px;
    }

    .item .detail-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .detail-pill {
      background: #ffffff;
      border: 1px solid #dbe5e2;
      color: var(--primary);
      border-radius: 8px;
      min-height: 28px;
    }

    .detail-pill:hover {
      background: #f1f7f4;
      border-color: #94c8b7;
    }

    .rute-pill {
      border-radius: 8px;
      padding: 6px 10px;
      background: #ecfdf5;
      color: #047857 !important;
      font-weight: 700;
    }

    .pill {
      font-weight: 700;
      padding: 4px 9px;
    }

    .kode {
      background: #edf2f1;
      color: #52656a;
      border-radius: 5px;
    }

    /* ========================================
       8. MODE ANALISIS
    ======================================== */

    .mode-control {
      border-radius: 14px;
      overflow: hidden;
    }

    .mode-trigger {
      min-height: 44px;
      padding: 12px 14px;
      box-sizing: border-box;
      font-weight: 800;
    }

    .mode-option {
      margin-bottom: 3px;
      border-radius: 9px;
      border: 1px solid transparent;
    }

    .mode-option:hover {
      background: #f3f7f5;
    }

    .mode-option:has(input:checked) {
      background: #ecfdf5;
      border-color: #b9e5d2;
    }

    .mode-option strong {
      font-size: 11.5px;
      line-height: 1.45;
    }

    .mode-option small {
      font-size: 10px;
      color: #64748b;
    }

    .mode-body,
    .leg-body {
      scrollbar-width: thin;
    }

    .mode-support label {
      border-radius: 8px;
    }

    /* ========================================
       9. PANEL ANALISIS WILAYAH
    ======================================== */

    .analysis-title {
      font-size: 17px;
      font-weight: 800;
      letter-spacing: -.02em;
    }

    .analysis-description {
      font-size: 12px;
      line-height: 1.65;
    }

    .analysis-metric {
      border: 1px solid var(--border);
      border-radius: 12px;
      box-shadow: none;
    }

    .analysis-metric strong {
      font-weight: 800;
    }

    .analysis-metric.is-percent {
      background: #f0fdf7;
      border-color: #c5e8d8;
    }

    .analysis-item {
      border: 1px solid var(--border);
      box-shadow: none;
    }

    .analysis-item:hover {
      border-color: #94c8b7;
      box-shadow: 0 4px 12px rgba(15,41,46,.08);
    }

    .analysis-rank {
      background: #ecfdf5;
      color: #047857;
    }

    .analysis-list-title {
      font-size: 12.5px;
      line-height: 1.6;
    }

    /* ========================================
       10. LEGENDA PETA
    ======================================== */

    .legenda {
      border-radius: 14px;
    }

    .leg-head {
      min-height: 42px;
      box-sizing: border-box;
      padding: 11px 13px;
      font-size: 12.5px;
    }

    .leg-body {
      padding: 3px 13px 13px;
      gap: 9px;
    }

    .leg-row {
      font-size: 11.5px;
    }

    .leg-section-title {
      color: #64748b;
      font-size: 10px;
      font-weight: 800;
    }

    .leg-note {
      line-height: 1.5;
    }

    .dot {
      width: 10px;
      height: 10px;
    }

    /* ========================================
       11. POPUP INFORMASI
    ======================================== */

    .leaflet-popup-content-wrapper {
      border-radius: 15px;
      border: 1px solid #e1e9e7;
      box-shadow: 0 12px 35px rgba(15,41,46,.17);
    }

    .leaflet-popup-content {
      overflow-wrap: anywhere;
      margin: 15px;
    }

    .pop-judul {
      font-size: 15px;
      line-height: 1.4;
      font-weight: 800;
      color: var(--primary);
    }

    .pop table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 12px;
    }

    .pop td {
      padding: 7px 8px 7px 0;
      border-bottom: 1px solid #edf2f1;
      line-height: 1.5;
    }

    .pop td:first-child {
      color: #64748b;
    }

    .pop .rute-pill {
      margin-top: 13px;
    }

    /* ========================================
       12. KONTROL PETA
    ======================================== */

    .leaflet-bar {
      border: 1px solid var(--border) !important;
      border-radius: 10px !important;
      box-shadow: var(--shadow) !important;
    }

    .leaflet-bar a {
      background: #ffffff !important;
      color: var(--primary) !important;
    }

    .leaflet-bar a:hover {
      color: var(--accent) !important;
      background: #f1f7f4 !important;
    }

    .info-btn {
      border: 1px solid var(--border);
      border-radius: 10px;
    }

    .info-box {
      border: 1px solid var(--border);
      line-height: 1.6;
    }

    /* ========================================
       13. DESKTOP
    ======================================== */

    @media (min-width: 761px) {

      #identityPanel {
        top: 0;
        left: 0;
        right: 0;
        width: 100%;
        max-width: none;
        height: 68px;
        border: none;
        border-radius: 0;
        background: #0f292e;
        color: #ffffff;
        z-index: 1100;
        box-shadow: 0 3px 15px rgba(15,41,46,.15);
      }

      #identityPanel .p-head {
        padding: 12px 20px;
      }

      #identityPanel .p-head h1 {
        color: #ffffff;
        font-size: 17px;
      }

      #identityPanel .p-head p {
        color: #b9d6d0;
      }

      #panel {
        top: 82px;
        left: 16px;
        bottom: 16px;
        width: 380px;
        padding-top: 16px;
      }

      #pillWaktu {
        top: 16px;
        right: 20px;
        background: #25464b;
        color: #ffffff;
        box-shadow: none;
        border: 1px solid rgba(255,255,255,.08);
      }

      #pillWaktu svg {
        color: #a7f3d0;
      }

      body > .view-switch {
        position: fixed;
        z-index: 1201;
        top: 15px;
        left: 50%;
        transform: translateX(-50%);
        width: 120px;
        margin: 0;
        background: #25464b;
        border: 1px solid rgba(255,255,255,.08);
      }

      body > .view-switch a,
      body > .view-switch span {
        color: #d9ebe7 !important;
      }

      body > .view-switch [aria-current="page"] {
        background: #ffffff;
        color: #0f292e !important;
      }

      body > .view-switch a:hover {
        background: #ffffff;
        color: #0f292e !important;
      }

      .reset-view-control,
      .info-ctl {
        top: 82px;
      }

      .leaflet-top.leaflet-right {
        top: 128px;
      }

      .mode-control,
      .legenda {
        width: 300px;
      }

      .mode-body {
        max-height: min(34vh, 300px);
      }

      .leg-body {
        max-height: min(22vh, 200px);
      }
    }

    /* ========================================
       14. TABLET DAN LAPTOP KECIL
    ======================================== */

    @media (min-width: 761px)
    and (max-width: 1050px) {

      #panel {
        width: 310px;
      }

      .mode-control,
      .legenda {
        width: 250px;
      }

      #identityPanel .p-head h1 {
        font-size: 14px;
      }

      body > .view-switch {
        width: 90px;
      }

      #pillWaktu {
        font-size: 10px;
      }
    }

    /* ========================================
       15. TAMPILAN HP
    ======================================== */

    @media (max-width: 760px) {

      #map {
        height: 100dvh !important;
      }

      #identityPanel {
        top: 68px;
        right: 104px;
        border-radius: 12px;
      }

      #identityPanel .p-head {
        padding: 8px 10px;
      }

      #identityPanel .p-head h1 {
        font-size: clamp(11px, 3.1vw, 14px);
      }

      #identityPanel .p-head p {
        font-size: 10px;
      }

      #panel {
        border-radius: 20px 20px 12px 12px;
        box-shadow: 0 -5px 25px rgba(15,41,46,.12);
      }

      #pillWaktu {
        top: auto;
        bottom: 3px;
        left: auto;
        right: 12px;
        z-index: 1000;
        padding: 2px 6px;
        font-size: 9px;
        box-shadow: none;
      }

      .mode-control,
      .legenda {
        width: min(318px, calc(100vw - 24px));
      }

      .mode-option,
      .mode-support label {
        min-height: 34px;
        box-sizing: border-box;
      }

      .item .nm {
        overflow-wrap: anywhere;
      }

      .cari input {
        min-height: 48px;
        background: rgba(255,255,255,.98);
      }

      .leaflet-popup-content {
        max-width: min(
          290px,
          calc(100vw - 54px)
        );
      }

      .analysis-metrics {
        gap: 7px;
      }

      .analysis-metric {
        padding: 10px;
      }

      .analysis-metric strong {
        font-size: 15px;
      }

      #panel[data-sheet-state="compact"]
      #hasilTerdekat .item {
        padding: 4px 8px;
      }
    }

    /* ========================================
       16. ANIMASI AKSESIBEL
    ======================================== */

    @media (prefers-reduced-motion: reduce) {
      .item,
      .analysis-item,
      .seg button,
      #panel,
      #btnTerdekat {
        transition: none !important;
      }
    }

    `;

    document.head.appendChild(style);

    // ========================================
    // PINDAHKAN NAVIGASI 2D / 3D
    // ========================================

    const nav = panel.querySelector(".view-switch");

    function aturNavigasi() {
      if (nav && nav.parentElement !== document.body) document.body.appendChild(nav);
    }

    aturNavigasi();

    window.addEventListener("resize", aturNavigasi);

    // Refresh ukuran peta Leaflet

    if (typeof map !== "undefined") {
      map.invalidateSize({ pan: false });
    }

    console.log("WebGIS Banjar Bakula: visual berhasil diperbarui.");

    return true;
  }

  // Menunggu panel utama selesai dibentuk
  // oleh status.js asli.

  if (!upgradeVisual()) {

    const observer = new MutationObserver(function () {

      if (upgradeVisual()) {
        observer.disconnect();
      }

    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

})();

(function(){
  var style=document.createElement('style');
  style.textContent=`
  .coverage-clean-labels .css_Bataswilayah_2,.coverage-clean-labels .css_BatasKecamatan_3,.coverage-clean-labels .css_Persenluarjangkauanperkabupatenkota_0,.coverage-clean-labels .css_Persenluarjangkauanperkecamatan_1{display:none!important}
  #analysisSidebar .uniform-summary{--summary-accent:#0d9488;--summary-tint:#f0fdf7;--summary-border:#b9e5d6}
  #analysisSidebar .focus-outside{--summary-accent:#9a521f;--summary-tint:#fff6ec;--summary-border:#f0d3b8}
  #analysisSidebar .uniform-donut{display:flex;align-items:center;gap:14px;padding:12px 10px;background:#fff;border-radius:12px;min-height:106px;box-sizing:border-box}
  #analysisSidebar .uniform-ring{width:86px;height:86px;flex:0 0 86px;border-radius:50%;display:grid;place-items:center}
  #analysisSidebar .uniform-ring>div{width:62px;height:62px;background:white;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:12px;font-variant-numeric:tabular-nums}
  #analysisSidebar .uniform-donut-copy{display:grid;gap:5px;font-size:12px;line-height:1.35}
  #analysisSidebar .uniform-donut-copy span{color:#475569;font-size:11px}
  #analysisSidebar .uniform-summary .analysis-metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:12px 0 18px;align-items:stretch}
  #analysisSidebar .uniform-summary .analysis-metric{display:flex;flex-direction:column;justify-content:flex-start;min-height:108px;box-sizing:border-box;padding:10px 8px;border-radius:12px;min-width:0}
  #analysisSidebar .uniform-summary .analysis-metric>span{font-size:10.5px;line-height:1.3;min-height:41px;overflow-wrap:normal}
  #analysisSidebar .uniform-summary .analysis-metric>strong{font-size:clamp(13px,1.1vw,17px);line-height:1.15;letter-spacing:-.035em;margin-top:5px;font-weight:800;white-space:nowrap;font-variant-numeric:tabular-nums}
  #analysisSidebar .uniform-summary .uniform-unit{font-size:11px;line-height:1.1;color:#475569;margin-top:3px;font-weight:600}
  #analysisSidebar .uniform-summary .is-percent{background:var(--summary-tint);border-color:var(--summary-border)}
  #analysisSidebar .uniform-summary .is-percent>strong{color:var(--summary-accent)}
  #analysisSidebar .analysis-item{align-items:center;min-height:62px;box-sizing:border-box}
  #analysisSidebar .analysis-percent{font-variant-numeric:tabular-nums;flex-shrink:0;text-align:right}
  `;document.head.appendChild(style);
})();

(function(){var st=document.createElement('style');st.textContent=`
.css_Persenluarjangkauanperkabupatenkota_0 > div,.css_Persenluarjangkauanperkecamatan_1 > div,.css_Persenluarjangkauanperkabupatenkota_0 > div.dark-area,.css_Persenluarjangkauanperkecamatan_1 > div.dark-area{color:#111111!important;font-weight:800!important;-webkit-text-stroke:0!important;text-shadow:.8px 0 #fff,-.8px 0 #fff,0 .8px #fff,0 -.8px #fff,.55px .55px #fff,-.55px -.55px #fff,.55px -.55px #fff,-.55px .55px #fff!important}
#analysisSidebar .uniform-summary .analysis-metric>strong{color:#111827!important}
@media(min-width:761px){.leaflet-top.leaflet-right .mode-control{width:350px;max-width:calc(100vw - 24px)}.leaflet-top.leaflet-right .mode-control.terbuka .mode-body{max-height:calc(100dvh - 235px);overflow-y:auto}.leaflet-top.leaflet-right:has(.mode-control.terbuka) .legenda .leg-body{max-height:100px;overflow-y:auto}}
.mode-control .mode-option strong{font-size:12px;line-height:1.35}.mode-control .mode-option small{font-size:11px;line-height:1.3}.mode-control .mode-section-title{letter-spacing:.055em}
`;document.head.appendChild(st);})();

// AKSARA Bakula: panel kanan ringkas, ruang untuk legenda dan zoom.
(function(){
 const style=document.createElement('style');
 style.textContent=`
 .leaflet-top.leaflet-right .mode-control,.leaflet-top.leaflet-right .legenda{box-sizing:border-box;width:350px;max-width:calc(100vw - 24px)}
 .leaflet-top.leaflet-right .mode-control.terbuka{max-height:none!important}
 .leaflet-top.leaflet-right .mode-control.terbuka .mode-body{box-sizing:border-box;max-height:var(--mode-room,240px)!important;overflow-y:auto;overscroll-behavior:contain;min-height:0}
 .leaflet-top.leaflet-right .legenda .leg-body{box-sizing:border-box;max-height:var(--legend-room,145px)!important;overflow-y:auto;overscroll-behavior:contain;min-height:0}
 .leaflet-bottom.leaflet-right .sigap-zoom{display:flex!important;visibility:visible!important;opacity:1!important;flex-direction:row;clear:both;margin:0 12px 8px 0!important;pointer-events:auto;overflow:hidden}
 .sigap-zoom a{width:38px!important;height:38px!important;line-height:38px!important;font-size:22px!important;font-weight:700;background:#fff!important;color:#17634B!important;border-bottom:0!important}
 .sigap-zoom a:first-child{border-right:1px solid #DADDD9!important;border-radius:0!important}
 .sigap-zoom a:last-child{border-radius:0!important}
 .sigap-zoom a.leaflet-disabled{color:#9CA3AF!important;background:#F5F5F5!important}
 @media(max-width:760px){.leaflet-top.leaflet-right .mode-control,.leaflet-top.leaflet-right .legenda{width:min(350px,calc(100vw - 24px))}}
 `;document.head.appendChild(style);
 function init(){
  const m=document.querySelector('.mode-control'),l=document.querySelector('.legenda'),z=document.querySelector('.sigap-zoom');
  if(!m||!l||!z)return false;
  const mb=m.querySelector('.mode-body'),lb=l.querySelector('.leg-body'),panel=document.getElementById('panel');let pending=false;
  function layout(){
   pending=false;
   const mapEl=m.closest('.leaflet-container');if(!mapEl)return;
   const mobile=window.innerWidth<=760;
   const bottom=Math.min(window.innerHeight,mapEl.getBoundingClientRect().bottom,z.getBoundingClientRect().top,mobile&&panel?panel.getBoundingClientRect().top:Infinity);
   const top=m.getBoundingClientRect().top;
   const mh=m.querySelector('.mode-trigger').getBoundingClientRect().height;
   const lh=l.querySelector('.leg-head').getBoundingClientRect().height;
   const available=Math.max(0,Math.floor(bottom-top-mh-lh-32));
   const modeOpen=m.classList.contains('terbuka'),legendOpen=!l.classList.contains('tutup');
   if (mobile) return;
   const modeNeed=modeOpen?mb.scrollHeight:0,legendNeed=legendOpen?lb.scrollHeight:0;
   let legendRoom=legendOpen?Math.min(legendNeed,modeOpen?Math.max(0,Math.floor(available*.30)):available):0;
   let modeRoom=modeOpen?Math.min(modeNeed,Math.max(0,available-legendRoom)):0;
   legendRoom=legendOpen?Math.min(legendNeed,Math.max(0,available-modeRoom)):0;
   m.style.setProperty('--mode-room',modeRoom+'px');l.style.setProperty('--legend-room',legendRoom+'px');
  }
  function queue(){if(!pending){pending=true;requestAnimationFrame(layout);}}
  const mo=new MutationObserver(queue);mo.observe(m,{attributes:true,attributeFilter:['class']});mo.observe(l,{attributes:true,attributeFilter:['class']});mo.observe(lb,{childList:true,subtree:true,characterData:true});
  if(panel)mo.observe(panel,{attributes:true,attributeFilter:['data-sheet-state']});
  window.addEventListener('resize',queue);
  if(window.ResizeObserver){const ro=new ResizeObserver(queue);const mapEl=m.closest('.leaflet-container');if(mapEl)ro.observe(mapEl);if(panel)ro.observe(panel);const corner=z.parentElement;if(corner)ro.observe(corner);}
  queue();return true;
 }
 if(!init()){const obs=new MutationObserver(()=>{if(init())obs.disconnect();});obs.observe(document.body,{childList:true,subtree:true});}
})();


(function () {
    var css = document.createElement('style');
    css.textContent = `
        .view-switch .nav-beranda {
            gap: 5px;
            flex: 1.65;
            white-space: nowrap;
            min-width: 0;
        }

        .view-switch .nav-beranda svg {
            flex-shrink: 0;
        }

        .view-switch .nav-beranda:focus-visible {
            outline: 2px solid #5BC4AE;
            outline-offset: 2px;
        }

        @media (min-width: 761px) {
            body > .view-switch {
                width: 205px !important;
            }

            body > .view-switch .nav-beranda {
                background: #087C65;
                color: #fff !important;
            }

            body > .view-switch .nav-beranda:hover {
                background: #fff;
                color: #0F292E !important;
            }
        }

        @media (max-width: 760px) {
            .view-switch .nav-beranda {
                background: #E1F3EB;
                color: #087C65 !important;
            }
        }
    `;
    document.head.appendChild(css);
})();

// ===== NAVBAR LIGHT THEME — OPSI B =====

(function () {
    const style = document.createElement("style");

    style.textContent = `

        #identityPanel {
            background: #FAFAF8 !important;
            color: #181A1B !important;
            border: 1px solid #DADDD9 !important;
            box-shadow: none !important;
        }

        #identityPanel .p-head h1 {
            color: #181A1B !important;
        }

        #identityPanel .p-head p {
            color: #707573 !important;
        }

        #identityPanel .logo {
            background: #087C50 !important;
            border-radius: 9px;
            box-shadow: none !important;
        }

        #pillWaktu {
            background: #F5F6F3 !important;
            color: #181A1B !important;
            border: 1px solid #CFD6D0 !important;
            box-shadow: none !important;
        }

        #pillWaktu svg {
            color: #17634B !important;
        }

        .view-switch {
            background: #FAFAF8 !important;
            border: 1px solid #CFD6D0 !important;
            border-radius: 16px !important;
            box-shadow: none !important;
        }

        .view-switch a,
      .view-switch span {
          color: #17634B !important;
          font-weight: 700 !important;
          box-shadow: none !important;
          opacity: 1 !important;
      }

        .view-switch [aria-current="page"] {
            background: #D5EAD8 !important;
            color: #124F3C !important;
        }

        .view-switch .nav-beranda {
    background: #EEF4EF !important;
    color: #17634B !important;
    border-left: 1px solid #CFD6D0 !important;
    border-radius: 0 14px 14px 0 !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    gap: 8px !important;
    padding: 0 18px !important;
    min-width: 126px !important;
    font-weight: 700 !important;
    opacity: 1 !important;
}

.view-switch .nav-beranda:hover {
    background: #DDEBE1 !important;
    color: #124F3C !important;
}

.view-switch .nav-beranda svg,
.view-switch .nav-beranda i {
    color: #17634B !important;
    fill: none !important;
    stroke: currentColor !important;
    opacity: 1 !important;
}

        .view-switch a:hover {
            background: #E8F0E9 !important;
            color: #124F3C !important;
        }

        @media (min-width: 761px) {

            #identityPanel {
                border: 0 !important;
                border-bottom: 1px solid #DADDD9 !important;
                border-radius: 0 !important;
            }

            #identityPanel .p-head > div:last-child {
                border-left: 1px solid #CFD6D0;
                padding-left: 12px;
            }

            body > .view-switch {
                width: 235px !important;
            }
        }

        @media (min-width: 761px) and (max-width: 1050px) {
            body > .view-switch {
                width: 205px !important;
            }
        }

    `;

    document.head.appendChild(style);
})();

// ===== PERBAIKAN FINAL NAVBAR =====
(function () {
    const style = document.createElement("style");
    style.textContent = `
        body .view-switch { background: #F7F8F6 !important; border: 1px solid #CFD6D0 !important; gap: 4px !important; padding: 4px !important; box-sizing: border-box !important; }
        body .view-switch > a, body .view-switch > span { color: #124F3C !important; -webkit-text-fill-color: #124F3C !important; opacity: 1 !important; font-weight: 700 !important; text-shadow: none !important; flex: 1 !important; min-width: 0 !important; padding: 8px 12px !important; box-sizing: border-box !important; }
        body .view-switch > [aria-current="page"] { background: #D5EAD8 !important; color: #124F3C !important; }
        body .view-switch > a.nav-beranda { background: #E8F0E9 !important; color: #124F3C !important; -webkit-text-fill-color: #124F3C !important; flex: 1.8 !important; gap: 6px !important; min-width: 0 !important; border-left: 1px solid #CFD6D0 !important; border-radius: 8px !important; }
        body .view-switch > a.nav-beranda svg { stroke: #124F3C !important; fill: none !important; }
        body .view-switch > a:hover { background: #C4E2CD !important; color: #124F3C !important; }
        @media (min-width: 761px) { body > .view-switch { width: 250px !important; } }
    `;
    document.head.appendChild(style);
})();

// ===== AKSARA Bakula: tata letak mobile, tanpa mengubah data atau simbol =====
(function () {
  const style = document.createElement("style");
  style.id = "sigap-mobile-layout";
  style.textContent = `
    .sigap-phone-label {display:none;}
    #sigapCloseSheet,#sigapOpenSheet {display:none;}
    @media (max-width:760px) {
      #panel[data-sheet-state="closed"] {display:none!important;}
      #panel .sheet-handle {height:36px!important;min-height:36px!important;}
      #sigapCloseSheet {display:flex;position:absolute;top:3px;right:8px;width:34px;height:30px;align-items:center;justify-content:center;border:0;border-radius:8px;background:#edf3ef;color:#17634B;font-size:23px;line-height:1;cursor:pointer;z-index:2;}
      #sigapOpenSheet:not([hidden]) {display:flex;position:fixed;bottom:max(22px,calc(env(safe-area-inset-bottom,0px) + 14px));left:50%;transform:translateX(-50%);align-items:center;justify-content:center;max-width:calc(100vw - 100px);white-space:nowrap;padding:11px 16px;border:1px solid #124F3C;border-radius:999px;background:#17634B;color:#fff;font-size:12px;font-weight:700;z-index:1201;box-shadow:0 3px 12px rgba(15,41,46,.16);cursor:pointer;}
      body.sigap-menu-open #sigapOpenSheet {display:none!important;}
    }
    @media (max-width:760px) {
      :root {
        --sigap-top: max(8px, env(safe-area-inset-top, 0px));
        --sigap-menu-top: calc(var(--sigap-top) + 104px);
        --sigap-sheet-offset: 220px;
      }
      body.sigap-facilities {--sigap-menu-top: calc(var(--sigap-top) + 156px);}
      .sigap-wide-label {display:none;}
      .sigap-phone-label {display:inline;}
      #identityPanel {
        top:var(--sigap-top)!important; left:10px!important; right:96px!important;
        width:auto!important; max-width:none!important; height:54px!important;
        border-radius:12px!important; z-index:1300!important;
      }
      #identityPanel .p-head {height:100%;box-sizing:border-box;padding:7px 9px!important;gap:8px!important;}
      #identityPanel .logo {width:34px!important;height:34px!important;flex-shrink:0;}
      #identityPanel .p-head>div:last-child {min-width:0;}
      #identityPanel .p-head h1 {font-size:15px!important;line-height:1.15!important;}
      #identityPanel .p-head p {font-size:10px!important;line-height:1.25!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      body > .view-switch {
        position:fixed!important;top:calc(var(--sigap-top) + 60px)!important;
        left:10px!important;right:10px!important;width:auto!important;
        transform:none!important;margin:0!important;z-index:1300!important;
        height:39px;display:flex!important;align-items:stretch;
      }
      body > .view-switch > a,body > .view-switch > span {min-height:0!important;padding:4px 8px!important;font-size:12px!important;}
      body > .view-switch > a.nav-beranda {flex:1.6!important;}
      body > .cari {top:calc(var(--sigap-top) + 105px)!important;left:10px!important;right:10px!important;z-index:1300!important;}
      body > .cari input {min-height:44px!important;height:44px!important;}
      #pillWaktu {display:none!important;}
      .reset-view-control,.info-ctl {top:calc(var(--sigap-top) + 9px)!important;z-index:1301!important;}
      .reset-view-control {right:53px!important;margin:0!important;}
      .info-ctl {right:10px!important;margin:0!important;}
      .info-box {top:40px!important;right:0!important;width:min(240px,calc(100vw - 24px))!important;}
      #map .leaflet-top.leaflet-right {
        top:var(--sigap-menu-top)!important;left:10px!important;right:10px!important;
        display:flex;gap:8px;align-items:flex-start;z-index:1200!important;
        pointer-events:none;
      }
      #map .leaflet-top.leaflet-right .mode-control,
      #map .leaflet-top.leaflet-right .legenda {
        flex:1 1 0;float:none!important;clear:none!important;width:0!important;
        min-width:0!important;max-width:none!important;margin:0!important;
        overflow:visible!important;backdrop-filter:none!important;
        -webkit-backdrop-filter:none!important;pointer-events:auto;
      }
      #map .mode-trigger,#map .leg-head {height:43px;min-height:43px!important;padding:8px 10px!important;gap:6px!important;font-size:12px!important;white-space:nowrap;}
      #map .mode-control.terbuka .mode-body,#map .legenda:not(.tutup) .leg-body {
        position:fixed!important;top:calc(var(--sigap-menu-top) + 50px)!important;
        left:10px!important;right:10px!important;width:auto!important;
        max-height:max(70px,calc(100dvh - var(--sigap-menu-top) - 190px))!important;
        overflow-y:auto!important;box-sizing:border-box!important;
        background:#fff!important;border:1px solid #DDE5E0;border-radius:12px;
        padding:10px 12px!important;box-shadow:0 8px 24px rgba(15,41,46,.14);
        overscroll-behavior:contain;pointer-events:auto;z-index:1300;
      }
      #panel {
        height:var(--sheet-height, clamp(180px,31dvh,260px))!important;
        max-height:max(100px,calc(100dvh - var(--sigap-menu-top) - 60px))!important;
        bottom:max(8px,env(safe-area-inset-bottom,0px))!important;
        left:10px!important;right:10px!important;top:auto!important;
        padding-top:0!important;z-index:1100!important;
      }
      #panel .sheet-handle {height:36px!important;min-height:36px!important;flex-shrink:0;margin:0 auto!important;}
      #panel #pBody {overflow-y:auto!important;min-height:0;overscroll-behavior:contain;padding:0 12px 12px!important;}
      #panel[data-sheet-state="compact"] #facilitySidebar .list-head {display:block;}
      #analysisSidebar .uniform-summary .analysis-metric {min-height:92px;padding:8px 5px;}
      #analysisSidebar .uniform-summary .analysis-metric>strong {white-space:normal;overflow-wrap:anywhere;font-size:clamp(11px,3.3vw,15px);}
      body.sigap-menu-open #panel {visibility:hidden!important;pointer-events:none!important;}
      #map .leaflet-bottom.leaflet-right {margin-bottom:var(--sigap-sheet-offset)!important;right:0!important;z-index:1000!important;}
      #map .leaflet-bottom.leaflet-right .sigap-zoom {flex-direction:column!important;margin:0 10px 6px 0!important;}
      #map .sigap-zoom a {width:36px!important;height:36px!important;line-height:36px!important;}
      #map .sigap-zoom a:first-child {border-right:0!important;border-bottom:1px solid #DADDD9!important;}
      #map .leaflet-control-attribution {font-size:9px!important;line-height:1.3!important;max-width:calc(100vw - 20px);white-space:normal;}
      #map .leaflet-control-measure {margin-right:10px!important;margin-bottom:6px!important;}
      @media (max-height:520px) {
        #map .mode-control.terbuka .mode-body,#map .legenda:not(.tutup) .leg-body {max-height:max(70px,calc(100dvh - var(--sigap-menu-top) - 100px))!important;}
      }
    }
  `;
  document.head.appendChild(style);
  function init() {
    const panel=document.getElementById('panel'),m=document.querySelector('.mode-control'),l=document.querySelector('.legenda');
    if(!panel||!m||!l)return false;
    const mt=m.querySelector('.mode-trigger'),lt=l.querySelector('.leg-head');
    if(!mt||!lt)return false;
    const mq=window.matchMedia('(max-width:760px)');
    let previousMobile=null, pending=false;
    const mobile=()=>mq.matches;
    function refresh() {
      pending=false;
      const phone=mobile(), opened=phone&&(m.classList.contains('terbuka')||!l.classList.contains('tutup'));
      document.body.classList.toggle('sigap-menu-open',opened);
      lt.setAttribute('aria-expanded',String(!l.classList.contains('tutup')));
      if(phone) {
        const mapRect=document.getElementById('map').getBoundingClientRect();
        const closed=panel.getAttribute('data-sheet-state')==='closed';
        const offset=opened?8:closed?58:Math.max(8,Math.ceil(mapRect.bottom-panel.getBoundingClientRect().top+5));
        document.documentElement.style.setProperty('--sigap-sheet-offset',offset+'px');
      }else document.documentElement.style.removeProperty('--sigap-sheet-offset');
    }
    function queue(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
    function resetOnBreakpoint(){
      const phone=mobile();
      if(phone!==previousMobile){
        previousMobile=phone;
        if(phone){if(m.classList.contains('terbuka'))mt.click();if(!l.classList.contains('tutup'))lt.click();}
        else {if(!m.classList.contains('terbuka'))mt.click();if(l.classList.contains('tutup'))lt.click();}
      }
      queue();
    }
    // Only one menu can be open on a phone. Original click handlers retain sheet state.
    mt.addEventListener('click',function(){if(mobile()&&m.classList.contains('terbuka')&&!l.classList.contains('tutup'))lt.click();queue();});
    lt.addEventListener('click',function(){if(mobile()&&!l.classList.contains('tutup')&&m.classList.contains('terbuka'))mt.click();queue();});
    m.addEventListener('change',function(e){if(mobile()&&e.target.matches('input[name="modePeta"]')&&m.classList.contains('terbuka'))mt.click();queue();});
    lt.setAttribute('role','button');lt.tabIndex=0;
    lt.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();lt.click();}});
    const obs=new MutationObserver(queue);[m,l].forEach(el=>obs.observe(el,{attributes:true,attributeFilter:['class']}));
    obs.observe(panel,{attributes:true,attributeFilter:['data-sheet-state']});
    if(window.ResizeObserver){const ro=new ResizeObserver(queue);ro.observe(panel);ro.observe(document.getElementById('map'));}
    window.addEventListener('resize',resetOnBreakpoint);
    if(mq.addEventListener)mq.addEventListener('change',resetOnBreakpoint);
    resetOnBreakpoint();return true;
  }
  if(!init()){const obs=new MutationObserver(function(){if(init())obs.disconnect();});obs.observe(document.body,{childList:true,subtree:true});}
})();

// ===== POSISI ATRIBUSI PETA MOBILE =====
(function () {
    const style = document.createElement("style");

    style.textContent = `
        @media (max-width: 760px) {

            .leaflet-control-attribution {
                position: fixed !important;
                bottom: 0 !important;
                right: 0 !important;
                left: auto !important;
                margin: 0 !important;
                padding: 2px 5px !important;
                font-size: 9px !important;
                line-height: 1.3 !important;
                border-radius: 4px 0 0 0 !important;
                background: rgba(255,255,255,.92) !important;
                box-shadow: none !important;
                max-width: 100% !important;
                white-space: normal !important;
                z-index: 1300 !important;
            }
        }
    `;

    document.head.appendChild(style);
})();
// ===== AKSARA Bakula: mobile map-first =====
(function(){
  var style=document.createElement("style");
  style.textContent=`
  #sigapPhoneMenu,#sigapPhoneGPS,.sigap-phone-legend-icon{display:none;}
  @media(max-width:760px){
    body{--sigap-menu-top:calc(var(--sigap-top) + 58px)!important;}
    body.sigap-facilities{--sigap-menu-top:calc(var(--sigap-top) + 108px)!important;}
    #identityPanel{right:10px!important;height:46px!important;}
    #identityPanel .p-head{padding-right:48px!important;}
    #identityPanel .p-head p{font-size:9px!important;}
    #sigapPhoneMenu,#sigapPhoneGPS{display:flex;align-items:center;justify-content:center;border:1px solid #dce5df;background:#fff;color:#17634B;border-radius:11px;width:42px;height:42px;cursor:pointer;box-shadow:0 3px 12px #0f292e18;}
    #sigapPhoneMenu{position:absolute;right:3px;top:2px;border:0;box-shadow:none;}
    body > .view-switch{display:none!important;top:calc(var(--sigap-top) + 52px)!important;left:auto!important;right:10px!important;width:min(245px,calc(100vw - 20px))!important;height:auto!important;flex-direction:column;z-index:1450!important;box-shadow:0 8px 24px #0f292e26;}
    body.sigap-nav-open > .view-switch{display:flex!important;}
    body > .view-switch > a,body > .view-switch > span{min-height:40px!important;}
    body > .cari{top:calc(var(--sigap-top) + 52px)!important;}
    body > .cari input{border-radius:24px!important;}
    #map .leaflet-top.leaflet-right{left:auto!important;right:10px!important;top:var(--sigap-menu-top)!important;display:flex!important;flex-direction:column;gap:6px;align-items:flex-end;}
    #map .leaflet-top.leaflet-right .mode-control,#map .leaflet-top.leaflet-right .legenda{width:44px!important;min-width:44px!important;flex:none!important;border-radius:12px!important;max-height:none!important;}
    #map .mode-trigger,#map .leg-head{width:42px!important;height:42px!important;padding:0!important;justify-content:center!important;}
    #map .mode-trigger > span,#map .mode-trigger .mode-chevron,#map .leg-head > span:not(.sigap-phone-legend-icon),#map .leg-head > svg{display:none!important;}
    .sigap-phone-legend-icon{display:flex;color:#17634B;}
    #map .mode-control.terbuka .mode-body,#map .legenda:not(.tutup) .leg-body{top:var(--sigap-menu-top)!important;right:62px!important;left:10px!important;max-height:calc(100dvh - var(--sigap-menu-top) - 28px)!important;}
    #map .reset-view-control,#map .info-ctl{position:static!important;float:none!important;clear:none!important;margin:0!important;order:3;}
    #map .reset-view-control a,#map .info-btn{width:44px!important;height:42px!important;line-height:42px!important;border-radius:12px!important;}
    #map .info-box{right:52px!important;top:auto!important;max-width:calc(100vw - 85px)!important;}
    #sigapPhoneGPS{position:fixed;right:10px;bottom:calc(var(--sigap-sheet-offset,58px) + 132px);z-index:1101;}
    body:not(.sigap-facilities) #sigapPhoneGPS,body.sigap-menu-open #sigapPhoneGPS{display:none!important;}
    #panel{max-height:calc(100dvh - var(--sigap-top) - 66px)!important;}
    body.sigap-facilities #panel{max-height:calc(100dvh - var(--sigap-top) - 112px)!important;}
    #sigapOpenSheet:not([hidden]){left:10px!important;transform:none!important;bottom:24px!important;min-height:42px;}
    #map .leaflet-bottom.leaflet-right .sigap-zoom{margin-right:10px!important;}
    #map .leaflet-control-attribution{position:fixed!important;bottom:0!important;right:0!important;}
    @media(max-height:590px){#sigapPhoneGPS{bottom:calc(var(--sigap-sheet-offset,58px) + 112px);} #map .reset-view-control,#map .info-ctl{order:4;}}
    body:not(.sigap-menu-open) #panel[data-sheet-state="half"] ~ #sigapPhoneGPS,body:not(.sigap-menu-open) #panel[data-sheet-state="full"] ~ #sigapPhoneGPS{display:none!important;}
  }
  `;
  document.head.appendChild(style);
})();

/* ==================================================
   AKSARA BAKULA - PERAPIAN KONTROL MOBILE
   ================================================== */

(function () {

    const style = document.createElement("style");

    style.textContent = `

    @media (max-width: 760px) {

        /* Ukuran dan jarak tombol */
        :root {
            --mobile-btn: 40px;
            --mobile-gap: 8px;
        }

        /* Satu kolom kontrol di kanan */
        #map .leaflet-top.leaflet-right {
            display: flex !important;
            flex-direction: column !important;
            align-items: flex-end !important;
            gap: var(--mobile-gap) !important;
            right: 10px !important;
            left: auto !important;
            top: var(--sigap-menu-top) !important;
        }

        /* Samakan posisi seluruh kontrol */
        #map .leaflet-top.leaflet-right > .leaflet-control,
        #map .leaflet-top.leaflet-right > #sigapPhoneGPS {
            margin: 0 !important;
            float: none !important;
            clear: none !important;
            flex: none !important;
            pointer-events: auto;
            box-sizing: border-box;
        }

        /* Mode peta dan legenda */
        #map .leaflet-top.leaflet-right .mode-control,
        #map .leaflet-top.leaflet-right .legenda {
            width: var(--mobile-btn) !important;
            min-width: var(--mobile-btn) !important;
            border-radius: 10px !important;
        }

        #map .mode-trigger,
        #map .leg-head,
        #map .reset-view-control a,
        #map .info-btn,
        #sigapPhoneGPS {
            width: var(--mobile-btn) !important;
            height: var(--mobile-btn) !important;
            min-height: var(--mobile-btn) !important;
            line-height: var(--mobile-btn) !important;
            box-sizing: border-box !important;
            padding: 0 !important;
            border-radius: 10px !important;
            align-items: center !important;
            justify-content: center !important;
        }

        /* GPS tidak lagi menggunakan posisi fixed */
        #sigapPhoneGPS {
            position: static !important;
            inset: auto !important;
            margin: 0 !important;
        }

        /* Zoom vertikal */
        #map .leaflet-top.leaflet-right .sigap-zoom {
            display: flex !important;
            flex-direction: column !important;
            width: var(--mobile-btn) !important;
            border-radius: 10px !important;
            overflow: hidden !important;
        }

        #map .sigap-zoom a {
            width: 100% !important;
            height: var(--mobile-btn) !important;
            line-height: var(--mobile-btn) !important;
            font-size: 20px !important;
            box-sizing: border-box !important;
        }

        #map .sigap-zoom a:first-child {
            border-right: 0 !important;
            border-bottom: 1px solid #DADDD9 !important;
        }

        /* Tombol penggaris */
        #map .leaflet-control-measure {
            position: relative !important;
            min-height: var(--mobile-btn);
        }

        #map .leaflet-control-measure-toggle {
            width: var(--mobile-btn) !important;
            height: var(--mobile-btn) !important;
            line-height: var(--mobile-btn) !important;
            text-align: center !important;
            border-radius: 10px !important;
            box-sizing: border-box !important;
        }

        #map .leaflet-control-measure-interaction {
            position: absolute;
            right: calc(var(--mobile-btn) + 8px);
            top: 0;
            max-width: calc(100vw - 80px);
            background: white;
        }

        /* Urutan tombol */
        #map .mode-control { order: 1 !important; }
        #map .legenda { order: 2 !important; }
        #map .reset-view-control { order: 3 !important; }
        #map .info-ctl { order: 4 !important; }
        #sigapPhoneGPS { order: 5 !important; }
        #map .sigap-zoom { order: 6 !important; }
        #map .leaflet-control-measure { order: 7 !important; }

        #map .info-box {
            top: 0 !important;
            right: 48px !important;
        }

        /* Hindari kontrol menutupi panel lokasi */
        body.sigap-sheet-visible #sigapPhoneGPS,
        body.sigap-sheet-visible #map .sigap-zoom,
        body.sigap-sheet-visible #map .leaflet-control-measure {
            display: none !important;
        }

        /* Penyesuaian HP dengan layar pendek */
        @media (max-height: 600px) {
            :root {
                --mobile-btn: 34px;
                --mobile-gap: 5px;
            }
        }

        /* Atribusi tetap di pojok bawah */
        #map .leaflet-control-attribution {
            position: fixed !important;
            bottom: 0 !important;
            right: 0 !important;
            margin: 0 !important;
        }
    }

    `;

    document.head.appendChild(style);

    function initMobileControls() {

        const corner = document.querySelector(
            "#map .leaflet-top.leaflet-right"
        );

        const gps = document.getElementById("sigapPhoneGPS");
        const zoom = document.querySelector(".sigap-zoom");
        const measure = document.querySelector(
            ".leaflet-control-measure"
        );
        const panel = document.getElementById("panel");

        if (!corner || !gps || !zoom || !measure || !panel) {
            return false;
        }

        const controls = [gps, zoom, measure];

        // Simpan posisi asli untuk tampilan desktop
        const origins = controls.map(function (el) {
            const anchor = document.createComment(
                "sigap-original-control"
            );
            el.parentNode.insertBefore(anchor, el);
            return { el, anchor };
        });

        const mobile = window.matchMedia(
            "(max-width: 760px)"
        );

        function updateSheet() {
            document.body.classList.toggle(
                "sigap-sheet-visible",
                mobile.matches &&
                panel.getAttribute("data-sheet-state") !== "closed"
            );
        }

        function arrangeControls() {

            if (mobile.matches) {

                controls.forEach(function (el) {
                    if (el.parentNode !== corner) {
                        corner.appendChild(el);
                    }
                });

            } else {

                origins.forEach(function (item) {
                    item.anchor.parentNode.insertBefore(
                        item.el,
                        item.anchor.nextSibling
                    );
                });

            }

            updateSheet();
        }

        new MutationObserver(updateSheet).observe(panel, {
            attributes: true,
            attributeFilter: ["data-sheet-state"]
        });

        window.addEventListener("resize", arrangeControls);

        arrangeControls();

        return true;
    }

    if (!initMobileControls()) {

        const observer = new MutationObserver(function () {

            if (initMobileControls()) {
                observer.disconnect();
            }

        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });

    }

})();
// AKSARA: desktop compact, without browser zoom or map scaling.
(function(){
  var style=document.createElement('style');
  style.textContent=`
  @media(min-width:761px){
    #panel{width:320px!important;left:12px;top:80px;padding-top:12px;border-radius:14px;}
    #panel #pBody{padding:0 12px 14px;}
    body.aksara-mode-admin #panel{bottom:auto;height:auto;max-height:calc(100dvh - 96px);}
    body.aksara-mode-admin #panel #pBody{flex:0 1 auto;min-height:0;}
    #analysisSidebar .analysis-title{font-size:15px;line-height:1.4;}
    #analysisSidebar .analysis-description{font-size:12px;line-height:1.55;}
    #analysisSidebar .leg-row{font-size:12px;line-height:1.5;}
    #map .leaflet-top.leaflet-right .mode-control,#map .leaflet-top.leaflet-right .legenda{width:300px!important;border-radius:13px;}
    #map .mode-trigger{padding:9px 12px;min-height:40px;font-size:13px;}
    #map .mode-body{padding:0 10px 10px;}
    #map .mode-option{padding:6px 7px;gap:7px;margin-bottom:2px;}
    #map .mode-option strong{font-size:12px;line-height:1.35;}
    #map .mode-option small{font-size:11px;line-height:1.35;}
    #map .mode-support label{padding:5px 7px;gap:7px;font-size:12px;line-height:1.4;}
    #map .mode-divider{margin:6px 2px;}
    #map .leg-head{padding:9px 12px;font-size:13px;}
    #map .leg-body{padding:0 12px 10px;gap:5px;font-size:12px;}
    #map .leg-note{font-size:11px;}
    #analysisSidebar .uniform-summary .analysis-metric{padding:8px 5px;min-height:96px;}
    #analysisSidebar .uniform-summary .analysis-metric>strong{white-space:normal;overflow-wrap:anywhere;}
  }
  @media(min-width:761px) and (max-width:1050px){
    #panel{width:280px!important;}
    #map .leaflet-top.leaflet-right .mode-control,#map .leaflet-top.leaflet-right .legenda{width:260px!important;}
  }
  `;document.head.appendChild(style);
})();
