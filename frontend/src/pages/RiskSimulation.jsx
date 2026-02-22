import React, { useState, useEffect, useCallback } from 'react';
import {
    MapPin, Sliders, Play, RefreshCw, TrendingDown, TrendingUp,
    Activity, AlertCircle, CheckCircle2, Info, BarChart2, Zap, Wind,
    Droplets, Volume2, Trash2, Globe, Radar, Brain, ShieldAlert,
    Target, Layers, ZapOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    getGridPreview,
    predictSingle,
    getRegionProfiles,
    runRegionCascade
} from '@/lib/api';
import { cn } from '@/lib/utils';
import DeckGL from '@deck.gl/react';
import { ScatterplotLayer } from '@deck.gl/layers';
import { Map as MapGL } from 'react-map-gl/maplibre';

const MAP_STYLE = "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json";

const HORIZONS = [
    { label: '24h', hours: 24 },
    { label: '72h', hours: 72 },
    { label: '7d', hours: 168 },
];

const RISK_TYPES = [
    { value: 'all', label: 'All Types', Icon: Activity },
    { value: 'air_quality', label: 'Air Quality', Icon: Wind },
    { value: 'water', label: 'Water', Icon: Droplets },
    { value: 'noise', label: 'Noise', Icon: Volume2 },
    { value: 'waste', label: 'Waste', Icon: Trash2 },
];

// Default parameter values
const DEFAULT_PARAMS = {
    violationCount: 15, // Higher default for better demo visuals
    complaintCount: 45,
    sensorAqi: 280,
    recencyScore: 8,
    industrialProximity: 1.5,
    populationDensity: 85,
    waterBodyProximity: 0.8,
    noiseLevel: 78,
};

function Slider({ label, value, min, max, step = 1, unit = '', onChange, description, icon: Icon }) {
    const pct = ((value - min) / (max - min)) * 100;
    const color = pct > 70 ? '#ef4444' : pct > 40 ? '#f59e0b' : '#22c55e';
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground flex items-center gap-1.5">
                    {Icon && <Icon className="w-3.5 h-3.5 text-muted-foreground" />}
                    {label}
                </span>
                <span className="font-bold tabular-nums" style={{ color }}>{value}{unit}</span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={e => onChange(Number(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-primary bg-muted"
            />
            {description && (
                <p className="text-xs text-muted-foreground">{description}</p>
            )}
        </div>
    );
}

function DeltaBadge({ delta }) {
    const pct = (delta * 100).toFixed(1);
    if (Math.abs(delta) < 0.005) return <span className="text-xs font-semibold text-muted-foreground">No change</span>;
    return delta > 0
        ? <span className="flex items-center gap-1 text-xs font-bold text-destructive"><TrendingUp className="w-3.5 h-3.5" />+{pct}%</span>
        : <span className="flex items-center gap-1 text-xs font-bold text-green-500"><TrendingDown className="w-3.5 h-3.5" />{pct}%</span>;
}

function RiskGauge({ score, label }) {
    const pct = score * 100;
    const color = score >= 0.7 ? '#ef4444' : score >= 0.4 ? '#f59e0b' : '#22c55e';
    const textColor = score >= 0.7 ? 'text-destructive' : score >= 0.4 ? 'text-yellow-500' : 'text-green-500';
    return (
        <div className="space-y-1">
            <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
            <div className={`text-3xl font-black ${textColor}`}>
                {pct.toFixed(1)}<span className="text-sm font-normal text-muted-foreground ml-1">%</span>
            </div>
            <div className="w-full bg-muted rounded-full h-1.5 overflow-hidden">
                <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, background: color }} />
            </div>
        </div>
    );
}

