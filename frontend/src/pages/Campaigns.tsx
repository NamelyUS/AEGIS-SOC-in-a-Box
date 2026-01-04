import { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Activity, Clock, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

interface Campaign {
    id: number;
    name: string;
    description: string;
    status: string;
    created_at: string;
}

export default function Campaigns() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchCampaigns();
    }, []);

    const fetchCampaigns = async () => {
        try {
            const res = await axios.get('/api/v1/visuals/campaigns');
            setCampaigns(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500 tracking-tight">Campaigns & Kill Chains</h1>
                    <p className="text-gray-400 mt-1">Visualize attack campaigns across the MITRE ATT&CK lifecycle.</p>
                </div>
                <button className="cyber-button-primary flex items-center">
                    <Target size={18} className="mr-2" />
                    New Campaign
                </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {campaigns.map(campaign => (
                    <div key={campaign.id} className="glass-panel p-6 border border-gray-700/50 hover:border-primary/50 transition-colors relative overflow-hidden group">
                        <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                            <Activity size={100} />
                        </div>
                        <div className="relative z-10">
                            <div className="flex justify-between items-start mb-4">
                                <h3 className="text-xl font-bold text-white">{campaign.name}</h3>
                                <div className={`px-2 py-1 rounded text-xs font-mono border ${campaign.status === 'ACTIVE' ? 'border-red-500 text-red-400 bg-red-500/10' : 'border-green-500 text-green-400 bg-green-500/10'}`}>
                                    {campaign.status}
                                </div>
                            </div>
                            <p className="text-gray-400 text-sm mb-6 h-12 overflow-hidden">{campaign.description || "No description provided."}</p>

                            {/* Mini Kill Chain Viz */}
                            <div className="space-y-2 mb-4">
                                <div className="text-xs text-gray-500 uppercase font-mono">Kill Chain Progress</div>
                                <div className="flex items-center space-x-1">
                                    {/* Mock Stages */}
                                    <div className="h-1 flex-1 bg-primary rounded-full"></div>
                                    <div className="h-1 flex-1 bg-primary rounded-full"></div>
                                    <div className="h-1 flex-1 bg-primary/30 rounded-full"></div>
                                    <div className="h-1 flex-1 bg-gray-700 rounded-full"></div>
                                    <div className="h-1 flex-1 bg-gray-700 rounded-full"></div>
                                </div>
                            </div>

                            <div className="flex justify-between items-center text-xs text-gray-500 font-mono">
                                <div className="flex items-center">
                                    <Clock size={12} className="mr-1" />
                                    {format(new Date(campaign.created_at), 'MMM d, HH:mm')}
                                </div>
                                <button className="text-primary hover:text-white flex items-center transition-colors">
                                    View Details <ArrowRight size={12} className="ml-1" />
                                </button>
                            </div>
                        </div>
                    </div>
                ))}

                {/* Create New Placeholder */}
                <div className="glass-panel border border-gray-700/50 border-dashed flex items-center justify-center p-6 cursor-pointer hover:bg-gray-800/50 transition-colors group">
                    <div className="text-center">
                        <div className="w-16 h-16 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                            <Plus size={32} className="text-gray-500 group-hover:text-primary transition-colors" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-300">Create Campaign</h3>
                    </div>
                </div>
            </div>
        </div>
    );
}

import { Plus } from 'lucide-react';
