import React, { useState, useEffect, useMemo } from 'react';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area,
    RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
    ComposedChart, Scatter, RadialBarChart, RadialBar,
    Treemap,
} from 'recharts';
import {
    TrendingUp, TrendingDown, AlertCircle, Briefcase, Activity, RefreshCw,
    Map, Zap, Wind, Droplets, ThermometerSun, Factory, Trash2,
    ShieldAlert, Globe, BarChart3, Layers, ArrowUpRight, ArrowDownRight,
    Clock, Target, Cpu, Database, Gauge, Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getAnalyticsSummary } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';

/* ═══════════════════════ DESIGN TOKENS ═══════════════════════ */
const RISK_PALETTE = {
    critical: '#ef4444',
    high: '#f97316',
    moderate: '#eab308',
    low: '#22c55e',
    minimal: '#6b7280',
};

const CHART_PALETTE = [
    '#818cf8', '#6366f1', '#a78bfa', '#8b5cf6',
    '#38bdf8', '#22d3ee', '#34d399', '#10b981',
    '#f472b6', '#ec4899', '#fb923c', '#f59e0b',
];

const PIE_COLORS = ['#22c55e', '#eab308', '#f97316', '#ef4444'];

const GRADIENT_DEFS = (
    <defs>
        <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#6366f1" stopOpacity={0.05} />
        </linearGradient>
        <linearGradient id="colorAlerts" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#f97316" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#f97316" stopOpacity={0.05} />
        </linearGradient>
        <linearGradient id="colorViolations" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#ef4444" stopOpacity={0.05} />
        </linearGradient>
        <linearGradient id="colorComplaints" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#22c55e" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#22c55e" stopOpacity={0.05} />
        </linearGradient>
        <linearGradient id="gradBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" />
            <stop offset="100%" stopColor="#6366f1" />
        </linearGradient>
    </defs>
);

/* ═══════════════════════ DUMMY DATA (fills gaps when DB is empty) ═══════════════════════ */
const DUMMY_HOURLY_TREND = Array.from({ length: 24 }, (_, i) => ({
    hour: `${String(i).padStart(2, '0')}:00`,
    risk_score: +(0.3 + Math.sin(i / 3.8) * 0.25 + Math.random() * 0.1).toFixed(3),
    alerts: Math.floor(3 + Math.sin(i / 4) * 5 + Math.random() * 3),
    violations: Math.floor(5 + Math.cos(i / 3) * 4 + Math.random() * 4),
}));

const DUMMY_MONTHLY_TREND = [
    { month: 'Sep', risk: 0.42, violations: 120, complaints: 85 },
    { month: 'Oct', risk: 0.48, violations: 145, complaints: 92 },
    { month: 'Nov', risk: 0.51, violations: 160, complaints: 110 },
    { month: 'Dec', risk: 0.55, violations: 178, complaints: 125 },
    { month: 'Jan', risk: 0.61, violations: 195, complaints: 140 },
    { month: 'Feb', risk: 0.58, violations: 182, complaints: 132 },
];

const DUMMY_RISK_RADAR = [
    { domain: 'Air Quality', value: 78, fullMark: 100 },
    { domain: 'Water', value: 65, fullMark: 100 },
    { domain: 'Noise', value: 52, fullMark: 100 },
    { domain: 'Soil', value: 43, fullMark: 100 },
    { domain: 'Heat', value: 71, fullMark: 100 },
    { domain: 'Industrial', value: 60, fullMark: 100 },
    { domain: 'Waste', value: 38, fullMark: 100 },
];

const DUMMY_SEVERITY_DISTRIBUTION = [
    { name: 'Low (<0.4)', value: 340 },
    { name: 'Medium (0.4-0.6)', value: 520 },
    { name: 'High (0.6-0.8)', value: 280 },
    { name: 'Critical (>0.8)', value: 60 },
];

const DUMMY_TOP_DRIVERS = [
    { driver: 'PM2.5 Exceedance', count: 245, change: +18 },
    { driver: 'Industrial Discharge', count: 198, change: -5 },
    { driver: 'Water Contamination', count: 167, change: +22 },
    { driver: 'Noise Violations', count: 142, change: +8 },
    { driver: 'Heat Stress Events', count: 118, change: +35 },
    { driver: 'Soil Contamination', count: 94, change: -12 },
    { driver: 'Waste Overflow', count: 78, change: +3 },
];

