const map = L.map("map", {
  center: [-21.7792, -50.7949],
  zoom: 12,
  zoomControl: true,
});
window.map = map;

const basemaps = {
  "OpenStreetMap": L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }),

  "Satélite (Esri)": L.tileLayer(
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    {
      maxZoom: 19,
      attribution:
        "Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community",
    }
  ),

  "Google Satélite": L.tileLayer(
    "https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
    {
      maxZoom: 20,
      subdomains: ["0", "1", "2", "3"],
      attribution: '&copy; <a href="https://maps.google.com">Google</a>',
    }
  ),

  "Topográfico (OpenTopoMap)": L.tileLayer(
    "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 17,
      attribution:
        'Map data: &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, SRTM | Map style: &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)',
    }
  ),
};

basemaps["OpenStreetMap"].addTo(map);

const basemapLabel = document.getElementById("basemap-label");

const camadaParapua = L.geoJSON(null, {
  style: {
    color: "#0f766e",
    weight: 2,
    fillColor: "#14b8a6",
    fillOpacity: 0.12,
  },
  onEachFeature(feature, layer) {
    const props = feature.properties;
    layer.bindPopup(
      `<strong>${props.NM_MUN}</strong><br>` +
        `Área: ${Number(props.AREA_KM2).toFixed(2)} km²<br>` +
        `Região imediata: ${props.NM_RGI}<br>` +
        `UF: ${props.SIGLA_UF}`
    );
  },
});

const camadaImoveis = L.geoJSON(null, {
  style: {
    color: "#b45309",
    weight: 1,
    fillColor: "#f59e0b",
    fillOpacity: 0.35,
  },
  onEachFeature(feature, layer) {
    const props = feature.properties;
    layer.bindPopup(
      `<strong>Imóvel rural</strong><br>` +
        `<strong>Código CAR:</strong> ${props.cod_imovel}<br>` +
        `<strong>Área:</strong> ${Number(props.num_area).toFixed(2)} ha<br>` +
        `<strong>Módulo fiscal:</strong> ${props.mod_fiscal}<br>` +
        `<strong>Condição:</strong> ${props.des_condic}<br>` +
        `<strong>Município:</strong> ${props.municipio}`
    );
  },
});

