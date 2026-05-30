import React, { useState, useEffect } from "react";
import { API } from "../lib/api";
import { Appointment, Prescription, User, DoctorProfile, Medicine } from "../types";
import { 
  Check, X, Clock, Calendar, FileText, ClipboardPlus, Sliders, Users, 
  Plus, Trash2, Heart, Award, DollarSign, LogOut, FileCheck, Stethoscope
} from "lucide-react";

interface DoctorDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function DoctorDashboard({ user, onLogout }: DoctorDashboardProps) {
  const [activeTab, setActiveTab] = useState<"appointments" | "prescriptions" | "profile">("appointments");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [stats, setStats] = useState<any>({ total: 0, pending: 0, completed: 0, revenue: 0 });

  // Profile Form State
  const [specialization, setSpecialization] = useState("");
  const [experienceYears, setExperienceYears] = useState("");
  const [qualification, setQualification] = useState("");
  const [consultationFee, setConsultationFee] = useState("");
  const [bio, setBio] = useState("");
  const [availableHours, setAvailableHours] = useState("");
  const [availableDays, setAvailableDays] = useState<string[]>([]);
  const [nameState, setNameState] = useState("");
  const [phoneState, setPhoneState] = useState("");

  // Prescription Form State (Modal)
  const [activePrescriptAppt, setActivePrescriptAppt] = useState<Appointment | null>(null);
  const [diagnosis, setDiagnosis] = useState("");
  const [advice, setAdvice] = useState("");
  const [medsList, setMedsList] = useState<Medicine[]>([]);
  
  // Single medicine input state
  const [medName, setMedName] = useState("");
  const [medDosage, setMedDosage] = useState("");
  const [medFreq, setMedFreq] = useState("Once a day");
  const [medDur, setMedDur] = useState("5 days");

