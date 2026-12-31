import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Cpu, FolderOpen, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LADDER_SAMPLES, ST_SAMPLES } from '../plc/samples';

export const PlaygroundHubPage: React.FC = () => {
  const { savedPrograms, deleteProgram, user } = useAuth();

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FF9F1C]">
          Virtual PLC Laboratory
        </p>
        <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB] sm:text-4xl">
          PLC Playground
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#9BA1AE]">
          Choose an IDE below to program, step through scan cycles, verify challenges, and control simulated industrial machinery. Programs run in a deterministic virtual PLC simulator rather than physical hardware.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Ladder Logic IDE card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#38BDF8]/15 text-[#38BDF8]">
                <Cpu className="h-6 w-6" />
              </div>
              <span className="font-mono text-xs text-[#38BDF8]">IEC 61131-3 · LD</span>
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-[#F4F7FB]">Ladder Logic IDE</h2>
            <p className="mt-2 text-sm text-[#9BA1AE]">
              Visual 4-pane workbench with instruction toolbox, series and parallel OR branches, timers/counters, live Signal Cyan power flow, and interactive plant previews.
            </p>
            <div className="mt-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#9BA1AE]">
                Quick-Launch Sample Programs
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {LADDER_SAMPLES.map((s) => (
                  <Link
                    key={s.id}
                    to="/ide/ladder"
                    state={{ sampleId: s.id }}
                    className="rounded-xl border border-[#22262F] bg-[#07080A] px-3 py-2 text-xs font-medium text-[#F4F7FB] transition hover:border-[#38BDF8] hover:text-[#38BDF8]"
                  >
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <Link
            to="/ide/ladder"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#38BDF8] px-5 py-3 text-sm font-semibold text-[#07080A] hover:opacity-90"
          >
            Open Ladder Logic IDE <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Structured Text IDE card */}
        <div className="flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-6">
          <div>
            <div className="flex items-center justify-between">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#FF9F1C]/15 text-[#FF9F1C]">
                <Code2 className="h-6 w-6" />
              </div>
              <span className="font-mono text-xs text-[#FF9F1C]">IEC 61131-3 · ST</span>
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-[#F4F7FB]">Structured Text IDE</h2>
            <p className="mt-2 text-sm text-[#9BA1AE]">
              CodeMirror 6 editor with syntax highlighting, autocomplete, formatting, inline syntax/runtime diagnostics, safe AST interpreter, and shared virtual plant devices.
            </p>
            <div className="mt-5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#9BA1AE]">
                Quick-Launch Sample Programs
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {ST_SAMPLES.map((s) => (
                  <Link
                    key={s.id}
                    to="/ide/st"
                    state={{ sampleId: s.id }}
                    className="rounded-xl border border-[#22262F] bg-[#07080A] px-3 py-2 text-xs font-medium text-[#F4F7FB] transition hover:border-[#FF9F1C] hover:text-[#FF9F1C]"
                  >
                    {s.name}
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <Link
            to="/ide/st"
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF9F1C] px-5 py-3 text-sm font-semibold text-[#07080A] hover:bg-[#FFB142]"
          >
            Open Structured Text IDE <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      {/* Saved Programs */}
      <section className="mt-10 rounded-2xl border border-[#22262F] bg-[#111318] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#F4F7FB]">
            <FolderOpen className="h-5 w-5 text-[#38BDF8]" /> Saved Programs
          </h2>
          <span className="font-mono text-xs text-[#9BA1AE]">
            {user ? `Synced to ${user.email}` : 'Guest Mode · Stored locally in browser'}
          </span>
        </div>

        {savedPrograms.length === 0 ? (
          <p className="mt-4 text-sm text-[#9BA1AE]">
            No saved programs yet. Open either IDE and click Save to keep your work here.
          </p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {savedPrograms.map((prog) => (
              <div
                key={prog.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#22262F] bg-[#07080A] p-3.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-mono text-[10px] font-bold uppercase ${
                        prog.language === 'ladder' ? 'text-[#38BDF8]' : 'text-[#FF9F1C]'
                      }`}
                    >
                      {prog.language === 'ladder' ? 'LD' : 'ST'}
                    </span>
                    <span className="truncate text-sm font-semibold text-[#F4F7FB]">{prog.name}</span>
                  </div>
                  <div className="mt-0.5 font-mono text-[10px] text-[#7E8594]">
                    Updated {new Date(prog.updatedAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Link
                    to={prog.language === 'ladder' ? '/ide/ladder' : '/ide/st'}
                    state={{ savedProgramId: prog.id }}
                    className="rounded-lg bg-[#111318] px-2.5 py-1.5 text-xs font-medium text-[#F4F7FB] hover:text-[#FF9F1C]"
                  >
                    Open
                  </Link>
                  <button
                    type="button"
                    onClick={() => deleteProgram(prog.id)}
                    aria-label={`Delete program ${prog.name}`}
                    className="rounded-lg p-1.5 text-[#7E8594] hover:bg-[#111318] hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
