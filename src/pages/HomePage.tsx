import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, Code2, Cpu, Play, Wrench } from 'lucide-react';
import { LEARNING_MODULES, TOTAL_LESSON_COUNT } from '../data/curriculum';
import { PRACTICAL_PROJECTS } from '../data/projects';
import { useAuth } from '../context/AuthContext';
import { LogicCoreAnimation } from '../components/LogicCoreAnimation';

export const HomePage: React.FC = () => {
  const { progress } = useAuth();
  const completedCount = progress.completedLessonIds.length;
  const pct = TOTAL_LESSON_COUNT > 0 ? Math.round((completedCount / TOTAL_LESSON_COUNT) * 100) : 0;

  return (
    <div className="relative z-10">
      {/* HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-16 sm:px-6 lg:pt-16 lg:pb-20">
        <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <h1 className="font-display text-4xl font-bold uppercase tracking-[0.06em] text-[#F4F7FB] sm:text-5xl lg:text-[54px] lg:leading-[1.05]">
              AUTOMATION <span className="text-[#FF9F1C]">HUB</span>
            </h1>
            <p className="mt-4 font-display text-base font-semibold uppercase tracking-[0.18em] text-[#38BDF8] sm:text-lg">
              LEARN. PROGRAM. SIMULATE. AUTOMATE.
            </p>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#9BA1AE] sm:text-lg">
              Explore industrial automation, master PLC programming and experience real-world industrial processes through interactive learning.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                to="/modules"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF9F1C] px-6 py-3 text-sm font-semibold text-[#07080A] transition hover:bg-[#FFB142] whitespace-nowrap"
              >
                Start Learning
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/playground"
                className="inline-flex items-center gap-2 rounded-xl border border-[#22262F] bg-[#111318] px-6 py-3 text-sm font-semibold text-[#F4F7FB] transition hover:border-[#38BDF8] hover:text-[#38BDF8] whitespace-nowrap"
              >
                <Play className="h-4 w-4 text-[#38BDF8]" />
                Explore PLC Playground
              </Link>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#9BA1AE]">
              <Link to="/ide/ladder" className="inline-flex items-center gap-1.5 hover:text-[#38BDF8] transition">
                <Cpu className="h-3.5 w-3.5 text-[#38BDF8]" /> Open Ladder Logic IDE
              </Link>
              <Link to="/ide/st" className="inline-flex items-center gap-1.5 hover:text-[#FF9F1C] transition">
                <Code2 className="h-3.5 w-3.5 text-[#FF9F1C]" /> Open Structured Text IDE
              </Link>
            </div>

            {/* Clean stats strip */}
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[#22262F] pt-6">
              <div>
                <dd className="font-display text-2xl font-bold text-[#F4F7FB]">{TOTAL_LESSON_COUNT}</dd>
                <dt className="mt-0.5 text-xs text-[#9BA1AE]">Structured Lessons</dt>
              </div>
              <div>
                <dd className="font-display text-2xl font-bold text-[#38BDF8]">8</dd>
                <dt className="mt-0.5 text-xs text-[#9BA1AE]">Industrial Modules</dt>
              </div>
              <div>
                <dd className="font-display text-2xl font-bold text-[#FF9F1C]">{pct}%</dd>
                <dt className="mt-0.5 text-xs text-[#9BA1AE]">Your Progress</dt>
              </div>
            </dl>
          </div>

          {/* Animated Industrial Automation Scene & Fixed Logic Core */}
          <div className="lg:col-span-6">
            <LogicCoreAnimation variant="hero" />
          </div>
        </div>
      </section>

      {/* DUAL PLC IDEs SHOWCASE */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FF9F1C]">
              Interactive Virtual PLC Lab
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F4F7FB] sm:text-3xl">
              Two Professional PLC Programming IDEs
            </h2>
          </div>
          <p className="max-w-md text-xs text-[#9BA1AE]">
            Both editors execute deterministically on the same shared virtual PLC engine and drive live plant simulations (virtual simulator, not physical hardware).
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-6 transition hover:border-[#38BDF8]/60">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
                <Cpu className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#F4F7FB]">Ladder Logic IDE</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9BA1AE]">
                Build visual multi-rung diagrams with NO/NC contacts, parallel OR branches, OUT/SET/RST coils, TON/TOF timers, and CTU/CTD counters. Watch energized paths highlight live in Signal Cyan.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-[#9BA1AE]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" /> 6 editable industrial sample programs</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" /> Real-time I/O switches, watch table &amp; plant viewer</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#38BDF8]" /> Automated pass/fail programming challenges</li>
              </ul>
            </div>
            <Link
              to="/ide/ladder"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#38BDF8] hover:underline"
            >
              Launch Ladder Logic IDE <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-6 transition hover:border-[#FF9F1C]/60">
            <div>
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF9F1C]/15 text-[#FF9F1C]">
                <Code2 className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#F4F7FB]">Structured Text (ST) IDE</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#9BA1AE]">
                Write IEC 61131-3 Structured Text with syntax highlighting, autocomplete, formatting, and line-level diagnostics. Powered by a safe AST interpreter with loop-guard protection.
              </p>
              <ul className="mt-4 space-y-1.5 text-xs text-[#9BA1AE]">
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#FF9F1C]" /> IF/ELSIF, CASE state machines, FOR/WHILE &amp; functions</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#FF9F1C]" /> Hardware I/O mapping via AT %IX / %QX / %MX / %IW</li>
                <li className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-[#FF9F1C]" /> Built-in TON/TOF/CTU/CTD &amp; live variable inspector</li>
              </ul>
            </div>
            <Link
              to="/ide/st"
              className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#FF9F1C] hover:underline"
            >
              Launch Structured Text IDE <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 8 STRUCTURED MODULES */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
              Core Curriculum
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F4F7FB] sm:text-3xl">
              8 Structured Learning Modules
            </h2>
          </div>
          <Link to="/modules" className="text-sm font-semibold text-[#FF9F1C] hover:underline whitespace-nowrap">
            Explore All →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {LEARNING_MODULES.map((mod) => {
            const done = mod.lessons.filter((l) => progress.completedLessonIds.includes(l.id)).length;
            return (
              <Link
                key={mod.id}
                to={`/modules/${mod.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-5 transition hover:border-[#FF9F1C]/60"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="font-bold text-[#FF9F1C]">MODULE {mod.number}</span>
                    <span className="text-[#9BA1AE]">{mod.difficulty}</span>
                  </div>
                  <h3 className="mt-3 font-display text-base font-bold text-[#F4F7FB] group-hover:text-[#FF9F1C] transition">
                    {mod.title}
                  </h3>
                  <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#9BA1AE]">
                    {mod.description}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[#22262F] pt-3 font-mono text-[11px] text-[#9BA1AE]">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-[#38BDF8]" />
                    {mod.lessons.length} lessons
                  </span>
                  <span className={done === mod.lessons.length && done > 0 ? 'text-[#38BDF8]' : ''}>
                    {done}/{mod.lessons.length}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* FEATURED PRACTICAL PROJECTS */}
      <section className="mx-auto max-w-7xl px-4 pt-12 pb-20 sm:px-6">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FF9F1C]">
              Applied Engineering
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold text-[#F4F7FB] sm:text-3xl">
              Practical Automation Projects
            </h2>
          </div>
          <Link to="/projects" className="text-sm font-semibold text-[#38BDF8] hover:underline whitespace-nowrap">
            View All 8 Projects →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PRACTICAL_PROJECTS.slice(0, 4).map((proj) => (
            <Link
              key={proj.id}
              to={`/projects/${proj.id}`}
              className="group rounded-2xl border border-[#22262F] bg-[#111318] p-5 transition hover:border-[#38BDF8]/60"
            >
              <div className="flex items-center justify-between font-mono text-xs text-[#9BA1AE]">
                <span className="text-[#38BDF8]">PROJECT {proj.number}</span>
                <span>{proj.difficulty}</span>
              </div>
              <h3 className="mt-3 font-display text-base font-bold text-[#F4F7FB] group-hover:text-[#38BDF8] transition">
                {proj.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#9BA1AE]">{proj.summary}</p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#FF9F1C]">
                <Wrench className="h-3.5 w-3.5" /> Simulate &amp; Inspect
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
};
