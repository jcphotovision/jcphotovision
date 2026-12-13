"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { type Question, type QuestionType, QUESTION_TYPES } from "@/lib/catalog";

const newId = () => Math.random().toString(36).slice(2, 10);

/** Edits the question list and submits it as JSON in a hidden "questions" field. */
export function QuestionBuilder({ initial }: { initial: Question[] }) {
  const [questions, setQuestions] = useState<(Question & { optionsText: string })[]>(
    (initial.length ? initial : [{ id: newId(), label: "", type: "short" as QuestionType, required: true }]).map((q) => ({ ...q, optionsText: (q.options ?? []).join("\n") })),
  );
  const update = (i: number, patch: Partial<Question & { optionsText: string }>) => setQuestions((qs) => qs.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  const move = (i: number, d: -1 | 1) =>
    setQuestions((qs) => {
      const next = [...qs];
      [next[i], next[i + d]] = [next[i + d], next[i]];
      return next;
    });
  const serialized = JSON.stringify(
    questions.map(({ optionsText, ...q }) => ({
      ...q,
      options: q.type === "choice" ? optionsText.split("\n").map((o) => o.trim()).filter(Boolean) : undefined,
    })),
  );

  return (
    <div>
      <input type="hidden" name="questions" value={serialized} />
      <ol className="space-y-4">
        {questions.map((q, i) => (
          <li key={q.id} className="rounded-2xl p-4 ring-1 ring-hairline">
            <div className="flex items-start gap-3">
              <span className="mt-2.5 w-5 shrink-0 text-[13px] text-faint tabular-nums">{i + 1}.</span>
              <div className="min-w-0 flex-1 space-y-3">
                <input className="field" placeholder="Question" value={q.label} onChange={(e) => update(i, { label: e.target.value })} aria-label={`Question ${i + 1}`} />
                <div className="flex flex-wrap items-center gap-4">
                  <select className="field w-auto py-2 text-[14px]" value={q.type} onChange={(e) => update(i, { type: e.target.value as QuestionType })} aria-label="Answer type">
                    {QUESTION_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <label className="flex cursor-pointer items-center gap-2 text-[14px]">
                    <input type="checkbox" checked={q.required} onChange={(e) => update(i, { required: e.target.checked })} className="h-4 w-4 accent-ink" />
                    Required
                  </label>
                </div>
                {q.type === "choice" && (
                  <textarea className="field text-[14px]" rows={3} placeholder={"Options, one per line"} value={q.optionsText} onChange={(e) => update(i, { optionsText: e.target.value })} aria-label="Options" />
                )}
              </div>
              <div className="flex shrink-0 flex-col items-center gap-0.5">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-mist disabled:opacity-30" aria-label="Move up">
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button type="button" disabled={i === questions.length - 1} onClick={() => move(i, 1)} className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-mist disabled:opacity-30" aria-label="Move down">
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button type="button" onClick={() => setQuestions((qs) => qs.filter((_, j) => j !== i))} className="flex h-7 w-7 items-center justify-center rounded-full text-muted hover:bg-danger-soft hover:text-danger" aria-label="Remove question">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" onClick={() => setQuestions((qs) => [...qs, { id: newId(), label: "", type: "short", required: false, optionsText: "" }])} className="btn btn-outline btn-sm mt-4">
        <Plus className="h-4 w-4" /> Add question
      </button>
    </div>
  );
}
