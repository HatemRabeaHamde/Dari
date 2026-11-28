# Dari API — Architecture

Modular monolith on NestJS, organised with **DDD** (one module per business area, layered inside),
**CQRS** (`@nestjs/cqrs`: commands change state, queries read it) and the **Repository** pattern
(the domain owns an abstract repository; Prisma implements it).

## Folder layout

```
src/
├─ main.ts                     # bootstrap: helmet, /api prefix
├─ app.module.ts               # CqrsModule, Throttler, global filter, feature modules
├─ config/env.ts               # env validated with zod at startup
├─ shared/                     # shared kernel: no business rules
│  ├─ domain/domain-error.ts   # thrown by aggregates when a rule is broken
│  ├─ domain/price.ts          # value object: whole euros > 0 (listings, units)
│  ├─ domain/city-lookup.ts    # port: city slug → id (Prisma adapter in infrastructure/prisma)
│  ├─ presentation/zod.pipe.ts # validates input with schemas from @dari/shared
│  ├─ presentation/domain-error.filter.ts  # DomainError -> 422
│  └─ pagination.ts
├─ infrastructure/             # technical adapters shared by modules
│  ├─ prisma/                  # PrismaService (global), CityLookup adapter
│  ├─ storage/                 # @nestjs/storage: "photos" disk = R2, or a local folder in dev (+ GET /api/files/photos/:key)
│  └─ mail/                    # @nestjs/mail: Resend, or the log in dev
└─ modules/<feature>/
   ├─ domain/                  # aggregate, value objects, events, repository port. No Nest, no Prisma.
   ├─ application/
   │  ├─ commands/             # XCommand + XHandler  (write side)
   │  ├─ queries/              # XQuery + XHandler + view types (read side)
   │  └─ events/               # handlers reacting to domain events
   ├─ infrastructure/          # Prisma<X>Repository and other adapters
   ├─ presentation/            # controllers: validate, dispatch, return
   └─ <feature>.module.ts
```

`packages/shared` holds the zod schemas for every request body and query string.
The API validates with them and the web (and later the Expo app) builds its forms from the same ones.

## Request flow

**Write (command):** controller → `ZodPipe` → `CommandBus` → handler → `Aggregate.create/method()` (rules)
→ `Repository.save()` → `aggregate.commit()` publishes domain events → event handlers (notifications, etc.).

**Read (query):** controller → `ZodPipe` → `QueryBus` → handler → Prisma directly → view object.

Reads skip aggregates and repositories on purpose: a listing page needs joins, sorting and pagination,
not business rules. Writes always go through the aggregate so the rules live in one place.

## Rules per layer

| Layer | Does | Never |
|---|---|---|
| `domain` | Business rules, invariants, domain events, repository **interface** | Import Nest HTTP, Prisma or anything from `infrastructure` |
| `application` | One handler per use case; loads/saves aggregates through the repository; read handlers query Prisma | Hold business rules (they belong in the aggregate); touch `req`/`res` |
| `infrastructure` | Implement repositories and external adapters (Prisma, R2, email, WhatsApp) | Decide anything business-related |
| `presentation` | Parse + validate input, dispatch a command/query, shape HTTP status | Query the database or contain rules |

## Conventions

- **Repository token:** the abstract class in `domain/` is the injection token:
  `{ provide: LeadRepository, useClass: PrismaLeadRepository }`.
- **Aggregates:** private constructor; `create()` enforces rules and raises events; `restore()` rebuilds from storage with no events.
  Never name an aggregate method `publish`, `publishAll`, `commit` or `apply`: `AggregateRoot` uses those to send events (hence `Property.putOnline()`).
- **Errors:** broken business rule → `DomainError(code, message)` → 422 with `code`. Bad input → `ZodPipe` → 400. Missing resource → `NotFoundException` → 404.
- **Events are published only after `save()`** (`mergeObjectContext` + `commit()`), so a handler never sees an unsaved aggregate.
- **Modules talk** through the `CommandBus`/`QueryBus` or domain events, never by importing another module's repository.
- **IDs** are generated in the domain (`randomUUID`) so an aggregate has its id before it is stored.
- **Names:** `CreateLeadCommand` / `CreateLeadHandler`, `ListPropertiesQuery` / `ListPropertiesHandler`, `LeadCreatedEvent`, `PrismaLeadRepository`.

