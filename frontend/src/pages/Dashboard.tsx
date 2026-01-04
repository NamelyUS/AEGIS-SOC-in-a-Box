import { useEffect, useState } from 'react';
import axios from 'axios';
import { CreditCard, Activity, AlertTriangle, ShieldCheck } from 'lucide-react';

interface Metrics {
    total_incidents: number;
    open_incidents: number;
    events_per_minute: number;
    threat_level: string;
}

export default function Dashboard() {
    const [metrics, setMetrics] = useState<Metrics | null>(null);

    useEffect(() => {
        const fetchMetrics = async () => {
            try {
                const res = await axios.get('/api/v1/metrics');
                setMetrics(res.data);
            } catch (e) {
                console.error("Failed to fetch metrics", e);
            }
        };
        fetchMetrics();
        const interval = setInterval(fetchMetrics, 5000); // Poll every 5s
        return () => clearInterval(interval);
    }, []);

    if (!metrics) return <div className="text-white">Loading Dashboard...</div>;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-100">Security Overview</h2>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <MetricCard
                    title="Threat Level"
                    value={metrics.threat_level}
                    icon={ShieldCheck}
                    color={metrics.threat_level === 'HIGH' ? 'text-red-500' : 'text-green-500'}
                />
                <MetricCard
                    title="Open Incidents"
                    value={metrics.open_incidents}
                    icon={AlertTriangle}
                    color="text-warning"
                />
                <MetricCard
                    title="Events / Min"
                    value={metrics.events_per_minute}
                    icon={Activity}
                    color="text-primary"
                />
                <MetricCard
                    title="Total Incidents"
                    value={metrics.total_incidents}
                    icon={CreditCard}
                    color="text-secondary"
                />
            </div>

            {/* Placeholder for graphs */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                <div className="bg-surface p-4 md:p-6 rounded-lg border border-gray-700 h-64 flex items-center justify-center">
                    <span className="text-gray-500">Event Volume Graph (Placeholder)</span>
                </div>
                <div className="bg-surface p-4 md:p-6 rounded-lg border border-gray-700 h-64 flex items-center justify-center">
                    <span className="text-gray-500">Attack Type Distribution (Placeholder)</span>
                </div>
            </div>
        </div>
    );
}

function MetricCard({ title, value, icon: Icon, color }: { title: string, value: any, icon: any, color: string }) {
    return (
        <div className="bg-surface p-4 md:p-6 rounded-lg border border-gray-700 flex items-center space-x-4">
            <div className={`p-3 rounded-full bg-background ${color}`}>
                <Icon size={24} />
            </div>
            <div>
                <p className="text-sm text-gray-400">{title}</p>
                <p className="text-2xl font-bold text-white">{value}</p>
            </div>
        </div>
    )
}
