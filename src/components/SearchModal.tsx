import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Code2, Cpu, Search, Wrench, X } from 'lucide-react';
import { ALL_LESSONS } from '../data/curriculum';
import { PRACTICAL_PROJECTS } from '../data/projects';
import { GLOSSARY_TERMS } from '../data/glossary';
import { LADDER_SAMPLES, ST_SAMPLES } from '../plc/samples';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchHit {
  id: string;
  kind: 'Lesson' | 'Project' | 'Ladder Sample' | 'ST Sample' | 'Glossary';
  title: string;
  subtitle: string;
  to: string;
  state?: Record<string, unknown>;
}

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose }) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const index = useMemo<SearchHit[]>(() => {
    return [
      ...ALL_LESSONS.map((l) => ({
        id: `l-${l.id}`,
        kind: 'Lesson' as const,
        title: l.title,
        subtitle: `${l.moduleTitle} — ${l.summary}`,
        to: `/modules/${l.moduleId}/${l.id}`,
      })),
      ...PRACTICAL_PROJECTS.map((p) => ({
        id: `p-${p.id}`,
        kind: 'Project' as const,
        title: p.title,
        subtitle: p.summary,
        to: `/projects/${p.id}`,
      })),
      ...LADDER_SAMPLES.map((s) => ({
        id: `ld-${s.id}`,
        kind: 'Ladder Sample' as const,
        title: s.name,
        subtitle: s.description,
        to: '/ide/ladder',
        state: { sampleId: s.id },
      })),
      ...ST_SAMPLES.map((s) => ({
        id: `st-${s.id}`,
        kind: 'ST Sample' as const,
        title: s.name,
        subtitle: s.description,
        to: '/ide/st',
        state: { sampleId: s.id },
      })),
      ...GLOSSARY_TERMS.map((g) => ({
        id: `g-${g.term}`,
        kind: 'Glossary' as const,
        title: g.term,
        subtitle: g.definition,
        to: `/glossary?q=${encodeURIComponent(g.term)}`,
      })),
    ];
  }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return index.slice(0, 8);
    return index
      .filter((item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q))
      .slice(0, 14);
  }, [index, query]);

  if (!open) return null;

  const iconFor = (kind: SearchHit['kind']) => {
    switch (kind) {
      case 'Lesson':
      case 'Glossary':
        return <BookOpen className="h-4 w-4 text-[#38BDF8]" />;
      case 'Project':
        return <Wrench className="h-4 w-4 text-[#FF9F1C]" />;
      case 'Ladder Sample':
        return <Cpu className="h-4 w-4 text-[#38BDF8]" />;
      case 'ST Sample':
        return <Code2 className="h-4 w-4 text-[#FF9F1C]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#07080A]/80 px-4 pt-20 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Search AUTOMATION HUB"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#22262F] bg-[#111318] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#22262F] px-4 py-3">
          <Search className="h-5 w-5 text-[#9BA1AE] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search lessons, Ladder/ST samples, projects, or terms..."
            aria-label="Search query"
            className="w-full bg-transparent text-sm text-[#F4F7FB] placeholder-[#7E8594] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded-md p-1 text-[#9BA1AE] hover:bg-[#07080A] hover:text-[#F4F7FB]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm text-[#9BA1AE]">
              No matching lessons, projects, or glossary terms found.
            </div>
          ) : (
            results.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  navigate(hit.to, hit.state ? { state: hit.state } : undefined);
                  onClose();
                }}
                className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-[#07080A]"
              >
                <div className="mt-0.5 shrink-0">{iconFor(hit.kind)}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-[#F4F7FB]">{hit.title}</span>
                    <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-[#9BA1AE]">
                      {hit.kind}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[#9BA1AE]">{hit.subtitle}</p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
