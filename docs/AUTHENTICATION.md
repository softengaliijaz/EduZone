# EduZone Authentication Architecture

EduZone retains its existing MERN identity model and user IDs. Authentication uses short-lived JWT access cookies, rotating refresh cookies, dedicated MongoDB sessions, CSRF protection, Argon2id password storage, and bcrypt compatibility for legacy passwords.

## Registration

1. The server normalizes and validates the name, email, and 15-character minimum password.
2. The password is hashed with Argon2id.
3. The user is created with `active` account status and a legacy-compatible unverified email state.
4. A session, refresh token, and CSRF token are created.
5. HttpOnly access/refresh cookies and a readable CSRF cookie are set.

## Login

1. The server validates the email and password.
2. Bcrypt hashes remain accepted for existing accounts.
3. Valid bcrypt login safely migrates the password to Argon2id when the stored hash is unchanged.
4. Suspended or disabled accounts are denied.
5. A dedicated session record is created.

## Session lifecycle

Refresh tokens are rotated and stored only as hashes. Sessions have idle and absolute expiration fields and can be individually or globally revoked. Access requests require an active session only when a session identifier is present, preserving a bounded legacy-token migration period.

## Cookies

- Access cookie: HttpOnly, short-lived, Path `/`
- Refresh cookie: HttpOnly, rotating, restricted to `/api/auth`
- CSRF cookie: readable by the browser for the double-submit header
- Legacy `token` cookie remains temporarily for compatibility

## Password recovery

Forgot-password responses are intentionally generic. Reset and verification tokens are random, hashed in MongoDB, single-use, and time-limited.

## Security settings

Authenticated users can view active sessions, revoke individual sessions, sign out other sessions, and change their password.

## Implementation status

- Implemented and verified: Argon2id with bcrypt compatibility, secure cookies, CSRF protection, JWT claims, dedicated sessions, refresh rotation, logout/revocation, password recovery, email verification data flow, account status, security settings UI, audit model, and migration script.
- Implemented with external verification pending: SMTP email delivery and cross-site production cookies.
- Not implemented: TOTP MFA, passkeys, and Google OAuth. These require additional dependencies and/or provider credentials and were intentionally not added with fake controls.
