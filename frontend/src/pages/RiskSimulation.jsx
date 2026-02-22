import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
    MapPin, Sliders, Play, RefreshCw, TrendingDown, TrendingUp,
    Activity, AlertCircle, CheckCircle2, Info, BarChart2, Zap, Wind,
    Droplets, Volume2, Trash2, Globe, Radar, Brain, ShieldAlert,
    Target, Layers, ZapOff, ChevronRight, AlertTriangle, TreePine, Sparkles, Shield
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

function getRiskColor(score) {
    if (score >= 0.7) return '#ef4444';
    if (score >= 0.4) return '#f59e0b';
    return '#22c55e';
}

function getRiskLabel(score) {
    if (score >= 0.7) return 'CRITICAL';
    if (score >= 0.4) return 'ELEVATED';
    return 'NORMAL';
}

const HORIZONS = [
    { label: '24h', hours: 24 },
    { label: '72h', hours: 72 },
    { label: '7d', hours: 168 },
];

const RISK_TYPES = [
    { value: 'all', label: 'All Types', Icon: Activity },
    { value: 'heat', label: 'Heatwave', Icon: Zap },
    { value: 'flood', label: 'Urban Flood', Icon: Droplets },
    { value: 'air_quality', label: 'Air Quality', Icon: Wind },
    { value: 'wildlife_stress', label: 'Wildlife Distress', Icon: TreePine },
    { value: 'crop_stress', label: 'Crop Stress', Icon: Zap },
    { value: 'building_stress', label: 'Building Stress', Icon: Layers },
    { value: 'waste', label: 'Waste Management', Icon: Trash2 },
    { value: 'industrial', label: 'Industrial Risk', Icon: Radar },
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
    const location = useLocation();
    // Location
    const [lat, setLat] = useState(location.state?.lat ?? 19.08);
    const [lon, setLon] = useState(location.state?.lon ?? 72.88);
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

    const handleSelectScenario = useCallback((sLat, sLon) => {
        setLat(sLat);
        setLon(sLon);
        setAutoRunPending(true);
    }, []);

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

            setResult(simRes);
            if (simRes.profile) {
                setSelectedProfile(simRes.profile);
            }
            hasRunOnce.current = true;
            setAutoRunPending(false);
        } catch (e) {
            setError(e.message || 'Simulation cluster failed. Check backend connectivity.');
        } finally {
            setRunning(false);
        }
    }, [lat, lon, horizonHours, riskType, params]);

    // Handle auto-run from navigation state
    useEffect(() => {
        if (location.state?.autoRun) {
            hasRunOnce.current = true;
            runPrediction();
        }
    }, [location.state, runPrediction]);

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

                {/* India Scenario Selection */}
                <div className="p-5 border-b border-border bg-primary/[0.03] space-y-3">
                    <div className="flex items-center gap-2 text-xs font-black uppercase text-primary tracking-[0.1em]">
                        <Layers className="w-3.5 h-3.5" />
                        Select Regional Grid
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {[
                            { name: 'Wildlife', lat: 12.92, lon: 77.59, icon: TreePine },
                            { name: 'Urban', lat: 19.08, lon: 72.88, icon: Globe },
                            { name: 'Agri', lat: 28.61, lon: 77.23, icon: Zap },
                            { name: 'Coastal', lat: 15.42, lon: 73.98, icon: Droplets }
                        ].map(guide => {
                            const isSelected = Math.abs(lat - guide.lat) < 0.01 && Math.abs(lon - guide.lon) < 0.01;
                            return (
                                <button
                                    key={guide.name}
                                    onClick={() => handleSelectScenario(guide.lat, guide.lon)}
                                    className={cn(
                                        "flex flex-col items-center justify-center gap-1 p-2 rounded-lg border transition-all duration-300",
                                        isSelected
                                            ? "bg-primary border-primary text-primary-foreground shadow-md scale-[1.02]"
                                            : "bg-background border-border hover:border-primary/50 text-foreground"
                                    )}
                                >
                                    <guide.icon className={cn("w-4 h-4", isSelected ? "text-primary-foreground" : "text-primary")} />
                                    <span className="text-[10px] font-black uppercase tracking-tighter">{guide.name}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* AI Enablement */}
                <div className="p-5 border-b border-border space-y-4">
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
                    <div className="flex-none border-t border-border bg-card/95 backdrop-blur-xl p-8 overflow-y-auto max-h-[80%] animate-in slide-in-from-bottom-10 duration-700 custom-scrollbar shadow-[0_-20px_50px_-12px_rgba(0,0,0,0.3)] z-30">
                        <div className="max-w-6xl mx-auto space-y-6">
                            {/* Header Section */}
                            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
                                <div className="space-y-1">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20">
                                            <Zap className="w-6 h-6 text-primary animate-pulse" />
                                        </div>
                                        <div>
                                            <h2 className="font-black text-2xl tracking-tight text-foreground uppercase">
                                                {result.scenario ? result.scenario.title : "Systemic Triage Analysis"}
                                            </h2>
                                            <p className="text-xs font-bold text-muted-foreground tracking-widest uppercase opacity-60">
                                                {result.scenario ? "Scenario Detected" : "General Analysis"} · Scope: {horizon} · Grid: {(result.grid_id || '').slice(0, 16).toUpperCase()}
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

                            {/* Primary Risk Gauges */}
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

                            {/* Primary Risk Scores Bar Chart */}
                            {result.cascade_full?.primary_risks && Object.keys(result.cascade_full.primary_risks).length > 0 && (
                                <div className="bg-card border border-border rounded-xl p-5">
                                    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                                        <Target className="w-5 h-5 text-yellow-400" />
                                        Primary Risk Scores
                                    </h2>
                                    <div className="space-y-3">
                                        {Object.entries(result.cascade_full.primary_risks)
                                            .sort(([, a], [, b]) => b - a)
                                            .map(([key, val]) => (
                                                <div key={key} className="flex items-center gap-3">
                                                    <span className="text-sm font-medium w-28 capitalize">
                                                        {key.replace(/_/g, ' ')}
                                                    </span>
                                                    <div className="flex-1 h-6 bg-muted/50 rounded-full overflow-hidden relative">
                                                        <div
                                                            className="h-full rounded-full transition-all duration-700 ease-out"
                                                            style={{
                                                                width: `${val * 100}%`,
                                                                backgroundColor: getRiskColor(val),
                                                            }}
                                                        />
                                                        <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-white drop-shadow-sm">
                                                            {(val * 100).toFixed(0)}%
                                                        </span>
                                                    </div>
                                                    <span
                                                        className="text-xs font-bold px-2 py-0.5 rounded-full"
                                                        style={{
                                                            backgroundColor: getRiskColor(val) + '20',
                                                            color: getRiskColor(val),
                                                        }}
                                                    >
                                                        {getRiskLabel(val)}
                                                    </span>
                                                </div>
                                            ))}
                                    </div>
                                </div>
                            )}

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                                {/* Domino Cascade Paths */}
                                <div className="bg-card border border-border rounded-xl p-5">
                                    <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                                        <Zap className="w-5 h-5 text-orange-400" />
                                        Domino Cascade Paths
                                        <span className="text-xs font-normal text-muted-foreground ml-1">
                                            (computed by engine)
                                        </span>
                                    </h2>
                                    <div className="space-y-2">
                                        {(result.cascade_full?.domino_paths || []).map((path, i) => (
                                            <div key={i} className="flex items-start gap-2 bg-muted/20 rounded-lg px-3 py-2">
                                                <ChevronRight className="w-4 h-4 text-orange-400 mt-0.5 shrink-0" />
                                                <span className="text-sm font-mono">
                                                    {path.split('→').map((node, j, arr) => (
                                                        <React.Fragment key={j}>
                                                            <span className={j === 0 ? 'text-red-400 font-semibold' : j === arr.length - 1 ? 'text-yellow-400 font-semibold' : ''}>
                                                                {node.trim()}
                                                            </span>
                                                            {j < arr.length - 1 && <span className="text-muted-foreground mx-1">→</span>}
                                                        </React.Fragment>
                                                    ))}
                                                </span>
                                            </div>
                                        ))}
                                        {(!result.cascade_full?.domino_paths || result.cascade_full.domino_paths.length === 0) && (
                                            <p className="text-sm text-muted-foreground italic">No domino paths generated for this configuration.</p>
                                        )}
                                    </div>
                                </div>

                                {/* Top Secondary Impacts */}
                                <div className="bg-card border border-border rounded-xl p-5">
                                    <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                                        <AlertTriangle className="w-5 h-5 text-red-400" />
                                        Top Secondary Impacts
                                    </h2>
                                    <div className="space-y-2">
                                        {(result.cascade_full?.top_secondary_impacts || result.cascade_full?.secondary_impacts || []).map((imp, i) => (
                                            <div key={i} className="flex items-center justify-between bg-muted/20 rounded-lg px-3 py-2">
                                                <div>
                                                    <span className="text-sm font-medium capitalize">
                                                        {(imp.type || imp.category || '').replace(/_/g, ' ')}
                                                    </span>
                                                    {imp.source && (
                                                        <span className="text-xs text-muted-foreground ml-2">
                                                            from {imp.source}
                                                        </span>
                                                    )}
                                                </div>
                                                <span
                                                    className="text-xs font-bold px-2 py-0.5 rounded-full"
                                                    style={{
                                                        backgroundColor: getRiskColor(imp.score || imp.impact || 0) + '20',
                                                        color: getRiskColor(imp.score || imp.impact || 0),
                                                    }}
                                                >
                                                    {((imp.score || imp.impact || 0) * 100).toFixed(1)}%
                                                </span>
                                            </div>
                                        ))}
                                        {(!result.cascade_full?.top_secondary_impacts && !result.cascade_full?.secondary_impacts) && (
                                            <p className="text-sm text-muted-foreground italic">No secondary impacts detected.</p>
                                        )}
                                    </div>

                                    {/* Tertiary Impacts */}
                                    {(result.cascade_full?.top_tertiary_impacts || []).length > 0 && (
                                        <div className="mt-4 pt-3 border-t border-border">
                                            <div className="text-xs font-semibold text-muted-foreground uppercase mb-2">
                                                Tertiary Impacts (2nd+ hop)
                                            </div>
                                            {(result.cascade_full.top_tertiary_impacts).map((imp, i) => (
                                                <div key={i} className="flex items-center justify-between text-xs py-1">
                                                    <span className="capitalize">{(imp.type || '').replace(/_/g, ' ')}</span>
                                                    <span style={{ color: getRiskColor(imp.score || 0) }}>
                                                        {((imp.score || 0) * 100).toFixed(1)}%
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Asset Impact Ranking */}
                            <div className="bg-card border border-border rounded-xl p-5">
                                <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                                    <TreePine className="w-5 h-5 text-green-400" />
                                    Asset Impact Ranking
                                    {selectedProfile && (
                                        <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground ml-2">
                                            Region: {selectedProfile.name}
                                        </span>
                                    )}
                                </h2>
                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                    {(result.cascade_full?.asset_impact_ranking || result.cascade_full?.asset_impact_scores || []).map((asset, i) => (
                                        <div
                                            key={i}
                                            className="bg-muted/20 rounded-lg p-3 border-l-4"
                                            style={{ borderLeftColor: getRiskColor(asset.impact) }}
                                        >
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-sm font-semibold capitalize">
                                                    #{i + 1} {(asset.asset || '').replace(/_/g, ' ')}
                                                </span>
                                                <span
                                                    className="text-xs font-bold"
                                                    style={{ color: getRiskColor(asset.impact) }}
                                                >
                                                    {(asset.impact * 100).toFixed(0)}%
                                                </span>
                                            </div>
                                            {asset.reason && <div className="text-xs text-muted-foreground">{asset.reason}</div>}
                                        </div>
                                    ))}
                                    {(!result.cascade_full?.asset_impact_ranking && !result.cascade_full?.asset_impact_scores) && (
                                        <p className="text-sm text-muted-foreground italic col-span-full">No asset impact data available.</p>
                                    )}
                                </div>
                            </div>

                            {/* Cascade Score Badge */}
                            {result.cascade_full?.cascade_score != null && (
                                <div className="flex items-center justify-center gap-4">
                                    <div
                                        className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border"
                                        style={{
                                            borderColor: getRiskColor(result.cascade_full.cascade_score),
                                            backgroundColor: getRiskColor(result.cascade_full.cascade_score) + '10',
                                        }}
                                    >
                                        <span className="text-sm text-muted-foreground">Aggregate Cascade Score:</span>
                                        <span
                                            className="text-2xl font-bold"
                                            style={{ color: getRiskColor(result.cascade_full.cascade_score) }}
                                        >
                                            {(result.cascade_full.cascade_score * 100).toFixed(1)}%
                                        </span>
                                        <span
                                            className="text-xs font-bold px-2 py-0.5 rounded-full"
                                            style={{
                                                backgroundColor: getRiskColor(result.cascade_full.cascade_score) + '20',
                                                color: getRiskColor(result.cascade_full.cascade_score),
                                            }}
                                        >
                                            {getRiskLabel(result.cascade_full.cascade_score)}
                                        </span>
                                    </div>
                                </div>
                            )}

                            {/* Risk Drivers */}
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

                            {/* AI Intelligence Brief */}
                            {result.ai_report && result.ai_report.ai_enabled !== false && (
                                <div className="bg-gradient-to-br from-purple-500/5 to-pink-500/5 border border-purple-500/20 rounded-xl p-5">
                                    <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                                        <Sparkles className="w-5 h-5 text-purple-400" />
                                        AI Intelligence Brief
                                        <span className="text-xs bg-purple-500/20 text-purple-400 px-2 py-0.5 rounded-full">
                                            AI Generated
                                        </span>
                                    </h2>
                                    {result.ai_report.region_summary && (
                                        <p className="text-sm leading-relaxed mb-4">{result.ai_report.region_summary}</p>
                                    )}
                                    {result.ai_report.top_consequences && (
                                        <div className="mb-4">
                                            <div className="text-xs font-semibold text-purple-400 uppercase mb-2">Top Consequences</div>
                                            {result.ai_report.top_consequences.map((c, i) => (
                                                <div key={i} className="text-sm py-1 flex items-start gap-2">
                                                    <span className="text-purple-400">●</span> {c}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {result.ai_report.recommended_actions && (
                                        <div className="mb-4">
                                            <div className="text-xs font-semibold text-purple-400 uppercase mb-2">Recommended Actions</div>
                                            {result.ai_report.recommended_actions.map((a, i) => (
                                                <div key={i} className="text-sm py-1 flex items-start gap-2">
                                                    <span className="text-green-400">✓</span> {a}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {result.ai_report.assets_at_risk && (
                                        <div className="mb-3">
                                            <div className="text-xs font-semibold text-purple-400 uppercase mb-2">Assets at Risk</div>
                                            {(Array.isArray(result.ai_report.assets_at_risk) ? result.ai_report.assets_at_risk : []).map((a, i) => (
                                                <div key={i} className="text-sm py-1">
                                                    {typeof a === 'string' ? a : `${a.asset}: ${a.why || a.severity || ''}`}
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                    {result.ai_report.affected_area && (
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                                            <div className="p-4 rounded-2xl bg-purple-500/[0.05] border border-purple-500/10 space-y-1.5">
                                                <div className="flex items-center gap-2 text-purple-400/70">
                                                    <Radar className="w-4 h-4" />
                                                    <span className="text-[10px] font-black uppercase tracking-widest">Affected Zone</span>
                                                </div>
                                                <p className="text-sm font-black text-foreground">{result.ai_report.affected_area}</p>
                                            </div>
                                            {result.ai_report.vulnerable_demographics && (
                                                <div className="p-4 rounded-2xl bg-purple-500/[0.05] border border-purple-500/10 space-y-1.5">
                                                    <div className="flex items-center gap-2 text-purple-400/70">
                                                        <ShieldAlert className="w-4 h-4" />
                                                        <span className="text-[10px] font-black uppercase tracking-widest">Priority Triage</span>
                                                    </div>
                                                    <p className="text-sm font-black text-foreground">{result.ai_report.vulnerable_demographics}</p>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                    {result.ai_report.confidence_notes && (
                                        <div className="text-xs text-muted-foreground italic mt-2 pt-2 border-t border-border">
                                            {result.ai_report.confidence_notes}
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* AI Not Available Message */}
                            {result.ai_report && result.ai_report.ai_enabled === false && useAi && (
                                <div className="bg-muted/30 border border-border rounded-xl p-4 text-sm text-muted-foreground">
                                    🤖 AI narrative not available: {result.ai_report.reason || 'No OpenRouter key configured'}
                                </div>
                            )}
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

