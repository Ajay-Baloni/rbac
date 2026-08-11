import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { changeRoleSchema, changeStatusSchema } from "../validators/user.validator.js";
import {
  listUsers,
  listAssignableUsers,
  changeUserRole,
  changeUserStatus,
} from "../controllers/user.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", requireRole(["ADMIN"]), listUsers);
router.get("/assignable", requireRole(["ADMIN", "MANAGER"]), listAssignableUsers);
router.patch("/:id/role", requireRole(["ADMIN"]), validate(changeRoleSchema), changeUserRole);
router.patch("/:id/status", requireRole(["ADMIN"]), validate(changeStatusSchema), changeUserStatus);

export default router;
