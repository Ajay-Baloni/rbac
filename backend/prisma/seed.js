import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "Password123!";

async function main() {
  const roleNames = ["ADMIN", "MANAGER", "USER"];
  const roles = {};
  for (const name of roleNames) {
    roles[name] = await prisma.role.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: {
      name: "Ava Admin",
      email: "admin@example.com",
      passwordHash,
      roleId: roles.ADMIN.id,
    },
  });

  const manager = await prisma.user.upsert({
    where: { email: "manager@example.com" },
    update: {},
    create: {
      name: "Max Manager",
      email: "manager@example.com",
      passwordHash,
      roleId: roles.MANAGER.id,
    },
  });

  const user = await prisma.user.upsert({
    where: { email: "user@example.com" },
    update: {},
    create: {
      name: "Uma User",
      email: "user@example.com",
      passwordHash,
      roleId: roles.USER.id,
    },
  });

  const project = await prisma.project.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      name: "Website Relaunch",
      description: "Redesign and rebuild the marketing site.",
      managerId: manager.id,
    },
  });

  await prisma.task.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      title: "Draft new homepage copy",
      description: "First pass at hero + feature section copy.",
      projectId: project.id,
      assigneeId: user.id,
      createdById: manager.id,
      priority: "HIGH",
      status: "TODO",
    },
  });

  // Seed data above uses hard-coded ids; bump the sequences so subsequent
  // application inserts (which don't specify an id) don't collide with them.
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"Project"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "Project"))`
  );
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"Task"', 'id'), (SELECT COALESCE(MAX(id), 1) FROM "Task"))`
  );

  console.log("Seeded roles, demo users, a project, and a task.");
  console.log("Demo login password for all seeded accounts:", DEMO_PASSWORD);
  console.log({ admin: admin.email, manager: manager.email, user: user.email });
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
