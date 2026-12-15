var hideLabel = function(label) {
    label.labelObject.style.opacity = 0;
    label.labelObject.style.transition = 'opacity 0s';
};
var showLabel = function(label) {
    label.labelObject.style.opacity = 1;
    label.labelObject.style.transition = 'opacity 1s';
};
labelEngine = new labelgun.default(hideLabel, showLabel);

var id = 0;
var labels = [];
var totalMarkers = 0;

function sembunyikanTooltip(layer) {
    if (layer.closeTooltip) layer.closeTooltip();
    var tooltip = layer.getTooltip && layer.getTooltip();
    var element = tooltip && tooltip.getElement();
    if (element) {
        element.style.opacity = "0";
        element.style.display = "none";
    }
}

function resetLabels(markers) {
    labelEngine.reset();
    var i = 0;
    var analysisLabels = [];
    var isAnalysisMode = map.getContainer().classList.contains("map-mode-keterjangkauan");
    var analysisLayer = null;
    if (map.hasLayer(layer_Persenluarjangkauanperkabupatenkota_0)) {
        analysisLayer = layer_Persenluarjangkauanperkabupatenkota_0;
    } else if (map.hasLayer(layer_Persenluarjangkauanperkecamatan_1)) {
        analysisLayer = layer_Persenluarjangkauanperkecamatan_1;
    }

    for (var j = 0; j < markers.length; j++) {
        var marker = markers[j];
        var isAnalysisLayer = marker === layer_Persenluarjangkauanperkabupatenkota_0 ||
            marker === layer_Persenluarjangkauanperkecamatan_1;
        if (isAnalysisLayer) {
            marker.eachLayer(function (label) {
                if (marker === analysisLayer && label.labelPoint && label.getTooltip && label.getTooltip()) {
                    if (marker === layer_Persenluarjangkauanperkecamatan_1 && map.getZoom() < 13) {
                        addLabel(label, ++i);
                    } else {
                        analysisLabels.push(label);
                    }
                } else {
                    sembunyikanTooltip(label);
                }
            });
            continue;
        }
        if (!map.hasLayer(marker)) continue;
        marker.eachLayer(function (label) {
            if ((isAnalysisMode && marker === layer_Bataswilayah_2) ||
                (marker === layer_BatasKecamatan_3 && map.getZoom() < 13)) {
                sembunyikanTooltip(label);
                return;
            }
            addLabel(label, ++i);
        });
    }
    layoutAnalysisLabels(analysisLabels);
    labelEngine.update();
}

function layoutAnalysisLabels(layers) {
    layers.forEach(function (layer) {
        var tooltip = layer.getTooltip();
        if (!layer.labelPoint || !tooltip) return;
        layer.openTooltip(layer.labelPoint);
        var element = tooltip.getElement();
        if (!element) return;
        element.style.opacity = "1";
        element.style.display = "";
        element.style.removeProperty("transition");
        element.style.removeProperty("margin-left");
        element.style.removeProperty("margin-top");
    });
}

function addLabel(layer, id) {

  var label = null;

  // Try tooltip first
  if (layer.getTooltip && layer.getTooltip()) {
      label = layer.getTooltip()._source._tooltip._container;
  }
  // Fall back to divIcon
  else if (layer._icon) {
      label = layer._icon;
  }

  if (label) {

        label.style.opacity = "1";
        label.style.display = "";
        // We need the bounding rectangle of the label itself
        var rect = label.getBoundingClientRect();

        // We convert the container coordinates (screen space) to Lat/lng
        var bottomLeft = map.containerPointToLatLng([rect.left, rect.bottom]);
        var topRight = map.containerPointToLatLng([rect.right, rect.top]);
        var boundingBox = {
          bottomLeft : [bottomLeft.lng, bottomLeft.lat],
          topRight   : [topRight.lng, topRight.lat]
        };

        // Ingest the label into labelgun itself
        var weight = 1;
        if (label.classList.contains('css_Persenluarjangkauanperkabupatenkota_0')) weight = 5;
        else if (label.classList.contains('css_Persenluarjangkauanperkecamatan_1')) weight = 4;
        else if (label.classList.contains('css_Bataswilayah_2')) weight = 3;
        else if (label.classList.contains('css_BatasKecamatan_3')) weight = 2;
        labelEngine.ingestLabel(
          boundingBox,
          id,
          weight,
          label,
          "Test " + id,
          false
        );

        // If the label hasn't been added to the map already
        // add it and set the added flag to true
        if (!layer.added) {
          layer.addTo(map);
          layer.added = true;
        }
  }
}