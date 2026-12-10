import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "./models/User.js";
import Doctor from "./models/Doctor.js";
import Appointment from "./models/Appointment.js";

if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI must be configured.");
await mongoose.connect(process.env.MONGODB_URI);

const seedDoctors = [
  { name: "Dr. Ananya Mehta", email: "ananya@arogyamx.local", specialization: "Cardiology", qualifications: "MBBS, MD (Cardiology)", experience: 12, expertise: ["Preventive cardiology", "Heart health"], conditionsTreated: ["Hypertension"], consultationFee: 900, location: "Bengaluru", availability: [{ day: "Monday", startTime: "09:00", endTime: "13:00" }, { day: "Wednesday", startTime: "14:00", endTime: "18:00" }] },
  { name: "Dr. Rohan Iyer", email: "rohan@arogyamx.local", specialization: "Neurology", qualifications: "MBBS, DM (Neurology)", experience: 9, expertise: ["Headache care", "Movement disorders"], conditionsTreated: ["Migraine"], consultationFee: 750, location: "Bengaluru", availability: [{ day: "Tuesday", startTime: "10:00", endTime: "14:00" }, { day: "Thursday", startTime: "14:00", endTime: "18:00" }] },
  { name: "Dr. Sara Khan", email: "sara@arogyamx.local", specialization: "Dermatology", qualifications: "MBBS, DDVL", experience: 8, expertise: ["Medical dermatology", "Skin health"], conditionsTreated: ["Acne"], consultationFee: 600, location: "Hyderabad", availability: [{ day: "Monday", startTime: "10:00", endTime: "15:00" }, { day: "Friday", startTime: "09:00", endTime: "13:00" }] },
  { name: "Dr. Vikram Rao", email: "vikram@arogyamx.local", specialization: "General Medicine", qualifications: "MBBS, MD (Internal Medicine)", experience: 15, expertise: ["Primary care", "Preventive health"], conditionsTreated: ["Fever", "Diabetes"], consultationFee: 500, location: "Chennai", availability: [{ day: "Tuesday", startTime: "09:00", endTime: "13:00" }, { day: "Saturday", startTime: "10:00", endTime: "14:00" }] }
];

const password = await bcrypt.hash("DevPass123!", 12);
const demoUsers = [
  { name: "ArogyamX Trial Patient", email: "patient@arogyamx.local", role: "patient" },
  { name: "ArogyamX Trial Admin", email: "admin@arogyamx.local", role: "admin" }
];
for (const demoUser of demoUsers) {
  await User.findOneAndUpdate(
    { email: demoUser.email },
    { $setOnInsert: { ...demoUser, password, isActive: true } },
    { upsert: true, new: true }
  );
}

for (const item of seedDoctors) {
  const user = await User.findOneAndUpdate(
    { email: item.email },
    { $setOnInsert: { name: item.name, email: item.email, password, role: "doctor" } },
    { upsert: true, new: true }
  );
  const { name, email, ...doctorFields } = item;
  await Doctor.findOneAndUpdate(
    { userId: user._id },
    { $setOnInsert: { ...doctorFields, userId: user._id, verificationStatus: "verified" } },
    { upsert: true, new: true }
  );
}

const patient = await User.findOne({ email: "patient@arogyamx.local" });
const firstDoctorUser = await User.findOne({ email: "ananya@arogyamx.local" });
const firstDoctor = firstDoctorUser ? await Doctor.findOne({ userId: firstDoctorUser._id }) : null;
if (patient && firstDoctor && !await Appointment.exists({ appointmentId: "AX-DEMO-0001" })) {
  const shiftedNow = new Date(Date.now() + 330 * 60 * 1000);
  const todayUtc = Date.UTC(shiftedNow.getUTCFullYear(), shiftedNow.getUTCMonth(), shiftedNow.getUTCDate());
  let slotToSeed;
  for (let offset = 1; offset <= 21 && !slotToSeed; offset += 1) {
    const date = new Date(todayUtc + offset * 24 * 60 * 60 * 1000);
    const dateString = date.toISOString().slice(0, 10);
    const day = date.toLocaleDateString("en-US", { weekday: "long", timeZone: "UTC" });
    const schedule = firstDoctor.availability.find((item) => item.day === day);
    if (!schedule) continue;
    let minutes = Number(schedule.startTime.slice(0, 2)) * 60 + Number(schedule.startTime.slice(3));
    const end = Number(schedule.endTime.slice(0, 2)) * 60 + Number(schedule.endTime.slice(3));
    while (minutes + 30 <= end && !slotToSeed) {
      const startTime = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      const endMinutes = minutes + 30;
      const endTime = `${String(Math.floor(endMinutes / 60)).padStart(2, "0")}:${String(endMinutes % 60).padStart(2, "0")}`;
      const appointmentDate = new Date(`${dateString}T00:00:00.000Z`);
      if (!await Appointment.exists({ doctorId: firstDoctor._id, appointmentDate, startTime })) {
        slotToSeed = { appointmentDate, startTime, endTime };
      }
      minutes += 30;
    }
  }
  if (slotToSeed) {
    await Appointment.create({
      ...slotToSeed,
      patientId: patient._id,
      doctorId: firstDoctor._id,
      appointmentId: "AX-DEMO-0001",
      status: "pending",
      consultationType: "in-person",
      appointmentNotes: "Seeded development appointment for dashboard testing."
    });
  }
}

console.log("Development trial accounts and doctor data are ready. Shared demo password: DevPass123!");
await mongoose.disconnect();
