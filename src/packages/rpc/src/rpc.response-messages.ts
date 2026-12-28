import type { TimestateResponse } from "@timestate/packages-errors";

const operations = [
  ["auth.signUp", "POST /auth/sign-up", "Account created successfully."],
  ["auth.signIn", "POST /auth/sign-in", "Signed in successfully."],
  ["auth.session", "GET /auth/session", "Session retrieved successfully."],
  ["auth.signOut", "POST /auth/sign-out", "Signed out successfully."],
  ["health.db.ok", "GET /health/db/ok", "PostgreSQL is reachable."],
  ["health.db.summary", "GET /health/db/summary", "PostgreSQL health checked."],
  ["health.storage.ok", "GET /health/storage/ok", "Object storage is reachable."],
  ["health.storage.summary", "GET /health/storage/summary", "Object storage health checked."],
  ["health.ai.ok", "GET /health/ai/ok", "AI service is reachable."],
  ["health.ai.summary", "GET /health/ai/summary", "AI service health checked."],
  ["health.session.whoami", "GET /health/session/whoami", "Caller identity checked."],
  ["library.fileUpload", "POST /library/files/upload", "File uploaded successfully."],
  ["library.fileList", "GET /library/files", "Files retrieved successfully."],
  ["library.fileGet", "GET /library/files/{id}", "File retrieved successfully."],
  ["library.fileUpdate", "PATCH /library/files/{id}", "File updated successfully."],
  ["library.fileDelete", "DELETE /library/files/{id}", "File deleted successfully."],
  [
    "library.fileDownload",
    "GET /library/files/{id}/download",
    "File download prepared successfully.",
  ],
  ["library.folderCreate", "POST /library/folders", "Folder created successfully."],
  ["library.folderList", "GET /library/folders", "Folders retrieved successfully."],
  ["library.folderGet", "GET /library/folders/{id}", "Folder retrieved successfully."],
  ["library.folderUpdate", "PATCH /library/folders/{id}", "Folder updated successfully."],
  ["library.folderDelete", "DELETE /library/folders/{id}", "Folder deleted successfully."],
  ["library.uploadInitiate", "POST /library/uploads", "Upload initiated successfully."],
  ["library.uploadList", "GET /library/uploads", "Uploads retrieved successfully."],
  ["library.uploadStage", "POST /library/uploads/{id}/chunks", "Upload chunk stored successfully."],
  [
    "library.uploadComplete",
    "POST /library/uploads/{id}/complete",
    "Upload completed and verified.",
  ],
  ["library.uploadCancel", "POST /library/uploads/{id}/cancel", "Upload canceled successfully."],
  ["library.uploadGet", "GET /library/uploads/{id}", "Upload status retrieved successfully."],
  [
    "library.metadataGet",
    "GET /library/files/{id}/metadata",
    "File metadata status retrieved successfully.",
  ],
  [
    "library.metadataInspect",
    "POST /library/files/{id}/metadata/inspect",
    "File metadata inspection requested.",
  ],
  [
    "library.categoriesList",
    "GET /library/categories",
    "Available categories retrieved successfully.",
  ],
  [
    "library.categoryGet",
    "GET /library/files/{id}/category",
    "File category retrieved successfully.",
  ],
  [
    "library.categorySet",
    "PUT /library/files/{id}/category",
    "File category updated successfully.",
  ],
  ["library.tagsList", "GET /library/tags", "Tags retrieved successfully."],
  ["library.tagsCreate", "POST /library/tags", "Tag created successfully."],
  ["library.tagsUpdate", "PATCH /library/tags/{id}", "Tag updated successfully."],
  ["library.tagsDelete", "DELETE /library/tags/{id}", "Tag deleted successfully."],
  ["library.fileTagsGet", "GET /library/files/{id}/tags", "File tags retrieved successfully."],
  ["library.fileTagsSet", "PUT /library/files/{id}/tags", "File tags updated successfully."],
  ["activity.activityList", "GET /activities", "Activity records retrieved successfully."],
  ["activity.activityGet", "GET /activities/{id}", "Activity record retrieved successfully."],
  ["activity.auditList", "GET /audits", "Audit records retrieved successfully."],
  ["activity.auditGet", "GET /audits/{id}", "Audit record retrieved successfully."],
  ["notifications.list", "GET /notifications", "Notifications retrieved successfully."],
  [
    "notifications.unreadCount",
    "GET /notifications/unread-count",
    "Unread notification count retrieved successfully.",
  ],
  ["notifications.markRead", "POST /notifications/{id}/read", "Notification marked as read."],
  [
    "notifications.markAllRead",
    "POST /notifications/read-all",
    "All notifications marked as read.",
  ],
  ["library.stats.files", "GET /library/stats/files", "File statistics retrieved successfully."],
  [
    "library.stats.folders",
    "GET /library/stats/folders",
    "Folder statistics retrieved successfully.",
  ],
  [
    "library.stats.uploads",
    "GET /library/stats/uploads",
    "Upload statistics retrieved successfully.",
  ],
  ["stats.activities", "GET /stats/activities", "Activity statistics retrieved successfully."],
  [
    "stats.notifications",
    "GET /stats/notifications",
    "Notification statistics retrieved successfully.",
  ],
  ["stats.auth", "GET /stats/auth", "Authentication statistics retrieved successfully."],
  [
    "library.stats.categories",
    "GET /library/stats/categories",
    "Category statistics retrieved successfully.",
  ],
  ["library.stats.tags", "GET /library/stats/tags", "Tag statistics retrieved successfully."],
  [
    "library.stats.metadata",
    "GET /library/stats/metadata",
    "Metadata statistics retrieved successfully.",
  ],
  ["stats.audits", "GET /stats/audits", "Audit statistics retrieved successfully."],
  ["admin.usersList", "GET /admin/users", "Users retrieved successfully."],
  ["admin.userGet", "GET /admin/users/{id}", "User details retrieved successfully."],
  [
    "admin.suspend",
    "POST /admin/users/{id}/suspend",
    "User suspended and active sessions revoked.",
  ],
  ["admin.unsuspend", "POST /admin/users/{id}/unsuspend", "User suspension lifted successfully."],
  ["admin.rolesSet", "PUT /admin/users/{id}/roles", "User roles updated successfully."],
  ["admin.rolesList", "GET /admin/roles", "Role definitions retrieved successfully."],
  ["admin.roleGet", "GET /admin/roles/{id}", "Role permissions retrieved successfully."],
  ["admin.sessionsList", "GET /admin/users/{id}/sessions", "User sessions retrieved successfully."],
  [
    "admin.sessionsRevoke",
    "DELETE /admin/users/{id}/sessions",
    "User sessions revoked successfully.",
  ],
  [
    "admin.sessionRevoke",
    "DELETE /admin/users/{id}/sessions/{sessionId}",
    "User session revoked successfully.",
  ],
] as const;
const byProcedure = new Map<string, string>(
  operations.map(([procedure, , message]) => [procedure, message]),
);
const byRoute = new Map<string, string>(operations.map(([procedure, route]) => [route, procedure]));
export function operationForRoute(method: string, path: string) {
  return byRoute.get(`${method} ${path}`) ?? `${method} ${path}`;
}
export function withResponseMessage<T>(
  procedure: string,
  response: TimestateResponse<T>,
): TimestateResponse<T> {
  if (response.message.trim()) return response;
  if (response.status !== "success")
    return {
      ...response,
      message:
        response.status === "failed"
          ? "The request could not be completed."
          : "An unexpected error occurred while processing the request.",
    };
  let message = byProcedure.get(procedure) ?? "Request completed successfully.";
  if (procedure === "auth.session" && response.data === null) message = "No active session.";
  if (
    procedure === "health.session.whoami" &&
    response.data &&
    typeof response.data === "object" &&
    "authenticated" in response.data &&
    response.data.authenticated === false
  )
    message = "Caller is not authenticated.";
  if (
    procedure.startsWith("health.") &&
    procedure.endsWith(".summary") &&
    response.data &&
    typeof response.data === "object" &&
    "ok" in response.data &&
    response.data.ok === false
  )
    message = message.replace("health checked.", "is currently unreachable.");
  return { ...response, message };
}
