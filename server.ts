import express, { Response } from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { Database } from "./server/db";
import { authenticateJWT, requireRole, generateToken, AuthenticatedRequest } from "./server/auth";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON packages
  app.use(express.json());

  // ==========================================
  // Auth API Endpoints
  // ==========================================

  // Register a patient (or admin, or doctors by admin)
  app.post("/api/auth/register", (req, res) => {
    try {
      const { email, password, name, phone, role } = req.body;

      if (!email || !password || !name) {
         res.status(400).json({ error: "Email, password, and name are required." });
         return;
      }

      const existing = Database.findUserByEmail(email);
      if (existing) {
         res.status(400).json({ error: "User with this email already exists." });
         return;
      }

      const assignedRole = role === "admin" || role === "doctor" ? role : "patient";
      
      const user = Database.createUser({
        email,
        name,
        phone: phone || "",
        role: assignedRole
      }, password);

      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      });

      res.status(201).json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          name: user.name,
          phone: user.phone
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Registration failed" });
    }
  });

  // Login
  app.post("/api/auth/login", (req, res) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
         res.status(400).json({ error: "Email and password are required." });
         return;
      }

      const user = Database.verifyCredentials(email, password);
      if (!user) {
         res.status(401).json({ error: "Invalid email or password." });
         return;
      }

      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name
      });

      res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
          name: user.name,
          phone: user.phone
        }
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Login failed" });
    }
  });

  // Validate JWT / Fetch current user details
  app.get("/api/auth/me", authenticateJWT, (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
         res.status(401).json({ error: "Not authenticated" });
         return;
      }

      const users = Database.getUsers();
      const userObj = users.find(u => u.id === req.user!.id);
      if (!userObj) {
         res.status(404).json({ error: "User not found" });
         return;
      }

      // If patient, fetch patient details
      let profile: any = null;
      if (userObj.role === "patient") {
        profile = Database.getPatients().find(p => p.userId === userObj.id) || null;
      } else if (userObj.role === "doctor") {
        profile = Database.getDoctors().find(d => d.userId === userObj.id) || null;
      }

      res.json({
        user: {
          id: userObj.id,
          email: userObj.email,
          role: userObj.role,
          name: userObj.name,
          phone: userObj.phone,
          createdAt: userObj.createdAt
        },
        profile
      });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to load current profile" });
    }
  });

  // ==========================================
  // Doctors API Endpoints
  // ==========================================

  // List all doctors with their medical descriptions
  app.get("/api/doctors", (req, res) => {
    try {
      const users = Database.getUsers().filter(u => u.role === "doctor");
      const profiles = Database.getDoctors();

      const doctorsWithProfiles = users.map(user => {
        const pf = profiles.find(p => p.userId === user.id) || {
          specialization: "General Physician",
          experienceYears: 0,
          qualification: "MBBS",
          consultationFee: 50,
          availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          availableHours: "09:00 AM - 05:00 PM",
          bio: "General physician profile.",
          rating: 4.5
        };
        return {
          ...user,
          ...pf
        };
      });

      res.json(doctorsWithProfiles);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to load doctors list" });
    }
  });

  // Create doctor (Admin only)
  app.post("/api/doctors", authenticateJWT, requireRole(["admin"]), (req, res) => {
    try {
      const { email, password, name, phone, specialization, experienceYears, qualification, consultationFee, availableDays, availableHours, bio } = req.body;

      if (!email || !password || !name) {
         res.status(400).json({ error: "Email, password, and name are required." });
         return;
      }

      const existing = Database.findUserByEmail(email);
      if (existing) {
         res.status(400).json({ error: "A user with this email already exists." });
         return;
      }

      const user = Database.createDoctorByAdmin(
        { email, name, phone: phone || "", role: "doctor" },
        {
          specialization: specialization || "General Physician",
          experienceYears: Number(experienceYears) || 0,
          qualification: qualification || "MBBS",
          consultationFee: Number(consultationFee) || 50,
          availableDays: availableDays || ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          availableHours: availableHours || "09:00 AM - 05:00 PM",
          bio: bio || "",
          rating: 4.5
        },
        password
      );

      res.status(201).json({ message: "Doctor created successfully", user });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to create doctor profile" });
    }
  });

  // Update doctor profile (Admin or Doctor self)
  app.put("/api/doctors/:id", authenticateJWT, (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      if (!req.user) {
         res.status(401).json({ error: "Not authenticated" });
         return;
      }

      // Only Admin or the Doctor themselves can update
      if (req.user.role !== "admin" && req.user.id !== id) {
         res.status(403).json({ error: "Forbidden: You can only update your own profile" });
         return;
      }

      const { name, phone, password, specialization, experienceYears, qualification, consultationFee, availableDays, availableHours, bio } = req.body;

      Database.updateDoctorProfile(id, {
        name,
        phone,
        password,
        specialization,
        experienceYears: experienceYears ? Number(experienceYears) : undefined,
        qualification,
        consultationFee: consultationFee ? Number(consultationFee) : undefined,
        availableDays,
        availableHours,
        bio
      });

      res.json({ message: "Doctor profile updated successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to update profile" });
    }
  });

  // Delete doctor (Admin only)
  app.delete("/api/doctors/:id", authenticateJWT, requireRole(["admin"]), (req, res) => {
    try {
      Database.deleteDoctorByAdmin(req.params.id);
      res.json({ message: "Doctor and related appointment records deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to delete doctor entry" });
    }
  });

  // ==========================================
  // Patients API Endpoints
  // ==========================================

  // List all patients (Admin or Doctor)
  app.get("/api/patients", authenticateJWT, requireRole(["admin", "doctor"]), (req, res) => {
    try {
      const users = Database.getUsers().filter(u => u.role === "patient");
      const profiles = Database.getPatients();

      const patientsWithProfiles = users.map(user => {
        const pf = profiles.find(p => p.userId === user.id) || {
          gender: "Not specified",
          dateOfBirth: "",
          bloodGroup: "Not specified",
          allergies: [],
          medicalHistory: []
        };
        return {
          ...user,
          ...pf
        };
      });

      res.json(patientsWithProfiles);
    } catch (err: any) {
      res.status(500).json({ error: "Failed to query patient list" });
    }
  });

  // Update patient profile (Admin or Patient self)
  app.put("/api/patients/:id", authenticateJWT, (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      if (!req.user) {
         res.status(401).json({ error: "Not authenticated" });
         return;
      }

      // Only patient self or Admin can update profile
      if (req.user.role !== "admin" && req.user.id !== id) {
         res.status(403).json({ error: "Forbidden: You can only edit your own details." });
         return;
      }

      const { name, phone, gender, dateOfBirth, bloodGroup, allergies, medicalHistory } = req.body;

      Database.updatePatientProfile(id, {
        name,
        phone,
        gender,
        dateOfBirth,
        bloodGroup,
        allergies,
        medicalHistory
      });

      res.json({ message: "Patient details recorded successfully" });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to save profile" });
    }
  });

  // Delete Patient (Admin only)
  app.delete("/api/patients/:id", authenticateJWT, requireRole(["admin"]), (req, res) => {
    try {
      Database.deletePatientByAdmin(req.params.id);
      res.json({ message: "Patient and appointments history deleted successfully." });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to remove patient" });
    }
  });

  // ==========================================
  // Appointments API Endpoints
  // ==========================================

  // Get appointments (role filtered)
  app.get("/api/appointments", authenticateJWT, (req: AuthenticatedRequest, res) => {
    try {
      if (!req.user) {
         res.status(401).json({ error: "Credentials expired" });
         return;
      }

      const list = Database.getAppointments();

      if (req.user.role === "admin") {
        res.json(list);
      } else if (req.user.role === "doctor") {
        res.json(list.filter((a) => a.doctorId === req.user!.id));
      } else {
        res.json(list.filter((a) => a.patientId === req.user!.id));
      }
    } catch (err: any) {
      res.status(500).json({ error: "Failed to list appointments" });
    }
  });

  // Book custom appointment (Patient only)
  app.post("/api/appointments", authenticateJWT, requireRole(["patient"]), (req: AuthenticatedRequest, res) => {
    try {
      const { doctorId, date, timeSlot, symptoms, type } = req.body;

      if (!doctorId || !date || !timeSlot) {
         res.status(400).json({ error: "Doctor information, date, and timeslots are required." });
         return;
      }

      // Fetch doctor details to store snapshot
      const docUser = Database.getUsers().find(u => u.id === doctorId);
      const docProfile = Database.getDoctors().find(d => d.userId === doctorId);

      if (!docUser) {
         res.status(404).json({ error: "Selected doctor profile does not exist or has been removed." });
         return;
      }

      const activeApt = Database.createAppointment({
        patientId: req.user!.id,
        patientName: req.user!.name,
        doctorId: docUser.id,
        doctorName: docUser.name,
        doctorSpecialization: docProfile?.specialization || "General Physician",
        date,
        timeSlot,
        status: "pending",
        symptoms: symptoms || "General healthcare inquiry",
        type: type || "First Visit"
      });

      res.status(201).json(activeApt);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Booking failed" });
    }
  });

  // Update appointment status (Admin: edit any, Doctor: approve/complete/notes, Patient: cancel self)
  app.put("/api/appointments/:id", authenticateJWT, (req: AuthenticatedRequest, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      if (!req.user) {
         res.status(401).json({ error: "Auth session error" });
         return;
      }

      const list = Database.getAppointments();
      const apt = list.find(a => a.id === id);

      if (!apt) {
         res.status(404).json({ error: "Appointment booking not found" });
         return;
      }

      // Check role authorization to edit
      if (req.user.role === "patient") {
        if (apt.patientId !== req.user.id) {
           res.status(403).json({ error: "Forbidden: Not your appointment." });
           return;
        }
        if (status !== "cancelled") {
           res.status(400).json({ error: "Patients may only cancel appointments." });
           return;
        }
      } else if (req.user.role === "doctor") {
        if (apt.doctorId !== req.user.id) {
           res.status(403).json({ error: "Forbidden: This scheduling belongs to another clinician." });
           return;
        }
      }

      const updated = Database.updateAppointmentStatus(id, status, notes);
      res.json(updated);
    } catch (err: any) {
      res.status(500).json({ error: "Could not update appointment" });
    }
  });

  // Delete Appointment (Admin only)
  app.delete("/api/appointments/:id", authenticateJWT, requireRole(["admin"]), (req, res) => {
    try {
      Database.deleteAppointmentByAdmin(req.params.id);
      res.json({ message: "Appointment entry deleted successfully" });
    } catch (err: any) {
      res.status(500).json({ error: "Deletion failed" });
    }
  });

  // ==========================================
  // Prescriptions API Endpoints
  // ==========================================

  // Get prescriptions (role filtered)
  app.get("/api/prescriptions", authenticateJWT, (req: AuthenticatedRequest, res) => {
    try {
      const list = Database.getPrescriptions();

      if (req.user!.role === "admin") {
        res.json(list);
      } else if (req.user!.role === "doctor") {
        res.json(list.filter(p => p.doctorId === req.user!.id));
      } else {
        res.json(list.filter(p => p.patientId === req.user!.id));
      }
    } catch (err: any) {
      res.status(500).json({ error: "Failed to list clinic prescriptions" });
    }
  });

  // Write new prescription (Doctor only)
  app.post("/api/prescriptions", authenticateJWT, requireRole(["doctor"]), (req: AuthenticatedRequest, res) => {
    try {
      const { appointmentId, patientId, diagnosis, medicines, advice } = req.body;

      if (!appointmentId || !patientId || !diagnosis || !medicines) {
         res.status(400).json({ error: "Appointment ID, patient information, diagnosis, and prescription details are required." });
         return;
      }

      // Validate patient matching
      const patient = Database.getUsers().find(u => u.id === patientId);
      if (!patient) {
         res.status(404).json({ error: "Patient profile not found" });
         return;
      }

      const newRx = Database.createPrescription({
        appointmentId,
        patientId,
        patientName: patient.name,
        doctorId: req.user!.id,
        doctorName: req.user!.name,
        diagnosis,
        medicines,
        advice: advice || ""
      });

      res.status(201).json(newRx);
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to publish prescription" });
    }
  });

  // ==========================================
  // System Analytics Statistics API Endpoints
  // ==========================================

  // Admin and Clinician Stats
  app.get("/api/stats", authenticateJWT, requireRole(["admin", "doctor"]), (req, res) => {
    try {
      const patients = Database.getUsers().filter(u => u.role === "patient").length;
      const doctors = Database.getUsers().filter(u => u.role === "doctor").length;
      const appointments = Database.getAppointments();
      
      const completed = appointments.filter(a => a.status === "completed").length;
      const pending = appointments.filter(a => a.status === "pending").length;

      // consultation fees summation
      const doctorsList = Database.getDoctors();
      const revenue = appointments
        .filter(a => a.status === "completed")
        .reduce((sum, appt) => {
          const docPrice = doctorsList.find(d => d.userId === appt.doctorId)?.consultationFee || 100;
          return sum + docPrice;
        }, 0);

      res.json({
        totalPatients: patients,
        totalDoctors: doctors,
        totalAppointments: appointments.length,
        completedAppointments: completed,
        pendingAppointments: pending,
        revenue
      });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to generate dashboard analytics" });
    }
  });

  // Serve static files when production build is run
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hospital Server is up & running on http://localhost:${PORT}`);
  });
}

startServer();
