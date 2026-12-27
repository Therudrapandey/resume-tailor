"use client";

import { useState } from "react";
import type { TailorResult } from "@/lib/schema";
import { SAMPLE_JOB, SAMPLE_RESUME } from "@/lib/sample";

export default function Home() {
  const [resume, setResume] = useState("");
  const [job, setJob] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TailorResult | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resume, jobDescription: job }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed.");
      setResult(data as TailorResult);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }

  function loadSample() {
    setResume(SAMPLE_RESUME);
    setJob(SAMPLE_JOB);
    setResult(null);
    setError(null);
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">AI Resume Tailor</h1>
        <p className="mt-2 max-w-2xl text-neutral-600 dark:text-neutral-400">
          Paste your resume and a job description. Get a match score, the skills you&apos;re missing, and
          rewritten bullet points aimed at the role — without inventing experience you don&apos;t have.
        </p>
      </header>

      <form onSubmit={onSubmit} className="grid gap-4 md:grid-cols-2">
        <TextArea label="Your resume" value={resume} onChange={setResume} placeholder="Paste your resume as plain text…" />
        <TextArea label="Job description" value={job} onChange={setJob} placeholder="Paste the job posting…" />
        <div className="flex flex-wrap items-center gap-3 md:col-span-2">
          <button
            type="submit"
            disabled={loading || !resume.trim() || !job.trim()}
            className="rounded-lg bg-indigo-600 px-5 py-2.5 font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Analysing…" : "Tailor my resume"}
          </button>
          <button
            type="button"
            onClick={loadSample}
            className="rounded-lg border border-neutral-300 px-4 py-2.5 text-sm font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Try with sample data
          </button>
          {loading && <span className="text-sm text-neutral-500">This usually takes 15–40 seconds.</span>}
        </div>
      </form>

      {error && (
        <div role="alert" className="mt-6 rounded-lg border border-red-300 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          {error}
        </div>
      )}

      {result && <Results result={result} />}

      <footer className="mt-16 text-sm text-neutral-500">
        Built with Next.js and the Claude API. Your text is sent to the AI only to generate this analysis and isn&apos;t stored.
      </footer>
    </main>
  );
}

function TextArea(props: { label: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex items-baseline justify-between text-sm font-medium">
        {props.label}
        <span className="text-xs font-normal text-neutral-500">{props.value.length.toLocaleString()} chars</span>
      </span>
      <textarea
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        placeholder={props.placeholder}
        rows={16}
        className="w-full resize-y rounded-lg border border-neutral-300 bg-white p-3 font-mono text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 dark:border-neutral-700 dark:bg-neutral-900 dark:focus:ring-indigo-900"
      />
    </label>
  );
}

function scoreColor(score: number) {
  if (score >= 85) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 60) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-neutral-200 p-5 dark:border-neutral-800 ${className}`}>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone: "good" | "neutral" }) {
  const cls =
    tone === "good"
      ? "bg-emerald-50 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
      : "bg-neutral-100 text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200";
  return <span className={`rounded-full px-3 py-1 text-sm ${cls}`}>{children}</span>;
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="shrink-0 rounded-md border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-800"
    >
      {copied ? "Copied" : "Copy"}
    </button>
  );
}

function Results({ result }: { result: TailorResult }) {
  return (
    <div className="mt-10 grid gap-4 md:grid-cols-3">
      <Card title="Match score">
        <div className={`text-6xl font-bold tabular-nums ${scoreColor(result.matchScore)}`}>
          {result.matchScore}
          <span className="text-2xl text-neutral-400">/100</span>
        </div>
        <p className="mt-3 text-neutral-700 dark:text-neutral-300">{result.verdict}</p>
      </Card>

      <Card title="Skills you already match" className="md:col-span-2">
        <div className="flex flex-wrap gap-2">
          {result.matchedSkills.map((s) => (
            <Chip key={s} tone="good">{s}</Chip>
          ))}
        </div>
        <h3 className="mb-2 mt-5 text-sm font-semibold text-neutral-600 dark:text-neutral-400">ATS keywords to include</h3>
        <div className="flex flex-wrap gap-2">
          {result.atsKeywords.map((k) => (
            <Chip key={k} tone="neutral">{k}</Chip>
          ))}
        </div>
      </Card>

      <Card title="Gaps to address" className="md:col-span-3">
        <ul className="grid gap-3 sm:grid-cols-2">
          {result.missingSkills.map((m) => (
            <li key={m.skill} className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-900">
              <div className="flex items-center gap-2">
                <span className="font-medium">{m.skill}</span>
                <span
                  className={`rounded px-1.5 py-0.5 text-xs ${
                    m.importance === "required"
                      ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                      : "bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-200"
                  }`}
                >
                  {m.importance}
                </span>
              </div>
              <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">{m.tip}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card title="Tailored summary" className="md:col-span-3">
        <div className="flex items-start gap-3">
          <p className="flex-1 text-neutral-800 dark:text-neutral-200">{result.tailoredSummary}</p>
          <CopyButton text={result.tailoredSummary} />
        </div>
      </Card>

      <Card title="Rewritten bullet points" className="md:col-span-3">
        <ol className="space-y-4">
          {result.rewrittenBullets.map((b, i) => (
            <li key={i} className="rounded-lg border border-neutral-200 p-4 dark:border-neutral-800">
              <p className="text-sm text-neutral-500 line-through decoration-neutral-400">{b.original}</p>
              <div className="mt-2 flex items-start gap-3">
                <p className="flex-1 font-medium">{b.improved}</p>
                <CopyButton text={b.improved} />
              </div>
              <p className="mt-2 text-sm text-indigo-700 dark:text-indigo-300">Why: {b.why}</p>
            </li>
          ))}
        </ol>
      </Card>
    </div>
  );
}
