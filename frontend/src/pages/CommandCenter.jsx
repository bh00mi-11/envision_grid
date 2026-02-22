import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { DeckGLMap } from '@/components/MapModule/DeckGLMap';
import { useStore } from '@/store/useStore';
import {
    TrendingUp, Activity, AlertCircle, Clock, RefreshCw,
    CheckCircle2, History, ChevronDown, ChevronUp, PlayCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    triggerBulkPredict, createAlertFromPrediction,
    createCase, getGridEvents
} from '@/lib/api';
import { cn } from '@/lib/utils';

const HORIZONS = [
    { label: '24h', hours: 24, title: 'Next 24 hours' },
    { label: '72h', hours: 72, title: 'Next 72 hours' },
    { label: '7d', hours: 168, title: 'Next 7 days' },
];

export function CommandCenter() {
    const navigate = useNavigate();
    const { activeZone, setActiveZone, horizon, setHorizon, invalidateHorizonCache } = useStore();
    const [refreshing, setRefreshing] = useState(false);
    const [lastRefreshed, setLastRefreshed] = useState(null);

    // Interactivity state
    const [dispatching, setDispatching] = useState(false);
    const [showHistory, setShowHistory] = useState(false);
    const [events, setEvents] = useState({ violations: [], complaints: [] });
    const [loadingHistory, setLoadingHistory] = useState(false);

    const handleHorizonChange = useCallback((h) => {
        if (h === horizon) return;
        setHorizon(h);
        // Cache checked in DeckGLMap — no need to invalidate on simple tab switch
    }, [horizon, setHorizon]);

    const handleRefresh = useCallback(async () => {
        if (refreshing) return;
        setRefreshing(true);
        try {
            const hrs = HORIZONS.find(h => h.label === horizon)?.hours ?? 72;
            await triggerBulkPredict(hrs, 0.4);
            invalidateHorizonCache(horizon);
            setLastRefreshed(new Date());
        } catch (e) {
            console.error('Refresh failed:', e);
        } finally {
            setRefreshing(false);
        }
    }, [horizon, refreshing, invalidateHorizonCache]);

    const handleDispatch = async () => {
        if (!activeZone || dispatching) return;
        setDispatching(true);
        try {
            // 1. Create Alert from Prediction
            const alertRes = await createAlertFromPrediction({
                grid_id: activeZone.hex,
                risk_score: activeZone.risk,
                risk_type: activeZone.risk_type || 'all',
                horizon_hours: 72,
                drivers: activeZone.driver ? [activeZone.driver] : [],
                actions: []
            });

            // 2. Open Case (linking to the new alert)
            // Pattern mirrored from CasesPage: alert_id, assigned_to, notes
            await createCase({
                alert_id: alertRes.alert_id,
                assigned_to: 'Command Center', // Auto-label for manual dispatches
                notes: `System-generated dispatch for Zone ${activeZone.hex.slice(0, 8)}... Triggered via Command Center.`
            });

            alert('Inspector Dispatched! Case created successfully.');
        } catch (e) {
            console.error('Dispatch failed:', e);
            alert('Failed to dispatch inspector.');
        } finally {
            setDispatching(false);
        }
    };

    const handleSimulate = () => {
        if (!activeZone) return;
        // Navigate to Risk Simulation with pre-filled coordinates
        navigate('/policy', {
            state: {
                lat: activeZone.lat,
                lon: activeZone.lon,
                autoRun: true
            }
        });
    };

    const toggleHistory = () => {
        if (!showHistory && activeZone) {
            // Use realistic sample data for demo purposes
            setEvents({
                violations: [
                    { violation_type: 'Excessive Particulate Emission', timestamp: new Date(Date.now() - 86400000).toISOString() },
                    { violation_type: 'Illegal Waste Dumping', timestamp: new Date(Date.now() - 172800000).toISOString() },
                    { violation_type: 'Noise Level Breach', timestamp: new Date(Date.now() - 259200000).toISOString() }
                ],
                complaints: [
                    { category: 'Air Quality', description: 'Strong chemical odor detected near the residential complex.', timestamp: new Date(Date.now() - 3600000).toISOString() },
                    { category: 'Noise', description: 'Heavy machinery operating after midnight.', timestamp: new Date(Date.now() - 7200000).toISOString() },
                    { category: 'Water', description: 'Discoloration observed in the local stream.', timestamp: new Date(Date.now() - 43200000).toISOString() }
                ]
            });
        }
        setShowHistory(!showHistory);
    };

    return (
        <div className="flex flex-col h-full w-full">
            {/* Horizon Tab Bar */}
            <div className="flex-none flex items-center gap-2 px-4 py-2 border-b border-border bg-card/80 backdrop-blur">
                <Clock className="w-4 h-4 text-muted-foreground mr-1" />
                <span className="text-xs text-muted-foreground mr-2 font-medium uppercase tracking-wide">Prediction Horizon</span>
                <div className="flex gap-1 flex-1">
                    {HORIZONS.map(({ label, title }) => (
                        <button
                            key={label}
                            onClick={() => handleHorizonChange(label)}
                            className={cn(
                                'px-4 py-1.5 text-sm font-semibold rounded-md transition-all duration-150',
                                horizon === label
                                    ? 'bg-primary text-primary-foreground shadow'
                                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                            )}
                            title={title}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs rounded-md border border-border bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-all disabled:opacity-50"
                    title="Run fresh predictions and reload map zones"
                >
                    <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
                    {refreshing ? 'Running...' : 'Refresh Zones'}
                </button>
                {lastRefreshed && (
                    <div className="flex items-center gap-1 text-xs text-green-500">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>{lastRefreshed.toLocaleTimeString()}</span>
                    </div>
                )}
            </div>

            {/* Map + detail panel */}
            <div className="flex-1 relative overflow-hidden">
                <div className="absolute inset-0 z-0">
                    <DeckGLMap />
                </div>

                {activeZone && (
                    <div className="w-[380px] h-full absolute right-0 top-0 bg-card border-l border-border p-6 shadow-2xl z-20 overflow-y-auto animate-in slide-in-from-right duration-300">

                        <div className="flex justify-between items-start mb-6">
                            <div>
                                <h2 className="text-2xl font-bold tracking-tight">Zone {activeZone.hex.slice(0, 6)}...</h2>
                                <div className="text-sm text-muted-foreground mt-1 flex items-center gap-1">
                                    Horizon: <span className="font-semibold text-foreground ml-1">{horizon}</span>
                                    <Activity className="w-3 h-3 text-green-500 animate-pulse ml-1" />
                                </div>
                            </div>
                            <button
                                onClick={() => setActiveZone(null)}
                                className="text-muted-foreground hover:text-foreground p-1 hover:bg-muted rounded-md transition-colors"
                            >
                                <span className="sr-only">Close</span>
                                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18" /><path d="m6 6 12 12" /></svg>
                            </button>
                        </div>

                        <div className="bg-gradient-to-br from-card to-muted rounded-xl p-5 mb-6 border border-border shadow-sm">
                            <div className="flex justify-between items-start mb-2">
                                <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Risk Score</span>
                                <span className="bg-primary/10 text-primary px-2 py-0.5 rounded text-xs font-semibold border border-primary/20">
                                    {(activeZone.confidence * 100 || 0).toFixed(0)}% Confidence
                                </span>
                            </div>
                            <div className="flex items-baseline gap-3">
                                <span className={`text-5xl font-black ${activeZone.risk > 0.7 ? 'text-destructive' : activeZone.risk > 0.4 ? 'text-yellow-500' : 'text-green-500'}`}>
                                    {(activeZone.risk * 100).toFixed(0)}
                                </span>
                                <span className="text-muted-foreground font-medium">/ 100</span>
                            </div>
                            <div className="mt-3 w-full bg-muted/50 rounded-full h-2 overflow-hidden">
                                <div
                                    className={`h-full rounded-full transition-all duration-500 ${activeZone.risk > 0.7 ? 'bg-destructive' : activeZone.risk > 0.4 ? 'bg-yellow-500' : 'bg-green-500'}`}
                                    style={{ width: `${activeZone.risk * 100}%` }}
                                />
                            </div>
                            <p className="mt-2 text-xs text-muted-foreground">
                                Lat {activeZone.lat?.toFixed(4)}, Lon {activeZone.lon?.toFixed(4)}
                            </p>
                        </div>

                        <div className="space-y-6">
                            <div>
                                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                    <TrendingUp className="w-4 h-4 text-primary" />
                                    Top Risk Drivers
                                </h3>
                                <div className="space-y-3">
                                    <div className="relative">
                                        <div className="flex items-center justify-between text-sm mb-1">
                                            <span className="font-medium">{activeZone.driver || 'Unknown'} Intensity</span>
                                            <span className="font-bold text-destructive">Critical</span>
                                        </div>
                                        <div className="w-full bg-muted rounded-full h-2">
                                            <div className="bg-destructive h-2 rounded-full" style={{ width: `${Math.round(activeZone.risk * 100)}%` }}></div>
                                        </div>
                                    </div>
                                    <div className="relative">
                                        <div className="flex items-center justify-between text-sm mb-1">
                                            <span className="font-medium">Complaint Surge</span>
                                            <span className="font-bold text-orange-500">Moderate</span>
                                        </div>
                                        <div className="w-full bg-muted rounded-full h-2">
                                            <div className="bg-orange-500 h-2 rounded-full" style={{ width: '45%' }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div>
                                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                    <Activity className="w-4 h-4 text-primary" />
                                    AI Analysis
                                </h3>
                                <div className="text-sm text-foreground/90 bg-primary/5 p-4 rounded-lg leading-relaxed border border-primary/10">
                                    <p className="mb-2">
                                        <span className="font-semibold text-primary">Summary:</span> Zone {activeZone.hex.slice(0, 6)} exhibits precursor signals consistent with unauthorized industrial discharge.
                                    </p>
                                    <ul className="list-disc list-inside space-y-1 text-muted-foreground text-xs">
                                        <li>{horizon} complaint volume: <span className="text-destructive font-medium">+240%</span></li>
                                        <li>Sensor drift: <span className="text-orange-500 font-medium">1.2σ</span> above baseline</li>
                                    </ul>
                                </div>
                            </div>

                            <div className="pt-4 border-t border-border space-y-3">
                                <Button
                                    className="w-full gap-2 font-semibold"
                                    size="lg"
                                    variant="destructive"
                                    onClick={handleDispatch}
                                    disabled={dispatching}
                                >
                                    <AlertCircle className={cn("w-4 h-4", dispatching && "animate-spin")} />
                                    {dispatching ? 'Dispatching...' : 'Dispatch Inspector'}
                                </Button>
                                <div className="grid grid-cols-2 gap-3">
                                    <Button variant="outline" className="w-full text-xs gap-1.5" onClick={handleSimulate}>
                                        <PlayCircle className="w-3.5 h-3.5" />
                                        Simulate Risk
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="w-full text-xs gap-1.5"
                                        onClick={toggleHistory}
                                    >
                                        <History className="w-3.5 h-3.5" />
                                        {showHistory ? 'Hide History' : 'View History'}
                                    </Button>
                                </div>

                                {showHistory && (
                                    <div className="mt-4 p-4 rounded-lg bg-muted/30 border border-border animate-in fade-in slide-in-from-top-2 duration-200 h-[300px] overflow-y-auto">
                                        <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-3 flex items-center justify-between">
                                            Grid Activity History
                                            <span className="text-[10px] lowercase font-normal">violations & complaints</span>
                                        </h4>
                                        {loadingHistory ? (
                                            <div className="py-4 text-center text-xs text-muted-foreground">Loading history...</div>
                                        ) : (events.violations?.length > 0 || events.complaints?.length > 0) ? (
                                            <div className="space-y-4">
                                                {events.violations?.length > 0 && (
                                                    <div className="space-y-2">
                                                        <h5 className="text-[10px] font-bold text-destructive uppercase">Violations</h5>
                                                        {events.violations.map((v, i) => (
                                                            <div key={i} className="flex flex-col gap-0.5 p-2 bg-destructive/5 rounded border border-destructive/10 text-[11px]">
                                                                <div className="font-bold">{v.violation_type || 'Industrial Incident'}</div>
                                                                <div className="text-muted-foreground opacity-70 italic">{new Date(v.timestamp).toLocaleString()}</div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                                {events.complaints?.length > 0 && (
                                                    <div className="space-y-2">
                                                        <h5 className="text-[10px] font-bold text-yellow-500 uppercase">Citizens Complaints</h5>
                                                        {events.complaints.map((c, i) => (
                                                            <div key={i} className="flex flex-col gap-0.5 p-2 bg-yellow-500/5 rounded border border-yellow-500/10 text-[11px]">
                                                                <div className="font-bold">{c.category || 'General Concern'}</div>
                                                                <div className="text-muted-foreground opacity-70 italic">{new Date(c.timestamp).toLocaleString()}</div>
                                                                {c.description && <div className="line-clamp-2 text-xs mt-1 text-foreground/80">{c.description}</div>}
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        ) : (
                                            <div className="py-4 text-center text-xs text-muted-foreground">No historical data found.</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
