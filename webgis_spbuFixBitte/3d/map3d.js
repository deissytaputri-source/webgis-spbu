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

if (!window.BanjarOperationalStatus) {
  throw new Error("Kalkulasi status operasional bersama tidak dapat dimuat.");
}

function createOperationalStationCollection() {
  return Object.assign({}, json_SPBUdanPertashop_6, {
    features: json_SPBUdanPertashop_6.features.map(function (feature) {
      const operationalStatus = window.BanjarOperationalStatus.forProperties(feature.properties);
      return Object.assign({}, feature, {
        properties: Object.assign({}, feature.properties, {
          status_operasional: operationalStatus.status,
          status_operasional_info: operationalStatus.info
        })
      });
    })
  });
}

let operationalFuelStations = createOperationalStationCollection();

const modeParameters = new URLSearchParams(window.location.search);
// AKSARA_FLOW_REVISION_1
function aksaraReadView() {
    var raw = new URLSearchParams(window.location.search).get("aksaraView");
    if (!raw) return null;
    var v = raw.split(",").map(Number);
    if (v.length !== 3 || !v.every(Number.isFinite) || Math.abs(v[0]) > 85 || Math.abs(v[1]) > 180 || v[2] < 0 || v[2] > 30) return null;
    return {lat:v[0], lng:v[1], zoom:v[2]};
  }
const aksaraIncomingView = aksaraReadView();
const requestedStationId = modeParameters.get("stationId");
const requestedStationCode = modeParameters.get("stationCode");
const selectedStationStorageKey = "webgis-banjar-bakula-selected-station";
const bundledStationFootprintFiles = {
  "6470108": "buildings-preview-6470108.js",
  "6470109": "buildings-preview-6470109.js",
  "6470111": "buildings-preview-6470111.js",
  "6P70608": "buildings-preview-6P70608.js"
};
const bundledStationFootprintLoads = new Map();
const stationFootprintCache = new Map();
const stationPlacementCache = new Map();
const stationModelMinZoom = 18.5;
const selectedStationModelMinZoom = 14;
const desktopOverviewMinZoom = 7;
const mobileOverviewMinZoom = 6;
const overviewMinZoomForViewport = () =>
  window.innerWidth <= 760 ? mobileOverviewMinZoom : desktopOverviewMinZoom;
const queryStationState = {
  stationId: requestedStationId,
  stationCode: requestedStationCode,
  stationLat: modeParameters.has("stationLat") ? Number(modeParameters.get("stationLat")) : NaN,
  stationLng: modeParameters.has("stationLng") ? Number(modeParameters.get("stationLng")) : NaN,
  updatedAt: Number(modeParameters.get("stationUpdatedAt")) || 0
};

function readSharedStationState() {
  try {
    const stored = sessionStorage.getItem(selectedStationStorageKey);
    if (!stored) return null;
    const state = JSON.parse(stored);
    return state && state.stationId && state.stationCode ? state : null;
  } catch (error) {
    console.warn("State lokasi terpilih tidak dapat dibaca dari session storage.", error);
    return null;
  }
}

const sharedStationState = readSharedStationState();
const useSharedStationState = false;
let selectedStationState = useSharedStationState ? sharedStationState : queryStationState;
let selectedFuelStation = null;
if (selectedStationState.stationId || selectedStationState.stationCode) {
  selectedFuelStation = operationalFuelStations.features.find(function (feature) {
    const properties = feature.properties || {};
    return (!selectedStationState.stationId ||
      String(properties.id) === String(selectedStationState.stationId)) &&
      (!selectedStationState.stationCode ||
        String(properties.kode) === String(selectedStationState.stationCode));
  }) || null;
}

function coordinatesForStation(feature) {
  const coordinates = feature && feature.geometry && feature.geometry.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2 ||
      !Number.isFinite(Number(coordinates[0])) || !Number.isFinite(Number(coordinates[1]))) {
    throw new Error("Koordinat lokasi terpilih tidak valid.");
  }
  return [Number(coordinates[0]), Number(coordinates[1])];
}

const selectedStationCoordinates = selectedFuelStation
  ? coordinatesForStation(selectedFuelStation)
  : null;
if (selectedFuelStation) {
  const requestedLongitude = Number(selectedStationState.stationLng);
  const requestedLatitude = Number(selectedStationState.stationLat);
  if (
    Number.isFinite(requestedLongitude) &&
    Number.isFinite(requestedLatitude) &&
    (Math.abs(requestedLongitude - selectedStationCoordinates[0]) > 0.00001 ||
      Math.abs(requestedLatitude - selectedStationCoordinates[1]) > 0.00001)
  ) {
    console.warn("Koordinat tautan berbeda dari data lokasi; memakai koordinat sumber untuk ID terpilih.");
  }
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
    stationModels: {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: []
      }
    },
    fuelStations: {
      type: "geojson",
      data: operationalFuelStations,
      cluster: true,
      clusterMaxZoom: 11,
      clusterRadius: 32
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
        "fill-extrusion-height": [
          "case",
          ["boolean", ["feature-state", "hiddenByStationModel"], false],
          0,
          buildingHeight
        ],
        "fill-extrusion-base": [
          "case",
          ["boolean", ["feature-state", "hiddenByStationModel"], false],
          0,
          ["to-number", ["get", "render_min_height"], 0]
        ],
        "fill-extrusion-opacity": 0.94,
        "fill-extrusion-vertical-gradient": true
      }
    },
    {
      id: "station-models-3d",
      type: "fill-extrusion",
      source: "stationModels",
      minzoom: selectedStationModelMinZoom,
      paint: {
        "fill-extrusion-color": ["get", "color"],
        "fill-extrusion-height": ["to-number", ["get", "height"], 0],
        "fill-extrusion-base": ["to-number", ["get", "base"], 0],
        "fill-extrusion-opacity": 1,
        "fill-extrusion-vertical-gradient": true
      }
    },
    {
      id: "administrative-boundary-casing",
      type: "line",
      source: "administrativeBoundaries",
      paint: {
        "line-color": "#f8f5ec",
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 3.6, 12, 4, 16, 4.5],
        "line-opacity": 0.9
      }
    },
    {
      id: "subdistrict-boundaries",
      type: "line",
      source: "subdistrictBoundaries",
      minzoom: 13,
      layout: {
        "visibility": "none",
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
        "line-color": "#353535",
        "line-width": ["interpolate", ["linear"], ["zoom"], 7, 2.2, 12, 2.5, 16, 3.0],
        "line-opacity": 1
      }
    }
  ]
};

const map = new maplibregl.Map({
  container: "map",
  style: heritageBlueStyle,
  center: aksaraIncomingView ? [aksaraIncomingView.lng,aksaraIncomingView.lat] : (selectedStationCoordinates || [114.71,-3.38]),
  zoom: aksaraIncomingView ? Math.max(overviewMinZoomForViewport(),Math.min(20,aksaraIncomingView.zoom-1)) : (selectedStationCoordinates ? stationModelMinZoom : overviewMinZoomForViewport()),
  bearing: 0,
  pitch: 0,
  maxPitch: 75,
  minZoom: overviewMinZoomForViewport(),
  maxZoom: 20,
  renderWorldCopies: false,
  attributionControl: false
});

