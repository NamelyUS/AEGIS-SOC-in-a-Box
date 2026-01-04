import { useState, useEffect } from 'react';
import axios from 'axios';
import { Clock, Search, Shield, Globe, Bot, AlertCircle } from 'lucide-react';
import { cn } from '../lib/utils';
import { format } from 'date-fns';

interface Incident {
    id: number;
    title: string;
    description: string;
    severity: string;
    status: string;
    created_at: string;
    ai_summary?: string;
    remediation_steps?: string;
    confidence_score: number;
}

export default function Incidents() {
    const [incidents, setIncidents] = useState<any[]>([]);
    const [selectedIncident, setSelectedIncident] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);
    const [statusFilter, setStatusFilter] = useState<string>("OPEN");
    const [searchQuery, setSearchQuery] = useState("");

    useEffect(() => {
        fetchIncidents();
    }, []);

    const fetchIncidents = async () => {
        try {
            const res = await axios.get('/api/v1/incidents');
            setIncidents(res.data);
        } catch (e) {
            console.error(e);
        }
    };

    const runAnalysis = async (id: number) => {
        setAnalyzing(true);
        try {
            // Get settings from local storage
            const settings = JSON.parse(localStorage.getItem('llm_settings') || '{}');
            const config = settings.provider && settings.model ? settings : undefined;

            const res = await axios.post(`/api/v1/incidents/${id}/analyze`, config);
            setIncidents(incidents.map(i => i.id === id ? res.data : i));
            if (selectedIncident?.id === id) setSelectedIncident(res.data);
        } catch (e) {
            console.error(e);
            alert("Analysis failed. Ensure backend LLM service is reachable.");
        } finally {
            setAnalyzing(false);
        }
    };

    const handleEnrich = async (id: number) => {
        try {
            const res = await axios.post(`/api/v1/incidents/${id}/enrich`);
            setIncidents(incidents.map(i => i.id === id ? res.data : i));
            if (selectedIncident?.id === id) setSelectedIncident(res.data);
            alert(`Enrichment Complete. Score: ${res.data.threat_intel_score}`);
        } catch (e) {
            console.error(e);
            alert("Enrichment failed");
        }
    };

    const updateStatus = async (id: number, newStatus: string) => {
        try {
            const res = await axios.patch(`/api/v1/incidents/${id}/status`, { status: newStatus });
            // Update local state
            setIncidents(incidents.map(inc => inc.id === id ? res.data : inc));
            if (selectedIncident?.id === id) {
                setSelectedIncident(res.data);
            }
        } catch (e) {
            console.error(e);
            alert("Failed to update status");
        }
    };


    const filteredIncidents = incidents.filter(inc => {
        // Apply status filter
        if (statusFilter !== 'ALL' && inc.status !== statusFilter) {
            return false;
        }
        // Apply search filter
        if (searchQuery) {
            const query = searchQuery.toLowerCase();
            return inc.title.toLowerCase().includes(query) ||
                inc.description.toLowerCase().includes(query);
        }
        return true;
    });

    return (
        <div className="flex flex-col md:flex-row h-auto md:h-[calc(100vh-140px)] gap-6">
            {/* List */}
            <div className="w-full md:w-1/3 h-96 md:h-auto bg-surface border border-gray-700 rounded-lg overflow-hidden flex flex-col">
                <div className="p-4 border-b border-gray-700 bg-surface/50">
                    <h3 className="font-semibold text-gray-200 mb-3">Incidents</h3>
                    {/* Search Input */}
                    <div className="mb-3">
                        <input
                            type="text"
                            placeholder="Search incidents..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full px-3 py-2 bg-gray-800 border border-gray-700 rounded text-sm text-gray-300 placeholder-gray-500 focus:outline-none focus:border-primary"
                        />
                    </div>
                    {/* Status Filter Tabs */}
                    <div className="flex gap-2 text-xs overflow-x-auto pb-1 md:pb-0">
                        {['OPEN', 'INVESTIGATING', 'RESOLVED', 'ALL'].map(status => (
                            <button
                                key={status}
                                onClick={() => setStatusFilter(status)}
                                className={cn(
                                    "px-3 py-1 rounded transition-colors whitespace-nowrap",
                                    statusFilter === status
                                        ? "bg-primary text-black font-bold"
                                        : "bg-gray-700 text-gray-300 hover:bg-gray-600"
                                )}
                            >
                                {status}
                            </button>
                        ))}
                    </div>
                </div>
                <div className="overflow-auto flex-1 p-2 space-y-2">
                    {filteredIncidents.map(inc => (
                        <div
                            key={inc.id}
                            onClick={() => setSelectedIncident(inc)}
                            className={cn(
                                "p-4 rounded border border-transparent cursor-pointer transition-all hover:bg-gray-700/50",
                                selectedIncident?.id === inc.id ? "bg-primary/10 border-primary" : "bg-surface"
                            )}
                        >
                            <div className="flex justify-between items-start mb-2">
                                <div className="flex gap-2">
                                    <span className={cn(
                                        "px-2 py-0.5 rounded text-xs font-bold",
                                        inc.severity === "HIGH" || inc.severity === "CRITICAL" ? "bg-red-500/20 text-red-500" :
                                            inc.severity === "MEDIUM" ? "bg-orange-500/20 text-warning" : "bg-blue-500/20 text-blue-500"
                                    )}>
                                        {inc.severity}
                                    </span>
                                    <span className={cn(
                                        "px-2 py-0.5 rounded text-xs",
                                        inc.status === "OPEN" ? "bg-red-500/20 text-red-400" :
                                            inc.status === "INVESTIGATING" ? "bg-yellow-500/20 text-yellow-400" :
                                                inc.status === "RESOLVED" ? "bg-green-500/20 text-green-400" :
                                                    "bg-gray-500/20 text-gray-400"
                                    )}>
                                        {inc.status}
                                    </span>
                                </div>
                                <span className="text-xs text-gray-500">{format(new Date(inc.created_at), 'HH:mm:ss')}</span>
                            </div>
                            <h4 className="font-medium text-gray-200 truncate">{inc.title}</h4>
                            <p className="text-xs text-gray-500 mt-1 truncate">{inc.description}</p>
                        </div>
                    ))}
                    {filteredIncidents.length === 0 && (
                        <div className="p-8 text-center text-gray-500">
                            No {statusFilter.toLowerCase()} incidents found.
                        </div>
                    )}
                </div>
            </div>

            {/* Detail */}
            <div className="flex-1 bg-surface border border-gray-700 rounded-lg overflow-hidden flex flex-col min-h-[500px] md:min-h-0">
                {selectedIncident ? (
                    <>
                        <div className="p-6 border-b border-gray-700 flex flex-col md:flex-row justify-between items-start gap-4">
                            <div>
                                <h1 className="text-2xl font-bold text-white mb-2">{selectedIncident.title}</h1>
                                <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
                                    <span className="flex items-center"><Clock size={16} className="mr-1" /> {format(new Date(selectedIncident.created_at), 'MMM dd, yyyy HH:mm:ss')}</span>
                                    <select
                                        value={selectedIncident.status}
                                        onChange={(e) => updateStatus(selectedIncident.id, e.target.value)}
                                        className="px-3 py-1 bg-gray-700 border border-gray-600 rounded text-gray-300 text-sm cursor-pointer hover:bg-gray-600 transition-colors"
                                    >
                                        <option value="OPEN">OPEN</option>
                                        <option value="INVESTIGATING">INVESTIGATING</option>
                                        <option value="CONTAINED">CONTAINED</option>
                                        <option value="RESOLVED">RESOLVED</option>
                                        <option value="FALSE_POSITIVE">FALSE POSITIVE</option>
                                    </select>
                                    <span className="flex items-center text-primary"><Search size={16} className="mr-1" /> ID: #{selectedIncident.id}</span>
                                </div>
                            </div>
                            <div className="flex space-x-2 w-full md:w-auto">
                                <button
                                    onClick={() => runAnalysis(selectedIncident.id)}
                                    disabled={analyzing}
                                    className="flex-1 md:flex-none flex items-center justify-center px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded font-medium disabled:opacity-50 transition-colors"
                                >
                                    <Bot size={18} className="mr-2" />
                                    {analyzing ? "Analyzing..." : "Analyze with AI"}
                                </button>
                                <button className="flex-1 md:flex-none px-4 py-2 border border-gray-600 hover:bg-gray-700 text-gray-300 rounded">Actions</button>
                            </div>
                        </div>

                        <div className="p-6 overflow-auto space-y-8">
                            {/* AI Summary Section */}
                            {(selectedIncident.ai_summary || analyzing) && (
                                <div className="bg-purple-900/10 border border-purple-500/30 rounded-lg p-4">
                                    <div className="flex items-center text-purple-400 mb-2 font-bold">
                                        <Bot size={20} className="mr-2" /> AI Analysis
                                    </div>
                                    <div className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                                        {selectedIncident.ai_summary || "Generating analysis..."}
                                    </div>
                                    {selectedIncident.remediation_steps && (
                                        <div className="mt-4 pt-4 border-t border-purple-500/30">
                                            <h4 className="text-sm font-bold text-purple-300 mb-2">Suggested Remediation</h4>
                                            <div className="text-gray-400 whitespace-pre-wrap font-mono text-sm bg-black/20 p-2 rounded">
                                                {selectedIncident.remediation_steps}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            )}

                            {/* Threat Intel Section */}
                            <div className="bg-gray-900 rounded p-4 border border-gray-700 mb-6">
                                <h3 className="font-semibold text-white mb-2 flex items-center">
                                    <Shield className="mr-2 text-red-500" size={18} /> Threat Intelligence
                                </h3>
                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <div className="text-sm text-gray-400">Threat Score</div>
                                        <div className={`text-xl font-bold ${(selectedIncident.threat_intel_score || 0) > 50 ? 'text-red-500' :
                                            selectedIncident.threat_intel_score !== null ? 'text-green-500' : 'text-gray-500'
                                            }`}>
                                            {selectedIncident.threat_intel_score !== null ? `${selectedIncident.threat_intel_score}/100` : 'Not Scanned'}
                                        </div>
                                    </div>

                                    {selectedIncident.ips_involved && (
                                        <div className="text-right">
                                            <div className="text-sm text-gray-400">Involved IPs</div>
                                            <div className="text-sm font-mono text-blue-400">
                                                {selectedIncident.ips_involved.split(',').map((ip: string) => (
                                                    <div key={ip}>{ip}</div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <button
                                        onClick={() => handleEnrich(selectedIncident.id)}
                                        className="px-3 py-1 bg-gray-800 hover:bg-gray-700 text-white rounded border border-gray-600 text-sm flex items-center"
                                    >
                                        <Globe size={14} className="mr-2" /> Enrich Data
                                    </button>
                                </div>
                            </div>

                            <div>
                                <h3 className="text-lg font-semibold text-white mb-3">Incident Details</h3>
                                <div className="bg-background rounded p-4 border border-gray-700 text-gray-300 font-mono text-sm">
                                    {selectedIncident.description}
                                </div>
                            </div>

                            {/* Timeline Placeholder */}
                            <div>
                                <h3 className="text-lg font-semibold text-white mb-3">Timeline</h3>
                                <div className="relative pl-4 border-l-2 border-gray-700 space-y-4">
                                    <div className="mb-4">
                                        <div className="absolute w-3 h-3 bg-red-500 rounded-full -left-[7px] mt-1.5 border border-surface"></div>
                                        <p className="text-sm text-gray-400">{format(new Date(selectedIncident.created_at), 'HH:mm:ss')}</p>
                                        <p className="text-gray-200">Incident Detected (Rule Match)</p>
                                    </div>
                                    {/* Additional placeholder events */}
                                </div>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex items-center justify-center text-gray-500">
                        <div className="text-center">
                            <AlertCircle size={48} className="mx-auto mb-4 opacity-50" />
                            <p>Select an incident to view details</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
