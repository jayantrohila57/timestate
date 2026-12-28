import { z } from "zod";

/** Permit only these fields in security-sensitive administration before/after snapshots. */
export const safeAdminSnapshot = z.object({
  roles: z.array(z.string()),
  suspended: z.boolean(),
  suspensionExpiresAt: z.iso.datetime().nullable(),
  suspensionReasonPresent: z.boolean(),
  activeSessions: z.number().int().nonnegative(),
});
export type SafeAdminSnapshot = z.infer<typeof safeAdminSnapshot>;
