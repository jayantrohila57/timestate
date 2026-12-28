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
  ["privateFiles.fileUpload", "POST /files/upload", "File uploaded successfully."],
  ["privateFiles.fileList", "GET /files", "Files retrieved successfully."],
  ["privateFiles.fileGet", "GET /files/{id}", "File retrieved successfully."],
  ["privateFiles.fileUpdate", "PATCH /files/{id}", "File updated successfully."],
  ["privateFiles.fileDelete", "DELETE /files/{id}", "File deleted successfully."],
  ["privateFiles.fileDownload", "GET /files/{id}/download", "File download prepared successfully."],
  ["privateFiles.folderCreate", "POST /folders", "Folder created successfully."],
  ["privateFiles.folderList", "GET /folders", "Folders retrieved successfully."],
  ["privateFiles.folderGet", "GET /folders/{id}", "Folder retrieved successfully."],
  ["privateFiles.folderUpdate", "PATCH /folders/{id}", "Folder updated successfully."],
  ["privateFiles.folderDelete", "DELETE /folders/{id}", "Folder deleted successfully."],
  ["privateFiles.uploadInitiate", "POST /uploads", "Upload initiated successfully."],
  ["privateFiles.uploadList", "GET /uploads", "Uploads retrieved successfully."],
  ["privateFiles.uploadStage", "POST /uploads/{id}/chunks", "Upload chunk stored successfully."],
  ["privateFiles.uploadComplete", "POST /uploads/{id}/complete", "Upload completed and verified."],
  ["privateFiles.uploadCancel", "POST /uploads/{id}/cancel", "Upload canceled successfully."],
  ["privateFiles.uploadGet", "GET /uploads/{id}", "Upload status retrieved successfully."],
  [
    "privateFiles.metadataGet",
    "GET /files/{id}/metadata",
    "File metadata status retrieved successfully.",
  ],
  [
    "privateFiles.metadataInspect",
    "POST /files/{id}/metadata/inspect",
    "File metadata inspection requested.",
  ],
  [
    "privateFiles.categoriesList",
    "GET /categories",
    "Available categories retrieved successfully.",
  ],
  ["privateFiles.categoryGet", "GET /files/{id}/category", "File category retrieved successfully."],
  ["privateFiles.categorySet", "PUT /files/{id}/category", "File category updated successfully."],
  ["privateFiles.tagsList", "GET /tags", "Tags retrieved successfully."],
  ["privateFiles.tagsCreate", "POST /tags", "Tag created successfully."],
  ["privateFiles.tagsUpdate", "PATCH /tags/{id}", "Tag updated successfully."],
  ["privateFiles.tagsDelete", "DELETE /tags/{id}", "Tag deleted successfully."],
  ["privateFiles.fileTagsGet", "GET /files/{id}/tags", "File tags retrieved successfully."],
  ["privateFiles.fileTagsSet", "PUT /files/{id}/tags", "File tags updated successfully."],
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
  ["stats.files", "GET /stats/files", "File statistics retrieved successfully."],
  ["stats.folders", "GET /stats/folders", "Folder statistics retrieved successfully."],
  ["stats.uploads", "GET /stats/uploads", "Upload statistics retrieved successfully."],
  ["stats.activities", "GET /stats/activities", "Activity statistics retrieved successfully."],
  [
    "stats.notifications",
    "GET /stats/notifications",
    "Notification statistics retrieved successfully.",
  ],
  ["stats.auth", "GET /stats/auth", "Authentication statistics retrieved successfully."],
  ["stats.categories", "GET /stats/categories", "Category statistics retrieved successfully."],
  ["stats.tags", "GET /stats/tags", "Tag statistics retrieved successfully."],
  ["stats.metadata", "GET /stats/metadata", "Metadata statistics retrieved successfully."],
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
