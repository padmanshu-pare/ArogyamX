import { Router } from "express";
import { z } from "zod";
import { requireAuth, allowRoles } from "../middleware/auth.js";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";

const router = Router();
router.use(requireAuth, allowRoles("admin"));

router.get("/dashboard", async (_req, res, next) => {
  try {
    const [
      patients,
      doctors,
      verifiedDoctors,
      pendingDoctors,
      appointments,
      completedAppointments,
      cancelledAppointments
    ] = await Promise.all([
      User.countDocuments({ role: "patient" }),
      User.countDocuments({ role: "doctor" }),
      Doctor.countDocuments({ verificationStatus: "verified" }),
      Doctor.countDocuments({ verificationStatus: "pending" }),
      Appointment.countDocuments(),
      Appointment.countDocuments({ status: "completed" }),
      Appointment.countDocuments({ status: "cancelled" })
    ]);
    res.json({ metrics: { patients, doctors, verifiedDoctors, pendingDoctors, appointments, completedAppointments, cancelledAppointments } });
  } catch (error) {
    next(error);
  }
});

router.get("/doctors", async (req, res, next) => {
  try {
    const status = z.enum(["pending", "verified", "rejected"]).default("pending").parse(req.query.status);
    const doctors = await Doctor.find({ verificationStatus: status })
      .populate("userId", "name email isActive")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    res.json({ doctors: doctors.filter((doctor) => doctor.userId).map((doctor) => ({
      id: doctor._id,
      name: doctor.userId.name,
      email: doctor.userId.email,
      isActive: doctor.userId.isActive,
      specialization: doctor.specialization,
      qualifications: doctor.qualifications,
      experience: doctor.experience,
      verificationStatus: doctor.verificationStatus,
      createdAt: doctor.createdAt
    })) });
  } catch (error) {
    next(error);
  }
});

router.patch("/doctors/:id/verification", async (req, res, next) => {
  try {
    const input = z.object({
      status: z.enum(["verified", "rejected"])
    }).parse(req.body);
    const doctor = await Doctor.findByIdAndUpdate(
      req.params.id,
      { verificationStatus: input.status },
      { new: true, runValidators: true }
    ).populate("userId", "name email");
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found." });
    res.json({
      message: `Doctor profile marked ${input.status}.`,
      doctor: { id: doctor.id, name: doctor.userId.name, verificationStatus: doctor.verificationStatus }
    });
  } catch (error) {
    next(error);
  }
});

export default router;
