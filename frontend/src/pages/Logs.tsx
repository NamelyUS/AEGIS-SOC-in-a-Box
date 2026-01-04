import { useState, useEffect } from 'react';
import axios from 'axios';
import { Search, RefreshCw } from 'lucide-react';
import { format } from 'date-fns';
import { useSearchParams } from 'react-router-dom';

interface Log {
    id: number;
    timestamp: string;
    source: string;
    host: string;
    message: string;
}

export default function Logs() {
    const [searchParams] = useSearchParams();
    const [logs, setLogs] = useState<Log[]>([]);
    const [query, setQuery] = useState(searchParams.get("query") || "");
    const [hostFilter, setHostFilter] = useState(searchParams.get("host") || "");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const [totalLogs, setTotalLogs] = useState(0);

    const fetchLogs = async () => {
        try {
            const params: any = {
                limit: pageSize,
                offset: (currentPage - 1) * pageSize
            };
            if (query) params.query = query;
            if (hostFilter) params.host = hostFilter;

            const res = await axios.get('/api/v1/logs', { params });
            // API now returns { items: Log[], total: number }
            if (res.data.items) {
                setLogs(res.data.items);
                setTotalLogs(res.data.total);
            } else {
                // Fallback for backward compatibility or error
                setLogs(res.data);
            }
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        // Update state if URL params change (e.g. navigation from Network page)
        const q = searchParams.get("query");
        const h = searchParams.get("host");
        if (q) setQuery(q);
        if (h) setHostFilter(h);
    }, [searchParams]);

    useEffect(() => {
        setCurrentPage(1); // Reset to page 1 when filters change
    }, [query, hostFilter]);

    useEffect(() => {
        fetchLogs();
    }, [query, hostFilter, currentPage, pageSize]);

    const totalPages = Math.ceil(totalLogs / pageSize);
    const startIndex = (currentPage - 1) * pageSize + 1;
    const endIndex = Math.min(currentPage * pageSize, totalLogs);

    return (
        <div className="space-y-4">
            {/* Search Bar */}
            <div className="bg-surface p-4 rounded-lg border border-gray-700 flex flex-col md:flex-row gap-4 items-stretch md:items-center">
                <div className="flex-1 relative">
                    <Search className="absolute left-3 top-2.5 text-gray-500" size={18} />
                    <input
                        type="text"
                        placeholder="Search logs..."
                        className="w-full bg-background border border-gray-600 rounded pl-10 pr-4 py-2 text-white focus:outline-none focus:border-primary"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && fetchLogs()}
                    />
                </div>
                <div className="w-full md:w-48">
                    <input
                        type="text"
                        placeholder="Filter by Host..."
                        className="w-full bg-background border border-gray-600 rounded px-4 py-2 text-white focus:outline-none focus:border-primary"
                        value={hostFilter}
                        onChange={e => setHostFilter(e.target.value)}
                    />
                </div>
                <button
                    onClick={fetchLogs}
                    className="px-4 py-2 bg-primary hover:bg-blue-600 text-white rounded flex items-center justify-center"
                >
                    <RefreshCw size={18} className="mr-2" />
                    Refresh
                </button>
            </div>

            {/* Table */}
            <div className="bg-surface rounded-lg border border-gray-700 overflow-hidden overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead className="bg-gray-800 text-gray-400 font-medium">
                        <tr>
                            <th className="px-6 py-3">Timestamp</th>
                            <th className="px-6 py-3">Source</th>
                            <th className="px-6 py-3">Host</th>
                            <th className="px-6 py-3">Message</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                        {logs.map(log => (
                            <tr key={log.id} className="hover:bg-gray-700/30 font-mono">
                                <td className="px-6 py-3 text-gray-400 whitespace-nowrap">
                                    {format(new Date(log.timestamp), 'yyyy-MM-dd HH:mm:ss')}
                                </td>
                                <td className="px-6 py-3 text-blue-400">{log.source}</td>
                                <td className="px-6 py-3 text-purple-400">{log.host}</td>
                                <td className="px-6 py-3 text-gray-300 break-all">{log.message}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {logs.length === 0 && (
                    <div className="p-8 text-center text-gray-500">No logs found matching your query.</div>
                )}
            </div>

            {/* Pagination Controls */}
            {logs.length > 0 && (
                <div className="bg-surface p-4 rounded-lg border border-gray-700 flex flex-col md:flex-row items-center justify-between gap-4">
                    <div className="flex flex-col sm:flex-row items-center space-y-2 sm:space-y-0 sm:space-x-4 text-sm text-gray-400">
                        <span>Showing {startIndex}-{endIndex} of {totalLogs}+ logs</span>
                        <div className="flex items-center space-x-2">
                            <label className="text-gray-500">Per page:</label>
                            <select
                                value={pageSize}
                                onChange={(e) => {
                                    setPageSize(Number(e.target.value));
                                    setCurrentPage(1);
                                }}
                                className="bg-background border border-gray-600 rounded px-3 py-1 text-white focus:outline-none focus:border-primary"
                            >
                                <option value="25">25</option>
                                <option value="50">50</option>
                                <option value="100">100</option>
                                <option value="200">200</option>
                            </select>
                        </div>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button
                            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                            disabled={currentPage === 1}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            Previous
                        </button>
                        <span className="text-sm text-gray-400">Page {currentPage}</span>
                        <button
                            onClick={() => setCurrentPage(p => p + 1)}
                            disabled={logs.length < pageSize}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            Next
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
