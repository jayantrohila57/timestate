import type { PermissionPolicy } from "@timestate/feature-permissions";
import { failed, success, timestateResponseSchema } from "@timestate/packages-errors";
import { authenticatedProcedure, restRoute, runEnvelope } from "@timestate/packages-rpc";
import {
  adminRoleRecord,
  adminRolesList,
  adminUserRecord,
  roleInputs,
  roleParams,
  userParams,
} from "../schema/role.schema.js";
import { createRoleService } from "../services/role.service.js";

const sampleDate = "2026-01-01T00:00:00.000Z";
const userSample = {
  id: "user-example",
  name: "Example user",
  email: "user@example.invalid",
  emailVerified: false,
  roles: ["user"],
  suspended: false,
  suspensionReason: null,
  suspensionExpiresAt: null,
  activeSessions: 0,
  createdAt: sampleDate,
  updatedAt: sampleDate,
};
const roleSample = { id: "user", permissions: ["list.file", "upload.file"] };
function docs(summary: string, data: unknown) {
  return {
    summary,
    description:
      "Authenticated active administrator only. Sensitive credentials and raw session tokens are never exposed.",
    responseExamples: {
      success: { summary: "Success", value: success(data) },
      unauthenticated: {
        summary: "Session required",
        value: failed("Unauthorized", { code: "UNAUTHORIZED" }),
      },
      forbidden: {
        summary: "Admin permission required",
        value: failed("Forbidden", { code: "FORBIDDEN" }),
      },
      invalid: {
        summary: "Invalid operation or lockout protection",
        value: failed("Operation rejected", { code: "VALIDATION_FAILED" }),
      },
      notFound: {
        summary: "Target not found",
        value: failed("User not found", { code: "NOT_FOUND" }),
      },
    },
  };
}
export function roleAdminRoutes(policy: PermissionPolicy) {
  const service = createRoleService(policy);
  return {
    rolesSet: authenticatedProcedure
      .meta(restRoute("PUT", "/admin/users/{id}/roles", "Role", docs("Set user roles", userSample)))
      .input(roleInputs.rolesSet.clientSchema)
      .output(timestateResponseSchema(adminUserRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.rolesSet" }, roleInputs.rolesSet, input, (req) =>
          service.setRoles(context, userParams.parse(req.params).id, req.body.roles),
        ),
      ),
    rolesList: authenticatedProcedure
      .meta(restRoute("GET", "/admin/roles", "Role", docs("List roles", { items: [roleSample] })))
      .input(roleInputs.rolesList.clientSchema)
      .output(timestateResponseSchema(adminRolesList))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.rolesList" }, roleInputs.rolesList, input, () =>
          service.listRoles(context),
        ),
      ),
    roleGet: authenticatedProcedure
      .meta(restRoute("GET", "/admin/roles/{id}", "Role", docs("Get role", roleSample)))
      .input(roleInputs.roleGet.clientSchema)
      .output(timestateResponseSchema(adminRoleRecord))
      .handler(({ context, input }) =>
        runEnvelope(context, { procedure: "admin.roleGet" }, roleInputs.roleGet, input, (req) =>
          service.getRole(context, roleParams.parse(req.params).id),
        ),
      ),
  };
}
