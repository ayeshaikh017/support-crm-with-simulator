# Support CRM: AI-assisted complaint resolution

One place for complaints from partner platforms, stores, email and phone. An AI
Agent answers routine ones within strict rules and passes the rest to people.
Built with React, Express and MongoDB.

**Simulated:** partner platforms (Amazon, Flipkart), order and payment records,
and all messages to customers. Nothing is connected to or sent to a real service.

- Run it: [SETUP.md](SETUP.md)
- Explain it: [INTERVIEW.md](INTERVIEW.md)

## Features

- Roles: **Admin** (everything, manages agents and policies), **Human agent**
  (complaints assigned to or entered by them), **Demo** (sample data only).
  Customers have no accounts.
- Complaints: source, order ID, search, filters, pagination, assignment, notes, history
- AI Agent: classifies, checks the order record, searches the knowledge base, then
  replies, asks for details or escalates
- Knowledge base managed by the admin, with per-article permission for AI replies
- Dashboard, analytics, customers, agent workload, similar-ticket detection
- Partner webhook with a shared secret and duplicate protection

## API

All under `/api`. Login token needed unless noted. Errors: `{ "message": "..." }`.

| Method and path | Purpose |
|---|---|
| `GET /health`, `GET /auth/config`, `POST /auth/login`, `POST /auth/demo` | No token |
| `GET /auth/me`, `PUT /auth/password` | Current user |
| `POST /tickets`, `GET /tickets` | Create, list (`?page=` to paginate) |
| `GET /tickets/:id`, `PUT /tickets/:id` | Details, update |
| `POST /tickets/:id/agent` | Run the AI Agent |
| `POST /tickets/:id/take-over`, `/reply`, `/customer-response` | Human actions and simulation |
| `POST /tickets/:id/classify`, `/suggest-reply`, `GET /tickets/:id/similar` | Agent tools |
| `GET /stats/dashboard`, `GET /insights`, `GET /customers` | Reporting |
| `GET/POST /agents`, `DELETE /agents/:id` | Agents (changes: admin) |
| `GET/POST /articles`, `PUT/DELETE /articles/:id` | Knowledge base (changes: admin) |
| `POST /webhooks/complaints` | Partner intake, header `x-webhook-secret` |
| `POST /integrations/simulate` | Demo only |

## Not built yet

- Real partner APIs and real email, SMS or phone delivery
- Notifications, customer satisfaction ratings, photo evidence upload
- A job queue: a restart during an AI run can leave a complaint "New"; run the agent again

## Known limitations

- The knowledge search and duplicate detection compare words, not meaning.
- The login token is kept in `localStorage`.
- The demo is shared between visitors until `npm run seed` resets it.
- The frontend has no automated tests.
