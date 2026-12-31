import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, Clock, Code2, Cpu, HelpCircle } from 'lucide-react';
import { LEARNING_MODULES, TOTAL_LESSON_COUNT } from '../data/curriculum';
import { useAuth } from '../context/AuthContext';
import { ModuleDiagram } from '../components/ModuleDiagram';

export const ModulesPage: React.FC = () => {
  const { trackId, lessonId } = useParams<{ trackId?: string; lessonId?: string }>();
  const { progress, toggleLessonComplete } = useAuth();
  const [filter, setFilter] = useState<'All' | 'Beginner' | 'Intermediate'>('All');

  const activeModule = trackId ? LEARNING_MODULES.find((m) => m.id === trackId) : undefined;
  const activeLesson = activeModule
    ? activeModule.lessons.find((l) => l.id === lessonId) ?? activeModule.lessons[0]
    : undefined;

  if (activeModule && activeLesson) {
    const lessonIdx = activeModule.lessons.findIndex((l) => l.id === activeLesson.id);
    const prevLesson = lessonIdx > 0 ? activeModule.lessons[lessonIdx - 1] : null;
    const nextLesson =
      lessonIdx < activeModule.lessons.length - 1 ? activeModule.lessons[lessonIdx + 1] : null;
    const isCompleted = progress.completedLessonIds.includes(activeLesson.id);
    const modDone = activeModule.lessons.filter((l) =>
      progress.completedLessonIds.includes(l.id),
    ).length;

    return (
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to="/modules"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9BA1AE] hover:text-[#FF9F1C]"
          >
            <ArrowLeft className="h-4 w-4" /> All 8 Modules
          </Link>
          <div className="font-mono text-xs text-[#9BA1AE]">
            Module {activeModule.number} · {modDone}/{activeModule.lessons.length} completed
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Sidebar lesson list */}
          <aside className="lg:col-span-4 xl:col-span-3">
            <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-4 lg:sticky lg:top-24">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF9F1C]">
                Module {activeModule.number}
              </div>
              <h1 className="mt-1 font-display text-lg font-bold text-[#F4F7FB]">{activeModule.title}</h1>
              <div className="mt-4 space-y-1">
                {activeModule.lessons.map((l, idx) => {
                  const done = progress.completedLessonIds.includes(l.id);
                  const current = l.id === activeLesson.id;
                  return (
                    <Link
                      key={l.id}
                      to={`/modules/${activeModule.id}/${l.id}`}
                      className={`flex items-start gap-2.5 rounded-xl px-3 py-2.5 text-xs transition ${
                        current
                          ? 'bg-[#FF9F1C]/15 text-[#FF9F1C] border border-[#FF9F1C]/35 font-semibold'
                          : 'text-[#9BA1AE] hover:bg-[#07080A] hover:text-[#F4F7FB] border border-transparent'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#38BDF8]" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#475569]" />
                      )}
                      <span className="leading-snug">
                        {idx + 1}. {l.title}
                      </span>
                    </Link>
                  );
                })}
              </div>
              <div className="mt-4 border-t border-[#22262F] pt-3">
                <Link
                  to={`/quizzes?quiz=${activeModule.quizId}`}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#22262F] bg-[#07080A] px-3 py-2 text-xs font-semibold text-[#38BDF8] hover:border-[#38BDF8]"
                >
                  <HelpCircle className="h-3.5 w-3.5" /> Take Module Quiz
                </Link>
              </div>
            </div>
          </aside>

          {/* Lesson content reader */}
          <article className="lg:col-span-8 xl:col-span-9">
            <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 font-mono text-xs text-[#9BA1AE]">
                  <span className="text-[#38BDF8]">
                    Lesson {lessonIdx + 1} of {activeModule.lessons.length}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {activeLesson.durationMin} min
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => toggleLessonComplete(activeLesson.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    isCompleted
                      ? 'border border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                      : 'bg-[#FF9F1C] text-[#07080A] hover:bg-[#FFB142]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {isCompleted ? 'Completed' : 'Mark Complete'}
                </button>
              </div>

              <h2 className="mt-4 font-display text-2xl font-bold text-[#F4F7FB] sm:text-3xl">
                {activeLesson.title}
              </h2>
              <p className="mt-2 text-base text-[#9BA1AE]">{activeLesson.summary}</p>

              <ModuleDiagram id={activeLesson.diagramId} className="mt-6" />

              <div className="mt-8 space-y-6">
                {activeLesson.sections.map((sec) => (
                  <section key={sec.heading}>
                    <h3 className="font-display text-lg font-bold text-[#F4F7FB]">{sec.heading}</h3>
                    <p className="mt-2 text-sm leading-7 text-[#CBD5E1]">{sec.body}</p>
                  </section>
                ))}
              </div>

              {/* Practical Example */}
              <div className="mt-8 rounded-xl border border-[#38BDF8]/30 bg-[#07080A] p-5">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#38BDF8]">
                  Practical Example
                </div>
                <h4 className="mt-1 font-display text-base font-bold text-[#F4F7FB]">
                  {activeLesson.example.title}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-[#9BA1AE]">
                  {activeLesson.example.description}
                </p>
                {activeLesson.example.code && (
                  <pre className="mt-3 overflow-x-auto rounded-lg border border-[#22262F] bg-[#0C0E12] p-3.5 font-mono text-xs leading-relaxed text-[#F4F7FB]">
                    {activeLesson.example.code}
                  </pre>
                )}
                {activeLesson.tryInIde && (
                  <Link
                    to={activeLesson.tryInIde.language === 'ladder' ? '/ide/ladder' : '/ide/st'}
                    state={{ sampleId: activeLesson.tryInIde.sampleId }}
                    className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#FF9F1C] px-4 py-2 text-xs font-semibold text-[#07080A] hover:bg-[#FFB142]"
                  >
                    {activeLesson.tryInIde.language === 'ladder' ? (
                      <Cpu className="h-3.5 w-3.5" />
                    ) : (
                      <Code2 className="h-3.5 w-3.5" />
                    )}
                    {activeLesson.tryInIde.label}
                  </Link>
                )}
              </div>

              {/* Key Takeaways */}
              <div className="mt-6 rounded-xl border border-[#22262F] bg-[#07080A]/70 p-5">
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF9F1C]">
                  Key Takeaways
                </h4>
                <ul className="mt-2.5 space-y-2 text-sm text-[#CBD5E1]">
                  {activeLesson.keyTakeaways.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-1 h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Exercise */}
              <div className="mt-6 rounded-xl border border-[#FF9F1C]/30 bg-[#FF9F1C]/5 p-5">
                <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#FF9F1C]">
                  Practice Exercise
                </h4>
                <p className="mt-1.5 text-sm text-[#F4F7FB]">{activeLesson.exercise}</p>
              </div>

              {/* Prev / Next */}
              <div className="mt-8 flex items-center justify-between gap-4 border-t border-[#22262F] pt-6">
                {prevLesson ? (
                  <Link
                    to={`/modules/${activeModule.id}/${prevLesson.id}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#22262F] bg-[#07080A] px-4 py-2.5 text-xs font-semibold text-[#F4F7FB] hover:border-[#38BDF8]"
                  >
                    <ArrowLeft className="h-4 w-4" /> Previous
                  </Link>
                ) : (
                  <span />
                )}
                {nextLesson ? (
                  <Link
                    to={`/modules/${activeModule.id}/${nextLesson.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF9F1C] px-4 py-2.5 text-xs font-semibold text-[#07080A] hover:bg-[#FFB142]"
                  >
                    Next Lesson <ArrowRight className="h-4 w-4" />
                  </Link>
                ) : (
                  <Link
                    to={`/quizzes?quiz=${activeModule.quizId}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#38BDF8] px-4 py-2.5 text-xs font-semibold text-[#07080A] hover:opacity-90"
                  >
                    Finish &amp; Take Quiz <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            </div>
          </article>
        </div>
      </div>
    );
  }

  const visibleModules =
    filter === 'All' ? LEARNING_MODULES : LEARNING_MODULES.filter((m) => m.difficulty === filter);

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
            Structured Curriculum
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB] sm:text-4xl">
            Industrial Automation Modules
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-[#9BA1AE]">
            {LEARNING_MODULES.length} engineering modules covering {TOTAL_LESSON_COUNT} lessons with technical schematics, worked examples, exercises, and linked quizzes.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[#22262F] bg-[#111318] p-1 self-start">
          {(['All', 'Beginner', 'Intermediate'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setFilter(lvl)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === lvl ? 'bg-[#FF9F1C] text-[#07080A]' : 'text-[#9BA1AE] hover:text-[#F4F7FB]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        {visibleModules.map((mod) => {
          const done = mod.lessons.filter((l) => progress.completedLessonIds.includes(l.id)).length;
          const quizBest = progress.quizBestScores[mod.quizId];
          return (
            <div
              key={mod.id}
              className="flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-6 transition hover:border-[#FF9F1C]/50"
            >
              <div>
                <div className="flex items-center justify-between font-mono text-xs">
                  <span className="font-bold text-[#FF9F1C]">MODULE {mod.number}</span>
                  <span className="text-[#9BA1AE]">{mod.difficulty}</span>
                </div>
                <h2 className="mt-2 font-display text-xl font-bold text-[#F4F7FB]">{mod.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#9BA1AE]">{mod.description}</p>

                <ul className="mt-4 grid gap-1 text-xs text-[#CBD5E1] sm:grid-cols-2">
                  {mod.lessons.slice(0, 6).map((l) => {
                    const checked = progress.completedLessonIds.includes(l.id);
                    return (
                      <li key={l.id} className="flex items-center gap-1.5 truncate">
                        {checked ? (
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
                        ) : (
                          <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#7E8594]" />
                        )}
                        <span className="truncate">{l.title}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#22262F] pt-4">
                <div className="font-mono text-xs text-[#9BA1AE]">
                  {done}/{mod.lessons.length} lessons
                  {quizBest !== undefined && (
                    <span className="ml-3 text-[#38BDF8]">Quiz best: {quizBest}%</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to={`/quizzes?quiz=${mod.quizId}`}
                    className="rounded-lg border border-[#22262F] bg-[#07080A] px-3 py-1.5 text-xs font-medium text-[#9BA1AE] hover:border-[#38BDF8] hover:text-[#38BDF8]"
                  >
                    Quiz
                  </Link>
                  <Link
                    to={`/modules/${mod.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF9F1C] px-3.5 py-1.5 text-xs font-semibold text-[#07080A] hover:bg-[#FFB142]"
                  >
                    Open Module <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
