import { z } from "zod";

export const managedRoles = ["admin", "user", "viewer"] as const;
export const managedRole = z.enum(managedRoles);
export type ManagedRole = z.infer<typeof managedRole>;
export const managementId = z.string().trim().min(1).max(200);
export const managementPaging = {
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
};
export function managementPaged<T extends z.ZodType>(s: T) {
  return z.object({
    items: z.array(s),
    total: z.number().int().nonnegative(),
    limit: z.number().int(),
    offset: z.number().int(),
  });
}
export const adminUserRecord = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  roles: z.array(z.string()),
  suspended: z.boolean(),
  suspensionReason: z.string().nullable(),
  suspensionExpiresAt: z.iso.datetime().nullable(),
  activeSessions: z.number().int().nonnegative(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type AdminUserRecord = z.infer<typeof adminUserRecord>;
