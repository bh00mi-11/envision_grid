import React, { useState, useEffect } from 'react';
import {
    getRegionProfiles,
    runRegionCascade
} from '@/lib/api';
import { Button } from '@/components/ui/button';
import {
    Globe,
    Zap,
    ShieldAlert,
    Info,
    Loader2,
    CheckCircle2,
    AlertCircle,
    ArrowRight,
    Brain,
    Radar
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── CUSTOM UI COMPONENTS (Replacements for missing shadcn/ui) ─────────

const Card = ({ children, className }) => (
    <div className={cn("bg-card border border-border rounded-xl shadow-sm overflow-hidden", className)}>
        {children}
    </div>
);

const CardHeader = ({ children, className }) => (
    <div className={cn("p-6 pb-3 space-y-1.5", className)}>
        {children}
    </div>
);

const CardTitle = ({ children, className }) => (
    <h3 className={cn("text-lg font-bold tracking-tight", className)}>
        {children}
    </h3>
);

const CardDescription = ({ children, className }) => (
    <p className={cn("text-sm text-muted-foreground", className)}>
        {children}
    </p>
);

const CardContent = ({ children, className }) => (
    <div className={cn("p-6 pt-0", className)}>
        {children}
    </div>
);

const CustomSlider = ({ label, value, min, max, step = 0.05, onChange }) => {
    const pct = ((value - min) / (max - min)) * 100;
    return (
        <div className="space-y-2">
            <div className="flex justify-between text-xs font-medium">
                <span className="capitalize">{label.replace('_', ' ')}</span>
                <span className="text-primary">{Math.round(value * 100)}%</span>
            </div>
            <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={e => onChange(parseFloat(e.target.value))}
                className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-primary bg-muted"
            />
        </div>
    );
};

const CustomSwitch = ({ id, checked, onCheckedChange }) => (
    <button
        id={id}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
            "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
            checked ? "bg-primary" : "bg-muted"
        )}
    >
        <span
            className={cn(
                "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                checked ? "translate-x-5" : "translate-x-0"
            )}
        />
    </button>
);

// ── MAIN PAGE COMPONENT ───────────────────────────────────────────────

