import { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

export default function Settings() {
    const { theme, toggleTheme } = useTheme();
    const [settings, setSettings] = useState({
        dashboardRefreshInterval: 5000,
        networkPollInterval: 2000,
        logsPerPage: 50,
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'llama3.2-vision',
    });

    // Load settings from localStorage on mount
    useEffect(() => {
        const saved = localStorage.getItem('aegis-settings');
        if (saved) {
            try {
                const parsedSettings = JSON.parse(saved);
                setSettings(prev => ({ ...prev, ...parsedSettings }));
            } catch (e) {
                console.error('Failed to parse saved settings', e);
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleSave = () => {
        localStorage.setItem('aegis-settings', JSON.stringify(settings));
        alert('Settings saved successfully!');
    };

    const handleChange = (key: string, value: any) => {
        setSettings(prev => ({ ...prev, [key]: value }));
    };

    return (
        <div className="max-w-4xl space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                    <SettingsIcon className="w-8 h-8 text-primary" />
                    <h1 className="text-3xl font-bold text-white">Settings</h1>
                </div>
                <button
                    onClick={handleSave}
                    className="flex items-center px-4 py-2 bg-primary hover:bg-primary/80 text-black font-bold rounded transition-colors"
                >
                    <Save size={18} className="mr-2" />
                    Save Settings
                </button>
            </div>

            {/* Theme Section */}
            <div className="bg-surface border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4">Appearance</h2>
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <label className="text-gray-300 font-medium">Theme</label>
                            <p className="text-sm text-gray-500">Choose your preferred color scheme</p>
                        </div>
                        <button
                            onClick={toggleTheme}
                            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded transition-colors"
                        >
                            Current: {theme === 'dark' ? 'Dark' : 'Light'}
                        </button>
                    </div>
                </div>
            </div>

            {/* Refresh Intervals Section */}
            <div className="bg-surface border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4">Refresh Intervals</h2>
                <div className="space-y-4">
                    <div>
                        <label className="text-gray-300 font-medium block mb-2">
                            Dashboard Refresh (ms)
                        </label>
                        <input
                            type="number"
                            value={settings.dashboardRefreshInterval}
                            onChange={e => handleChange('dashboardRefreshInterval', Number(e.target.value))}
                            className="w-full px-4 py-2 bg-background border border-gray-600 rounded text-white focus:outline-none focus:border-primary"
                            min="1000"
                            step="1000"
                        />
                        <p className="text-xs text-gray-500 mt-1">How often dashboard metrics refresh (default: 5000ms)</p>
                    </div>
                    <div>
                        <label className="text-gray-300 font-medium block mb-2">
                            Network Polling Interval (ms)
                        </label>
                        <input
                            type="number"
                            value={settings.networkPollInterval}
                            onChange={e => handleChange('networkPollInterval', Number(e.target.value))}
                            className="w-full px-4 py-2 bg-background border border-gray-600 rounded text-white focus:outline-none focus:border-primary"
                            min="500"
                            step="500"
                        />
                        <p className="text-xs text-gray-500 mt-1">How often network traffic updates (default: 2000ms)</p>
                    </div>
                </div>
            </div>

            {/* Display Preferences */}
            <div className="bg-surface border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4">Display Preferences</h2>
                <div className="space-y-4">
                    <div>
                        <label className="text-gray-300 font-medium block mb-2">
                            Logs Per Page
                        </label>
                        <select
                            value={settings.logsPerPage}
                            onChange={e => handleChange('logsPerPage', Number(e.target.value))}
                            className="w-full px-4 py-2 bg-background border border-gray-600 rounded text-white focus:outline-none focus:border-primary"
                        >
                            <option value="25">25</option>
                            <option value="50">50</option>
                            <option value="100">100</option>
                            <option value="200">200</option>
                        </select>
                        <p className="text-xs text-gray-500 mt-1">Default number of logs to display per page</p>
                    </div>
                </div>
            </div>

            {/* LLM Configuration */}
            <div className="bg-surface border border-gray-700 rounded-lg p-6">
                <h2 className="text-xl font-bold text-white mb-4">LLM Configuration</h2>
                <div className="space-y-4">
                    <div>
                        <label className="text-gray-300 font-medium block mb-2">
                            Ollama Server URL
                        </label>
                        <input
                            type="text"
                            value={settings.ollamaUrl}
                            onChange={e => handleChange('ollamaUrl', e.target.value)}
                            className="w-full px-4 py-2 bg-background border border-gray-600 rounded text-white focus:outline-none focus:border-primary font-mono"
                            placeholder="http://localhost:11434"
                        />
                        <p className="text-xs text-gray-500 mt-1">URL of your Ollama server for AI analysis</p>
                    </div>
                    <div>
                        <label className="text-gray-300 font-medium block mb-2">
                            Model Name
                        </label>
                        <input
                            type="text"
                            value={settings.ollamaModel}
                            onChange={e => handleChange('ollamaModel', e.target.value)}
                            className="w-full px-4 py-2 bg-background border border-gray-600 rounded text-white focus:outline-none focus:border-primary font-mono"
                            placeholder="llama3.2-vision"
                        />
                        <p className="text-xs text-gray-500 mt-1">Ollama model to use for incident analysis</p>
                    </div>
                </div>
            </div>

            {/* Info Section */}
            <div className="bg-purple-900/10 border border-purple-500/30 rounded-lg p-4">
                <p className="text-sm text-gray-400">
                    <strong className="text-purple-400">Note:</strong> Settings are saved to your browser's local storage.
                    Some settings (like polling intervals) require refreshing the page to take effect.
                </p>
            </div>
        </div>
    );
}
