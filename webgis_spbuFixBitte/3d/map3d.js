const statusMessage = document.getElementById("map-status");

const banjarBakulaRegions = [
  "Banjar",
  "BanjarBaru",
  "Banjarmasin",
  "BaritoKuala",
  "TanahLaut"
];

function createBoundaryData(source, layerName) {
  if (!source || source.type !== "FeatureCollection" || !Array.isArray(source.features)) {
    throw new Error(`Data ${layerName} tidak dapat dimuat sebagai GeoJSON FeatureCollection.`);
  }

  const crsName = source.crs && source.crs.properties && source.crs.properties.name;
  if (crsName && crsName !== "urn:ogc:def:crs:OGC:1.3:CRS84") {
    throw new Error(`CRS data ${layerName} tidak didukung: ${crsName}`);
  }

  const features = source.features.filter(feature =>
    feature.properties && banjarBakulaRegions.includes(feature.properties.NAME_2)
  );
  const foundRegions = new Set(features.map(feature => feature.properties.NAME_2));
  const missingRegions = banjarBakulaRegions.filter(region => !foundRegions.has(region));
  if (missingRegions.length > 0) {
    throw new Error(`Data ${layerName} tidak mencakup: ${missingRegions.join(", ")}`);
  }

  return {
    type: "FeatureCollection",
    name: source.name,
    crs: source.crs,
    features
  };
}

if (typeof json_Bataswilayah_2 === "undefined" || typeof json_BatasKecamatan_3 === "undefined") {
  throw new Error("Data batas kabupaten/kota dan kecamatan tidak dapat dimuat.");
}

const administrativeBoundaries = createBoundaryData(json_Bataswilayah_2, "kabupaten/kota");
const subdistrictBoundaries = createBoundaryData(json_BatasKecamatan_3, "kecamatan");

if (
  typeof json_SPBUdanPertashop_6 === "undefined" ||
  json_SPBUdanPertashop_6.type !== "FeatureCollection" ||
  !Array.isArray(json_SPBUdanPertashop_6.features)
) {
  throw new Error("Data SPBU dan Pertashop tidak dapat dimuat sebagai GeoJSON FeatureCollection.");
}

const buildingHeight = [
  "case",
  [">", ["to-number", ["get", "render_height"], 0], 0],
  ["to-number", ["get", "render_height"], 5],
  [">", ["to-number", ["get", "height"], 0], 0],
  ["to-number", ["get", "height"], 5],
  [">", ["to-number", ["get", "building:levels"], 0], 0],
  ["*", ["to-number", ["get", "building:levels"], 1], 3.66],
  5
];

const heritageBlueStyle = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    heritageBase: {
      type: "raster",
      tiles: [
        "https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
    },
    osmBuildings: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> &copy; <a href="https://openmaptiles.org/">OpenMapTiles</a> / <a href="https://openfreemap.org/">OpenFreeMap</a>'
    },
    administrativeBoundaries: {
      type: "geojson",
      data: administrativeBoundaries
    },
    subdistrictBoundaries: {
      type: "geojson",
      data: subdistrictBoundaries
    },
    fuelStations: {
      type: "geojson",
      data: json_SPBUdanPertashop_6,
      cluster: true,
      clusterMaxZoom: 13,
      clusterRadius: 48
    }
  },
  layers: [
    {
      id: "heritage-base",
      type: "raster",
      source: "heritageBase",
      paint: {
        "raster-saturation": -0.18,
        "raster-contrast": 0.06,
        "raster-brightness-min": 0.08,
        "raster-brightness-max": 0.98
      }
    },
    {
      id: "osm-buildings-3d",
      type: "fill-extrusion",
      source: "osmBuildings",
      "source-layer": "building",
      minzoom: 14,
      paint: {
        "fill-extrusion-color": "#b8a88f",
        "fill-extrusion-height": buildingHeight,
        "fill-extrusion-base": ["to-number", ["get", "render_min_height"], 0],
        "fill-extrusion-opacity": 0.94,
        "fill-extrusion-vertical-gradient": true
      }
    },
    {
      id: "administrative-boundary-casing",
      type: "line",
      source: "administrativeBoundaries",
      paint: {
        "line-color": "#f8f5ec",
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 2.2, 12, 3, 16, 3.8],
        "line-opacity": 0.9
      }
    },
    {
      id: "subdistrict-boundaries",
      type: "line",
      source: "subdistrictBoundaries",
      minzoom: 13,
      layout: {
        "line-cap": "round",
        "line-join": "round"
      },
      paint: {
        "line-color": "#c19d63",
        "line-width": ["interpolate", ["linear"], ["zoom"], 13, 0.65, 16, 1.05, 19, 1.3],
        "line-opacity": 0.72,
        "line-dasharray": [2, 2]
      }
    },
    {
      id: "administrative-boundaries",
      type: "line",
      source: "administrativeBoundaries",
      layout: {
        "line-cap": "round",
        "line-join": "round"
      },
      paint: {
        "line-color": "#416978",
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 0.9, 12, 1.25, 16, 1.65],
        "line-opacity": 0.92
      }
    }
  ]
};

