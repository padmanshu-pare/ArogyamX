import jwt from "jsonwebtoken";
import User from "../models/User.js";

export async function requireAuth(req, _res, next) {
  try {
    const token = req.cookies.arogyamx_session;
    if (!token) return next(Object.assign(new Error("Please sign in to continue."), { status: 401 }));
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || !user.isActive) return next(Object.assign(new Error("Your account is unavailable."), { status: 401 }));
    req.user = user;
    next();
  } catch (error) {
    if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
      return next(Object.assign(new Error("Your session has expired. Please sign in again."), { status: 401 }));
    }
    next(error);
  }
}

export function allowRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(Object.assign(new Error("You do not have permission to access this resource."), { status: 403 }));
    }
    next();
  };
}