export function RegionCascades() {
    const [profiles, setProfiles] = useState([]);
    const [selectedProfile, setSelectedProfile] = useState(null);
    const [gridId, setGridId] = useState('12.972_77.594');
    const [useAi, setUseAi] = useState(true);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    // Risk Scores
    const [scores, setScores] = useState({
        flood: 0.2,
        heat: 0.8,
        air_quality: 0.3,
        waste: 0.1,
        industrial: 0.05
    });

    useEffect(() => {
        getRegionProfiles().then(data => {
            setProfiles(data);
            if (data.length > 0) setSelectedProfile(data[0]);
        }).catch(err => {
            console.error("Failed to load profiles", err);
            setError("Communication failure: Backend services might be offline or starting up.");
        });
    }, []);

    const handleRunAnalysis = async () => {
        if (!selectedProfile) return;
        setLoading(true);
        setError(null);
        try {
            const data = await runRegionCascade({
                grid_id: gridId,
                region_id: selectedProfile.id,
                primary_scores: scores,
                use_ai: useAi
            });
            setResult(data);
        } catch (err) {
            console.error(err);
            setError(err.message || "Failed to compute cascading risks. Please check backend logs and connectivity.");
        } finally {
            setLoading(false);
        }
    };

    const updateScore = (key, val) => {
        setScores(prev => ({ ...prev, [key]: val }));
    };

    return (
        <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in duration-500">
            <div className="flex flex-col gap-2">
                <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
                    <Globe className="w-8 h-8 text-primary" />
                    Region-Aware Cascading Risks
                </h1>
                <p className="text-muted-foreground text-sm max-w-2xl">
                    Dynamic spatial intelligence providing cross-domain risk propagation and AI-narrated briefings for specific regional profiles.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Configuration Sidebar */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Simulation Config</CardTitle>
                            <CardDescription>Select geographic profile and baseline risks</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-3">
                                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Region Profile</label>
                                <div className="grid grid-cols-1 gap-2">
                                    {profiles.map(p => (
                                        <button
                                            key={p.id}
                                            onClick={() => setSelectedProfile(p)}
                                            className={cn(
                                                "text-left px-3 py-2.5 rounded-lg text-sm transition-all border",
                                                selectedProfile?.id === p.id
                                                    ? "bg-primary/10 border-primary text-primary font-bold"
                                                    : "bg-muted/50 border-transparent hover:border-border text-muted-foreground"
                                            )}
                                        >
                                            <div className="flex items-center justify-between">
                                                {p.name}
                                                {selectedProfile?.id === p.id && <CheckCircle2 className="w-4 h-4" />}
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Grid Location</label>
                                <input
                                    value={gridId}
                                    onChange={(e) => setGridId(e.target.value)}
                                    className="w-full bg-muted/50 border border-border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-primary"
                                />
                            </div>

                            <div className="pt-4 border-t space-y-4">
                                <label className="text-xs font-bold uppercase text-muted-foreground tracking-wider">Primary Risk Drivers</label>

                                {Object.entries(scores).map(([key, value]) => (
                                    <CustomSlider
                                        key={key}
                                        label={key}
                                        value={value}
                                        min={0}
                                        max={1}
                                        onChange={(val) => updateScore(key, val)}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center justify-between pt-4 border-t">
                                <span className="text-sm font-medium">Generate AI Brief</span>
                                <CustomSwitch id="use-ai" checked={useAi} onCheckedChange={setUseAi} />
                            </div>

                            <Button
                                className="w-full h-12 text-lg font-bold mt-2 shadow-lg shadow-primary/20"
                                onClick={handleRunAnalysis}
                                disabled={loading}
                            >
                                {loading ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                                        Computing...
                                    </>
                                ) : (
                                    "Run Cascading Engine"
                                )}
                            </Button>
                        </CardContent>
                    </Card>
                </div>

                {/* Results Column */}
                <div className="lg:col-span-2 space-y-8">
                    {error && (
                        <div className="bg-destructive/10 border border-destructive/20 rounded-xl p-4 flex items-center gap-3 text-destructive animate-in fade-in slide-in-from-top-2">
                            <AlertCircle className="w-5 h-5 shrink-0" />
                            <p className="text-sm font-medium">{error}</p>
                        </div>
                    )}

                    {!result && !loading && !error && (
                        <div className="h-[500px] border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-muted-foreground bg-muted/10 border-border">
                            <Zap className="w-12 h-12 mb-4 opacity-10 animate-pulse" />
                            <p className="font-medium">Configure regional context to trigger propagation analysis</p>
                        </div>
                    )}

                    {loading && (
                        <div className="h-[500px] flex flex-col items-center justify-center space-y-6">
                            <div className="relative">
                                <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                                <Brain className="w-6 h-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                            </div>
                            <div className="text-center space-y-1">
                                <p className="text-lg font-bold">Spatial Engine Running</p>
                                <p className="text-sm text-muted-foreground">Mapping secondary and tertiary spillover effects...</p>
                            </div>
                        </div>
                    )}

                    {result && !loading && (
                        <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
                            {/* AI Briefing */}
                            {result.ai_report.ai_enabled ? (
                                <Card className="border-primary/40 bg-primary/5">
                                    <CardHeader className="pb-2 border-b border-primary/10">
                                        <CardTitle className="text-xl flex items-center gap-2">
                                            <Brain className="w-6 h-6 text-primary" />
                                            Regional Intelligence Brief
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-5 pt-4">
                                        <p className="text-lg leading-relaxed text-foreground font-medium">
                                            {result.ai_report.region_summary}
                                        </p>

                                        {/* Triage Identification */}
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl bg-primary/10 border border-primary/20">
                                            <div className="space-y-1">
                                                <h4 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-1.5">
                                                    <Radar className="w-3 h-3" /> Affected Zone
                                                </h4>
                                                <p className="text-sm font-bold text-foreground">{result.ai_report.affected_area || "General Regional Perimeter"}</p>
                                            </div>
                                            <div className="space-y-1">
                                                <h4 className="text-[10px] font-black uppercase text-primary tracking-widest flex items-center gap-1.5">
                                                    <ShieldAlert className="w-3 h-3" /> Priority Triage
                                                </h4>
                                                <p className="text-sm font-bold text-foreground">{result.ai_report.vulnerable_demographics || "General Civil Population"}</p>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                                            <div className="space-y-3">
                                                <h4 className="text-xs font-black uppercase text-primary flex items-center gap-2 tracking-tighter">
                                                    <Zap className="w-4 h-4" /> Cascading Sequences
                                                </h4>
                                                <ul className="space-y-2">
                                                    {result.ai_report.top_consequences.map((c, i) => (
                                                        <li key={i} className="text-sm flex items-start gap-2 text-muted-foreground">
                                                            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                                            {c}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                            <div className="space-y-3">
                                                <h4 className="text-xs font-black uppercase text-primary flex items-center gap-2 tracking-tighter">
                                                    <CheckCircle2 className="w-4 h-4" /> Proposed Mitigations
                                                </h4>
                                                <ul className="space-y-2">
                                                    {result.ai_report.recommended_actions.map((a, i) => (
                                                        <li key={i} className="text-sm flex items-start gap-2 text-muted-foreground">
                                                            <div className="mt-1.5 w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                                                            {a}
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t border-primary/10 flex items-center gap-2 text-xs text-muted-foreground">
                                            <Info className="w-4 h-4" />
                                            {result.ai_report.confidence_notes}
                                        </div>
                                    </CardContent>
                                </Card>
                            ) : (
                                <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-6 flex items-center gap-4 text-orange-500">
                                    <AlertCircle className="w-6 h-6 shrink-0" />
                                    <p className="text-sm font-medium">AI Intelligence narrating is currently unavailable: {result.ai_report.reason}</p>
                                </div>
                            )}

                            {/* Impact Analysis */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                <div className="space-y-4">
                                    <h3 className="text-lg font-bold flex items-center gap-2">
                                        <ShieldAlert className="w-5 h-5 text-destructive" />
                                        Critical Asset Impact
                                    </h3>
                                    <div className="space-y-3">
                                        {result.cascade.asset_impact_scores.map((asset, i) => (
                                            <div key={i} className="p-4 rounded-xl bg-card border border-border flex items-center justify-between group hover:border-primary/30 transition-all shadow-sm">
                                                <div>
                                                    <div className="font-bold capitalize group-hover:text-primary transition-colors">{asset.asset.replace('_', ' ')}</div>
                                                    <div className="text-xs text-muted-foreground">{asset.reason}</div>
                                                </div>
                                                <div className={cn(
                                                    "text-2xl font-black",
                                                    asset.impact > 0.7 ? "text-destructive" :
                                                        asset.impact > 0.4 ? "text-orange-500" : "text-green-500"
                                                )}>
                                                    {Math.round(asset.impact * 100)}%
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-4">
                                    <h3 className="text-lg font-bold flex items-center gap-2">
                                        <Radar className="w-5 h-5 text-primary" />
                                        Propagation Logic Tree
                                    </h3>
                                    <div className="bg-muted/30 border border-border rounded-xl p-5 font-mono text-[10px] space-y-2.5 overflow-auto max-h-[350px] custom-scrollbar">
                                        {result.cascade.propagation_trace.map((trace, i) => (
                                            <div key={i} className="flex items-center gap-2 text-muted-foreground/80 whitespace-nowrap">
                                                <span className="text-primary font-bold opacity-30">{String(i + 1).padStart(2, '0')}</span>
                                                {trace.split('→').map((node, j, arr) => (
                                                    <React.Fragment key={j}>
                                                        <span className={cn(
                                                            "px-1.5 py-0.5 rounded border border-transparent",
                                                            j === arr.length - 1 ? "bg-primary/20 text-foreground border-primary/20 font-bold" : ""
                                                        )}>
                                                            {node.trim()}
                                                        </span>
                                                        {j < arr.length - 1 && <ArrowRight className="w-3 h-3 text-primary shrink-0 opacity-40" />}
                                                    </React.Fragment>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
