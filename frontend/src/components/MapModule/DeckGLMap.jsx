import React, { useMemo, useEffect, useState, useCallback, useRef } from 'react';
import DeckGL from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { HexagonLayer } from '@deck.gl/aggregation-layers';
import { Map } from 'react-map-gl/maplibre';
import { useStore } from '@/store/useStore';
import { getMapData } from '@/lib/api';
import { Layers, Grid3X3, Circle } from 'lucide-react';

const MAP_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

// Horizon label → horizon_hours for backend filter
const HORIZON_HOURS = { '24h': 24, '72h': 72, '7d': 168 };
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

// Severity → color mapping for deck.gl
const getRiskColor = (score) => {
    if (score >= 0.8) return [220, 38, 38, 230]; // red
    if (score >= 0.6) return [249, 115, 22, 210]; // orange
    if (score >= 0.4) return [234, 179, 8, 190];  // yellow
    if (score >= 0.2) return [34, 197, 94, 170];  // green
    return [100, 116, 139, 130];                   // slate
};

const getRiskRadius = (score) => Math.max(400, score * 2800);

// Hexagon color range
const HEXAGON_COLOR_RANGE = [
    [34, 197, 94, 200],    // green
    [234, 179, 8, 200],    // yellow
    [249, 115, 22, 210],   // orange
    [239, 68, 68, 220],    // red
    [185, 28, 28, 240],    // dark red
    [127, 29, 29, 255],    // deep crimson
];

const INITIAL_VIEW = {
    longitude: 78.9,
    latitude: 22.5,
    zoom: 4.8,
    pitch: 0,
    bearing: 0,
};

