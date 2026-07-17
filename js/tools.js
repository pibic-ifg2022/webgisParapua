(function () {
  const measureLayer = L.layerGroup().addTo(map);
  let measureMode = null;
  let measurePoints = [];
  let previewLayer = null;
  let activeButton = null;
  let extentBounds = null;

  const icons = {
    zoomIn:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    zoomOut:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    home:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    distance:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    area:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10l4 6-4 6H7L3 10l4-6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
    clear:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    print:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V4h10v4M7 16H5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2h-2M7 12h10v8H7v-8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  };

  function setExtentBounds(bounds) {
    if (bounds && bounds.isValid && bounds.isValid()) {
      extentBounds = L.latLngBounds(bounds.getSouthWest(), bounds.getNorthEast());
    }
  }

  function obterExtensaoTotal() {
    if (window.camadaParapua && window.camadaParapua.getLayers().length) {
      const bounds = window.camadaParapua.getBounds();
      if (bounds && bounds.isValid()) {
        return bounds;
      }
    }

    if (extentBounds && extentBounds.isValid()) {
      return extentBounds;
    }

    return L.latLngBounds(
      L.latLng(-21.90, -50.95),
      L.latLng(-21.65, -50.65)
    );
  }

  function zoomExtensaoTotal() {
    const bounds = obterExtensaoTotal();
    map.invalidateSize();
    map.fitBounds(bounds, {
      padding: [40, 40],
      maxZoom: 13,
      animate: true,
    });
  }

  function formatDistance(meters) {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(2)} km`;
    }
    return `${meters.toFixed(1)} m`;
  }

  function formatArea(squareMeters) {
    const hectares = squareMeters / 10000;
    if (hectares >= 1) {
      return `${hectares.toFixed(2)} ha (${squareMeters.toFixed(0)} m²)`;
    }
    return `${squareMeters.toFixed(1)} m²`;
  }

  function areaEmMetrosQuadrados(latlngs) {
    if (latlngs.length < 3) {
      return 0;
    }

    const centro = latlngs
      .reduce(
        (acc, point) => [acc[0] + point.lng, acc[1] + point.lat],
        [0, 0]
      )
      .map((value) => value / latlngs.length);

    const zona = Math.floor((centro[0] + 180) / 6) + 1;
    const sul = centro[1] >= 0 ? "" : " +south";
    const utm =
      `+proj=utm +zone=${zona}${sul} +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`;

    const pontos = latlngs.map((point) =>
      proj4("EPSG:4326", utm, [point.lng, point.lat])
    );

    let area = 0;
    for (let i = 0; i < pontos.length; i += 1) {
      const [x1, y1] = pontos[i];
      const [x2, y2] = pontos[(i + 1) % pontos.length];
      area += x1 * y2 - x2 * y1;
    }

    return Math.abs(area) / 2;
  }

  function clearPreview() {
    if (previewLayer) {
      measureLayer.removeLayer(previewLayer);
      previewLayer = null;
    }
  }

  function clearMeasurements() {
    measureLayer.clearLayers();
    measurePoints = [];
    previewLayer = null;
  }

  function stopMeasureMode() {
    measureMode = null;
    measurePoints = [];
    clearPreview();
    map.doubleClickZoom.enable();
    map.getContainer().style.cursor = "";
    if (activeButton) {
      activeButton.classList.remove("is-active");
      activeButton = null;
    }
  }

  function startMeasureMode(mode, button) {
    if (measureMode === mode) {
      stopMeasureMode();
      return;
    }

    stopMeasureMode();
    measureMode = mode;
    activeButton = button;
    button.classList.add("is-active");
    map.doubleClickZoom.disable();
    map.getContainer().style.cursor = "crosshair";
  }

  function finishMeasurement() {
    clearPreview();

    if (measureMode === "distance" && measurePoints.length >= 2) {
      const line = L.polyline(measurePoints, {
        color: "#dc2626",
        weight: 3,
      }).addTo(measureLayer);

      let total = 0;
      for (let i = 1; i < measurePoints.length; i += 1) {
        total += measurePoints[i - 1].distanceTo(measurePoints[i]);
      }

      line
        .bindTooltip(`Distância: ${formatDistance(total)}`, {
          permanent: true,
          direction: "center",
          className: "measure-tooltip",
        })
        .openTooltip();
    }

    if (measureMode === "area" && measurePoints.length >= 3) {
      const polygon = L.polygon(measurePoints, {
        color: "#2563eb",
        weight: 2,
        fillColor: "#3b82f6",
        fillOpacity: 0.2,
      }).addTo(measureLayer);

      const area = areaEmMetrosQuadrados(measurePoints);
      polygon
        .bindTooltip(`Área: ${formatArea(area)}`, {
          permanent: true,
          direction: "center",
          className: "measure-tooltip",
        })
        .openTooltip();
    }

    measurePoints = [];
  }

  function updatePreview(cursorLatLng) {
    clearPreview();
    if (!measureMode || measurePoints.length === 0) {
      return;
    }

    const pontos = [...measurePoints, cursorLatLng];

    if (measureMode === "distance") {
      previewLayer = L.polyline(pontos, {
        color: "#dc2626",
        weight: 2,
        dashArray: "6 6",
      }).addTo(measureLayer);
      return;
    }

    if (measureMode === "area" && pontos.length >= 2) {
      previewLayer = L.polygon(pontos, {
        color: "#2563eb",
        weight: 2,
        dashArray: "6 6",
        fillColor: "#3b82f6",
        fillOpacity: 0.12,
      }).addTo(measureLayer);
    }
  }

  map.on("click", (event) => {
    if (!measureMode) {
      return;
    }

    measurePoints.push(event.latlng);
    L.circleMarker(event.latlng, {
      radius: 4,
      color: measureMode === "distance" ? "#dc2626" : "#2563eb",
      fillColor: "#fff",
      fillOpacity: 1,
      weight: 2,
    }).addTo(measureLayer);
  });

  map.on("mousemove", (event) => {
    if (measureMode) {
      updatePreview(event.latlng);
    }
  });

  map.on("dblclick", (event) => {
    if (!measureMode) {
      return;
    }
    L.DomEvent.stopPropagation(event);
    finishMeasurement();
  });

  function createButton(container, { title, label, onClick, className = "" }) {
    const button = L.DomUtil.create("button", `toolbar-btn ${className}`, container);
    button.type = "button";
    button.title = title;
    button.setAttribute("aria-label", title);
    button.innerHTML = label;
    L.DomEvent.disableClickPropagation(button);
    L.DomEvent.disableScrollPropagation(button);
    L.DomEvent.on(button, "click", (event) => {
      L.DomEvent.stop(event);
      onClick(button);
    });
    return button;
  }

  function createSeparator(container) {
    L.DomUtil.create("span", "toolbar-separator", container);
  }

  const Toolbar = L.Control.extend({
    options: { position: "topleft" },
    onAdd() {
      const container = L.DomUtil.create("div", "leaflet-bar map-toolbar");

      createButton(container, {
        title: "Aproximar",
        label: icons.zoomIn,
        onClick: () => map.zoomIn(),
      });

      createButton(container, {
        title: "Afastar",
        label: icons.zoomOut,
        onClick: () => map.zoomOut(),
      });

      createButton(container, {
        title: "Extensão total (Parapuã)",
        label: icons.home,
        className: "toolbar-home",
        onClick: () => zoomExtensaoTotal(),
      });

      createSeparator(container);

      createButton(container, {
        title: "Medir distância (clique nos pontos; duplo clique para finalizar)",
        label: icons.distance,
        className: "toolbar-measure-distance",
        onClick: (button) => startMeasureMode("distance", button),
      });

      createButton(container, {
        title: "Medir área (clique nos vértices; duplo clique para finalizar)",
        label: icons.area,
        className: "toolbar-measure-area",
        onClick: (button) => startMeasureMode("area", button),
      });

      createButton(container, {
        title: "Limpar medições",
        label: icons.clear,
        onClick: () => {
          clearMeasurements();
          stopMeasureMode();
        },
      });

      createSeparator(container);

      createButton(container, {
        title: "Imprimir mapa",
        label: icons.print,
        onClick: () => window.print(),
      });

      return container;
    },
  });

  map.zoomControl.remove();
  new Toolbar().addTo(map);

  window.GeoportalTools = {
    setExtentBounds,
    zoomExtensaoTotal,
    clearMeasurements,
    stopMeasureMode,
  };
})();
