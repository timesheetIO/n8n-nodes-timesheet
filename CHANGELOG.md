# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.1] - 2026-09-01

### Changed
- Signature verification now calls `verifyWebhookSignature` from `@timesheet/sdk` (raised to
  `^1.3.1`) instead of the local HMAC copy 1.2.0 shipped. Behaviour is unchanged: same signed
  material, same five minute replay window, same constant-time comparison. What remains in the
  node is only the n8n-specific part, reading the raw body off the request and trying each
  stored secret. This removes the risk of the two implementations drifting.
- Dropped the local `CreatedWebhook` type. `webhooks.create()` is typed as
  `WebhookCreateResponse` in the SDK now, so the casts in the trigger and the Webhook resource
  are gone. The `if (webhook.secret)` guard stays deliberately, since a server predating
  per-webhook secrets omits the field regardless of the type.
- Package metadata for npm: `homepage` now points at `https://timesheet.io/en`, and `author` is
  normalized to the `timesheet.io <support@timesheet.io>` string form used by every other
  Timesheet package.
- Copyright reassigned from `Timesheet.io` to `Timesheet - Mobile Time Tracking OG`, the
  registered company. The license itself is unchanged (MIT).

## [1.2.0] - 2026-08-06

### Added
- **Timesheet Trigger now verifies webhook signatures.** Deliveries are authenticated against the per-webhook secret returned at registration, using the HMAC over `"{timestamp}.{raw body}"` that the API sends in `X-Webhook-Signature`. Forged, tampered and replayed (older than five minutes) deliveries are dropped instead of starting a workflow.
- The Webhook resource's **Create** operation now returns `secret`, so a workflow can store it and verify deliveries itself. The API returns it only at creation.

### Changed
- Trigger registrations created before signing secrets existed are re-registered once on the next activation, so they pick up a secret. This changes the underlying webhook ids; no workflow changes are needed.

### Notes
- Verification is skipped, rather than failing closed, in two cases: registrations that predate secrets, and deployments where n8n did not buffer the raw request body. Both preserve the previous behaviour instead of dropping every event, and neither is attacker-controlled. The signed bytes cannot be rebuilt from the parsed body, because the API escapes `<`, `>` and `&` as unicode sequences that `JSON.stringify` does not emit.
- The verification logic is duplicated locally rather than imported from `@timesheet/sdk`, which pins a release predating `verifyWebhookSignature`. Switch to the SDK helper, and drop the local `CreatedWebhook` type, once the dependency moves to a release that exports them.

## [1.1.0] - 2026-07-16

### Added
- **Document resource** (invoices, timesheets, work records) with create, get, update, delete, and get many operations. Core fields are first-class options; the full 100+ field document model is reachable through a `Custom Fields (JSON)` passthrough that is merged into the request payload.
- **Contract Template resource** (organization-scoped) with create, get, update, delete, and get many operations.
- **Member management operations** on the Team resource (get member, get many members, add, update, remove, remove invited), the Project resource (get member, get many members, add, update, remove), and the Organization resource (get member, get many members, add, update, remove, remove invited). Permission checks stay server-side: the API returns a clear error when the current user lacks manager/owner/admin rights.
- **Task operations**: Get Statistics (aggregated duration/salary/expense totals for a filter set), Update Status (paid/billed/billable flags), Update Times, and Print (PDF work record returned as base64).
- **Expense operations**: Update Status (refunded flag), Upload File (receipt from binary data), and Get File URL.
- **Note operations**: Upload File (from binary data) and Get File URL.
- **Export custom fields**: list, create, get, update, and delete custom export fields (text, number, formula; TASK/PROJECT/TEAM scope).
- **Team operations**: Get Colleagues (across all teams) and Get Member Status (activity status filtered by organization, team, or project).
- **Project bulk member operations**: Batch Add Members and Update Members (JSON input) and Batch Remove Members (comma-separated IDs).

### Changed
- Document Get Many now queries `POST /documents/search` instead of the plain list endpoint so every filter (including category) is honored.

