# Authentication Deployment

## Render

Set the following environment variables:

- `DB_CONFIGURATION`
- `ACCESS_TOKEN_SECRET`
- `REFRESH_TOKEN_SECRET`
- `JWT_ISSUER`
- `JWT_AUDIENCE`
- `CLIENT_URL`
- `BASE_URL`
- `AUTH_COOKIE_SECURE=true`
- `AUTH_COOKIE_SAME_SITE=none` for cross-site Vercel/Render requests

Use an authorized staging database for migration.

## Vercel

Keep same-origin API rewrites when possible. Configure `VITE_BASE_URL` only for direct API access. Verify refresh and socket cookie behavior after deployment.

## Release order

1. Deploy the migration-compatible backend.
2. Run dry-run and status migration commands.
3. Apply the migration to staging.
4. Deploy the frontend cookie/CSRF integration.
5. Test login, refresh, logout, and Socket.IO.
6. Enable SMTP verification/reset operations after credentials are configured.

Production deployment and database changes are not performed by this repository implementation.
