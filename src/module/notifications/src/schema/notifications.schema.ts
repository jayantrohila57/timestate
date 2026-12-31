import { z } from "zod";

import { rpcProcedureInput } from "@timestate/packages-errors";

export const notificationKinds = [
  "upload.initiated",
  "upload.staged",
  "upload.completed",
  "upload.canceled",
  "upload.failed",
  "import.workflow",
] as const;
export const notificationKindSchema = z.enum(notificationKinds);
export const notificationRecord = z.object({
  id: z.uuid(),
  kind: notificationKindSchema,
  message: z.string(),
  targetId: z.string().nullable(),
  createdAt: z.iso.datetime(),
  readAt: z.iso.datetime().nullable(),
});
// Stream-only visibility is additive; legacy servers without the flag are treated conservatively.
export const streamNotificationRecord = notificationRecord.extend({
  inboxVisible: z.boolean().optional(),
});
export const notificationList = z.object({
  items: z.array(notificationRecord),
  total: z.number().int().nonnegative(),
  limit: z.number().int(),
  offset: z.number().int(),
});
export const countData = z.object({ count: z.number().int().nonnegative() });
export const notificationStatus = z.enum(["all", "unread", "read"]);
export const notificationFilter = z.strictObject({
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).max(1000000).default(0),
  unread: z.enum(["true", "false"]).optional(),
  status: notificationStatus.optional(),
  kind: notificationKindSchema.optional(),
});
export const notificationParams = z.strictObject({ id: z.uuid() });
const empty = z.strictObject({});
export const notificationPreferences = z.strictObject({
  uploadResults: z.boolean(),
  importResults: z.boolean(),
  actionRequired: z.boolean(),
});
export type NotificationPreferences = z.infer<typeof notificationPreferences>;
export const defaultNotificationPreferences: NotificationPreferences = {
  uploadResults: true,
  importResults: true,
  actionRequired: true,
};
export const notificationInputs = {
  preferences: rpcProcedureInput({ body: empty }),
  updatePreferences: rpcProcedureInput({ body: notificationPreferences }),
  list: rpcProcedureInput({ body: empty, query: notificationFilter }),
  unreadCount: rpcProcedureInput({ body: empty }),
  markRead: rpcProcedureInput({ body: empty, params: notificationParams }),
  markAllRead: rpcProcedureInput({ body: empty }),
  markUnread: rpcProcedureInput({ body: empty, params: notificationParams }),
};
export type NotificationKind = z.infer<typeof notificationKindSchema>;
export type NotificationFilter = z.infer<typeof notificationFilter>;

export type NotificationStatus = z.infer<typeof notificationStatus>;
