import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Code2, Cpu, Play, RotateCcw, Square, Wrench } from 'lucide-react';
import { PRACTICAL_PROJECTS } from '../data/projects';
import { createInitialMemory, executeLadderScan } from '../plc/ladderEngine';
import type { PlcMemory } from '../plc/types';
import { VirtualPlantViewer } from '../components/VirtualPlantViewer';

export const ProjectsPage: React.FC = () => {
  const { projectId } = useParams<{ projectId?: string }>();
  const navigate = useNavigate();
  const project = PRACTICAL_PROJECTS.find((p) => p.id === projectId);

  const [codeTab, setCodeTab] = useState<'ladder' | 'st'>('st');
  const [running, setRunning] = useState(false);
  const [memory, setMemory] = useState<PlcMemory>(() => createInitialMemory());
  const memRef = useRef(memory);
  memRef.current = memory;

  useEffect(() => {
    setRunning(false);
    const fresh = createInitialMemory();
    memRef.current = fresh;
    setMemory(fresh);
  }, [projectId]);

  useEffect(() => {
    if (!running || !project) return;
    const id = window.setInterval(() => {
      const res = executeLadderScan(project.ladderRungs, memRef.current, 100);
      memRef.current = res.memory;
      setMemory(res.memory);
    }, 100);
    return () => window.clearInterval(id);
  }, [running, project]);

  const toggleInput = (addr: string) => {
    setMemory((prev) => {
      const next = { ...prev, inputs: { ...prev.inputs, [addr]: !prev.inputs[addr] } };
      memRef.current = next;
      return next;
    });
  };

  if (project) {
    return (
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#9BA1AE] hover:text-[#FF9F1C]">
          <ArrowLeft className="h-4 w-4" /> All 8 Projects
        </Link>

        <div className="mt-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#38BDF8]">
              Project {project.number} · {project.difficulty}
            </div>
            <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB]">{project.title}</h1>
            <p className="mt-2 max-w-3xl text-sm text-[#9BA1AE]">{project.summary}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate('/ide/ladder', {
                  state: {
                    customRungs: project.ladderRungs,
                    programName: project.title,
                    plantScene: project.plantScene,
                    inputLabels: project.inputLabels,
                    outputLabels: project.outputLabels,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#38BDF8] px-4 py-2.5 text-xs font-semibold text-[#07080A] hover:opacity-90 whitespace-nowrap"
            >
              <Cpu className="h-4 w-4" /> Open in Ladder IDE
            </button>
            <button
              type="button"
              onClick={() =>
                navigate('/ide/st', {
                  state: {
                    customCode: project.stCode,
                    programName: project.title,
                    plantScene: project.plantScene,
                    inputLabels: project.inputLabels,
                    outputLabels: project.outputLabels,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#FF9F1C] px-4 py-2.5 text-xs font-semibold text-[#07080A] hover:bg-[#FFB142] whitespace-nowrap"
            >
              <Code2 className="h-4 w-4" /> Open in ST IDE
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Interactive Simulation */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="font-display text-base font-bold text-[#F4F7FB]">Live Virtual Simulation</h2>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setRunning((r) => !r)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      running
                        ? 'border border-red-500/50 bg-red-500/15 text-red-300'
                        : 'bg-[#FF9F1C] text-[#07080A]'
                    }`}
                  >
                    {running ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
                    {running ? 'Stop' : 'Run Simulation'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const fresh = createInitialMemory();
                      memRef.current = fresh;
                      setMemory(fresh);
                    }}
                    aria-label="Reset project simulation"
                    className="rounded-lg border border-[#22262F] bg-[#07080A] p-1.5 text-[#9BA1AE] hover:text-[#F4F7FB]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <VirtualPlantViewer scene={project.plantScene} memory={memory} onToggleInput={toggleInput} />

              <div className="mt-3 grid grid-cols-2 gap-1.5">
                {Object.entries(project.inputLabels).map(([addr, label]) => {
                  const on = Boolean(memory.inputs[addr]);
                  return (
                    <button
                      key={addr}
                      type="button"
                      onClick={() => toggleInput(addr)}
                      className={`flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left font-mono text-[11px] transition ${
                        on
                          ? 'border-[#38BDF8] bg-[#38BDF8]/15 text-[#38BDF8]'
                          : 'border-[#22262F] bg-[#07080A] text-[#9BA1AE] hover:text-[#F4F7FB]'
                      }`}
                    >
                      <span className="truncate">{addr} {label}</span>
                      <span className="ml-1 font-bold">{on ? '1' : '0'}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
              <h2 className="font-display text-base font-bold text-[#F4F7FB]">Step-by-Step Test Guide</h2>
              <ol className="mt-3 space-y-2 text-xs leading-relaxed text-[#CBD5E1]">
                {project.steps.map((s, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <span className="font-mono font-bold text-[#FF9F1C]">{idx + 1}.</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* Principle, I/O Table & Code */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-6">
              <h2 className="font-display text-lg font-bold text-[#F4F7FB]">Working Principle</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{project.workingPrinciple}</p>
              <h3 className="mt-5 font-display text-sm font-bold uppercase tracking-wider text-[#38BDF8]">
                Control Logic Equation
              </h3>
              <p className="mt-1.5 rounded-xl border border-[#22262F] bg-[#07080A] p-3.5 font-mono text-xs text-[#F4F7FB]">
                {project.controlLogic}
              </p>
            </div>

            <div className="rounded-2xl border border-[#22262F] bg-[#111318] p-6">
              <h2 className="font-display text-lg font-bold text-[#F4F7FB]">I/O Allocation Table</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#22262F] font-mono text-[10px] uppercase tracking-wider text-[#9BA1AE]">
                      <th className="py-2 pr-3">Address</th>
                      <th className="py-2 pr-3">Dir</th>
                      <th className="py-2 pr-3">Field Device</th>
                      <th className="py-2">Role</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B1F27]">
                    {project.ioTable.map((row) => (
                      <tr key={row.address}>
                        <td className="py-2 pr-3 font-mono font-semibold text-[#F4F7FB]">{row.address}</td>
                        <td className={`py-2 pr-3 font-mono font-semibold ${row.direction === 'IN' ? 'text-[#38BDF8]' : 'text-[#FF9F1C]'}`}>
                          {row.direction}
                        </td>
                        <td className="py-2 pr-3 text-[#CBD5E1]">{row.device}</td>
                        <td className="py-2 text-[#9BA1AE]">{row.role}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-[#22262F] bg-[#111318] overflow-hidden">
              <div className="flex items-center justify-between border-b border-[#22262F] bg-[#0C0E12] px-4 py-2">
                <div className="flex gap-1" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={codeTab === 'st'}
                    onClick={() => setCodeTab('st')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      codeTab === 'st' ? 'bg-[#FF9F1C] text-[#07080A]' : 'text-[#9BA1AE] hover:text-[#F4F7FB]'
                    }`}
                  >
                    Structured Text
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={codeTab === 'ladder'}
                    onClick={() => setCodeTab('ladder')}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      codeTab === 'ladder' ? 'bg-[#38BDF8] text-[#07080A]' : 'text-[#9BA1AE] hover:text-[#F4F7FB]'
                    }`}
                  >
                    Ladder Summary ({project.ladderRungs.length} rungs)
                  </button>
                </div>
              </div>
              {codeTab === 'st' ? (
                <pre className="overflow-x-auto bg-[#07080A] p-4 font-mono text-xs leading-relaxed text-[#F4F7FB]">
                  {project.stCode}
                </pre>
              ) : (
                <div className="space-y-2 bg-[#07080A] p-4 font-mono text-xs">
                  {project.ladderRungs.map((r, i) => (
                    <div key={r.id} className="rounded-lg border border-[#22262F] bg-[#0C0E12] p-3">
                      <div className="text-[10px] text-[#FF9F1C]">RUNG {i + 1} — {r.comment}</div>
                      <div className="mt-1.5 text-[#38BDF8]">
                        |{r.nodes.map((n) =>
                          n.kind === 'element'
                            ? `—[${n.element.type} ${n.element.address}]`
                            : `—(${n.paths.map((p) => p.map((e) => `${e.type} ${e.address}`).join(' AND ')).join(' OR ')})`,
                        ).join('')}—
                        {r.outputs.map((o) => `(${o.type} ${o.address})`).join(' ')}—|
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#FF9F1C]">
        Applied Automation Lab
      </p>
      <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB] sm:text-4xl">
        8 Practical Industrial Automation Projects
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#9BA1AE]">
        Every project includes an I/O allocation table, working principle, live interactive simulation, and both Ladder Logic and Structured Text implementations ready to open inside the IDEs.
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {PRACTICAL_PROJECTS.map((proj) => (
          <Link
            key={proj.id}
            to={`/projects/${proj.id}`}
            className="group flex flex-col justify-between rounded-2xl border border-[#22262F] bg-[#111318] p-6 transition hover:border-[#38BDF8]/60"
          >
            <div>
              <div className="flex items-center justify-between font-mono text-xs">
                <span className="font-bold text-[#38BDF8]">PROJECT {proj.number}</span>
                <span className="text-[#9BA1AE]">{proj.difficulty}</span>
              </div>
              <h2 className="mt-3 font-display text-lg font-bold text-[#F4F7FB] group-hover:text-[#38BDF8] transition">
                {proj.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#9BA1AE]">{proj.summary}</p>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-[#22262F] pt-3.5 text-xs">
              <span className="font-mono text-[#9BA1AE]">{proj.ioTable.length} I/O points</span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#FF9F1C]">
                <Wrench className="h-3.5 w-3.5" /> Open Project
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
};