function criarIconeSaude() {
  const size = 24;
  return L.divIcon({
    className: "saude-marker",
    html: '<span class="saude-icon" aria-hidden="true"></span>',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function criarIconeEducacao() {
  const size = 24;
  return L.divIcon({
    className: "educacao-marker",
    html:
      `<span class="educacao-icon-wrap" aria-hidden="true">` +
      `<img class="educacao-icon" src="img/google_school_71.png" alt="">` +
      `</span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

const iconeSaude = criarIconeSaude();
const iconeEducacao = criarIconeEducacao();

const camadaSaude = L.geoJSON(null, {
  pointToLayer(feature, latlng) {
    return L.marker(latlng, {
      icon: iconeSaude,
      zIndexOffset: 1000,
    });
  },
  onEachFeature(feature, layer) {
    const props = feature.properties;
    const nome = String(props.Nome || "Unidade de saúde").replace(/\n+/g, " ");
    layer.bindPopup(
      `<strong>${nome}</strong><br>` +
        `<strong>ID:</strong> ${props.id ?? "—"}`
    );
  },
});

const camadaEducacao = L.geoJSON(null, {
  pointToLayer(feature, latlng) {
    return L.marker(latlng, {
      icon: iconeEducacao,
      zIndexOffset: 1000,
    });
  },
  onEachFeature(feature, layer) {
    const props = feature.properties;
    const nome = String(props.Nome || "Unidade de educação").replace(/\n+/g, " ");
    layer.bindPopup(
      `<strong>${nome}</strong><br>` +
        `<strong>Modalidade:</strong> ${props.Modalidade || "—"}<br>` +
        `<strong>Natureza:</strong> ${props.Natureza || "—"}<br>` +
        `<strong>ID:</strong> ${props.id ?? "—"}`
    );
  },
});

const overlayLayers = {
  "Limite de Parapuã": camadaParapua,
  "Imóveis rurais": camadaImoveis,
  "Saúde": camadaSaude,
  "Educação": camadaEducacao,
};

window.camadaParapua = camadaParapua;
window.camadaImoveis = camadaImoveis;
window.camadaSaude = camadaSaude;
window.camadaEducacao = camadaEducacao;

L.control
  .layers(basemaps, overlayLayers, {
    position: "topright",
    collapsed: false,
  })
  .addTo(map);

map.on("baselayerchange", (event) => {
  basemapLabel.textContent = `Mapa base: ${event.name}`;
});

const coordsLabel = document.getElementById("coords-label");
const datumLabel = document.getElementById("datum-label");

function obterFusoUtm(longitude, latitude) {
  const zona = Math.floor((longitude + 180) / 6) + 1;
  const hemisferio = latitude >= 0 ? "N" : "S";
  return { zona, hemisferio, rotulo: `${zona}${hemisferio}` };
}

function converterParaUtm(latlng) {
  const { zona, hemisferio, rotulo } = obterFusoUtm(latlng.lng, latlng.lat);
  const sul = hemisferio === "S" ? " +south" : "";
  const definicao =
    `+proj=utm +zone=${zona}${sul} +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`;

  const [easting, northing] = proj4("EPSG:4326", definicao, [
    latlng.lng,
    latlng.lat,
  ]);

  return {
    e: easting,
    n: northing,
    h: Number.isFinite(latlng.alt) ? latlng.alt : null,
    fuso: rotulo,
  };
}

function atualizarCoordenadas(latlng) {
  if (!latlng) {
    coordsLabel.textContent = "E: — | N: — | Fuso: —";
    datumLabel.textContent = "Referencial: SIRGAS 2000 / UTM";
    return;
  }

  const utm = converterParaUtm(latlng);
  let texto =
    `E: ${utm.e.toFixed(3)} m | N: ${utm.n.toFixed(3)} m`;

  if (utm.h !== null) {
    texto += ` | h: ${utm.h.toFixed(3)} m`;
  }

  texto += ` | Fuso: ${utm.fuso}`;
  coordsLabel.textContent = texto;
  datumLabel.textContent = `Referencial: SIRGAS 2000 / UTM fuso ${utm.fuso}`;
}

map.on("mousemove", (event) => {
  atualizarCoordenadas(event.latlng);
});

map.getContainer().addEventListener("mouseleave", () => {
  atualizarCoordenadas(null);
});

function carregarGeoJSON(caminho) {
  return fetch(caminho).then((response) => {
    if (!response.ok) {
      throw new Error(`Não foi possível carregar ${caminho}`);
    }
    return response.json();
  });
}

carregarGeoJSON("data/parapua.geojson")
  .then((parapuaData) => {
    camadaParapua.addData(parapuaData).addTo(map);
    const bounds = camadaParapua.getBounds();
    map.fitBounds(bounds, { padding: [24, 24] });
    if (window.GeoportalTools) {
      window.GeoportalTools.setExtentBounds(bounds);
    }
  })
  .catch((error) => {
    console.error(error);
    basemapLabel.textContent =
      "Erro ao carregar limite municipal. Use abrir.bat (servidor HTTP).";
  });

carregarGeoJSON("data/Imoveis_rurais_parapua.geojson")
  .then((imoveisData) => {
    camadaImoveis.addData(imoveisData);
  })
  .catch((error) => console.error(error));

carregarGeoJSON("data/Parapua_saude.geojson")
  .then((saudeData) => {
    camadaSaude.addData(saudeData);
  })
  .catch((error) => {
    console.error(error);
    basemapLabel.textContent =
      "Erro ao carregar camada Saúde. Execute abrir.bat novamente.";
  });

carregarGeoJSON("data/Parapua_educacao.geojson")
  .then((educacaoData) => {
    camadaEducacao.addData(educacaoData);
  })
  .catch((error) => {
    console.error(error);
    basemapLabel.textContent =
      "Erro ao carregar camada Educação. Execute abrir.bat novamente.";
  });
