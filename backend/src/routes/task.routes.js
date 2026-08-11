import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import { requireRole } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { createTaskSchema, createCommentSchema } from "../validators/task.validator.js";
import {
  listTasks,
  getTask,
  createTask,
  updateTask,
  deleteTask,
} from "../controllers/task.controller.js";
import { listComments, createComment } from "../controllers/comment.controller.js";

const router = Router();

router.use(requireAuth);

router.get("/", listTasks);
router.get("/:id", getTask);
router.post("/", requireRole(["ADMIN", "MANAGER"]), validate(createTaskSchema), createTask);
// Validation is branched by role inside the controller (full edit vs status-only).
router.patch("/:id", updateTask);
router.delete("/:id", requireRole(["ADMIN", "MANAGER"]), deleteTask);

router.get("/:taskId/comments", listComments);
router.post("/:taskId/comments", validate(createCommentSchema), createComment);

export default router;
