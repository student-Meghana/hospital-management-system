import React, { useState } from "react";
import { API } from "../lib/api";
import { User, Activity, Mail, Lock, UserPlus, LogIn, Phone, ShieldCheck, Stethoscope } from "lucide-react";

interface LoginScreenProps {
  onLoginSuccess: (user: any) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [isRegistering, setIsRegistering] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Quick credentials fill helper
  const handleQuickFill = (mail: string, pass: string) => {
    setEmail(mail);
    setPassword(pass);
    setIsRegistering(false);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (isRegistering) {
        if (!name || !email || !password) {
          throw new Error("Please fill in all mandatory fields.");
        }
        const res = await API.register(name, email, password, phone, "patient");
        onLoginSuccess(res.user);
      } else {
        if (!email || !password) {
          throw new Error("Both email and password are required.");
        }
        const res = await API.login(email, password);
        onLoginSuccess(res.user);
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-200 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="bg-blue-600 p-3 rounded-2xl shadow-blue-500/20 shadow-xl text-white">
            <Activity className="h-10 w-10 animate-pulse" />
          </div>
        </div>
        <h2 className="mt-6 text-center text-3xl font-extrabold text-white tracking-tight">
          Hale Healthcare
        </h2>
        <p className="mt-2 text-center text-sm text-slate-400">
          Professional Clinical & Resource Operations Portal
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#0a0f1d] py-8 px-4 shadow-2xl shadow-slate-950/60 border border-slate-800/80 rounded-2xl sm:px-10">
          {/* Tabs */}
          <div className="flex border-b border-slate-800 mb-6 font-semibold">
            <button
              id="login-tab-btn"
              onClick={() => {
                setIsRegistering(false);
                setError("");
              }}
              className={`w-1/2 pb-4 text-center text-sm font-semibold border-b-2 transition-all ${
                !isRegistering
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-300"
              }`}
            >
              Sign In
            </button>
            <button
              id="register-tab-btn"
              onClick={() => {
                setIsRegistering(true);
                setError("");
              }}
              className={`w-1/2 pb-4 text-center text-sm font-semibold border-b-2 transition-all ${
                isRegistering
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-slate-500 hover:text-slate-300"
              }`}
            >
              Patient Register
            </button>
          </div>

          {error && (
            <div id="auth-error-alert" className="mb-4 bg-red-950/65 text-red-300 text-sm p-3 rounded-xl border border-red-900/50">
              {error}
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            {isRegistering && (
              <div>
                <label className="block text-sm font-medium text-slate-300">Full Name *</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-slate-500" />
                  </div>
                  <input
                    id="register-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your first and last name"
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300">Email Address *</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 text-sm"
                />
              </div>
            </div>

            {isRegistering && (
              <div>
                <label className="block text-sm font-medium text-slate-300">Phone Number</label>
                <div className="mt-1 relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Phone className="h-5 w-5 text-slate-500" />
                  </div>
                  <input
                    id="register-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 000-0000"
                    className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 text-sm"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-300">Password *</label>
              <div className="mt-1 relative rounded-md shadow-sm">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-500" />
                </div>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500 text-sm"
                />
              </div>
            </div>

            <button
              id="auth-submit-btn"
              type="submit"
              disabled={loading}
              className="w-full flex justify-center py-2.5 px-4 border border-transparent rounded-xl shadow-md text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isRegistering ? (
                <span className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4" /> Create Account
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <LogIn className="h-4 w-4" /> Sign In
                </span>
              )}
            </button>
          </form>

          {/* Quick login guidelines */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 block mb-3">
              Testing & Demo Access (Click to autofill)
            </span>
            <div className="space-y-2">
              <button
                id="autofill-admin-btn"
                type="button"
                onClick={() => handleQuickFill("admin@hospital.com", "Admin123")}
                className="w-full text-left bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 p-2.5 rounded-xl flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2 text-slate-300 font-medium">
                  <ShieldCheck className="h-4 w-4 text-blue-500" />
                  <span>Admin Dashboard</span>
                </div>
                <span className="text-slate-500 font-mono">admin@hospital.com</span>
              </button>

              <button
                id="autofill-doctor-btn"
                type="button"
                onClick={() => handleQuickFill("sarah.connor@hospital.com", "Doctor123")}
                className="w-full text-left bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 p-2.5 rounded-xl flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2 text-slate-300 font-medium">
                  <Stethoscope className="h-4 w-4 text-blue-500" />
                  <span>Doctor Sarah (Cardiology)</span>
                </div>
                <span className="text-slate-500 font-mono text-right">sarah.connor@hospital.com</span>
              </button>

              <button
                id="autofill-patient-btn"
                type="button"
                onClick={() => handleQuickFill("alice@gmail.com", "Patient123")}
                className="w-full text-left bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-slate-700 p-2.5 rounded-xl flex items-center justify-between text-xs transition-colors"
              >
                <div className="flex items-center gap-2 text-slate-300 font-medium">
                  <User className="h-4 w-4 text-blue-500" />
                  <span>Patient Alice (O+ blood)</span>
                </div>
                <span className="text-slate-500 font-mono">alice@gmail.com</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
