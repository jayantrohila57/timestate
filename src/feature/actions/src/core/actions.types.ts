import type { z } from "zod";
import type { actionDefinitionSchema, actionIdSchema } from "../schema/actions.schema.js";

export type ActionId = z.infer<typeof actionIdSchema>;

/** Parsed action (permission always set). */
export type ActionDefinition = z.output<typeof actionDefinitionSchema>;

/** Input to {@link defineModuleActions} (permission optional, defaults to id). */
export type ActionDefinitionInput = z.input<typeof actionDefinitionSchema>;

/** Registered action with owning module (set when aggregated). */
export type RegisteredAction = ActionDefinition & {
  module: string;
};

export type ActionModuleDefinition<
  TModule extends string = string,
  TActions extends readonly ActionDefinition[] = readonly ActionDefinition[],
> = {
  readonly module: TModule;
  readonly actions: TActions;
};

export type ActionRegistry<TIds extends string = string> = {
  readonly modules: readonly string[];
  get(id: TIds): RegisteredAction | undefined;
  has(id: string): id is TIds;
  require(id: TIds): RegisteredAction;
  list(): readonly RegisteredAction[];
  ids(): readonly TIds[];
};
