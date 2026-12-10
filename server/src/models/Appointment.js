import mongoose from "mongoose";

const appointmentSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: "Doctor", required: true },
  appointmentDate: { type: Date, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  consultationType: { type: String, enum: ["in-person", "online"], default: "in-person" },
  appointmentNotes: { type: String, maxlength: 1000, default: "" },
  status: { type: String, enum: ["pending", "confirmed", "cancelled", "completed", "rejected"], default: "pending" },
  rejectionReason: { type: String, maxlength: 500, default: "" },
  appointmentId: { type: String, unique: true, required: true }
}, { timestamps: true });

appointmentSchema.index({ doctorId: 1, appointmentDate: 1, startTime: 1 }, { unique: true });

export default mongoose.model("Appointment", appointmentSchema);
