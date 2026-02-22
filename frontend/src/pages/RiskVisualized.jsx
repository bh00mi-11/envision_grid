import React, { useState, useCallback } from 'react';
import {
    MapPin, Eye, Play, RefreshCw, AlertTriangle, ChevronRight,
    TrendingUp, Activity, Shield, Clock, Layers,
    ChevronDown, ChevronUp, Sparkles, Camera, ImageIcon,
    AlertCircle, CheckCircle2, Wind, Thermometer, Droplets,
    Factory, TreePine, Wheat, Building2, Anchor, Zap,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// ── Puter.js loader ─────────────────────────────────────────────────────────
function ensurePuterLoaded() {
    return new Promise((resolve, reject) => {
        if (window.puter) { resolve(window.puter); return; }
        const existing = document.getElementById('puter-sdk');
        if (existing) {
            const wait = () => window.puter ? resolve(window.puter) : setTimeout(wait, 100);
            wait(); return;
        }
        const script = document.createElement('script');
        script.id = 'puter-sdk';
        script.src = 'https://js.puter.com/v2/';
        script.async = true;
        script.onload = () => {
            const wait = () => window.puter ? resolve(window.puter) : setTimeout(wait, 100);
            wait();
        };
        script.onerror = () => reject(new Error('Failed to load Puter.js'));
        document.head.appendChild(script);
    });
}

// ── Constants ────────────────────────────────────────────────────────────────
const RISK_TYPES = [
    {
        key: 'aqi',
        label: 'AQI / Air Quality',
        icon: Wind,
        color: 'text-orange-400',
        bg: 'bg-orange-500/10',
        border: 'border-orange-500/30',
        activeGlow: 'shadow-orange-500/30',
        emoji: '💨',
        desc: 'Air pollution & atmospheric toxicity',
    },
    {
        key: 'heatwave',
        label: 'Heatwave',
        icon: Thermometer,
        color: 'text-red-400',
        bg: 'bg-red-500/10',
        border: 'border-red-500/30',
        activeGlow: 'shadow-red-500/30',
        emoji: '🌡️',
        desc: 'Extreme heat events & thermal stress',
    },
    {
        key: 'flood',
        label: 'Flood / Rainfall',
        icon: Droplets,
        color: 'text-blue-400',
        bg: 'bg-blue-500/10',
        border: 'border-blue-500/30',
        activeGlow: 'shadow-blue-500/30',
        emoji: '🌊',
        desc: 'Flooding, storm surge & waterlogging',
    },
    {
        key: 'industrial_waste',
        label: 'Industrial Waste',
        icon: Factory,
        color: 'text-yellow-400',
        bg: 'bg-yellow-500/10',
        border: 'border-yellow-500/30',
        activeGlow: 'shadow-yellow-500/30',
        emoji: '🏭',
        desc: 'Toxic discharge & chemical contamination',
    },
];

const AREA_TYPES = [
    { key: 'urban', label: 'Urban / City', icon: Building2, emoji: '🏙️', desc: 'Dense metro areas' },
    { key: 'coastal', label: 'Coastal / Port', icon: Anchor, emoji: '🌊', desc: 'Oceans & harbours' },
    { key: 'agricultural', label: 'Agricultural', icon: Wheat, emoji: '🌾', desc: 'Farmlands & crops' },
    { key: 'industrial', label: 'Industrial', icon: Factory, emoji: '🏭', desc: 'Factories & plants' },
    { key: 'forest', label: 'Forest / Wildlife', icon: TreePine, emoji: '🌲', desc: 'Wilderness habitat' },
];

const HORIZONS = [
    { label: '24h', hours: 24 },
    { label: '72h', hours: 72 },
    { label: '7d', hours: 168 },
    { label: '30d', hours: 720 },
];

const SEVERITY_CFG = {
    HIGH: { color: '#ef4444', bg: 'bg-red-500/15', border: 'border-red-500/30', text: 'text-red-400' },
    MEDIUM: { color: '#f59e0b', bg: 'bg-yellow-500/15', border: 'border-yellow-500/30', text: 'text-yellow-400' },
    LOW: { color: '#22c55e', bg: 'bg-green-500/15', border: 'border-green-500/30', text: 'text-green-400' },
};

function getRiskColor(s) {
    if (s >= 0.7) return '#ef4444';
    if (s >= 0.4) return '#f59e0b';
    return '#22c55e';
}

function getSeverityConfig(severity) {
    if (severity === 'CRITICAL') return { color: '#ef4444', bg: 'bg-red-500/10', border: 'border-red-500/30', text: 'text-red-400' };
    if (severity === 'ELEVATED') return { color: '#f59e0b', bg: 'bg-yellow-500/10', border: 'border-yellow-500/30', text: 'text-yellow-400' };
    return { color: '#22c55e', bg: 'bg-green-500/10', border: 'border-green-500/30', text: 'text-green-400' };
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SeverityBadge({ severity }) {
    const cfg = getSeverityConfig(severity);
    return (
        <span className={cn('inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-widest border', cfg.bg, cfg.border, cfg.text)}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: cfg.color }} />
            {severity}
        </span>
    );
}

