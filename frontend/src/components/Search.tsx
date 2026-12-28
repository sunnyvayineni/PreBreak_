'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search as SearchIcon } from 'lucide-react';
import { codeLink, impactLink } from '@/components/ui';
import { NAV } from '@/components/nav';
import { kindOf, nameOf } from '@/lib/graph';
import { useProject } from '@/lib/project';

interface Hit {
  key: string;
  label: string;
  detail: string;
  href: string;
}

/** Jump to any page, component or file. Opens with Ctrl+K, Cmd+K or the search button. */
export function Search() {
  const router = useRouter();
  const { analysis } = useProject();
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else dialog.current?.showModal();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hits = useMemo<Hit[]>(() => {
    const q = query.trim().toLowerCase();
    const pages = NAV.flatMap((g) => g.items).map((i) => ({ key: i.href, label: i.label, detail: i.hint, href: i.href }));
    if (!q) return pages;
    const nodes = analysis?.nodes ?? [];
    const rank = (label: string) => (label.toLowerCase().startsWith(q) ? 0 : 1);
    const components = nodes
      .filter((n) => nameOf(n).toLowerCase().includes(q))
      .sort((a, b) => rank(nameOf(a)) - rank(nameOf(b)) || nameOf(a).length - nameOf(b).length)
      .slice(0, 8)
      .map((n) => ({ key: n.id, label: nameOf(n), detail: `Impact of this ${kindOf(n).toLowerCase()}`, href: impactLink(n.id) }));
    const files = [...new Set(nodes.map((n) => n.file_path))]
      .filter((f) => f.toLowerCase().includes(q))
      .slice(0, 5)
      .map((f) => ({ key: `file:${f}`, label: f.split('/').pop()!, detail: f, href: codeLink(f) }));
    return [...pages.filter((p) => `${p.label} ${p.detail}`.toLowerCase().includes(q)), ...components, ...files];
  }, [query, analysis]);

  const go = (hit?: Hit) => {
    if (!hit) return;
    dialog.current?.close();
    router.push(hit.href);
  };

  return (
    <>
      <button onClick={() => dialog.current?.showModal()} className="btn-quiet !px-3 font-normal text-faint">
        <SearchIcon className="h-4 w-4" aria-hidden />
        <span className="sr-only md:not-sr-only">Search code and pages</span>
        <kbd aria-hidden className="hidden rounded border border-line px-1.5 font-sans text-xs md:inline">
          Ctrl K
        </kbd>
      </button>
      <dialog
        ref={dialog}
        aria-label="Search"
        onClose={() => {
          setQuery('');
          setActive(0);
        }}
        onClick={(e) => e.target === dialog.current && dialog.current.close()}
        className="mt-[12vh] w-[min(36rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-line bg-sheet p-0 text-body"
      >
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls="search-results"
          aria-activedescendant={hits[active] ? `hit-${active}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setActive((i) => Math.min(i + 1, hits.length - 1));
            else if (e.key === 'ArrowUp') setActive((i) => Math.max(i - 1, 0));
            else if (e.key === 'Enter') go(hits[active]);
            else return;
            e.preventDefault();
          }}
          placeholder="Type a class, function, endpoint or file"
          aria-label="Search code and pages"
          className="w-full border-b border-line bg-transparent px-5 py-4 text-ink outline-none placeholder:text-faint"
        />
        <ul id="search-results" role="listbox" aria-label="Results" className="max-h-[50vh] overflow-y-auto p-2">
          {hits.map((h, i) => (
            <li
              key={h.key}
              id={`hit-${i}`}
              role="option"
              aria-selected={i === active}
              ref={(el) => {
                if (i === active) el?.scrollIntoView({ block: 'nearest' });
              }}
              onMouseMove={() => setActive(i)}
              onClick={() => go(h)}
              className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-lg px-3 py-2 ${i === active ? 'bg-sunken' : ''}`}
            >
              <span className="truncate text-sm font-semibold text-ink">{h.label}</span>
              <span className="max-w-[55%] truncate text-xs text-faint">{h.detail}</span>
            </li>
          ))}
          {hits.length === 0 && <li className="px-3 py-6 text-center text-sm text-faint">Nothing matches “{query}”.</li>}
        </ul>
      </dialog>
    </>
  );
}