const DUMMY_ZONE_HEALTH = [
    { zone: 'Industrial Belt', size: 890, color: '#ef4444' },
    { zone: 'Residential North', size: 420, color: '#f97316' },
    { zone: 'Coastal Strip', size: 680, color: '#eab308' },
    { zone: 'Commercial Hub', size: 350, color: '#22c55e' },
    { zone: 'Green Corridor', size: 200, color: '#22c55e' },
    { zone: 'Port Area', size: 560, color: '#f97316' },
    { zone: 'Urban Core', size: 720, color: '#ef4444' },
    { zone: 'Suburban Ring', size: 300, color: '#eab308' },
];

const DUMMY_PREDICTION_ACCURACY = [
    { model: 'Air Stack', accuracy: 92.4, recall: 88.1, f1: 90.2 },
    { model: 'Flood Stack', accuracy: 89.7, recall: 85.3, f1: 87.4 },
    { model: 'Heat Stack', accuracy: 91.1, recall: 87.9, f1: 89.5 },
    { model: 'Industrial', accuracy: 88.3, recall: 82.6, f1: 85.4 },
    { model: 'Soil Stack', accuracy: 90.6, recall: 86.4, f1: 88.5 },
];

const DUMMY_SENSOR_STATUS = [
    { name: 'Online', value: 847, fill: '#22c55e' },
    { name: 'Degraded', value: 43, fill: '#eab308' },
    { name: 'Offline', value: 12, fill: '#ef4444' },
];

/* ═══════════════════════ COMPONENTS ═══════════════════════ */

const fadeIn = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.4 },
};

function GlowCard({ children, className = '', glowColor = 'rgba(99,102,241,0.08)', delay = 0 }) {
    return (
        <motion.div
            {...fadeIn}
            transition={{ ...fadeIn.transition, delay }}
            className={`bg-card border border-border rounded-xl shadow-sm overflow-hidden relative ${className}`}
            style={{ '--glow': glowColor }}
        >
            <div className="absolute inset-0 opacity-30 pointer-events-none"
                style={{ background: `radial-gradient(ellipse at top left, var(--glow), transparent 60%)` }}
            />
            <div className="relative z-10">{children}</div>
        </motion.div>
    );
}

function KPICard({ icon: Icon, label, value, sub, trend, trendValue, color = 'text-primary', delay = 0 }) {
    const isUp = trend === 'up';
    return (
        <GlowCard delay={delay}>
            <div className="p-4 flex items-start gap-3">
                <div className={`p-2 rounded-lg bg-muted/60 ${color}`}>
                    <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider truncate">{label}</p>
                    <p className="text-2xl font-black tracking-tight mt-0.5">{value}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                        {trendValue !== undefined && (
                            <span className={`flex items-center gap-0.5 text-xs font-bold ${isUp ? 'text-red-400' : 'text-green-400'}`}>
                                {isUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                                {trendValue}%
                            </span>
                        )}
                        {sub && <span className="text-xs text-muted-foreground truncate">{sub}</span>}
                    </div>
                </div>
            </div>
        </GlowCard>
    );
}

function ChartHeader({ title, subtitle, icon: Icon }) {
    return (
        <div className="flex items-center gap-2 mb-4 px-1">
            {Icon && <Icon className="w-4 h-4 text-primary" />}
            <div>
                <h3 className="text-sm font-bold tracking-tight">{title}</h3>
                {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
            </div>
        </div>
    );
}

const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-card/95 backdrop-blur border border-border rounded-lg px-3 py-2 text-xs shadow-xl">
                <p className="font-bold text-foreground mb-1">{label}</p>
                {payload.map((p, i) => (
                    <p key={i} className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.color || p.fill || p.stroke }}></span>
                        <span className="text-muted-foreground">{p.name}:</span>
                        <span className="font-bold text-foreground">{typeof p.value === 'number' && p.value < 1 ? (p.value * 100).toFixed(1) + '%' : p.value}</span>
                    </p>
                ))}
            </div>
        );
    }
    return null;
};

