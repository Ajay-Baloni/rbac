import { z } from "zod";

export const changeRoleSchema = z.object({
  role: z.enum(["ADMIN", "MANAGER", "USER"]),
});

export const changeStatusSchema = z.object({
  isActive: z.boolean(),
});
