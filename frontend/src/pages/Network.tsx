import { useState, useEffect } from 'react';
import axios from 'axios';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { Activity, Radio, Globe, Shield } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface NetworkStats {
    total_bandwidth_5m: number;
    top_sources: { ip: string, bytes: number }[];
    protocol_distribution: { [key: string]: number };
}

import { useNavigate } from 'react-router-dom';

// ... existing imports ...

export default function Network() {
    const navigate = useNavigate();
    const [stats, setStats] = useState<NetworkStats | null>(null);
    const [threatLevel, setThreatLevel] = useState<string>('NORMAL');
    // Mock series data for the graph (real app would fetch historical points)
    const [trafficData, setTrafficData] = useState<any[]>([]);

    const fetchStats = async () => {
        try {
            const res = await axios.get('/api/v1/network/stats');
            setStats(res.data);

            // Build pseudo-realtime graph data
            setTrafficData(prev => {
                const newData = [...prev, { time: format(new Date(), 'HH:mm:ss'), bytes: res.data.total_bandwidth_5m / 300 }]; // Avg bytes/sec roughly
                if (newData.length > 20) newData.shift();
                return newData;
            });
        } catch (e) {
            console.error(e);
        }
    };

    const fetchThreatLevel = async () => {
        try {
            const res = await axios.get('/api/v1/metrics');
            setThreatLevel(res.data.threat_level);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchStats();
        fetchThreatLevel();
        const interval = setInterval(() => {
            fetchStats();
            fetchThreatLevel();
        }, 2000);
        return () => clearInterval(interval);
    }, []);

    if (!stats) return <div className="p-8 text-primary animate-pulse">Initializing Network Probes...</div>;

    const protocolData = Object.entries(stats.protocol_distribution).map(([name, count]) => ({ name, count }));

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-primary tracking-tight flex items-center">
                <Globe className="mr-3" /> NETWORK OPERATIONS CENTER
            </h2>

            {/* Top Row: KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-panel p-4 md:p-6 rounded cyber-border">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs text-gray-500 uppercase tracking-widest">Global Bandwidth (5m)</p>
                            <p className="text-3xl font-bold text-white mt-1">{(stats.total_bandwidth_5m / 1024 / 1024).toFixed(2)} <span className="text-sm text-primary">MB</span></p>
                        </div>
                        <Activity className="text-primary animate-pulse-fast" />
                    </div>
                </div>
                <div className="glass-panel p-4 md:p-6 rounded cyber-border">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs text-gray-500 uppercase tracking-widest">Active Flows</p>
                            <p className="text-3xl font-bold text-white mt-1">{Object.values(stats.protocol_distribution).reduce((a, b) => a + b, 0)}</p>
                        </div>
                        <Radio className="text-accent" />
                    </div>
                </div>
                <div className="glass-panel p-4 md:p-6 rounded cyber-border">
                    <div className="flex justify-between items-start">
                        <div>
                            <p className="text-xs text-gray-500 uppercase tracking-widest">Threat Level</p>
                            <p className={cn(
                                "text-3xl font-bold mt-1",
                                threatLevel === 'HIGH' || threatLevel === 'CRITICAL' ? 'text-red-500' :
                                    threatLevel === 'ELEVATED' || threatLevel === 'MEDIUM' ? 'text-warning' :
                                        'text-green-500'
                            )}>{threatLevel}</p>
                        </div>
                        <Shield className={cn(
                            threatLevel === 'HIGH' || threatLevel === 'CRITICAL' ? 'text-red-500' :
                                threatLevel === 'ELEVATED' || threatLevel === 'MEDIUM' ? 'text-warning' :
                                    'text-green-500'
                        )} />
                    </div>
                </div>
            </div>

            {/* Middle Row: Graphs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-panel p-4 md:p-6 rounded min-h-[300px]">
                    <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase">Real-time Traffic Volume</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={trafficData}>
                                <defs>
                                    <linearGradient id="colorBytes" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#00ffb2" stopOpacity={0.3} />
                                        <stop offset="95%" stopColor="#00ffb2" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                                <XAxis dataKey="time" stroke="#666" tick={{ fontSize: 10 }} />
                                <YAxis stroke="#666" tick={{ fontSize: 10 }} domain={[0, 'auto']} allowDataOverflow={false} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#0a0a0c', borderColor: '#333' }}
                                    itemStyle={{ color: '#00ffb2' }}
                                />
                                <Area type="monotone" dataKey="bytes" stroke="#00ffb2" fillOpacity={1} fill="url(#colorBytes)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                <div className="glass-panel p-4 md:p-6 rounded min-h-[300px]">
                    <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase">Protocol Distribution</h3>
                    <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={protocolData}
                                layout="vertical"
                                onClick={(data: any) => {
                                    if (data && data.activePayload && data.activePayload.length > 0) {
                                        navigate(`/logs?query=${data.activePayload[0].payload.name}`);
                                    }
                                }}
                                className="cursor-pointer"
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#333" horizontal={false} />
                                <XAxis type="number" stroke="#666" hide />
                                <YAxis dataKey="name" type="category" stroke="#fff" width={60} tick={{ fontSize: 12 }} />
                                <Tooltip cursor={{ fill: 'rgba(255,255,255,0.05)' }} contentStyle={{ backgroundColor: '#0a0a0c', borderColor: '#333' }} />
                                <Bar dataKey="count" fill="#6366f1" barSize={20}>
                                    {protocolData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.name === 'SSH' ? '#f43f5e' : '#6366f1'} />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>

            {/* Bottom: Top Talkers */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="glass-panel p-4 md:p-6 rounded">
                    <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase">Top Talkers (Source IP)</h3>
                    <div className="space-y-3">
                        {stats.top_sources.map((src, idx) => (
                            <div
                                key={idx}
                                onClick={() => navigate(`/logs?host=${src.ip}`)}
                                className="flex items-center justify-between border-b border-gray-800 pb-2 last:border-0 hover:bg-white/10 px-2 transition-colors cursor-pointer"
                            >
                                <div className="flex items-center space-x-3">
                                    <span className="text-xs text-gray-600 font-mono">#{idx + 1}</span>
                                    <span className="text-sm font-mono text-primary group-hover:underline">{src.ip}</span>
                                </div>
                                <span className="text-xs text-gray-400 font-mono">{(src.bytes / 1024).toFixed(1)} KB</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="glass-panel p-4 md:p-6 rounded flex flex-col">
                    <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase flex items-center justify-between">
                        <span>Live Traffic Feed</span>
                        <div className="flex items-center space-x-2">
                            <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                            <span className="text-[10px] text-red-500">LIVE</span>
                        </div>
                    </h3>
                    <div className="flex-1 overflow-auto max-h-[300px] font-mono text-xs space-y-1 pr-2 custom-scrollbar">
                        <div className="grid grid-cols-4 text-gray-600 uppercase text-[10px] mb-2 sticky top-0 bg-[#12141c] py-1 border-b border-gray-800">
                            <span>Time</span>
                            <span>Source</span>
                            <span>Dest</span>
                            <span className="text-right">Proto</span>
                        </div>
                        <TrafficTable />
                    </div>
                </div>
            </div>
        </div>
    );
}

function TrafficTable() {
    const [flows, setFlows] = useState<any[]>([]);

    useEffect(() => {
        const fetchFlows = async () => {
            try {
                const res = await axios.get('/api/v1/network/traffic?limit=20');
                setFlows(res.data);
            } catch (e) { console.error(e) }
        };
        fetchFlows();
        const interval = setInterval(fetchFlows, 1000); // 1s poller for "Live" feel
        return () => clearInterval(interval);
    }, []);

    return (
        <>
            {flows.map((flow) => (
                <div key={flow.id} className="grid grid-cols-4 hover:bg-white/5 p-1 rounded transition-colors group">
                    <span className="text-gray-500 group-hover:text-gray-300">{format(new Date(flow.timestamp), 'HH:mm:ss')}</span>
                    <span className="text-blue-400 group-hover:text-blue-300 truncate pr-2" title={flow.src_ip}>{flow.src_ip}</span>
                    <span className="text-gray-400 group-hover:text-gray-300 truncate pr-2" title={flow.dst_ip}>{flow.dst_ip}</span>
                    <span className={cn(
                        "text-right font-bold",
                        flow.protocol === 'SSH' ? 'text-red-500' :
                            flow.protocol === 'DNS' ? 'text-yellow-500' : 'text-green-500'
                    )}>{flow.protocol}</span>
                </div>
            ))}
        </>
    );
}
