import React, { useRef, useState } from 'react';
import {
  X,
  Plus,
  Upload,
  Trash2,
  FileText,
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
    <div className="fixed inset-0 z-50 flex justify-start bg-black/60 backdrop-blur-sm">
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
        className={`relative flex h-full w-full max-w-xl flex-col border-r border-white/10 bg-[#161618] transition-colors ${
          isDraggingFile ? 'ring-2 ring-inset ring-[#0A84FF]' : ''
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#0A84FF]" />
            <h2 className="text-sm font-semibold text-white">Scripts</h2>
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
              className="flex items-center gap-1.5 rounded-lg bg-[#242426] px-2.5 py-1.5 text-xs font-medium text-[#E5E5EA] transition-colors hover:bg-[#2C2C2E]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import .txt / .md</span>
            </button>

            <button
              type="button"
              onClick={onCreateScript}
              className="flex items-center gap-1 rounded-lg bg-[#0A84FF] px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0A84FF]/90"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#98989D] hover:bg-white/10 hover:text-white"
              aria-label="Close script drawer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto border-b border-white/[0.08] px-5 py-2.5">
          {scripts.map((s) => {
            const active = s.id === activeScript?.id;
            return (
              <div
                key={s.id}
                className={`group flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-colors ${
                  active
                    ? 'bg-[#3A3A3C] text-white'
                    : 'bg-[#242426] text-[#98989D] hover:text-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectScript(s.id)}
                  className="max-w-[160px] truncate font-medium"
                >
                  {s.title || 'Untitled Script'}
                </button>
                {scripts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteScript(s.id)}
                    className="rounded-full p-0.5 text-[#636366] hover:text-[#FF3B30]"
                    title="Delete script"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {activeScript && (
          <div className="flex flex-1 flex-col overflow-hidden p-5">
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <input
                type="text"
                value={activeScript.title}
                onChange={(e) =>
                  onUpdateScript(activeScript.id, { title: e.target.value })
                }
                placeholder="Script title…"
                className="flex-1 rounded-lg border border-white/10 bg-[#242426] px-3 py-2 text-sm font-medium text-white placeholder-[#636366] focus:border-[#0A84FF] focus:outline-none"
              />

              <div className="flex items-center gap-2 rounded-lg bg-[#242426] px-3 py-2 text-xs tabular-nums">
                <Clock className="h-3.5 w-3.5 text-[#FF9F0A]" />
                <span className="font-medium text-white">
                  {wpm} WPM · {formatReadingEstimate(estSeconds)}
                </span>
                <span className="text-[#98989D]">({wordCount}w)</span>
              </div>
            </div>

            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => insertSnippet('\n[PAUSE]\n')}
                  className="rounded-md bg-[#FF9F0A]/15 px-2.5 py-1 text-[11px] font-medium text-[#FF9F0A] hover:bg-[#FF9F0A]/25"
                >
                  + [PAUSE]
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('[CUE: smile] ')}
                  className="rounded-md bg-[#FF9F0A]/15 px-2.5 py-1 text-[11px] font-medium text-[#FF9F0A] hover:bg-[#FF9F0A]/25"
                >
                  + [CUE]
                </button>
                <button
                  type="button"
                  onClick={() => insertSnippet('**emphasis**')}
                  className="rounded-md bg-[#242426] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2C2C2E]"
                >
                  **Bold**
                </button>
              </div>
              <span className="text-[11px] text-[#636366]">
                [Brackets] excluded from word count
              </span>
            </div>

            <textarea
              ref={textareaRef}
              value={activeScript.content}
              onChange={(e) =>
                onUpdateScript(activeScript.id, { content: e.target.value })
              }
              placeholder="Paste or type your script, or drag and drop a .txt / .md file…"
              className="flex-1 resize-none rounded-xl border border-white/10 bg-[#1C1C1E] p-4 text-sm leading-relaxed text-[#F5F5F7] placeholder-[#636366] focus:border-[#0A84FF] focus:outline-none"
            />
          </div>
        )}
      </aside>
    </div>
  );
};
