import { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { LayoutDashboard, Globe, FileText, Settings, Share2, AlertOctagon, Shield, Target, LogOut, Activity, FileSearch } from 'lucide-react';
import { cn } from "../lib/utils";
import { useTheme } from "../contexts/ThemeContext";

export default function Layout() {
    const { theme, toggleTheme } = useTheme();
    const [isOpen, setIsOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const navItems = [
        { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
        { name: "Network Ops", path: "/network", icon: Globe },
        { name: "Topology", path: "/topology", icon: Share2 },
        { name: "Incidents", path: "/incidents", icon: AlertOctagon },
        { name: "Campaigns", path: "/campaigns", icon: Activity },
        { name: "Threat Intel", path: "/threat-intel", icon: Shield },
        { name: "Detection Rules", path: "/rules", icon: Target },
        { name: "Forensics", path: "/forensics", icon: FileSearch },
        { name: "Log Explorer", path: "/logs", icon: FileText },
        { name: "Settings", path: "/settings", icon: Settings },
    ];

    const handleLogout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('org_id');
        navigate('/login');
    };

    return (
        <div className="flex h-screen bg-background text-gray-100 overflow-hidden font-sans">
            {/* Mobile Sidebar Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 md:hidden"
                    onClick={() => setIsOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={cn(
                "fixed md:relative inset-y-0 left-0 w-64 bg-surface border-r border-gray-800 flex flex-col cyber-border border-l-0 border-y-0 z-50 transition-transform duration-300 ease-in-out md:translate-x-0",
                isOpen ? "translate-x-0" : "-translate-x-full"
            )}>
                <div className="p-6 border-b border-gray-800 relative overflow-hidden group">
                    {/* decorative scan line */}
                    <div className="absolute top-0 left-[-100%] w-full h-[2px] bg-primary/50 group-hover:animate-scan-line"></div>

                    <h1 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-primary to-purple-500 tracking-wider">
                        AEGIS<span className="text-white text-sm block font-normal tracking-widest opacity-70">SOC TERMINAL</span>
                    </h1>
                    <div className="app-status mt-2 flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
                        <span className="text-xs text-green-500 font-mono">SYSTEM ONLINE</span>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto py-4">
                    <ul className="space-y-1 px-3">
                        {navItems.map((item) => {
                            const Icon = item.icon;
                            const isActive = location.pathname === item.path;
                            return (
                                <li key={item.path}>
                                    <Link
                                        to={item.path}
                                        onClick={() => setIsOpen(false)}
                                        className={cn(
                                            "flex items-center px-4 py-3 text-sm font-medium rounded-md transition-all duration-200 group relative overflow-hidden",
                                            isActive
                                                ? "bg-primary/10 text-primary border border-primary/20 shadow-[0_0_10px_rgba(0,255,157,0.1)]"
                                                : "text-gray-400 hover:bg-white/5 hover:text-white hover:pl-5"
                                        )}
                                    >
                                        <div className={cn("absolute left-0 w-1 h-full bg-primary transition-all duration-300", isActive ? "opacity-100" : "opacity-0")}></div>
                                        <Icon className={cn("mr-3 h-5 w-5 transition-transform group-hover:scale-110", isActive && "animate-pulse-slow")} />
                                        {item.name}
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <div className="p-4 border-t border-gray-800">
                    <button
                        onClick={handleLogout}
                        className="flex items-center w-full px-4 py-3 text-sm font-medium text-red-400 hover:bg-red-500/10 hover:text-red-300 rounded-md transition-colors"
                    >
                        <LogOut className="mr-3 h-5 w-5" />
                        Disconnect Session
                    </button>
                    <div className="mt-4 flex items-center justify-between text-xs text-gray-500 px-2 font-mono">
                        <span>v2.4.0</span>
                        <span>SECURE</span>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto relative w-full">
                {/* Mobile Header */}
                <header className="md:hidden bg-surface border-b border-gray-800 p-4 flex items-center justify-between sticky top-0 z-30">
                    <h1 className="text-lg font-bold text-primary">AEGIS SOC</h1>
                    <button onClick={() => setIsOpen(!isOpen)} className="text-gray-400 hover:text-white">
                        {/* Hamburger Icon */}
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" />
                        </svg>
                    </button>
                </header>

                <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
