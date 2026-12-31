import type { Db } from "@timestate/packages-db";
import type { SQL } from "drizzle-orm";

import { PgDialect } from "drizzle-orm/pg-core";
import { describe, expect, it, vi } from "vitest";

import { notificationFilter } from "../schema/notifications.schema.js";
import {
  notificationsRepository,
  notificationWhere,
  recordNotification,
} from "./notifications.repository.js";

const owner = "synthetic-owner";
const id = "00000000-0000-4000-8000-000000000001";
const date = new Date("2026-12-29T00:00:00.000Z");
const notification = {
  id,
  ownerId: owner,
  kind: "upload.completed",
  message: "Upload completed",
  targetId: null,
  createdAt: date,
  readAt: date,
};
const compiled = (predicate: SQL | undefined) => {
  if (!predicate) throw new Error("Missing owner predicate");
  return new PgDialect().sqlToQuery(predicate);
};
function mockDb(selected: unknown[], updated: unknown[]) {
  const selectWhere = vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue(selected) });
  const updateWhere = vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue(updated) });
  const set = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set });
  const db = {
    select: vi.fn().mockReturnValue({ from: vi.fn().mockReturnValue({ where: selectWhere }) }),
    update,
  } as unknown as Db;
  return { db, selectWhere, updateWhere, set, update };
}

describe("owner-scoped notification management", () => {
  it("applies server-side status and kind filters with the owner predicate", () => {
    const read = compiled(
      notificationWhere(
        owner,
        notificationFilter.parse({ status: "read", kind: "upload.completed" }),
      ),
    );
    expect(read.sql).toContain('"user_notification"."owner_id" =');
    expect(read.sql).toContain('"user_notification"."read_at" is not null');
    expect(read.sql).toContain('"user_notification"."kind" =');
    expect(read.sql).toContain('"user_notification"."inbox_visible" =');
    expect(read.params).toEqual([owner, true, "upload.completed"]);
    const unread = compiled(
      notificationWhere(owner, notificationFilter.parse({ status: "unread" })),
    );
    expect(unread.sql).toContain('"user_notification"."read_at" is null');
    expect(unread.params).toEqual([owner, true]);
    const legacy = compiled(notificationWhere(owner, notificationFilter.parse({ unread: "true" })));
    expect(legacy).toEqual(unread);
    const all = compiled(
      notificationWhere(owner, notificationFilter.parse({ status: "all", unread: "true" })),
    );
    expect(all.sql).not.toContain('"read_at"');
    expect(notificationFilter.safeParse({ kind: "invented" }).success).toBe(false);
    expect(notificationFilter.safeParse({ status: "invented" }).success).toBe(false);
  });
  it("keeps hidden events replayable with only the owner-scoped visibility flag", async () => {
    const selected = [
      { ...notification, inboxVisible: false },
      { ...notification, id: "00000000-0000-4000-8000-000000000002", inboxVisible: true },
    ];
    const where = vi.fn().mockReturnValue({
      orderBy: vi.fn().mockReturnValue({ limit: vi.fn().mockResolvedValue(selected) }),
    });
    const db = {
      select: vi.fn().mockReturnValue({ from: vi.fn().mockReturnValue({ where }) }),
    } as unknown as Db;
    const result = await notificationsRepository.since(db, owner, date, id);
    expect(result.map((event) => event.inboxVisible)).toEqual([false, true]);
    expect(result[0]).not.toHaveProperty("ownerId");
    expect(compiled(where.mock.calls[0]?.[0]).params).toContain(owner);
  });
  it("marks only the owner's selected read notification unread and strips internal fields", async () => {
    const fake = mockDb([notification], [{ ...notification, readAt: null }]);
    const result = await notificationsRepository.markUnread(fake.db, owner, id);
    expect(result).toEqual({
      id,
      kind: notification.kind,
      message: notification.message,
      targetId: null,
      createdAt: date.toISOString(),
      readAt: null,
    });
    expect(fake.set).toHaveBeenCalledWith({ readAt: null });
    const query = compiled(fake.updateWhere.mock.calls[0]?.[0]);
    expect(query.params).toEqual([owner, true, id]);
    expect(query.sql).toContain('"read_at" is not null');
    expect(result).not.toHaveProperty("ownerId");
  });
  it("returns not found for missing or foreign IDs and leaves already-unread records untouched", async () => {
    const missing = mockDb([], []);
    expect(await notificationsRepository.markUnread(missing.db, owner, id)).toBeUndefined();
    expect(compiled(missing.selectWhere.mock.calls[0]?.[0]).params).toEqual([owner, true, id]);
    expect(missing.update).not.toHaveBeenCalled();
    const unread = mockDb([{ ...notification, readAt: null }], []);
    expect((await notificationsRepository.markUnread(unread.db, owner, id))?.readAt).toBeNull();
    expect(unread.update).not.toHaveBeenCalled();
  });
  it("stores internal events for replay even when hidden or a preference is disabled", async () => {
    const fake = mockDb([{ uploadResults: true, importResults: false, actionRequired: true }], []);
    const conflict = vi.fn().mockResolvedValue(undefined);
    const values = vi.fn().mockReturnValue({ onConflictDoNothing: conflict });
    Object.assign(fake.db, { insert: vi.fn().mockReturnValue({ values }) });
    const event = {
      ownerId: owner,
      eventKey: "import:test:running",
      kind: "import.workflow" as const,
      message: "Internal stage",
    };
    await recordNotification(fake.db, { ...event, inboxVisible: false });
    expect(fake.db.select).not.toHaveBeenCalled();
    expect(values).toHaveBeenLastCalledWith(
      expect.objectContaining({ ...event, inboxVisible: false }),
    );
    await recordNotification(fake.db, {
      ...event,
      eventKey: "batch:end",
      preference: "importResults",
    });
    expect(values).toHaveBeenLastCalledWith(
      expect.objectContaining({ eventKey: "batch:end", inboxVisible: false }),
    );
    await recordNotification(fake.db, {
      ...event,
      eventKey: "batch:attention",
      preference: "actionRequired",
    });
    expect(values).toHaveBeenLastCalledWith(
      expect.objectContaining({ eventKey: "batch:attention", inboxVisible: true }),
    );
    expect(conflict).toHaveBeenCalledTimes(3);
  });
});
