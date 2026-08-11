import prisma from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/error.middleware.js";

function toPublicProject(project) {
  return {
    id: project.id,
    name: project.name,
    description: project.description,
    createdAt: project.createdAt,
    manager: { id: project.manager.id, name: project.manager.name, email: project.manager.email },
    taskCount: project._count?.tasks,
  };
}

// ADMIN sees all projects; MANAGER sees projects they manage;
// USER sees only projects containing a task assigned to them.
export const listProjects = asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user;

  let where = {};
  if (role === "MANAGER") {
    where = { managerId: userId };
  } else if (role === "USER") {
    where = { tasks: { some: { assigneeId: userId } } };
  }

  const projects = await prisma.project.findMany({
    where,
    include: { manager: true, _count: { select: { tasks: true } } },
    orderBy: { createdAt: "desc" },
  });

  res.json({ projects: projects.map(toPublicProject) });
});

export const getProject = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const project = await prisma.project.findUnique({
    where: { id },
    include: { manager: true, _count: { select: { tasks: true } } },
  });

  if (!project) {
    throw new ApiError(404, "Project not found");
  }

  const { role, id: userId } = req.user;
  if (role === "MANAGER" && project.managerId !== userId) {
    throw new ApiError(403, "You do not manage this project");
  }
  if (role === "USER") {
    const hasTask = await prisma.task.findFirst({
      where: { projectId: id, assigneeId: userId },
    });
    if (!hasTask) {
      throw new ApiError(403, "You are not assigned to this project");
    }
  }

  res.json({ project: toPublicProject(project) });
});

export const createProject = asyncHandler(async (req, res) => {
  const { role, id: userId } = req.user;
  const { name, description } = req.body;

  let managerId = userId;
  if (role === "ADMIN") {
    if (!req.body.managerId) {
      throw new ApiError(400, "managerId is required when an admin creates a project");
    }
    const manager = await prisma.user.findUnique({ where: { id: req.body.managerId } });
    if (!manager) {
      throw new ApiError(400, "Manager not found");
    }
    managerId = manager.id;
  }

  const project = await prisma.project.create({
    data: { name, description, managerId },
    include: { manager: true, _count: { select: { tasks: true } } },
  });

  res.status(201).json({ project: toPublicProject(project) });
});

async function assertCanManageProject(req, project) {
  const { role, id: userId } = req.user;
  if (role === "ADMIN") return;
  if (role === "MANAGER" && project.managerId === userId) return;
  throw new ApiError(403, "You do not have permission to modify this project");
}

export const updateProject = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Project not found");
  }
  await assertCanManageProject(req, existing);

  const project = await prisma.project.update({
    where: { id },
    data: req.body,
    include: { manager: true, _count: { select: { tasks: true } } },
  });

  res.json({ project: toPublicProject(project) });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    throw new ApiError(404, "Project not found");
  }
  await assertCanManageProject(req, existing);

  await prisma.project.delete({ where: { id } });
  res.status(204).send();
});
