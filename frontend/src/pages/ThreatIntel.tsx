import { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, Plus, Globe, ShieldAlert, Trash2, Shield, AlertTriangle, Activity } from 'lucide-react';
import { format } from 'date-fns';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Fix Leaflet icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

interface IOC {
    id: number;
    type: string;
    value: string;
    severity: string;
    source: string;
    description: string;
    created_at: string;
}

interface AttackLocation {
    name: string;
    coordinates: [number, number];
    ip: string;
    country: string;
}

export default function ThreatIntel() {
    const [activeTab, setActiveTab] = useState<'iocs' | 'map'>('iocs');
    const [iocs, setIocs] = useState<IOC[]>([]);
    const [attackLocations, setAttackLocations] = useState<AttackLocation[]>([]);

    // IOC Management State
    const [lookupIp, setLookupIp] = useState("");
    const [lookupResult, setLookupResult] = useState<any>(null);
    const [loading, setLoading] = useState(false);

    // Scan State
    const [scanningLogs, setScanningLogs] = useState(false);
    const [scanResults, setScanResults] = useState<any>(null);

    const [newIoc, setNewIoc] = useState({
        type: 'IP',
        value: '',
        severity: 'MEDIUM',
        source: 'Manual',
        description: ''
    });

    useEffect(() => {
        fetchIocs();
        if (activeTab === 'map') {
            fetchAttackMap();
        }
    }, [activeTab]);

    const fetchIocs = async () => {
        try {
            const res = await axios.get('/api/v1/threat-intel/iocs?limit=100');
            setIocs(res.data);
        } catch (e) { console.error(e); }
    };

    const fetchAttackMap = async () => {
        try {
            const res = await axios.get('/api/v1/visuals/map/attacks');
            setAttackLocations(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    const handleLookup = async () => {
        if (!lookupIp) return;
        setLoading(true);
        setLookupResult(null);
        try {
            const res = await axios.get(`/api/v1/threat-intel/lookup?ip=${lookupIp}`);
            setLookupResult(res.data);
        } catch (e) {
            alert("Lookup failed");
        } finally {
            setLoading(false);
        }
    };

    const handleAddIoc = async () => {
        try {
            await axios.post('/api/v1/threat-intel/iocs', newIoc);
            setNewIoc({ ...newIoc, value: '', description: '' });
            fetchIocs();
        } catch (e) {
            alert("Failed to add IOC");
        }
    };

    const handleDeleteIoc = async (id: number) => {
        if (!confirm("Delete this IOC?")) return;
        try {
            await axios.delete(`/api/v1/threat-intel/iocs/${id}`);
            setIocs(iocs.filter(i => i.id !== id));
        } catch (e) { console.error(e); }
    };

    const handleScanLogs = async () => {
        setScanningLogs(true);
        setScanResults(null);
        try {
            const res = await axios.post('/api/v1/threat-intel/scan-logs');
            setScanResults(res.data);
        } catch (e) {
            alert("Scan failed");
        } finally {
            setScanningLogs(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-100 flex items-center">
                    <ShieldAlert className="mr-3 text-red-500" /> Threat Intelligence
                </h2>
                <div className="flex space-x-2 bg-gray-800 p-1 rounded-lg">
                    <button
                        onClick={() => setActiveTab('iocs')}
                        className={`px-4 py-2 text-sm rounded-md font-medium transition-colors ${activeTab === 'iocs' ? 'bg-primary/20 text-primary' : 'text-gray-400 hover:text-white'}`}
                    >
                        IOC Database
                    </button>
                    <button
                        onClick={() => setActiveTab('map')}
                        className={`px-4 py-2 text-sm rounded-md font-medium transition-colors ${activeTab === 'map' ? 'bg-primary/20 text-primary' : 'text-gray-400 hover:text-white'}`}
                    >
                        Global Attack Map
                    </button>
                </div>
            </div>

            {activeTab === 'map' && (
                <div className="glass-panel p-1 border border-gray-700/50 h-[600px] rounded-lg overflow-hidden">
                    <MapContainer center={[20, 0]} zoom={2} style={{ height: '100%', width: '100%' }}>
                        <TileLayer
                            attribution='&copy; OpenStreetMap'
                            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        />
                        {attackLocations.map((loc, idx) => (
                            <Marker key={idx} position={[loc.coordinates[1], loc.coordinates[0]]}>
                                <Popup>
                                    <div className="text-black text-xs">
                                        <b>{loc.ip}</b><br />{loc.country}<br />{loc.name}
                                    </div>
                                </Popup>
                            </Marker>
                        ))}
                    </MapContainer>
                </div>
            )}

            {activeTab === 'iocs' && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Live Lookup */}
                        <div className="bg-surface p-6 rounded-lg border border-gray-700">
                            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                                <Globe className="mr-2 text-primary" /> Live IP Lookup
                            </h3>
                            <div className="flex space-x-2 mb-4">
                                <input
                                    type="text"
                                    placeholder="Enter IP (e.g., 1.2.3.4)"
                                    className="flex-1 bg-gray-900 border border-gray-700 rounded px-4 py-2 text-white"
                                    value={lookupIp}
                                    onChange={(e) => setLookupIp(e.target.value)}
                                />
                                <button onClick={handleLookup} disabled={loading} className="px-4 py-2 bg-primary hover:bg-green-600 text-black font-bold rounded">
                                    {loading ? "..." : "Scan"}
                                </button>
                            </div>
                            {lookupResult && (
                                <div className="bg-gray-900 rounded p-4 border border-gray-700 space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Target:</span>
                                        <span className="text-white font-mono">{lookupResult.ip}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Score:</span>
                                        <span className={lookupResult.score > 50 ? 'text-red-500' : 'text-green-500'}>{lookupResult.score}/100</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-400">Country:</span>
                                        <span className="text-white">{lookupResult.country}</span>
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Add IOC */}
                        <div className="bg-surface p-6 rounded-lg border border-gray-700">
                            <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                                <Plus className="mr-2 text-primary" /> Add Indicator
                            </h3>
                            <div className="space-y-3">
                                <div className="flex space-x-2">
                                    <select className="bg-gray-900 border border-gray-700 rounded px-2 py-2 text-white text-xs" value={newIoc.type} onChange={(e) => setNewIoc({ ...newIoc, type: e.target.value })}>
                                        <option value="IP">IP</option>
                                        <option value="DOMAIN">DOMAIN</option>
                                    </select>
                                    <select className="bg-gray-900 border border-gray-700 rounded px-2 py-2 text-white text-xs" value={newIoc.severity} onChange={(e) => setNewIoc({ ...newIoc, severity: e.target.value })}>
                                        <option value="LOW">LOW</option>
                                        <option value="MEDIUM">MEDIUM</option>
                                        <option value="HIGH">HIGH</option>
                                        <option value="CRITICAL">CRITICAL</option>
                                    </select>
                                    <input type="text" placeholder="Value" className="flex-1 bg-gray-900 border border-gray-700 rounded px-2 py-2 text-white text-xs" value={newIoc.value} onChange={(e) => setNewIoc({ ...newIoc, value: e.target.value })} />
                                </div>
                                <button onClick={handleAddIoc} disabled={!newIoc.value} className="w-full py-2 bg-gray-700 hover:bg-gray-600 text-white rounded font-medium text-sm">Add IOC</button>
                            </div>
                        </div>

                        {/* Scan */}
                        <div className="bg-surface p-6 rounded-lg border border-gray-700 md:col-span-2">
                            <div className="flex justify-between items-center mb-4">
                                <h3 className="text-lg font-semibold text-white flex items-center"><Search className="mr-2" /> Historical Scan</h3>
                                <button onClick={handleScanLogs} disabled={scanningLogs} className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded text-sm">
                                    {scanningLogs ? "Scanning..." : "Scan Logs"}
                                </button>
                            </div>
                            {scanResults && (
                                <div className="space-y-2">
                                    <div className="text-sm text-gray-400">Found {scanResults.hits_count} matches.</div>
                                    {scanResults.hits.length > 0 ? (
                                        <div className="max-h-48 overflow-y-auto bg-gray-900 rounded border border-gray-700">
                                            {scanResults.hits.map((hit: any, i: number) => (
                                                <div key={i} className="p-2 border-b border-gray-800 text-xs font-mono flex justify-between">
                                                    <span className="text-blue-400">{hit.host}</span>
                                                    <span className="text-red-400">{hit.matched_ioc}</span>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="p-2 bg-gray-900 rounded text-center text-xs text-gray-500">No matches found.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Table */}
                    <div className="bg-surface rounded-lg border border-gray-700 overflow-hidden">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-gray-800 text-gray-400">
                                <tr>
                                    <th className="px-6 py-3">Type</th>
                                    <th className="px-6 py-3">Value</th>
                                    <th className="px-6 py-3">Severity</th>
                                    <th className="px-6 py-3">Created</th>
                                    <th className="px-6 py-3"></th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-700">
                                {iocs.map(ioc => (
                                    <tr key={ioc.id} className="hover:bg-gray-700/30">
                                        <td className="px-6 py-3 text-gray-300">{ioc.type}</td>
                                        <td className="px-6 py-3 font-mono text-primary">{ioc.value}</td>
                                        <td className={`px-6 py-3 ${ioc.severity === 'CRITICAL' ? 'text-red-500' : 'text-blue-400'}`}>{ioc.severity}</td>
                                        <td className="px-6 py-3 text-gray-500">{format(new Date(ioc.created_at), 'MMM dd')}</td>
                                        <td className="px-6 py-3">
                                            <button onClick={() => handleDeleteIoc(ioc.id)} className="text-gray-500 hover:text-red-500"><Trash2 size={16} /></button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
