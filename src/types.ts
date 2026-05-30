export type UserRole = "admin" | "doctor" | "patient";

export interface User {
  id: string;
  email: string;
  role: UserRole;
  name: string;
  phone: string;
  createdAt: string;
}

export interface PatientProfile {
  userId: string;
  gender: string;
  dateOfBirth: string;
  bloodGroup: string;
  allergies: string[];
  medicalHistory: string[];
}

export interface DoctorProfile {
  userId: string;
  specialization: string;
  experienceYears: number;
  qualification: string;
  consultationFee: number;
  availableDays: string[];
  availableHours: string;
  bio: string;
  rating: number;
}

export interface Appointment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  doctorSpecialization: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g., "10:00 AM"
  status: "pending" | "approved" | "completed" | "cancelled";
  symptoms: string;
  type: "First Visit" | "Follow Up" | "Routine Checkup";
  notes?: string;
  createdAt: string;
}

export interface Medicine {
  name: string;
  dosage: string;      // e.g., "500mg"
  frequency: string;   // e.g., "Once a day", "Twice a day", "Three times a day"
  duration: string;    // e.g., "5 days"
}

export interface Prescription {
  id: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  doctorId: string;
  doctorName: string;
  date: string;
  diagnosis: string;
  medicines: Medicine[];
  advice?: string;
}

export interface DashboardStats {
  totalPatients: number;
  totalDoctors: number;
  totalAppointments: number;
  completedAppointments: number;
  pendingAppointments: number;
  revenue: number;
}
