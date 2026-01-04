import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Incidents from './pages/Incidents';
import Logs from './pages/Logs';
import Network from './pages/Network';
import Topology from './pages/Topology';
import Settings from './pages/Settings';
import ThreatIntel from './pages/ThreatIntel';
import DetectionRules from './pages/DetectionRules';
import Login from './pages/Login';
import Campaigns from './pages/Campaigns';
import Forensics from './pages/Forensics';

// Protected Route Component
const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

function AppContent() {
  const navigate = useNavigate();

  useEffect(() => {
    // Axios Interceptor
    const interceptor = axios.interceptors.request.use(config => {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Response interceptor
    const responseInterceptor = axios.interceptors.response.use(
      response => response,
      error => {
        if (error.response && error.response.status === 401) {
          localStorage.removeItem('token');
          navigate('/login');
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(interceptor);
      axios.interceptors.response.eject(responseInterceptor);
    };
  }, [navigate]);

  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route path="/" element={
        <ProtectedRoute>
          <Layout />
        </ProtectedRoute>
      }>
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="logs" element={<Logs />} />
        <Route path="network" element={<Network />} />
        <Route path="incidents" element={<Incidents />} />
        <Route path="settings" element={<Settings />} />
        <Route path="topology" element={<Topology />} />
        <Route path="threat-intel" element={<ThreatIntel />} />
        <Route path="rules" element={<DetectionRules />} />
        <Route path="campaigns" element={<Campaigns />} />
        <Route path="forensics" element={<Forensics />} />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
