import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(72),
  role: z.enum(["patient", "doctor"]).default("patient"),
  phone: z.string().trim().max(30).optional(),
  specialization: z.string().trim().max(100).optional(),
  qualifications: z.string().trim().max(200).optional()
});

router.post("/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    if (input.role === "doctor" && (!input.specialization || !input.qualifications)) {
      return res.status(400).json({ message: "Doctor registration requires specialization and qualifications." });
    }
    const email = input.email.toLowerCase();
    if (await User.exists({ email })) return res.status(409).json({ message: "An account with this email already exists." });
    const user = await User.create({
      name: input.name,
      email,
      password: await bcrypt.hash(input.password, 12),
      role: input.role,
      phone: input.phone
    });
    if (input.role === "doctor") {
      await Doctor.create({
        userId: user._id,
        specialization: input.specialization,
        qualifications: input.qualifications,
        consultationFee: 0,
        verificationStatus: "pending"
      });
    }
    res.status(201).json({ message: input.role === "doctor" ? "Account created. Your doctor profile is awaiting verification." : "Account created. Please sign in." });
  } catch (error) {
    next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const input = z.object({ email: z.string().email(), password: z.string().min(1) }).parse(req.body);
    const user = await User.findOne({ email: input.email.toLowerCase() }).select("+password");
    if (!user || !(await bcrypt.compare(input.password, user.password))) {
      return res.status(401).json({ message: "Email or password is incorrect." });
    }
    if (!user.isActive) return res.status(403).json({ message: "This account has been deactivated." });
    const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });
    res.cookie("arogyamx_session", token, {
      httpOnly: true,
      secure: process.env.COOKIE_SECURE === "true",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000
    });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) {
    next(error);
  }
});

router.post("/logout", (_req, res) => {
  res.clearCookie("arogyamx_session", { httpOnly: true, sameSite: "lax", secure: process.env.COOKIE_SECURE === "true" });
  res.status(204).end();
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: { id: req.user.id, name: req.user.name, email: req.user.email, role: req.user.role } });
});

export default router;
