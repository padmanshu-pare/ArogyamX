import { Router } from "express";
import Doctor from "../models/Doctor.js";
import User from "../models/User.js";

const router = Router();

router.get("/doctors", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 12));
    const filter = { verificationStatus: "verified" };
    if (req.query.search) {
      const namePattern = new RegExp(String(req.query.search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      const matchingUsers = await User.find({ name: namePattern, isActive: true }).select("_id").lean();
      filter.userId = { $in: matchingUsers.map((user) => user._id) };
    }
    if (req.query.specialization) filter.specialization = new RegExp(String(req.query.specialization).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (req.query.location) filter.location = new RegExp(String(req.query.location).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    if (req.query.maxFee) filter.consultationFee = { $lte: Math.max(0, Number(req.query.maxFee)) };
    const doctors = await Doctor.find(filter).populate({
      path: "userId",
      match: { isActive: true },
      select: "name"
    }).sort({ averageRating: -1, experience: -1 }).skip((page - 1) * limit).limit(limit).lean();
    const total = await Doctor.countDocuments(filter);
    res.json({
      doctors: doctors.filter((doctor) => doctor.userId).map((doctor) => ({
        id: doctor._id,
        name: doctor.userId.name,
        specialization: doctor.specialization,
        qualifications: doctor.qualifications,
        experience: doctor.experience,
        expertise: doctor.expertise,
        conditionsTreated: doctor.conditionsTreated,
        consultationFee: doctor.consultationFee,
        clinicAddress: doctor.clinicAddress,
        location: doctor.location,
        availability: doctor.availability,
        averageRating: doctor.averageRating,
        totalReviews: doctor.totalReviews
      })),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/doctors/:id", async (req, res, next) => {
  try {
    const doctor = await Doctor.findOne({ _id: req.params.id, verificationStatus: "verified" }).populate("userId", "name");
    if (!doctor || !doctor.userId.isActive) return res.status(404).json({ message: "Doctor not found." });
    res.json({ doctor: {
      id: doctor.id,
      name: doctor.userId.name,
      specialization: doctor.specialization,
      qualifications: doctor.qualifications,
      experience: doctor.experience,
      expertise: doctor.expertise,
      conditionsTreated: doctor.conditionsTreated,
      consultationFee: doctor.consultationFee,
      clinicAddress: doctor.clinicAddress,
      location: doctor.location,
      availability: doctor.availability,
      averageRating: doctor.averageRating,
      totalReviews: doctor.totalReviews
    } });
  } catch (error) {
    next(error);
  }
});

export default router;
