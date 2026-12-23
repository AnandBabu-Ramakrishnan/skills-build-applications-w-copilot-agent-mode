# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

- Presentation tier decision: Keep routes and shared API access in the frontend presentation tier. Each capability page uses the shared client and exposes loading, populated, empty, and accessible error states without changing the route or port contracts.
- Logic tier decision: Keep HTTP handling thin in the Express routes and put request validation, business rules, and database operations in the service layer. Return deliberate 4xx responses for invalid input or missing records; do not expose Mongoose cast errors as 500 responses.
- Data tier decision: Make required fields explicit in the Mongoose schemas and use an empty members array as the team default. Keep seed operations additive and idempotent so they preserve unrelated records.
- Activity tracking approach: Accept only `userId`, `teamId`, `type`, and positive `minutes`; validate ID format and that both referenced records exist before creating an activity. Derive points from minutes in the service rather than trusting client-supplied points, and set `occurredAt` when creating the record.
- Team management approach: List and create teams through the service. Require a name, preserve the submitted name and mascot, and default omitted members to an empty array.
- Leaderboard approach: Aggregate activity points by team, sort totals descending, and assign sequential 1-based ranks. Include teams with no activities at zero points so the result represents all teams.
- Workout suggestions approach: Find the user by email and use their goal and recent activities to select matching workout records. Put the best match first and include a human-readable reason; return a deliberate 4xx when no user matches.

## Test plan

Run lower tiers before dependent tiers. A failure in a data test points to schema or seed behavior; an API failure points to service/route behavior or its persistence contract; a frontend failure points to API integration or presentation states. Build failures indicate type-checking or bundling problems, even if behavior tests pass.

- Data tier: `npm run test:data --prefix octofit-tracker/backend` — last observed: 4 failed, 1 passed. Failures identify missing required schema validation for users, teams, activities, or workouts; the idempotent seed test passed.
- API logic tier: `npm run test:api --prefix octofit-tracker/backend` — last observed: 4 failed. The activity and team creation tests received `501`; the leaderboard was empty; workout suggestions omitted a useful match reason.
- Presentation tier: `npm test --prefix octofit-tracker/frontend` — last observed: 15 failed. The capability pages are placeholders and do not yet render API data or loading, empty, and accessible error states.
- Backend build: `npm run build --prefix octofit-tracker/backend` — last observed: passed. A future failure indicates TypeScript compilation/type errors.
- Frontend build: `npm run build --prefix octofit-tracker/frontend` — last observed: passed. A future failure indicates TypeScript or Vite production-build errors.
- Exercise validation: `node --test tests/exercise-validation.test.mjs` — last observed: failed because the README copy-exercise badge has the wrong template owner/name and `.github/steps/2-step.md` is missing. These are exercise-repository setup issues, separate from the application tiers.
