# Run the project

You need Node.js 20.19+, 22.13+ or 24+ (`node -v`) and MongoDB (local or Atlas).
On Atlas use a separate database name, such as `support-crm-local`.

## Terminal 1: backend (Windows PowerShell)

    cd server
    npm install
    Copy-Item .env.example .env
    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
    notepad .env

In `.env` set `MONGO_URI`, `JWT_SECRET` (the text printed above), `ADMIN_NAME`,
`ADMIN_EMAIL` and `ADMIN_PASSWORD` (10+ characters). Then:

    npm run create-admin
    npm run seed
    npm test
    npm run dev

If you already have a `.env`, keep it, add any missing lines from `.env.example`,
and run `npm run seed` again.

## Terminal 2: frontend

    cd client
    npm install
    Copy-Item .env.example .env
    npm run dev

Open http://localhost:5173. On macOS or Linux use `cp` instead of `Copy-Item`.

## Turn on AI (optional)

1. Create a key at https://aistudio.google.com/apikey
2. Put it in `server/.env` as `GEMINI_API_KEY=...`
3. Restart the backend, create a ticket and open it.
4. To measure accuracy on the sample complaints: `npm run eval` (takes about 2 minutes).

Use only made-up data while testing, and check Google's terms for your key.
Never commit `.env`.

## Show the full customer journey

1. Choose **Try the demo**, then **Customer simulator** in the sidebar (new tab).
2. Pick **Where is my order?** and send it. Read the reply, then choose
   **Yes, that solved it**. The complaint closes as AI-resolved.
3. Pick **Money taken twice** and send it. It goes to a person.
4. Choose **See it in the CRM**, then **Take over**, **Suggest a reply** and
   **Send (simulated)**. The reply appears in the customer tab within 5 seconds.
5. Close the complaint in the CRM. The customer sees that it is resolved.

Without a Gemini key, every complaint goes to a person, and you have no AI
reply to send from step 4.

## Try the AI Agent (needs a key)

1. Open the demo and choose **Simulate partner complaint**, then **Run AI Agent**.
2. "Payment deducted twice" (Arjun Mehta) should escalate without the AI replying.
3. A delivery question may get a simulated reply. It closes only after you choose
   **Simulate: customer says solved**.

The demo makes at most `AI_DEMO_DAILY_LIMIT` AI requests a day. On your own
account, new complaints are handled by the agent automatically.

## Try the partner webhook (optional)

Set `WEBHOOK_SECRET=my-local-secret` in `server/.env`, restart, then in PowerShell:

    $body = '{"platform":"Amazon","external_id":"A-1","customer_name":"Test User","customer_email":"test@example.com","subject":"Late order","description":"Where is my order?"}'
    Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/webhooks/complaints -Headers @{"x-webhook-secret"="my-local-secret"} -ContentType "application/json" -Body $body

The complaint appears under your admin login. Sending it again creates no duplicate.

## Deploy to Render

1. API service: set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your frontend URL),
   `DEMO_ENABLED=true`, for AI `GEMINI_API_KEY`, and for the webhook `WEBHOOK_SECRET`.
2. Frontend static site: `VITE_API_URL` = API URL ending in `/api`, and a rewrite
   from `/*` to `/index.html`.
3. From your computer, point `MONGO_URI` at the live database, run
   `npm run create-admin` and `npm run seed`, then point it back.
4. Deploy both services together.

## Put it in your Git repository

In your existing clone:

    git checkout -b upgrade
    git rm client/src/components/Navbar.jsx

Copy the files from this zip over the clone, then:

    git add .
    git status
    git commit -m "Add auth, dashboard and AI features"

Check in `git status` that no `.env` file is listed.