const map = new maplibregl.Map({
  container: "map",
  style: heritageBlueStyle,
  center: [114.71, -3.38],
  zoom: 12.5,
  bearing: -18,
  pitch: 52,
  maxPitch: 75,
  maxZoom: 20,
  renderWorldCopies: false,
  attributionControl: false
});

const fuelStationIcons = {
  spbu: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
    <g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M12 41V8a3 3 0 0 1 3-3h15a3 3 0 0 1 3 3v33"/>
      <path d="M9 41h27M17 11h11v10H17z"/>
      <path d="M33 12h2l5 5v14a4 4 0 0 1-8 0V22M37 17h3"/>
    </g>
  </svg>`,
  pertashop: `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
    <g fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M14 10h17l4 5v25H11V13a3 3 0 0 1 3-3z"/>
      <path d="M16 17h13v11H16zM14 10V6h11v4"/>
      <path d="M31 13h4l3 4v13h-4"/>
    </g>
  </svg>`
};

function loadFuelStationIcon(id, svg) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = function () {
      map.addImage(id, image, { pixelRatio: 2 });
      resolve();
    };
    image.onerror = function () {
      reject(new Error(`Ikon ${id} gagal dimuat.`));
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
}

function escapeHtml(value) {
  const entities = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  };
  return String(value == null || value === "" ? "—" : value)
    .replace(/[&<>"']/g, character => entities[character]);
}

function addFuelStationLayers() {
  map.addLayer({
    id: "fuel-station-clusters",
    type: "circle",
    source: "fuelStations",
    filter: ["has", "point_count"],
    paint: {
      "circle-color": "#15364b",
      "circle-radius": ["step", ["get", "point_count"], 15, 10, 18, 30, 22, 60, 27],
      "circle-stroke-color": "#fff",
      "circle-stroke-width": 2
    }
  });

  map.addLayer({
    id: "fuel-station-cluster-count",
    type: "symbol",
    source: "fuelStations",
    filter: ["has", "point_count"],
    layout: {
      "text-field": ["get", "point_count_abbreviated"],
      "text-font": ["Noto Sans Bold"],
      "text-size": 12,
      "text-allow-overlap": true
    },
    paint: {
      "text-color": "#fff"
    }
  });

  map.addLayer({
    id: "fuel-station-status",
    type: "circle",
    source: "fuelStations",
    filter: ["!", ["has", "point_count"]],
    paint: {
      "circle-color": [
        "match",
        ["get", "status"],
        ["Aktif", "Buka"], "#208a55",
        ["Tutup sementara", "Tutup"], "#cf4545",
        "Segera buka", "#d9ab32",
        "#60727d"
      ],
      "circle-radius": ["interpolate", ["linear"], ["zoom"], 9, 8, 13, 10, 16, 12],
      "circle-stroke-color": "#fff",
      "circle-stroke-width": 1.75
    }
  });

  map.addLayer({
    id: "fuel-station-icons",
    type: "symbol",
    source: "fuelStations",
    filter: ["!", ["has", "point_count"]],
    layout: {
      "icon-image": [
        "match",
        ["get", "jenis"],
        "SPBU", "fuel-pump",
        "Pertashop", "fuel-jerrycan",
        "fuel-pump"
      ],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.42, 13, 0.55, 16, 0.68],
      "icon-anchor": "center",
      "icon-pitch-alignment": "viewport",
      "icon-rotation-alignment": "viewport",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true
    }
  });

  map.on("click", "fuel-station-clusters", function (event) {
    const feature = event.features && event.features[0];
    if (!feature) return;

    map.getSource("fuelStations")
      .getClusterExpansionZoom(Number(feature.properties.cluster_id))
      .then(function (zoom) {
        map.easeTo({ center: feature.geometry.coordinates, zoom });
      })
      .catch(function (error) {
        console.error("Gagal memperbesar cluster SPBU/Pertashop:", error);
      });
  });

  map.on("click", "fuel-station-icons", function (event) {
    const feature = event.features && event.features[0];
    if (!feature) return;

    const properties = feature.properties || {};
    const status = String(properties.status || "");
    const normalizedStatus = status.toLowerCase();
    const statusClass = normalizedStatus === "aktif" || normalizedStatus === "buka"
      ? "fuel-status-open"
      : normalizedStatus === "segera buka"
        ? "fuel-status-soon"
        : normalizedStatus.indexOf("tutup") !== -1
          ? "fuel-status-closed"
          : "fuel-status-other";
    const fields = [
      ["Jenis", properties.jenis],
      ["Alamat", properties.alamat],
      ["Kode", properties.kode],
      ["Status", status]
    ];
    const rows = fields.map(([label, value]) =>
      `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
    ).join("");

    new maplibregl.Popup({
      className: "fuel-station-popup",
      closeButton: true,
      closeOnClick: true,
      maxWidth: "320px"
    })
      .setLngLat(feature.geometry.coordinates.slice())
      .setHTML(
        `<div class="fuel-popup-card">
          <h2>${escapeHtml(properties.nama)}</h2>
          <dl>${rows}</dl>
          <span class="fuel-popup-status ${statusClass}">${escapeHtml(status)}</span>
        </div>`
      )
      .addTo(map);
  });

  ["fuel-station-clusters", "fuel-station-icons"].forEach(function (layerId) {
    map.on("mouseenter", layerId, function () {
      map.getCanvas().style.cursor = "pointer";
    });
    map.on("mouseleave", layerId, function () {
      map.getCanvas().style.cursor = "";
    });
  });
}

map.scrollZoom.enable();
map.dragRotate.enable();
map.touchZoomRotate.enable();
map.touchPitch.enable();

map.addControl(
  new maplibregl.NavigationControl({
    showZoom: true,
    showCompass: true,
    visualizePitch: true
  }),
  "top-right"
);
map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");
map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

map.once("load", function () {
  Promise.all([
    loadFuelStationIcon("fuel-pump", fuelStationIcons.spbu),
    loadFuelStationIcon("fuel-jerrycan", fuelStationIcons.pertashop)
  ]).then(function () {
    addFuelStationLayers();
    statusMessage.hidden = true;
  }).catch(function (error) {
    statusMessage.textContent = "Ikon SPBU/Pertashop gagal dimuat.";
    console.error("Gagal menyiapkan marker SPBU dan Pertashop:", error);
  });
});

map.on("error", function (event) {
  console.error("MapLibre gagal memuat peta:", event.error || event);
});