let stationPopup = null;
let stationModelsFrame = null;
let stationModelsDataKey = null;
let hiddenBuildingFeatures = new Map();
let stationIdentityPlacements = [];

function stationModelCoordinate(station, x, y, bearing, placement) {
  const coordinates = coordinatesForStation(station);
  const longitudeMeters = 111320 * Math.cos(coordinates[1] * Math.PI / 180);
  const latitudeMeters = 111320;
  const angle = Number.isFinite(bearing) ? bearing : 0;
  const centerX = placement ? placement.x : 0;
  const centerY = placement ? placement.y : 0;
  const cosine = Math.cos(angle);
  const sine = Math.sin(angle);
  const localX = x + centerX;
  const localY = y + centerY;

  return [
    coordinates[0] + (localX * cosine - localY * sine) / longitudeMeters,
    coordinates[1] + (localX * sine + localY * cosine) / latitudeMeters
  ];
}

function compileIdentityShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) throw new Error("Shader identitas fasilitas tidak dapat dibuat.");
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const message = gl.getShaderInfoLog(shader) || "Kompilasi shader identitas gagal.";
    gl.deleteShader(shader);
    throw new Error(message);
  }
  return shader;
}

function createIdentityTexture(gl, text) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas teks identitas fasilitas tidak tersedia.");

  context.clearRect(0, 0, canvas.width, canvas.height);
  context.font = "700 148px Arial, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#ffffff";
  const metrics = context.measureText(text);
  const scaleX = Math.min(1, (canvas.width - 48) / metrics.width);
  const textHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
  const scaleY = Math.min(1, (canvas.height - 12) / textHeight);
  context.save();
  context.translate(canvas.width / 2, canvas.height / 2);
  context.scale(scaleX, scaleY);
  context.fillText(text, 0, 0);
  context.restore();

  const texture = gl.createTexture();
  if (!texture) throw new Error("Tekstur identitas fasilitas tidak dapat dibuat.");
  const previousFlip = gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    canvas
  );
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, previousFlip);
  return texture;
}

function identityTextSpecification(station) {
  const scale = stationModelScale(station);
  if (station.properties.jenis === "SPBU") {
    return {
      text: "PERTAMINA",
      centerX: 0.5 * scale,
      frontY: -4.8 * scale - 0.025,
      centerZ: 4.27,
      width: 3.4,
      height: 0.32
    };
  }
  return {
    text: "PERTASHOP",
    centerX: 2.85 * scale,
    frontY: -2.65 * scale - 0.025,
    centerZ: 3.24,
    width: 2.7,
    height: 0.25
  };
}

const stationIdentityLayer = {
  id: "station-identity-textures",
  type: "custom",
  renderingMode: "3d",
  onAdd: function (mapInstance, gl) {
    const vertexShader = compileIdentityShader(
      gl,
      gl.VERTEX_SHADER,
      "#version 300 es\n" +
      "in vec4 a_position;\n" +
      "in vec2 a_uv;\n" +
      "out vec2 v_uv;\n" +
      "void main() {\n" +
      "  gl_Position = a_position;\n" +
      "  v_uv = a_uv;\n" +
      "}"
    );
    const fragmentShader = compileIdentityShader(
      gl,
      gl.FRAGMENT_SHADER,
      "#version 300 es\n" +
      "precision mediump float;\n" +
      "uniform sampler2D u_texture;\n" +
      "in vec2 v_uv;\n" +
      "out vec4 fragColor;\n" +
      "void main() {\n" +
      "  vec4 color = texture(u_texture, v_uv);\n" +
      "  fragColor = vec4(color.rgb * color.a, color.a);\n" +
      "}"
    );
    this.program = gl.createProgram();
    if (!this.program) throw new Error("Program teks identitas fasilitas tidak dapat dibuat.");
    gl.attachShader(this.program, vertexShader);
    gl.attachShader(this.program, fragmentShader);
    gl.linkProgram(this.program);
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    if (!gl.getProgramParameter(this.program, gl.LINK_STATUS)) {
      throw new Error(
        gl.getProgramInfoLog(this.program) || "Program teks identitas gagal ditautkan."
      );
    }

    this.positionLocation = gl.getAttribLocation(this.program, "a_position");
    this.uvLocation = gl.getAttribLocation(this.program, "a_uv");
    this.textureLocation = gl.getUniformLocation(this.program, "u_texture");
    this.vertexBuffer = gl.createBuffer();
    if (!this.vertexBuffer) throw new Error("Buffer teks identitas fasilitas tidak dapat dibuat.");
    this.vertexArray = gl.createVertexArray();
    if (!this.vertexArray) throw new Error("Vertex array teks identitas tidak dapat dibuat.");
    this.textures = {
      SPBU: createIdentityTexture(gl, "PERTAMINA"),
      Pertashop: createIdentityTexture(gl, "PERTASHOP")
    };
  },
  render: function (gl, args) {
    if (!this.program || stationIdentityPlacements.length === 0) return;

    const batches = { SPBU: [], Pertashop: [] };
    const matrix = args.defaultProjectionData.mainMatrix;
    stationIdentityPlacements.forEach(function (model) {
      const specification = identityTextSpecification(model.station);
      const halfWidth = specification.width / 2;
      const halfHeight = specification.height / 2;
      const corners = [
        [-halfWidth, -halfHeight, 0, 0],
        [halfWidth, -halfHeight, 1, 0],
        [halfWidth, halfHeight, 1, 1],
        [-halfWidth, -halfHeight, 0, 0],
        [halfWidth, halfHeight, 1, 1],
        [-halfWidth, halfHeight, 0, 1]
      ];
      corners.forEach(function (corner) {
        const coordinates = stationModelCoordinate(
          model.station,
          specification.centerX + corner[0],
          specification.frontY,
          model.placement.bearing,
          model.placement
        );
        const mercator = maplibregl.MercatorCoordinate.fromLngLat(
          coordinates,
          specification.centerZ + corner[1]
        );
        const clipX = matrix[0] * mercator.x +
          matrix[4] * mercator.y +
          matrix[8] * mercator.z +
          matrix[12];
        const clipY = matrix[1] * mercator.x +
          matrix[5] * mercator.y +
          matrix[9] * mercator.z +
          matrix[13];
        const clipZ = matrix[2] * mercator.x +
          matrix[6] * mercator.y +
          matrix[10] * mercator.z +
          matrix[14];
        const clipW = matrix[3] * mercator.x +
          matrix[7] * mercator.y +
          matrix[11] * mercator.z +
          matrix[15];
        batches[model.station.properties.jenis].push(
          clipX,
          clipY,
          clipZ,
          clipW,
          corner[2],
          corner[3]
        );
      });
    });

    const cullingEnabled = gl.isEnabled(gl.CULL_FACE);
    const depthTestEnabled = gl.isEnabled(gl.DEPTH_TEST);
    const blendingEnabled = gl.isEnabled(gl.BLEND);
    const depthMask = gl.getParameter(gl.DEPTH_WRITEMASK);
    const blendState = {
      sourceRgb: gl.getParameter(gl.BLEND_SRC_RGB),
      destinationRgb: gl.getParameter(gl.BLEND_DST_RGB),
      sourceAlpha: gl.getParameter(gl.BLEND_SRC_ALPHA),
      destinationAlpha: gl.getParameter(gl.BLEND_DST_ALPHA),
      equationRgb: gl.getParameter(gl.BLEND_EQUATION_RGB),
      equationAlpha: gl.getParameter(gl.BLEND_EQUATION_ALPHA)
    };
    const previousProgram = gl.getParameter(gl.CURRENT_PROGRAM);
    const previousVertexArray = gl.getParameter(gl.VERTEX_ARRAY_BINDING);
    const previousBuffer = gl.getParameter(gl.ARRAY_BUFFER_BINDING);
    const activeTexture = gl.getParameter(gl.ACTIVE_TEXTURE);
    gl.activeTexture(gl.TEXTURE0);
    const previousTexture = gl.getParameter(gl.TEXTURE_BINDING_2D);

    gl.disable(gl.CULL_FACE);
    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendEquationSeparate(gl.FUNC_ADD, gl.FUNC_ADD);
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vertexBuffer);
    gl.enableVertexAttribArray(this.positionLocation);
    gl.vertexAttribPointer(this.positionLocation, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(this.uvLocation);
    gl.vertexAttribPointer(this.uvLocation, 2, gl.FLOAT, false, 24, 16);
    gl.uniform1i(this.textureLocation, 0);
    gl.activeTexture(gl.TEXTURE0);

    ["SPBU", "Pertashop"].forEach((jenis) => {
      const vertices = batches[jenis];
      if (vertices.length === 0) return;
      gl.bindTexture(gl.TEXTURE_2D, this.textures[jenis]);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.DYNAMIC_DRAW);
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 6);
    });

    gl.bindTexture(gl.TEXTURE_2D, previousTexture);
    gl.activeTexture(activeTexture);
    gl.bindVertexArray(previousVertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, previousBuffer);
    gl.useProgram(previousProgram);
    gl.depthMask(depthMask);
    gl.blendEquationSeparate(blendState.equationRgb, blendState.equationAlpha);
    gl.blendFuncSeparate(
      blendState.sourceRgb,
      blendState.destinationRgb,
      blendState.sourceAlpha,
      blendState.destinationAlpha
    );
    if (!blendingEnabled) gl.disable(gl.BLEND);
    if (!depthTestEnabled) gl.disable(gl.DEPTH_TEST);
    if (cullingEnabled) gl.enable(gl.CULL_FACE);
  },
  onRemove: function (mapInstance, gl) {
    if (this.vertexBuffer) gl.deleteBuffer(this.vertexBuffer);
    if (this.vertexArray) gl.deleteVertexArray(this.vertexArray);
    if (this.program) gl.deleteProgram(this.program);
    if (this.textures) {
      gl.deleteTexture(this.textures.SPBU);
      gl.deleteTexture(this.textures.Pertashop);
    }
    this.vertexBuffer = null;
    this.vertexArray = null;
    this.program = null;
    this.textures = null;
  }
};

