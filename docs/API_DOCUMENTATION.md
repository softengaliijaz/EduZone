# EduZone API Documentation

The API is mounted by Express under `/api`. The server has 124 route definitions across 23 route modules.

## Route namespaces

| Namespace | Purpose |
| --- | --- |
| `/api/auth` | Registration, login, refresh, logout, profile, role assignment |
| `/api/users` | User operations |
| `/api/admin` | Administrative operations |
| `/api/courses` | Course discovery and management |
| `/api/lessons` | Lesson operations |
| `/api/assignments` | Assignment operations |
| `/api/benefits` | Educational benefits |
| `/api/blogs` | Blog CRUD |
| `/api/comments` | Course comments |
| `/api/likes` | Content likes |
| `/api/ratings` | Course ratings |
| `/api/contact` | Contact submissions |
| `/api/notifications` | User notifications |
| `/api/analytics` | Admin, instructor, and student analytics |
| `/api/marketplace` | Wishlist, cart, and orders |
| `/api/network` | Profiles, posts, connections, and network activity |
| `/api/messages` | Conversations and messaging |
| `/api/jobs` | Job listings and applications |
| `/api/attendance` | Attendance operations |
| `/api/todos` | User-owned todo operations |
| `/api/privacy-policy` | Privacy policy content |
| `/api/terms-conditions` | Terms content |

## Authentication

Protected routes accept an HTTP-only access-token cookie or a bearer access token. Refresh tokens are managed through the HTTP-only `refresh_token` cookie. The legacy `token` cookie is retained for compatibility.

## Response conventions

Successful and error responses should use the centralized response helpers. Protected endpoints return `401` when authentication is missing or invalid and `403` when the authenticated role cannot access the resource.

## Health check

`GET /health`

Returns `200` while MongoDB is connected and `503` when disconnected.
