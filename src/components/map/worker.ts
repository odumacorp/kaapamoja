import { setWorkerUrl } from "maplibre-gl";

// The bundler cannot locate the map's worker script on its own, so it is served from /public
// (copied there by scripts/copy-map-worker.mjs before dev and build).
setWorkerUrl("/maplibre-gl-worker.mjs");
