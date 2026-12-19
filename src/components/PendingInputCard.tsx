"use client";

import { useState } from "react";
import { Check, HelpCircle, ShieldCheck, X, Send } from "lucide-react";
import type { AnswerPayload, NormalizedPendingInput } from "@/lib/types";
import { cn } from "@/lib/utils";

type PendingInputCardProps = {
  input: NormalizedPendingInput;
  disabled?: boolean;
  onSubmitAnswer: (payload: AnswerPayload) => void;
};

export function PendingInputCard({
  input,
  disabled,
  onSubmitAnswer,
}: PendingInputCardProps) {
  const [selectedByQuestion, setSelectedByQuestion] = useState<Record<string, string[]>>({});
  const [textByQuestion, setTextByQuestion] = useState<Record<string, string>>({});
  const [validationError, setValidationError] = useState<string | null>(null);

  if (input.kind === "approval") {
    const canApprove = input.acceptedAnswers.includes("approve");
    const canReject = input.acceptedAnswers.includes("reject");

    return (
      <div className="mt-3 rounded-2xl border border-amber-500/30 bg-[#171510] p-4 shadow-lg animate-fade-in">
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-amber-300">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          Approval required before generating
        </div>

        <p className="text-sm font-medium text-zinc-100">{input.prompt}</p>

        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {canApprove && (
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onSubmitAnswer({
                  inputRequestId: input.id,
                  answer: { kind: "approval", decision: "approve" },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              <Check className="h-3.5 w-3.5" />
              Approve &amp; Generate
            </button>
          )}
          {canReject && (
            <button
              type="button"
              disabled={disabled}
              onClick={() =>
                onSubmitAnswer({
                  inputRequestId: input.id,
                  answer: { kind: "approval", decision: "reject" },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 transition hover:bg-white/10 disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" />
              Revise Plan
            </button>
          )}
        </div>
      </div>
    );
  }

  // Clarification questions
  const toggleOption = (questionId: string, optionId: string, multiple: boolean) => {
    setValidationError(null);
    setSelectedByQuestion((prev) => {
      const current = prev[questionId] ?? [];
      if (multiple) {
        return {
          ...prev,
          [questionId]: current.includes(optionId)
            ? current.filter((id) => id !== optionId)
            : [...current, optionId],
        };
      }
      return {
        ...prev,
        [questionId]: current[0] === optionId ? [] : [optionId],
      };
    });
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (disabled) return;

    const answers = input.questions.map((question) => {
      const selectedOptionIds = selectedByQuestion[question.id] ?? [];
      const text = (textByQuestion[question.id] ?? "").trim();
      return {
        questionId: question.id,
        selectedOptionIds,
        ...(question.allowText && text ? { text } : {}),
      };
    });

    // Enforce SDK rule: each question requires at least one option OR nonempty text
    const unanswered = answers.find(
      (a) => a.selectedOptionIds.length === 0 && !a.text
    );
    if (unanswered) {
      setValidationError("Please answer each question (pick an option or enter a reply).");
      return;
    }

    setValidationError(null);
    onSubmitAnswer({
      inputRequestId: input.id,
      answer: { kind: "answers", answers },
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-3 rounded-2xl border border-amber-500/30 bg-[#171510] p-4 shadow-lg animate-fade-in"
    >
      <div className="mb-2 flex items-center gap-2 text-xs font-medium text-amber-300">
        <HelpCircle className="h-4 w-4 shrink-0" />
        The agent needs a quick clarification
      </div>
      {input.prompt && (
        <p className="mb-3 text-xs text-zinc-400">{input.prompt}</p>
      )}

      <div className="space-y-4">
        {input.questions.map((question) => {
          const selected = selectedByQuestion[question.id] ?? [];
          const textVal = textByQuestion[question.id] ?? "";

          return (
            <div key={question.id} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-zinc-100">{question.text}</p>
                {question.multiple && (
                  <span className="shrink-0 text-[10px] uppercase tracking-wider text-zinc-500">
                    Multi-select
                  </span>
                )}
              </div>

              {question.options.length > 0 && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {question.options.map((option) => {
                    const isSelected = selected.includes(option.id);
                    return (
                      <button
                        key={option.id}
                        type="button"
                        disabled={disabled}
                        onClick={() =>
                          toggleOption(question.id, option.id, question.multiple)
                        }
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left text-xs transition",
                          isSelected
                            ? "border-violet-400 bg-violet-500/20 text-violet-100"
                            : "border-white/10 bg-white/[0.03] text-zinc-300 hover:border-white/25 hover:bg-white/[0.06]"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium">{option.label}</span>
                          {isSelected && <Check className="h-3.5 w-3.5 text-violet-300" />}
                        </div>
                        {option.description && (
                          <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-400">
                            {option.description}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {question.allowText && (
                <input
                  type="text"
                  disabled={disabled}
                  value={textVal}
                  onChange={(event) => {
                    setValidationError(null);
                    setTextByQuestion((prev) => ({
                      ...prev,
                      [question.id]: event.target.value,
                    }));
                  }}
                  placeholder={
                    question.options.length > 0
                      ? "Or write your own direction…"
                      : "Type your answer…"
                  }
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-violet-400 focus:outline-none"
                />
              )}
            </div>
          );
        })}
      </div>

      {validationError && (
        <p className="mt-3 text-xs text-amber-300">{validationError}</p>
      )}

      <div className="mt-4 flex justify-end">
        <button
          type="submit"
          disabled={disabled}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3.5 py-2 text-xs font-medium text-white transition hover:bg-violet-500 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          Continue
        </button>
      </div>
    </form>
  );
}
