# Infra scripts (`src/infra/scripts`)

Host operators for Compose backup/DR. Not imported by apps. Shared helpers: `compose-lib.sh`.

| Script                       | Purpose                                          |
| ---------------------------- | ------------------------------------------------ |
| `compose-backup.sh`          | One-shot Postgres + MinIO backup                 |
| `compose-verify-backup.sh`   | Verify archive (`[id]`, default latest)          |
| `compose-restore.sh`         | DR restore (`--yes` `[id]`)                      |
| `compose-verify-stack.sh`    | Web/worker `GET /health` smoke                   |
| `compose-verify-web-auth.sh` | Better Auth sign-up/sign-in via Docker web :4001 |
| `compose-verify-web-mcp.sh`  | MCP initialize + `session_whoami` in tools/list  |

**Backup service:** [compose/services/backup/](../compose/services/backup/) · **Archives / logs:** [data/](../data/) · **Guide:** [docs/backups.md](../../../docs/backups.md)

From repo root:

```bash
src/infra/scripts/compose-backup.sh
src/infra/scripts/compose-verify-backup.sh [id]
src/infra/scripts/compose-restore.sh --yes [id]
src/infra/scripts/compose-verify-stack.sh
src/infra/scripts/compose-verify-web-auth.sh
```
