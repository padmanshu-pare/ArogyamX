import { Router } from "express";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import Appointment from "../models/Appointment.js";
import Doctor from "../models/Doctor.js";
import { requireAuth, allowRoles } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", allowRoles("patient"), async (req, res, next) => {
  try {
    const appointments = await Appointment.find({ patientId: req.user._id })
      .populate({ path: "doctorId", populate: { path: "userId", select: "name" } })
      .sort({ appointmentDate: -1 }).lean();
    res.json({ appointments: appointments.map((item) => ({
      id: item._id,
      appointmentId: item.appointmentId,
      date: item.appointmentDate,
      startTime: item.startTime,
      endTime: item.endTime,
      status: item.status,
      consultationType: item.consultationType,
      doctor: item.doctorId?.userId ? {
        id: item.doctorId._id,
        name: item.doctorId.userId.name,
        specialization: item.doctorId.specialization,
        location: item.doctorId.location
      } : null
    })) });
  } catch (error) {
    next(error);
  }
});

router.post("/", allowRoles("patient"), async (req, res, next) => {
  try {
    const input = z.object({
      doctorId: z.string().regex(/^[a-f\d]{24}$/i),
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      startTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
      endTime: z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/),
      consultationType: z.enum(["in-person", "online"]).default("in-person"),
      appointmentNotes: z.string().max(1000).optional()
    }).parse(req.body);
    const date = new Date(`${input.date}T00:00:00.000Z`);
    const [hour, minute] = input.startTime.split(":").map(Number);
    const [endHour, endMinute] = input.endTime.split(":").map(Number);
    const startsAt = new Date(`${input.date}T${input.startTime}:00+05:30`);
    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== input.date || startsAt.getTime() <= Date.now()) {
      return res.status(400).json({ message: "Choose a future appointment date and time." });
    }
    const startMinutes = hour * 60 + minute;
    const endMinutes = endHour * 60 + endMinute;
    if (endMinutes - startMinutes !== 30 || minute % 30 !== 0) {
      return res.status(400).json({ message: "Appointments must use an available 30-minute slot." });
    }
    const doctor = await Doctor.findOne({ _id: input.doctorId, verificationStatus: "verified" });
    if (!doctor) return res.status(404).json({ message: "Doctor not found." });
    const day = date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
    const withinSchedule = doctor.availability.some((slot) =>
      slot.day === day && input.startTime >= slot.startTime && input.endTime <= slot.endTime
    );
    if (!withinSchedule) return res.status(400).json({ message: "That time is outside the doctor's listed availability." });
    const appointment = await Appointment.create({
      patientId: req.user._id,
      doctorId: doctor._id,
      appointmentDate: date,
      startTime: input.startTime,
      endTime: input.endTime,
      consultationType: input.consultationType,
      appointmentNotes: input.appointmentNotes || "",
      appointmentId: `AX-${randomUUID().slice(0, 8).toUpperCase()}`
    });
    res.status(201).json({ appointment: {
      id: appointment.id,
      appointmentId: appointment.appointmentId,
      date: appointment.appointmentDate,
      startTime: appointment.startTime,
      status: appointment.status
    } });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "That appointment time was just booked. Please choose another slot." });
    next(error);
  }
});

router.patch("/:id/cancel", allowRoles("patient"), async (req, res, next) => {
  try {
    const appointment = await Appointment.findOneAndUpdate(
      { _id: req.params.id, patientId: req.user._id, status: { $in: ["pending", "confirmed"] } },
      { status: "cancelled" },
      { new: true }
    );
    if (!appointment) return res.status(404).json({ message: "Upcoming appointment not found." });
    res.json({ message: "Appointment cancelled.", appointmentId: appointment.appointmentId });
  } catch (error) {
    next(error);
  }
});

router.get("/doctor", requireAuth, allowRoles("doctor"), async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found." });
    const appointments = await Appointment.find({ doctorId: doctor._id })
      .populate("patientId", "name")
      .sort({ appointmentDate: 1, startTime: 1 })
      .limit(100)
      .lean();
    res.json({ appointments: appointments.map((item) => ({
      id: item._id,
      appointmentId: item.appointmentId,
      date: item.appointmentDate,
      startTime: item.startTime,
      endTime: item.endTime,
      status: item.status,
      consultationType: item.consultationType,
      appointmentNotes: item.appointmentNotes,
      rejectionReason: item.rejectionReason,
      patient: item.patientId ? { id: item.patientId._id, name: item.patientId.name } : null
    })) });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/status", requireAuth, allowRoles("doctor"), async (req, res, next) => {
  try {
    const input = z.object({
      status: z.enum(["confirmed", "rejected", "completed", "cancelled"]),
      reason: z.string().trim().max(500).optional()
    }).parse(req.body);
    if (input.status === "rejected" && !input.reason) {
      return res.status(400).json({ message: "Please include a reason when rejecting an appointment." });
    }
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ message: "Doctor profile not found." });
    const appointment = await Appointment.findOne({ _id: req.params.id, doctorId: doctor._id });
    if (!appointment) return res.status(404).json({ message: "Appointment not found." });
    const allowed = appointment.status === "pending"
      ? ["confirmed", "rejected"]
      : appointment.status === "confirmed" ? ["completed", "cancelled"] : [];
    if (!allowed.includes(input.status)) {
      return res.status(409).json({ message: `Cannot change an appointment from ${appointment.status} to ${input.status}.` });
    }
    const updated = await Appointment.findOneAndUpdate(
      { _id: appointment._id, doctorId: doctor._id, status: appointment.status },
      { status: input.status, rejectionReason: input.status === "rejected" ? input.reason : "" },
      { new: true }
    );
    if (!updated) return res.status(409).json({ message: "The appointment changed. Refresh and try again." });
    res.json({ message: `Appointment ${input.status}.`, appointmentId: updated.appointmentId, status: updated.status });
  } catch (error) {
    next(error);
  }
});

export default router;
