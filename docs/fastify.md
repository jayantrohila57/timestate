# Fastify (`@timestate/packages/fastify`)

HTTP apps use [**Fastify**](https://fastify.dev/) via workspace package [`src/packages/fastify`](../src/packages/fastify). Install and configure the server here; mount oRPC in [`@timestate/packages/rpc`](rpc.md) and routes in apps.

## API

| Export                   | Role                                                                                                                                   |
| ------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `createFastifyServer`    | Baseline instance; optional Pino request logging                                                                                       |
| `listenFastify`          | `server.listen` + structured log line                                                                                                  |
| `fastifyListenEnvSchema` | Reference defaults for `PORT` / `HOSTNAME`; app keys live in [`timestateApiEnv`](../src/packages/config/src/apps/timestate-api.env.ts) |

Listen-related env is loaded with **`timestateApiEnv.load`** ([Environment](environment.md)).

## Apps

Host packages import `@timestate/packages/fastify`, create the server, register RPC/auth plugins, then `listenFastify`. See [Timestate API](timestate-api.md).

## Related

[Libraries](libraries.md) · [Logger](logger.md) · [oRPC](rpc.md)
