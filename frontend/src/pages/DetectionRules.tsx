import { useState, useEffect } from 'react';
import axios from 'axios';
import { Target, Plus, Trash2, Play, Zap, ToggleRight, ToggleLeft } from 'lucide-react';
import { format } from 'date-fns';

interface ResponseAction {
    id: number;
    name: string;
    type: string;
    target: string;
    is_active: boolean;
}

interface DetectionRule {
    id: number;
    name: string;
    description: string;
    severity: string;
    logic: string;
    action_id: number | null;
    enabled: boolean;
    created_at: string;
}

export default function DetectionRules() {
    const [rules, setRules] = useState<DetectionRule[]>([]);
    const [actions, setActions] = useState<ResponseAction[]>([]);
    const [newRule, setNewRule] = useState({
        name: '',
        severity: 'MEDIUM',
        field: 'message',
        operator: 'contains',
        value: '',
        action_id: ''
    });
    const [testMatches, setTestMatches] = useState<any[]>([]);
    const [testing, setTesting] = useState(false);

    useEffect(() => {
        fetchRules();
        fetchActions();
    }, []);

    const fetchRules = async () => {
        try { const res = await axios.get('/api/v1/rules'); setRules(res.data); } catch (e) { console.error(e); }
    };

    const fetchActions = async () => {
        try { const res = await axios.get('/api/v1/rules/actions'); setActions(res.data); } catch (e) { console.error(e); }
    };

    const handleCreateRule = async () => {
        try {
            const logic = JSON.stringify({
                field: newRule.field,
                operator: newRule.operator,
                value: newRule.value
            });

            await axios.post('/api/v1/rules', {
                name: newRule.name,
                severity: newRule.severity,
                logic: logic,
                action_id: newRule.action_id || null,
                enabled: true
            });
            fetchRules();
            setNewRule({ ...newRule, name: '', value: '' });
        } catch (e) { alert("Failed to create rule"); }
    };

    const handleDeleteRule = async (id: number) => {
        if (!confirm("Delete Rule?")) return;
        try { await axios.delete(`/api/v1/rules/${id}`); fetchRules(); } catch (e) { console.error(e); }
    };

    const toggleRule = async (rule: DetectionRule) => {
        try {
            await axios.patch(`/api/v1/rules/${rule.id}`, { enabled: !rule.enabled });
            fetchRules();
        } catch (e) { console.error(e); }
    };

    const handleTestRule = async () => {
        setTesting(true);
        try {
            const logic = {
                field: newRule.field,
                operator: newRule.operator,
                value: newRule.value
            };
            const res = await axios.post('/api/v1/rules/test', logic);
            setTestMatches(res.data.matches);
        } catch (e) { alert("Test failed"); } finally { setTesting(false); }
    };

    // We'll auto-create a default action if none exist for demo purposes
    useEffect(() => {
        if (actions.length === 0 && !rules.length) {
            // Check if backend has any, if completely empty maybe suggest or create
            // For now just let user creating actions be out of scope or manual via API?
            // Let's add a quick button to create a mock Email action for testing
        }
    }, [actions]);

    const addMockAction = async () => {
        try {
            await axios.post('/api/v1/rules/actions', {
                name: "Notify SOC Team",
                type: "EMAIL",
                target: "soc@example.com",
                is_active: true
            });
            fetchActions();
        } catch (e) { }
    };

    return (
        <div className="space-y-6">
            <h2 className="text-2xl font-bold text-gray-100 flex items-center">
                <Target className="mr-3 text-purple-500" /> Detection Rules
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Rule Builder */}
                <div className="md:col-span-2 bg-surface p-6 rounded-lg border border-gray-700">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                        <Plus className="mr-2 text-primary" /> Rule Builder
                    </h3>

                    <div className="space-y-4">
                        <div className="flex gap-4">
                            <input
                                type="text" placeholder="Rule Name"
                                className="flex-1 bg-gray-900 border border-gray-700 rounded px-4 py-2 text-white"
                                value={newRule.name} onChange={e => setNewRule({ ...newRule, name: e.target.value })}
                            />
                            <select
                                className="bg-gray-900 border border-gray-700 rounded px-4 py-2 text-white"
                                value={newRule.severity} onChange={e => setNewRule({ ...newRule, severity: e.target.value })}
                            >
                                <option value="INFO">INFO</option>
                                <option value="LOW">LOW</option>
                                <option value="MEDIUM">MEDIUM</option>
                                <option value="HIGH">HIGH</option>
                                <option value="CRITICAL">CRITICAL</option>
                            </select>
                        </div>

                        <div className="bg-gray-900 p-4 rounded border border-gray-800 flex items-center gap-2">
                            <span className="text-purple-400 font-mono font-bold">IF</span>
                            <select
                                className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-sm"
                                value={newRule.field} onChange={e => setNewRule({ ...newRule, field: e.target.value })}
                            >
                                <option value="message">message</option>
                                <option value="host">host</option>
                                <option value="source">source</option>
                            </select>
                            <select
                                className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-sm"
                                value={newRule.operator} onChange={e => setNewRule({ ...newRule, operator: e.target.value })}
                            >
                                <option value="contains">contains</option>
                                <option value="equals">equals</option>
                                <option value="starts_with">starts_with</option>
                            </select>
                            <input
                                type="text" placeholder="value"
                                className="flex-1 bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-sm"
                                value={newRule.value} onChange={e => setNewRule({ ...newRule, value: e.target.value })}
                            />
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex-1">
                                <label className="text-xs text-gray-400 block mb-1">Trigger Action</label>
                                <select
                                    className="w-full bg-gray-900 border border-gray-700 rounded px-4 py-2 text-white"
                                    value={newRule.action_id} onChange={e => setNewRule({ ...newRule, action_id: e.target.value })}
                                >
                                    <option value="">No Action (Log Only)</option>
                                    {actions.map(a => <option key={a.id} value={a.id}>{a.name} ({a.type})</option>)}
                                </select>
                            </div>
                            {actions.length === 0 && (
                                <button onClick={addMockAction} className="text-xs text-blue-400 hover:text-blue-300 mt-5 underline">
                                    Create Default Action
                                </button>
                            )}
                        </div>

                        <div className="flex gap-4 pt-2">
                            <button
                                onClick={handleCreateRule} disabled={!newRule.name || !newRule.value}
                                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 rounded disabled:opacity-50"
                            >
                                Create Rule
                            </button>
                            <button
                                onClick={handleTestRule} disabled={!newRule.value}
                                className="px-6 bg-gray-700 hover:bg-gray-600 text-white font-bold py-2 rounded flex items-center"
                            >
                                <Play size={16} className="mr-2" /> Test Logic
                            </button>
                        </div>
                    </div>
                </div>

                {/* Sandbox Results */}
                <div className="bg-surface p-6 rounded-lg border border-gray-700 overflow-hidden flex flex-col h-full">
                    <h3 className="text-lg font-semibold text-white mb-4 flex items-center">
                        <Zap className="mr-2 text-yellow-500" /> Test Results
                    </h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar bg-gray-900 rounded p-4 border border-gray-800 text-sm">
                        {testing ? (
                            <div className="text-gray-500 text-center animate-pulse">Running against historical logs...</div>
                        ) : testMatches.length > 0 ? (
                            <div className="space-y-3">
                                <div className="text-xs text-gray-400">{testMatches.length} Matches Found (Showing 50)</div>
                                {testMatches.map((m, i) => (
                                    <div key={i} className="border-b border-gray-800 pb-2 last:border-0">
                                        <div className="flex justify-between text-xs text-gray-500">
                                            <span>{format(new Date(m.timestamp), 'HH:mm:ss')}</span>
                                            <span>{m.host}</span>
                                        </div>
                                        <div className="text-gray-300 truncate mt-1">{m.message}</div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-gray-600 text-center py-10">
                                Use "Test Logic" to verify your rule against recent logs before creating it.
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Rules List */}
            <div className="bg-surface rounded-lg border border-gray-700 overflow-hidden">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h3 className="font-semibold text-gray-200">Active Detection Rules</h3>
                    <span className="text-xs text-gray-500">{rules.length} Rules</span>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-800 text-gray-400 font-medium">
                            <tr>
                                <th className="px-6 py-3">Status</th>
                                <th className="px-6 py-3">Severity</th>
                                <th className="px-6 py-3">Name</th>
                                <th className="px-6 py-3">Logic</th>
                                <th className="px-6 py-3">Action</th>
                                <th className="px-6 py-3"></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-700">
                            {rules.map(rule => (
                                <tr key={rule.id} className="hover:bg-gray-700/30">
                                    <td className="px-6 py-3">
                                        <button onClick={() => toggleRule(rule)} className={`${rule.enabled ? 'text-green-400' : 'text-gray-600'}`}>
                                            {rule.enabled ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                                        </button>
                                    </td>
                                    <td className="px-6 py-3">
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${rule.severity === 'CRITICAL' ? 'bg-red-500/20 text-red-500' :
                                            rule.severity === 'HIGH' ? 'bg-orange-500/20 text-orange-400' :
                                                rule.severity === 'MEDIUM' ? 'bg-yellow-500/20 text-yellow-500' :
                                                    'bg-blue-500/20 text-blue-400'
                                            }`}>
                                            {rule.severity}
                                        </span>
                                    </td>
                                    <td className="px-6 py-3 font-medium text-white">{rule.name}</td>
                                    <td className="px-6 py-3 text-gray-400 font-mono text-xs max-w-xs truncate">{rule.logic}</td>
                                    <td className="px-6 py-3 text-gray-400">
                                        {actions.find(a => a.id === rule.action_id)?.name || <span className="text-gray-600 italic">None</span>}
                                    </td>
                                    <td className="px-6 py-3 text-right">
                                        <button onClick={() => handleDeleteRule(rule.id)} className="text-gray-500 hover:text-red-500">
                                            <Trash2 size={16} />
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
