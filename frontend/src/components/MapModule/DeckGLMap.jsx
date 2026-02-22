import React, { useMemo, useEffect, useState, useCallback, useRef } from 'react';
import DeckGL from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { HexagonLayer } from '@deck.gl/aggregation-layers';
import { Map } from 'react-map-gl/maplibre';
import { useStore } from '@/store/useStore';
import { getMapData } from '@/lib/api';
import { Layers, Grid3X3, Circle, Droplets, EyeOff } from 'lucide-react';

const MAP_STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';
const HORIZON_HOURS = { '24h': 24, '72h': 72, '7d': 168 };
const CACHE_TTL = 5 * 60 * 1000;

// ─────────────────────────────────────────────────────────────────────────────
// Geometry helpers
// ─────────────────────────────────────────────────────────────────────────────

function pointInRing(lon, lat, ring) {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        const intersect =
            yi > lat !== yj > lat &&
            lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
        if (intersect) inside = !inside;
    }
    return inside;
}

function pointInPolygon(lon, lat, geometry) {
    const { type, coordinates } = geometry;
    if (type === 'Polygon') {
        if (!pointInRing(lon, lat, coordinates[0])) return false;
        for (let h = 1; h < coordinates.length; h++) {
            if (pointInRing(lon, lat, coordinates[h])) return false;
        }
        return true;
    }
    if (type === 'MultiPolygon') {
        return coordinates.some((poly) =>
            pointInPolygon(lon, lat, { type: 'Polygon', coordinates: poly }),
        );
    }
    return false;
}

function distSqToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return (px - ax) ** 2 + (py - ay) ** 2;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return (px - (ax + t * dx)) ** 2 + (py - (ay + t * dy)) ** 2;
}

const LINE_THRESHOLD_SQ = 0.014 * 0.014; // ~1.5 km in degrees²

