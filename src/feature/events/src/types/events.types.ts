import type { ActionId } from "@timestate/feature-actions";
import type { z } from "zod";
import type { eventDefinitionSchema, eventIdSchema } from "../schema/events.schema.js";

export type EventId = z.infer<typeof eventIdSchema>;

export type EventDefinition = z.infer<typeof eventDefinitionSchema>;

export type EventDefinitionInput = z.input<typeof eventDefinitionSchema>;

export type RegisteredEvent = EventDefinition & {
  module: string;
};

export type EventModuleDefinition<
  TModule extends string = string,
  TEvents extends readonly EventDefinition[] = readonly EventDefinition[],
> = {
  readonly module: TModule;
  readonly events: TEvents;
};

export type EventMeta = {
  occurredAt?: Date;
  actionId?: ActionId;
  executionId?: string;
  actorId?: string;
};

export type DomainEvent<TId extends string = string, TPayload = unknown> = {
  readonly id: TId;
  readonly payload: TPayload;
  readonly meta: EventMeta & { readonly occurredAt: Date };
};

export type EventRegistry<TIds extends string = string> = {
  readonly modules: readonly string[];
  get(id: TIds): RegisteredEvent | undefined;
  has(id: string): id is TIds;
  require(id: TIds): RegisteredEvent;
  list(): readonly RegisteredEvent[];
  ids(): readonly TIds[];
};

export type EventHandler<TPayload = unknown> = (
  event: DomainEvent<string, TPayload>,
) => void | Promise<void>;

export type EventBus<TIds extends string = string> = {
  registry: EventRegistry<TIds>;
  publish<TId extends TIds>(id: TId, payload: unknown, meta?: EventMeta): DomainEvent<TId, unknown>;
  subscribe<TId extends TIds>(id: TId, handler: EventHandler): () => void;
  subscribeAll(handler: EventHandler): () => void;
};
