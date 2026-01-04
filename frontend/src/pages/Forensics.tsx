import { useState } from 'react';
import axios from 'axios';
import { Upload, FileSearch, Code } from 'lucide-react';

interface NetworkPacket {
    id: number;
    time: number;
    summary: string;
    src?: string;
    dst?: string;
    proto?: number;
    protocol_name?: string;
    sport?: number;
    dport?: number;
    payload_hex?: string;
    payload_ascii?: string;
}

export default function Forensics() {
    const [file, setFile] = useState<File | null>(null);
    const [packets, setPackets] = useState<NetworkPacket[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedPacket, setSelectedPacket] = useState<NetworkPacket | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            setFile(e.target.files[0]);
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setLoading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await axios.post('/api/v1/visuals/pcap/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            if (res.data.packets) {
                setPackets(res.data.packets);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in h-[calc(100vh-100px)] flex flex-col">
            <div className="flex justify-between items-center flex-shrink-0">
                <div>
                    <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500 tracking-tight">Digital Forensics</h1>
                    <p className="text-gray-400 mt-1">Analyze PCAP files and inspect packet structures.</p>
                </div>
            </div>

            <div className="glass-panel p-6 border border-gray-700/50 flex-shrink-0">
                <div className="flex items-center space-x-4">
                    <div className="relative">
                        <input
                            type="file"
                            accept=".pcap,.cap"
                            onChange={handleFileChange}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <button className="cyber-button bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-600">
                            <Upload size={18} className="mr-2 inline" />
                            {file ? file.name : "Select PCAP File"}
                        </button>
                    </div>

                    <button
                        onClick={handleUpload}
                        disabled={!file || loading}
                        className="cyber-button-primary disabled:opacity-50"
                    >
                        {loading ? "Analyzing..." : "Start Analysis"}
                    </button>

                    {packets.length > 0 && <span className="text-sm text-green-400 ml-4 font-mono">{packets.length} Packets Loaded</span>}
                </div>
            </div>

            {/* Main Content Area */}
            {packets.length > 0 && (
                <div className="flex flex-1 gap-6 overflow-hidden min-h-0">
                    {/* Packet List */}
                    <div className="flex-1 glass-panel border border-gray-700/50 flex flex-col min-h-0">
                        <div className="p-3 border-b border-gray-700 bg-gray-900/50 font-mono text-xs text-gray-400 flex">
                            <div className="w-16">No.</div>
                            <div className="w-24">Time</div>
                            <div className="w-32">Source</div>
                            <div className="w-32">Dest</div>
                            <div className="w-20">Proto</div>
                            <div className="flex-1">Info</div>
                        </div>
                        <div className="flex-1 overflow-y-auto">
                            {packets.map((pkt) => (
                                <div
                                    key={pkt.id}
                                    onClick={() => setSelectedPacket(pkt)}
                                    className={`flex p-2 text-xs font-mono border-b border-gray-800 cursor-pointer hover:bg-white/5 transition-colors ${selectedPacket?.id === pkt.id ? 'bg-primary/20 text-white' : 'text-gray-300'}`}
                                >
                                    <div className="w-16">{pkt.id}</div>
                                    <div className="w-24">{pkt.time.toFixed(4)}</div>
                                    <div className="w-32 truncate">{pkt.src || '-'}</div>
                                    <div className="w-32 truncate">{pkt.dst || '-'}</div>
                                    <div className="w-20">{pkt.protocol_name || pkt.proto || '-'}</div>
                                    <div className="flex-1 truncate">{pkt.summary}</div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Packet Detailed View */}
                    <div className="w-1/3 flex flex-col gap-6 min-h-0">
                        {selectedPacket ? (
                            <>
                                <div className="glass-panel border border-gray-700/50 p-4 overflow-y-auto max-h-[50%]">
                                    <h3 className="text-sm font-bold text-primary mb-3 flex items-center"><FileSearch size={16} className="mr-2" /> Packet Details</h3>
                                    <div className="space-y-2 text-xs font-mono text-gray-300">
                                        <div><span className="text-gray-500">Frame:</span> {selectedPacket.id}</div>
                                        <div><span className="text-gray-500">Protocol:</span> {selectedPacket.protocol_name || selectedPacket.proto}</div>
                                        <div className="grid grid-cols-2 gap-2 mt-2">
                                            <div className="bg-black/30 p-2 rounded">
                                                <span className="block text-gray-500 mb-1">Source</span>
                                                {selectedPacket.src}:{selectedPacket.sport}
                                            </div>
                                            <div className="bg-black/30 p-2 rounded">
                                                <span className="block text-gray-500 mb-1">Destination</span>
                                                {selectedPacket.dst}:{selectedPacket.dport}
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="glass-panel border border-gray-700/50 p-4 flex-1 overflow-y-auto flex flex-col min-h-0">
                                    <h3 className="text-sm font-bold text-primary mb-3 flex items-center"><Code size={16} className="mr-2" /> Payload (Hex/ASCII)</h3>
                                    {selectedPacket.payload_hex ? (
                                        <div className="bg-black p-3 rounded font-mono text-[10px] text-gray-400 overflow-y-auto flex-1">
                                            <div className="grid grid-cols-[1fr_1fr] gap-4">
                                                <div>{selectedPacket.payload_hex.match(/.{1,2}/g)?.join(' ')}</div>
                                                <div className="border-l border-gray-700 pl-4">{selectedPacket.payload_ascii}</div>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="text-gray-500 text-xs italic text-center mt-10">No payload data available</div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="glass-panel border border-gray-700/50 flex items-center justify-center h-full text-gray-500">
                                Select a packet to view details
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