  // General notes state (for non-completed appointments)
  const [editingNotesApt, setEditingNotesApt] = useState<Appointment | null>(null);
  const [notesText, setNotesText] = useState("");

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);

      const aptData = await API.getAppointments();
      setAppointments(aptData);

      const rxData = await API.getPrescriptions();
      setPrescriptions(rxData);

      const meResult = await API.getMe();
      if (meResult.profile) {
        const docProfile = meResult.profile as DoctorProfile;
        setSpecialization(docProfile.specialization || "");
        setExperienceYears(String(docProfile.experienceYears || "0"));
        setQualification(docProfile.qualification || "");
        setConsultationFee(String(docProfile.consultationFee || "50"));
        setBio(docProfile.bio || "");
        setAvailableHours(docProfile.availableHours || "");
        setAvailableDays(docProfile.availableDays || []);
      }
      setNameState(meResult.user.name || "");
      setPhoneState(meResult.user.phone || "");

      // Local Stats computation
      const myApts = aptData;
      const finished = myApts.filter(a => a.status === "completed");
      const docProfileSnap = meResult.profile as DoctorProfile | null;
      const rev = finished.reduce((sum, current) => sum + (Number(docProfileSnap?.consultationFee) || 120), 0);
      
      setStats({
        total: myApts.length,
        pending: myApts.filter(a => a.status === "pending").length,
        completed: finished.length,
        revenue: rev
      });

    } catch (err: any) {
      triggerMessage("Failed to download clinic information.", true);
    } finally {
      setLoading(false);
    }
  };

  const triggerMessage = (text: string, isError: boolean) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 5000);
  };

  // Profile Save
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.updateDoctor(user.id, {
        name: nameState,
        phone: phoneState,
        specialization,
        experienceYears,
        qualification,
        consultationFee,
        availableDays,
        availableHours,
        bio
      });
      triggerMessage("Professional clinic profile revised successfully.", false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Failed to edit clinician bio", true);
    } finally {
      setLoading(false);
    }
  };

  // Approve appointment
  const handleApprove = async (id: string) => {
    try {
      setLoading(true);
      await API.updateAppointmentStatus(id, "approved");
      triggerMessage("Appointment inquiry approved.", false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Approval update failed", true);
    } finally {
      setLoading(false);
    }
  };

  // Reject / Cancel appointment
  const handleReject = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this appointment session?")) return;
    try {
      setLoading(true);
      await API.updateAppointmentStatus(id, "cancelled");
      triggerMessage("Appointment marked as cancelled.", false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Cancellation failed", true);
    } finally {
      setLoading(false);
    }
  };

  // Quick notes update
  const handleSaveNotes = async () => {
    if (!editingNotesApt) return;
    try {
      setLoading(true);
      await API.updateAppointmentStatus(editingNotesApt.id, editingNotesApt.status, notesText);
      triggerMessage("Patient clinical notes saved.", false);
      setEditingNotesApt(null);
      setNotesText("");
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Notes update failed", true);
    } finally {
      setLoading(false);
    }
  };

  // Med addition list helpers
  const handleAddMed = () => {
    if (!medName.trim() || !medDosage.trim()) {
      alert("Please specify name and dosage (e.g. 500mg) for the drug entry.");
      return;
    }
    const drug: Medicine = {
      name: medName,
      dosage: medDosage,
      frequency: medFreq,
      duration: medDur
    };
    setMedsList([...medsList, drug]);
    setMedName("");
    setMedDosage("");
  };

  const handleRemoveMed = (idx: number) => {
    setMedsList(medsList.filter((_, i) => i !== idx));
  };

  // Complete prescription submit
  const handleRegisterPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePrescriptAppt) return;

    if (!diagnosis) {
      alert("You must fill a primary diagnosis field.");
      return;
    }

    if (medsList.length === 0) {
      alert("You must add at least one medicinal drug in the checklist.");
      return;
    }

    try {
      setLoading(true);
      await API.createPrescription({
        appointmentId: activePrescriptAppt.id,
        patientId: activePrescriptAppt.patientId,
        diagnosis,
        medicines: medsList,
        advice: advice
      });
      triggerMessage("Prescription registered successfully. Consultation status: Completed.", false);
      
      // Cleanup
      setActivePrescriptAppt(null);
      setDiagnosis("");
      setAdvice("");
      setMedsList([]);
      setActiveTab("prescriptions");
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Failed to register prescription.", true);
    } finally {
      setLoading(false);
    }
  };

  const toggleDaySelection = (day: string) => {
    if (availableDays.includes(day)) {
      setAvailableDays(availableDays.filter(d => d !== day));
    } else {
      setAvailableDays([...availableDays, day]);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col md:flex-row font-sans text-slate-300">
      
      {/* Sidebar Nav */}
      <aside className="w-full md:w-64 bg-slate-905 border-r border-slate-850/80 text-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-850/60 flex items-center gap-3 bg-[#070b14]">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <Stethoscope className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">Hale Staff</h1>
            <p className="text-xs text-[#38bdf8] font-mono text-[11px]">Clinician Console</p>
          </div>
        </div>

        {/* Doctor Identity detail code */}
        <div className="p-4 border-b border-slate-850/60 bg-[#0a0f1d] flex items-center gap-3">
          <div className="bg-blue-950/40 h-10 w-10 rounded-full border border-blue-900/40 flex items-center justify-center font-bold text-blue-400 uppercase select-none">
            {user.name.replace("Dr. ", "").substring(0, 2).toUpperCase()}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold truncate text-white">{user.name}</p>
            <span className="bg-blue-950/70 text-[#38bdf8] font-bold border border-blue-900/30 text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider block w-fit mt-0.5 font-mono">
              {specialization || "MD Physician"}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          <button
            id="doc-appointments-tab-btn"
            onClick={() => setActiveTab("appointments")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "appointments"
                ? "bg-[#1e293b]/70 border border-slate-800 text-blue-400 font-bold shadow-lg shadow-blue-500/5"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Calendar className="h-4 w-4" /> Consultations Panel
            {appointments.length > 0 && (
              <span className="ml-auto bg-slate-900 text-slate-400 text-xs px-2 py-0.5 rounded-full font-bold border border-slate-800">
                {appointments.filter(a => a.status === "pending").length}
              </span>
            )}
          </button>

          <button
            id="doc-prescriptions-tab-btn"
            onClick={() => setActiveTab("prescriptions")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "prescriptions"
                ? "bg-[#1e293b]/70 border border-slate-800 text-blue-400 font-bold shadow-lg shadow-blue-500/5"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <FileText className="h-4 w-4" /> Prescriptions Ledger
          </button>

          <button
            id="doc-profile-tab-btn"
            onClick={() => setActiveTab("profile")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "profile"
                ? "bg-[#1e293b]/70 border border-slate-800 text-blue-400 font-bold shadow-lg shadow-blue-500/5"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Sliders className="h-4 w-4" /> Practice Settings
          </button>
        </nav>

        <div className="p-4 border-t border-slate-850/60">
          <button
            id="doc-logout-btn"
            onClick={onLogout}
            className="w-full text-left text-xs font-semibold uppercase tracking-wider text-slate-500 hover:text-red-400 transition-colors py-2 flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-slate-500" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Panel View */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8">
        
        {/* Toast Alert Bannered */}
        {message && (
          <div
            id="doc-toast-banner"
            className={`mb-6 p-4 rounded-xl border flex items-start gap-3 shadow-md animate-fade-in ${
              message.isError
                ? "bg-red-955 text-red-200 border-red-900/40"
                : "bg-blue-955 text-blue-200 border-blue-900/40"
            }`}
          >
            <Heart className="h-5 w-5 shrink-0 mt-0.5 animate-pulse text-blue-400" />
            <div>
              <p className="font-semibold text-sm">{message.isError ? "Clinical Notice" : "Staff Announcement"}</p>
              <p className="text-xs mt-0.5">{message.text}</p>
            </div>
          </div>
        )}

        {/* Summary bento grids statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl p-4 rounded-2xl flex items-center gap-4">
            <div className="bg-blue-950/40 text-blue-450 h-11 w-11 rounded-xl flex items-center justify-center border border-blue-900/30 shrink-0">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-505 uppercase tracking-widest">Consultations</span>
              <span className="text-xl font-bold text-white">{stats.total}</span>
            </div>
          </div>

          <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl p-4 rounded-2xl flex items-center gap-4">
            <div className="bg-amber-950/40 text-amber-400 h-11 w-11 rounded-xl flex items-center justify-center border border-amber-900/30 shrink-0">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-505 uppercase tracking-widest">Awaiting review</span>
              <span className="text-xl font-bold text-white">{stats.pending}</span>
            </div>
          </div>

          <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl p-4 rounded-2xl flex items-center gap-4">
            <div className="bg-emerald-950/40 text-emerald-400 h-11 w-11 rounded-xl flex items-center justify-center border border-emerald-900/30 shrink-0">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-505 uppercase tracking-widest">Completed Cases</span>
              <span className="text-xl font-bold text-white">{stats.completed}</span>
            </div>
          </div>

          <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl p-4 rounded-2xl flex items-center gap-4">
            <div className="bg-blue-950/40 text-[#38bdf8] h-11 w-11 rounded-xl flex items-center justify-center border border-blue-900/30 shrink-0">
              <DollarSign className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-[11px] font-bold text-slate-505 uppercase tracking-widest">Accruements</span>
              <span className="text-xl font-bold text-white">${stats.revenue}</span>
            </div>
          </div>
        </div>

        {/* Tab 1: APPOINTMENTS PANEL */}
        {activeTab === "appointments" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white font-sans tracking-tight">Your Care Schedule</h2>
              <p className="text-sm text-slate-400">Approve schedules, complete consultations, and record medical histories</p>
            </div>

            <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl rounded-2xl overflow-hidden mt-6">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/50 text-[10px] uppercase font-bold text-slate-450 tracking-wider border-b border-slate-800/80">
                      <th className="py-4.5 px-6">Patient metadata</th>
                      <th className="py-4.5 px-6">Visit classification</th>
                      <th className="py-4.5 px-6">Symptoms check</th>
                      <th className="py-4.5 px-6">Outcome comments</th>
                      <th className="py-4.5 px-6">Status</th>
                      <th className="py-4.5 px-6 text-right">Care directives</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/65 text-sm">
                    {appointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-900/35 transition-colors">
                        <td className="py-4 px-6">
                          <p className="font-bold text-white">{appt.patientName}</p>
                          <p className="text-xs text-slate-500 font-mono mt-0.5">ID: {appt.patientId}</p>
                        </td>
                        <td className="py-4 px-6">
                          <p className="font-bold text-slate-200 text-xs flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-blue-450" /> {appt.date}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono mt-1">
                            {appt.timeSlot} | {appt.type}
                          </p>
                        </td>
                        <td className="py-4 px-6 max-w-sm font-mono text-xs text-slate-300 leading-relaxed truncate">
                          {appt.symptoms}
                        </td>
                        <td className="py-4 px-6 text-xs text-slate-400 italic max-w-xs truncate font-medium">
                          {appt.notes || "No notes yet"}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase ${
                            appt.status === "pending"
                              ? "bg-amber-500/10 text-amber-450 border border-amber-900/30 text-[11px]"
                              : appt.status === "approved"
                              ? "bg-blue-500/10 text-blue-450 border border-blue-900/30 text-[11px]"
                              : appt.status === "completed"
                              ? "bg-emerald-500/10 text-emerald-450 border border-emerald-950/30 text-[11px]"
                              : "bg-red-500/10 text-red-100 border border-red-950/30 text-[11px]"
                          }`}>
                            {appt.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="flex justify-end gap-1.5 flex-wrap">
                            {appt.status === "pending" && (
                              <>
                                <button
                                  id={`approve-btn-${appt.id}`}
                                  onClick={() => handleApprove(appt.id)}
                                  className="bg-blue-650 hover:bg-blue-600 hover:text-white text-white p-1.5 rounded-lg text-xs cursor-pointer shadow-sm shadow-blue-500/10"
                                  title="Approve booking"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  id={`reject-btn-${appt.id}`}
                                  onClick={() => handleReject(appt.id)}
                                  className="bg-red-950/40 border border-red-900/30 text-red-400 p-1.5 hover:bg-red-900 hover:text-white rounded-lg text-xs cursor-pointer"
                                  title="Reject request"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                            
                            {appt.status === "approved" && (
                              <>
                                <button
                                  id={`write-rx-btn-${appt.id}`}
                                  onClick={() => setActivePrescriptAppt(appt)}
                                  className="bg-blue-900/40 hover:bg-blue-800 hover:text-[#38bdf8] text-blue-305 text-xs font-semibold font-mono px-3 py-1.5 rounded-lg flex items-center gap-1.5 border border-blue-800/60 cursor-pointer"
                                  title="Write Prescription"
                                >
                                  <ClipboardPlus className="h-3.5 w-3.5 text-blue-400" /> Prescription
                                </button>
                                <button
                                  id={`edit-notes-btn-${appt.id}`}
                                  onClick={() => {
                                    setEditingNotesApt(appt);
                                    setNotesText(appt.notes || "");
                                  }}
                                  className="border border-slate-800 hover:bg-slate-900 text-slate-300 font-mono text-xs px-2.5 py-1.5 rounded-lg cursor-pointer"
                                  title="Edit comments"
                                >
                                  Notes
                                </button>
                              </>
                            )}

                            {appt.status === "completed" && (
                              <span className="text-[11px] font-mono font-bold text-slate-450 uppercase tracking-widest flex items-center gap-1">
                                <FileCheck className="h-4 w-4 text-emerald-400" /> Settled Case
                              </span>
                            )}

                            {appt.status === "cancelled" && (
                              <span className="text-xs text-slate-500 font-mono italic">Cancelled</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}

                    {appointments.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          <Calendar className="h-8 w-8 mx-auto text-slate-650 mb-2" />
                          <p className="font-semibold text-sm">No scheduled clinic consults</p>
                          <p className="text-xs text-slate-500 mt-1">Schedules will show here immediately once patients initiate bookings.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* QUICK COMMENTS POPUP */}
            {editingNotesApt && (
              <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div id="notes-modal" className="bg-[#0a0f1d] rounded-2xl shadow-xl max-w-md w-full border border-slate-800/80 overflow-hidden text-slate-200">
                  <div className="bg-[#070b14] text-white p-5 border-b border-slate-850/60">
                    <h3 className="font-bold text-base">Enter Outcomes & Consultation Comments</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Patient: {editingNotesApt.patientName}</p>
                  </div>
                  <div className="p-5 space-y-4">
                    <textarea
                      id="clinical-comments"
                      value={notesText}
                      onChange={(e) => setNotesText(e.target.value)}
                      placeholder="e.g. Advised 4 liters water consumption daily and routine cardiac diagnostic monitoring."
                      rows={4}
                      className="w-full bg-[#070b14] text-slate-100 placeholder-slate-500 text-sm border border-slate-800 rounded-xl p-3 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                    <div className="flex justify-end gap-2 pt-3 border-t border-slate-850/60">
                      <button
                        id="cancel-notes-modal"
                        onClick={() => setEditingNotesApt(null)}
                        className="border border-slate-800 bg-transparent hover:bg-slate-900 text-slate-350 hover:text-white font-semibold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        id="save-notes-modal"
                        onClick={handleSaveNotes}
                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer shadow shadow-blue-500/10"
                      >
                        Save Comments
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* WRITE MEDICAL PRESCRIPTION INTEGRATED FILE SYSTEM */}
            {activePrescriptAppt && (
              <div className="fixed inset-0 bg-slate-955/65 backdrop-blur-sm z-50 flex items-center justify-center overflow-y-auto p-4 py-8">
                <div id="rx-form-box" className="bg-[#0a0f1d] rounded-2xl shadow-2xl max-w-2xl w-full border border-slate-800/80 overflow-hidden my-auto animate-scale-up text-slate-200">
                  <div className="bg-blue-600 p-5 text-white flex justify-between items-start">
                    <div>
                      <h3 className="font-bold text-lg">Write Prescribed Pharmacotherapy Card</h3>
                      <p className="text-xs text-blue-100 mt-1">Patient: {activePrescriptAppt.patientName} | Symptoms: {activePrescriptAppt.symptoms}</p>
                    </div>
                    <button
                      id="close-rx-modal"
                      onClick={() => setActivePrescriptAppt(null)}
                      className="text-white/85 hover:text-white cursor-pointer"
                    >
                      <X className="h-6 w-6" />
                    </button>
                  </div>

                  <form className="p-6 space-y-4" onSubmit={handleRegisterPrescription}>
                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Official Clinical Diagnosis *</label>
                      <input
                        id="rx-diagnosis"
                        type="text"
                        required
                        value={diagnosis}
                        onChange={(e) => setDiagnosis(e.target.value)}
                        placeholder="e.g. Acute Allergic Rhinitis, Intermittent Cardiac Palpitations, Childhood asthma"
                        className="w-full bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 rounded-xl py-2.5 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-slate-900"
                      />
                    </div>

                    {/* Drugs section */}
                    <div className="border-t border-slate-850/60 pt-4">
                      <span className="block text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Add Medicines to prescription card</span>
                      
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3 bg-[#070b14] p-3.5 rounded-xl border border-slate-850/60">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-450 mb-1">Drug Name / Molecule *</label>
                          <input
                            id="drug-name-input"
                            type="text"
                            value={medName}
                            onChange={(e) => setMedName(e.target.value)}
                            placeholder="e.g. Paracetamol, Amoxicillin"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-450 mb-1">Dosage strength *</label>
                          <input
                            id="drug-dosage-input"
                            type="text"
                            value={medDosage}
                            onChange={(e) => setMedDosage(e.target.value)}
                            placeholder="e.g. 500mg, 1 tablet, 5ml syrup"
                            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-1.5 px-2.5 text-xs text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">Frequency of Intake</label>
                          <select
                            id="drug-freq-input"
                            value={medFreq}
                            onChange={(e) => setMedFreq(e.target.value)}
                            className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg py-1.5 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-[#0a0f1d]"
                          >
                            <option value="Once a day">Once a day (morning)</option>
                            <option value="Twice a day">Twice a day (morning, night)</option>
                            <option value="Three times a day">Three times a day</option>
                            <option value="Every 8 hours">Every 8 hours</option>
                            <option value="As needed (PRN)">As needed (PRN)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-500 mb-1">Duration of Course</label>
                          <input
                            id="drug-duration-input"
                            type="text"
                            value={medDur}
                            onChange={(e) => setMedDur(e.target.value)}
                            placeholder="e.g. 5 days, 1 month"
                            className="w-full bg-slate-900 border border-slate-800 text-slate-100 rounded-lg py-1.5 px-2.5 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                          />
                        </div>

                        <div className="col-span-1 sm:col-span-2 pt-2 text-right">
                          <button
                            id="btn-register-drug"
                            type="button"
                            onClick={handleAddMed}
                            className="bg-blue-650 hover:bg-blue-600 hover:text-white transition-colors text-white text-xs font-bold py-1.5 px-3 rounded-lg flex items-center gap-1 ml-auto cursor-pointer shadow-md shadow-blue-500/5"
                          >
                            <Plus className="h-3.5 w-3.5" /> Append Drug
                          </button>
                        </div>
                      </div>

                      {/* Active Medicines table listing */}
                      <div className="bg-[#070b14] border border-slate-800 rounded-xl overflow-hidden mt-3 max-h-40 overflow-y-auto">
                        <table className="w-full text-left text-xs text-slate-200">
                          <thead className="bg-[#0f172a] text-slate-400 font-bold uppercase select-none border-b border-slate-850/60">
                            <tr>
                              <th className="py-2.5 px-4">Molecule / Name</th>
                              <th className="py-2.5 px-4">Dosage</th>
                              <th className="py-2.5 px-4">Frequency</th>
                              <th className="py-2.5 px-4">Duration</th>
                              <th className="py-2.5 px-4 text-right">Delete</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800 bg-[#0a0f1d] font-mono text-xs">
                            {medsList.map((med, index) => (
                              <tr key={index} className="hover:bg-slate-900/30 transition-colors">
                                <td className="py-2 px-4 text-white font-bold">{med.name}</td>
                                <td className="py-2 px-4 text-[#38bdf8] font-semibold">{med.dosage}</td>
                                <td className="py-2 px-4 text-slate-300">{med.frequency}</td>
                                <td className="py-2 px-4 text-slate-400">{med.duration}</td>
                                <td className="py-2 px-4 text-right">
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveMed(index)}
                                    className="text-red-400 hover:text-red-350 transition-colors font-bold focus:outline-none font-sans cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            ))}
                            {medsList.length === 0 && (
                              <tr>
                                <td colSpan={5} className="py-4 text-center text-slate-500 italic">No drugs append in this checklist card.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Dietary / Lifestyle Advice & Special Remarks</label>
                      <textarea
                        id="rx-advice"
                        value={advice}
                        onChange={(e) => setAdvice(e.target.value)}
                        placeholder="e.g. Ensure strict light diet, restrict heavy workout, review blood reports next Monday."
                        rows={3}
                        className="w-full bg-slate-900 border border-slate-800 focus:bg-[#070b14] text-slate-200 rounded-xl py-2 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                      />
                    </div>

                    <div className="pt-4 border-t border-slate-850 flex items-center justify-end gap-3">
                      <button
                        id="rx-cancel-btn"
                        type="button"
                        onClick={() => setActivePrescriptAppt(null)}
                        className="border border-slate-800 bg-transparent hover:bg-slate-900 text-slate-300 hover:text-white font-bold text-xs px-4 py-2.5 rounded-xl cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        id="rx-submit-btn"
                        type="submit"
                        disabled={loading}
                        className="bg-blue-650 hover:bg-blue-600 font-bold text-xs text-white px-5 py-2.5 rounded-xl shadow cursor-pointer shadow-blue-500/15"
                      >
                        {loading ? "Recording..." : "Register Prescription Core File"}
                      </button>
                    </div>

                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: PRESCRIPTIONS LIST LEDGER */}
        {activeTab === "prescriptions" && (
          <div>
            <div className="mb-6 animate-fade-in">
              <h2 className="text-2xl font-bold text-slate-900 font-sans tracking-tight">Prescriptions Log ledger</h2>
              <p className="text-sm text-slate-500">View official prescriptions printed and recorded by your care unit</p>
            </div>

            <div className="space-y-6">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="bg-white border border-slate-150 shadow-sm rounded-2xl p-6">
                  <div className="flex flex-col sm:flex-row justify-between border-b border-slate-100 pb-4 mb-4 gap-4 select-none">
                    <div>
                      <span className="bg-slate-100 text-slate-400 font-mono font-bold text-xs px-2 py-0.5 rounded uppercase tracking-wider">REF ID: {rx.id}</span>
                      <h4 className="font-extrabold text-base text-slate-900 mt-2">{rx.diagnosis}</h4>
                      <p className="text-slate-400 font-mono text-xs flex items-center gap-1 mt-1">
                        <Calendar className="h-3.5 w-3.5" /> Date Published: {rx.date}
                      </p>
                    </div>
                    <div className="text-left sm:text-right text-xs text-slate-700">
                      <p className="text-slate-400 uppercase tracking-widest font-bold">Diagnosed Patient</p>
                      <p className="font-bold text-slate-900 mt-1">{rx.patientName}</p>
                      <p className="text-slate-400 font-mono text-xs">Patient ID: {rx.patientId}</p>
                    </div>
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-slate-450 uppercase tracking-widest mb-2.5">Medicinals Registered</span>
                    <div className="bg-[#070b14] border border-slate-800 rounded-xl overflow-hidden">
                      <table className="w-full text-left text-xs text-slate-300">
                        <thead className="bg-[#0f172a] font-bold select-none text-slate-400 uppercase border-b border-slate-850/60">
                          <tr>
                            <th className="py-2 px-4">Molecule Name</th>
                            <th className="py-2 px-4">Dosage strength</th>
                            <th className="py-2 px-4">Frequency</th>
                            <th className="py-2 px-4">Duration</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-[#0a0f1d] font-mono text-slate-300">
                          {rx.medicines.map((med, idx) => (
                            <tr key={idx}>
                              <td className="py-2 px-4 font-bold text-white">{med.name}</td>
                              <td className="py-2 px-4 text-[#38bdf8] font-semibold">{med.dosage}</td>
                              <td className="py-2 px-4 text-slate-300">{med.frequency}</td>
                              <td className="py-2 px-4 text-slate-450">{med.duration}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {rx.advice && (
                    <div className="mt-4 p-3 bg-blue-950/40 border border-blue-900/30 text-blue-200 rounded-xl text-xs flex items-start gap-2 leading-relaxed">
                      <Heart className="h-4 w-4 text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block">Assigned Recovery Directive</span>
                        <span className="block mt-0.5 text-[11px] text-slate-350">{rx.advice}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {prescriptions.length === 0 && (
                <div className="bg-[#0a0f1d] border-2 border-dashed border-slate-800 rounded-2xl p-12 text-center text-slate-400">
                  <FileText className="h-8 w-8 mx-auto text-slate-600 mb-2" />
                  <p className="font-semibold text-sm">No recorded prescriptions found</p>
                  <p className="text-xs text-slate-500 mt-1">Approved consultations can be prescribed under "Care Schedule" tab.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: PRACTICE SETTINGS (PROFILE EDIT) */}
        {activeTab === "profile" && (
          <div>
            <div className="mb-6 col-span-1">
              <h2 className="text-2xl font-bold text-white tracking-tight">Your Practice Settings</h2>
              <p className="text-sm text-slate-400">Edit consultation prices, clinical details, availabilities, and registration parameters</p>
            </div>

            <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-md rounded-2xl p-6 md:p-8 max-w-4xl text-slate-200">
              <form className="space-y-6" onSubmit={handleUpdateProfile}>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Display name *</label>
                    <input
                      id="doc-profile-name"
                      type="text"
                      required
                      value={nameState}
                      onChange={(e) => setNameState(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Contact telephone</label>
                    <input
                      id="doc-profile-phone"
                      type="tel"
                      value={phoneState}
                      onChange={(e) => setPhoneState(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Clinical Specialization</label>
                    <input
                      id="doc-profile-specialty"
                      type="text"
                      required
                      value={specialization}
                      onChange={(e) => setSpecialization(e.target.value)}
                      placeholder="e.g. Cardiology, Dermatology, Pediatrics..."
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Academic Qualification credentials</label>
                    <input
                      id="doc-profile-qualification"
                      type="text"
                      required
                      value={qualification}
                      onChange={(e) => setQualification(e.target.value)}
                      placeholder="e.g. MBBS, MD, FACC"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Years of Experience</label>
                    <input
                      id="doc-profile-exp"
                      type="number"
                      required
                      value={experienceYears}
                      onChange={(e) => setExperienceYears(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Consultation Fee ($)</label>
                    <input
                      id="doc-profile-fee"
                      type="number"
                      required
                      value={consultationFee}
                      onChange={(e) => setConsultationFee(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Practice consultations Availability Hours</label>
                    <input
                      id="doc-profile-hours"
                      type="text"
                      required
                      value={availableHours}
                      onChange={(e) => setAvailableHours(e.target.value)}
                      placeholder="e.g. 09:00 AM - 05:00 PM"
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-6">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">Weekly Consulting Days</label>
                  <div className="flex flex-wrap gap-2 select-none">
                    {daysOfWeek.map((day) => {
                      const isSelected = availableDays.includes(day);
                      return (
                        <button
                          key={day}
                          id={`day-${day}`}
                          type="button"
                          onClick={() => toggleDaySelection(day)}
                          className={`px-3 py-2 border rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                            isSelected
                              ? "bg-blue-600 text-white border-blue-600 font-bold shadow shadow-blue-500/10"
                              : "bg-[#070b14] text-slate-400 border-slate-800 hover:border-slate-700"
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-6">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Practice Bio & Description</label>
                  <textarea
                    id="doc-profile-bio"
                    required
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={4}
                    placeholder="Short summary highlighting medical backgrounds, professional career achievements, clinical focus and patient care priorities."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3.5 text-slate-100 placeholder-slate-650 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                  />
                </div>

                <div className="border-t border-slate-800/80 pt-6 flex items-center justify-end">
                  <button
                    id="doc-profile-save-btn"
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-6 py-3 rounded-xl transition-all cursor-pointer shadow-md shadow-blue-500/10"
                  >
                    {loading ? "Re-saving bio credentials..." : "Publish professional profile"}
                  </button>
                </div>

              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
