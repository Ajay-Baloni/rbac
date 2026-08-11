import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createProjectSchema, updateProjectSchema } from "../validators/project.validator.js";
import {
  listProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from "../controllers/project.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listProjects);
router.get("/:id", getProject);
router.post("/", requireRole(["ADMIN", "MANAGER"]), validate(createProjectSchema), createProject);
router.patch("/:id", requireRole(["ADMIN", "MANAGER"]), validate(updateProjectSchema), updateProject);
router.delete("/:id", requireRole(["ADMIN", "MANAGER"]), deleteProject);

export default router;
