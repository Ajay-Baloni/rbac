import prisma from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/error.middleware.js";

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role.name,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

export const listUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    include: { role: true },
    orderBy: { createdAt: "desc" },
  });
  res.json({ users: users.map(toPublicUser) });
});

// Minimal directory for ADMIN/MANAGER to pick assignees/managers in forms.
export const listAssignableUsers = asyncHandler(async (req, res) => {
  const users = await prisma.user.findMany({
    where: { isActive: true },
    include: { role: true },
    orderBy: { name: "asc" },
  });
  res.json({
    users: users.map((u) => ({ id: u.id, name: u.name, email: u.email, role: u.role.name })),
  });
});

export const changeUserRole = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { role } = req.body;

  if (id === req.user.id) {
    throw new ApiError(400, "You cannot change your own role");
  }

  const roleRecord = await prisma.role.findUnique({ where: { name: role } });
  if (!roleRecord) {
    throw new ApiError(400, "Unknown role");
  }

  const user = await prisma.user
    .update({
      where: { id },
      data: { roleId: roleRecord.id },
      include: { role: true },
    })
    .catch(() => null);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.json({ user: toPublicUser(user) });
});

export const changeUserStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const { isActive } = req.body;

  if (id === req.user.id) {
    throw new ApiError(400, "You cannot deactivate your own account");
  }

  const user = await prisma.user
    .update({
      where: { id },
      data: { isActive },
      include: { role: true },
    })
    .catch(() => null);

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.json({ user: toPublicUser(user) });
});