function stationModelBox(
  station,
  component,
  offsetX,
  offsetY,
  width,
  depth,
  base,
  height,
  color,
  bearing,
  placement
) {
  const corner = function (x, y) {
    return stationModelCoordinate(station, x, y, bearing, placement);
  };
  const west = offsetX;
  const south = offsetY;
  const east = offsetX + width;
  const north = offsetY + depth;

  return {
    type: "Feature",
    properties: {
      stationId: String(station.properties.id),
      stationType: station.properties.jenis,
      component: component,
      base: base,
      height: height,
      color: color
    },
    geometry: {
      type: "Polygon",
      coordinates: [[
        corner(west, south),
        corner(east, south),
        corner(east, north),
        corner(west, north),
        corner(west, south)
      ]]
    }
  };
}

function stationModelScale(station) {
  return station.properties.jenis === "SPBU" ? 0.8 : 1;
}

function stationModelFootprint(station) {
  const scale = stationModelScale(station);
  return station.properties.jenis === "SPBU"
    ? { minX: -13 * scale, maxX: 13 * scale, minY: -5 * scale, maxY: 7 * scale }
    : { minX: -6.5, maxX: 6.5, minY: -3, maxY: 4.5 };
}

function createRevisedStationModel(station, placement) {
  const properties = station.properties || {};
  const footprint = stationModelFootprint(station);
  const scale = stationModelScale(station);
  const models = [];
  const box = function (component, x, y, width, depth, base, height, color) {
    return stationModelBox(
      station,
      component,
      x * scale,
      y * scale,
      width * scale,
      depth * scale,
      base,
      height,
      color,
      placement.bearing,
      placement
    );
  };

  models.push(box(
    "pelataran-beton",
    footprint.minX / scale,
    footprint.minY / scale,
    (footprint.maxX - footprint.minX) / scale,
    (footprint.maxY - footprint.minY) / scale,
    0,
    0.12,
    "#d5d2c9"
  ));

  function addDispenser(x, y, scale) {
    const size = function (value) { return value * scale; };
    models.push(box(
      "badan-dispenser",
      x,
      y,
      size(0.82),
      size(0.62),
      size(0.28),
      size(1.82),
      "#f3f2ec"
    ));
    models.push(box(
      "panel-merah-dispenser",
      x,
      y - size(0.3),
      size(0.82),
      size(0.07),
      size(0.45),
      size(1.58),
      "#c62828"
    ));
    models.push(box(
      "layar-dispenser",
      x + size(0.18),
      y - size(0.34),
      size(0.44),
      size(0.035),
      size(1.48),
      size(1.72),
      "#263238"
    ));
    models.push(box(
      "selang-dispenser",
      x + size(0.39),
      y + size(0.24),
      size(0.055),
      size(0.055),
      size(0.82),
      size(1.34),
      "#343a40"
    ));
    models.push(box(
      "lengkung-selang",
      x + size(0.2),
      y + size(0.24),
      size(0.22),
      size(0.055),
      size(0.82),
      size(0.9),
      "#343a40"
    ));
  }

  if (properties.jenis === "SPBU") {
    models.push(box("bangunan-pendukung", -12.5, 1.8, 5.5, 5, 0.12, 3.1, "#e5ded2"));
    models.push(box("permukaan-kanopi", -6.2, -4.8, 13.4, 9.6, 4.42, 4.78, "#f5f4ee"));
    models.push(box("fascia-depan", -6.2, -4.8, 13.4, 0.38, 4.08, 4.46, "#c62828"));
    models.push(box("fascia-belakang", -6.2, 4.42, 13.4, 0.38, 4.08, 4.46, "#c62828"));
    models.push(box("fascia-kiri", -6.2, -4.42, 0.38, 8.84, 4.08, 4.46, "#c62828"));
    models.push(box("fascia-kanan", 6.82, -4.42, 0.38, 8.84, 4.08, 4.46, "#c62828"));
    [-5.55, 6.95].forEach(function (x) {
      [-4.05, 3.7].forEach(function (y) {
        models.push(box("tiang-kanopi", x, y, 0.34, 0.34, 0.12, 4.42, "#ecebe5"));
      });
    });
    models.push(box("pulau-pompa-kiri", -5, -2.35, 5, 4.7, 0.12, 0.38, "#aaa9a2"));
    models.push(box("pulau-pompa-kanan", 0, -2.35, 5, 4.7, 0.12, 0.38, "#aaa9a2"));
    [-4.2, -1.7, 1.7, 4.2].forEach(function (x) {
      addDispenser(x - 0.41, -0.31, 1);
    });
    models.push(box("tiang-papan-identitas", 11.55, -0.18, 0.22, 0.22, 0.12, 5.4, "#777873"));
    models.push(box("papan-identitas", 10.1, -0.28, 2.9, 0.16, 3.7, 5.25, "#c62828"));
    models.push(box("aksen-papan-identitas", 10.45, -0.31, 2.2, 0.08, 4.45, 4.62, "#f2c14e"));
    return models;
  }

  if (properties.jenis === "Pertashop") {
    models.push(box("kios-pertashop", -6, 0.55, 5, 3.7, 0.12, 2.9, "#f3f2ec"));
    models.push(box("fascia-kios", -6, 0.48, 5, 0.18, 2.42, 2.78, "#c62828"));
    models.push(box("identitas-kios", -5.15, 0.25, 3.3, 0.08, 1.65, 1.88, "#c62828"));
    models.push(box("kanopi-pertashop", 0.1, -2.65, 5.5, 5.3, 3.38, 3.68, "#f5f4ee"));
    models.push(box("fascia-depan-pertashop", 0.1, -2.65, 5.5, 0.32, 3.08, 3.4, "#c62828"));
    models.push(box("fascia-belakang-pertashop", 0.1, 2.33, 5.5, 0.32, 3.08, 3.4, "#c62828"));
    models.push(box("fascia-samping-pertashop", 0.1, -2.33, 0.32, 4.66, 3.08, 3.4, "#c62828"));
    models.push(box("fascia-samping-pertashop", 5.28, -2.33, 0.32, 4.66, 3.08, 3.4, "#c62828"));
    [0.35, 4.95].forEach(function (x) {
      [-2.05, 1.75].forEach(function (y) {
        models.push(box("tiang-kanopi-pertashop", x, y, 0.28, 0.28, 0.12, 3.38, "#ecebe5"));
      });
    });
    models.push(box("pulau-pompa-pertashop", 1.45, -1.45, 2.7, 2.9, 0.12, 0.36, "#aaa9a2"));
    addDispenser(2.39, -0.31, 0.88);
    return models;
  }

  throw new Error(`Jenis fasilitas untuk model 3D tidak dikenal: ${properties.jenis || "kosong"}.`);
}

