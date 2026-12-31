import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search } from 'lucide-react';
import { GLOSSARY_TERMS } from '../data/glossary';

const CATEGORIES = [
  'All',
  'PLC',
  'Programming',
  'Sensors & Actuators',
  'HMI & SCADA',
  'Networks',
  'Motors & VFD',
  'Safety',
] as const;

export const GlossaryPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GLOSSARY_TERMS.filter((item) => {
      if (category !== 'All' && item.category !== category) return false;
      if (!q) return true;
      return item.term.toLowerCase().includes(q) || item.definition.toLowerCase().includes(q);
    });
  }, [query, category]);

  return (
    <div className="relative z-10 mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#38BDF8]">
        Reference Dictionary
      </p>
      <h1 className="mt-1.5 font-display text-3xl font-bold text-[#F4F7FB] sm:text-4xl">
        Industrial Automation Glossary
      </h1>
      <p className="mt-2 max-w-2xl text-sm text-[#9BA1AE]">
        Essential PLC, IEC 61131-3, HMI/SCADA, fieldbus, sensor, VFD, and safety terminology.
      </p>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7E8594]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter terms..."
            aria-label="Filter glossary terms"
            className="w-full rounded-xl border border-[#22262F] bg-[#111318] py-2.5 pl-10 pr-4 text-sm text-[#F4F7FB] placeholder-[#7E8594] focus:border-[#FF9F1C] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
          className="rounded-xl border border-[#22262F] bg-[#111318] px-3.5 py-2.5 text-sm text-[#F4F7FB] focus:border-[#38BDF8] focus:outline-none"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <div key={item.term} className="rounded-2xl border border-[#22262F] bg-[#111318] p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-base font-bold text-[#F4F7FB]">{item.term}</h2>
              <span className="shrink-0 font-mono text-[10px] text-[#FF9F1C]">{item.category}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[#9BA1AE]">{item.definition}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