function CascadeEffectRow({ effect, severity, emoji, index }) {
    const cfg = SEVERITY_CFG[severity] || SEVERITY_CFG.LOW;
    return (
        <div
            className={cn('flex items-center gap-3 rounded-xl px-4 py-3 border transition-all', cfg.bg, cfg.border)}
            style={{ animationDelay: `${index * 80}ms` }}
        >
            <span className="text-lg shrink-0">{emoji}</span>
            <span className="text-sm font-medium text-foreground flex-1">{effect}</span>
            <span className={cn('text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border shrink-0', cfg.bg, cfg.border, cfg.text)}>
                {severity}
            </span>
        </div>
    );
}

function ImageCard({ title, badge, badgeColor, image, loading, prompt, promptLabel }) {
    const [showPrompt, setShowPrompt] = useState(false);
    return (
        <div className="flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between">
                <h3 className="font-black text-sm uppercase tracking-widest text-foreground flex items-center gap-2">
                    <Camera className="w-4 h-4 text-primary" />
                    {title}
                </h3>
                <span className={cn('text-xs font-black px-2.5 py-1 rounded-full uppercase tracking-widest', badgeColor)}>
                    {badge}
                </span>
            </div>

            <div className={cn(
                'relative w-full aspect-[16/10] rounded-2xl overflow-hidden border-2 flex items-center justify-center',
                loading ? 'border-primary/20 bg-muted/30' : 'border-border',
            )}>
                {loading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 z-10 bg-muted/40">
                        <div className="relative z-10 flex flex-col items-center gap-3">
                            <div className="w-12 h-12 rounded-full bg-primary/20 border border-primary/30 flex items-center justify-center animate-pulse">
                                <Sparkles className="w-6 h-6 text-primary" />
                            </div>
                            <div className="text-center">
                                <p className="text-sm font-bold text-foreground">Generating with Puter AI</p>
                                <p className="text-xs text-muted-foreground mt-1">Rendering cinematic scene…</p>
                            </div>
                            <div className="flex gap-1.5">
                                {[0, 1, 2].map(i => (
                                    <div key={i} className="w-2 h-2 rounded-full bg-primary animate-bounce"
                                        style={{ animationDelay: `${i * 0.2}s` }} />
                                ))}
                            </div>
                        </div>
                    </div>
                )}
                {!loading && image && (
                    <img src={image} alt={title} className="w-full h-full object-cover" />
                )}
                {!loading && !image && (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <ImageIcon className="w-10 h-10 opacity-30" />
                        <p className="text-xs">Image unavailable</p>
                    </div>
                )}
            </div>

            {prompt && (
                <div className="bg-muted/30 rounded-xl border border-border overflow-hidden">
                    <button
                        onClick={() => setShowPrompt(p => !p)}
                        className="w-full flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                        <span className="flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-primary" />
                            {promptLabel}
                        </span>
                        {showPrompt ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>
                    {showPrompt && (
                        <div className="px-4 pb-3 text-xs text-muted-foreground leading-relaxed font-mono border-t border-border/50 pt-2.5">
                            {prompt}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

// ── Main Component ────────────────────────────────────────────────────────────
export function RiskVisualized() {
    const [lat, setLat] = useState(19.08);
    const [lon, setLon] = useState(72.88);
    const [horizon, setHorizon] = useState('72h');
    const [riskType, setRiskType] = useState('aqi');
    const [areaType, setAreaType] = useState('urban');

    const [running, setRunning] = useState(false);
    const [riskData, setRiskData] = useState(null);
    const [error, setError] = useState('');

    const [currentImgLoading, setCurrentImgLoading] = useState(false);
    const [futureImgLoading, setFutureImgLoading] = useState(false);
    const [currentImg, setCurrentImg] = useState(null);
    const [futureImg, setFutureImg] = useState(null);
    const [imgError, setImgError] = useState('');

    const horizonHours = HORIZONS.find(h => h.label === horizon)?.hours ?? 72;

    const selectedRisk = RISK_TYPES.find(r => r.key === riskType) || RISK_TYPES[0];
    const selectedArea = AREA_TYPES.find(a => a.key === areaType) || AREA_TYPES[0];

    // ── Puter image generation ─────────────────────────────────────────
    const generateImages = useCallback(async (currentPrompt, futurePrompt) => {
        setCurrentImgLoading(true);
        setFutureImgLoading(true);
        setCurrentImg(null);
        setFutureImg(null);
        setImgError('');

        try {
            const puter = await ensurePuterLoaded();

            const [cr, fr] = await Promise.allSettled([
                puter.ai.txt2img(currentPrompt),
                puter.ai.txt2img(futurePrompt),
            ]);

            const extractSrc = (val) => {
                if (!val) return null;
                if (val instanceof HTMLImageElement) return val.src;
                if (typeof val === 'string') return val;
                if (val?.src) return val.src;
                try { return URL.createObjectURL(val); } catch { return null; }
            };

            if (cr.status === 'fulfilled') setCurrentImg(extractSrc(cr.value));
            else console.warn('Current img failed:', cr.reason);
            setCurrentImgLoading(false);

            if (fr.status === 'fulfilled') setFutureImg(extractSrc(fr.value));
            else console.warn('Future img failed:', fr.reason);
            setFutureImgLoading(false);

        } catch (e) {
            setImgError('Puter.js image generation failed. Ensure you are signed in to Puter.');
            setCurrentImgLoading(false);
            setFutureImgLoading(false);
        }
    }, []);

    // ── Main handler ───────────────────────────────────────────────────
    const handleAnalyze = useCallback(async () => {
        setRunning(true);
        setError('');
        setRiskData(null);
        setCurrentImg(null);
        setFutureImg(null);
        setImgError('');

        try {
            const res = await fetch('/risk-visualized/analyze', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    lat, lon,
                    horizon_hours: horizonHours,
                    risk_type: riskType,
                    area_type: areaType,
                }),
            });
            if (!res.ok) throw new Error(`API ${res.status}: ${await res.text().catch(() => '')}`);
            const data = await res.json();
            setRiskData(data);

            if (data.CURRENT_SCENARIO_PROMPT && data.FUTURE_PREDICTED_SCENARIO_PROMPT) {
                await generateImages(data.CURRENT_SCENARIO_PROMPT, data.FUTURE_PREDICTED_SCENARIO_PROMPT);
            }
        } catch (e) {
            setError(e.message || 'Analysis failed.');
        } finally {
            setRunning(false);
        }
    }, [lat, lon, horizonHours, riskType, areaType, generateImages]);

    const hasImages = currentImg || futureImg || currentImgLoading || futureImgLoading;
    const SelectedRiskIcon = selectedRisk.icon;
    const SelectedAreaIcon = selectedArea.icon;

    return (
        <div className="flex h-full overflow-hidden bg-background">

            {/* ── LEFT CONTROL PANEL ──────────────────────────────────── */}
            <div className="w-[380px] flex-none flex flex-col h-full border-r border-border bg-card overflow-y-auto">

                {/* Header */}
                <div className="p-5 border-b border-border bg-gradient-to-br from-primary/5 to-transparent">
                    <div className="flex items-center gap-2.5 mb-1.5">
                        <div className="w-8 h-8 rounded-lg bg-primary/15 flex items-center justify-center border border-primary/20">
                            <Eye className="w-4 h-4 text-primary" />
                        </div>
                        <h1 className="text-lg font-black tracking-tight">Risk Visualized</h1>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                        Choose a <strong className="text-foreground">risk type</strong> and <strong className="text-foreground">area type</strong> to see cascading effects and generate cinematic AI imagery.
                    </p>
                </div>

                {/* ── RISK TYPE SELECTOR ──────────────────────────────── */}
                <div className="p-5 border-b border-border space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold">
                        <AlertTriangle className="w-4 h-4 text-primary" />
                        Primary Risk Type
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        {RISK_TYPES.map(rt => {
                            const RtIcon = rt.icon;
                            const isActive = riskType === rt.key;
                            return (
                                <button
                                    key={rt.key}
                                    onClick={() => setRiskType(rt.key)}
                                    className={cn(
                                        'flex flex-col items-start gap-1.5 p-3 rounded-xl border-2 transition-all text-left',
                                        isActive
                                            ? `${rt.bg} ${rt.border} shadow-lg ${rt.activeGlow}`
                                            : 'bg-muted/30 border-border hover:border-muted-foreground/30'
                                    )}
                                >
                                    <div className="flex items-center gap-1.5 w-full">
                                        <RtIcon className={cn('w-4 h-4 shrink-0', isActive ? rt.color : 'text-muted-foreground')} />
                                        <span className={cn('text-xs font-black leading-tight', isActive ? rt.color : 'text-foreground')}>
                                            {rt.label}
                                        </span>
                                    </div>
                                    <span className="text-[10px] text-muted-foreground leading-tight">{rt.desc}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── AREA TYPE SELECTOR ──────────────────────────────── */}
                <div className="p-5 border-b border-border space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold">
                        <Layers className="w-4 h-4 text-primary" />
                        Area Type
                    </div>
                    <div className="flex flex-col gap-1.5">
                        {AREA_TYPES.map(at => {
                            const AtIcon = at.icon;
                            const isActive = areaType === at.key;
                            return (
                                <button
                                    key={at.key}
                                    onClick={() => setAreaType(at.key)}
                                    className={cn(
                                        'flex items-center gap-3 px-4 py-2.5 rounded-xl border transition-all text-left w-full',
                                        isActive
                                            ? 'bg-primary/10 border-primary/40 text-foreground shadow-sm'
                                            : 'bg-muted/30 border-border text-muted-foreground hover:border-muted-foreground/30 hover:text-foreground'
                                    )}
                                >
                                    <span className="text-base shrink-0">{at.emoji}</span>
                                    <div className="flex-1 min-w-0">
                                        <div className={cn('text-sm font-bold leading-tight', isActive ? 'text-foreground' : '')}>
                                            {at.label}
                                        </div>
                                        <div className="text-[10px] text-muted-foreground">{at.desc}</div>
                                    </div>
                                    {isActive && (
                                        <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                                    )}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* ── LOCATION ────────────────────────────────────────── */}
                <div className="p-5 border-b border-border space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold">
                        <MapPin className="w-4 h-4 text-primary" />
                        Location
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Latitude</label>
                            <input
                                type="number" step="0.0001" value={lat}
                                onChange={e => setLat(Number(e.target.value))}
                                className="w-full bg-muted/60 border border-border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-muted-foreground mb-1 block">Longitude</label>
                            <input
                                type="number" step="0.0001" value={lon}
                                onChange={e => setLon(Number(e.target.value))}
                                className="w-full bg-muted/60 border border-border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                            />
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                        {[
                            { name: '🏙️ Mumbai', lat: 19.08, lon: 72.88 },
                            { name: '🌾 Delhi', lat: 28.61, lon: 77.23 },
                            { name: '🌿 Bangalore', lat: 12.92, lon: 77.59 },
                            { name: '🌊 Goa', lat: 15.42, lon: 73.98 },
                        ].map(p => (
                            <button
                                key={p.name}
                                onClick={() => { setLat(p.lat); setLon(p.lon); }}
                                className={cn(
                                    'text-xs py-1.5 px-2 rounded-lg border transition-all font-medium',
                                    Math.abs(lat - p.lat) < 0.01 && Math.abs(lon - p.lon) < 0.01
                                        ? 'bg-primary border-primary text-primary-foreground'
                                        : 'bg-muted/40 border-border text-muted-foreground hover:border-primary/40 hover:text-foreground'
                                )}
                            >{p.name}</button>
                        ))}
                    </div>
                </div>

                {/* ── TIME HORIZON ────────────────────────────────────── */}
                <div className="p-5 border-b border-border space-y-3">
                    <div className="flex items-center gap-2 text-sm font-bold">
                        <Clock className="w-4 h-4 text-primary" />
                        Prediction Horizon
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                        {HORIZONS.map(h => (
                            <button key={h.label} onClick={() => setHorizon(h.label)}
                                className={cn(
                                    'py-2 text-sm font-bold rounded-lg transition-all',
                                    horizon === h.label
                                        ? 'bg-primary text-primary-foreground shadow-md'
                                        : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                                )}
                            >{h.label}</button>
                        ))}
                    </div>
                </div>

                {/* ── CTA ─────────────────────────────────────────────── */}
                <div className="p-5 mt-auto sticky bottom-0 bg-gradient-to-t from-card via-card to-transparent">
                    {/* Selection summary pill */}
                    <div className={cn(
                        'flex items-center gap-2 rounded-xl px-3 py-2.5 mb-4 border text-xs font-semibold',
                        selectedRisk.bg, selectedRisk.border, selectedRisk.color
                    )}>
                        <SelectedRiskIcon className="w-4 h-4 shrink-0" />
                        <span>{selectedRisk.emoji} {selectedRisk.label}</span>
                        <span className="mx-1 text-muted-foreground/40">→</span>
                        <span>{selectedArea.emoji} {selectedArea.label}</span>
                    </div>

                    {error && (
                        <div className="flex items-start gap-2 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-xl px-4 py-3 mb-4">
                            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />{error}
                        </div>
                    )}
                    <Button
                        onClick={handleAnalyze}
                        disabled={running}
                        className="w-full gap-3 font-black text-sm h-14 rounded-2xl shadow-xl shadow-primary/30 transition-all hover:scale-[1.02] active:scale-[0.98] uppercase tracking-widest"
                        size="lg"
                    >
                        {running
                            ? <><RefreshCw className="w-5 h-5 animate-spin" />Analyzing & Generating…</>
                            : <><Play className="w-5 h-5" />Visualize Risk</>
                        }
                    </Button>
                </div>
            </div>

            {/* ── RIGHT PANEL ─────────────────────────────────────────── */}
            <div className="flex-1 flex flex-col h-full overflow-auto bg-background">
                {!riskData && !running && !hasImages ? (

                    /* Empty state */
                    <div className="flex flex-col items-center justify-center h-full gap-6 text-center px-12">
                        <div className="relative">
                            <div className="w-24 h-24 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                                <Eye className="w-12 h-12 text-primary opacity-70" />
                            </div>
                            <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full bg-yellow-500/20 border border-yellow-500/30 flex items-center justify-center">
                                <Sparkles className="w-4 h-4 text-yellow-400" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl font-black tracking-tight">Risk Visualized</h2>
                            <p className="text-muted-foreground text-sm leading-relaxed max-w-md">
                                Select a <strong className="text-foreground">risk type</strong> (AQI, Heatwave, Flood, Industrial Waste) and an <strong className="text-foreground">area type</strong>, then click <strong className="text-primary">Visualize Risk</strong> to see cascading effects and AI-generated images showing the current and future scenario.
                            </p>
                        </div>
                        {/* Preview grid */}
                        <div className="grid grid-cols-4 gap-2 max-w-md w-full">
                            {RISK_TYPES.map(rt => {
                                const RtIcon = rt.icon;
                                return (
                                    <button key={rt.key} onClick={() => setRiskType(rt.key)}
                                        className={cn('rounded-xl p-3 flex flex-col items-center gap-1.5 border transition-all',
                                            riskType === rt.key ? `${rt.bg} ${rt.border}` : 'bg-muted/30 border-border hover:bg-muted/50'
                                        )}
                                    >
                                        <RtIcon className={cn('w-5 h-5', riskType === rt.key ? rt.color : 'text-muted-foreground')} />
                                        <span className="text-[9px] text-muted-foreground font-bold text-center leading-tight uppercase tracking-wide">{rt.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                ) : (
                    <div className="p-6 space-y-6 max-w-5xl mx-auto w-full">

                        {/* ── Results header ─────────────────────────── */}
                        {riskData && (
                            <div className="space-y-1">
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h2 className="text-2xl font-black tracking-tight">
                                        {riskData.risk_type_label}
                                    </h2>
                                    <span className="text-muted-foreground font-bold text-xl">×</span>
                                    <h2 className="text-2xl font-black tracking-tight">
                                        {riskData.area_type_label}
                                    </h2>
                                </div>
                                <div className="flex items-center gap-3 flex-wrap">
                                    <span className="text-xs text-muted-foreground font-mono">
                                        {lat.toFixed(4)}, {lon.toFixed(4)}
                                    </span>
                                    <span className="text-muted-foreground/30">·</span>
                                    <SeverityBadge severity={riskData.current_severity} />
                                    <TrendingUp className="w-3.5 h-3.5 text-red-400" />
                                    <SeverityBadge severity={riskData.future_severity} />
                                    <span className="text-xs text-muted-foreground">in {riskData.horizon_label}</span>
                                </div>
                            </div>
                        )}

                        {/* ── CASCADE EFFECTS ─────────────────────────── */}
                        {riskData?.cascade_effects?.length > 0 && (
                            <div className="bg-card border border-border rounded-2xl p-5 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className={cn('font-black text-sm uppercase tracking-widest flex items-center gap-2', selectedRisk.color)}>
                                        <Zap className="w-4 h-4" />
                                        Cascading Effects — {selectedRisk.emoji} {riskData.risk_type_label} in {selectedArea.emoji} {riskData.area_type_label}
                                    </h3>
                                    <div className="flex gap-1.5">
                                        {['HIGH', 'MEDIUM', 'LOW'].map(s => {
                                            const cnt = riskData.cascade_effects.filter(e => e.severity === s).length;
                                            if (!cnt) return null;
                                            const cfg = SEVERITY_CFG[s];
                                            return (
                                                <span key={s} className={cn('text-[9px] font-black px-2 py-0.5 rounded-full border uppercase tracking-widest', cfg.bg, cfg.border, cfg.text)}>
                                                    {cnt} {s}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                                <div className="grid gap-2">
                                    {riskData.cascade_effects.map((e, i) => (
                                        <CascadeEffectRow
                                            key={i}
                                            effect={e.effect}
                                            severity={e.severity}
                                            emoji={e.emoji}
                                            index={i}
                                        />
                                    ))}
                                </div>
                                {/* Escalation bar */}
                                <div className="pt-2 border-t border-border space-y-1">
                                    <div className="flex justify-between text-xs text-muted-foreground">
                                        <span>Escalation probability in {riskData.horizon_label}</span>
                                        <span className="font-bold text-foreground">
                                            {(riskData.escalation_probability * 100).toFixed(1)}%
                                        </span>
                                    </div>
                                    <div className="w-full h-2 bg-muted/40 rounded-full overflow-hidden">
                                        <div
                                            className="h-full rounded-full transition-all duration-700"
                                            style={{
                                                width: `${riskData.escalation_probability * 100}%`,
                                                backgroundColor: getRiskColor(riskData.escalation_probability),
                                            }}
                                        />
                                    </div>
                                </div>
                                {/* AI prompt badge */}
                                <div className={cn(
                                    'flex items-center gap-2 px-3 py-2 rounded-lg border text-xs',
                                    riskData.prompts_ai_generated
                                        ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                                        : 'bg-muted/30 border-border text-muted-foreground'
                                )}>
                                    {riskData.prompts_ai_generated
                                        ? <><Sparkles className="w-3.5 h-3.5" /> AI-generated cinematic prompts (OpenRouter)</>
                                        : <><CheckCircle2 className="w-3.5 h-3.5" /> Rule-based prompts (AI fallback)</>
                                    }
                                </div>
                            </div>
                        )}

                        {/* ── SIDE-BY-SIDE IMAGES ─────────────────────── */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <div className="bg-card border border-border rounded-2xl p-5 shadow-lg">
                                <ImageCard
                                    title="Current Scenario"
                                    badge="🔴 NOW"
                                    badgeColor="bg-red-500/15 text-red-400 border border-red-500/20"
                                    image={currentImg}
                                    loading={currentImgLoading}
                                    prompt={riskData?.CURRENT_SCENARIO_PROMPT}
                                    promptLabel="CURRENT_SCENARIO_PROMPT"
                                />
                            </div>
                            <div className="bg-card border border-orange-500/20 rounded-2xl p-5 shadow-lg shadow-orange-900/10">
                                <ImageCard
                                    title={`Future Predicted (+${horizon})`}
                                    badge={`⚠️ +${horizon}`}
                                    badgeColor="bg-orange-500/15 text-orange-400 border border-orange-500/20"
                                    image={futureImg}
                                    loading={futureImgLoading}
                                    prompt={riskData?.FUTURE_PREDICTED_SCENARIO_PROMPT}
                                    promptLabel="FUTURE_PREDICTED_SCENARIO_PROMPT"
                                />
                            </div>
                        </div>

                        {imgError && (
                            <div className="flex items-start gap-3 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 rounded-xl px-4 py-3 text-sm">
                                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                                <div>
                                    <p className="font-semibold">Image Generation Notice</p>
                                    <p className="text-xs opacity-80 mt-0.5">{imgError}</p>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

export default RiskVisualized;
