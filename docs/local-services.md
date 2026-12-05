# Local services

[Docker Compose](../src/infra/compose/docker-compose.yml) is the entry point for local services. Its service list is currently empty.

When a service is added, record what needs it and how to run it here. Start configured services from the repo root with `docker compose -f src/infra/compose/docker-compose.yml up -d`. Put shared runtime settings in the [environment schema](environment.md).
