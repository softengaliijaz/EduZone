# Authentication Testing

## Backend

```bash
cd server
npm test
npm audit --omit=dev
```

The suite includes Argon2id hashing, bcrypt compatibility, password policy, analytics, authorization, environment, and upload tests.

## Frontend

```bash
cd client
npm run lint
npm run build
```

## Manual verification

Use isolated accounts and a local database:

1. Register a 15-character-password account.
2. Verify login, profile restoration, refresh, and logout.
3. Repeat login in separate browser contexts and verify multi-device sessions.
4. Change password and confirm all sessions are revoked.
5. Verify a legacy bcrypt account can log in and migrate to Argon2.
6. Test forgot/reset pages with an SMTP or local mail mock.
7. Test suspended and disabled account denial.