function stationIsNearVisibleBounds(station, bounds) {
  const coordinates = coordinatesForStation(station);
  return coordinates[0] >= bounds.getWest() &&
    coordinates[0] <= bounds.getEast() &&
    coordinates[1] >= bounds.getSouth() &&
    coordinates[1] <= bounds.getNorth();
}

function coordinatesInStationFrame(coordinate, station, bearing, placement) {
  const origin = coordinatesForStation(station);
  const deltaX = (coordinate[0] - origin[0]) *
    111320 * Math.cos(origin[1] * Math.PI / 180);
  const deltaY = (coordinate[1] - origin[1]) * 111320;
  const cosine = Math.cos(bearing);
  const sine = Math.sin(bearing);
  return [
    deltaX * cosine + deltaY * sine - (placement ? placement.x : 0),
    -deltaX * sine + deltaY * cosine - (placement ? placement.y : 0)
  ];
}

function pointInsideRectangle(point, rectangle) {
  return point[0] >= rectangle.minX &&
    point[0] <= rectangle.maxX &&
    point[1] >= rectangle.minY &&
    point[1] <= rectangle.maxY;
}

function segmentIntersectsRectangle(start, end, rectangle) {
  const deltaX = end[0] - start[0];
  const deltaY = end[1] - start[1];
  let minimum = 0;
  let maximum = 1;
  const p = [-deltaX, deltaX, -deltaY, deltaY];
  const q = [
    start[0] - rectangle.minX,
    rectangle.maxX - start[0],
    start[1] - rectangle.minY,
    rectangle.maxY - start[1]
  ];

  for (let index = 0; index < 4; index += 1) {
    if (p[index] === 0) {
      if (q[index] < 0) return false;
      continue;
    }
    const ratio = q[index] / p[index];
    if (p[index] < 0) {
      if (ratio > maximum) return false;
      minimum = Math.max(minimum, ratio);
    } else {
      if (ratio < minimum) return false;
      maximum = Math.min(maximum, ratio);
    }
  }

  return true;
}

function pointInsideRing(point, ring) {
  let inside = false;
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index, index += 1) {
    const currentPoint = ring[index];
    const previousPoint = ring[previous];
    const crosses = (currentPoint[1] > point[1]) !== (previousPoint[1] > point[1]) &&
      point[0] < (previousPoint[0] - currentPoint[0]) *
        (point[1] - currentPoint[1]) /
        (previousPoint[1] - currentPoint[1]) + currentPoint[0];
    if (crosses) inside = !inside;
  }
  return inside;
}

function ringIntersectsRectangle(ring, station, bearing, placement, rectangle) {
  const points = ring.map(function (coordinate) {
    return coordinatesInStationFrame(coordinate, station, bearing, placement);
  });
  if (points.some(function (point) { return pointInsideRectangle(point, rectangle); })) return true;
  for (let index = 0; index < points.length; index += 1) {
    const next = points[(index + 1) % points.length];
    if (segmentIntersectsRectangle(points[index], next, rectangle)) return true;
  }
  const corners = [
    [rectangle.minX, rectangle.minY],
    [rectangle.minX, rectangle.maxY],
    [rectangle.maxX, rectangle.minY],
    [rectangle.maxX, rectangle.maxY]
  ];
  return corners.some(function (corner) { return pointInsideRing(corner, points); });
}

function geometryIntersectsRectangle(geometry, station, bearing, placement, rectangle) {
  if (!geometry || !Array.isArray(geometry.coordinates)) return false;
  if (geometry.type === "LineString" || geometry.type === "MultiLineString") {
    const lines = geometry.type === "LineString" ? [geometry.coordinates] : geometry.coordinates;
    return lines.some(function (line) {
      const points = line.map(function (coordinate) {
        return coordinatesInStationFrame(coordinate, station, bearing, placement);
      });
      return points.some(function (point) { return pointInsideRectangle(point, rectangle); }) ||
        points.some(function (point, index) {
          return index > 0 && segmentIntersectsRectangle(points[index - 1], point, rectangle);
        });
    });
  }

  const polygons = geometry.type === "Polygon"
    ? [geometry.coordinates]
    : geometry.type === "MultiPolygon"
      ? geometry.coordinates
      : [];
  return polygons.some(function (polygon) {
    if (!polygon.length) return false;
    const outerRing = polygon[0];
    if (ringIntersectsRectangle(outerRing, station, bearing, placement, rectangle)) {
      return true;
    }
    const corners = [
      [rectangle.minX, rectangle.minY],
      [rectangle.minX, rectangle.maxY],
      [rectangle.maxX, rectangle.minY],
      [rectangle.maxX, rectangle.maxY]
    ];
    return corners.some(function (corner) {
      return pointInsideRing(corner, outerRing) &&
        !polygon.slice(1).some(function (hole) { return pointInsideRing(corner, hole); });
    });
  });
}

