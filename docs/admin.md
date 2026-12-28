# Administration API

The former Console browser application is retired; the administration API and reusable domain management components remain. Admin users authenticate through the existing Better Auth cookie session. Public self-registration always creates the default `user` role. The application action/permission registry defines the only supported roles (`admin`, `user`, `viewer`); Admin routes require explicit admin capabilities. All private files remain owner-scoped, including for administrators.

## Scope

- GET /admin/users — paginated user listing, literal case-insensitive name/email, role and active/suspended filters; active session counts are aggregated for the current page of user IDs and exclude expired sessions.
- GET /admin/users/{id} — safe detail including roles, suspension and session count
- PUT /admin/users/{id}/roles — replace canonical role set; no arbitrary role IDs
- POST /admin/users/{id}/suspend and /unsuspend — suspend revokes existing sessions, unsuspend does not restore sessions
- GET /admin/users/{id}/sessions — list safe session IDs and timestamps; never raw tokens, passwords, provider secrets or account credentials
- DELETE /admin/users/{id}/sessions/{sessionId} and DELETE /admin/users/{id}/sessions — revoke one/all sessions belonging to target
- GET /admin/roles and GET /admin/roles/{id} — live immutable registry definitions and granted action IDs

No deleting accounts, impersonating users, changing passwords, editing role definitions, or remote deployments. These APIs remain available to authorized clients through actor-scoped Query Kit hooks and the REST/RPC surface.

## Authorization and atomic safeguards

The Admin module uses the canonical Better Auth Drizzle tables already backing Timestate (no duplicate identities or role store). Administrative identity changes are performed transactionally through Drizzle rather than independently executing plugin mutations: role/suspension updates, session revocation, and safe before/after audit records must commit atomically. All Admin mutations serialize with one transaction-level global advisory lock, re-read the authenticated actor and verify active administrator membership, and reject self-role/suspension/session changes. Demotion/suspension of the last active administrator is prohibited. Role changes invalidate existing sessions so new privileges require authentication. Suspension is permanent until unsuspended; no unverified automatic expiry. Reads re-check active administrator role. No plaintext tokens or document data leak through API responses or audit metadata.

Audit outcomes include success/failed/error and exact before/after snapshots of safe role lists, suspension flags/expiry, and active session counts. No free-form reason, email, name, credentials or token in audit snapshots. Existing activity and audit query domains project known safe fields. Validation input is Zod, REST/Scalar uses the shared envelope and explicit response examples. Test unauthenticated/normal users, viewer/admin grants, search and pagination, role changes, suspension/revocation, cross-target session IDs and self/last-admin guard using only synthetic accounts in Timestate's development DB.

## Domain boundaries

The Admin transport composes domain-owned procedures from independent `module/user` (list/detail/suspend), `module/role` (role definitions and assignments), and `module/session` (session list/revoke). Each owns API contracts, registry, events, repository, and service. Shared Better Auth identity primitives and security transaction/audit guard live under `feature/auth/management`. Existing privileged REST and RPC paths are unchanged; Admin itself contains no domain logic.
