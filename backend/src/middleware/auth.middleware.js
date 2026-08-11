import prisma from "../config/db.js";
import { AUTH_COOKIE_NAME, verifyToken } from "../utils/jwt.js";

export async function requireAuth(req, res, next) {
  try {
    const token = req.cookies[AUTH_COOKIE_NAME];
    if (!token) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    const payload = verifyToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });

    if (!user || !user.isActive) {
      return res.status(401).json({ error: "Not authenticated" });
    }

    req.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role.name,
    };

    next();
  } catch (err) {
    return res.status(401).json({ error: "Not authenticated" });
  }
}
