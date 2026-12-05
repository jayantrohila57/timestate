import type { DomainEvent } from "@timestate/packages-events";

export type RealtimeListener = (event: DomainEvent) => void;

export type RealtimeHub = {
  notify(event: DomainEvent): void;
  subscribe(listener: RealtimeListener): () => void;
};
