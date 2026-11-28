# Dari authentication and roles

The current API supports staff password sign-in and a shared session response. This plan adds client and partner access in that order. The first release keeps the existing endpoints and staff session behavior.

## Roles and access

| Role | Entry and provisioning | Resource access |
| --- | --- | --- |
| Guest | Public catalog and lead forms | Published properties and projects. Viewing and reservation actions can direct the visitor to contact until account features launch. |
| Client | Email verification creates a client account on first successful verification. Google and Apple follow. | Own profile, saved homes, viewing requests, bookings, documents and quote requests as those features launch. |
| Partner | Staff approves an application and issues an invite bound to a verified identity. | Own partner profile and assignments, own quote submissions, and explicitly shared project documents. Contact numbers remain private. |
| Staff | An operator provisions staff accounts through the existing command. | Team tools through staff policies. Staff provisioning stays outside public registration and Team Space until a dedicated permission is designed. |

The database assigns roles. Verified public sign-in can create a client. Staff approval and one-time invite acceptance control partner access. In v1, one user has one role. A client account inviting or applying for partner access remains a client until acceptance. Define a separate business account if the person needs both experiences concurrently.

## Delivery sequence

1. **Foundation.** Use the shared Auth DTOs and AuthService for the current staff sign-in. Preserve `POST /api/auth/sign-in` and `GET /api/auth/me`. Keep staff access token TTL and web cookie semantics until the session rollout.
2. **Client email.** Implement `POST /api/auth/email/request` and `POST /api/auth/email/verify` with email delivery and an OTP challenge store. Store a keyed digest of the code, expiration, attempt count, phone and consumed timestamp. Use a random UUID challenge ID, short expiry, resend cooldown and rate limits by phone and IP. Consume the challenge and provision or resolve the client atomically. Repeated deliveries and concurrent verification must avoid duplicate users or sessions. Public login must avoid creating or promoting a staff account.
3. **Sessions and web.** Add persistent rotation and revocation before enabling refresh for client or partner accounts. Key ownership and role checks to current database state. Use HttpOnly, Secure, SameSite cookies with the web app forwarding credentials to the API. Enforce CSRF protection for cookie-authenticated mutations. Add role-specific redirects and a session logout that revokes refresh credentials. Keep short-lived access tokens and define revocation behavior for account disablement.
4. **Social sign-in.** Implement Google and Apple with server callbacks, state, nonce, provider verification and PKCE where supported. Persist the unique provider and subject pair. Require a signed-in session or separate verified proof before linking to an existing account. Never merge accounts based solely on a matching email.
5. **Partner onboarding.** Keep the existing partner application as a lead. Staff approval creates a single-use, expiring invitation tied to the approved phone and partner profile. Store a digest of the invite token. An authenticated client with the matching verified phone accepts it using the shared invite DTO. Create the profile and update role in one transaction. After acceptance the partner signs in through a verified flow enabled for approved partners and is routed to the partner dashboard. Add assignment and ownership checks before exposing partner data.
6. **Production rollout.** Configure provider credentials and templates in staging, verify migrations and mail/WhatsApp delivery, then enable each flow independently. Arrange staff MFA and account recovery before expanding privileged operations.

## Acceptance checks

- Staff can still sign in through the existing web flow. A client or partner receives the same rejection as invalid credentials on the staff endpoint.
- OTP requests and verification handle invalid, expired, reused and concurrent attempts without elevating roles or disclosing account existence.
- Signed-in users can read only their own resources or assignments. Cross-account requests fail even when a valid identifier is supplied.
- Partner invite acceptance fails for the wrong identity, expired or reused tokens, and unapproved applications.
- Social callbacks reject mismatched state or nonce, and account linking requires separate proof.
- Access changes take effect server-side. Refresh rotation, expiry, logout and admin disablement have automated coverage.
