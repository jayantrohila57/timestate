import type { AdminExecutor } from "@timestate/feature-auth/management";

import { eq } from "drizzle-orm";

import { authUser } from "@timestate/packages-db";

export const roleRepository = {
  async updateRoles(db: AdminExecutor, id: string, roles: string[]) {
    await db
      .update(authUser)
      .set({ role: roles.join(","), updatedAt: new Date() })
      .where(eq(authUser.id, id));
  },
};