function roadBearingAtStation(station, roadFeatures) {
  const origin = coordinatesForStation(station);
  const scaleX = 111320 * Math.cos(origin[1] * Math.PI / 180);
  let closest = null;
  roadFeatures.forEach(function (feature) {
    const geometry = feature.geometry;
    if (!geometry) return;
    const lines = geometry.type === "LineString"
      ? [geometry.coordinates]
      : geometry.type === "MultiLineString"
        ? geometry.coordinates
        : [];
    lines.forEach(function (line) {
      for (let index = 1; index < line.length; index += 1) {
        const start = [
          (line[index - 1][0] - origin[0]) * scaleX,
          (line[index - 1][1] - origin[1]) * 111320
        ];
        const end = [
          (line[index][0] - origin[0]) * scaleX,
          (line[index][1] - origin[1]) * 111320
        ];
        const deltaX = end[0] - start[0];
        const deltaY = end[1] - start[1];
        const ratio = Math.max(0, Math.min(1,
          -(start[0] * deltaX + start[1] * deltaY) /
            (deltaX * deltaX + deltaY * deltaY || 1)
        ));
        const distance = Math.hypot(start[0] + ratio * deltaX, start[1] + ratio * deltaY);
        if (!closest || distance < closest.distance) {
          closest = {
            distance: distance,
            bearing: Math.atan2(deltaY, deltaX)
          };
        }
      }
    });
  });

  return closest && closest.distance <= 100 ? closest.bearing : 0;
}

function stationBuildingDataFor(station, sourceBuildings) {
  const code = String(station.properties.kode || "");
  const bundledData = window.BanjarStationBuildingData &&
    window.BanjarStationBuildingData[code];
  if (bundledData) {
    if (stationFootprintCache.has(code)) return stationFootprintCache.get(code);
    const coverage = { minX: -80, maxX: 80, minY: -80, maxY: 80 };
    const footprintFeatures = bundledData.features.length > 0
      ? bundledData.features
      : sourceBuildings;
    const data = Object.assign({}, bundledData, {
      features: footprintFeatures.filter(function (feature) {
        return geometryIntersectsRectangle(
          feature.geometry,
          station,
          0,
          { x: 0, y: 0 },
          coverage
        );
      })
    });
    stationFootprintCache.set(code, data);
    return data;
  }
  if (stationFootprintCache.has(code)) return stationFootprintCache.get(code);
  if (!map.isSourceLoaded("osmBuildings")) return null;

  const coverage = { minX: -80, maxX: 80, minY: -80, maxY: 80 };
  const features = sourceBuildings.filter(function (feature) {
    return geometryIntersectsRectangle(
      feature.geometry,
      station,
      0,
      { x: 0, y: 0 },
      coverage
    );
  });
  const data = { features: features };
  stationFootprintCache.set(code, data);
  return data;
}

function stationPlacementForStation(station, data, roads, water) {
  const code = String(station.properties.kode || "");
  if (stationPlacementCache.has(code)) return stationPlacementCache.get(code);
  if (!map.isSourceLoaded("osmBuildings")) return null;

  const bearing = roadBearingAtStation(station, roads);
  const footprint = stationModelFootprint(station);
  const yOffsets = station.properties.jenis === "SPBU"
    ? [0, 4, -4, 8, -8]
    : [0, 2, -2, 4, -4];
  const extendedYOffsets = station.properties.jenis === "SPBU"
    ? [12, -12, 16, -16, 20, -20, 24, -24]
    : [6, -6, 8, -8, 10, -10, 12, -12];
  const xOffsets = station.properties.jenis === "SPBU"
    ? [0, 8, -8, 16, -16, 24, -24, 32, -32]
    : [0, 6, -6, 12, -12, 18, -18, 24, -24];
  const evaluateCandidates = function (placements) {
    return placements.filter(function (placement) {
      const intersectsRoad = roads.some(function (feature) {
        return geometryIntersectsRectangle(
          feature.geometry,
          station,
          bearing,
          placement,
          footprint
        );
      });
      const intersectsWater = water.some(function (feature) {
        return geometryIntersectsRectangle(
          feature.geometry,
          station,
          bearing,
          placement,
          footprint
        );
      });
      return !intersectsRoad && !intersectsWater;
    }).map(function (placement) {
      const collisions = data.features.reduce(function (count, feature) {
        return count + (geometryIntersectsRectangle(
          feature.geometry,
          station,
          bearing,
          placement,
          footprint
        ) ? 1 : 0);
      }, 0);
      return Object.assign({}, placement, { collisions: collisions });
    });
  };
  const candidatesForX = function (x) {
    return yOffsets.concat(extendedYOffsets).map(function (y) {
      return { x: x, y: y, bearing: bearing };
    });
  };
  let candidates = evaluateCandidates(candidatesForX(0));
  if (candidates.length === 0) {
    candidates = xOffsets.slice(1).reduce(function (placements, x) {
      return placements.concat([{ x: x, y: 0, bearing: bearing }]);
    }, []);
    candidates = evaluateCandidates(candidates);
  }
  if (candidates.length === 0) {
    const diagonalPlacements = xOffsets.slice(1).reduce(function (placements, x) {
      return placements.concat(yOffsets.slice(1).concat(extendedYOffsets).map(function (y) {
        return { x: x, y: y, bearing: bearing };
      }));
    }, []);
    candidates = evaluateCandidates(diagonalPlacements);
  }

  candidates.sort(function (a, b) {
    return Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y) ||
      a.collisions - b.collisions;
  });
  const selected = candidates.length ? candidates[0] : null;
  stationPlacementCache.set(code, selected);
  if (!selected) {
    console.warn(`Tidak ditemukan tapak bebas jalan/saluran untuk model fasilitas ${code}.`);
  }
  return selected;
}

function syncHiddenBuildingFeatures(nextFeatures) {
  hiddenBuildingFeatures.forEach(function (feature, key) {
    if (nextFeatures.has(key)) return;
    map.setFeatureState({
      source: "osmBuildings",
      sourceLayer: "building",
      id: feature.id
    }, { hiddenByStationModel: false });
  });
  nextFeatures.forEach(function (feature, key) {
    if (hiddenBuildingFeatures.has(key)) return;
    map.setFeatureState({
      source: "osmBuildings",
      sourceLayer: "building",
      id: feature.id
    }, { hiddenByStationModel: true });
  });
  hiddenBuildingFeatures = nextFeatures;
}

