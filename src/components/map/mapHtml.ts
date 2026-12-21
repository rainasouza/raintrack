import { colors } from '../../theme';

export type MapPoint = {
  id: string;
  lat: number;
  lon: number;
  label: string;
  /** city = município consultado; favorite = salvo; suggestion = atalho. */
  kind: 'city' | 'favorite' | 'suggestion';
};

export type MapCell = { lat: number; lon: number; half: number; label: string };

export type MapData = {
  points: MapPoint[];
  cell?: MapCell | null;
  interactive?: boolean;
  /** Camada de nomes de lugares. Útil na visão geral; no mapa da cidade o tooltip já nomeia. */
  labels?: boolean;
};

/** Mensagem enviada pelo mapa ao app quando um ponto é tocado. */
export type MapMessage = { type: 'select'; id: string };

/**
 * Página HTML autossuficiente com Leaflet (CDN) e tiles Esri World Dark Gray (sem chave de API).
 * Os dados entram como JSON; cliques voltam via postMessage (web: window.parent;
 * celular: window.ReactNativeWebView).
 */
export function buildMapHtml(data: MapData): string {
  const theme = {
    bg: colors.bg,
    rain: colors.rain,
    text: colors.text,
    highlight: colors.highlight,
    muted: colors.textMuted,
    surface: colors.surface,
  };
  // JSON dentro de <script>: escapa "<" para que nenhum texto feche a tag.
  const payload = JSON.stringify({ data, theme }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="pt-BR"><head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<style>
  html, body, #map { margin: 0; height: 100%; background: ${theme.bg}; }
  .leaflet-container { font-family: system-ui, -apple-system, sans-serif; }
  .leaflet-tooltip { background: ${theme.surface}; color: ${theme.text}; border: 1px solid ${theme.rain}; box-shadow: none; font-size: 12px; }
  .leaflet-tooltip-top:before { border-top-color: ${theme.rain}; }
  .leaflet-control-attribution { background: rgba(0,0,0,.45) !important; color: ${theme.muted}; font-size: 10px; }
  .leaflet-control-attribution a { color: ${theme.text}; }
  .leaflet-bar a { background: ${theme.surface}; color: ${theme.text}; border-color: ${theme.bg}; }
</style>
</head><body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function () {
  var cfg = ${payload};
  var data = cfg.data, t = cfg.theme;
  function send(msg) {
    var s = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else if (window.parent) window.parent.postMessage({ source: 'raintrack-map', payload: s }, '*');
  }
  var map = L.map('map', { zoomControl: data.interactive !== false, attributionControl: true, scrollWheelZoom: false });
  // Esri World Dark Gray: sem chave de API (a CARTO passou a exigir uma). Atenção à ordem {y}/{x}.
  var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/';
  // Atribuição exigida, curta para caber numa linha em 360 px (o prefixo "Leaflet" é opcional).
  map.attributionControl.setPrefix(false);
  // Base com opacidade 0,7 sobre o fundo colors.bg: o cinza neutro vira cinza-ardósia, como os cards.
  L.tileLayer(ESRI + 'World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 16,
    opacity: 0.7,
    attribution: '&copy; <a href="https://www.esri.com" target="_blank">Esri</a>, HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'
  }).addTo(map);
  // Nomes de lugares: por cima da base e abaixo dos marcadores.
  if (data.labels) {
    L.tileLayer(ESRI + 'World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', { maxZoom: 16, opacity: 0.55 }).addTo(map);
  }

  var bounds = [];
  if (data.cell) {
    var c = data.cell;
    var rect = L.rectangle([[c.lat - c.half, c.lon - c.half], [c.lat + c.half, c.lon + c.half]], {
      color: t.rain, weight: 1.5, fillColor: t.rain, fillOpacity: 0.2, dashArray: '4 4'
    }).addTo(map);
    rect.bindTooltip(c.label, { direction: 'top', sticky: true });
    L.circleMarker([c.lat, c.lon], { radius: 3, color: t.rain, fillColor: t.rain, fillOpacity: 1, weight: 0 }).addTo(map);
    bounds.push([c.lat - c.half, c.lon - c.half], [c.lat + c.half, c.lon + c.half]);
  }

  var order = { suggestion: 0, favorite: 1, city: 2 };
  data.points.slice().sort(function (a, b) { return order[a.kind] - order[b.kind]; }).forEach(function (p) {
    var style = p.kind === 'city'
      ? { radius: 8, color: t.text, weight: 2, fillColor: t.rain, fillOpacity: 1 }
      : p.kind === 'favorite'
        ? { radius: 6, color: t.highlight, weight: 2, fillColor: t.highlight, fillOpacity: 0.85 }
        : { radius: 5, color: t.rain, weight: 1.5, fillColor: t.bg, fillOpacity: 0.9 };
    var m = L.circleMarker([p.lat, p.lon], style).addTo(map);
    var tip = document.createElement('span'); tip.textContent = p.label;
    m.bindTooltip(tip, { direction: 'top', offset: [0, -6], permanent: p.kind === 'city' });
    if (p.kind !== 'city') m.on('click', function () { send({ type: 'select', id: p.id }); });
    bounds.push([p.lat, p.lon]);
  });

  if (bounds.length > 1) map.fitBounds(bounds, { padding: [28, 28], maxZoom: data.cell ? 11 : 7 });
  else if (bounds.length === 1) map.setView(bounds[0], 9);
  else map.setView([-7.5, -38.5], 5);
})();
</script>
</body></html>`;
}
