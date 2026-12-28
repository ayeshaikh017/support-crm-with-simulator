# How to explain this project

## One line
A MERN platform that collects complaints from many sources; an AI Agent handles
routine ones under strict rules and escalates the rest to people.

## Demo script (2 minutes)
"I am the customer on Amazon." Send **Where is my order?**, show the reply and
confirm. Then send **Money taken twice**: "Here the agent must not decide, so it
escalates." Take over in the CRM, reply, and show it arriving for the customer.
Finish with the History panel. Say clearly that the channels are simulated.

## The flow

    form / partner webhook / simulator
      -> intake.js (save first)
      -> agent.js: classify -> order record -> knowledge base -> rules -> model decides -> rules check
           -> reply (simulated) and wait for the customer -> close only on confirmation
           -> or escalate to the least busy human agent, with the reason

## The key idea
**The model proposes, the code decides.** It cannot issue refunds or change
records: no such function exists. It returns a suggestion, and `agent.js`
accepts or rejects it.

It always escalates when: priority is Urgent; words suggest fraud, legal or
safety issues; records show two payments; a refund is overdue; or no policy
matches. It also escalates on low confidence, a missing policy citation, a
policy not approved for AI replies, a reply claiming an action, or any error.

## Where to look

| Question | File (in `server/`) |
|---|---|
| Agent steps and safety rules | `services/agent.js` |
| Gemini calls and masking | `services/ai.js` |
| Knowledge search | `services/knowledge.js`, `services/similarity.js` |
| Status, escalation, history | `services/workflow.js` |
| Roles | `middleware/auth.js` |
| Endpoints | `routes/` |

## Likely questions

**Is this really an agent?** It is a controlled workflow agent. It uses tools
(order lookup, knowledge search, ticket update, messaging) in a fixed order,
with one model decision. The model does not choose tools freely. That is
deliberate: it is predictable, testable and safe.

**What if the AI is wrong?** Replying does not close a complaint, people can
take over, and every step is recorded. The confidence score is the model's own
estimate, not a measured probability.

**Prompt injection?** The complaint is marked as data, output must match a JSON
schema, and the rules run in code, where text cannot change them.

**What goes to Google?** Complaint text, policies and the order record without
the email. Emails and phone-like numbers are masked, names in the text are not.

**Customer privacy between orders?** Order ID and email must both match.

**How accurate is it?** Run `npm run eval` and quote your own result. It is a
small hand-labelled sample.

**Next steps?** Job queue, embeddings, real channel APIs, frontend tests.

Only claim what you have run yourself, and say that you used an AI assistant if asked.
