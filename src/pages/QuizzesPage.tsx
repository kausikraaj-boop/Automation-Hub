import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, HelpCircle, RotateCcw, XCircle } from 'lucide-react';
import { TOPIC_QUIZZES } from '../data/quizzes';
import { useAuth } from '../context/AuthContext';

export const QuizzesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeQuizId = searchParams.get('quiz');
  const { progress, recordQuizScore } = useAuth();

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const activeQuiz = useMemo(
    () => (activeQuizId ? TOPIC_QUIZZES.find((q) => q.id === activeQuizId) : undefined),
    [activeQuizId],
  );

  const openQuiz = (id: string) => {
    setAnswers({});
    setSubmitted(false);
    setSearchParams({ quiz: id });
  };

  if (activeQuiz) {
    const total = activeQuiz.questions.length;
    const answeredCount = Object.keys(answers).length;
    const correctCount = activeQuiz.questions.filter((q) => answers[q.id] === q.correctIndex).length;
    const scorePct = Math.round((correctCount / total) * 100);

    const handleSubmit = async () => {
      setSubmitted(true);
      await recordQuizScore(activeQuiz.id, scorePct);
    };

    return (
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <button
          type="button"
          onClick={() => {
            setAnswers({});
            setSubmitted(false);
            setSearchParams({});
          }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9BA1AE] hover:text-[#FF9F1C]"
        >
          <ArrowLeft className="h-4 w-4" /> All Topic Quizzes
        </button>

        <div className="mt-5 rounded-2xl border border-[#22262F] bg-[#111318] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs uppercase tracking-wider text-[#38BDF8]">
                {activeQuiz.difficulty} · {total} questions
              </div>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#F4F7FB]">{activeQuiz.title}</h1>
            </div>
            {submitted && (
              <div className="rounded-xl border border-[#FF9F1C]/50 bg-[#07080A] px-4 py-2 text-right">
                <div className="font-mono text-[10px] uppercase text-[#9BA1AE]">Score</div>
                <div className="font-display text-xl font-bold text-[#FF9F1C]">
                  {scorePct}% ({correctCount}/{total})
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 space-y-6">
            {activeQuiz.questions.map((q, idx) => {
              const picked = answers[q.id];
              return (
                <div key={q.id} className="rounded-xl border border-[#22262F] bg-[#07080A] p-5">
                  <div className="font-display text-sm font-bold text-[#F4F7FB] sm:text-base">
                    <span className="mr-2 font-mono text-[#FF9F1C]">{idx + 1}.</span>
                    {q.prompt}
                  </div>
                  <div className="mt-3 space-y-2">
                    {q.options.map((opt, oIdx) => {
                      const isPicked = picked === oIdx;
                      const isCorrect = oIdx === q.correctIndex;
                      let cls = 'border-[#22262F] bg-[#111318] text-[#CBD5E1] hover:border-[#38BDF8]';
                      if (submitted) {
                        if (isCorrect) cls = 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#F4F7FB]';
                        else if (isPicked) cls = 'border-red-500/60 bg-red-500/15 text-red-200';
                        else cls = 'border-[#1B1F27] bg-[#0C0E12] text-[#7E8594]';
                      } else if (isPicked) {
                        cls = 'border-[#FF9F1C] bg-[#FF9F1C]/15 text-[#F4F7FB]';
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: oIdx }))}
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${cls}`}
                        >
                          <span>{opt}</span>
                          {submitted && isCorrect && <CheckCircle2 className="h-4 w-4 text-[#38BDF8] shrink-0" />}
                          {submitted && isPicked && !isCorrect && <XCircle className="h-4 w-4 text-red-400 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                  {submitted && (
                    <p className="mt-3 border-t border-[#1B1F27] pt-2.5 text-xs leading-relaxed text-[#9BA1AE]">
                      <strong className="text-[#38BDF8]">Explanation:</strong> {q.explanation}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-[#9BA1AE]">
              {answeredCount}/{total} answered
            </span>
            {!submitted ? (
              <button
                type="button"
                disabled={answeredCount < total}
                onClick={handleSubmit}
                className="rounded-xl bg-[#FF9F1C] px-5 py-2.5 text-sm font-semibold text-[#07080A] hover:bg-[#FFB142] disabled:opacity-40"
              >
                Submit Quiz
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAnswers({});
                  setSubmitted(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#22262F] bg-[#07080A] px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] hover:border-[#38BDF8]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Retake Quiz
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
        Knowledge Check
      </p>
      <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB] sm:text-4xl">
        Topic-Wise Quizzes
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#9BA1AE]">
        Test your understanding across all 8 industrial automation modules with instant feedback and engineering explanations.
      </p>

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {TOPIC_QUIZZES.map((quiz) => {
          const best = progress.quizBestScores[quiz.id];
          return (
            <button
              key={quiz.id}
              type="button"
              onClick={() => openQuiz(quiz.id)}
              className="group flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-5 text-left transition hover:border-[#FF9F1C]/60"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-xs text-[#9BA1AE]">
                  <span>{quiz.questions.length} Qs</span>
                  <span className="text-[#FF9F1C]">{quiz.difficulty}</span>
                </div>
                <h2 className="mt-3 font-display text-base font-bold text-[#F4F7FB] group-hover:text-[#FF9F1C] transition">
                  {quiz.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#9BA1AE]">{quiz.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-[#22262F] pt-3 text-xs">
                <span className="font-mono text-[#38BDF8]">
                  {best !== undefined ? `Best: ${best}%` : 'Not attempted'}
                </span>
                <HelpCircle className="h-4 w-4 text-[#9BA1AE] group-hover:text-[#FF9F1C]" />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