function buildingFeaturesIntersectingModel(buildings, station, placement) {
  const footprint = stationModelFootprint(station);
  const intersecting = new Map();
  buildings.forEach(function (feature) {
    if (
      feature.id === undefined ||
      feature.id === null ||
      !geometryIntersectsRectangle(
        feature.geometry,
        station,
        placement.bearing,
        placement,
        footprint
      )
    ) {
      return;
    }
    intersecting.set(`${typeof feature.id}:${feature.id}`, feature);
  });
  return intersecting;
}

function updateVisibleStationModels() {
  stationModelsFrame = null;
  const source = map.getSource("stationModels");
  if (!source) return;

  const zoom = map.getZoom();
  const bounds = map.getBounds();
  const selectedStationCode = selectedFuelStation
    ? String(selectedFuelStation.properties.kode || "")
    : "";
  const keepSelectedModel = zoom >= selectedStationModelMinZoom &&
    selectedFuelStation &&
    stationIsNearVisibleBounds(selectedFuelStation, bounds);
  const showAllVisibleModels = zoom >= stationModelMinZoom;
  if (!showAllVisibleModels && !keepSelectedModel) {
    stationIdentityPlacements = [];
    if (stationModelsDataKey !== "") {
      source.setData({ type: "FeatureCollection", features: [] });
      stationModelsDataKey = "";
    }
    syncHiddenBuildingFeatures(new Map());
    return;
  }
  if (!map.isSourceLoaded("osmBuildings")) return;

  const sourceBuildings = map.querySourceFeatures("osmBuildings", {
    sourceLayer: "building"
  });
  const roads = map.querySourceFeatures("osmBuildings", {
    sourceLayer: "transportation"
  });
  const water = map.querySourceFeatures("osmBuildings", {
    sourceLayer: "waterway"
  }).concat(map.querySourceFeatures("osmBuildings", {
    sourceLayer: "water"
  }));
  const visibleStations = operationalFuelStations.features.filter(function (station) {
    return stationIsNearVisibleBounds(station, bounds) &&
      (showAllVisibleModels ||
        String(station.properties.kode || "") === selectedStationCode);
  });
  const hiddenFeatures = new Map();
  const modelPlacements = new Map();
  const modelStations = [];

  visibleStations.forEach(function (station) {
    const data = stationBuildingDataFor(station, sourceBuildings);
    if (!data) return;
    const placement = stationPlacementForStation(station, data, roads, water);
    if (!placement) return;

    modelPlacements.set(String(station.properties.kode || ""), placement);
    buildingFeaturesIntersectingModel(sourceBuildings, station, placement)
      .forEach(function (feature, key) {
        hiddenFeatures.set(key, feature);
      });
    modelStations.push({ station: station, placement: placement });
  });

  stationIdentityPlacements = modelStations;
  syncHiddenBuildingFeatures(hiddenFeatures);

  const dataKey = Array.from(modelPlacements.entries()).map(function (entry) {
    const placement = entry[1];
    return `${entry[0]}:${placement.bearing}:${placement.x}:${placement.y}`;
  }).join("|");
  if (stationModelsDataKey !== dataKey) {
    const modelFeatures = modelStations.reduce(function (features, model) {
      return features.concat(
        createRevisedStationModel(model.station, model.placement)
      );
    }, []);
    source.setData({
      type: "FeatureCollection",
      features: modelFeatures
    });
    stationModelsDataKey = dataKey;
  }
}

function loadBundledStationFootprint(code) {
  const existing = window.BanjarStationBuildingData &&
    window.BanjarStationBuildingData[code];
  if (existing) return Promise.resolve(existing);
  if (bundledStationFootprintLoads.has(code)) return bundledStationFootprintLoads.get(code);

  const filename = bundledStationFootprintFiles[code];
  if (!filename) return Promise.reject(new Error(`Data footprint bangunan tidak tersedia untuk ${code}.`));

  const promise = new Promise(function (resolve, reject) {
    const script = document.createElement("script");
    script.src = new URL(`data/${filename}`, window.location.href).href;
    script.async = true;
    script.onload = function () {
      const data = window.BanjarStationBuildingData &&
        window.BanjarStationBuildingData[code];
      if (!data || !Array.isArray(data.features) || !data.coverage) {
        reject(new Error(`Data footprint OSM untuk fasilitas ${code} tidak valid.`));
        return;
      }
      resolve(data);
    };
    script.onerror = function () {
      reject(new Error(`Gagal memuat data footprint OSM untuk fasilitas ${code}.`));
    };
    document.head.appendChild(script);
  }).catch(function (error) {
    bundledStationFootprintLoads.delete(code);
    throw error;
  });
  bundledStationFootprintLoads.set(code, promise);
  return promise;
}

function requestStationFootprintData(station) {
  const code = String(station && station.properties && station.properties.kode || "");
  if (!bundledStationFootprintFiles[code]) {
    scheduleStationModelUpdate();
    return;
  }

  loadBundledStationFootprint(code).then(function () {
    stationFootprintCache.delete(code);
    stationPlacementCache.delete(code);
    scheduleStationModelUpdate();
  }).catch(function (error) {
    statusMessage.textContent = error.message;
    statusMessage.hidden = false;
    console.error("Gagal menyiapkan footprint bangunan uji:", error);
  });
}

function scheduleStationModelUpdate() {
  if (stationModelsFrame !== null) return;
  stationModelsFrame = window.requestAnimationFrame(updateVisibleStationModels);
}

function refreshOperationalFuelStations() {
  const previousStatus = selectedFuelStation &&
    selectedFuelStation.properties.status_operasional;
  operationalFuelStations = createOperationalStationCollection();

  const stationsSource = map.getSource("fuelStations");
  if (!stationsSource) return;
  stationsSource.setData(operationalFuelStations);

  if (!selectedFuelStation) return;
  const selectedProperties = selectedFuelStation.properties || {};
  selectedFuelStation = operationalFuelStations.features.find(function (feature) {
    const properties = feature.properties || {};
    return String(properties.id) === String(selectedProperties.id) &&
      String(properties.kode) === String(selectedProperties.kode);
  }) || null;
  if (!selectedFuelStation) return;

  const selectedSource = map.getSource("selectedFuelStation");
  if (selectedSource) {
    selectedSource.setData({
      type: "FeatureCollection",
      features: [selectedFuelStation]
    });
  }
  if (
    stationPopup &&
    stationPopup.isOpen() &&
    previousStatus !== selectedFuelStation.properties.status_operasional
  ) {
    showFuelStationPopup(selectedFuelStation);
  }
  scheduleStationModelUpdate();
}

function updateTwoDimensionalLink(feature) {
  const link=document.querySelector('.view-switch a[href*="qgis2web"]');
  if(!link)return;
  const c=map.getCenter(),u=new URL("../qgis2web_2026_11_25-05_28_55_194681/peta2d.html",window.location.href);
  u.searchParams.set("aksaraView",[c.lat.toFixed(7),c.lng.toFixed(7),(map.getZoom()+1).toFixed(3)].join(","));
  const station=selectedFuelStation;
  if(station && map.getZoom()>=13 && map.getBounds().contains(coordinatesForStation(station))){
    const p=station.properties || {},xy=coordinatesForStation(station);
    u.searchParams.set("stationId",String(p.id));u.searchParams.set("stationCode",String(p.kode||""));
    u.searchParams.set("stationLat",xy[1].toFixed(7));u.searchParams.set("stationLng",xy[0].toFixed(7));
    u.searchParams.set("stationUpdatedAt",String(Date.now()));
  }
  link.href=u.href;
}

