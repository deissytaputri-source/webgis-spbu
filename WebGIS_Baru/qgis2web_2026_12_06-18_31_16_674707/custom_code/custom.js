/* qgis2web custom JavaScript. Loaded after the generated map scripts. */

map.createPane('pane_Jalan_Utama_Casing');
map.getPane('pane_Jalan_Utama_Casing').style.zIndex = 398;
map.getPane('pane_Jalan_Utama_6').style.zIndex = 399;

function roadStyleForZoom(feature, zoom, casing) {
    var highway = feature.properties.highway;
    var zoomStops = [
        { zoom: 1, scale: 0.21 },
        { zoom: 9, scale: 0.34 },
        { zoom: 12, scale: 0.53 },
        { zoom: 15, scale: 1 }
    ];
    var scale;
    if (zoom <= 15) {
        var lowerStop = zoomStops[0];
        var upperStop = zoomStops[zoomStops.length - 1];
        for (var i = 1; i < zoomStops.length; i++) {
            if (zoom <= zoomStops[i].zoom) {
                lowerStop = zoomStops[i - 1];
                upperStop = zoomStops[i];
                break;
            }
        }
        var progress = (zoom - lowerStop.zoom) / (upperStop.zoom - lowerStop.zoom);
        scale = lowerStop.scale + (upperStop.scale - lowerStop.scale) * progress;
    } else {
        var nativeZoom = Math.min(zoom, 18);
        var beyondNativeZoom = Math.max(0, Math.min(zoom - 18, 3));
        // Keep roads visible but bounded once raster tiles are stretched past native zoom.
        scale = Math.min(
            Math.pow(2, (nativeZoom - 15) * 0.4 + beyondNativeZoom),
            8
        );
    }

    var baseWidths = { trunk: 7, primary: 6, secondary: 5 };
    var width = (baseWidths[highway] || baseWidths.secondary) * scale;
    var casingWidth = width + Math.max(1.6, width * 0.06);
    var casingColors = {
        trunk: '#d7947e',
        primary: '#dcaa91',
        secondary: '#e4cfc2'
    };

    return {
        pane: casing ? 'pane_Jalan_Utama_Casing' : 'pane_Jalan_Utama_6',
        color: casing ? (casingColors[highway] || casingColors.secondary) : ({
            trunk: '#e8b96f',
            primary: '#efd09b',
            secondary: '#f3e7d0'
        }[highway] || '#f3e7d0'),
        opacity: casing ? 0.9 : 1,
        weight: casing ? casingWidth : width,
        lineCap: 'round',
        lineJoin: 'round',
        fillOpacity: 0,
        interactive: !casing
    };
}

var roadCasingLayer = L.geoJSON(json_Jalan_Utama_6, {
    pane: 'pane_Jalan_Utama_Casing',
    interactive: false,
    style: function (feature) {
        return roadStyleForZoom(feature, map.getZoom(), true);
    }
}).addTo(map);

function updateRoadStyles() {
    var zoom = map.getZoom();
    roadCasingLayer.setStyle(function (feature) {
        return roadStyleForZoom(feature, zoom, true);
    });
    layer_Jalan_Utama_6.setStyle(function (feature) {
        return roadStyleForZoom(feature, zoom, false);
    });
}

updateRoadStyles();
map.on('zoomend', updateRoadStyles);
