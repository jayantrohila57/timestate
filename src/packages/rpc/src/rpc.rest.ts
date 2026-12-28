import type { FastifyInstance, FastifyRequest } from "fastify";
import type { TimestateRpcContext } from "./rpc.types.js";

import {
  getOpenAPIMeta,
  OpenAPIGenerator,
  type OpenAPIMeta,
  type OpenAPIV3_2,
  openapi,
} from "@orpc/openapi";
import { OpenAPIHandler } from "@orpc/openapi/fastify";
import { OpenAPIReferenceHandlerPlugin } from "@orpc/openapi/plugins";
import { onError, type Router } from "@orpc/server";
import { ResponseHeadersHandlerPlugin } from "@orpc/server/plugins";
import { ZodToJsonSchemaConverter } from "@orpc/zod";

import {
  ERROR_CODES,
  error,
  failed,
  getRpcInputShape,
  isTimestateResponse,
  type TimestateResponse,
} from "@timestate/packages-errors";

import { operationForRoute, withResponseMessage } from "./rpc.response-messages.js";

export const REST_PREFIX = "/api/rest";

const statusDescriptions = {
  200: "OK",
  201: "Created",
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  429: "Too Many Requests",
  500: "Internal Server Error",
  503: "Service Unavailable",
};

function restStatus<T extends number>(
  path: string | undefined,
  response: TimestateResponse<unknown>,
  successStatus: T,
): T | keyof typeof statusDescriptions {
  if (response.status === "success") return successStatus;
  switch (response.error?.code) {
    case ERROR_CODES.AUTH_REJECTED:
      return path === "/auth/sign-in" ? 401 : 400;
    case ERROR_CODES.UNAUTHORIZED:
      return 401;
    case ERROR_CODES.FORBIDDEN:
      return 403;
    case ERROR_CODES.NOT_FOUND:
      return 404;
    case ERROR_CODES.RATE_LIMITED:
      return 429;
    case ERROR_CODES.AUTH_UNAVAILABLE:
    case ERROR_CODES.DB_PING_FAILED:
    case ERROR_CODES.STORAGE_PING_FAILED:
    case ERROR_CODES.OLLAMA_PING_FAILED:
      return 503;
    default:
      return response.status === "failed" ? 400 : 500;
  }
}

const sampleId = "00000000-0000-4000-8000-000000000001";
const sampleSha256 = "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad";
const requestExamples: Record<string, object> = {
  "POST /auth/sign-up": {
    name: "Example User",
    email: "user@example.com",
    password: "Example-only-123!",
  },
  "POST /auth/sign-in": { email: "user@example.com", password: "Example-only-123!" },
  "POST /library/files/upload": {
    fileName: "sample.txt",
    mimeType: "text/plain",
    folderId: null,
    contentBase64: "YWJj",
  },
  "PATCH /library/files/{id}": { fileName: "renamed.txt" },
  "POST /library/folders": { name: "Example folder", parentId: null },
  "PATCH /library/folders/{id}": { name: "Renamed folder" },
  "POST /library/uploads": {
    idempotencyKey: "example-upload-key",
    fileName: "sample.txt",
    mimeType: "text/plain",
    totalBytes: 3,
    sha256Hex: sampleSha256,
    folderId: null,
  },
  "POST /library/uploads/{id}/chunks": {
    offset: 0,
    sha256Hex: sampleSha256,
    contentBase64: "YWJj",
  },
  "PUT /library/files/{id}/category": { category: "bank_statement" },
  "POST /library/tags": { name: "Example tag" },
  "PATCH /library/tags/{id}": { name: "Renamed tag" },
  "PUT /library/files/{id}/tags": { tagIds: [sampleId] },
  "POST /admin/users/{id}/suspend": { reason: "Synthetic example suspension" },
  "PUT /admin/users/{id}/roles": { roles: ["viewer"] },
};
export function restRoute(
  method: NonNullable<OpenAPIMeta["method"]>,
  path: NonNullable<OpenAPIMeta["path"]>,
  tag: string,
  docs: {
    summary: string;
    description: string;
    successStatus?: 200 | 201;
    responseExamples: Record<string, { summary: string; value: TimestateResponse<unknown> }>;
  },
) {
  const { responseExamples, successStatus = 200, ...metadata } = docs;
  return openapi({
    method,
    path,
    tags: [tag],
    inputStructure: "detailed",
    ...metadata,
    successStatus,
    spec(operation) {
      const response = operation.responses?.[`${successStatus}`];
      const json =
        response && "content" in response ? response.content?.["application/json"] : undefined;
      if (!json || "$ref" in json) return operation;

      type ResponseStatus = keyof typeof statusDescriptions;
      const examplesByStatus = new Map<ResponseStatus, typeof responseExamples>();
      const procedure = operationForRoute(method, path);
      const allExamples = { ...responseExamples };
      if (
        !Object.values(allExamples).some(
          ({ value }) => restStatus(path, value, successStatus) === 500,
        )
      ) {
        allExamples["unexpected"] = {
          summary: "Unexpected error",
          value: error(`${docs.summary}: an unexpected error occurred.`, {
            code: ERROR_CODES.UNEXPECTED,
          }),
        };
      }
      for (const [name, rawExample] of Object.entries(allExamples)) {
        const example = { ...rawExample, value: withResponseMessage(procedure, rawExample.value) };
        const status = restStatus(path, example.value, successStatus);
        const examples = examplesByStatus.get(status) ?? {};
        examples[name] = example;
        examplesByStatus.set(status, examples);
      }
      const responses: OpenAPIV3_2.ResponsesObject = { ...operation.responses };
      for (const [status, examples] of examplesByStatus) {
        responses[`${status}`] = {
          description: statusDescriptions[status],
          content: { "application/json": { ...json, examples } },
        };
      }
      const requestBody = operation.requestBody;
      const example = requestExamples[`${method} ${path}`];
      const body =
        requestBody && !("$ref" in requestBody) && example
          ? {
              ...requestBody,
              content: {
                ...requestBody.content,
                "application/json": { ...requestBody.content["application/json"], example },
              },
            }
          : requestBody;
      const parameters = operation.parameters?.map((parameter) => {
        if ("$ref" in parameter || parameter.in !== "path") return parameter;
        const isRole = path === "/admin/roles/{id}";
        return {
          ...parameter,
          description: isRole
            ? "Use an existing role ID."
            : "Replace the example with a real ID returned by the corresponding list or create operation.",
          example: isRole ? "viewer" : "00000000-0000-4000-8000-000000000001",
        };
      });
      return {
        ...operation,
        responses,
        ...(parameters ? { parameters } : {}),
        ...(body ? { requestBody: body } : {}),
      };
    },
  });
}