## Modules today

| Module | Write side (commands) | Read side (queries) |
|---|---|---|
| `health` | – | `GET /api/health` |
| `identity` | `POST /api/auth/sign-in` → `SignInCommand` (staff, email + password → bearer token) | `GET /api/auth/me` |
| `properties` | `POST/PATCH/DELETE /api/admin/properties`, `POST …/:id/publish`, `…/pause`, `…/mark-sold`, `POST …/:id/photos` (multipart `photo`), `DELETE …/:id/photos/:photoId` → `Property` aggregate (owns its photos, max 30) + `Price` value object | public `GET /api/properties`, `/:ref`, `/:ref/similar` (ranked by kind, budget ±40%, city, distance, bedrooms and shared features in `similarity.ts`; other homes fill up to `limit`), `/api/cities`; staff `GET /api/admin/properties`, `/:id` |
| `leads` | public `POST /api/leads` → `Lead` aggregate; staff `PATCH /api/admin/leads/:id` (status, note) | staff `GET /api/admin/leads` |
| `projects` (off-plan) | staff `POST/PATCH /api/admin/projects`, `POST …/:id/progress`, `PUT …/:id/payment-plan`, `POST …/:id/units`, `PATCH …/:id/units/:code`, `POST …/:id/start-selling`, `…/pause` → `Project` aggregate (owns units + plan) | public `GET /api/projects`, `/:slug`; staff `GET /api/admin/projects`, `/:id` |
| `viewings` | client `POST /api/viewings` → `RequestViewingCommand` → `Viewing` aggregate (requested → confirmed → done, or cancelled; one open request per client and home, enforced by a partial unique index; a named advisor with the fewest open viewings is assigned); staff `PATCH /api/admin/viewings/:id` | client `GET /api/me/viewings`, `/:id`; staff `GET /api/admin/viewings` |
| `reservations` | client `POST /api/reservations` → `ReserveUnitCommand` → `Reservation` aggregate (pending_deposit → deposit_paid, or cancelled; price and deposit fixed when reserving; client may cancel online for 14 days, staff any time). The repository reserves/releases the unit in the same transaction (conditional update = lock; partial unique index = one active reservation per unit); `POST /api/me/reservations/:id/cancel`; staff `POST /api/admin/reservations/:id/deposit-paid`, `/cancel` | client `GET /api/me/reservations`, `/:id`; staff `GET /api/admin/reservations` |
| `meetings` | `POST /api/webhooks/cal` (Cal.com, HMAC-signed) → `SyncCalBookingCommand` → `Meeting` aggregate | staff `GET /api/admin/meetings` |

`modules/leads` is the smallest complete example: copy its shape for a new module.

## Authentication and permissions

- `@nestjs/authentication` puts **every route behind sign-in**; public routes say `@Public()`.
- `@nestjs/authorization` **denies every route that declares no check**: team-space controllers carry `@Can(StaffPolicy, 'manage')`.
- Staff sign in with email + password and get a bearer token (`JWT_TTL`, default 8h, no refresh tokens). The user is reloaded on every request, so removing staff access works immediately.
- Create a staff account: `STAFF_PASSWORD='…' pnpm staff:create someone@dari.com "Name"` (password from the environment, never argv).
- Clients will sign in with a WhatsApp code in a later phase.

## Rate limits and caching

