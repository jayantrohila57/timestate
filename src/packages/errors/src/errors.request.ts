import { z } from "zod";

const rpcInputShapes = new WeakMap<object, z.ZodType>();

/** Shape for API documentation. Transport validation still runs inside the response envelope. */
export function getRpcInputShape(clientSchema: object): z.ZodType | undefined {
  return rpcInputShapes.get(clientSchema);
}

const defaultQuerySchema = z.record(z.string(), z.unknown()).default({});
const defaultParamsSchema = z.record(z.string(), z.unknown()).default({});

/** Client wire input — `headers` are never accepted from the client (see `TimestateRpcContext.headers`). */
export type RpcClientInput<
  TQuery = Record<string, unknown>,
  TParams = Record<string, unknown>,
  TBody = unknown,
> = {
  query: TQuery;
  params: TParams;
  body: TBody;
};

/** Procedure handler input: typed client shell plus server HTTP headers. */
export type RpcProcedureRequest<T extends RpcClientInput = RpcClientInput> = T & {
  headers: Readonly<Record<string, string>>;
};

export type RpcProcedureInputDef = ReturnType<typeof rpcProcedureInput>;

export type InferRpcProcedureInput<TDef extends RpcProcedureInputDef> = z.infer<TDef["schema"]>;

/**
 * Per-procedure client input `{ query, params, body }` with full TypeScript inference.
 * Pair `.input(def.clientSchema)` with `runEnvelope(..., def, ...)` on the same route.
 */
function normalizeRpcClientInput(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null) {
    return raw;
  }
  const record = raw as Partial<RpcClientInput> & { headers?: unknown };
  if ("headers" in record) {
    return raw;
  }
  return {
    query: record.query ?? {},
    params: record.params ?? {},
    body: record.body ?? {},
  };
}

export function rpcProcedureInput<
  TBody extends z.ZodTypeAny,
  TQuery extends z.ZodTypeAny = typeof defaultQuerySchema,
  TParams extends z.ZodTypeAny = typeof defaultParamsSchema,
>(parts: { body: TBody; query?: TQuery; params?: TParams }) {
  const querySchema = parts.query ?? defaultQuerySchema;
  const paramsSchema = parts.params ?? defaultParamsSchema;
  const shape = z.object({ query: querySchema, params: paramsSchema, body: parts.body }).strict();
  const schema = z.preprocess(normalizeRpcClientInput, shape);
  type Input = RpcClientInput<z.output<TQuery>, z.output<TParams>, z.output<TBody>>;
  const clientSchema: z.ZodType<Input> = z.custom<Input>(() => true);
  rpcInputShapes.set(clientSchema, shape);

  return {
    schema,
    clientSchema,
    querySchema,
    paramsSchema,
    bodySchema: parts.body,
  };
}
