import prisma from "../config/db.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../middleware/error.middleware.js";

function toPublicComment(comment) {
  return {
    id: comment.id,
    body: comment.body,
    createdAt: comment.createdAt,
    author: { id: comment.author.id, name: comment.author.name },
  };
}

async function findTaskWithAccess(req, taskId) {
  const task = await prisma.task.findUnique({
    where: { id: taskId },
    include: { project: true },
  });
  if (!task) {
    throw new ApiError(404, "Task not found");
  }

  const { role, id: userId } = req.user;
  const allowed =
    role === "ADMIN" ||
    (role === "MANAGER" && task.project.managerId === userId) ||
    (role === "USER" && task.assigneeId === userId);

  if (!allowed) {
    throw new ApiError(403, "You do not have access to this task");
  }

  return task;
}

export const listComments = asyncHandler(async (req, res) => {
  const taskId = Number(req.params.taskId);
  await findTaskWithAccess(req, taskId);

  const comments = await prisma.taskComment.findMany({
    where: { taskId },
    include: { author: true },
    orderBy: { createdAt: "asc" },
  });

  res.json({ comments: comments.map(toPublicComment) });
});

export const createComment = asyncHandler(async (req, res) => {
  const taskId = Number(req.params.taskId);
  await findTaskWithAccess(req, taskId);

  const comment = await prisma.taskComment.create({
    data: { taskId, authorId: req.user.id, body: req.body.body },
    include: { author: true },
  });

  res.status(201).json({ comment: toPublicComment(comment) });
});
