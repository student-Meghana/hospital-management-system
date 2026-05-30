import fs from "fs";
import path from "path";
import { User, PatientProfile, DoctorProfile, Appointment, Prescription } from "../src/types";

// DB file path
const DB_FILE = path.join(process.cwd(), "hospital_db.json");

interface DBStructure {
  users: User[];
  passwords: Record<string, string>; // userId -> password string
  patients: PatientProfile[];
  doctors: DoctorProfile[];
  appointments: Appointment[];
  prescriptions: Prescription[];
}

const DEFAULT_DB: DBStructure = {
  users: [
    {
      id: "admin-1",
      email: "admin@hospital.com",
      role: "admin",
      name: "System Administrator",
      phone: "+1 (555) 019-2831",
      createdAt: new Date().toISOString()
    },
    {
      id: "doc-1",
      email: "sarah.connor@hospital.com",
      role: "doctor",
      name: "Dr. Sarah Connor",
      phone: "+1 (555) 014-9988",
      createdAt: new Date().toISOString()
    },
    {
      id: "doc-2",
      email: "robert.chen@hospital.com",
      role: "doctor",
      name: "Dr. Robert Chen",
      phone: "+1 (555) 018-7722",
      createdAt: new Date().toISOString()
    },
    {
      id: "doc-3",
      email: "emily.stone@hospital.com",
      role: "doctor",
      name: "Dr. Emily Stone",
      phone: "+1 (555) 012-3344",
      createdAt: new Date().toISOString()
    },
    {
      id: "pat-1",
      email: "alice@gmail.com",
      role: "patient",
      name: "Alice Smith",
      phone: "+1 (555) 017-7755",
      createdAt: new Date().toISOString()
    },
    {
      id: "pat-2",
      email: "bob@gmail.com",
      role: "patient",
      name: "Bob Johnson",
      phone: "+1 (555) 011-2233",
      createdAt: new Date().toISOString()
    }
  ],
  passwords: {
    "admin-1": "Admin123",
    "doc-1": "Doctor123",
    "doc-2": "Doctor123",
    "doc-3": "Doctor123",
    "pat-1": "Patient123",
    "pat-2": "Patient123"
  },
  patients: [
    {
      userId: "pat-1",
      gender: "Female",
      dateOfBirth: "1992-04-12",
      bloodGroup: "O+",
      allergies: ["Penicillin", "Peanuts"],
      medicalHistory: ["None"]
    },
    {
      userId: "pat-2",
      gender: "Male",
      dateOfBirth: "1985-11-23",
      bloodGroup: "A-",
      allergies: ["Sulfa drugs"],
      medicalHistory: ["Hypertension"]
    }
  ],
  doctors: [
    {
      userId: "doc-1",
      specialization: "Cardiology",
      experienceYears: 12,
      qualification: "MD, FACC",
      consultationFee: 150,
      availableDays: ["Monday", "Wednesday", "Friday"],
      availableHours: "09:00 AM - 01:00 PM",
      bio: "Expert cardiologist specializing in non-invasive imaging, heart failure management, and preventive cardiovascular care.",
      rating: 4.9
    },
    {
      userId: "doc-2",
      specialization: "Pediatrics",
      experienceYears: 8,
      qualification: "MD, FAAP",
      consultationFee: 120,
      availableDays: ["Tuesday", "Thursday"],
      availableHours: "10:00 AM - 04:00 PM",
      bio: "Dedicated pediatrician with a passion for childhood development, immunizations, and pediatric asthma management.",
      rating: 4.8
    },
    {
      userId: "doc-3",
      specialization: "Dermatology",
      experienceYears: 15,
      qualification: "MD, FAAD",
      consultationFee: 180,
      availableDays: ["Monday", "Tuesday", "Thursday"],
      availableHours: "01:00 PM - 05:00 PM",
      bio: "Board-certified dermatologist specializing in medical, surgical, and cosmetic dermatology, skin cancer screenings, and clinical acne therapies.",
      rating: 5.0
    }
  ],
  appointments: [
    {
      id: "apt-1",
      patientId: "pat-1",
      patientName: "Alice Smith",
      doctorId: "doc-1",
      doctorName: "Dr. Sarah Connor",
      doctorSpecialization: "Cardiology",
      date: "2026-06-03",
      timeSlot: "10:00 AM",
      status: "approved",
      symptoms: "Unusual cardiac palpitations over the last 3 days after cardiovascular exercise.",
      type: "First Visit",
      createdAt: new Date().toISOString()
    },
    {
      id: "apt-2",
      patientId: "pat-2",
      patientName: "Bob Johnson",
      doctorId: "doc-2",
      doctorName: "Dr. Robert Chen",
      doctorSpecialization: "Pediatrics",
      date: "2026-05-25",
      timeSlot: "02:00 PM",
      status: "completed",
      symptoms: "Routine health checkup for annual child-wellness assessment.",
      type: "Routine Checkup",
      notes: "Patient is healthy. Advised regular exercises and healthy vitamin diet.",
      createdAt: new Date().toISOString()
    }
  ],
  prescriptions: [
    {
      id: "rx-1",
      appointmentId: "apt-2",
      patientId: "pat-2",
      patientName: "Bob Johnson",
      doctorId: "doc-2",
      doctorName: "Dr. Robert Chen",
      date: "2026-05-25",
      diagnosis: "General Wellness Checklist",
      medicines: [
        {
          name: "Multivitamin Gummies",
          dosage: "1 gummy",
          frequency: "Once a day",
          duration: "30 days"
        }
      ],
      advice: "Drink plenty of water and maintain 8 hours of sleep cycle."
    }
  ]
};