### Deliberately not exposed
- `expense.createWithFile`/`note.createWithFile` (equivalent to create followed by Upload File), organization create/delete (excluded by design since 1.0.0), and the SSE events resource (the Trigger node covers real-time updates).

### Documented
- The Trigger node's selectable events were verified against the webhook API: the API emits create/update events for task, project, team, todo, tag, and rate plus timer start/stop/pause/resume, and no delete events. The trigger already covers everything the API emits.

## [1.0.2] - 2026-06-15

### Changed
- Releases are now built and published from the public `timesheetIO/n8n-nodes-timesheet` repository instead of the monorepo. Because the build source now matches the package `repository.url`, npm attaches a provenance attestation to each published version.

## [1.0.1] - 2026-06-15

### Changed
- The published npm package now ships only the compiled `dist/` output; TypeScript source files are no longer included in the tarball.

## [1.0.0] - 2026-06-15

### Added
- New resources with full create, get, update, delete, and get many operations: Expense, Note, Pause, Todo, Team, and Automation.
- Organization-scoped resources: Organization (get, update, get many), Absence Type, Absence (with approve, reject, cancel), and Contract (with activate, suspend, reactivate, terminate). Each operation selects the organization through a searchable picker backed by the new `searchOrganizations`/`getOrganizations` methods.
- Absence responses expose the API `canApprove`, `canReject`, `canCancel`, and `canEdit` permission flags so workflows can branch on them. The node does not gate operations client side; the API remains the authority and a `403` now returns a clear permission error.
- Initial release of n8n-nodes-timesheet
- **Authentication**:
  - API Key authentication support
  - OAuth2 authentication support
- **Timesheet Node** - Main action node with 8 resources:
  - **Timer operations**:
    - Start timer
    - Stop timer
    - Pause timer
    - Resume timer
    - Get timer status
    - Update timer task details
  - **Project operations**:
    - Create project
    - Get project
    - Update project
    - Delete project
    - Get many projects (with filters)
  - **Task operations**:
    - Create task/time entry
    - Get task
    - Update task
    - Delete task
    - Get many tasks (with filters)
  - **Tag operations**:
    - Create tag
    - Get tag
    - Update tag
    - Delete tag
    - Get many tags (with filters)
  - **Rate operations**:
    - Create rate
    - Get rate
    - Update rate
    - Delete rate
    - Get many rates (with filters)
  - **Profile operations**:
    - Get profile
    - Update profile
  - **Settings operations**:
    - Get settings
    - Update settings
  - **Webhook operations**:
    - Create webhook
    - Get webhook
    - Update webhook
    - Delete webhook
    - Get many webhooks (with filters)
- **Timesheet Trigger Node** - Webhook-based trigger node:
  - Automatic webhook registration on workflow activation
  - Automatic webhook cleanup on workflow deactivation
  - Support for 16 event types:
    - Timer events: start, stop, pause, resume
    - Task events: create, update
    - Project events: create, update
    - Team events: create, update
    - Todo events: create, update
    - Tag events: create, update
    - Rate events: create, update
  - Multi-event selection support
  - Both API Key and OAuth2 authentication
- **Additional Features**:
  - Resource locator support for project selection
  - Dynamic dropdown options for projects, tags, and teams
  - Searchable project selection
  - Comprehensive error handling and mapping
  - Support for pagination (returnAll and limit)
  - Integration with @timesheet/sdk v1.2.0
  - Full TypeScript type safety
  - 121 comprehensive unit tests

### Changed
- Rate `factor` and `extra` are sent to and parsed from the API as decimal strings, matching the SDK. The node keeps its numeric input and output contract.
- Tag responses read the team id from the nested `team` object (the SDK no longer exposes a flat `teamId`).
- Export `generate` returns the download `url` only; available report types are read from the `items` array.

### Notes
- Based on Timesheet API v1 (https://api.timesheet.io/v1)
- Requires n8n version 0.227.0 or above
- Node.js 18.x or above required
