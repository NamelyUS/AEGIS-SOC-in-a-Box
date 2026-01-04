import { useState, useRef, useCallback } from 'react';
import ForceGraph2D, { type ForceGraphMethods } from 'react-force-graph-2d';
import axios from 'axios';
import { Share2, RefreshCw } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Topology() {
    const [graphData, setGraphData] = useState({ nodes: [], links: [] });
    const [loading, setLoading] = useState(false);
    const fgRef = useRef<ForceGraphMethods | undefined>(undefined);

    const scanNetwork = async () => {
        setLoading(true);
        try {
            const res = await axios.get('/api/v1/network/topology');
            setGraphData(res.data);
            if (fgRef.current) {
                fgRef.current.d3Force('charge')?.strength(-300);
                fgRef.current.zoomToFit(400);
            }
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleNodeClick = useCallback((node: any) => {
        if (fgRef.current) {
            fgRef.current.centerAt(node.x, node.y, 1000);
            fgRef.current.zoom(8, 2000);
        }
    }, []);

    return (
        <div className="h-[calc(100vh-6rem)] flex flex-col space-y-4">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-primary tracking-tight flex items-center">
                    <Share2 className="mr-3" /> NETWORK TOPOLOGY
                </h2>
                <button
                    onClick={scanNetwork}
                    disabled={loading}
                    className={cn(
                        "px-4 py-2 bg-primary hover:bg-blue-600 text-white rounded flex items-center transition-all",
                        loading && "opacity-50 cursor-not-allowed"
                    )}
                >
                    <RefreshCw size={18} className={cn("mr-2", loading && "animate-spin")} />
                    {loading ? "Scanning Subnet..." : "Scan Network"}
                </button>
            </div>

            <div className="flex-1 bg-surface border border-gray-700 rounded-lg overflow-hidden relative">
                {graphData.nodes.length === 0 && !loading && (
                    <div className="absolute inset-0 flex items-center justify-center text-gray-500 z-10 pointer-events-none">
                        <p>Click "Scan Network" to visualize local topology</p>
                    </div>
                )}

                <ForceGraph2D
                    ref={fgRef}
                    graphData={graphData}
                    nodeLabel="label"
                    nodeColor={(node: any) => node.group === 'router' ? '#f43f5e' : '#6366f1'}
                    nodeRelSize={6}
                    linkColor={() => 'rgba(255,255,255,0.2)'}
                    backgroundColor="#0a0a0c"
                    onNodeClick={handleNodeClick}
                    cooldownTicks={100}
                    onEngineStop={() => fgRef.current?.zoomToFit(400)}
                />
            </div>
        </div>
    );
}
