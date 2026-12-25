# EduZone Platform Architecture

EduZone is a single professional learning platform that combines a Udemy-style
course marketplace with a LinkedIn-style professional network. Students,
instructors, recruiters, organizations, and administrators share one identity,
notification center, search system, trust model, and analytics platform.

## Product Areas

### Identity and Professional Profile

- Email/password authentication, refresh sessions, optional social login and MFA.
- Public professional profile, headline, about, location, industry, skills,
  experience, education, certifications, languages, portfolio, services, and
  open-to-work preferences.
- Role capabilities for student, instructor, administrator, recruiter, and
  organization manager without splitting one person into multiple accounts.
- Privacy controls, profile visibility, blocked users, account export, account
  deletion, verification, and abuse reporting.

### Professional Network

- People discovery, connection requests, accepted connections, followers,
  following, blocks, mutes, contact import, recommendations, endorsements, and
  profile recommendations.
- Personalized feed containing posts, articles, course shares, certificates,
  company updates, events, and job announcements.
- Reactions, threaded comments, mentions, hashtags, reposts, bookmarks, polls,
  link previews, media, post editing, audience controls, and moderation.
- Creator mode, newsletters, collaborative articles, analytics, and scheduled
  publishing.

### Learning Marketplace

- Course discovery, categories, search, recommendations, previews, curriculum,
  instructor profiles, ratings, reviews, wishlists, carts, coupons, checkout,
  orders, refunds, taxes, invoices, subscriptions, and gifting.
- Video lessons, text lessons, resources, quizzes, assignments, coding exercises,
  notes, Q&A, announcements, downloadable content, progress, accessibility,
  certificates, and learning reminders.
- Instructor onboarding, course builder, draft/review/publish workflow, pricing,
  promotions, coupons, learner management, Q&A, reviews, revenue, payouts, and
  course analytics.
- Business learning: organizations, seat management, private courses, learning
  paths, compliance assignments, team analytics, and SSO/SCIM.

### Jobs and Recruiting

- Company pages, jobs, saved jobs, alerts, applications, screening questions,
  resumes, cover letters, application stages, interview scheduling, and status
  updates.
- Recruiter seats, talent search, projects, candidate notes, outreach, pipeline,
  hiring team permissions, and recruiting analytics.
- Skill-to-course and skill-to-job recommendations connect the network and
  learning marketplace.

### Messaging and Collaboration

- One-to-one and group conversations, attachments, reactions, replies, read
  receipts, typing indicators, presence, message requests, archive, mute, block,
  and search.
- Groups, events, live sessions, webinars, communities, invitations, RSVPs,
  moderators, and group learning paths.

### Platform Operations

- Unified search for people, courses, posts, jobs, companies, groups, and events.
- In-app, email, and push notifications with per-category preferences and digest
  delivery.
- Admin moderation queues, reports, content takedowns, account restrictions,
  audit logs, impersonation support, refunds, payouts, feature flags, and CMS.
- Product analytics, recommendation signals, experimentation, observability,
  backups, retention policies, rate limiting, and security monitoring.

## Backend Domains

| Domain          | Primary collections                                     | API namespace              |
| --------------- | ------------------------------------------------------- | -------------------------- |
| Identity        | users, sessions, verifications                          | `/api/auth`, `/api/users`  |
| Profiles        | professionalprofiles, recommendations, endorsements     | `/api/network/profile`     |
| Network graph   | connections, follows, blocks                            | `/api/network/connections` |
| Social content  | socialposts, socialreactions, socialcomments, bookmarks | `/api/network/posts`       |
| Messaging       | conversations, messages, messageReceipts                | `/api/messages`            |
| Companies       | companies, companyAdmins, companyFollowers              | `/api/companies`           |
| Jobs            | jobs, applications, savedJobs, jobAlerts                | `/api/jobs`                |
| Learning        | courses, sections, lessons, quizzes, assignments        | `/api/courses`             |
| Commerce        | carts, wishlists, orders, payments, refunds, coupons    | `/api/marketplace`         |
| Community       | groups, memberships, events, attendees                  | `/api/community`           |
| Notifications   | notifications, preferences, deliveries                  | `/api/notifications`       |
| Search          | search documents and suggestion indexes                 | `/api/search`              |
| Trust and admin | reports, moderationCases, auditLogs                     | `/api/admin`               |

Controllers own HTTP concerns, services own business transactions, models own
persistence constraints, and background workers own email, media processing,
search indexing, recommendation refreshes, digests, and analytics aggregation.

## Frontend Structure

```text
client/src/
  app/                 Redux store and application providers
  components/
    layout/            Global and workspace navigation
    common/            Reusable controls and states
    network/           Post, profile, connection, and messaging UI
    learning/          Course and learning UI
    marketplace/       Commerce UI
  features/
    auth/
    network/
    messaging/
    jobs/
    companies/
    marketplace/
    course/
    notifications/
    search/
  pages/
    network/
    messages/
    jobs/
    companies/
    app/
    admin/
    instructor/
  routes/              Route definitions and authorization guards
  services/            HTTP, realtime, upload, and telemetry clients
```

## Authorization Model

- Authentication establishes the person; roles add capabilities.
- Object ownership and organization membership are checked in addition to role.
- Students may learn, buy, post, connect, message, apply, and manage profiles.
- Instructors additionally create courses, manage learners, and receive payouts.
- Recruiter and company permissions are organization-scoped capabilities.
- Administrators use audited moderation and support permissions rather than
  unrestricted UI assumptions.

## Critical Workflows

1. Paid checkout creates a pending order and payment intent. A verified payment
   webhook marks the order paid, creates enrollments, records instructor revenue,
   clears cart items, and emits notifications.
2. A connection request creates one canonical graph edge. Acceptance updates the
   edge and emits feed, messaging, recommendation, and notification events.
3. Feed reads combine followed entities, accepted connections, relevance signals,
   privacy filters, moderation state, and cursor pagination.
4. Course publishing validates curriculum completeness, ownership, media state,
   pricing, policy compliance, and review status before public indexing.
5. Job applications snapshot the submitted resume and answers so later profile
   edits do not rewrite hiring history.

## Delivery Order

1. Foundation: professional profiles, connections, social posts, reactions,
   comments, feed, marketplace cart/wishlist/orders.
2. Communication: realtime messaging, notification preferences, follows,
   bookmarks, mentions, and unified search.
3. Careers: companies, jobs, applications, recruiter workflows, and alerts.
4. Learning depth: curriculum builder, quizzes, Q&A, reviews, coupons, payments,
   refunds, payouts, subscriptions, and organization learning.
5. Community and scale: groups, events, newsletters, moderation, recommendations,
   search indexing, background workers, and analytics pipelines.
