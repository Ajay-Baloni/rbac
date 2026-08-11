import prisma from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/error.middleware.js";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { signToken, AUTH_COOKIE_NAME, authCookieOptions } from "../utils/jwt.js";

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.name,
    isActive: user.isActive,
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists");
  }

  const userRole = await prisma.role.findUnique({ where: { name: "USER" } });
  if (!userRole) {
    throw new ApiError(500, "Default role is not configured");
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, roleId: userRole.id },
    include: { role: true },
  });

  const token = signToken({ sub: user.id });
  res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions());
  res.status(201).json({ user: toPublicUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await prisma.user.findUnique({
    where: { email },
    include: { role: true },
  });

  if (!user || !user.isActive) {
    throw new ApiError(401, "Invalid email or password");
  }

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) {
    throw new ApiError(401, "Invalid email or password");
  }

  const token = signToken({ sub: user.id });
  res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions());
  res.json({ user: toPublicUser(user) });
});

// Demo-scope simplification: this app has no email/SMS provider wired up, so
// there is no way to prove ownership of the email via a mailed token. Instead
// the account holder resets the password directly from the email + new
// password, behind the same rate limiter as login. This is not the pattern
// to use with a real user base — a production build needs a mailed, expiring
// reset token instead.
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, newPassword } = req.body;

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    throw new ApiError(404, "No active account found with that email");
  }

  const passwordHash = await hashPassword(newPassword);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  res.json({ message: "Password updated. You can now sign in." });
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
  res.status(204).send();
});

export const me = asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { role: true },
  });
  res.json({ user: toPublicUser(user) });
});
