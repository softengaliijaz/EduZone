# Authentication Migration

## Existing data

No user, course, enrollment, or relationship document is recreated or deleted by this migration. Existing bcrypt password hashes remain valid.

## Migration commands

```bash
cd server
npm run migrate:auth:dry-run
npm run migrate:auth:status
npm run migrate:auth
npm test
```

Run the migration only against an isolated or explicitly authorized database.

## Changes

The migration adds optional account security fields and session version defaults where missing:

- `account_status`
- `session_version`
- `email_verified_at`
- `password_changed_at`
- `last_login_at`
- `mfa_enabled`

## Legacy compatibility

Legacy bcrypt passwords authenticate normally. After a successful login, the password is atomically replaced with Argon2 only if the original stored hash has not changed concurrently.

Legacy refresh tokens can be converted to dedicated sessions during refresh. The existing `refresh_token_hash` field is retained during the transition.

## Rollback

Application code can be reverted without deleting users or sessions. Do not remove upgraded Argon2 password hashes or Reactivate disabled accounts during rollback.
