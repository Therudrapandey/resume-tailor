# AI Resume Tailor

Paste your resume and a job description. The app returns:

- **A match score (0–100)** and a one-line verdict on the fit
- **Matched skills** and the **ATS keywords** to include
- **Skill gaps**, marked *required* or *nice-to-have*, each with a practical tip
- **A tailored professional summary**
- **Rewritten bullet points**, each next to the original and with the reason the new version is stronger

The prompt forbids inventing experience. When a stronger bullet needs a number the resume doesn't give, the rewrite leaves a placeholder such as `[X%]` for you to fill in.

> 🔗 **Live demo:** _add your Vercel URL here_
>
> 📸 _Add a screenshot or GIF here (e.g. `docs/demo.gif`)_

## Tech stack

| Layer | Choice |
|---|---|
| Frontend | Next.js (App Router), React, Tailwind CSS |
| API | Next.js Route Handler (`/api/tailor`) |
| AI | Claude (`claude-opus-5-5`) via the official `@anthropic-ai/sdk` |
| Validation | Zod, shared by the input check, the model's output schema and the TypeScript types |

## How it works

```
Browser ──POST /api/tailor──▶ Route handler ──▶ Claude (structured output)
   ▲                           │ validate input (Zod)          │
   └──────── typed JSON ◀──────┴── parse + validate ◀──────────┘
```

1. **Input validation:** the route checks that both texts are between 100 and 30,000 characters.
2. **Structured outputs:** `client.beta.messages.parse()` with `betaZodOutputFormat(TailorResultSchema)` makes Claude return JSON that matches the schema in [`src/lib/schema.ts`](src/lib/schema.ts), with no fragile `JSON.parse` on free text.
3. **Prompt design:** the system prompt in [`src/lib/tailor.ts`](src/lib/tailor.ts) sets the scoring rubric, a truthfulness rule and output limits.
4. **Resilience:** the app handles `refusal` and `max_tokens` stop reasons and maps SDK errors (auth, rate limit) to clear messages. It also opts into server-side refusal fallbacks, so a false-positive safety decline is retried on another model.

## Run it locally

```bash
git clone https://github.com/Therudrapandey/resume-tailor.git
cd resume-tailor
npm install
cp .env.example .env.local   # then paste your Anthropic API key into it
npm run dev
```

Open http://localhost:3000 and click **Try with sample data**.

Get an API key from the [Claude Console](https://platform.claude.com/). Each analysis costs a few cents.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. Import it at [vercel.com/new](https://vercel.com/new).
3. Add the environment variable `ANTHROPIC_API_KEY`.
4. Deploy, then put the URL at the top of this README.

> ⚠️ A public demo spends your API credits. Consider a spend limit in the Claude Console, or add rate limiting (see the roadmap).

## PDF endpoint

`POST /api/resume` takes structured facts and a job (`{ profile, job: { title, company, description } }`) and returns the tailored resume as data and as a base64 PDF.

- Every rewritten line is checked against the fact it came from. If it adds a number, tool, employer or seniority the facts don't show, the original wording is used and listed in `rejected`.
- If the Claude API can't be used (no credits, offline), the original bullets and skills are only reordered to match the job, and `method` is `"keywords"` instead of `"ai"`.
- `GET /api/resume` says whether the server is up, without spending credits.

## Project structure

```
src/
  app/
    page.tsx              # UI: inputs, score, gaps, rewritten bullets
    api/tailor/route.ts   # Analysis for the UI
    api/resume/route.ts   # Tailored resume as a PDF, for other programs
  lib/
    schema.ts             # Zod schemas (request + AI output) and types
    tailor.ts             # Claude call, system prompt, stop-reason handling
    build-resume.ts       # Tailored resume, checked line by line against the facts
    resume-schema.ts      # Schemas for the facts, the job and the AI draft
    resume-pdf.ts         # One-page, single-column PDF
    errors.ts, http.ts    # Error messages, blocking requests from other sites
    sample.ts             # Fictional sample resume and job
```

## Roadmap / ideas

- [ ] Upload a PDF or DOCX resume instead of pasting text
- [ ] Stream results progressively for a faster first paint
- [x] Export the tailored resume as a PDF (`/api/resume`)
- [ ] A "Download PDF" button in the UI
- [ ] Rate limiting per IP (e.g. Upstash) for the public demo
- [ ] An evaluation script: a fixed set of resume and job pairs with expected score ranges, to catch prompt regressions
- [ ] Cover-letter generator built from the same analysis

## What I learned

_Write 3–5 bullets here about prompt design, structured outputs, error handling and anything that surprised you. Recruiters read this section._

## License

MIT
