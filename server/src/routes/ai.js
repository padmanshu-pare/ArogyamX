import { Router } from "express";
import { z } from "zod";
import { requireAuth, allowRoles } from "../middleware/auth.js";
import Doctor from "../models/Doctor.js";

const router = Router();
const mappings = [
  { specialty: "Cardiology", terms: ["chest pain", "heart", "palpitation", "blood pressure"] },
  { specialty: "Dermatology", terms: ["skin", "rash", "itch", "acne", "hair loss"] },
  { specialty: "Neurology", terms: ["headache", "migraine", "dizzy", "seizure", "numbness"] },
  { specialty: "Orthopedics", terms: ["joint", "bone", "back pain", "knee", "fracture"] },
  { specialty: "ENT", terms: ["ear", "nose", "throat", "hearing", "sinus"] },
  { specialty: "Ophthalmology", terms: ["eye", "vision", "sight", "blurred"] },
  { specialty: "Pediatrics", terms: ["child", "baby", "infant"] },
  { specialty: "Gynecology", terms: ["pregnancy", "menstrual", "period", "pelvic"] },
  { specialty: "Gastroenterology", terms: ["stomach", "digest", "nausea", "abdomen", "bowel"] },
  { specialty: "General Medicine", terms: ["fever", "cough", "fatigue", "cold", "pain"] }
];
const urgentTerms = ["difficulty breathing", "can't breathe", "cannot breathe", "severe chest pain", "unconscious", "heavy bleeding", "stroke", "suicidal"];

router.post("/analyze-symptoms", requireAuth, allowRoles("patient"), async (req, res, next) => {
  try {
    const { description, consent } = z.object({
      description: z.string().trim().min(10).max(2000),
      consent: z.literal(true)
    }).parse(req.body);
    const normalized = description.toLowerCase();
    const emergencyFlag = urgentTerms.some((term) => normalized.includes(term));
    if (emergencyFlag) {
      return res.json({
        emergencyFlag: true,
        summary: "Your description may include symptoms that need urgent attention.",
        specialties: [],
        doctors: [],
        safetyMessage: "If you may be experiencing a medical emergency, call your local emergency number or go to the nearest emergency department now. ArogyamX is not an emergency service."
      });
    }

    const matches = mappings.map((mapping) => ({
      specialty: mapping.specialty,
      hits: mapping.terms.filter((term) => normalized.includes(term)).length
    })).filter((item) => item.hits > 0).sort((a, b) => b.hits - a.hits);
    const specialties = matches.length ? matches.slice(0, 3).map((item) => item.specialty) : ["General Medicine"];
    const symptoms = [...new Set(matches.flatMap((mapping) => mapping.hits > 0
      ? mappings.find((item) => item.specialty === mapping.specialty).terms.filter((term) => normalized.includes(term))
      : []))];
    const records = await Doctor.find({
      specialization: { $in: specialties },
      verificationStatus: "verified"
    }).populate({ path: "userId", match: { isActive: true }, select: "name" }).lean();
    const doctors = records.filter((doctor) => doctor.userId).map((doctor) => ({
      id: doctor._id,
      name: doctor.userId.name,
      specialization: doctor.specialization,
      qualifications: doctor.qualifications,
      experience: doctor.experience,
      consultationFee: doctor.consultationFee,
      location: doctor.location,
      averageRating: doctor.averageRating,
      reason: `Matched to your concern through the registered ${doctor.specialization} specialty.`
    })).slice(0, 5);
    res.json({
      emergencyFlag: false,
      summary: "This is a non-diagnostic specialty suggestion based on the words you shared.",
      symptoms,
      specialties,
      followUpRequired: false,
      doctors,
      notice: "This tool does not diagnose conditions or recommend treatment. If symptoms are severe, worsening, or concerning, seek care from a qualified clinician."
    });
  } catch (error) {
    next(error);
  }
});

export default router;
