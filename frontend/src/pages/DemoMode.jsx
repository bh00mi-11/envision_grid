import React, { useState, useEffect } from 'react';
import {
    Sparkles, Play, Zap, Target, AlertTriangle, TreePine,
    ChevronRight, Loader2, ToggleLeft, ToggleRight, Shield
} from 'lucide-react';

const API_BASE = '';

export function DemoMode() {
    const [scenarios, setScenarios] = useState([]);
    const [selectedId, setSelectedId] = useState('');
    const [useAi, setUseAi] = useState(false);
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetch(`${API_BASE}/v1/demo/scenarios`)
            .then(r => r.json())
            .then(data => {
                setScenarios(data);
                if (data.length > 0) setSelectedId(data[0].scenario_id);
            })
            .catch(e => setError('Failed to load scenarios'));
    }, []);

    const runDemo = async () => {
        if (!selectedId) return;
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const res = await fetch(`${API_BASE}/v1/demo/run`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ scenario_id: selectedId, use_ai: useAi }),
            });
            if (!res.ok) throw new Error(`API error: ${res.status}`);
            const data = await res.json();
            setResult(data);
        } catch (e) {
            setError(e.message);
        } finally {
            setLoading(false);
        }
    };

    const getRiskColor = (score) => {
        if (score >= 0.8) return '#ef4444';
        if (score >= 0.6) return '#f97316';
        if (score >= 0.4) return '#eab308';
        if (score >= 0.2) return '#22c55e';
        return '#6b7280';
    };

    const getRiskLabel = (score) => {
        if (score >= 0.8) return 'CRITICAL';
        if (score >= 0.6) return 'HIGH';
        if (score >= 0.4) return 'MODERATE';
        if (score >= 0.2) return 'LOW';
        return 'MINIMAL';
    };

    return (
        <div className="p-6 max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3 mb-2">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-purple-500/20 to-pink-500/20 border border-purple-500/20">
                    <Sparkles className="w-7 h-7 text-purple-400" />
                </div>
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">🎭 Demo Mode</h1>
                    <p className="text-sm text-muted-foreground">
                        Hardcoded presentation scenarios — deterministic, GPU-free, judge-ready
                    </p>
                </div>
            </div>

            {/* Controls */}
            <div className="bg-card border border-border rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-end gap-4">
                <div className="flex-1 w-full">
                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 block">
                        Select Scenario
                    </label>
                    <select
                        value={selectedId}
                        onChange={e => setSelectedId(e.target.value)}
                        className="w-full bg-background border border-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                    >
                        {scenarios.map(s => (
                            <option key={s.scenario_id} value={s.scenario_id}>
                                {s.title}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    onClick={() => setUseAi(!useAi)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border hover:bg-muted/50 transition-colors text-sm"
                >
                    {useAi
                        ? <ToggleRight className="w-5 h-5 text-green-400" />
                        : <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                    }
                    <span className={useAi ? 'text-green-400 font-medium' : 'text-muted-foreground'}>
                        AI Narrative {useAi ? 'ON' : 'OFF'}
                    </span>
                </button>

                <button
                    onClick={runDemo}
                    disabled={loading || !selectedId}
                    className="flex items-center gap-2 px-6 py-2.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 text-sm"
                >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    Run Demo
                </button>
            </div>

            {error && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg px-4 py-3 text-sm">
                    ⚠️ {error}
                </div>
            )}

            {/* Results */}
            {result && (
                <div className="space-y-5 animate-in fade-in duration-500">

                    {/* Scenario Story */}
                    <div className="bg-card border border-border rounded-xl p-5">
                        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                            <Shield className="w-5 h-5 text-blue-400" />
                            {result.scenario.title}
                        </h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {Object.entries(result.scenario.input_story).map(([key, val]) => (
                                <div key={key} className="bg-muted/30 rounded-lg p-3">
                                    <div className="text-xs font-semibold text-muted-foreground uppercase mb-1">
                                        {key.replace(/_/g, ' ')}
                                    </div>
                                    <div className="text-sm leading-relaxed">{val}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Primary Scores */}
                    <div className="bg-card border border-border rounded-xl p-5">
                        <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                            <Target className="w-5 h-5 text-yellow-400" />
                            Primary Risk Scores
                        </h2>
                        <div className="space-y-3">
                            {Object.entries(result.scenario.primary_scores)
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

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {/* Domino Paths */}
                        <div className="bg-card border border-border rounded-xl p-5">
                            <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                                <Zap className="w-5 h-5 text-orange-400" />
                                Domino Cascade Paths
                                <span className="text-xs font-normal text-muted-foreground ml-1">
                                    (computed by engine)
                                </span>
                            </h2>
                            <div className="space-y-2">
                                {(result.cascade.domino_paths || []).map((path, i) => (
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
                            </div>

                            {/* Expected domino chain comparison */}
                            <div className="mt-4 pt-3 border-t border-border">
                                <div className="text-xs font-semibold text-muted-foreground uppercase mb-2">
                                    Expected Domino Chain (scenario script)
                                </div>
                                {result.scenario.expected_domino_chain.map((chain, i) => (
                                    <div key={i} className="text-xs text-muted-foreground font-mono py-0.5">
                                        {i + 1}. {chain}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Top Impacts */}
                        <div className="bg-card border border-border rounded-xl p-5">
                            <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-red-400" />
                                Top Secondary Impacts
                            </h2>
                            <div className="space-y-2">
                                {(result.cascade.top_secondary_impacts || []).map((imp, i) => (
                                    <div key={i} className="flex items-center justify-between bg-muted/20 rounded-lg px-3 py-2">
                                        <div>
                                            <span className="text-sm font-medium capitalize">
                                                {imp.type.replace(/_/g, ' ')}
                                            </span>
                                            <span className="text-xs text-muted-foreground ml-2">
                                                from {imp.source}
                                            </span>
                                        </div>
                                        <span
                                            className="text-xs font-bold px-2 py-0.5 rounded-full"
                                            style={{
                                                backgroundColor: getRiskColor(imp.score) + '20',
                                                color: getRiskColor(imp.score),
                                            }}
                                        >
                                            {(imp.score * 100).toFixed(1)}%
                                        </span>
                                    </div>
                                ))}
                            </div>

                            {(result.cascade.top_tertiary_impacts || []).length > 0 && (
                                <div className="mt-4 pt-3 border-t border-border">
                                    <div className="text-xs font-semibold text-muted-foreground uppercase mb-2">
                                        Tertiary Impacts (2nd+ hop)
                                    </div>
                                    {(result.cascade.top_tertiary_impacts || []).map((imp, i) => (
                                        <div key={i} className="flex items-center justify-between text-xs py-1">
                                            <span className="capitalize">{imp.type.replace(/_/g, ' ')}</span>
                                            <span style={{ color: getRiskColor(imp.score) }}>
                                                {(imp.score * 100).toFixed(1)}%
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
                            <span className="text-xs bg-muted px-2 py-0.5 rounded-full text-muted-foreground ml-2">
                                Region: {result.region_profile?.name}
                            </span>
                        </h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                            {(result.cascade.asset_impact_ranking || []).map((asset, i) => (
                                <div
                                    key={i}
                                    className="bg-muted/20 rounded-lg p-3 border-l-4"
                                    style={{ borderLeftColor: getRiskColor(asset.impact) }}
                                >
                                    <div className="flex items-center justify-between mb-1">
                                        <span className="text-sm font-semibold capitalize">
                                            #{i + 1} {asset.asset.replace(/_/g, ' ')}
                                        </span>
                                        <span
                                            className="text-xs font-bold"
                                            style={{ color: getRiskColor(asset.impact) }}
                                        >
                                            {(asset.impact * 100).toFixed(0)}%
                                        </span>
                                    </div>
                                    <div className="text-xs text-muted-foreground">{asset.reason}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Cascade Score Badge */}
                    <div className="flex items-center justify-center gap-4">
                        <div
                            className="inline-flex items-center gap-3 px-6 py-3 rounded-xl border"
                            style={{
                                borderColor: getRiskColor(result.cascade.cascade_score),
                                backgroundColor: getRiskColor(result.cascade.cascade_score) + '10',
                            }}
                        >
                            <span className="text-sm text-muted-foreground">Aggregate Cascade Score:</span>
                            <span
                                className="text-2xl font-bold"
                                style={{ color: getRiskColor(result.cascade.cascade_score) }}
                            >
                                {(result.cascade.cascade_score * 100).toFixed(1)}%
                            </span>
                            <span
                                className="text-xs font-bold px-2 py-0.5 rounded-full"
                                style={{
                                    backgroundColor: getRiskColor(result.cascade.cascade_score) + '20',
                                    color: getRiskColor(result.cascade.cascade_score),
                                }}
                            >
                                {getRiskLabel(result.cascade.cascade_score)}
                            </span>
                        </div>
                    </div>

                    {/* AI Report */}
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
                            {result.ai_report.confidence_notes && (
                                <div className="text-xs text-muted-foreground italic mt-2 pt-2 border-t border-border">
                                    {result.ai_report.confidence_notes}
                                </div>
                            )}
                        </div>
                    )}

                    {result.ai_report && result.ai_report.ai_enabled === false && useAi && (
                        <div className="bg-muted/30 border border-border rounded-xl p-4 text-sm text-muted-foreground">
                            🤖 AI narrative not available: {result.ai_report.reason || 'No OpenRouter key configured'}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export default DemoMode;
