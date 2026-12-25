# EduZone Test Report

## Commands

| Check | Command | Result |
| --- | --- | --- |
| Frontend lint | `cd client && npm run lint` | Passed |
| Frontend build | `cd client && npm run build` | Passed |
| Backend tests | `cd server && npm test` | 7 passed, 0 failed |
| Backend dependency audit | `cd server && npm audit --omit=dev` | 0 vulnerabilities |

## Automated tests

The Node.js test-runner suite covers:

- Registration validation and email normalization
- Invalid names, emails, and weak passwords
- Login validation
- Missing production environment settings
- Matching/invalid production token secrets
- Valid production environment settings
- Configured upload directory behavior
- Analytics month bucketing and role authorization middleware

## Manual verification status

Live role workflows, real database CRUD, protected route testing, and cross-browser visual testing require isolated credentials and services. These checks are explicitly blocked rather than reported as passed.

## Retest checklist

- [ ] Register and log in with isolated student, instructor, and admin accounts
- [ ] Verify access-token refresh and logout across page reloads
- [ ] Create, publish, update, and delete a test course
- [ ] Enroll a test student and complete a lesson
- [ ] Verify persisted progress after logout/login
- [ ] Verify dashboard analytics against database records
- [ ] Test 320, 360, 390, 430, 768, 1024, 1280, 1440, and 1920px widths
- [ ] Test Chrome, Edge, Firefox, and WebKit