// Thread-safe-ish load and save helpers
function loadDB(): DBStructure {
  try {
    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error("Failed to read DB file, reverting to default:", err);
  }
  // Initialize file
  saveDB(DEFAULT_DB);
  return DEFAULT_DB;
}

function saveDB(db: DBStructure) {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write to DB file:", err);
  }
}

export const Database = {
  // Readers
  getUsers: () => loadDB().users,
  getPasswords: () => loadDB().passwords,
  getPatients: () => loadDB().patients,
  getDoctors: () => loadDB().doctors,
  getAppointments: () => loadDB().appointments,
  getPrescriptions: () => loadDB().prescriptions,

  // Operations
  findUserByEmail: (email: string) => {
    return loadDB().users.find((u) => u.email.toLowerCase() === email.toLowerCase());
  },

  verifyCredentials: (email: string, passwordString: string): User | null => {
    const db = loadDB();
    const user = db.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
    if (user && db.passwords[user.id] === passwordString) {
      return user;
    }
    return null;
  },

  createUser: (user: Omit<User, "id" | "createdAt">, passwordString: string): User => {
    const db = loadDB();
    const newId = `${user.role === "patient" ? "pat" : user.role === "doctor" ? "doc" : "admin"}-${Date.now()}`;
    const newUser: User = {
      ...user,
      id: newId,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    db.passwords[newId] = passwordString;

    if (user.role === "patient") {
      db.patients.push({
        userId: newId,
        gender: "Not specified",
        dateOfBirth: "",
        bloodGroup: "Not specified",
        allergies: [],
        medicalHistory: []
      });
    } else if (user.role === "doctor") {
      db.doctors.push({
        userId: newId,
        specialization: "General Physician",
        experienceYears: 0,
        qualification: "MBBS",
        consultationFee: 50,
        availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        availableHours: "09:00 AM - 05:00 PM",
        bio: "General clinical physician dedicated to basic medical consults.",
        rating: 4.5
      });
    }

    saveDB(db);
    return newUser;
  },

  updatePatientProfile: (userId: string, updates: Partial<PatientProfile> & { name?: string; phone?: string }): DBStructure => {
    const db = loadDB();
    
    // Update basic user details
    const userIdx = db.users.findIndex(u => u.id === userId);
    if (userIdx !== -1) {
      if (updates.name) db.users[userIdx].name = updates.name;
      if (updates.phone) db.users[userIdx].phone = updates.phone;
    }

    // Update patient profile details
    const patIdx = db.patients.findIndex(p => p.userId === userId);
    if (patIdx !== -1) {
      db.patients[patIdx] = {
        ...db.patients[patIdx],
        gender: updates.gender ?? db.patients[patIdx].gender,
        dateOfBirth: updates.dateOfBirth ?? db.patients[patIdx].dateOfBirth,
        bloodGroup: updates.bloodGroup ?? db.patients[patIdx].bloodGroup,
        allergies: updates.allergies ?? db.patients[patIdx].allergies,
        medicalHistory: updates.medicalHistory ?? db.patients[patIdx].medicalHistory,
      };
    } else {
      db.patients.push({
        userId,
        gender: updates.gender ?? "Not specified",
        dateOfBirth: updates.dateOfBirth ?? "",
        bloodGroup: updates.bloodGroup ?? "Not specified",
        allergies: updates.allergies ?? [],
        medicalHistory: updates.medicalHistory ?? []
      });
    }

    saveDB(db);
    return db;
  },

  updateDoctorProfile: (userId: string, updates: Partial<DoctorProfile> & { name?: string; phone?: string; password?: string }): DBStructure => {
    const db = loadDB();
    
    // Update basic user details
    const userIdx = db.users.findIndex(u => u.id === userId);
    if (userIdx !== -1) {
      if (updates.name) db.users[userIdx].name = updates.name;
      if (updates.phone) db.users[userIdx].phone = updates.phone;
    }

    if (updates.password) {
      db.passwords[userId] = updates.password;
    }

    // Update doctor profile details
    const docIdx = db.doctors.findIndex(d => d.userId === userId);
    if (docIdx !== -1) {
      db.doctors[docIdx] = {
        ...db.doctors[docIdx],
        specialization: updates.specialization ?? db.doctors[docIdx].specialization,
        experienceYears: updates.experienceYears ?? db.doctors[docIdx].experienceYears,
        qualification: updates.qualification ?? db.doctors[docIdx].qualification,
        consultationFee: updates.consultationFee ?? db.doctors[docIdx].consultationFee,
        availableDays: updates.availableDays ?? db.doctors[docIdx].availableDays,
        availableHours: updates.availableHours ?? db.doctors[docIdx].availableHours,
        bio: updates.bio ?? db.doctors[docIdx].bio,
        rating: updates.rating ?? db.doctors[docIdx].rating,
      };
    }

    saveDB(db);
    return db;
  },

  createDoctorByAdmin: (doctorUser: Omit<User, "id" | "createdAt">, doctorProfile: Omit<DoctorProfile, "userId">, passwordString: string): User => {
    const db = loadDB();
    const newId = `doc-${Date.now()}`;
    const newUser: User = {
      ...doctorUser,
      id: newId,
      createdAt: new Date().toISOString()
    };

    db.users.push(newUser);
    db.passwords[newId] = passwordString;
    db.doctors.push({
      ...doctorProfile,
      userId: newId
    });

    saveDB(db);
    return newUser;
  },

  deleteDoctorByAdmin: (userId: string) => {
    const db = loadDB();
    db.users = db.users.filter(u => u.id !== userId);
    db.doctors = db.doctors.filter(d => d.userId !== userId);
    db.appointments = db.appointments.filter(a => a.doctorId !== userId);
    db.prescriptions = db.prescriptions.filter(p => p.doctorId !== userId);
    delete db.passwords[userId];
    saveDB(db);
  },

  deletePatientByAdmin: (userId: string) => {
    const db = loadDB();
    db.users = db.users.filter(u => u.id !== userId);
    db.patients = db.patients.filter(p => p.userId !== userId);
    db.appointments = db.appointments.filter(a => a.patientId !== userId);
    db.prescriptions = db.prescriptions.filter(p => p.patientId !== userId);
    delete db.passwords[userId];
    saveDB(db);
  },

  deleteAppointmentByAdmin: (aptId: string) => {
    const db = loadDB();
    db.appointments = db.appointments.filter(a => a.id !== aptId);
    db.prescriptions = db.prescriptions.filter(p => p.appointmentId !== aptId);
    saveDB(db);
  },

  createAppointment: (appointment: Omit<Appointment, "id" | "createdAt">): Appointment => {
    const db = loadDB();
    const newApt: Appointment = {
      ...appointment,
      id: `apt-${Date.now()}`,
      createdAt: new Date().toISOString()
    };

    db.appointments.push(newApt);
    saveDB(db);
    return newApt;
  },

  updateAppointmentStatus: (appointmentId: string, status: Appointment["status"], notes?: string): Appointment | null => {
    const db = loadDB();
    const idx = db.appointments.findIndex(a => a.id === appointmentId);
    if (idx !== -1) {
      db.appointments[idx] = {
        ...db.appointments[idx],
        status
      };
      if (notes !== undefined) {
        db.appointments[idx].notes = notes;
      }
      saveDB(db);
      return db.appointments[idx];
    }
    return null;
  },

  createPrescription: (prescription: Omit<Prescription, "id" | "date">): Prescription => {
    const db = loadDB();
    const newRx: Prescription = {
      ...prescription,
      id: `rx-${Date.now()}`,
      date: new Date().toISOString().split("T")[0]
    };

    db.prescriptions.push(newRx);
    
    // Also auto-complete the corresponding appointment!
    const aptIdx = db.appointments.findIndex(a => a.id === prescription.appointmentId);
    if (aptIdx !== -1) {
      db.appointments[aptIdx].status = "completed";
    }

    saveDB(db);
    return newRx;
  }
};