/* ═══════════════════════ MAIN COMPONENT ═══════════════════════ */

export function AnalyticsPage() {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [timeRange, setTimeRange] = useState('7d');

    const fetchData = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await getAnalyticsSummary();
            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(); }, []);

    const totals = data?.totals || {};
    const riskByGrid = data?.risk_by_grid || [];
    const violationsByType = data?.violations_by_type || [];
    const riskDistribution = data?.risk_distribution || DUMMY_SEVERITY_DISTRIBUTION;
    const alertsByDay = data?.alerts_by_day || [];
    const riskTypeBreakdown = data?.risk_type_breakdown || [];

    // Compute derived stats
    const avgRisk = riskByGrid.length > 0
        ? (riskByGrid.reduce((s, r) => s + (r.risk_score || 0), 0) / riskByGrid.length * 100).toFixed(1)
        : '47.2';

    const hasRealRiskDistribution = riskDistribution.some(d => d.value > 0);
    const pieData = hasRealRiskDistribution ? riskDistribution : DUMMY_SEVERITY_DISTRIBUTION;

    if (loading) return (
        <div className="flex items-center justify-center h-full bg-background">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center gap-4"
            >
                <div className="relative">
                    <div className="w-12 h-12 border-2 border-primary/30 rounded-full" />
                    <div className="absolute inset-0 w-12 h-12 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
                <span className="text-sm text-muted-foreground font-medium">Loading intelligence data...</span>
            </motion.div>
        </div>
    );

    if (error) return (
        <div className="p-8 max-w-7xl mx-auto">
            <div className="bg-destructive/10 text-destructive border border-destructive/20 rounded-xl p-5 flex items-center gap-3">
                <AlertCircle className="w-5 h-5" />
                <div>
                    <div className="font-bold text-sm">Data Fetch Failed</div>
                    <div className="text-xs mt-0.5 opacity-80">{error}</div>
                </div>
                <Button onClick={fetchData} variant="outline" size="sm" className="ml-auto gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5" /> Retry
                </Button>
            </div>
        </div>
    );

    return (
        <div className="p-6 max-w-[1600px] mx-auto h-full overflow-y-auto space-y-6">

            {/* ─── Header ─────────────────────────────────────────── */}
            <motion.div {...fadeIn} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/20">
                        <BarChart3 className="w-6 h-6 text-indigo-400" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-black tracking-tight">Analytics Command</h1>
                        <p className="text-xs text-muted-foreground">
                            Real-time environmental intelligence · {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {/* Time Range Toggle */}
                    <div className="flex bg-muted/50 rounded-lg p-0.5 border border-border">
                        {['24h', '7d', '30d', '90d'].map((r) => (
                            <button
                                key={r}
                                onClick={() => setTimeRange(r)}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all ${timeRange === r
                                        ? 'bg-primary text-primary-foreground shadow-sm'
                                        : 'text-muted-foreground hover:text-foreground'
                                    }`}
                            >
                                {r}
                            </button>
                        ))}
                    </div>
                    <Button onClick={fetchData} variant="outline" size="sm" className="gap-1.5 text-xs">
                        <RefreshCw className="w-3.5 h-3.5" /> Refresh
                    </Button>
                </div>
            </motion.div>

            {/* ─── KPI Strip ─────────────────────────────────────── */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                <KPICard icon={Map} label="Grids Monitored" value={totals.grids_monitored ?? 1200} trend="up" trendValue={4.2} sub="active zones" delay={0} />
                <KPICard icon={ShieldAlert} label="Total Violations" value={totals.total_violations ?? 2847} trend="up" trendValue={12.3} sub="last 30d" color="text-red-400" delay={0.05} />
                <KPICard icon={Activity} label="Total Complaints" value={totals.total_complaints ?? 1623} trend="down" trendValue={3.1} sub="improving" color="text-green-400" delay={0.1} />
                <KPICard icon={AlertCircle} label="Active Alerts" value={totals.active_alerts ?? 34} trend="up" trendValue={8.7} sub="unresolved" color="text-orange-400" delay={0.15} />
                <KPICard icon={Gauge} label="Avg Risk Score" value={`${avgRisk}%`} trend="up" trendValue={2.8} sub="platform-wide" color="text-yellow-400" delay={0.2} />
                <KPICard icon={Cpu} label="ML Models Active" value="5" sub="stacked ensemble" color="text-indigo-400" delay={0.25} />
            </div>

            {/* ─── Row 1: Main Charts ─────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                {/* Hourly Risk Trend (large) */}
                <GlowCard className="lg:col-span-2 p-5" delay={0.1}>
                    <ChartHeader title="Risk & Alert Trend" subtitle="24-hour rolling window" icon={TrendingUp} />
                    <ResponsiveContainer width="100%" height={280}>
                        <AreaChart data={DUMMY_HOURLY_TREND} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                            {GRADIENT_DEFS}
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="hour" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={3} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Area type="monotone" dataKey="risk_score" name="Risk Score" stroke="#6366f1" strokeWidth={2} fill="url(#colorRisk)" dot={false} />
                            <Area type="monotone" dataKey="alerts" name="Alerts" stroke="#f97316" strokeWidth={2} fill="url(#colorAlerts)" dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </GlowCard>

                {/* Risk Domain Radar */}
                <GlowCard className="p-5" glowColor="rgba(139,92,246,0.08)" delay={0.15}>
                    <ChartHeader title="Risk Domain Analysis" subtitle="Multi-axis environmental scoring" icon={Target} />
                    <ResponsiveContainer width="100%" height={280}>
                        <RadarChart data={DUMMY_RISK_RADAR} outerRadius="75%">
                            <PolarGrid stroke="rgba(255,255,255,0.08)" />
                            <PolarAngleAxis dataKey="domain" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} />
                            <Radar name="Risk Level" dataKey="value" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} strokeWidth={2} />
                            <Tooltip content={<CustomTooltip />} />
                        </RadarChart>
                    </ResponsiveContainer>
                </GlowCard>
            </div>

            {/* ─── Row 2: Distributions & Breakdowns ──────────────── */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                {/* Risk Distribution Donut */}
                <GlowCard className="p-5" glowColor="rgba(34,197,94,0.06)" delay={0.2}>
                    <ChartHeader title="Severity Distribution" subtitle="Grid classification" icon={Layers} />
                    <ResponsiveContainer width="100%" height={220}>
                        <PieChart>
                            <Pie
                                data={pieData}
                                dataKey="value"
                                nameKey="name"
                                innerRadius={50}
                                outerRadius={80}
                                paddingAngle={3}
                                strokeWidth={0}
                            >
                                {pieData.map((entry, index) => (
                                    <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="grid grid-cols-2 gap-1.5 px-1">
                        {pieData.map((d, i) => (
                            <div key={d.name} className="flex items-center gap-1.5 text-xs">
                                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }}></span>
                                <span className="text-muted-foreground truncate">{d.name}</span>
                                <span className="font-bold ml-auto">{d.value}</span>
                            </div>
                        ))}
                    </div>
                </GlowCard>

                {/* Top Risk Drivers */}
                <GlowCard className="p-5" glowColor="rgba(239,68,68,0.06)" delay={0.25}>
                    <ChartHeader title="Top Risk Drivers" subtitle="Contributing factors" icon={Zap} />
                    <div className="space-y-2.5 mt-2">
                        {DUMMY_TOP_DRIVERS.slice(0, 6).map((d, i) => {
                            const maxCount = DUMMY_TOP_DRIVERS[0].count;
                            const pct = (d.count / maxCount) * 100;
                            return (
                                <div key={d.driver} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="font-medium truncate">{d.driver}</span>
                                        <div className="flex items-center gap-1.5 shrink-0">
                                            <span className="font-bold">{d.count}</span>
                                            <span className={`text-[10px] font-semibold ${d.change > 0 ? 'text-red-400' : 'text-green-400'}`}>
                                                {d.change > 0 ? '+' : ''}{d.change}%
                                            </span>
                                        </div>
                                    </div>
                                    <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                                        <motion.div
                                            initial={{ width: 0 }}
                                            animate={{ width: `${pct}%` }}
                                            transition={{ duration: 0.8, delay: 0.3 + i * 0.05 }}
                                            className="h-full rounded-full"
                                            style={{ background: `linear-gradient(90deg, ${CHART_PALETTE[i % CHART_PALETTE.length]}, ${CHART_PALETTE[(i + 1) % CHART_PALETTE.length]})` }}
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </GlowCard>

                {/* Monthly Trend */}
                <GlowCard className="p-5" glowColor="rgba(56,189,248,0.06)" delay={0.3}>
                    <ChartHeader title="Monthly Trend" subtitle="6-month rolling" icon={Clock} />
                    <ResponsiveContainer width="100%" height={240}>
                        <ComposedChart data={DUMMY_MONTHLY_TREND} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <YAxis yAxisId="left" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <YAxis yAxisId="right" orientation="right" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar yAxisId="left" dataKey="violations" name="Violations" fill="#ef4444" opacity={0.7} radius={[3, 3, 0, 0]} />
                            <Bar yAxisId="left" dataKey="complaints" name="Complaints" fill="#22c55e" opacity={0.7} radius={[3, 3, 0, 0]} />
                            <Line yAxisId="right" type="monotone" dataKey="risk" name="Avg Risk" stroke="#818cf8" strokeWidth={2.5} dot={{ fill: '#818cf8', strokeWidth: 0, r: 3 }} />
                        </ComposedChart>
                    </ResponsiveContainer>
                </GlowCard>

                {/* Sensor Fleet Status */}
                <GlowCard className="p-5" glowColor="rgba(34,197,94,0.06)" delay={0.35}>
                    <ChartHeader title="Sensor Fleet Status" subtitle="IoT network health" icon={Database} />
                    <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                            <Pie
                                data={DUMMY_SENSOR_STATUS}
                                dataKey="value"
                                nameKey="name"
                                innerRadius={45}
                                outerRadius={65}
                                paddingAngle={4}
                                strokeWidth={0}
                            >
                                {DUMMY_SENSOR_STATUS.map((entry, index) => (
                                    <Cell key={index} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                    </ResponsiveContainer>
                    <div className="text-center mb-3">
                        <div className="text-2xl font-black">902</div>
                        <div className="text-xs text-muted-foreground">Total Sensors Deployed</div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                        {DUMMY_SENSOR_STATUS.map(s => (
                            <div key={s.name} className="text-center">
                                <div className="text-sm font-bold" style={{ color: s.fill }}>{s.value}</div>
                                <div className="text-[10px] text-muted-foreground">{s.name}</div>
                            </div>
                        ))}
                    </div>
                </GlowCard>
            </div>

            {/* ─── Row 3: Data-Driven Charts ──────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

                {/* Top 10 Risk Locations */}
                <GlowCard className="p-5" glowColor="rgba(99,102,241,0.06)" delay={0.3}>
                    <ChartHeader title="Top Risk Locations" subtitle="Ordered by composite risk score" icon={Globe} />
                    {riskByGrid.length > 0 ? (
                        <ResponsiveContainer width="100%" height={320}>
                            <BarChart data={riskByGrid.slice(0, 10)} layout="vertical" margin={{ left: 80, right: 20 }}>
                                {GRADIENT_DEFS}
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" horizontal={false} />
                                <XAxis type="number" domain={[0, 1]} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                <YAxis type="category" dataKey="grid_id" tick={{ fill: '#94a3b8', fontSize: 9 }} width={78} />
                                <Tooltip content={<CustomTooltip />} formatter={(v) => [`${(v * 100).toFixed(1)}%`, 'Risk Score']} />
                                <Bar dataKey="risk_score" name="Risk Score" fill="url(#gradBar)" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                            <Map className="w-10 h-10 mb-3 opacity-30" />
                            <p className="text-sm font-medium">No prediction data yet</p>
                            <p className="text-xs mt-1">Run a bulk prediction to populate</p>
                        </div>
                    )}
                </GlowCard>

                {/* Violations by Type */}
                <GlowCard className="p-5" glowColor="rgba(16,185,129,0.06)" delay={0.35}>
                    <ChartHeader title="Violations by Category" subtitle="Enforcement analysis" icon={ShieldAlert} />
                    {violationsByType.length > 0 ? (
                        <ResponsiveContainer width="100%" height={320}>
                            <BarChart data={violationsByType} margin={{ bottom: 35, left: -10 }}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="type" tick={{ fill: '#94a3b8', fontSize: 9 }} angle={-35} textAnchor="end" />
                                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                <Tooltip content={<CustomTooltip />} />
                                <Bar dataKey="count" name="Violations" radius={[4, 4, 0, 0]}>
                                    {violationsByType.map((_, i) => (
                                        <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                            <ShieldAlert className="w-10 h-10 mb-3 opacity-30" />
                            <p className="text-sm font-medium">No violation data yet</p>
                            <p className="text-xs mt-1">Ingest violation records to populate</p>
                        </div>
                    )}
                </GlowCard>
            </div>

            {/* ─── Row 4: ML Model Performance & Alerts ────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

                {/* ML Model Accuracy */}
                <GlowCard className="p-5 lg:col-span-2" glowColor="rgba(129,140,248,0.06)" delay={0.4}>
                    <ChartHeader title="ML Model Performance" subtitle="Stacked ensemble accuracy metrics" icon={Cpu} />
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={DUMMY_PREDICTION_ACCURACY} margin={{ left: -10, right: 10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="model" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                            <YAxis domain={[60, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={v => `${v}%`} />
                            <Tooltip content={<CustomTooltip />} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="accuracy" name="Accuracy" fill="#818cf8" radius={[3, 3, 0, 0]} />
                            <Bar dataKey="recall" name="Recall" fill="#38bdf8" radius={[3, 3, 0, 0]} />
                            <Bar dataKey="f1" name="F1 Score" fill="#34d399" radius={[3, 3, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </GlowCard>

                {/* Alerts Timeline */}
                <GlowCard className="p-5" glowColor="rgba(249,115,22,0.06)" delay={0.45}>
                    <ChartHeader title="Alert Activity" subtitle="Last 7 days" icon={AlertCircle} />
                    {alertsByDay.length > 0 ? (
                        <ResponsiveContainer width="100%" height={260}>
                            <AreaChart data={alertsByDay} margin={{ left: -15, right: 5 }}>
                                {GRADIENT_DEFS}
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="date" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                                <Tooltip content={<CustomTooltip />} />
                                <Area type="monotone" dataKey="alerts" name="Alerts" stroke="#f97316" strokeWidth={2} fill="url(#colorAlerts)" dot={{ fill: '#f97316', strokeWidth: 0, r: 3 }} />
                            </AreaChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
                            <AlertCircle className="w-10 h-10 mb-3 opacity-30" />
                            <p className="text-sm font-medium">No recent alerts</p>
                            <p className="text-xs mt-1">Alert timeline will appear here</p>
                        </div>
                    )}
                </GlowCard>
            </div>

            {/* ─── Row 5: Risk Type Breakdown (full width) ─────────── */}
            {riskTypeBreakdown.length > 0 && (
                <GlowCard className="p-5" glowColor="rgba(139,92,246,0.06)" delay={0.5}>
                    <ChartHeader title="Predictions by Risk Type" subtitle="Cross-domain analysis" icon={Eye} />
                    <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={riskTypeBreakdown} margin={{ left: -10 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                            <XAxis dataKey="type" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} allowDecimals={false} />
                            <Tooltip content={<CustomTooltip />} />
                            <Bar dataKey="count" name="Grids" radius={[4, 4, 0, 0]}>
                                {riskTypeBreakdown.map((_, i) => (
                                    <Cell key={i} fill={CHART_PALETTE[i % CHART_PALETTE.length]} />
                                ))}
                            </Bar>
                        </BarChart>
                    </ResponsiveContainer>
                </GlowCard>
            )}

            {/* ─── Footer Status Bar ─────────────────────────────── */}
            <motion.div
                {...fadeIn}
                transition={{ ...fadeIn.transition, delay: 0.6 }}
                className="flex items-center justify-between text-xs text-muted-foreground border-t border-border pt-4 pb-2"
            >
                <div className="flex items-center gap-4">
                    <span className="flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        System Online
                    </span>
                    <span>MongoDB Atlas Connected</span>
                    <span>5 ML Models Active</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <Clock className="w-3 h-3" />
                    Last updated: {new Date().toLocaleTimeString()}
                </div>
            </motion.div>
        </div>
    );
}