function updateCurrentStationUrl(feature) {
  const properties = feature.properties || {};
  const coordinates = coordinatesForStation(feature);
  const params = new URLSearchParams(window.location.search);
  params.set("stationId", String(properties.id));
  params.set("stationCode", String(properties.kode || ""));
  params.set("stationLat", coordinates[1].toFixed(7));
  params.set("stationLng", coordinates[0].toFixed(7));
  params.set("stationUpdatedAt", String(selectedStationState.updatedAt));
  try {
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + "?" + params.toString() + window.location.hash
    );
  } catch (error) {
    console.warn("URL state lokasi terpilih tidak dapat diperbarui.", error);
  }
}

function saveSharedStationState(feature, updatedAt) {
  const properties = feature.properties || {};
  const coordinates = coordinatesForStation(feature);
  const state = {
    stationId: String(properties.id),
    stationCode: String(properties.kode || ""),
    stationLat: coordinates[1],
    stationLng: coordinates[0],
    updatedAt: updatedAt || Math.max(
      Date.now(),
      (Number(selectedStationState.updatedAt) || 0) + 1
    )
  };
  try {
    sessionStorage.setItem(selectedStationStorageKey, JSON.stringify(state));
  } catch (error) {
    console.warn("State lokasi terpilih tidak dapat disimpan ke session storage.", error);
  }
  selectedStationState = state;
}

function showFuelStationPopup(feature) {
  const properties = feature.properties || {};
  const status = String(properties.status_operasional || "Tidak ada data");
  const statusClass = status === "Buka"
    ? "fuel-status-open"
    : status === "Segera buka"
      ? "fuel-status-soon"
      : status === "Tutup"
        ? "fuel-status-closed"
        : "fuel-status-other";
  const fields = [
    ["Jenis", properties.jenis],
    ["Kode", properties.kode],
    ["Alamat", properties.alamat],
    ["Kecamatan", properties.kecamatan],
    ["Kabupaten/Kota", properties.kab_kota],
    ["Jam operasional", properties.jam_operasional || properties.jam_operas],
    ["Status operasional", status],
    ["Atribut administratif", properties.status]
  ];
  const rows = fields.map(([label, value]) =>
    `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`
  ).join("");

  if (stationPopup) stationPopup.remove();
  stationPopup = new maplibregl.Popup({
    className: "fuel-station-popup",
    closeButton: true,
    closeOnClick: true,
    offset: 30,
    maxWidth: "min(360px, calc(100vw - 24px))"
  })
    .setLngLat(coordinatesForStation(feature))
    .setHTML(
      `<div class="fuel-popup-card">
        <div class="fuel-popup-heading"><span class="fuel-popup-kicker">INFORMASI FASILITAS</span><h2>${escapeHtml(properties.nama)}</h2><span class="fuel-popup-status ${statusClass}">${escapeHtml(status)}</span></div>
        <dl>${rows}</dl><p class="fuel-popup-note">Status berdasarkan jadwal, bukan real-time.</p>
      </div>`
    )
    .addTo(map);
}

