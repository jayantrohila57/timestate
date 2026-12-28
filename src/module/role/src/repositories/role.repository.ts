import type { AdminExecutor } from "@timestate/feature-auth/management";
import { authUser } from "@timestate/packages-db";
import { eq } from "drizzle-orm";
export const roleRepository = {
  async updateRoles(db: AdminExecutor, id: string, roles: string[]) {
    await db
      .update(authUser)
      .set({ role: roles.join(","), updatedAt: new Date() })
      .where(eq(authUser.id, id));
  },
};
