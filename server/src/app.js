import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import { rateLimit } from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import doctorRoutes from "./routes/doctors.js";
import appointmentRoutes from "./routes/appointments.js";
import aiRoutes from "./routes/ai.js";
import adminRoutes from "./routes/admin.js";

const app = express();
app.use(helmet());
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || "http://localhost:5173",
  credentials: true
}));
app.use(express.json({ limit: "16kb" }));
app.use(cookieParser());
app.use("/api/v1/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30 }), authRoutes);
app.use("/api/v1", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);
app.use("/api/v1/ai", rateLimit({ windowMs: 60 * 1000, limit: 10 }), aiRoutes);
app.use("/api/v1/admin", adminRoutes);
app.get("/api/v1/health", (_req, res) => res.json({ ok: true, service: "ArogyamX API" }));
app.use((req, res) => res.status(404).json({ message: `Route not found: ${req.method} ${req.path}` }));
app.use((err, _req, res, _next) => {
  const status = err.status || (err.code === 11000 ? 409 : err.name === "ZodError" || err.name === "CastError" ? 400 : 500);
  if (status >= 500) console.error(err);
  const message = err.code === 11000
    ? "A record with that unique value already exists."
    : status >= 500 ? "An unexpected server error occurred." : err.message;
  res.status(status).json({ message });
});

export default app;
