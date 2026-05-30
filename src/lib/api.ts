import { Appointment, Prescription, User, DoctorProfile, PatientProfile, DashboardStats } from "../types";

const TOKEN_KEY = "hms_token";
const USER_KEY = "hms_user";

export const AuthState = {
  getToken: () => localStorage.getItem(TOKEN_KEY),
  setToken: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  getUser: (): User | null => {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setUser: (user: User) => localStorage.setItem(USER_KEY, JSON.stringify(user)),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }
};

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = AuthState.getToken();
  const headers = new Headers(options.headers || {});
  
  headers.set("Content-Type", "application/json");
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(endpoint, {
    ...options,
    headers
  });

  if (!response.ok) {
    let errMsg = "An unknown server error occurred.";
    try {
      const data = await response.json();
      errMsg = data.error || errMsg;
    } catch {
      // Ignored
    }
    throw new Error(errMsg);
  }

  return response.json() as Promise<T>;
}

export const API = {
  // Authentication
  login: async (email: string, passwordString: string) => {
    const data = await request<{ token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password: passwordString })
    });
    AuthState.setToken(data.token);
    AuthState.setUser(data.user);
    return data;
  },

  register: async (name: string, email: string, passwordString: string, phone: string, role: string = "patient") => {
    const data = await request<{ token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password: passwordString, phone, role })
    });
    AuthState.setToken(data.token);
    AuthState.setUser(data.user);
    return data;
  },

  getMe: async () => {
    return request<{ user: User; profile: PatientProfile | DoctorProfile | null }>("/api/auth/me");
  },

  // Doctors
  getDoctors: async () => {
    return request<(User & DoctorProfile)[]>("/api/doctors");
  },

  createDoctor: async (data: any) => {
    return request<{ message: string; user: User }>("/api/doctors", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  updateDoctor: async (id: string, data: any) => {
    return request<{ message: string }>(`/api/doctors/${id}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  deleteDoctor: async (id: string) => {
    return request<{ message: string }>(`/api/doctors/${id}`, {
      method: "DELETE"
    });
  },

  // Patients
  getPatients: async () => {
    return request<(User & PatientProfile)[]>("/api/patients");
  },

  updatePatient: async (id: string, data: any) => {
    return request<{ message: string }>(`/api/patients/${id}`, {
      method: "PUT",
      body: JSON.stringify(data)
    });
  },

  deletePatient: async (id: string) => {
    return request<{ message: string }>(`/api/patients/${id}`, {
      method: "DELETE"
    });
  },

  // Appointments
  getAppointments: async () => {
    return request<Appointment[]>("/api/appointments");
  },

  bookAppointment: async (doctorId: string, date: string, timeSlot: string, symptoms: string, type: string) => {
    return request<Appointment>("/api/appointments", {
      method: "POST",
      body: JSON.stringify({ doctorId, date, timeSlot, symptoms, type })
    });
  },

  updateAppointmentStatus: async (id: string, status: Appointment["status"], notes?: string) => {
    return request<Appointment>(`/api/appointments/${id}`, {
      method: "PUT",
      body: JSON.stringify({ status, notes })
    });
  },

  deleteAppointment: async (id: string) => {
    return request<{ message: string }>(`/api/appointments/${id}`, {
      method: "DELETE"
    });
  },

  // Prescriptions
  getPrescriptions: async () => {
    return request<Prescription[]>("/api/prescriptions");
  },

  createPrescription: async (data: { appointmentId: string; patientId: string; diagnosis: string; medicines: any[]; advice: string }) => {
    return request<Prescription>("/api/prescriptions", {
      method: "POST",
      body: JSON.stringify(data)
    });
  },

  // Stats Analytics
  getStats: async () => {
    return request<DashboardStats>("/api/stats");
  }
};