const schemaConverter = new ZodToJsonSchemaConverter();
const generator = new OpenAPIGenerator({
  converters: [
    new ZodToJsonSchemaConverter({
      override({ zodSchema, jsonSchema }) {
        const shape = getRpcInputShape(zodSchema);
        if (shape !== undefined) {
          const [converted] = schemaConverter.convert(shape, "input");
          Object.assign(jsonSchema, converted);
        }
      },
    }),
  ],
});

const apiDescription =
  "Timestate REST API. Each response uses `status`, `message`, `data`, and `error`; HTTP status follows `error.code`. Sign-in sets a session cookie for later calls. Use **Test Request** on an operation; pick a status under **Responses** for examples.";

type RestOptions = {
  router: Router<TimestateRpcContext>;
  createContext: (request: FastifyRequest) => Promise<TimestateRpcContext>;
  onError: (error: unknown) => void;
  largeBodyRoutes?: readonly { path: string; bodyLimit: number }[];
};

export function registerRestOnFastify(server: FastifyInstance, options: RestOptions): void {
  const filter = (procedure: Parameters<typeof getOpenAPIMeta>[0]) =>
    getOpenAPIMeta(procedure)?.path !== undefined;

  const handler = new OpenAPIHandler(options.router, {
    filter,
    interceptors: [
      onError(options.onError),
      async ({ procedure, next }) => {
        const response = await next();
        if (!isTimestateResponse(response.body)) return response;
        const status = restStatus(getOpenAPIMeta(procedure)?.path, response.body, response.status);
        return { ...response, status };
      },
    ],
    clientInterceptors: [
      ({ input, next, ...call }) => {
        // The REST codec includes transport headers. Procedures read them from context.
        if (typeof input === "object" && input !== null && "headers" in input) {
          const { headers: _headers, ...rpcInput } = input;
          return next({ ...call, input: rpcInput });
        }
        return next();
      },
    ],
    plugins: [new ResponseHeadersHandlerPlugin()],
  });

  const docsPath = "/docs";
  const specPath = "/openapi.json";
  const reference = new OpenAPIHandler(
    {},
    {
      plugins: [
        new OpenAPIReferenceHandlerPlugin({
          provider: "scalar",
          providerScriptUrl: "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.87.0",
          providerConfig: { persistAuth: false, telemetry: false },
          docsPath,
          specPath,
          spec: () =>
            generator.generate(options.router, {
              version: "3.1.0",
              filter,
              base: {
                info: { title: "Timestate API", version: "1.0.0", description: apiDescription },
                tags: [
                  {
                    name: "Auth",
                    description: "Email and password authentication and cookie-backed sessions.",
                  },
                  {
                    name: "Health",
                    description: "Read-only dependency probes and a session identity check.",
                  },
                ],
                servers: [{ url: REST_PREFIX }],
              },
            }),
        }),
      ],
    },
  );

  for (const path of [docsPath, specPath]) {
    server.get(`${REST_PREFIX}${path}`, async (request, reply) => {
      const { matched } = await reference.handle(request, reply, {
        prefix: REST_PREFIX,
        context: {},
      });
      if (!matched) {
        return reply.code(404).type("text/plain").send("Not Found");
      }
    });
  }

  const delegate = async (request: FastifyRequest, reply: import("fastify").FastifyReply) => {
    reply.header("cache-control", "no-store");
    const { matched } = await handler.handle(request, reply, {
      prefix: REST_PREFIX,
      context: () => options.createContext(request),
    });

    if (!matched) {
      return reply.code(404).send(failed("REST route not found", { code: ERROR_CODES.NOT_FOUND }));
    }
  };
  for (const { path, bodyLimit } of options.largeBodyRoutes ?? []) {
    server.post(`${REST_PREFIX}${path}`, { bodyLimit }, delegate);
  }
  server.all(`${REST_PREFIX}/*`, delegate);
}
