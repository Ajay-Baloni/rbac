import { Router } from "express";
import rateLimit from "express-rate-limit";
import { register, login, logout, me, resetPassword } from "../controllers/auth.controller.js";
import { validate } from "../middleware/validate.middleware.js";
import { registerSchema, loginSchema, resetPasswordSchema } from "../validators/auth.validator.js";
import { requireAuth } from "../middleware/auth.middleware.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many login attempts, please try again later" },
});

router.post("/register", validate(registerSchema), register);
router.post("/login", loginLimiter, validate(loginSchema), login);
router.post("/reset-password", loginLimiter, validate(resetPasswordSchema), resetPassword);
router.post("/logout", logout);
router.get("/me", requireAuth, me);

export default router;
