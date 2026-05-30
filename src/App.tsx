import React, { useState, useEffect } from "react";
import { User } from "./types";
import { API, AuthState } from "./lib/api";
import LoginScreen from "./components/LoginScreen";
import AdminDashboard from "./components/AdminDashboard";
import DoctorDashboard from "./components/DoctorDashboard";
import PatientDashboard from "./components/PatientDashboard";
import { Activity } from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    verifyActiveSession();
  }, []);

  const verifyActiveSession = async () => {
    try {
      const token = AuthState.getToken();
      if (token) {
        const data = await API.getMe();
        setUser(data.user);
      }
    } catch (err) {
      console.warn("Active login session expired or is invalid:", err);
      // Clean invalid cache
      AuthState.clear();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = (authenticatedUser: User) => {
    setUser(authenticatedUser);
  };

  const handleLogout = () => {
    AuthState.clear();
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-100 font-sans select-none">
        <div className="bg-emerald-600 p-4 rounded-3xl shadow-emerald-500/20 shadow-xl border border-emerald-500 flex items-center justify-center animate-bounce mb-4">
          <Activity className="h-10 w-10 text-white animate-pulse" />
        </div>
        <p className="text-sm font-semibold tracking-wide text-slate-300">Synchronizing Rosters...</p>
        <p className="text-xs text-slate-500 mt-1">Establishing secure connection to Hale Healthcare Network</p>
      </div>
    );
  }

  if (!user) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  // Role Routing layout switcher
  switch (user.role) {
    case "admin":
      return <AdminDashboard user={user} onLogout={handleLogout} />;
    case "doctor":
      return <DoctorDashboard user={user} onLogout={handleLogout} />;
    case "patient":
      return <PatientDashboard user={user} onLogout={handleLogout} />;
    default:
      return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }
}
