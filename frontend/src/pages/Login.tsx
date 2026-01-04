import { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock, User, AlertCircle } from 'lucide-react';

export default function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const navigate = useNavigate();

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        try {
            // Use URLSearchParams to send application/x-www-form-urlencoded
            const params = new URLSearchParams();
            params.append('username', username);
            params.append('password', password);

            const res = await axios.post('/auth/login', params, {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
            const { access_token, role, org_id } = res.data;

            localStorage.setItem('token', access_token);
            localStorage.setItem('role', role);
            localStorage.setItem('org_id', org_id);
            localStorage.setItem('username', username);

            // Configure axios default header
            axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;

            navigate('/dashboard');
        } catch (err: any) {
            console.error(err);
            if (err.response && err.response.data && err.response.data.detail) {
                setError(err.response.data.detail);
            } else {
                setError("Login failed. Check console for details.");
            }
        }
    };

    return (
        <div className="min-h-screen bg-background flex items-center justify-center p-4">
            <div className="bg-surface p-8 rounded-lg border border-gray-700 w-full max-w-md shadow-2xl relative overflow-hidden">
                <div className="cyber-border absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary to-purple-600"></div>

                <div className="text-center mb-8">
                    <div className="flex justify-center mb-4">
                        <div className="w-16 h-16 bg-gray-900 rounded-full flex items-center justify-center border border-primary/50 shadow-[0_0_15px_rgba(0,255,157,0.3)]">
                            <Shield size={32} className="text-primary" />
                        </div>
                    </div>
                    <h1 className="text-3xl font-bold text-white tracking-widest">SOC IN A BOX</h1>
                    <p className="text-gray-400 mt-2 text-sm">SECURE ACCESS TERMINAL</p>
                </div>

                {error && (
                    <div className="bg-red-900/20 border border-red-500/50 text-red-200 px-4 py-3 rounded mb-6 flex items-center text-sm">
                        <AlertCircle size={16} className="mr-2" />
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="space-y-6">
                    <div>
                        <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Operator ID</label>
                        <div className="relative">
                            <User className="absolute left-3 top-3 text-gray-500" size={18} />
                            <input
                                type="text"
                                className="w-full bg-gray-900/50 border border-gray-700 rounded pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                                placeholder="username"
                                value={username}
                                onChange={e => setUsername(e.target.value)}
                            />
                        </div>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Passcode</label>
                        <div className="relative">
                            <Lock className="absolute left-3 top-3 text-gray-500" size={18} />
                            <input
                                type="password"
                                className="w-full bg-gray-900/50 border border-gray-700 rounded pl-10 pr-4 py-2.5 text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-colors"
                                placeholder="••••••••"
                                value={password}
                                onChange={e => setPassword(e.target.value)}
                            />
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="w-full bg-primary hover:bg-primary/90 text-background font-bold py-3 rounded transition-all transform active:scale-95 shadow-[0_0_15px_rgba(0,255,157,0.4)]"
                    >
                        INITIALIZE SESSION
                    </button>
                </form>

                <div className="mt-8 text-center text-xs text-gray-600 font-mono">
                    System Version 2.4.0 // Restricted Access
                </div>
            </div>
        </div>
    );
}
