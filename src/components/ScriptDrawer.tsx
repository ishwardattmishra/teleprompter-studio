import React, { useRef, useState } from 'react';
import {
  X,
  Plus,
  Upload,
  Trash2,
  Clock,
} from 'lucide-react';
import type { ScriptItem } from '../types/studio';
import {
  countSpokenWords,
  estimateReadingSeconds,
  formatReadingEstimate,
} from '../utils/scriptParser';

interface ScriptDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  scripts: ScriptItem[];
  activeScriptId: string;
  onSelectScript: (id: string) => void;
  onCreateScript: () => void;
  onUpdateScript: (id: string, patch: Partial<Pick<ScriptItem, 'title' | 'content'>>) => void;
  onDeleteScript: (id: string) => void;
  onImportScript: (title: string, content: string) => void;
  wpm: number;
}

export const ScriptDrawer: React.FC<ScriptDrawerProps> = ({
  isOpen,
  onClose,
  scripts,
  activeScriptId,
  onSelectScript,
  onCreateScript,
  onUpdateScript,
  onDeleteScript,
  onImportScript,
  wpm,
}) => {
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  if (!isOpen) return null;

  const activeScript = scripts.find((s) => s.id === activeScriptId) ?? scripts[0];
  const wordCount = activeScript ? countSpokenWords(activeScript.content) : 0;
  const estSeconds = estimateReadingSeconds(wordCount, wpm);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    const text = await file.text();
    const cleanTitle = file.name.replace(/\.(txt|md)$/i, '') || 'Imported Script';
    onImportScript(cleanTitle, text);
  };

  const insertSnippet = (snippet: string) => {
    if (!activeScript || !textareaRef.current) return;
    const el = textareaRef.current;
    const start = el.selectionStart ?? activeScript.content.length;
    const end = el.selectionEnd ?? activeScript.content.length;
    const selected = activeScript.content.slice(start, end);

    let insertion = snippet;
    if (snippet === '**emphasis**' && selected) {
      insertion = `**${selected}**`;
    }

    const updated =
      activeScript.content.slice(0, start) +
      insertion +
      activeScript.content.slice(end);
    onUpdateScript(activeScript.id, { content: updated });

    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Script Writing Studio"
      className="fixed inset-0 z-50 flex justify-start bg-[#11100E]/65 backdrop-blur-[2px]"
    >
      {/* Warm Ivory Paper Writing Environment */}
      <aside
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingFile(true);
        }}
        onDragLeave={() => setIsDraggingFile(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDraggingFile(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`relative flex h-full w-full max-w-xl flex-col border-r border-[#1C1B18]/12 bg-[#F7F5F0] text-[#1C1B18] transition-colors ${
          isDraggingFile ? 'ring-2 ring-inset ring-[#D94426]' : ''
        }`}
      >
        {/* Top Paper Header */}
        <div className="flex items-center justify-between border-b border-[#1C1B18]/10 bg-[#EFECE5] px-5 py-3.5">
          <div>
            <h2 className="font-display text-base font-medium text-[#1C1B18]">
              Script Notebook
            </h2>
            <p className="text-[11px] text-[#5C5850]">
              Saved locally on your device · Drag &amp; drop .txt or .md
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md,text/plain,text/markdown"
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 rounded-md border border-[#1C1B18]/15 bg-[#FCFBF8] px-2.5 py-1.5 text-xs font-medium text-[#1C1B18] transition-colors hover:bg-white"
            >
              <Upload className="h-3.5 w-3.5 text-[#5C5850]" />
              <span>Import</span>
            </button>

            <button
              type="button"
              onClick={onCreateScript}
              className="flex items-center gap-1 rounded-md bg-[#1C1B18] px-2.5 py-1.5 text-xs font-medium text-[#F7F5F0] transition-colors hover:bg-[#312F2A]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New Script</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-[#5C5850] hover:bg-[#1C1B18]/10 hover:text-[#1C1B18]"
              aria-label="Close script notebook"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Notebook Tabs */}
        <div className="flex items-center gap-4 overflow-x-auto border-b border-[#1C1B18]/10 bg-[#F7F5F0] px-5">
          {scripts.map((s) => {
            const active = s.id === activeScript?.id;
            return (
              <div
                key={s.id}
                className={`group flex shrink-0 items-center gap-1.5 border-b-2 py-2.5 text-xs transition-colors ${
                  active
                    ? 'border-[#D94426] font-semibold text-[#1C1B18]'
                    : 'border-transparent text-[#6B665D] hover:text-[#1C1B18]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectScript(s.id)}
                  className="max-w-[160px] truncate"
                >
                  {s.title || 'Untitled Script'}
                </button>
                {scripts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteScript(s.id)}
                    className="rounded p-0.5 text-[#8C867C] opacity-0 transition-opacity hover:text-[#D94426] group-hover:opacity-100"
                    title="Delete script"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Clean Distraction-Free Writing Sheet */}
        {activeScript && (
          <div className="flex flex-1 flex-col overflow-hidden bg-[#FCFBF8] px-6 py-5">
            {/* Editorial Title + Live Pacing */}
            <div className="mb-3 flex flex-col gap-2 border-b border-[#1C1B18]/10 pb-3 sm:flex-row sm:items-baseline sm:justify-between">
              <input
                type="text"
                value={activeScript.title}
                onChange={(e) =>
                  onUpdateScript(activeScript.id, { title: e.target.value })
                }
                placeholder="Untitled script…"
                className="font-display flex-1 bg-transparent text-2xl font-normal text-[#1C1B18] placeholder-[#A8A297] focus:outline-none"
              />

              <div className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums text-[#5C5850]">
                <Clock className="h-3.5 w-3.5 text-[#D94426]" />
                <span className="font-medium text-[#1C1B18]">
                  {wpm} WPM · {formatReadingEstimate(estSeconds)}
                </span>
                <span>({wordCount} words)</span>
              </div>
            </div>

            {/* Subtle Formatting Helpers */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => insertSnippet('\n[PAUSE]\n')}
                  className="rounded bg-[#EFECE5] px-2.5 py-1 text-[11px] font-medium text-[#7C4D12] transition-colors hover:bg-[#E5DFD3]"
                >
                  + Pause
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('[CUE: smile] ')}
                  className="rounded bg-[#EFECE5] px-2.5 py-1 text-[11px] font-medium text-[#7C4D12] transition-colors hover:bg-[#E5DFD3]"
                >
                  + Cue
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('**emphasis**')}
                  className="rounded bg-[#EFECE5] px-2.5 py-1 text-[11px] font-semibold text-[#1C1B18] transition-colors hover:bg-[#E5DFD3]"
                >
                  Bold Emphasis
                </button>
              </div>
              <span className="text-[11px] text-[#736E65]">
                [Brackets] are excluded from reading time
              </span>
            </div>

            {/* Paper Writing Area */}
            <textarea
              ref={textareaRef}
              value={activeScript.content}
              onChange={(e) =>
                onUpdateScript(activeScript.id, { content: e.target.value })
              }
              placeholder="Begin writing your script here… Drop any .txt or .md file anywhere in this notebook to import."
              className="font-ui flex-1 resize-none bg-transparent text-[15px] leading-[1.7] text-[#1C1B18] placeholder-[#A8A297] focus:outline-none"
            />
          </div>
        )}
      </aside>
    </div>
  );
};
