# EduZone Security Configuration

## Passwords

New passwords use Argon2id with memory cost 19456 KiB, time cost 2, and parallelism 1. Existing bcrypt hashes remain supported and are migrated after successful login without changing the original user document ID.

## Tokens

Access and refresh tokens use separate secrets, HS256, issuer/audience validation for newly issued tokens, and short access-token lifetime. JWT payloads contain user/session identifiers and never passwords or password hashes.

## Cookies and CSRF

Authentication cookies are HttpOnly. Production requires secure cookies and a cross-site-compatible SameSite setting. State-changing authenticated requests require the CSRF header and matching cookie.

## Session revocation

Password changes and resets revoke sessions and increment session version. Account disabling revokes sessions. Logout-all revokes all dedicated sessions and disconnects active Socket.IO sockets.

## Headers

Helmet supplies common browser security headers. CSP remains disabled while existing third-party images, videos, fonts, and embeds are inventoried.

## Auditing

Authentication audit events are privacy-conscious and exclude passwords, hashes, cookies, reset tokens, and authorization headers.
