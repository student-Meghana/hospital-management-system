import React, { useState, useEffect } from "react";
import { API } from "../lib/api";
import { User, DoctorProfile, PatientProfile, Appointment, DashboardStats } from "../types";
import { 
  Users, Calendar, Stethoscope, Plus, Trash2, Edit3, Heart, LogOut, Mail, 
  Phone, Shield, Award, DollarSign, Clock, Check, X, AlertCircle, TrendingUp, NotebookTabs
} from "lucide-react";

interface AdminDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function AdminDashboard({ user, onLogout }: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<"stats" | "doctors" | "patients" | "appointments">("stats");
  const [doctors, setDoctors] = useState<(User & DoctorProfile)[]>([]);
  const [patients, setPatients] = useState<(User & PatientProfile)[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);

  // States for Modals
  const [isDoctorModalOpen, setIsDoctorModalOpen] = useState(false);
  const [editingDoctorId, setEditingDoctorId] = useState<string | null>(null);

  // Doctor Form Fields
  const [docName, setDocName] = useState("");
  const [docEmail, setDocEmail] = useState("");
  const [docPhone, setDocPhone] = useState("");
  const [docPassword, setDocPassword] = useState("");
  const [docSpecialty, setDocSpecialty] = useState("General Physician");
  const [docExperience, setDocExperience] = useState("5");
  const [docFee, setDocFee] = useState("120");
  const [docQualification, setDocQualification] = useState("MBBS, MD");
  const [docHours, setDocHours] = useState("09:00 AM - 05:00 PM");
  const [docDays, setDocDays] = useState<string[]>(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const [docBio, setDocBio] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const daysList = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    try {
      setLoading(true);
      
      const statsData = await API.getStats();
      setStats(statsData);

      if (activeTab === "doctors") {
        const docList = await API.getDoctors();
        setDoctors(docList);
      } else if (activeTab === "patients") {
        const patList = await API.getPatients();
        setPatients(patList);
      } else if (activeTab === "appointments") {
        const aptList = await API.getAppointments();
        setAppointments(aptList);
      }
    } catch (err: any) {
      triggerMessage("Failed to synchronize admin ledger stats.", true);
    } finally {
      setLoading(false);
    }
  };

  const triggerMessage = (text: string, isError: boolean) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 5000);
  };

  // Open Modal Helpers
  const openCreateDoctorModal = () => {
    setEditingDoctorId(null);
    setDocName("");
    setDocEmail("");
    setDocPhone("");
    setDocPassword("");
    setDocSpecialty("General Physician");
    setDocExperience("5");
    setDocFee("120");
    setDocQualification("MBBS, MD");
    setDocHours("09:00 AM - 05:00 PM");
    setDocDays(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
    setDocBio("");
    setIsDoctorModalOpen(true);
  };

  const openUpdateDoctorModal = (doc: User & DoctorProfile) => {
    setEditingDoctorId(doc.userId);
    setDocName(doc.name);
    setDocEmail(doc.email);
    setDocPhone(doc.phone);
    setDocPassword(""); // don't fill password
    setDocSpecialty(doc.specialization);
    setDocExperience(String(doc.experienceYears));
    setDocFee(String(doc.consultationFee));
    setDocQualification(doc.qualification);
    setDocHours(doc.availableHours);
    setDocDays(doc.availableDays);
    setDocBio(doc.bio);
    setIsDoctorModalOpen(true);
  };

  // Submit doctor addition / edit
  const handleDocSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingDoctorId) {
        // Edit doctor
        await API.updateDoctor(editingDoctorId, {
          name: docName,
          phone: docPhone,
          password: docPassword || undefined,
          specialization: docSpecialty,
          experienceYears: Number(docExperience),
          qualification: docQualification,
          consultationFee: Number(docFee),
          availableDays: docDays,
          availableHours: docHours,
          bio: docBio
        });
        triggerMessage(`Doctor details updated successfully.`, false);
      } else {
        // Create new doctor
        if (!docEmail || !docPassword) {
          triggerMessage("Doctor email and security password are required", true);
          setLoading(false);
          return;
        }
        await API.createDoctor({
          name: docName,
          email: docEmail,
          phone: docPhone,
          password: docPassword,
          specialization: docSpecialty,
          experienceYears: Number(docExperience),
          qualification: docQualification,
          consultationFee: Number(docFee),
          availableDays: docDays,
          availableHours: docHours,
          bio: docBio
        });
        triggerMessage(`Doctor record created successfully.`, false);
      }
      setIsDoctorModalOpen(false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Operation failed", true);
    } finally {
      setLoading(false);
    }
  };

  // Delete doctor
  const handleDeleteDoctor = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}? This action removes corresponding practitioner profiles and appointment logs and is irreversible.`)) return;
    try {
      setLoading(true);
      await API.deleteDoctor(id);
      triggerMessage("Doctor deleted cleanly.", false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Deletion failed", true);
    } finally {
      setLoading(false);
    }
  };

  // Delete patient
  const handleDeletePatient = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name} from hospital records? This cleanses patient health registry parameters and logs.`)) return;
    try {
      setLoading(true);
      await API.deletePatient(id);
      triggerMessage("Patient profile purged from logs.", false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Deletion failed", true);
    } finally {
      setLoading(false);
    }
  };

  // Delete appointment
  const handleDeleteAppointment = async (id: string) => {
    if (!confirm("Are you sure you want to delete this appointment booking records?")) return;
    try {
      setLoading(true);
      await API.deleteAppointment(id);
      triggerMessage("Appointment log deleted successfully.", false);
      loadData();
    } catch (err: any) {
      triggerMessage("Could not remove appointment.", true);
    } finally {
      setLoading(false);
    }
  };

  // Quick action update appointment status
  const handleUpdateStatus = async (id: string, status: Appointment["status"]) => {
    try {
      setLoading(true);
      await API.updateAppointmentStatus(id, status);
      triggerMessage(`Appointment status revised to "${status}"`, false);
      loadData();
    } catch (err: any) {
      triggerMessage("Update failed", true);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleDay = (day: string) => {
    if (docDays.includes(day)) {
      setDocDays(docDays.filter(d => d !== day));
    } else {
      setDocDays([...docDays, day]);
    }
  };

  return (
    <div className="min-h-screen bg-[#030712] flex flex-col md:flex-row font-sans text-slate-200">
      
      {/* Sidebar Nav */}
      <aside className="w-full md:w-64 bg-[#0a0f1d] border-r border-slate-850 text-slate-155 flex flex-col shrink-0">
        <div className="p-6 border-b border-slate-850 flex items-center gap-3 bg-[#070b14]">
          <div className="bg-blue-600 p-2 rounded-xl text-white shadow-lg shadow-blue-500/20">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white leading-tight">Hale Admin</h1>
            <p className="text-xs text-blue-400 font-mono text-[10px]">RMS CONTROL PANEL</p>
          </div>
        </div>

        {/* User identification */}
        <div className="p-4 border-b border-slate-850 bg-[#070b14]/50 flex items-center gap-3 select-none">
          <div className="bg-blue-950/60 text-blue-450 border border-blue-900/40 h-9 w-9 rounded-full flex items-center justify-center font-bold uppercase text-xs">
            AD
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-tight">{user.name}</p>
            <p className="text-[10px] text-slate-450 font-mono leading-none mt-1">{user.role.toUpperCase()}</p>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          <button
            id="admin-stats-tab-btn"
            onClick={() => setActiveTab("stats")}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-medium tracking-wide transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "stats"
                ? "bg-blue-600 text-white shadow-md shadow-blue-900/30 font-bold"
                : "text-slate-400 hover:bg-slate-850/60 hover:text-white"
            }`}
          >
            <TrendingUp className="h-4 w-4 text-blue-400" /> Operational Stats
          </button>

          <button
            id="admin-doctors-tab-btn"
            onClick={() => setActiveTab("doctors")}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-medium tracking-wide transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "doctors"
                ? "bg-blue-600 text-white shadow-md shadow-blue-900/30 font-bold"
                : "text-slate-400 hover:bg-slate-850/60 hover:text-white"
            }`}
          >
            <Stethoscope className="h-4 w-4 text-blue-400" /> Manage Clinicians
          </button>

          <button
            id="admin-patients-tab-btn"
            onClick={() => setActiveTab("patients")}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-medium tracking-wide transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "patients"
                ? "bg-blue-600 text-white shadow-md shadow-blue-900/30 font-bold"
                : "text-slate-400 hover:bg-slate-850/60 hover:text-white"
            }`}
          >
            <Users className="h-4 w-4 text-blue-400" /> Patient Registry
          </button>

          <button
            id="admin-appointments-tab-btn"
            onClick={() => setActiveTab("appointments")}
            className={`w-full text-left px-4 py-3 rounded-xl text-xs font-medium tracking-wide transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "appointments"
                ? "bg-blue-600 text-white shadow-md shadow-blue-900/30 font-bold"
                : "text-slate-400 hover:bg-slate-850/60 hover:text-white"
            }`}
          >
            <Calendar className="h-4 w-4 text-blue-400" /> Clinic Appointments
          </button>
        </nav>

        <div className="p-4 border-t border-slate-850 bg-[#070b14]/15">
          <button
            id="admin-logout-btn"
            onClick={onLogout}
            className="w-full text-left text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-red-400 transition-colors py-2 flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#030712]">

        {/* Global Toast Alert Banner */}
        {message && (
          <div
            id="admin-toast-banner"
            className={`mb-6 p-4 rounded-xl border flex items-start gap-3 shadow-md animate-fade-in ${
              message.isError
                ? "bg-red-950/20 text-red-200 border-red-900/30"
                : "bg-blue-950/40 text-blue-200 border-blue-900/30"
            }`}
          >
            <AlertCircle className={`h-5 w-5 shrink-0 mt-0.5 ${message.isError ? "text-red-400" : "text-blue-400"}`} />
            <div>
              <p className="font-bold text-sm text-white">{message.isError ? "System Alert" : "Control Feed"}</p>
              <p className="text-xs mt-1 text-slate-300">{message.text}</p>
            </div>
          </div>
        )}

        {/* Tab 1: STATISTICS OVERVIEW */}
        {activeTab === "stats" && stats && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white tracking-tight">Enterprise Overview</h2>
              <p className="text-sm text-slate-400">Live operational stats, metrics totals, and clinical consultation fees</p>
            </div>

            {/* Metrics cards template */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-[#0a0f1d] border border-slate-800/80 p-6 rounded-2xl flex items-center justify-between shadow-md">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Clinic Patients</span>
                  <span className="text-3xl font-bold text-white font-mono">{stats.totalPatients}</span>
                </div>
                <div className="bg-blue-950/40 text-blue-400 p-3 rounded-2xl border border-blue-900/40 h-12 w-12 flex items-center justify-center">
                  <Users className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-[#0a0f1d] border border-slate-800/80 p-6 rounded-2xl flex items-center justify-between shadow-md">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Active Clinicians</span>
                  <span className="text-3xl font-bold text-white font-mono">{stats.totalDoctors}</span>
                </div>
                <div className="bg-blue-950/40 text-blue-400 p-3 rounded-2xl border border-blue-900/40 h-12 w-12 flex items-center justify-center">
                  <Stethoscope className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-[#0a0f1d] border border-slate-800/80 p-6 rounded-2xl flex items-center justify-between shadow-md">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Consultation Visits</span>
                  <span className="text-3xl font-bold text-white font-mono">{stats.totalAppointments}</span>
                </div>
                <div className="bg-purple-950/40 text-purple-400 p-3 rounded-2xl border border-purple-900/40 h-12 w-12 flex items-center justify-center">
                  <Calendar className="h-6 w-6" />
                </div>
              </div>

              <div className="bg-[#0a0f1d] border border-slate-800/80 p-6 rounded-2xl flex items-center justify-between shadow-md">
                <div>
                  <span className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">Incurred Revenue</span>
                  <span className="text-3xl font-bold text-white font-mono">${stats.revenue}</span>
                </div>
                <div className="bg-blue-950/40 text-blue-400 p-3 rounded-2xl border border-blue-900/40 h-12 w-12 flex items-center justify-center">
                  <DollarSign className="h-6 w-6" />
                </div>
              </div>
            </div>

            {/* More detailed metrics layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-[#0a0f1d] border border-slate-800/80 rounded-2xl p-6 shadow-md text-slate-300">
                <h3 className="font-bold text-base text-white mb-4 flex items-center gap-2">
                  <NotebookTabs className="h-5 w-5 text-blue-400" /> Consultations Status Distribution
                </h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-blue-400">Completed Sessions</span>
                      <span className="text-slate-400 font-mono">{stats.completedAppointments} ({stats.totalAppointments ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100) : 0}%)</span>
                    </div>
                    <div className="bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-blue-600 h-full rounded-full shadow-lg shadow-blue-500/20" 
                        style={{ width: `${stats.totalAppointments ? (stats.completedAppointments / stats.totalAppointments) * 100 : 0}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-amber-400">Awaiting scheduling review</span>
                      <span className="text-slate-400 font-mono">{stats.pendingAppointments} ({stats.totalAppointments ? Math.round((stats.pendingAppointments / stats.totalAppointments) * 100) : 0}%)</span>
                    </div>
                    <div className="bg-slate-900 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-amber-500 h-full rounded-full" 
                        style={{ width: `${stats.totalAppointments ? (stats.pendingAppointments / stats.totalAppointments) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-8 p-4 bg-blue-950/20 border border-blue-900/30 rounded-xl text-xs text-slate-350 leading-relaxed">
                  <span className="font-bold block text-blue-400">Operational Log</span>
                  <span className="mt-1 block">System records current operational efficiency at the optimal status index. Database connections status is verified: <span className="font-mono text-blue-400 font-bold bg-[#070b14] px-1.5 py-0.5 border border-blue-900/40 rounded">OK</span></span>
                </div>
              </div>

              {/* Administrative Quick guidelines */}
              <div className="bg-[#0a0f1d] border border-slate-800/80 rounded-2xl p-6 shadow-md flex flex-col justify-between text-slate-300">
                <div>
                  <h3 className="font-bold text-base text-white mb-3 block">Corporate Administration manual</h3>
                  <p className="text-xs text-slate-400 leading-relaxed mb-4">
                    As System Administrator, you exercise overall control on healthcare rosters. Manage clinicians and review profiles to update their academic specialties or availability settings as needed.
                  </p>
                  <ul className="space-y-2.5 text-xs text-slate-300">
                    <li className="flex items-center gap-2.5">
                      <div className="bg-blue-950/60 rounded p-1 text-blue-400 border border-blue-900/30"><Check className="h-3 w-3" /></div>
                      <span>Add new clinician licenses on demand</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <div className="bg-blue-950/60 rounded p-1 text-blue-400 border border-blue-900/30"><Check className="h-3 w-3" /></div>
                      <span>Edit scheduled fees and medical listings</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <div className="bg-blue-950/60 rounded p-1 text-blue-400 border border-blue-900/30"><Check className="h-3 w-3" /></div>
                      <span>Audit general patient health indexes and diagnostics</span>
                    </li>
                  </ul>
                </div>
                <div className="pt-6 border-t border-slate-800/80 flex items-center justify-between">
                  <span className="text-xs text-slate-500 font-medium">Hale Clinic RMS v1.2</span>
                  <span className="font-mono text-slate-500 text-[11px] font-bold pr-0.5">Authorization level: ADMIN</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: CLINICIANS LIST CRUD */}
        {activeTab === "doctors" && (
          <div>
            <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white tracking-tight">Clinic Staffing logs</h2>
                <p className="text-sm text-slate-400">Full administration CRUD control on active clinic doctor profiles</p>
              </div>
              <button
                id="btn-add-doctor"
                onClick={openCreateDoctorModal}
                className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs p-3.5 rounded-xl transition-all shadow flex items-center gap-2 shrink-0 cursor-pointer shadow-blue-500/10"
              >
                <Plus className="h-4 w-4" /> Add Doctor profile
              </button>
            </div>

            {/* Doctors list cards grids */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {doctors.map((doc) => (
                <div key={doc.userId} className="bg-[#0a0f1d] border border-slate-800/85 shadow-md rounded-2xl p-5 relative flex flex-col justify-between text-slate-305">
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="bg-blue-950/60 text-blue-400 h-12 w-12 rounded-xl flex items-center justify-center font-bold text-lg border border-blue-900/40 shrink-0 uppercase select-none shadow-inner shadow-blue-500/5">
                          {doc.name.replace("Dr. ", "").substring(0, 2)}
                        </div>
                        <div>
                          <h4 className="font-bold text-base text-white">{doc.name}</h4>
                          <span className="bg-blue-950/40 text-blue-300 border border-blue-900/30 text-xs px-2.5 py-0.5 rounded-full font-semibold inline-block mt-1.5">
                            {doc.specialization}
                          </span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-white font-mono">${doc.consultationFee}</span>
                        <p className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Consult fee</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-4 text-xs">
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Email address</span>
                        <span className="text-slate-300 font-mono truncate block">{doc.email}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Qualifications</span>
                        <span className="text-slate-300 block font-semibold">{doc.qualification}</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 mt-4 italic leading-relaxed border-t border-slate-850/60 pt-3">
                      "{doc.bio || "No summary profile listed yet."}"
                    </p>

                    <div className="mt-3.5 space-y-1.5 text-xs select-none">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-slate-500 shrink-0" />
                        <span className="text-slate-400">Hours: <span className="text-slate-200 font-semibold">{doc.availableHours}</span></span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-slate-500 shrink-0" />
                        <span className="text-slate-400 truncate">Consulting days: <span className="text-slate-200 font-semibold">{doc.availableDays.join(", ")}</span></span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-850/60 flex items-center justify-end gap-2.5">
                    <button
                      id={`edit-doc-${doc.userId}`}
                      onClick={() => openUpdateDoctorModal(doc)}
                      className="border border-slate-800 hover:bg-slate-900 text-slate-300 hover:text-white transition-colors text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5 text-blue-400" /> Edit Bio
                    </button>
                    <button
                      id={`delete-doc-${doc.userId}`}
                      onClick={() => handleDeleteDoctor(doc.userId, doc.name)}
                      className="border border-red-950 text-red-400 hover:bg-red-600 hover:text-white px-3 py-2 rounded-xl text-xs font-semibold transition cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}

              {doctors.length === 0 && (
                <div className="col-span-1 lg:col-span-2 bg-[#0a0f1d] rounded-2xl border-2 border-dashed border-slate-800 p-12 text-center text-slate-450">
                  <Stethoscope className="h-8 w-8 mx-auto text-slate-600 mb-2" />
                  <p className="font-semibold text-sm">No doctors registered in rosters.</p>
                </div>
              )}
            </div>

            {/* DOCTOR CREATION & MANAGEMENT MODAL PANEL */}
            {isDoctorModalOpen && (
              <div className="fixed inset-0 bg-[#030712]/85 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div id="doctor-crud-modal-box" className="bg-[#0a0f1d] rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-800/80 overflow-hidden animate-scale-up text-slate-200">
                  <div className="bg-[#0f172a] border-b border-slate-800 p-5 text-white flex justify-between items-center">
                    <h3 className="font-bold text-base text-white">{editingDoctorId ? "Edit Clinician profile settings" : "Register new Clinician catalog"}</h3>
                    <button
                      id="close-doc-modal"
                      onClick={() => setIsDoctorModalOpen(false)}
                      className="text-slate-400 hover:text-white cursor-pointer transition-colors"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  <form className="p-6 space-y-4 max-h-[75vh] overflow-y-auto bg-[#0a0f1d]" onSubmit={handleDocSubmit}>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Doctor Name *</label>
                        <input
                          id="modal-doc-name"
                          type="text"
                          required
                          value={docName}
                          onChange={(e) => setDocName(e.target.value)}
                          placeholder="e.g. Dr. Jane Doe"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Email address *</label>
                        <input
                          id="modal-doc-email"
                          type="email"
                          required
                          disabled={!!editingDoctorId}
                          value={docEmail}
                          onChange={(e) => setDocEmail(e.target.value)}
                          placeholder="clinician@hospital.com"
                          className="w-full bg-slate-900 disabled:opacity-40 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">{editingDoctorId ? "Roster Password (leave blank to retain)" : "Security Password *"}</label>
                        <input
                          id="modal-doc-pass"
                          type="password"
                          required={!editingDoctorId}
                          value={docPassword}
                          onChange={(e) => setDocPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Contact Phone</label>
                        <input
                          id="modal-doc-phone"
                          type="tel"
                          value={docPhone}
                          onChange={(e) => setDocPhone(e.target.value)}
                          placeholder="+1 (555) 000-0000"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Medical Specialization</label>
                        <input
                          id="modal-doc-specialty"
                          type="text"
                          required
                          value={docSpecialty}
                          onChange={(e) => setDocSpecialty(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Academic Qualification</label>
                        <input
                          id="modal-doc-qual"
                          type="text"
                          required
                          value={docQualification}
                          onChange={(e) => setDocQualification(e.target.value)}
                          placeholder="e.g. MBBS, MD, FACC"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Years of Clinical Experience</label>
                        <input
                          id="modal-doc-exp"
                          type="number"
                          required
                          value={docExperience}
                          onChange={(e) => setDocExperience(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Consultation fee ($)</label>
                        <input
                          id="modal-doc-fee"
                          type="number"
                          required
                          value={docFee}
                          onChange={(e) => setDocFee(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-400 uppercase mb-1.5">Available Hours</label>
                        <input
                          id="modal-doc-hours"
                          type="text"
                          required
                          value={docHours}
                          onChange={(e) => setDocHours(e.target.value)}
                          placeholder="e.g. 09:00 AM - 05:00 PM"
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                        />
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-4">
                      <label className="block text-xs font-bold text-slate-400 uppercase mb-2 select-none">Consulting Days</label>
                      <div className="flex flex-wrap gap-1.5">
                        {daysList.map((day) => {
                          const active = docDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => handleToggleDay(day)}
                              className={`px-3 py-1.5 border rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                active
                                  ? "bg-blue-600 text-white border-blue-500"
                                  : "bg-slate-900 text-slate-400 border-slate-800 hover:border-slate-700"
                              }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="border-t border-slate-800/80 pt-4">
                      <label className="block text-xs font-semibold text-slate-400 uppercase mb-1">Practitioner Bio summary</label>
                      <textarea
                        id="modal-doc-bio"
                        required
                        value={docBio}
                        onChange={(e) => setDocBio(e.target.value)}
                        rows={3}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/45"
                      />
                    </div>

                    <div className="pt-4 border-t border-slate-800/80 flex items-center justify-end gap-3">
                      <button
                        id="modal-doc-cancel-btn"
                        type="button"
                        onClick={() => setIsDoctorModalOpen(false)}
                        className="border border-slate-800 bg-[#0d1527] hover:bg-slate-900 font-bold text-xs text-slate-300 px-4 py-2.5 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        id="modal-doc-submit-btn"
                        type="submit"
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer transition-colors"
                      >
                        {loading ? "Processing..." : "Publish clinician file"}
                      </button>
                    </div>

                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: PATIENT HISTORY LIST REGISTRY */}
        {activeTab === "patients" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white tracking-tight">Active Patients ledger</h2>
              <p className="text-sm text-slate-400">List of registered outpatient entities, allergies profiles, diagnostic history</p>
            </div>

            <div className="bg-[#0a0f1d] border border-slate-850 shadow-md rounded-2xl overflow-hidden mt-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0f172a] text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800">
                      <th className="py-4.5 px-6">Patient identifier</th>
                      <th className="py-4.5 px-6">Biological variables</th>
                      <th className="py-4.5 px-6">Tolerances & Allergies</th>
                      <th className="py-4.5 px-6">Clinical History</th>
                      <th className="py-4.5 px-6 text-right">Delete Profile</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-sm text-slate-300">
                    {patients.map((pat) => (
                      <tr key={pat.userId} className="hover:bg-slate-900/45 transition-colors">
                        <td className="py-4.5 px-6">
                          <p className="font-bold text-white">{pat.name}</p>
                          <p className="text-xs text-slate-450 font-mono mt-0.5">{pat.email}</p>
                          <p className="text-xs text-slate-450 font-mono mt-0.5">{pat.phone || "No contact listed"}</p>
                        </td>
                        <td className="py-4.5 px-6 text-xs text-slate-350 select-none">
                          <p className="text-slate-300">Gender: <span className="font-bold text-white">{pat.gender || "Unknown"}</span></p>
                          <p className="mt-1">D.O.B: <span className="font-bold text-white font-mono">{pat.dateOfBirth || "Blank"}</span></p>
                          <p className="mt-1">Blood: <span className="bg-amber-950/20 text-amber-300 border border-amber-900/30 font-bold px-1.5 py-0.5 rounded text-[10px] font-mono">{pat.bloodGroup || "Not stated"}</span></p>
                        </td>
                        <td className="py-4.5 px-6">
                          <div className="flex flex-wrap gap-1 max-w-xs font-mono">
                            {pat.allergies.map((all, i) => (
                              <span key={i} className="bg-amber-950/20 text-amber-300 border border-amber-900/40 rounded text-[10px] font-semibold px-2 py-0.5 whitespace-nowrap">
                                {all}
                              </span>
                            ))}
                            {pat.allergies.length === 0 && (
                              <span className="text-xs text-slate-500 italic">None logged</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4.5 px-6">
                          <div className="flex flex-wrap gap-1 max-w-xs font-mono">
                            {pat.medicalHistory.map((h, i) => (
                              <span key={i} className="bg-slate-900 text-slate-200 border border-slate-800 rounded text-[10px] px-2 py-0.5 font-bold">
                                {h}
                              </span>
                            ))}
                            {pat.medicalHistory.length === 0 && (
                              <span className="text-xs text-slate-400 italic">None documented</span>
                            )}
                          </div>
                        </td>
                        <td className="py-4.5 px-6 text-right">
                          <button
                            id={`delete-pat-${pat.userId}`}
                            onClick={() => handleDeletePatient(pat.userId, pat.name)}
                            className="text-red-400 hover:bg-red-600 hover:text-white border border-red-950 rounded-lg p-2 text-xs transition cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}

                    {patients.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-12 text-center text-slate-450 bg-[#0a0f1d]">
                          <Users className="h-8 w-8 mx-auto text-slate-600 mb-2" />
                          <p className="font-semibold text-sm text-slate-400">No registered patients recorded.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: APPOINTMENTS CRUD LEDGER */}
        {activeTab === "appointments" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white tracking-tight">Enterprise Scheduled Consultations</h2>
              <p className="text-sm text-slate-400">Rosters control, cancel logs, approve clinical schedulings on high level</p>
            </div>

            <div className="bg-[#0a0f1d] border border-slate-850 shadow-md rounded-2xl overflow-hidden mt-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0f172a] text-[10px] uppercase font-bold text-slate-400 tracking-wider border-b border-slate-800">
                      <th className="py-4.5 px-6">Patient metadata</th>
                      <th className="py-4.5 px-6">Practitioner Roster</th>
                      <th className="py-4.5 px-6">Visit date/time</th>
                      <th className="py-4.5 px-6">Symptoms description</th>
                      <th className="py-4.5 px-6">Roster Status</th>
                      <th className="py-4.5 px-6 text-right">Administrative override</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80 text-sm">
                    {appointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="py-4 px-6">
                          <p className="font-bold text-white">{appt.patientName}</p>
                          <p className="text-xs text-slate-450 font-mono">ID: {appt.patientId}</p>
                        </td>
                        <td className="py-4 px-6">
                          <p className="font-bold text-slate-200">{appt.doctorName}</p>
                          <p className="text-xs text-slate-450 font-mono mt-0.5">{appt.doctorSpecialization}</p>
                        </td>
                        <td className="py-4 px-6 text-xs text-slate-300 font-semibold font-mono">
                          <p className="text-slate-200">{appt.date}</p>
                          <p className="text-slate-455 text-[11px] mt-0.5 font-normal">{appt.timeSlot} | {appt.type}</p>
                        </td>
                        <td className="py-4 px-6 max-w-sm font-mono text-xs text-slate-400 truncate">
                          {appt.symptoms || "No clinical symptoms specified."}
                        </td>
                        <td className="py-4 px-6 select-none">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            appt.status === "pending"
                              ? "bg-amber-950/20 text-amber-300 border-amber-900/40"
                              : appt.status === "approved"
                              ? "bg-blue-950/20 text-blue-300 border-blue-900/45"
                              : appt.status === "completed"
                              ? "bg-emerald-950/20 text-emerald-300 border-emerald-900/45"
                              : "bg-red-950/20 text-red-305 border-red-900/40"
                          }`}>
                            {appt.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex justify-end gap-1.5 flex-wrap">
                            {appt.status === "pending" && (
                              <button
                                id={`admin-approve-btn-${appt.id}`}
                                onClick={() => handleUpdateStatus(appt.id, "approved")}
                                className="bg-blue-600 hover:bg-blue-550 text-white p-1.5 rounded-lg text-xs cursor-pointer shadow shadow-blue-500/10"
                                title="Approve Visit"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                            )}
                            
                            {(appt.status === "pending" || appt.status === "approved") && (
                              <button
                                id={`admin-cancel-btn-${appt.id}`}
                                onClick={() => handleUpdateStatus(appt.id, "cancelled")}
                                className="bg-amber-950/30 border border-amber-900/30 text-amber-405 p-1.5 hover:bg-amber-600 hover:text-white rounded-lg text-xs cursor-pointer transition-colors"
                                title="Cancel Visit"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}

                            <button
                              id={`admin-delete-appt-${appt.id}`}
                              onClick={() => handleDeleteAppointment(appt.id)}
                              className="text-red-400 border border-red-950 rounded-lg p-1.5 hover:bg-red-600 hover:text-white text-xs transition cursor-pointer"
                              title="Delete log"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}

                    {appointments.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-450 bg-[#0a0f1d]">
                          <Calendar className="h-8 w-8 mx-auto text-slate-650 mb-2" />
                          <p className="font-semibold text-sm text-slate-400">No recorded hospital appointments found.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
