import React, { useState } from 'react';
import { ShieldCheck, X, ArrowRight } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onAccept: () => void;
  onCancel: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onAccept,
  onCancel,
}) => {
  const [checked, setChecked] = useState(false);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="License and Terms Agreement"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#11100E]/70 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-xl border border-[#1C1B18]/15 bg-[#F7F5F0] text-[#1C1B18]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#1C1B18]/10 bg-[#EFECE5] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#2E6F4E]" />
            <h2 className="font-display text-lg font-normal text-[#1C1B18]">
              Before You Open the Studio
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="rounded-md p-1 text-[#5C5850] hover:bg-[#1C1B18]/10 hover:text-[#1C1B18]"
            aria-label="Cancel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Terms Body */}
        <div className="space-y-4 px-5 py-5 text-sm leading-relaxed text-[#4E4A43]">
          <p>
            Teleprompter Studio is free public-domain software released under{' '}
            <strong className="font-semibold text-[#1C1B18]">The Unlicense</strong>. By continuing, you agree to the following terms:
          </p>

          <ul className="space-y-2.5 border-y border-[#1C1B18]/10 py-3.5 text-xs text-[#4E4A43]">
            <li>
              <strong className="text-[#1C1B18]">1. Free to Use as You Please:</strong>{' '}
              You may use, copy, modify, host, or share this software for any personal or commercial purpose without restriction.
            </li>
            <li>
              <strong className="text-[#1C1B18]">2. Provided “As Is” · Zero Liability:</strong>{' '}
              The software is provided without warranty of any kind. The author assumes zero liability for lost recordings, hardware or browser issues, or any damages arising from use of this tool.
            </li>
            <li>
              <strong className="text-[#1C1B18]">3. 100% Local Processing:</strong>{' '}
              All camera capture, audio metering, and MP4 recording run strictly on your own device. Always verify important takes before closing your tab.
            </li>
          </ul>

          <details className="text-xs">
            <summary className="cursor-pointer select-none font-medium text-[#5C5850] hover:text-[#1C1B18]">
              Read full license text (The Unlicense)
            </summary>
            <div className="mt-2 max-h-36 overflow-y-auto rounded-lg border border-[#1C1B18]/10 bg-[#FCFBF8] p-3 text-[11px] leading-relaxed text-[#5C5850]">
              This is free and unencumbered software released into the public domain. Anyone is free to copy, modify, publish, use, compile, sell, or distribute this software, either in source code form or as a compiled binary, for any purpose, commercial or non-commercial, and by any means. THE SOFTWARE IS PROVIDED &ldquo;AS IS&rdquo;, WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
            </div>
          </details>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#1C1B18]/12 bg-[#FCFBF8] p-3 text-xs text-[#1C1B18]">
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#D94426]"
            />
            <span>
              I understand that this software is provided “as is” under The Unlicense with zero warranty and zero liability, and I agree to these terms.
            </span>
          </label>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#1C1B18]/10 bg-[#EFECE5] px-5 py-3.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg px-4 py-2 text-xs font-medium text-[#5C5850] transition-colors hover:bg-[#1C1B18]/10 hover:text-[#1C1B18]"
          >
            Cancel
          </button>

          <button
            type="button"
            disabled={!checked}
            onClick={onAccept}
            className="inline-flex items-center gap-2 rounded-lg bg-[#D94426] px-5 py-2 text-xs font-medium text-[#FAF8F4] transition-colors hover:bg-[#C1381C] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>Agree &amp; Open Studio</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
