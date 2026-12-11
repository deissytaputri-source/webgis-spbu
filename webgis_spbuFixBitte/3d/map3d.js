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

function createFuelStationIcon(jenis, color) {
  const pertashop = jenis.toLowerCase().indexOf("pertashop") !== -1;
  const glyph = pertashop
    ? `<svg x="8.97" y="6.69" width="13.5" height="13.5" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 9.2 9.2 5h5.5l2 3h2.1l2.2 3.1v8.2c0 .9-.7 1.7-1.7 1.7H5.7c-.9 0-1.7-.8-1.7-1.7v-9.2z" fill="${color}"/>
        <path d="M10.1 6.2h3.4l1.1 1.6H8.7z" fill="#fff"/>
        <path d="m9.7 12.5 4.6 4.6m0-4.6-4.6 4.6" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`
    : `<svg x="8.1" y="4.7" width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
        <path d="m413.344 111.75h-164.344c-8.482 0-16.938 6.131-16.938 15.938l-.01 16.775c-11.361-1.421-22.556 1.513-32.702 31.677.027 17.29.369 34.736.825 52.241-17.695 71.973-53.214 113.291-78.548 174.335-11.54 61.568 69.732 90.63 94.848 27.356 1.207-4.436 1.557-9.304.978-14.003-.271-2.201-.747-130.863-.643-196.056l15.197.09-.132 222.834h17.438l.156 24.938 160.094-.094.125-24.844 15 .125v-318.624c0-6.796-3.937-12.688-11.344-12.688zm-213.6 311.688c-15.642 45.063-65.586 31.231-63.751-10.752 21.754-45.423 49.797-99.75 65.725-130.744 1.341 48.164 2.045 96.011-1.974 141.496zm191.319-183.594c0 5.614-3.001 9.688-9.406 9.688l-105.594-.281c-6.098 0-11.344-4.505-11.344-11.063l.531-81.5c0-6.523 4.52-10.094 10.531-10.094h104.906c5.809 0 10.375 2.365 10.375 10.375v82.875z" fill="${color}" transform="scale(.03103448)"/>
      </svg>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="88" viewBox="0 0 32 44" shape-rendering="geometricPrecision" aria-hidden="true">
    <path d="M16 43S2 28.9 2 16a14 14 0 1 1 28 0c0 12.9-14 27-14 27Z" fill="${color}" stroke="#fff" stroke-width="2"/>
    <circle cx="16" cy="14" r="8.5" fill="#fff" stroke="${color}" stroke-width="0.45"/>
    ${glyph}
  </svg>`;
}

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
    id: "fuel-station-icons",
    type: "symbol",
    source: "fuelStations",
    filter: ["!", ["has", "point_count"]],
    layout: {
      "icon-image": [
        "match",
        ["get", "jenis"],
        "SPBU", [
          "match",
          ["get", "status"],
          ["Aktif", "Buka"], "fuel-spbu-open",
          ["Tutup sementara", "Tutup"], "fuel-spbu-closed",
          "Segera buka", "fuel-spbu-soon",
          "fuel-spbu-other"
        ],
        "Pertashop", [
          "match",
          ["get", "status"],
          ["Aktif", "Buka"], "fuel-pertashop-open",
          ["Tutup sementara", "Tutup"], "fuel-pertashop-closed",
          "Segera buka", "fuel-pertashop-soon",
          "fuel-pertashop-other"
        ],
        "fuel-spbu-other"
      ],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.82, 13, 0.88, 16, 1.0],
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
  const iconVariants = [
    ["fuel-spbu-open", "SPBU", "#15803d"],
    ["fuel-spbu-closed", "SPBU", "#b91c1c"],
    ["fuel-spbu-soon", "SPBU", "#d97706"],
    ["fuel-spbu-other", "SPBU", "#64748b"],
    ["fuel-pertashop-open", "Pertashop", "#15803d"],
    ["fuel-pertashop-closed", "Pertashop", "#b91c1c"],
    ["fuel-pertashop-soon", "Pertashop", "#d97706"],
    ["fuel-pertashop-other", "Pertashop", "#64748b"]
  ];

  Promise.all(iconVariants.map(function (variant) {
    return loadFuelStationIcon(variant[0], createFuelStationIcon(variant[1], variant[2]));
  })).then(function () {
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