function pointNearLine(lon, lat, geometry) {
    const segs =
        geometry.type === 'LineString' ? [geometry.coordinates] :
            geometry.type === 'MultiLineString' ? geometry.coordinates : [];
    for (const line of segs) {
        for (let i = 0; i < line.length - 1; i++) {
            const [ax, ay] = line[i], [bx, by] = line[i + 1];
            if (distSqToSegment(lon, lat, ax, ay, bx, by) <= LINE_THRESHOLD_SQ) return true;
        }
    }
    return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// Water detection — pure computation, no side effects, called off the main
// React/MapLibre event chain via setTimeout.
// ─────────────────────────────────────────────────────────────────────────────

function buildWaterSet(map, points) {
    const result = new Set();
    if (!map || !points.length) return result;

    let waterFeatures = [], waterwayFeatures = [];
    try {
        waterFeatures = map.querySourceFeatures('carto', {
            sourceLayer: 'water',
            filter: ['in', 'class', 'ocean', 'river', 'lake'],
        });
    } catch (_) { }
    try {
        waterwayFeatures = map.querySourceFeatures('carto', {
            sourceLayer: 'waterway',
            filter: ['in', 'class', 'river', 'canal'],
        });
    } catch (_) { }

    const seenIds = new Set();
    const dedup = (arr) =>
        arr.filter((f) => {
            const key = f.id ?? JSON.stringify(f.geometry?.coordinates?.[0]?.[0]);
            if (seenIds.has(key)) return false;
            seenIds.add(key);
            return true;
        });

    const polys = dedup(waterFeatures);
    const lines = dedup(waterwayFeatures);

    for (const p of points) {
        const { lon, lat } = p;
        const key = `${lon},${lat}`;
        const inPoly = polys.some((f) => {
            const g = f.geometry;
            return g && (g.type === 'Polygon' || g.type === 'MultiPolygon') && pointInPolygon(lon, lat, g);
        });
        if (inPoly) { result.add(key); continue; }
        const nearLine = lines.some((f) => f.geometry && pointNearLine(lon, lat, f.geometry));
        if (nearLine) result.add(key);
    }
    return result;
}

// ─────────────────────────────────────────────────────────────────────────────
// MapLibre paint helpers
// ─────────────────────────────────────────────────────────────────────────────

function applyWaterStyle(map, highlight) {
    if (!map || !map.isStyleLoaded()) return;
    const ids = new Set(map.getStyle().layers.map((l) => l.id));
    const set = (id, prop, value) => {
        if (ids.has(id)) try { map.setPaintProperty(id, prop, value); } catch (_) { }
    };
    if (highlight) {
        set('water', 'fill-color', 'rgba(20,160,180,0.52)');
        set('water', 'fill-outline-color', 'rgba(56,189,248,0.25)');
        set('water_shadow', 'fill-color', 'rgba(20,160,180,0.18)');
        set('waterway', 'line-color', 'rgba(56,189,248,0.78)');
        set('waterway', 'line-opacity', 0.92);
        set('waterway', 'line-width', ['interpolate', ['linear'], ['zoom'],
            4, 0.9, 8, 2.2, 12, 5.0]);
        set('water_label', 'text-color', 'rgba(125,211,252,0.82)');
        set('waterway_label', 'text-color', 'rgba(125,211,252,0.82)');
    } else {
        set('water', 'fill-color', '#2C353C');
        set('water', 'fill-outline-color', '#2C353C');
        set('water_shadow', 'fill-color', 'transparent');
        set('waterway', 'line-color', 'rgba(63,90,109,1)');
        set('waterway', 'line-opacity', 1);
        set('waterway', 'line-width', { stops: [[8, 0.5], [9, 1], [15, 2], [16, 3]] });
        set('water_label', 'text-color', '#aaa');
        set('waterway_label', 'text-color', '#aaa');
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// Deck.gl helpers
// ─────────────────────────────────────────────────────────────────────────────

const getRiskColor = (score) => {
    if (score >= 0.8) return [220, 38, 38, 230];
    if (score >= 0.6) return [249, 115, 22, 210];
    if (score >= 0.4) return [234, 179, 8, 190];
    if (score >= 0.2) return [34, 197, 94, 170];
    return [100, 116, 139, 130];
};
const getRiskRadius = (score) => Math.max(400, score * 2800);

const HEXAGON_COLOR_RANGE = [
    [34, 197, 94, 200], [234, 179, 8, 200],
    [249, 115, 22, 210], [239, 68, 68, 220],
    [185, 28, 28, 240], [127, 29, 29, 255],
];

const INITIAL_VIEW = { longitude: 78.9, latitude: 22.5, zoom: 4.8, pitch: 0, bearing: 0 };

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────

export function DeckGLMap({ simulatedPoint = null }) {
    const { setActiveZone, horizon, horizonCache, setHorizonCache } = useStore();

    const [mapPoints, setMapPoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [layerMode, setLayerMode] = useState('scatter');
    const [showWater, setShowWater] = useState(true);
    const [waterSet, setWaterSet] = useState(() => new Set());
    const [detectionDone, setDetectionDone] = useState(false);

    // ── Refs ──────────────────────────────────────────────────────────────────
    const mapRef = useRef(null);
    const fetchingRef = useRef(false);
    const showWaterRef = useRef(true);   // mirrors showWater for imperative callbacks
    const mapPointsRef = useRef([]);     // mirrors mapPoints for imperative callbacks
    const detectionTimer = useRef(null);  // debounce handle
    const pendingIdleRef = useRef(null);  // tracks registered idle listener so we
    // can remove it before adding another

    // Keep mirror refs current
    useEffect(() => { mapPointsRef.current = mapPoints; }, [mapPoints]);

    // ── Derived splits ────────────────────────────────────────────────────────
    const { landPoints, waterPoints } = useMemo(() => {
        const land = [], water = [];
        for (const p of mapPoints) {
            (waterSet.has(`${p.lon},${p.lat}`) ? water : land).push(p);
        }
        return { landPoints: land, waterPoints: water };
    }, [mapPoints, waterSet]);

    const visiblePoints = useMemo(
        () => (showWater ? mapPoints : landPoints),
        [showWater, mapPoints, landPoints],
    );

    // ── Water detection ───────────────────────────────────────────────────────
    // KEY FIX: every setState call is wrapped in setTimeout(fn, 0).
    // This breaks out of MapLibre's synchronous _onCameraEvent / resize chain
    // so React never sees a setState during a layout-effect commit, which was
    // the root cause of the "Maximum update depth exceeded" loop.
    //
    // Additionally debounced (100 ms) so rapid move/resize events don't stack
    // up multiple executions.
    const scheduleDetection = useCallback(() => {
        if (detectionTimer.current) clearTimeout(detectionTimer.current);

        detectionTimer.current = setTimeout(() => {
            const map = mapRef.current;
            const points = mapPointsRef.current;
            if (!map || !points.length) return;

            const execute = () => {
                // Remove the pending-idle reference since we're about to run
                pendingIdleRef.current = null;
                // Build the set synchronously (pure computation, no setState here)
                const ws = buildWaterSet(map, points);
                // Defer setState OUT of any MapLibre event handler via another setTimeout
                setTimeout(() => {
                    setWaterSet(ws);
                    setDetectionDone(true);
                }, 0);
            };

            if (map.isStyleLoaded()) {
                execute();
            } else {
                // Remove any previously registered idle listener before adding a new one
                if (pendingIdleRef.current) {
                    map.off('idle', pendingIdleRef.current);
                }
                pendingIdleRef.current = execute;
                map.once('idle', execute);
            }
        }, 100); // 100 ms debounce
    }, []); // stable — reads only refs, no state deps

    // Re-schedule when mapPoints change (new data arrived)
    useEffect(() => {
        mapPointsRef.current = mapPoints;
        if (mapRef.current && mapPoints.length) scheduleDetection();
    }, [mapPoints, scheduleDetection]);

    // Re-schedule after panning (new tiles loaded)
    const handleMoveEnd = useCallback(() => {
        scheduleDetection();
    }, [scheduleDetection]);

    // ── Water style toggle ────────────────────────────────────────────────────
    const handleToggleWater = useCallback(() => {
        const next = !showWaterRef.current;
        showWaterRef.current = next;
        setShowWater(next);
        applyWaterStyle(mapRef.current, next);
    }, []);

    // ── Map load ──────────────────────────────────────────────────────────────
    const handleMapLoad = useCallback((evt) => {
        mapRef.current = evt.target;

        const onReady = () => {
            applyWaterStyle(mapRef.current, showWaterRef.current);
            scheduleDetection();
        };

        if (mapRef.current.isStyleLoaded()) {
            onReady();
        } else {
            mapRef.current.once('idle', onReady);
        }
    }, [scheduleDetection]);

    // Cleanup timers on unmount
    useEffect(() => {
        return () => {
            if (detectionTimer.current) clearTimeout(detectionTimer.current);
            if (pendingIdleRef.current && mapRef.current) {
                mapRef.current.off('idle', pendingIdleRef.current);
            }
        };
    }, []);

    // ── Data fetching ─────────────────────────────────────────────────────────
    const fetchMapData = useCallback(async (h, force = false) => {
        if (fetchingRef.current && !force) return;
        fetchingRef.current = true;
        setLoading(true);
        const horizonHours = HORIZON_HOURS[h] ?? null;
        const cacheEntry = horizonCache[h];
        if (!force && cacheEntry?.data && Date.now() - cacheEntry.fetchedAt < CACHE_TTL) {
            setMapPoints(cacheEntry.data);
            setLoading(false);
            fetchingRef.current = false;
            return;
        }
        try {
            const points = await getMapData(null, 500, horizonHours);
            const arr = Array.isArray(points) ? points : [];
            setMapPoints(arr);
            setHorizonCache(h, arr);
        } catch (err) {
            console.error('Map data fetch failed:', err);
            setMapPoints([]);
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [horizonCache, setHorizonCache]);

    useEffect(() => {
        const cacheEntry = horizonCache[horizon];
        const isStale = !cacheEntry?.data || Date.now() - cacheEntry.fetchedAt >= CACHE_TTL;
        fetchMapData(horizon, isStale);
    }, [horizon, horizonCache]); // eslint-disable-line react-hooks/exhaustive-deps

    // ── Deck.gl layers ────────────────────────────────────────────────────────
    const layers = useMemo(() => {
        const result = [];
        if (visiblePoints.length > 0) {
            if (layerMode === 'scatter') {
                result.push(new ScatterplotLayer({
                    id: 'risk-scatter-land',
                    data: landPoints,
                    pickable: true,
                    getPosition: (d) => [d.lon, d.lat],
                    getRadius: (d) => getRiskRadius(d.risk_score),
                    getFillColor: (d) => getRiskColor(d.risk_score),
                    radiusMinPixels: 6, radiusMaxPixels: 50, opacity: 0.85,
                    updateTriggers: { getFillColor: landPoints, getRadius: landPoints },
                    onClick: ({ object }) => object && setActiveZone({
                        hex: object.grid_id, risk: object.risk_score, risk_type: object.risk_type,
                        confidence: object.confidence, lat: object.lat, lon: object.lon, driver: object.risk_type,
                    }),
                }));
                if (showWater && waterPoints.length > 0) {
                    result.push(new ScatterplotLayer({
                        id: 'risk-scatter-water',
                        data: waterPoints,
                        pickable: true,
                        getPosition: (d) => [d.lon, d.lat],
                        getRadius: (d) => getRiskRadius(d.risk_score),
                        getFillColor: (d) => getRiskColor(d.risk_score),
                        radiusMinPixels: 6, radiusMaxPixels: 50, opacity: 0.85,
                        stroked: true, lineWidthMinPixels: 2,
                        getLineColor: () => [56, 189, 248, 220],
                        updateTriggers: { getFillColor: waterPoints },
                        onClick: ({ object }) => object && setActiveZone({
                            hex: object.grid_id, risk: object.risk_score, risk_type: object.risk_type,
                            confidence: object.confidence, lat: object.lat, lon: object.lon, driver: object.risk_type,
                        }),
                    }));
                }
            } else {
                result.push(new HexagonLayer({
                    id: 'risk-hexagon',
                    data: visiblePoints,
                    pickable: true, extruded: true,
                    radius: 12000, elevationScale: 200, elevationRange: [0, 3000],
                    getPosition: (d) => [d.lon, d.lat],
                    getElevationWeight: (d) => d.risk_score,
                    getColorWeight: (d) => d.risk_score,
                    colorAggregation: 'MEAN', elevationAggregation: 'MEAN',
                    colorRange: HEXAGON_COLOR_RANGE,
                    coverage: 0.88, upperPercentile: 100,
                    material: { ambient: 0.64, diffuse: 0.6, shininess: 32, specularColor: [51, 51, 51] },
                    transitions: { elevationScale: 1000 },
                    onClick: ({ object }) => {
                        if (object?.points?.length > 0) {
                            const top = object.points.reduce((a, b) =>
                                (a.source?.risk_score || 0) > (b.source?.risk_score || 0) ? a : b);
                            const src = top.source || {};
                            setActiveZone({
                                hex: src.grid_id || 'hex-cluster', risk: src.risk_score || 0,
                                risk_type: src.risk_type || 'aggregated', confidence: src.confidence || 0,
                                lat: src.lat, lon: src.lon, driver: src.risk_type || 'multi',
                            });
                        }
                    },
                }));
            }
        }
        if (simulatedPoint) {
            result.push(new ScatterplotLayer({
                id: 'sim-point', data: [simulatedPoint], pickable: false,
                getPosition: (d) => [d.lon, d.lat], getRadius: () => 1200,
                getFillColor: () => [139, 92, 246, 220],
                radiusMinPixels: 10, radiusMaxPixels: 60,
                stroked: true, lineWidthMinPixels: 2,
                getLineColor: () => [255, 255, 255, 180],
            }));
        }
        return result;
    }, [landPoints, waterPoints, visiblePoints, showWater, setActiveZone, simulatedPoint, layerMode]);

    // ── Tooltip ───────────────────────────────────────────────────────────────
    const getTooltip = useCallback(({ object }) => {
        if (!object) return null;
        if (object.points) {
            const count = object.points.length;
            const avgRisk = object.points.reduce((s, p) => s + (p.source?.risk_score || 0), 0) / count;
            const sc = avgRisk >= 0.7 ? '#ef4444' : avgRisk >= 0.4 ? '#f59e0b' : '#22c55e';
            return {
                html: `<div style="padding:10px;font-size:12px;color:white;background:rgba(15,23,42,0.95);border-radius:8px;min-width:160px;border:1px solid rgba(255,255,255,0.1);">
        <div style="font-weight:bold;margin-bottom:4px;">⬡ Hexagon Cluster</div>
        <div>Zones: <b>${count}</b></div>
        <div>Avg Risk: <b style="color:${sc}">${(avgRisk * 100).toFixed(0)}%</b></div>
        <div style="margin-top:4px;font-size:10px;color:#94a3b8;">Click for top zone details</div>
      </div>` };
        }
        if (object.risk_score === undefined) return null;
        const onWater = waterSet.has(`${object.lon},${object.lat}`);
        const sc = object.risk_score >= 0.7 ? '#ef4444' : object.risk_score >= 0.4 ? '#f59e0b' : '#22c55e';
        return {
            html: `<div style="padding:10px;font-size:12px;color:white;background:rgba(15,23,42,0.95);border-radius:8px;min-width:160px;border:1px solid rgba(255,255,255,0.1);">
      <div style="font-weight:bold;margin-bottom:4px;">
        ${onWater ? '〜' : '📍'} ${object.grid_id || 'Zone'}
        ${onWater ? '<span style="font-size:10px;margin-left:4px;color:#38bdf8;">(river / lake / ocean)</span>' : ''}
      </div>
      <div>Risk Score: <b style="color:${sc}">${(object.risk_score * 100).toFixed(0)}%</b></div>
      <div>Type: <b>${object.risk_type || 'all'}</b></div>
      <div>Confidence: ${((object.confidence || 0) * 100).toFixed(0)}%</div>
      <div style="margin-top:4px;font-size:10px;color:#94a3b8;">Lat ${object.lat?.toFixed(4)}, Lon ${object.lon?.toFixed(4)}</div>
    </div>` };
    }, [waterSet]);

    const viewState = useMemo(() =>
        layerMode === 'hexagon' ? { ...INITIAL_VIEW, pitch: 45, zoom: 5.2 } : INITIAL_VIEW,
        [layerMode]);

    const zoneCount = visiblePoints.length;
    const waterCount = waterPoints.length;

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <div className="relative w-full h-full bg-black/90">

            {/* Controls */}
            <div className="absolute top-4 right-4 z-20 flex flex-col gap-2 items-end">
                <div className="flex bg-card/90 backdrop-blur border border-border rounded-lg overflow-hidden shadow-lg">
                    <button
                        onClick={() => setLayerMode('scatter')}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-all ${layerMode === 'scatter' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                            }`}
                    >
                        <Circle className="w-3.5 h-3.5" /> Scatter
                    </button>
                    <button
                        onClick={() => setLayerMode('hexagon')}
                        className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-all ${layerMode === 'hexagon' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                            }`}
                    >
                        <Grid3X3 className="w-3.5 h-3.5" /> Hexagon
                    </button>
                </div>

                <button
                    onClick={handleToggleWater}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border shadow-lg backdrop-blur transition-all ${showWater
                            ? 'bg-teal-500/15 border-teal-400/40 text-teal-300 hover:bg-teal-500/25'
                            : 'bg-card/90 border-border text-muted-foreground hover:text-foreground hover:bg-muted/50'
                        }`}
                >
                    {showWater ? <Droplets className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    {showWater ? 'Waterways On' : 'Waterways Off'}
                    {detectionDone && waterCount > 0 && (
                        <span className={`ml-1 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${showWater ? 'bg-teal-400/25 text-teal-200' : 'bg-muted text-muted-foreground'
                            }`}>{waterCount}</span>
                    )}
                </button>
            </div>

            {/* Legend */}
            <div className="absolute bottom-6 left-4 z-20 bg-card/90 backdrop-blur border border-border rounded-lg p-3 shadow-lg">
                <div className="text-xs font-semibold mb-2 text-foreground flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-primary" />
                    {layerMode === 'scatter' ? 'Pollution Severity' : 'Risk Density Hexagons'}
                </div>
                <div className="space-y-1.5">
                    {[
                        { color: 'bg-red-500', label: 'Critical (≥80%)' },
                        { color: 'bg-orange-500', label: 'High (60-80%)' },
                        { color: 'bg-yellow-500', label: 'Moderate (40-60%)' },
                        { color: 'bg-green-500', label: 'Low (20-40%)' },
                        { color: 'bg-slate-400', label: 'Minimal (<20%)' },
                    ].map(({ color, label }) => (
                        <div key={label} className="flex items-center gap-2">
                            <span className={`w-3 h-3 rounded-full ${color}`} />
                            <span className="text-xs text-muted-foreground">{label}</span>
                        </div>
                    ))}
                    {showWater && (
                        <>
                            <div className="pt-1 mt-1 border-t border-border flex items-center gap-2">
                                <span className="w-5 h-0.5 rounded" style={{ background: 'rgba(56,189,248,0.78)' }} />
                                <span className="text-xs text-teal-300">Rivers · Lakes · Oceans</span>
                            </div>
                            {detectionDone && waterCount > 0 && (
                                <div className="flex items-center gap-2">
                                    <span className="w-3.5 h-3.5 rounded-full border-2 border-sky-400 bg-transparent" />
                                    <span className="text-xs text-sky-400/80">On-water zones ({waterCount})</span>
                                </div>
                            )}
                        </>
                    )}
                </div>
                <div className="mt-2 pt-2 border-t border-border text-xs text-muted-foreground">
                    {zoneCount} zones · {horizon} · {layerMode === 'scatter' ? '⬤ dots' : '⬡ hex'}
                    {!showWater && waterCount > 0 && (
                        <span className="ml-1 text-teal-400/50">({waterCount} water hidden)</span>
                    )}
                </div>
            </div>

            {loading && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40">
                    <div className="bg-card border border-border rounded-lg px-6 py-4 shadow-xl flex items-center gap-3">
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                        <span className="text-sm font-medium">Loading {horizon} predictions…</span>
                    </div>
                </div>
            )}

            <DeckGL
                initialViewState={viewState}
                controller={true}
                layers={layers}
                getTooltip={getTooltip}
                style={{ position: 'relative', width: '100%', height: '100%' }}
            >
                <Map mapStyle={MAP_STYLE} onLoad={handleMapLoad} onMoveEnd={handleMoveEnd} />
            </DeckGL>
        </div>
    );
}