import prisma from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/error.middleware.js";
import { updateTaskSchema, updateTaskStatusSchema } from "../validators/task.validator.js";

function toPublicTask(task) {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate,
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
    projectId: task.projectId,
    project: task.project ? { id: task.project.id, name: task.project.name } : undefined,
    assignee: { id: task.assignee.id, name: task.assignee.name, email: task.assignee.email },
    createdBy: { id: task.createdBy.id, name: task.createdBy.name },
  };
}

const taskInclude = {
  project: true,
  assignee: true,
  createdBy: true,
};

// ADMIN sees all tasks; MANAGER sees tasks in projects they manage;
// USER sees only tasks assigned to them. Optional ?projectId= narrows further.
export const listTasks = asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user;
  const projectId = req.query.projectId ? Number(req.query.projectId) : undefined;

  let where = {};
  if (role === "MANAGER") {
    where = { project: { managerId: userId } };
  } else if (role === "USER") {
    where = { assigneeId: userId };
  }
  if (projectId) {
    where = { ...where, projectId };
  }

  const tasks = await prisma.task.findMany({
    where,
    include: taskInclude,
    orderBy: { createdAt: "desc" },
  });

  res.json({ tasks: tasks.map(toPublicTask) });
});

async function findTaskOrThrow(id) {
  const task = await prisma.task.findUnique({ where: { id }, include: taskInclude });
  if (!task) {
    throw new ApiError(404, "Task not found");
  }
  return task;
}

function assertCanViewTask(req, task) {
  const { role, id: userId } = req.user;
  if (role === "ADMIN") return;
  if (role === "MANAGER" && task.project.managerId === userId) return;
  if (role === "USER" && task.assigneeId === userId) return;
  throw new ApiError(403, "You do not have access to this task");
}

export const getTask = asyncHandler(async (req, res) => {
  const task = await findTaskOrThrow(Number(req.params.id));
  assertCanViewTask(req, task);
  res.json({ task: toPublicTask(task) });
});

export const createTask = asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user;
  const { title, description, projectId, assigneeId, priority, dueDate } = req.body;

  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    throw new ApiError(400, "Project not found");
  }
  if (role === "MANAGER" && project.managerId !== userId) {
    throw new ApiError(403, "You do not manage this project");
  }

  const assignee = await prisma.user.findUnique({ where: { id: assigneeId } });
  if (!assignee || !assignee.isActive) {
    throw new ApiError(400, "Assignee not found");
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      projectId,
      assigneeId,
      priority,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      createdById: userId,
    },
    include: taskInclude,
  });

  res.status(201).json({ task: toPublicTask(task) });
});

// ADMIN/MANAGER can edit any field on tasks they have authority over.
// USER may only flip the status of a task assigned to them.
export const updateTask = asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user;
  const existing = await findTaskOrThrow(Number(req.params.id));

  if (role === "USER") {
    if (existing.assigneeId !== userId) {
      throw new ApiError(403, "You can only update tasks assigned to you");
    }
    const result = updateTaskStatusSchema.safeParse(req.body);
    if (!result.success) {
      throw new ApiError(400, "Only the task status can be updated");
    }
    const task = await prisma.task.update({
      where: { id: existing.id },
      data: { status: result.data.status },
      include: taskInclude,
    });
    return res.json({ task: toPublicTask(task) });
  }

  if (role === "MANAGER" && existing.project.managerId !== userId) {
    throw new ApiError(403, "You do not manage this task's project");
  }

  const result = updateTaskSchema.safeParse(req.body);
  if (!result.success) {
    throw new ApiError(400, "Validation failed");
  }
  const { dueDate, ...rest } = result.data;

  const task = await prisma.task.update({
    where: { id: existing.id },
    data: { ...rest, ...(dueDate ? { dueDate: new Date(dueDate) } : {}) },
    include: taskInclude,
  });

  res.json({ task: toPublicTask(task) });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user;
  const existing = await findTaskOrThrow(Number(req.params.id));

  if (role === "MANAGER" && existing.project.managerId !== userId) {
    throw new ApiError(403, "You do not manage this task's project");
  }
  if (role === "USER") {
    throw new ApiError(403, "You do not have permission to delete tasks");
  }

  await prisma.task.delete({ where: { id: existing.id } });
  res.status(204).send();
});