export function DeckGLMap({ simulatedPoint = null }) {
    const { setActiveZone, horizon, horizonCache, setHorizonCache } = useStore();
    const [mapPoints, setMapPoints] = useState([]);
    const [loading, setLoading] = useState(true);
    const [zoneCount, setZoneCount] = useState(0);
    const [layerMode, setLayerMode] = useState('scatter'); // 'scatter' | 'hexagon'
    const fetchingRef = useRef(false);

    const fetchMapData = useCallback(async (h, force = false) => {
        if (fetchingRef.current && !force) return;
        fetchingRef.current = true;
        setLoading(true);

        const horizonHours = HORIZON_HOURS[h] ?? null;
        const cacheEntry = horizonCache[h];

        // Use cached data if still fresh (< 5 min) and not forced
        if (!force && cacheEntry && cacheEntry.data && Date.now() - cacheEntry.fetchedAt < CACHE_TTL) {
            setMapPoints(cacheEntry.data);
            setZoneCount(cacheEntry.data.length);
            setLoading(false);
            fetchingRef.current = false;
            return;
        }

        try {
            const points = await getMapData(null, 500, horizonHours);
            const arr = Array.isArray(points) ? points : [];
            setMapPoints(arr);
            setZoneCount(arr.length);
            setHorizonCache(h, arr);
        } catch (err) {
            console.error('Map data fetch failed:', err);
            setMapPoints([]);
            setZoneCount(0);
        } finally {
            setLoading(false);
            fetchingRef.current = false;
        }
    }, [horizonCache, setHorizonCache]);

    // Re-fetch whenever horizon changes OR cache is invalidated
    useEffect(() => {
        const cacheEntry = horizonCache[horizon];
        const isStale = !cacheEntry || !cacheEntry.data || Date.now() - cacheEntry.fetchedAt >= CACHE_TTL;
        fetchMapData(horizon, isStale);
    }, [horizon, horizonCache]);  // eslint-disable-line react-hooks/exhaustive-deps

    const layers = useMemo(() => {
        const result = [];

        if (mapPoints.length > 0) {
            if (layerMode === 'scatter') {
                result.push(new ScatterplotLayer({
                    id: 'risk-scatter',
                    data: mapPoints,
                    pickable: true,
                    getPosition: d => [d.lon, d.lat],
                    getRadius: d => getRiskRadius(d.risk_score),
                    getFillColor: d => getRiskColor(d.risk_score),
                    radiusMinPixels: 6,
                    radiusMaxPixels: 50,
                    opacity: 0.85,
                    updateTriggers: {
                        getFillColor: mapPoints,
                        getRadius: mapPoints,
                    },
                    onClick: ({ object }) => {
                        if (object) {
                            setActiveZone({
                                hex: object.grid_id,
                                risk: object.risk_score,
                                risk_type: object.risk_type,
                                confidence: object.confidence,
                                lat: object.lat,
                                lon: object.lon,
                                driver: object.risk_type,
                            });
                        }
                    },
                }));
            } else {
                // HexagonLayer mode
                result.push(new HexagonLayer({
                    id: 'risk-hexagon',
                    data: mapPoints,
                    pickable: true,
                    extruded: true,
                    radius: 12000,
                    elevationScale: 200,
                    elevationRange: [0, 3000],
                    getPosition: d => [d.lon, d.lat],
                    getElevationWeight: d => d.risk_score,
                    getColorWeight: d => d.risk_score,
                    colorAggregation: 'MEAN',
                    elevationAggregation: 'MEAN',
                    colorRange: HEXAGON_COLOR_RANGE,
                    coverage: 0.88,
                    upperPercentile: 100,
                    material: {
                        ambient: 0.64,
                        diffuse: 0.6,
                        shininess: 32,
                        specularColor: [51, 51, 51],
                    },
                    transitions: {
                        elevationScale: 1000,
                    },
                    onClick: ({ object }) => {
                        if (object && object.points && object.points.length > 0) {
                            const top = object.points.reduce((a, b) =>
                                (a.source?.risk_score || 0) > (b.source?.risk_score || 0) ? a : b
                            );
                            const src = top.source || {};
                            setActiveZone({
                                hex: src.grid_id || 'hex-cluster',
                                risk: src.risk_score || 0,
                                risk_type: src.risk_type || 'aggregated',
                                confidence: src.confidence || 0,
                                lat: src.lat,
                                lon: src.lon,
                                driver: src.risk_type || 'multi',
                            });
                        }
                    },
                }));
            }
        }

        // Overlay simulated point if provided (from Risk Simulation page)
        if (simulatedPoint) {
            result.push(new ScatterplotLayer({
                id: 'sim-point',
                data: [simulatedPoint],
                pickable: false,
                getPosition: d => [d.lon, d.lat],
                getRadius: () => 1200,
                getFillColor: () => [139, 92, 246, 220], // purple for simulated
                radiusMinPixels: 10,
                radiusMaxPixels: 60,
                stroked: true,
                lineWidthMinPixels: 2,
                getLineColor: () => [255, 255, 255, 180],
            }));
        }

        return result;
    }, [mapPoints, setActiveZone, simulatedPoint, layerMode]);

    const getTooltip = useCallback(({ object }) => {
        if (!object) return null;

        // Hexagon tooltip
        if (object.points) {
            const count = object.points.length;
            const avgRisk = object.points.reduce((s, p) => s + (p.source?.risk_score || 0), 0) / count;
            const scoreColor = avgRisk >= 0.7 ? '#ef4444' : avgRisk >= 0.4 ? '#f59e0b' : '#22c55e';
            return {
                html: `
                    <div style="padding: 10px; font-size: 12px; color: white; background: rgba(15,23,42,0.95); border-radius: 8px; min-width: 160px; border: 1px solid rgba(255,255,255,0.1);">
                        <div style="font-weight: bold; margin-bottom: 4px;">⬡ Hexagon Cluster</div>
                        <div>Zones: <b>${count}</b></div>
                        <div>Avg Risk: <b style="color: ${scoreColor}">${(avgRisk * 100).toFixed(0)}%</b></div>
                        <div style="margin-top:4px; font-size:10px; color: #94a3b8;">Click for top zone details</div>
                    </div>
                `
            };
        }

        // Scatterplot tooltip
        if (object.risk_score === undefined) return null;
        const scoreColor = object.risk_score >= 0.7 ? '#ef4444' : object.risk_score >= 0.4 ? '#f59e0b' : '#22c55e';
        return {
            html: `
                <div style="padding: 10px; font-size: 12px; color: white; background: rgba(15,23,42,0.95); border-radius: 8px; min-width: 160px; border: 1px solid rgba(255,255,255,0.1);">
                    <div style="font-weight: bold; margin-bottom: 4px;">📍 ${object.grid_id || 'Zone'}</div>
                    <div>Risk Score: <b style="color: ${scoreColor}">${(object.risk_score * 100).toFixed(0)}%</b></div>
                    <div>Type: <b>${object.risk_type || 'all'}</b></div>
                    <div>Confidence: ${((object.confidence || 0) * 100).toFixed(0)}%</div>
                    <div style="margin-top:4px; font-size:10px; color: #94a3b8;">Lat ${object.lat?.toFixed(4)}, Lon ${object.lon?.toFixed(4)}</div>
                </div>
            `
        };
    }, []);

    // Adjust view state for hexagon mode (slight pitch for 3D)
    const viewState = useMemo(() => {
        if (layerMode === 'hexagon') {
            return { ...INITIAL_VIEW, pitch: 45, zoom: 5.2 };
        }
        return INITIAL_VIEW;
    }, [layerMode]);

    return (
        <div className="relative w-full h-full bg-black/90">
            {/* Layer Toggle */}
            <div className="absolute top-4 right-4 z-20 flex bg-card/90 backdrop-blur border border-border rounded-lg overflow-hidden shadow-lg">
                <button
                    onClick={() => setLayerMode('scatter')}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-all ${layerMode === 'scatter'
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                        }`}
                    title="Scatter plot view"
                >
                    <Circle className="w-3.5 h-3.5" />
                    Scatter
                </button>
                <button
                    onClick={() => setLayerMode('hexagon')}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-all ${layerMode === 'hexagon'
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                        }`}
                    title="3D Hexagon heatmap view"
                >
                    <Grid3X3 className="w-3.5 h-3.5" />
                    Hexagon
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
                            <span className={`w-3 h-3 rounded-full ${color}`}></span>
                            <span className="text-xs text-muted-foreground">{label}</span>
                        </div>
                    ))}
                </div>
                <div className="mt-2 pt-2 border-t border-border text-xs text-muted-foreground">
                    {zoneCount} zones · {horizon} · {layerMode === 'scatter' ? '⬤ dots' : '⬡ hex'}
                </div>
            </div>

            {loading && (
                <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/40">
                    <div className="bg-card border border-border rounded-lg px-6 py-4 shadow-xl flex items-center gap-3">
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <span className="text-sm font-medium">Loading {horizon} predictions...</span>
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
                <Map mapStyle={MAP_STYLE} reuseMaps />
            </DeckGL>
        </div>
    );
}