function selectFuelStation(feature, moveCamera) {
  if (!feature) return;
  selectedFuelStation = feature;
  const selectedSource = map.getSource("selectedFuelStation");
  if (selectedSource) {
    selectedSource.setData({
      type: "FeatureCollection",
      features: [feature]
    });
  }
  const coordinates = coordinatesForStation(feature);
  const code = String(feature.properties.kode || "");
  stationFootprintCache.delete(code);
  stationPlacementCache.delete(code);
  if (moveCamera) {
    map.easeTo({
      center: coordinates,
      zoom: Math.max(map.getZoom(), stationModelMinZoom),
      duration: 500
    });
  }
  saveSharedStationState(feature);
  updateCurrentStationUrl(feature);
  updateTwoDimensionalLink(feature);
  showFuelStationPopup(feature);
  requestStationFootprintData(feature);
}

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
          ["get", "status_operasional"],
          "Buka", "fuel-spbu-open",
          "Tutup", "fuel-spbu-closed",
          "Segera buka", "fuel-spbu-soon",
          "fuel-spbu-other"
        ],
        "Pertashop", [
          "match",
          ["get", "status_operasional"],
          "Buka", "fuel-pertashop-open",
          "Tutup", "fuel-pertashop-closed",
          "Segera buka", "fuel-pertashop-soon",
          "fuel-pertashop-other"
        ],
        "fuel-spbu-other"
      ],
      "icon-size": ["interpolate", ["linear"], ["zoom"], 9, 0.82, 13, 0.88, 16, 1.0],
      "icon-anchor": "bottom",
      "icon-offset": [
        "step",
        ["zoom"],
        ["literal", [0, 0]],
        18.5,
        ["literal", [0, -45]]
      ],
      "icon-pitch-alignment": "viewport",
      "icon-rotation-alignment": "viewport",
      "icon-allow-overlap": true,
      "icon-ignore-placement": true
    }
  });

  map.addSource("selectedFuelStation", {
    type: "geojson",
    data: selectedFuelStation
      ? { type: "FeatureCollection", features: [selectedFuelStation] }
      : { type: "FeatureCollection", features: [] }
  });
  map.addLayer({
    id: "selected-fuel-station-highlight",
    type: "circle",
    source: "selectedFuelStation",
    paint: {
      "circle-radius": ["interpolate",["linear"],["zoom"],8,8,18,15,20,20],
      "circle-color": "#d8b975",
      "circle-opacity": 0.18,
      "circle-stroke-color": "#15364b",
      "circle-stroke-width": 2
    }
  }, "fuel-station-icons");

  map.on("click", "fuel-station-clusters", function (event) {
    const feature = event.features && event.features[0];
    if (!feature) return;

    map.getSource("fuelStations")
      .getClusterExpansionZoom(Number(feature.properties.cluster_id))
      .then(function (zoom) {
        map.easeTo({
        center: feature.geometry.coordinates,
        zoom: zoom,
        duration: 800
});
      })
      .catch(function (error) {
        console.error("Gagal memperbesar cluster SPBU/Pertashop:", error);
      });
  });

  map.on("click", "fuel-station-icons", function (event) {
    const feature = event.features && event.features[0];
    if (!feature) return;
    selectFuelStation(feature, true);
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

window.addEventListener("resize", function () {
  map.setMinZoom(overviewMinZoomForViewport());
});

map.addControl(
  new maplibregl.NavigationControl({
    showZoom: true,
    showCompass: true,
    visualizePitch: true
  }),
  "top-right"
);
// Kontrol reset kamera: geometri wilayah asli, tanpa mengubah pilihan fasilitas.
const overviewBounds = new maplibregl.LngLatBounds();
function extendOverviewCoordinates(coords) {
  if (!Array.isArray(coords)) return;
  if (typeof coords[0] === "number" && typeof coords[1] === "number") {
    overviewBounds.extend([coords[0], coords[1]]);
  } else coords.forEach(extendOverviewCoordinates);
}
administrativeBoundaries.features.forEach(function(feature) {
  if (feature.geometry) extendOverviewCoordinates(feature.geometry.coordinates);
});
map.once("load", function () {
  if (!aksaraIncomingView && !selectedStationCoordinates && !overviewBounds.isEmpty()) {
    map.fitBounds(overviewBounds, {
      padding: {
        top: 35,
        bottom: 35,
        left: 40,
        right: 40
      },
      bearing: -18,
      pitch: 35,
      duration: 800
    });
  }
});
class BanjarHomeControl {
  onAdd(mapInstance) {
    this.container = document.createElement("div");
    this.container.className = "maplibregl-ctrl maplibregl-ctrl-group";
    const button = document.createElement("button");
    button.type = "button";
    button.title = "Reset cakupan Banjar Bakula";
    button.setAttribute("aria-label", button.title);
    button.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#15364b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H3v5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5"/></svg>';
    button.style.display = "grid";
    button.style.placeItems = "center";
    button.addEventListener("click", function() {
      if (stationPopup) stationPopup.remove();
      mapInstance.stop();
      const padding = window.innerWidth <= 760 ? 26 : 65;
      if (!overviewBounds.isEmpty()) {
        mapInstance.fitBounds(overviewBounds, {padding:padding, bearing:0, pitch:0, duration:800});
      } else {
        mapInstance.easeTo({center:[114.71,-3.38], zoom:overviewMinZoomForViewport(), bearing:0, pitch:0, duration:800});
      }
    });
    this.container.appendChild(button);
    return this.container;
  }
  onRemove() { if (this.container) this.container.remove(); }
}

// Tombol kembali ke halaman utama
class BanjarLandingControl {
    onAdd() {
        this.container = document.createElement('div');

        this.container.className =
            'maplibregl-ctrl maplibregl-ctrl-group';

        const button = document.createElement('button');

        button.type = 'button';
        button.title = 'Kembali ke halaman utama';

        button.setAttribute(
            'aria-label',
            'Kembali ke halaman utama'
        );

        button.style.cssText =
            'display:grid;place-items:center;color:#087C65';

        button.innerHTML = `
            <svg width="16" height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
                aria-hidden="true">
                <path d="M3 10l9-7 9 7v10h-6v-6H9v6H3z"/>
            </svg>
        `;

        button.addEventListener('click', function () {
            window.location.href = '../index.html';
        });

        this.container.appendChild(button);

        return this.container;
    }

    onRemove() {
        if (this.container) {
            this.container.remove();
        }
    }
}

map.addControl(new BanjarHomeControl(), 'top-right');
map.addControl(new BanjarLandingControl(), 'top-right');


map.addControl(new maplibregl.ScaleControl({ maxWidth: 120, unit: "metric" }), "bottom-left");
map.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");

map.on("moveend",function(){updateTwoDimensionalLink();});
map.on("zoomend",function(){updateTwoDimensionalLink();});
document.addEventListener("click",function(e){
  if(e.target.closest && e.target.closest('.view-switch a[href*="qgis2web"]')){map.stop();updateTwoDimensionalLink();}
},true);
map.once("load", function () {
  updateTwoDimensionalLink();
  map.addLayer(stationIdentityLayer, "administrative-boundary-casing");
  updateVisibleStationModels();
  if (selectedFuelStation) requestStationFootprintData(selectedFuelStation);
  map.on("moveend", scheduleStationModelUpdate);
  map.on("resize", scheduleStationModelUpdate);
  map.on("sourcedata", function (event) {
    if (event.sourceId === "osmBuildings" && event.isSourceLoaded) {
      scheduleStationModelUpdate();
    }
  });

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
    window.setInterval(refreshOperationalFuelStations, 60 * 1000);
    if (selectedFuelStation) {
      saveSharedStationState(
        selectedFuelStation,
        Number(selectedStationState.updatedAt) || Date.now()
      );
      updateCurrentStationUrl(selectedFuelStation);
      updateTwoDimensionalLink(selectedFuelStation);
      if(!aksaraIncomingView)showFuelStationPopup(selectedFuelStation);
    }
    statusMessage.hidden = true;
  }).catch(function (error) {
    statusMessage.textContent = "Ikon SPBU/Pertashop gagal dimuat.";
    console.error("Gagal menyiapkan marker SPBU dan Pertashop:", error);
  });
});

map.on("error", function (event) {
  console.error("MapLibre gagal memuat peta:", event.error || event);
});

// UI refinement without replacing the existing 3D HTML or models.
(function(){const st=document.createElement('style');st.textContent=`
.fuel-station-popup .maplibregl-popup-content{padding:18px!important;border-radius:18px!important;box-shadow:0 12px 36px #102f3b26!important;color:#15364b;max-height:65vh;overflow:auto}
.fuel-popup-heading{border-bottom:1px solid #e2ebe7;padding-bottom:10px;margin-bottom:10px}.fuel-popup-kicker{display:block;color:#087c65;font-size:10px;font-weight:800;letter-spacing:.09em}.fuel-popup-heading h2{font-size:17px!important;line-height:1.25;margin:6px 18px 8px 0!important}.fuel-popup-card dl{display:grid;gap:8px;margin:0}.fuel-popup-card dl>div{display:grid;grid-template-columns:1fr 1.1fr;gap:12px;align-items:start}.fuel-popup-card dt{font-size:11px;color:#526879}.fuel-popup-card dd{font-size:12px;font-weight:700;margin:0;overflow-wrap:anywhere}.fuel-popup-note{border-top:1px solid #e2ebe7;margin:12px 0 0;padding-top:8px;font-size:10px;color:#526879}.fuel-popup-status{display:inline-block;padding:5px 9px;border-radius:20px;font-weight:700}.maplibregl-ctrl-group{border-radius:12px!important;overflow:hidden;box-shadow:0 4px 18px #102f3b20!important}.maplibregl-ctrl-group button{width:36px;height:36px}.brand-mark{flex-shrink:0}.banjar-beranda-link{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#087c65;text-decoration:none;padding:6px 10px;border-radius:8px;background:#edf7f2;white-space:nowrap}.banjar-beranda-link:hover{background:#d6eee1}.banjar-beranda-link:focus-visible{outline:2px solid #087c65}.banjar-nav-home{margin-top:8px;display:flex;justify-content:flex-start}
@media(max-width:600px){.fuel-station-popup .maplibregl-popup-content{padding:12px!important}.fuel-popup-card dl>div{gap:6px}.banjar-beranda-link{font-size:11px}}
`;document.head.appendChild(st);const brand=document.querySelector('.brand-mark');if(brand){const link=document.createElement('a');link.href='../index.html';link.className='banjar-beranda-link';link.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 10l9-7 9 7v10h-6v-6H9v6H3z"/></svg> Beranda';const group=document.createElement('div');group.className='banjar-nav-home';group.appendChild(link);const header=brand.parentElement;header.insertAdjacentElement('afterend',group);}})();
