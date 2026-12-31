import { randomUUID } from "node:crypto";

import { and, asc, count, desc, eq, gt, isNotNull, isNull, or, sql } from "drizzle-orm";

import { type Db, userNotification, userNotificationPreference } from "@timestate/packages-db";
import { withSafeSpan } from "@timestate/packages-logger";

import {
  defaultNotificationPreferences,
  type NotificationFilter,
  type NotificationKind,
  type NotificationPreferences,
  notificationRecord,
} from "../schema/notifications.schema.js";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
type Executor = Db | Tx;
function output(row: typeof userNotification.$inferSelect) {
  return notificationRecord.parse({
    id: row.id,
    kind: row.kind,
    message: row.message,
    targetId: row.targetId,
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
  });
}
export async function recordNotification(
  db: Executor,
  input: {
    ownerId: string;
    eventKey: string;
    kind: NotificationKind;
    message: string;
    targetId?: string;
    inboxVisible?: boolean;
    preference?: keyof NotificationPreferences;
  },
) {
  const { preference, inboxVisible = true, ...event } = input;
  const visible =
    inboxVisible &&
    (!preference || (await notificationsRepository.preferences(db, input.ownerId))[preference]);
  await withSafeSpan(
    "notification.record",
    { module: "notifications", operation: event.kind },
    async () => {
      await db
        .insert(userNotification)
        .values({ id: randomUUID(), ...event, inboxVisible: visible })
        .onConflictDoNothing({ target: [userNotification.ownerId, userNotification.eventKey] });
    },
  );
}
export function notificationWhere(ownerId: string, filter: NotificationFilter) {
  const status = filter.status ?? (filter.unread === "true" ? "unread" : "all");
  const readWhere = status === "read" ? isNotNull(userNotification.readAt) : undefined;
  return and(
    eq(userNotification.ownerId, ownerId),
    eq(userNotification.inboxVisible, true),
    status === "unread" ? isNull(userNotification.readAt) : readWhere,
    filter.kind ? eq(userNotification.kind, filter.kind) : undefined,
  );
}
export const notificationsRepository = {
  async preferences(db: Executor, ownerId: string): Promise<NotificationPreferences> {
    const [row] = await db
      .select({
        uploadResults: userNotificationPreference.uploadResults,
        importResults: userNotificationPreference.importResults,
        actionRequired: userNotificationPreference.actionRequired,
      })
      .from(userNotificationPreference)
      .where(eq(userNotificationPreference.ownerId, ownerId))
      .limit(1);
    return row ?? defaultNotificationPreferences;
  },
  async updatePreferences(db: Executor, ownerId: string, preferences: NotificationPreferences) {
    await db
      .insert(userNotificationPreference)
      .values({ ownerId, ...preferences })
      .onConflictDoUpdate({
        target: userNotificationPreference.ownerId,
        set: { ...preferences, updatedAt: new Date() },
      });
    return preferences;
  },
  async list(db: Executor, ownerId: string, filter: NotificationFilter) {
    const where = notificationWhere(ownerId, filter);
    const [rows, total] = await Promise.all([
      db
        .select()
        .from(userNotification)
        .where(where)
        .orderBy(desc(userNotification.createdAt), desc(userNotification.id))
        .limit(filter.limit)
        .offset(filter.offset),
      db.select({ total: count() }).from(userNotification).where(where),
    ]);
    return {
      items: rows.map(output),
      total: total[0]?.total ?? 0,
      limit: filter.limit,
      offset: filter.offset,
    };
  },
  async unreadCount(db: Executor, ownerId: string) {
    const row = (
      await db
        .select({ count: count() })
        .from(userNotification)
        .where(
          and(
            eq(userNotification.ownerId, ownerId),
            eq(userNotification.inboxVisible, true),
            isNull(userNotification.readAt),
          ),
        )
    )[0];
    return row?.count ?? 0;
  },
  async markRead(db: Executor, ownerId: string, id: string) {
    const where = and(
      eq(userNotification.ownerId, ownerId),
      eq(userNotification.inboxVisible, true),
      eq(userNotification.id, id),
    );
    const current = (await db.select().from(userNotification).where(where).limit(1))[0];
    if (!current) return undefined;
    if (current.readAt) return output(current);
    const row = (
      await db
        .update(userNotification)
        .set({ readAt: new Date() })
        .where(and(where, isNull(userNotification.readAt)))
        .returning()
    )[0];
    return output(
      row ?? (await db.select().from(userNotification).where(where).limit(1))[0] ?? current,
    );
  },
  async markUnread(db: Executor, ownerId: string, id: string) {
    const where = and(
      eq(userNotification.ownerId, ownerId),
      eq(userNotification.inboxVisible, true),
      eq(userNotification.id, id),
    );
    const current = (await db.select().from(userNotification).where(where).limit(1))[0];
    if (!current) return undefined;
    if (!current.readAt) return output(current);
    const row = (
      await db
        .update(userNotification)
        .set({ readAt: null })
        .where(and(where, isNotNull(userNotification.readAt)))
        .returning()
    )[0];
    return output(
      row ?? (await db.select().from(userNotification).where(where).limit(1))[0] ?? current,
    );
  },
  async markAllRead(db: Executor, ownerId: string) {
    return (
      await db
        .update(userNotification)
        .set({ readAt: new Date() })
        .where(
          and(
            eq(userNotification.ownerId, ownerId),
            eq(userNotification.inboxVisible, true),
            isNull(userNotification.readAt),
          ),
        )
        .returning({ id: userNotification.id })
    ).length;
  },
  async since(db: Executor, ownerId: string, cursor: Date, id: string) {
    return (
      await db
        .select()
        .from(userNotification)
        .where(
          and(
            eq(userNotification.ownerId, ownerId),
            or(
              sql`date_trunc('milliseconds', ${userNotification.createdAt}) > ${cursor.toISOString()}::timestamptz`,
              and(
                sql`date_trunc('milliseconds', ${userNotification.createdAt}) = ${cursor.toISOString()}::timestamptz`,
                gt(userNotification.id, id),
              ),
            ),
          ),
        )
        .orderBy(
          asc(sql`date_trunc('milliseconds', ${userNotification.createdAt})`),
          asc(userNotification.id),
        )
        .limit(50)
    ).map((row) => ({ ...output(row), inboxVisible: row.inboxVisible }));
  },
};
