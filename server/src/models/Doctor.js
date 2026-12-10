import mongoose from "mongoose";

const doctorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
  specialization: { type: String, required: true, trim: true },
  qualifications: { type: String, required: true, trim: true },
  experience: { type: Number, min: 0, default: 0 },
  expertise: [{ type: String, trim: true }],
  conditionsTreated: [{ type: String, trim: true }],
  consultationFee: { type: Number, min: 0, required: true },
  clinicAddress: { type: String, trim: true, default: "" },
  location: { type: String, trim: true, default: "" },
  availability: [{
    day: { type: String, enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] },
    startTime: String,
    endTime: String
  }],
  verificationStatus: { type: String, enum: ["pending", "verified", "rejected"], default: "pending" },
  averageRating: { type: Number, min: 0, max: 5, default: 0 },
  totalReviews: { type: Number, min: 0, default: 0 }
}, { timestamps: true });

export default mongoose.model("Doctor", doctorSchema);
