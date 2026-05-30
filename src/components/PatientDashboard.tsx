import React, { useState, useEffect } from "react";
import { API, AuthState } from "../lib/api";
import { Appointment, Prescription, User, DoctorProfile, PatientProfile } from "../types";
import { 
  Plus, Calendar, Mail, Phone, Clock, FileText, Search, User as UserIcon, 
  MapPin, AlertCircle, Heart, CheckCircle2, ClipboardPlus, SlidersHorizontal, LogOut 
} from "lucide-react";

interface PatientDashboardProps {
  user: User;
  onLogout: () => void;
}

export default function PatientDashboard({ user, onLogout }: PatientDashboardProps) {
  const [activeTab, setActiveTab] = useState<"book" | "appointments" | "prescriptions" | "profile">("book");
  const [doctors, setDoctors] = useState<(User & DoctorProfile)[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [profile, setProfile] = useState<PatientProfile | null>(null);

  // States for search and filtering
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSpecialty, setSelectedSpecialty] = useState("All");
  const [maxFee, setMaxFee] = useState<number>(200);

  // Profile Form States
  const [gender, setGender] = useState("");
  const [dob, setDob] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [allergiesInput, setAllergiesInput] = useState("");
  const [allergies, setAllergies] = useState<string[]>([]);
  const [historySelected, setHistorySelected] = useState<string[]>([]);
  const [phoneState, setPhoneState] = useState("");
  const [nameState, setNameState] = useState("");

  // Booking Form State
  const [selectedDoctor, setSelectedDoctor] = useState<(User & DoctorProfile) | null>(null);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [bookingType, setBookingType] = useState<Appointment["type"]>("First Visit");
  
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError: boolean } | null>(null);

  const medicalHistoryOptions = ["Diabetes", "Hypertension", "Asthma", "Heart disease", "Thyroid", "None"];

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const docsData = await API.getDoctors();
      setDoctors(docsData);

      const aptData = await API.getAppointments();
      setAppointments(aptData);

      const rxData = await API.getPrescriptions();
      setPrescriptions(rxData);

      const meResult = await API.getMe();
      if (meResult.profile) {
        const patProfile = meResult.profile as PatientProfile;
        setProfile(patProfile);
        setGender(patProfile.gender || "Not specified");
        setDob(patProfile.dateOfBirth || "");
        setBloodGroup(patProfile.bloodGroup || "Not specified");
        setAllergies(patProfile.allergies || []);
        setHistorySelected(patProfile.medicalHistory || []);
      }
      setNameState(meResult.user.name || "");
      setPhoneState(meResult.user.phone || "");
    } catch (err: any) {
      triggerMessage(err.message || "Failed to sync server records.", true);
    } finally {
      setLoading(false);
    }
  };

  const triggerMessage = (text: string, isError: boolean) => {
    setMessage({ text, isError });
    setTimeout(() => setMessage(null), 5000);
  };

  // Profile Edit Submission
  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await API.updatePatient(user.id, {
        name: nameState,
        phone: phoneState,
        gender,
        dateOfBirth: dob,
        bloodGroup,
        allergies,
        medicalHistory: historySelected
      });
      triggerMessage("Your health profile has been successfully saved.", false);
      
      const sessionUser = AuthState.getUser();
      if (sessionUser) {
        sessionUser.name = nameState;
        sessionUser.phone = phoneState;
        AuthState.setUser(sessionUser);
      }
      
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Failed to update profile", true);
    } finally {
      setLoading(false);
    }
  };

  // Booking submit
  const handleBookAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;

    if (!bookingDate || !bookingTime) {
      triggerMessage("Please select both a date and a preferred time slot.", true);
      return;
    }

    setLoading(true);
    try {
      await API.bookAppointment(
        selectedDoctor.userId,
        bookingDate,
        bookingTime,
        symptoms,
        bookingType
      );
      triggerMessage(`Appointment requested with ${selectedDoctor.name}. Status: Pending approval.`, false);
      
      // Cleanup
      setSelectedDoctor(null);
      setBookingDate("");
      setBookingTime("");
      setSymptoms("");
      setActiveTab("appointments");
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Failed to book appointment", true);
    } finally {
      setLoading(false);
    }
  };

  // Appointment cancel
  const handleCancelAppointment = async (id: string) => {
    if (!confirm("Are you sure you want to cancel this appointment request?")) return;
    try {
      setLoading(true);
      await API.updateAppointmentStatus(id, "cancelled");
      triggerMessage("Appointment has been successfully cancelled.", false);
      loadData();
    } catch (err: any) {
      triggerMessage(err.message || "Could not cancel appointment.", true);
    } finally {
      setLoading(false);
    }
  };

  // Allergy list helpers
  const handleAddAllergen = () => {
    if (!allergiesInput.trim()) return;
    if (!allergies.includes(allergiesInput.trim())) {
      setAllergies([...allergies, allergiesInput.trim()]);
    }
    setAllergiesInput("");
  };

  const handleRemoveAllergen = (item: string) => {
    setAllergies(allergies.filter(a => a !== item));
  };

  const toggleHistoryOption = (item: string) => {
    if (item === "None") {
      setHistorySelected(["None"]);
      return;
    }
    let updated = historySelected.filter(h => h !== "None");
    if (updated.includes(item)) {
      updated = updated.filter(h => h !== item);
    } else {
      updated.push(item);
    }
    setHistorySelected(updated.length === 0 ? ["None"] : updated);
  };

  // Filter computation
  const filteredDoctors = doctors.filter((doc) => {
    const matchesKeyword = 
      doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      doc.specialization.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.bio.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSpecialty = selectedSpecialty === "All" || doc.specialization === selectedSpecialty;
    const matchesFee = doc.consultationFee <= maxFee;
    return matchesKeyword && matchesSpecialty && matchesFee;
  });

  const uniqueSpecialties = Array.from(new Set(doctors.map(d => d.specialization)));

  return (
    <div className="min-h-screen bg-[#0f172a] flex flex-col md:flex-row font-sans text-slate-200">
      
      {/* Sidebar Nav */}
      <aside className="w-full md:w-64 bg-[#0a0f1d] text-slate-100 flex flex-col border-r border-slate-800/80">
        <div className="p-6 border-b border-slate-800/80 flex items-center gap-3 bg-[#070b14]">
          <div className="bg-blue-600 p-2 rounded-xl text-white">
            <Heart className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">Hale Clinic</h1>
            <p className="text-xs text-blue-400 font-mono">Patient Portal</p>
          </div>
        </div>

        {/* User Card */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-900/30 flex items-center gap-3">
          <div className="bg-slate-800 h-10 w-10 rounded-full flex items-center justify-center text-blue-400 font-bold border border-slate-700 uppercase">
            {user.name.substring(0, 2)}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold truncate text-white">{user.name}</p>
            <p className="text-xs text-slate-500 truncate font-mono">{user.email}</p>
          </div>
        </div>

        {/* Navigation links */}
        <nav className="flex-1 p-4 space-y-1.5">
          <button
            id="nav-book-btn"
            onClick={() => setActiveTab("book")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "book"
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/10 font-bold"
                : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <Search className="h-4 w-4" /> Find Doctors & Book
          </button>

          <button
            id="nav-appointments-btn"
            onClick={() => setActiveTab("appointments")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "appointments"
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/10 font-bold"
                : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <Calendar className="h-4 w-4" /> My Appointments
            {appointments.length > 0 && (
              <span className="ml-auto bg-slate-800 text-slate-300 text-xs px-2 py-0.5 rounded-full font-bold">
                {appointments.filter(a => a.status === "pending" || a.status === "approved").length}
              </span>
            )}
          </button>

          <button
            id="nav-prescriptions-btn"
            onClick={() => setActiveTab("prescriptions")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "prescriptions"
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/10 font-bold"
                : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <FileText className="h-4 w-4" /> Prescriptions
            {prescriptions.length > 0 && (
              <span className="ml-auto bg-blue-900/50 text-blue-400 text-xs px-2 py-0.5 rounded-full font-bold">
                {prescriptions.length}
              </span>
            )}
          </button>

          <button
            id="nav-profile-btn"
            onClick={() => setActiveTab("profile")}
            className={`w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-all flex items-center gap-3 cursor-pointer ${
              activeTab === "profile"
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/10 font-bold"
                : "text-slate-400 hover:bg-slate-800/60 hover:text-white"
            }`}
          >
            <UserIcon className="h-4 w-4" /> Medical Profile
          </button>
        </nav>

        {/* Logout section */}
        <div className="p-4 border-t border-slate-800/80">
          <button
            id="logout-btn"
            onClick={onLogout}
            className="w-full text-left text-xs font-semibold uppercase tracking-wider text-slate-400 hover:text-red-400 transition-colors py-2 flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="h-4 w-4 text-slate-400 hover:text-red-400" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-4 sm:p-8">
        
        {/* Banner Alert Toast */}
        {message && (
          <div
            id="status-message-banner"
            className={`mb-6 p-4 rounded-xl border flex items-start gap-3 shadow-md animate-fade-in ${
              message.isError
                ? "bg-red-950/60 text-red-200 border-red-900/55"
                : "bg-blue-950/60 text-blue-200 border-blue-900/55"
            }`}
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-sm">{message.isError ? "Error Alert" : "System Update"}</p>
              <p className="text-xs mt-0.5">{message.text}</p>
            </div>
          </div>
        )}

        {/* Tab 1: BOOKING & DOCTOR SEARCH */}
        {activeTab === "book" && (
          <div>
            <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Find Clinic Practitioners</h2>
                <p className="text-sm text-slate-500">Book professional outpatient clinic visits seamlessly</p>
              </div>
            </div>

            {/* Searching Filters Card */}
            <div className="bg-[#0a0f1d] p-5 rounded-2xl border border-slate-800/80 shadow-xl mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="col-span-1 md:col-span-2 relative">
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Search Clinicians</label>
                <div id="search-input-box" className="relative">
                  <Search className="absolute left-3.5 top-3.5 text-slate-500 h-4.5 w-4.5" />
                  <input
                    id="search-doctor-input"
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search doctor by name, bio, specialty..."
                    className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-sm text-slate-200 focus:bg-slate-900/85 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-transparent transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1.5">Specialization</label>
                <select
                  id="specialization-filter"
                  value={selectedSpecialty}
                  onChange={(e) => setSelectedSpecialty(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-slate-200 focus:bg-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-transparent transition-all"
                >
                  <option value="All">All Specializations</option>
                  {uniqueSpecialties.map((spec) => (
                    <option key={spec} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Max Consultation Fee (${maxFee})</label>
                <div className="flex items-center gap-3 mt-3">
                  <input
                    id="fee-slider"
                    type="range"
                    min="50"
                    max="250"
                    step="10"
                    value={maxFee}
                    onChange={(e) => setMaxFee(Number(e.target.value))}
                    className="w-full accent-blue-500 cursor-pointer"
                  />
                  <span className="text-xs font-mono font-bold text-slate-350">${maxFee}</span>
                </div>
              </div>
            </div>

            {/* Doctors Bento List Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredDoctors.map((doc) => (
                <div key={doc.userId} className="bg-[#0a0f1d] border border-slate-800/80 shadow-md rounded-2xl p-5 hover:border-slate-700/80 hover:shadow-lg transition-all relative flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between">
                      <div className="flex gap-4">
                        <div className="bg-blue-600/10 text-blue-400 h-12 w-12 rounded-xl flex items-center justify-center font-bold text-lg border border-blue-500/20 shrink-0">
                          {doc.name.replace("Dr. ", "").substring(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h3 className="font-bold text-base text-white">{doc.name}</h3>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="bg-blue-900/30 text-blue-300 text-xs px-2.5 py-0.5 rounded-full font-semibold border border-blue-800/30">
                              {doc.specialization}
                            </span>
                            <span className="text-xs font-mono text-slate-400">
                              ★ {doc.rating.toFixed(1)} Rating
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-lg font-bold text-white">${doc.consultationFee}</span>
                        <p className="text-xs text-slate-500">per visit</p>
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 mt-3.5 leading-relaxed italic line-clamp-3">
                      "{doc.bio}"
                    </p>

                    <div className="grid grid-cols-2 gap-3 mt-4 text-xs select-none">
                      <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-800/50">
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Qualification</span>
                        <span className="font-semibold text-slate-300">{doc.qualification}</span>
                      </div>
                      <div className="bg-slate-900/50 p-2 rounded-lg border border-slate-800/50">
                        <span className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">Experience</span>
                        <span className="font-semibold text-slate-300">{doc.experienceYears} Years</span>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-xs">
                      <Clock className="h-4 w-4 text-slate-500 shrink-0" />
                      <div className="text-slate-400">
                        <span className="font-semibold text-slate-300">Hours: </span>{doc.availableHours}
                      </div>
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-xs">
                      <Calendar className="h-4 w-4 text-slate-500 shrink-0" />
                      <div className="text-slate-400 truncate">
                        <span className="font-semibold text-slate-300">Days: </span>{doc.availableDays.join(", ")}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-850/80 flex items-center justify-end">
                    <button
                      id={`book-with-${doc.userId}`}
                      onClick={() => setSelectedDoctor(doc)}
                      className="bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-md shadow-blue-500/10"
                    >
                      <Plus className="h-3.5 w-3.5" /> Book Consultation
                    </button>
                  </div>
                </div>
              ))}

              {filteredDoctors.length === 0 && (
                <div className="col-span-1 lg:col-span-2 bg-[#0a0f1d] rounded-2xl border border-dashed border-slate-800/80 p-12 text-center text-slate-400">
                  <AlertCircle className="h-8 w-8 mx-auto text-slate-600 mb-2" />
                  <p className="font-semibold">No doctors found matching filters</p>
                  <p className="text-xs text-slate-500 mt-1">Try expanding your consultation budget or adjusting the search term.</p>
                </div>
              )}
            </div>

            {/* BOOKING ASSISTANCE MODAL DIALOG */}
            {selectedDoctor && (
              <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                <div id="booking-modal-box" className="bg-[#0a0f1d] rounded-2xl shadow-xl border border-slate-800/80 max-w-lg w-full overflow-hidden animate-scale-up text-slate-200">
                  <div className="bg-blue-600 p-5 text-white">
                    <h3 className="font-bold text-lg">Request Consultation Visit</h3>
                    <p className="text-xs text-blue-100 mt-1">With {selectedDoctor.name} ({selectedDoctor.specialization})</p>
                  </div>

                  <form className="p-6 space-y-4" onSubmit={handleBookAppointment}>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Appointment Date *</label>
                        <input
                          id="booking-date"
                          type="date"
                          required
                          value={bookingDate}
                          onChange={(e) => setBookingDate(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Preferred Slot *</label>
                        <select
                          id="booking-time"
                          required
                          value={bookingTime}
                          onChange={(e) => setBookingTime(e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-slate-900"
                        >
                          <option value="">Choose slot...</option>
                          <option value="09:00 AM">09:00 AM</option>
                          <option value="10:00 AM">10:00 AM</option>
                          <option value="11:00 AM">11:00 AM</option>
                          <option value="12:00 PM">12:00 PM</option>
                          <option value="02:00 PM">02:00 PM</option>
                          <option value="03:00 PM">03:00 PM</option>
                          <option value="04:00 PM">04:00 PM</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Consultation Type</label>
                      <div className="flex gap-4">
                        {["First Visit", "Follow Up", "Routine Checkup"].map((type) => (
                          <label key={type} className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                            <input
                              type="radio"
                              name="bookingType"
                              value={type}
                              checked={bookingType === type}
                              onChange={(e) => setBookingType(e.target.value as Appointment["type"])}
                              className="accent-blue-500 h-4 w-4"
                            />
                            <span>{type}</span>
                          </label>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">State Symptoms or Inquiry Instructions</label>
                      <textarea
                        id="booking-symptoms"
                        value={symptoms}
                        onChange={(e) => setSymptoms(e.target.value)}
                        placeholder="Explain any cardiovascular discomfort, child wellness demands, physical skin issue, etc."
                        rows={3}
                        className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2 px-3 text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:bg-slate-900"
                      />
                    </div>

                    <div className="bg-blue-950/40 border border-blue-900/40 rounded-xl p-3 flex items-center gap-3 mt-2">
                      <Clock className="h-5 w-5 text-blue-400 shrink-0" />
                      <div>
                        <span className="block text-xs font-bold text-blue-200">Clinician availability check</span>
                        <span className="text-[11px] text-blue-400/80 font-medium">Available: {selectedDoctor.availableDays.join(", ")} | {selectedDoctor.availableHours}</span>
                      </div>
                    </div>

                    <div className="pt-4 border-t border-slate-850/80 flex items-center justify-end gap-3">
                      <button
                        id="booking-cancel-modal"
                        type="button"
                        onClick={() => setSelectedDoctor(null)}
                        className="border border-slate-800 bg-transparent hover:bg-slate-900 text-slate-300 font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer"
                      >
                        Nevermind
                      </button>
                      <button
                        id="booking-submit-modal"
                        type="submit"
                        disabled={loading}
                        className="bg-blue-600 hover:bg-blue-500 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow cursor-pointer"
                      >
                        {loading ? "Transmitting..." : "Confirm Booking Request"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: APPOINTMENTS VIEW LIST */}
        {activeTab === "appointments" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white">Your Consultations</h2>
              <p className="text-sm text-slate-400">Track doctor responses, prescription releases, and outpatient bookings</p>
            </div>

            <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-900/50 text-[10px] uppercase font-bold text-slate-450 tracking-wider border-b border-slate-800/80">
                      <th className="py-4.5 px-6">Care Coordinator</th>
                      <th className="py-4.5 px-6">Type & Date</th>
                      <th className="py-4.5 px-6">Description of symptoms</th>
                      <th className="py-4.5 px-6">Current Status</th>
                      <th className="py-4.5 px-6">Coordinator Remarks</th>
                      <th className="py-4.5 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/65 text-sm">
                    {appointments.map((appt) => (
                      <tr key={appt.id} className="hover:bg-slate-900/35 transition-colors">
                        <td className="py-4 px-6">
                          <p className="font-semibold text-white">{appt.doctorName}</p>
                          <p className="text-xs text-slate-400 font-mono mt-0.5">{appt.doctorSpecialization}</p>
                        </td>
                        <td className="py-4 px-6 text-xs text-slate-350">
                          <p className="font-semibold text-slate-200 flex items-center gap-1.5">
                            <Calendar className="h-3.5 w-3.5 text-blue-450" /> {appt.date}
                          </p>
                          <p className="text-slate-500 font-mono mt-1 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> {appt.timeSlot} | {appt.type}
                          </p>
                        </td>
                        <td className="py-4 px-6 font-mono text-xs max-w-xs text-slate-300 truncate">
                          {appt.symptoms}
                        </td>
                        <td className="py-4 px-6">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                            appt.status === "pending"
                              ? "bg-amber-500/10 text-amber-400 border border-amber-900/30 text-[11px]"
                              : appt.status === "approved"
                              ? "bg-blue-500/10 text-blue-400 border border-blue-900/30 text-[11px]"
                              : appt.status === "completed"
                              ? "bg-emerald-500/10 text-emerald-400 border border-emerald-950/30 text-[11px]"
                              : "bg-red-500/10 text-red-400 border border-red-950/30 text-[11px]"
                          }`}>
                            {appt.status.toUpperCase()}
                          </span>
                        </td>
                        <td className="py-4 px-6 max-w-xs truncate text-xs text-slate-400 italic font-medium">
                          {appt.notes || "Awaiting updates"}
                        </td>
                        <td className="py-4 px-6 text-right font-mono">
                          {(appt.status === "pending" || appt.status === "approved") ? (
                            <button
                              id={`cancel-appt-${appt.id}`}
                              onClick={() => handleCancelAppointment(appt.id)}
                              className="text-red-400 hover:text-white border border-red-950 bg-transparent hover:bg-red-900/50 text-xs px-3 py-1.5 rounded-lg transition-all font-semibold cursor-pointer"
                            >
                              Cancel Call
                            </button>
                          ) : (
                            <span className="text-slate-600 text-xs">-</span>
                          )}
                        </td>
                      </tr>
                    ))}
 
                    {appointments.length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-slate-400">
                          <Calendar className="h-8 w-8 mx-auto text-slate-650 mb-2" />
                          <p className="font-semibold text-sm">No bookings recorded yet.</p>
                          <p className="text-xs text-slate-500 mt-0.5">Navigate to "Find Doctors & Book" to schedule a visit.</p>
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
 
        {/* Tab 3: PRESCRIPTIONS LIST */}
        {activeTab === "prescriptions" && (
          <div>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-white">Your Registered Prescriptions</h2>
              <p className="text-sm text-slate-400">Official medical instructions, medicines logs, and physical advice</p>
            </div>
 
            <div className="space-y-6">
              {prescriptions.map((rx) => (
                <div key={rx.id} className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl rounded-2xl overflow-hidden p-6 relative">
                  <div className="flex flex-col sm:flex-row justify-between border-b border-slate-800 pb-4 mb-4 gap-4">
                    <div>
                      <div className="text-xs font-mono font-bold text-[#38bdf8] bg-blue-950/40 border border-blue-900/30 px-2 py-0.5 rounded w-fit mb-1">REF: {rx.id}</div>
                      <h4 className="font-extrabold text-lg text-white">{rx.diagnosis}</h4>
                      <p className="text-xs text-slate-400 font-mono flex items-center gap-1.5 mt-0.5">
                        <Calendar className="h-3.5 w-3.5" /> Date: {rx.date}
                      </p>
                    </div>
                    <div className="text-left sm:text-right text-xs">
                      <p className="text-slate-550 uppercase tracking-wider font-semibold">Care Provider</p>
                      <p className="font-bold text-slate-200 mt-1">{rx.doctorName}</p>
                      <p className="text-xs text-slate-450 italic mt-0.5">Hale Healthcare Attendant</p>
                    </div>
                  </div>
 
                  <div>
                    <h5 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-2">
                      <ClipboardPlus className="h-4.5 w-4.5 text-blue-400" /> Prescribed Pharmacotherapy Checklist
                    </h5>
                    
                    <div className="bg-[#070b14] rounded-xl overflow-hidden border border-slate-800/60">
                      <table className="w-full text-left text-xs text-slate-350 min-w-full">
                        <thead className="bg-[#0f172a] text-slate-400 font-bold uppercase select-none">
                          <tr>
                            <th className="py-3 px-4">Medicine details</th>
                            <th className="py-3 px-4">Dosage amount</th>
                            <th className="py-3 px-4">Frequency of Intake</th>
                            <th className="py-3 px-4">Course duration</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800 bg-[#0a0f1d] font-mono">
                          {rx.medicines.map((med, index) => (
                            <tr key={index}>
                              <td className="py-2.5 px-4 font-bold text-white">{med.name}</td>
                              <td className="py-2.5 px-4 text-emerald-400">{med.dosage}</td>
                              <td className="py-2.5 px-4 text-slate-300">{med.frequency}</td>
                              <td className="py-2.5 px-4 text-slate-400">{med.duration}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
 
                  {rx.advice && (
                    <div className="mt-5 p-3.5 bg-blue-950/30 border border-blue-900/40 rounded-xl text-xs text-blue-300 flex items-start gap-2.5">
                      <AlertCircle className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold block text-blue-200">Physician Lifestyle Advice & Notes</span>
                        <span className="mt-1 block leading-relaxed text-blue-300/90">{rx.advice}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
 
              {prescriptions.length === 0 && (
                <div className="bg-[#0a0f1d] border border-dashed border-slate-800/80 rounded-2xl p-12 text-center text-slate-400">
                  <FileText className="h-8 w-8 mx-auto text-slate-600 mb-2" />
                  <p className="font-semibold">No medical prescriptions released.</p>
                  <p className="text-xs text-slate-500 mt-1">If your consultation has ended, your doctor will record prescriptions here.</p>
                </div>
              )}
            </div>
          </div>
        )}
 
        {/* Tab 4: HEALTH PROFILE SETTINGS */}
        {activeTab === "profile" && (
          <div>
            <div className="mb-6 col-span-1">
              <h2 className="text-2xl font-bold text-white">Your Medical profile & bio</h2>
              <p className="text-sm text-slate-400">Record chronic conditions, penicillin tolerances, and registration contact parameters</p>
            </div>
            <div className="bg-[#0a0f1d] border border-slate-800/80 shadow-xl rounded-2xl p-6 md:p-8 max-w-4xl">
              <form className="space-y-6" onSubmit={handleUpdateProfile}>
               
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Display name *</label>
                    <input
                      id="profile-name"
                      type="text"
                      required
                      value={nameState}
                      onChange={(e) => setNameState(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:bg-slate-900/90 rounded-xl py-2.5 px-3.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Contact phone</label>
                    <input
                      id="profile-phone"
                      type="tel"
                      value={phoneState}
                      onChange={(e) => setPhoneState(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:bg-slate-900/90 rounded-xl py-2.5 px-3.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Biological gender</label>
                    <select
                      id="profile-gender"
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:bg-slate-900/90 rounded-xl py-2.5 px-3.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    >
                      <option value="Not specified">Not specified</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Date of Birth</label>
                    <input
                      id="profile-dob"
                      type="date"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:bg-slate-900/90 rounded-xl py-2.5 px-3.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">ABO Blood Group</label>
                    <select
                      id="profile-blood"
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 focus:bg-slate-900/90 rounded-xl py-2.5 px-3.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    >
                      <option value="Not specified">Not specified</option>
                      <option value="A+">A+</option>
                      <option value="A-">A-</option>
                      <option value="B+">B+</option>
                      <option value="B-">B-</option>
                      <option value="AB+">AB+</option>
                      <option value="AB-">AB-</option>
                      <option value="O+">O+</ option>
                      <option value="O-">O-</option>
                    </select>
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-6">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Allergies (Penicillin, gluten, nuts, etc.)</label>
                  <div className="flex gap-2">
                    <input
                      id="profile-allergies-input"
                      type="text"
                      value={allergiesInput}
                      onChange={(e) => setAllergiesInput(e.target.value)}
                      placeholder="e.g. Penicillin, Pollen..."
                      className="flex-1 bg-slate-900 border border-slate-800 focus:bg-slate-900/90 rounded-xl py-2.5 px-3.5 text-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/40"
                    />
                    <button
                      id="btn-add-allergen"
                      type="button"
                      onClick={handleAddAllergen}
                      className="bg-slate-800 hover:bg-slate-705 border border-slate-700 hover:border-slate-600 text-slate-200 font-semibold text-xs px-4 rounded-xl transition-colors cursor-pointer"
                    >
                      Add Tag
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {allergies.map((item) => (
                      <span key={item} className="bg-amber-950/40 text-amber-300 border border-amber-900/30 rounded-lg text-xs font-semibold px-2.5 py-1 flex items-center gap-1.5 font-mono select-none">
                        {item}
                        <button
                          type="button"
                          onClick={() => handleRemoveAllergen(item)}
                          className="text-amber-500 hover:text-amber-350 font-bold focus:outline-none cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                    {allergies.length === 0 && (
                      <span className="text-xs text-slate-500 italic">No allergies listed.</span>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-6">
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2.5">Diagnosed medical conditions checklist</label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {medicalHistoryOptions.map((item) => {
                      const isChecked = historySelected.includes(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          onClick={() => toggleHistoryOption(item)}
                          className={`p-3 rounded-xl border text-left text-xs transition-all cursor-pointer ${
                            isChecked
                              ? "bg-blue-600/15 border-blue-500/45 text-blue-400 font-semibold"
                              : "bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-400"
                          }`}
                        >
                          <span className="block font-medium">{item}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="border-t border-slate-800/80 pt-6 flex items-center justify-end">
                  <button
                    id="profile-save-btn"
                    type="submit"
                    disabled={loading}
                    className="bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs px-6 py-3 rounded-xl transition-colors cursor-pointer shadow shadow-blue-500/10"
                  >
                    {loading ? "Saving to server..." : "Update Health Registry profile"}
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
