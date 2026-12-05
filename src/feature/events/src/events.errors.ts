import type { z } from "zod";

type ZodIssue = z.ZodError["issues"][number];

export class DuplicateEventError extends Error {
  readonly duplicateId: string;
  readonly modules: readonly string[];

  constructor(duplicateId: string, modules: readonly string[]) {
    super(`Duplicate event id "${duplicateId}" in modules: ${modules.join(", ")}`);
    this.name = "DuplicateEventError";
    this.duplicateId = duplicateId;
    this.modules = modules;
  }
}

export class UnknownEventError extends Error {
  readonly eventId: string;

  constructor(eventId: string) {
    super(`Unknown event id: ${eventId}`);
    this.name = "UnknownEventError";
    this.eventId = eventId;
  }
}

export class EventPayloadError extends Error {
  readonly eventId: string;
  readonly issues: ZodIssue[];

  constructor(eventId: string, issues: ZodIssue[]) {
    super(`Invalid payload for event ${eventId}`);
    this.name = "EventPayloadError";
    this.eventId = eventId;
    this.issues = issues;
  }
}