export default function RiskSimulation() {
    // Location
    const [lat, setLat] = useState(19.08);
    const [lon, setLon] = useState(72.88);
    const [gridId, setGridId] = useState('');
    const [resolving, setResolving] = useState(false);

    // Prediction Settings
    const [horizon, setHorizon] = useState('72h');
    const [riskType, setRiskType] = useState('all');

    // Environmental Parameters
    const [params, setParams] = useState(DEFAULT_PARAMS);

    // Result
    const [result, setResult] = useState(null);
    const [running, setRunning] = useState(false);
    const [error, setError] = useState('');
    const [autoRunPending, setAutoRunPending] = useState(false);

    // Cascading & Profiles
    const [profiles, setProfiles] = useState([]);
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [useAi, setUseAi] = useState(true);

    useEffect(() => {
        getRegionProfiles().then(data => {
            setProfiles(data);
            if (data.length > 0) setSelectedProfile(data[0]);
        }).catch(err => console.error("Failed to load profiles", err));
    }, []);

    // Debounce timer for auto-run
    const debounceRef = useRef(null);
    const hasRunOnce = useRef(false);

    const horizonHours = HORIZONS.find(h => h.label === horizon)?.hours ?? 72;

    const setParam = useCallback((key, value) => {
        setParams(prev => ({ ...prev, [key]: value }));
    }, []);

    const handleResolveGrid = useCallback(async () => {
        setResolving(true);
        setError('');
        try {
            const data = await getGridPreview(lat, lon);
            setGridId(data.grid_id || data.id || 'resolved');
        } catch (e) {
            setError('Could not resolve grid. Check lat/lon.');
        } finally {
            setResolving(false);
        }
    }, [lat, lon]);

    const runPrediction = useCallback(async () => {
        setRunning(true);
        setError('');
        try {
            // 1. Primary Risk Prediction
            const simRes = await predictSingle({
                lat,
                lon,
                horizon_hours: horizonHours,
                risk_type: riskType,
                use_sensors: true,
                overrides: {
                    violation_count_7d: params.violationCount,
                    complaint_count_7d: params.complaintCount,
                    sensor_aqi: params.sensorAqi,
                    recency_decay_score: params.recencyScore,
                    industrial_proximity_km: params.industrialProximity,
                    population_density_norm: params.populationDensity / 100,
                    water_body_proximity_km: params.waterBodyProximity,
                    noise_level_db: params.noiseLevel,
                },
            });

            // 2. Immediate Cascading Analysis (Domain Aware)
            const cascadeRes = await runRegionCascade({
                grid_id: simRes.grid_id,
                region_id: selectedProfile?.id || "METRO_DENSE_URBAN",
                primary_scores: {
                    air: params.sensorAqi / 500,
                    soil: params.violationCount / 50,
                    industrial: (10 - params.industrialProximity) / 10,
                    water: (10 - params.waterBodyProximity) / 10,
                    heat: params.recencyScore / 10,
                    waste: params.complaintCount / 200
                },
                use_ai: useAi
            });

            setResult({
                ...simRes,
                cascade_full: cascadeRes.cascade,
                ai_report: cascadeRes.ai_report
            });

            if (!gridId) setGridId(simRes.grid_id);
            hasRunOnce.current = true;
            setAutoRunPending(false);
        } catch (e) {
            setError(e.message || 'Simulation cluster failed. Check backend connectivity.');
        } finally {
            setRunning(false);
        }
    }, [lat, lon, horizonHours, riskType, params, gridId, selectedProfile, useAi]);

    // Auto-run with debounce whenever parameters, horizon, or risk type change
    useEffect(() => {
        if (!hasRunOnce.current) return; // only auto-run after first manual run
        setAutoRunPending(true);
        if (debounceRef.current) clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            runPrediction();
        }, 800);
        return () => clearTimeout(debounceRef.current);
    }, [params, horizon, riskType]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleReset = useCallback(() => {
        setParams(DEFAULT_PARAMS);
        setResult(null);
        setError('');
        hasRunOnce.current = false;
        setAutoRunPending(false);
    }, []);

    // Map layers
    const mapPoint = result
        ? [{ lat: result.lat, lon: result.lon, origScore: result.original_risk_score, simScore: result.simulated_risk_score }]
        : [{ lat, lon, origScore: 0, simScore: 0 }];

    const layers = [
        // Original risk point (hollow ring)
        result && new ScatterplotLayer({
            id: 'orig-location',
            data: [{ lat: result.lat, lon: result.lon, score: result.original_risk_score }],
            getPosition: d => [d.lon, d.lat],
            getRadius: () => 1000,
            getFillColor: () => [0, 0, 0, 0],
            stroked: true,
            lineWidthMinPixels: 2,
            getLineColor: d => d.score > 0.7 ? [220, 38, 38, 180] : d.score > 0.4 ? [249, 115, 22, 180] : [34, 197, 94, 180],
            radiusMinPixels: 14,
            radiusMaxPixels: 70,
        }),
        // Simulated risk point (filled)
        new ScatterplotLayer({
            id: 'sim-location',
            data: mapPoint,
            getPosition: d => [d.lon, d.lat],
            getRadius: () => 700,
            getFillColor: d => d.simScore > 0.7
                ? [220, 38, 38, 200]
                : d.simScore > 0.4
                    ? [249, 115, 22, 200]
                    : [34, 197, 94, 200],
            radiusMinPixels: 10,
            radiusMaxPixels: 55,
            stroked: true,
            lineWidthMinPixels: 2,
            getLineColor: () => [255, 255, 255, 200],
        }),
    ].filter(Boolean);

    const viewState = {
        latitude: lat,
        longitude: lon,
        zoom: 11,
        pitch: 0,
        bearing: 0,
    };

    const origPct = result ? (result.original_risk_score * 100).toFixed(1) : '--';
    const simPct = result ? (result.simulated_risk_score * 100).toFixed(1) : '--';

    return (
        <div className="flex h-full overflow-hidden">
            {/* ─── Left Panel ─────────────────────────────────────────────── */}
            <div className="w-[380px] flex-none flex flex-col h-full border-r border-border bg-card overflow-y-auto">
                {/* Header */}
                <div className="p-5 border-b border-border">
                    <div className="flex items-center gap-2 mb-1">
                        <Sliders className="w-5 h-5 text-primary" />
                        <h1 className="text-lg font-bold tracking-tight">Risk Simulation</h1>
                        {autoRunPending && (
                            <span className="ml-auto flex items-center gap-1 text-xs text-primary animate-pulse">
                                <RefreshCw className="w-3 h-3 animate-spin" /> Computing…
                            </span>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                        Adjust environmental parameters to predict future risk for any grid location.
                        Changes auto-recompute after you stop adjusting.
                    </p>
                </div>

                {/* Location Picker */}
                <div className="p-5 border-b border-border space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                        <MapPin className="w-4 h-4 text-primary" />
                        Location
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Latitude</label>
                            <input
                                type="number"
                                step="0.01"
                                value={lat}
                                onChange={e => { setLat(Number(e.target.value)); setGridId(''); setResult(null); hasRunOnce.current = false; }}
                                className="w-full bg-muted border border-border rounded-md px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Longitude</label>
                            <input
                                type="number"
                                step="0.01"
                                value={lon}
                                onChange={e => { setLon(Number(e.target.value)); setGridId(''); setResult(null); hasRunOnce.current = false; }}
                                className="w-full bg-muted border border-border rounded-md px-3 py-1.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>
                    </div>
                    <button
                        onClick={handleResolveGrid}
                        disabled={resolving}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border border-border bg-muted/50 hover:bg-muted transition-all disabled:opacity-50"
                    >
                        {resolving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <MapPin className="w-3.5 h-3.5" />}
                        Resolve Grid Cell
                    </button>
                    {gridId && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-green-500" />
                            Grid: <span className="font-mono font-semibold text-foreground">{gridId.slice(0, 16)}…</span>
                        </div>
                    )}
                </div>

                {/* Horizon & Risk Type */}
                <div className="p-5 border-b border-border space-y-3">
                    <div className="flex items-center gap-2 text-sm font-semibold">
                        <Activity className="w-4 h-4 text-primary" />
                        Prediction Settings
                    </div>
                    <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Time Horizon</label>
                        <div className="flex gap-1">
                            {HORIZONS.map(h => (
                                <button
                                    key={h.label}
                                    onClick={() => setHorizon(h.label)}
                                    className={cn(
                                        'flex-1 py-1.5 text-sm font-semibold rounded-md transition-all',
                                        horizon === h.label ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                                    )}
                                >
                                    {h.label}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label className="text-xs text-muted-foreground mb-1 block">Risk Category</label>
                        <div className="grid grid-cols-2 gap-1.5">
                            {RISK_TYPES.map(({ value, label, Icon }) => (
                                <button
                                    key={value}
                                    onClick={() => setRiskType(value)}
                                    className={cn(
                                        'flex items-center gap-1.5 px-2 py-1.5 text-xs font-medium rounded-md border transition-all',
                                        riskType === value
                                            ? 'bg-primary text-primary-foreground border-primary'
                                            : 'bg-muted/40 text-muted-foreground border-border hover:bg-muted'
                                    )}
                                >
                                    <Icon className="w-3 h-3" />
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Parameter Sliders */}
                <div className="p-5 border-b border-border space-y-5">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm font-semibold">
                            <BarChart2 className="w-4 h-4 text-primary" />
                            Environmental Parameters
                        </div>
                        <button
                            onClick={handleReset}
                            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                        >
                            Reset All
                        </button>
                    </div>

                    <Slider
                        label="Violation Activity (7d)"
                        value={params.violationCount}
                        min={0} max={50}
                        onChange={v => setParam('violationCount', v)}
                        description="Industrial violations in past 7 days"
                    />
                    <Slider
                        label="Complaint Volume (7d)"
                        value={params.complaintCount}
                        min={0} max={200}
                        onChange={v => setParam('complaintCount', v)}
                        description="Citizen complaints received in past 7 days"
                    />
                    <Slider
                        label="Air Quality Index (AQI)"
                        value={params.sensorAqi}
                        min={0} max={500} step={5}
                        unit=" AQI"
                        onChange={v => setParam('sensorAqi', v)}
                        description="0 = Good · 300+ = Hazardous"
                    />
                    <Slider
                        label="Recency Score"
                        value={params.recencyScore}
                        min={0} max={10} step={0.5}
                        onChange={v => setParam('recencyScore', v)}
                        description="Weight of recent vs historical events (0–10)"
                    />
                    <Slider
                        label="Industrial Proximity"
                        value={params.industrialProximity}
                        min={0} max={20} step={0.5}
                        unit=" km"
                        onChange={v => setParam('industrialProximity', v)}
                        description="Distance to nearest industrial zone"
                    />
                    <Slider
                        label="Population Density"
                        value={params.populationDensity}
                        min={0} max={100} step={1}
                        unit="%"
                        onChange={v => setParam('populationDensity', v)}
                        description="Relative population density (0 = sparse, 100 = dense)"
                    />
                    <Slider
                        label="Water Body Proximity"
                        value={params.waterBodyProximity}
                        min={0} max={20} step={0.5}
                        unit=" km"
                        onChange={v => setParam('waterBodyProximity', v)}
                        description="Distance to nearest water body"
                    />
                    <Slider
                        label="Noise Level"
                        value={params.noiseLevel}
                        min={30} max={120} step={1}
                        unit=" dB"
                        onChange={v => setParam('noiseLevel', v)}
                        description="Average ambient noise level in decibels"
                    />
                </div>

                {/* Region Profile Selection */}
                <div className="p-5 border-b border-border space-y-4 bg-primary/[0.03]">
                    <div className="flex items-center gap-2 text-xs font-black uppercase text-primary tracking-[0.2em]">
                        <Globe className="w-3.5 h-3.5" />
                        Regional Context
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                        {profiles.map(p => (
                            <button
                                key={p.id}
                                onClick={() => setSelectedProfile(p)}
                                className={cn(
                                    "text-left px-3 py-2 rounded-lg text-xs transition-all border duration-300",
                                    selectedProfile?.id === p.id
                                        ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20 scale-[1.02] font-bold"
                                        : "bg-muted/30 border-transparent hover:border-border/50 text-muted-foreground hover:bg-muted/50"
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    {p.name}
                                    {selectedProfile?.id === p.id && <CheckCircle2 className="w-3 h-3" />}
                                </div>
                            </button>
                        ))}
                    </div>

                    <div className="pt-2">
                        <div className="flex items-center justify-between p-3 rounded-xl bg-card border border-border/50 shadow-sm transition-all hover:border-primary/30 group">
                            <div className="flex flex-col">
                                <span className="text-[10px] font-black uppercase text-muted-foreground tracking-tighter group-hover:text-primary transition-colors">AI Narrative Engine</span>
                                <span className="text-[9px] text-muted-foreground/60 leading-none">Context-aware briefings</span>
                            </div>
                            <button
                                onClick={() => setUseAi(!useAi)}
                                className={cn(
                                    "w-10 h-5 rounded-full relative transition-all duration-300 ring-1 ring-inset ring-black/5",
                                    useAi ? "bg-primary shadow-inner" : "bg-muted shadow-inner"
                                )}
                            >
                                <div className={cn(
                                    "absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-md transition-all duration-300 border border-black/5",
                                    useAi ? "left-5.5" : "left-0.5"
                                )} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Run Button Container */}
                <div className="p-6 mt-auto bg-gradient-to-t from-background to-transparent sticky bottom-0">
                    {error && (
                        <div className="flex items-start gap-3 bg-destructive/10 text-destructive text-[11px] font-medium px-4 py-3 rounded-xl border border-destructive/20 mb-4 animate-in fade-in slide-in-from-bottom-2">
                            <AlertCircle className="w-4 h-4 mt-0.5 flex-none" />
                            {error}
                        </div>
                    )}
                    <Button
                        onClick={() => { hasRunOnce.current = true; runPrediction(); }}
                        disabled={running}
                        className="w-full gap-3 font-black text-sm h-14 rounded-2xl shadow-xl shadow-primary/30 transition-all hover:scale-[1.02] active:scale-[0.98] uppercase tracking-widest"
                        size="lg"
                    >
                        {running
                            ? <><RefreshCw className="w-5 h-5 animate-spin" /> Neural Mapping...</>
                            : <><Play className="w-5 h-5" /> Run Systemic Analysis</>
                        }
                    </Button>
                    <p className="text-[9px] text-center text-muted-foreground/60 mt-4 flex items-center justify-center gap-1.5 uppercase font-bold tracking-widest">
                        <ShieldAlert className="w-3 h-3 text-primary/50" />
                        Spatial Cascade & Triage Active
                    </p>
                </div>
            </div>

            {/* ─── Right Panel: Map + Results ──────────────────────────── */}
            <div className="flex-1 flex flex-col h-full overflow-hidden">
                {/* Map */}
                <div className="flex-1 relative min-h-0">
                    <DeckGL
                        viewState={viewState}
                        controller={true}
                        layers={layers}
                        style={{ position: 'absolute', inset: 0 }}
                    >
                        <MapGL mapStyle={MAP_STYLE} reuseMaps />
                    </DeckGL>

                    {/* Coordinate + grid overlay */}
                    <div className="absolute top-3 left-3 z-10 bg-card/90 backdrop-blur border border-border rounded-lg px-3 py-2 text-xs font-mono">
                        📍 {lat.toFixed(4)}, {lon.toFixed(4)}
                        {gridId && <span className="ml-2 text-muted-foreground">· {gridId.slice(0, 10)}…</span>}
                    </div>

                    {/* Map legend */}
                    <div className="absolute bottom-3 left-3 z-10 bg-card/90 backdrop-blur border border-border rounded-lg px-3 py-2 text-xs space-y-1">
                        <div className="font-semibold mb-1 text-foreground">Map Legend</div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-green-500 border-2 border-green-300" />
                            <span className="text-muted-foreground">Simulated (filled)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full bg-transparent border-2 border-red-500" />
                            <span className="text-muted-foreground">Original (ring)</span>
                        </div>
                    </div>

                    {/* Auto-run indicator */}
                    {autoRunPending && (
                        <div className="absolute top-3 right-3 z-10 bg-primary/90 text-primary-foreground text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 shadow-lg">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            Recomputing risk…
                        </div>
                    )}
                </div>

                {/* Results Panel */}
                {result && (
                    <div className="flex-none border-t border-border bg-card/95 backdrop-blur-xl p-8 overflow-y-auto max-h-[70%] animate-in slide-in-from-bottom-10 duration-700 custom-scrollbar shadow-[0_-20px_50px_-12px_rgba(0,0,0,0.3)] z-30">
                        <div className="max-w-6xl mx-auto space-y-8">
                            {/* Header Section */}
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
                                            <Zap className="w-6 h-6 text-primary animate-pulse" />
                                        </div>
                                        <div>
                                            <h2 className="font-black text-2xl tracking-tight text-foreground uppercase">Systemic Triage Analysis</h2>
                                            <p className="text-xs font-bold text-muted-foreground tracking-widest uppercase opacity-60">
                                                Temporal Scope: {horizon} · Grid Identity: {result.grid_id?.slice(0, 16).toUpperCase()}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <button
                                    onClick={() => { setResult(null); hasRunOnce.current = false; }}
                                    className="px-4 py-2 rounded-lg bg-muted text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:bg-destructive hover:text-white transition-all duration-300 outline-none"
                                >
                                    Dismiss Cluster
                                </button>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                                {/* Left Side: Primary Gauges & AI Brief (7 cols) */}
                                <div className="lg:col-span-7 space-y-8">
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                        <div className="bg-muted/20 rounded-2xl p-6 border border-border/50 shadow-inner group hover:border-primary/20 transition-all">
                                            <RiskGauge score={result.original_risk_score} label="Baseline Risk Index" />
                                            <div className="mt-4 pt-4 border-t border-border/30 flex justify-between items-center">
                                                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Propagated Cascade</span>
                                                <span className="text-sm font-black italic">{(result.original_cascade_score * 100).toFixed(1)}%</span>
                                            </div>
                                        </div>

                                        <div className="bg-primary/[0.04] rounded-2xl p-6 border border-primary/20 shadow-xl shadow-primary/[0.02] relative group overflow-hidden">
                                            <div className="absolute top-0 right-0 p-3">
                                                <DeltaBadge delta={result.delta} />
                                            </div>
                                            <RiskGauge score={result.simulated_risk_score} label="Simulated Deviation" />
                                            <div className="mt-4 pt-4 border-t border-primary/10 flex justify-between items-center text-primary">
                                                <span className="text-[10px] font-black uppercase tracking-widest">Total Systemic Stress</span>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-black italic">{(result.simulated_cascade_score * 100).toFixed(1)}%</span>
                                                    <DeltaBadge delta={result.cascade_delta} />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* AI Briefing - Premium Card */}
                                    {result.ai_report?.ai_enabled && (
                                        <div className="relative rounded-3xl overflow-hidden border border-border bg-gradient-to-br from-card to-muted/30 shadow-2xl">
                                            <div className="absolute top-0 left-0 w-1.5 h-full bg-primary" />
                                            <div className="p-8 space-y-6">
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-2 text-primary">
                                                        <Brain className="w-5 h-5" />
                                                        <span className="text-xs font-black uppercase tracking-[0.3em]">AI Synthesis Engine</span>
                                                    </div>
                                                    <div className="bg-primary/10 text-primary text-[9px] font-black px-2 py-1 rounded-full border border-primary/20 uppercase">Real-Time</div>
                                                </div>

                                                <h3 className="text-xl font-bold leading-snug tracking-tight text-foreground/90 italic">
                                                    "{result.ai_report.region_summary}"
                                                </h3>

                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                                    <div className="p-4 rounded-2xl bg-primary/[0.03] border border-primary/10 space-y-1.5 hover:scale-[1.02] transition-transform">
                                                        <div className="flex items-center gap-2 text-primary/70">
                                                            <Radar className="w-4 h-4" />
                                                            <span className="text-[10px] font-black uppercase tracking-widest">Affected Zone</span>
                                                        </div>
                                                        <p className="text-sm font-black text-foreground">{result.ai_report.affected_area}</p>
                                                    </div>
                                                    <div className="p-4 rounded-2xl bg-primary/[0.03] border border-primary/10 space-y-1.5 hover:scale-[1.02] transition-transform">
                                                        <div className="flex items-center gap-2 text-primary/70">
                                                            <ShieldAlert className="w-4 h-4" />
                                                            <span className="text-[10px] font-black uppercase tracking-widest">Priority Triage</span>
                                                        </div>
                                                        <p className="text-sm font-black text-foreground">{result.ai_report.vulnerable_demographics}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Right Side: Asset Impacts & Propagation (5 cols) */}
                                <div className="lg:col-span-12 xl:col-span-5 space-y-8">
                                    {/* Risk Drivers Section */}
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-2">
                                            <Target className="w-4 h-4 text-primary" />
                                            <span className="text-[11px] font-black uppercase text-muted-foreground tracking-[0.2em]">Catalytic Drivers</span>
                                        </div>
                                        <div className="flex flex-wrap gap-2">
                                            {(result.simulated_drivers || []).slice(0, 8).map((d, i) => (
                                                <div key={i} className="px-3 py-1.5 rounded-xl bg-card border border-border shadow-sm text-[10px] font-bold flex items-center gap-2 transition-all hover:border-primary/30 hover:shadow-primary/5">
                                                    <div className="w-1 h-1 rounded-full bg-primary" />
                                                    {d}
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Asset Impacts Section */}
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-2">
                                            <Layers className="w-4 h-4 text-primary" />
                                            <span className="text-[11px] font-black uppercase text-muted-foreground tracking-[0.2em]">Vertical Cascades</span>
                                        </div>
                                        <div className="grid grid-cols-1 gap-3">
                                            {(result.cascade_full?.asset_impact_scores || []).map((asset, i) => (
                                                <div key={i} className="flex items-center justify-between p-4 rounded-2xl border border-border bg-card/50 hover:bg-card hover:border-primary/20 transition-all duration-300 group">
                                                    <div className="flex flex-col">
                                                        <span className="text-sm font-black capitalize text-foreground/80 group-hover:text-primary transition-colors">
                                                            {asset.asset.replace('_', ' ')}
                                                        </span>
                                                        <span className="text-[10px] font-bold text-muted-foreground uppercase opacity-40">
                                                            Vector: {asset.reason.split('(')[0]}
                                                        </span>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="h-1.5 w-24 bg-muted rounded-full overflow-hidden hidden sm:block">
                                                            <div
                                                                className={cn("h-full rounded-full transition-all duration-1000", asset.impact > 0.7 ? "bg-destructive" : "bg-primary")}
                                                                style={{ width: `${asset.impact * 100}%` }}
                                                            />
                                                        </div>
                                                        <span className={cn(
                                                            "text-xl font-black tabular-nums w-12 text-right",
                                                            asset.impact > 0.7 ? "text-destructive" : "text-primary"
                                                        )}>
                                                            {Math.round(asset.impact * 100)}%
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* Initial State Placeholder */}
                {!result && (
                    <div className="flex-none border-t border-border bg-muted/10 p-12 transition-all duration-500">
                        <div className="max-w-md mx-auto text-center space-y-6">
                            <div className="relative mx-auto w-20 h-20">
                                <div className="absolute inset-0 bg-primary/20 rounded-3xl blur-2xl animate-pulse" />
                                <div className="relative w-full h-full bg-card border border-border rounded-3xl flex items-center justify-center shadow-xl">
                                    <ZapOff className="w-8 h-8 text-primary shadow-sm" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <h3 className="text-lg font-black uppercase tracking-tight">Simulator Standby</h3>
                                <p className="text-sm text-muted-foreground font-medium leading-relaxed">
                                    Define geographic context and environmental variables to trigger high-fidelity cascading analysis.
                                </p>
                            </div>
                            <div className="flex items-center justify-center gap-1 text-[10px] font-black uppercase tracking-widest text-primary/60">
                                <ShieldAlert className="w-3 h-3" />
                                Ready for Deployment
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

