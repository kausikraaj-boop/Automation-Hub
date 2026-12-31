import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Award, BookOpen, CheckCircle2, Code2, Cpu, FolderOpen, LogIn, Trash2, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LEARNING_MODULES, TOTAL_LESSON_COUNT } from '../data/curriculum';
import { TOPIC_QUIZZES } from '../data/quizzes';
import { PLC_CHALLENGES } from '../plc/samples';

export const DashboardPage: React.FC = () => {
  const { user, isGuest, progress, savedPrograms, deleteProgram, exitGuestMode } = useAuth();
  const navigate = useNavigate();

  const completedLessons = progress.completedLessonIds.length;
  const progressPct = TOTAL_LESSON_COUNT > 0 ? Math.round((completedLessons / TOTAL_LESSON_COUNT) * 100) : 0;
  const quizScores = Object.values(progress.quizBestScores);
  const avgQuiz = quizScores.length > 0 ? Math.round(quizScores.reduce((a, b) => a + b, 0) / quizScores.length) : 0;
  const completedChallenges = progress.completedChallengeIds.length;

  const level =
    progressPct >= 75 && completedChallenges >= 4
      ? 'Advanced'
      : progressPct >= 30 || completedChallenges >= 1 || quizScores.length >= 2
        ? 'Intermediate'
        : 'Beginner';

  const badges = [
    { id: 'first-lesson', title: 'First Scan', desc: 'Complete your first lesson', earned: completedLessons >= 1 },
    { id: 'module-master', title: 'Module Complete', desc: 'Finish all lessons in any module', earned: LEARNING_MODULES.some((m) => m.lessons.every((l) => progress.completedLessonIds.includes(l.id))) },
    { id: 'quiz-ace', title: 'Quiz Ace', desc: 'Score 80%+ on a topic quiz', earned: quizScores.some((s) => s >= 80) },
    { id: 'challenger', title: 'Logic Builder', desc: 'Pass a PLC coding challenge', earned: completedChallenges >= 1 },
    { id: 'saved-prog', title: 'Lab Author', desc: 'Save your own PLC program', earned: savedPrograms.length >= 1 },
    { id: 'dual-ide', title: 'Bilingual Engineer', desc: 'Save both a Ladder and an ST program', earned: savedPrograms.some((p) => p.language === 'ladder') && savedPrograms.some((p) => p.language === 'st') },
  ];

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FF9F1C]">
            Student Dashboard
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB]">
            {user ? `Welcome, ${user.name}` : 'Guest Learning Workspace'}
          </h1>
          <p className="mt-1 text-sm text-[#9BA1AE]">
            {user ? user.email : 'Your progress and saved PLC programs are stored locally in this browser.'}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-[#38BDF8]/40 bg-[#111318] px-4 py-2 text-right">
            <div className="font-mono text-[10px] uppercase tracking-wider text-[#9BA1AE]">Current Level</div>
            <div className="font-display text-base font-bold text-[#38BDF8]">{level}</div>
          </div>
          {isGuest && !user && (
            <button
              type="button"
              onClick={() => {
                exitGuestMode();
                navigate('/', { replace: true });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF9F1C] px-4 py-3 text-xs font-semibold text-[#07080A] hover:bg-[#FFB142]"
            >
              <LogIn className="h-4 w-4" /> Sign In / Save
            </button>
          )}
        </div>
      </div>

      {/* KPI Summary */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
          <div className="flex items-center justify-between text-xs text-[#9BA1AE]">
            <span>Overall Progress</span>
            <BookOpen className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F7FB]">{progressPct}%</div>
          <div className="mt-1 font-mono text-xs text-[#9BA1AE]">
            {completedLessons} of {TOTAL_LESSON_COUNT} lessons
          </div>
        </div>
        <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
          <div className="flex items-center justify-between text-xs text-[#9BA1AE]">
            <span>Average Quiz Score</span>
            <Award className="h-4 w-4 text-[#FF9F1C]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#FF9F1C]">
            {quizScores.length > 0 ? `${avgQuiz}%` : '—'}
          </div>
          <div className="mt-1 font-mono text-xs text-[#9BA1AE]">
            {quizScores.length} of {TOPIC_QUIZZES.length} quizzes taken
          </div>
        </div>
        <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
          <div className="flex items-center justify-between text-xs text-[#9BA1AE]">
            <span>Challenges Passed</span>
            <Trophy className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#38BDF8]">
            {completedChallenges}/{PLC_CHALLENGES.length}
          </div>
          <div className="mt-1 font-mono text-xs text-[#9BA1AE]">Ladder &amp; Structured Text</div>
        </div>
        <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
          <div className="flex items-center justify-between text-xs text-[#9BA1AE]">
            <span>Saved PLC Programs</span>
            <FolderOpen className="h-4 w-4 text-[#FF9F1C]" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F4F7FB]">{savedPrograms.length}</div>
          <div className="mt-1 font-mono text-xs text-[#9BA1AE]">
            {user ? 'Account storage' : 'Local browser'}
          </div>
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Saved Programs */}
        <section className="rounded-2xl border border-[#22262F] bg-[#111318] p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#F4F7FB]">Saved PLC Programs</h2>
            <div className="flex gap-2">
              <Link to="/ide/ladder" className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#38BDF8] hover:border-[#38BDF8]">
                <Cpu className="h-3.5 w-3.5" /> + Ladder
              </Link>
              <Link to="/ide/st" className="inline-flex items-center gap-1 rounded-lg border border-[#22262F] bg-[#07080A] px-2.5 py-1.5 text-xs text-[#FF9F1C] hover:border-[#FF9F1C]">
                <Code2 className="h-3.5 w-3.5" /> + ST
              </Link>
            </div>
          </div>

          {savedPrograms.length === 0 ? (
            <p className="mt-4 text-sm text-[#9BA1AE]">
              You have not saved any PLC programs yet. Launch the Ladder Logic IDE or Structured Text IDE and click Save.
            </p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {savedPrograms.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 rounded-xl border border-[#22262F] bg-[#07080A] px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`font-mono text-[10px] font-bold uppercase ${p.language === 'ladder' ? 'text-[#38BDF8]' : 'text-[#FF9F1C]'}`}>
                        {p.language === 'ladder' ? 'LD' : 'ST'}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#F4F7FB]">{p.name}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-[#9BA1AE]">
                      {p.description} · {new Date(p.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      to={p.language === 'ladder' ? '/ide/ladder' : '/ide/st'}
                      state={{ savedProgramId: p.id }}
                      className="rounded-lg bg-[#111318] px-3 py-1.5 text-xs font-medium text-[#F4F7FB] hover:text-[#FF9F1C]"
                    >
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => deleteProgram(p.id)}
                      aria-label={`Delete ${p.name}`}
                      className="rounded-lg p-1.5 text-[#7E8594] hover:bg-[#111318] hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Module progress breakdown */}
          <h3 className="mt-8 font-display text-base font-bold text-[#F4F7FB]">Module Progress</h3>
          <div className="mt-3 space-y-2.5">
            {LEARNING_MODULES.map((m) => {
              const done = m.lessons.filter((l) => progress.completedLessonIds.includes(l.id)).length;
              const best = progress.quizBestScores[m.quizId];
              return (
                <Link
                  key={m.id}
                  to={`/modules/${m.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#1B1F27] bg-[#07080A]/70 px-3.5 py-2.5 text-xs hover:border-[#38BDF8]/50"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-[#FF9F1C]">{m.number}</span>
                    <span className="truncate font-medium text-[#F4F7FB]">{m.title}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[#9BA1AE]">
                    {done}/{m.lessons.length}
                    {best !== undefined && <span className="ml-2 text-[#38BDF8]">{best}%</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Achievements */}
        <section className="rounded-2xl border border-[#22262F] bg-[#111318] p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-[#F4F7FB]">Achievement Badges</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            {badges.map((b) => (
              <div
                key={b.id}
                className={`flex items-start gap-3 rounded-xl border p-3.5 ${
                  b.earned
                    ? 'border-[#38BDF8]/50 bg-[#38BDF8]/10'
                    : 'border-[#22262F] bg-[#07080A]/60 opacity-65'
                }`}
              >
                <CheckCircle2 className={`mt-0.5 h-4 w-4 shrink-0 ${b.earned ? 'text-[#38BDF8]' : 'text-[#475569]'}`} />
                <div>
                  <div className="text-sm font-semibold text-[#F4F7FB]">{b.title}</div>
                  <div className="text-xs text-[#9BA1AE]">{b.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