- **Per visitor:** `ClientThrottlerGuard` (120 requests/min; sign-in and forms 5/min). `trust proxy` = 1 (Caddy), so `req.ip` is the visitor, and a forged `X-Forwarded-For` doesn't help: the entry Caddy adds last wins.
- **The website's own server** sends `x-dari-internal-key` (`INTERNAL_API_KEY`, same value in web and api). Page reads with only the key are not limited (Next caches them); calls made for a visitor (sign-in, staff changes) add `x-dari-client-ip`, so that visitor is limited as usual. Tested in `test/rate-limit.e2e-spec.ts`.
- **Caching:** the website caches every catalogue read (60 s, filtered lists 30 s) and drops it at once when staff change a listing (`updateTag`). Public GETs also send `Cache-Control: public, max-age=30`.
- **Load test:** `deploy/loadtest/` (k6), with results.
- Limits live in memory: fine for one API instance. A second instance needs shared storage (Redis).

## Clients and viewings

- Clients sign in with an email code (`POST /api/auth/email/request` → `/verify`), then book with `@Can(ClientPolicy, 'book')`: anonymous 401, staff 403.
- Booking sends two mails: `NewViewingMail` to `TEAM_EMAIL`, `ViewingRequestedMail` to the client. A mail failure never fails the booking.
- **Local mail:** `docker compose -f docker-compose.dev.yml up -d mailpit` catches every email (inbox: http://localhost:8025). In `apps/api/.env`: `SMTP_HOST=localhost SMTP_PORT=1025 SMTP_USER=dev@dari.test SMTP_PASSWORD=dev`. Without real SMTP the email sign-in answers 503, by design (codes are never written to the log).

## Units and reservations

- A unit's status (`available` / `reserved` / `sold`) has two writers: the `Project` aggregate (staff) and the `Reservation` repository (clients). The project saves only the status changes it made (`takeStatusChanges()`), each guarded by the status it read, so a staff edit never undoes a reservation made meanwhile (422 `project.unit_changed`). Freeing a unit that still has an active reservation is refused (422 `project.unit_has_reservation`): cancel the reservation instead.
- Advisors are picked by `AdvisorPicker` (shared kernel): a named staff member with the fewest open viewings plus active reservations.

## Photos and email

- **Photos** (`@nestjs/storage`): `POST /api/admin/properties/:id/photos` streams the file to the `photos` disk. The type is read from the bytes (JPEG, PNG, WebP, AVIF, HEIC; anything else 415), max 15 MB (413). If the listing refuses the photo, the stored file is deleted again.
  With `R2_*` set the disk is Cloudflare R2 and `PHOTOS_PUBLIC_URL` is the bucket's public domain; without them it is `UPLOADS_DIR` on disk, served by `GET /api/files/photos/:key`.
- **Email** (`@nestjs/mail`): domain events trigger mail classes (`NewLeadMail`, `MeetingBookedMail`) sent to `TEAM_EMAIL`. Without `RESEND_API_KEY` mails are written to the log. A failed mail is logged and never fails the visitor's request.
- Tests swap both for in-memory versions: `overrideProvider(STORAGE_MODULE_OPTIONS)` and `overrideProvider(MailTransport)`.

## Cal.com

1. In Cal.com: Settings → Developer → Webhooks → add `https://<domain>/api/webhooks/cal`, triggers *Booking created / rescheduled / cancelled*, and a secret.
2. Put the same secret in `CAL_WEBHOOK_SECRET`. Without it the endpoint answers 503.
3. Add a booking question with identifier `attendeePhoneNumber` (WhatsApp). The property page passes `metadata[ref]=DR-…` in the embed URL.
Deliveries are idempotent: a retried event changes nothing.

## Tests

- **Domain unit tests** next to the aggregate (`lead.spec.ts`): rules and events, no database. `pnpm test`
- **E2E** in `test/` against the database in `DATABASE_URL`, cleaning up rows they create. `pnpm test:e2e`

## Adding a feature (checklist)

1. Schema for the input in `packages/shared/src/schemas/`.
2. Aggregate + events + repository interface in `domain/`, with a unit test.
3. Command/query + handler in `application/`.
4. Prisma repository in `infrastructure/`.
5. Controller in `presentation/`, register everything in `<feature>.module.ts`.
6. E2E test for the endpoint.
