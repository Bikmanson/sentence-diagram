import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef
} from 'react';
import { useHistoryStore } from '../history/useHistoryStore';
import { useTranslation } from '../i18n/i18n';

export interface EditorApi {
  /** Inserts text at the caret, leaving the caret at `caretOffset` within it. */
  insert(text: string, caretOffset: number): void;
  focus(): void;
}

export const TextEditor = forwardRef<
  EditorApi,
  { invalid: boolean; onCaretChange?: (pos: number) => void }
>(
  function TextEditor({ invalid, onCaretChange }, ref) {
    const currentText = useHistoryStore((s) => s.currentText);
    const setText = useHistoryStore((s) => s.setText);
    const { t } = useTranslation();

    const taRef = useRef<HTMLTextAreaElement>(null);
    const pendingCaret = useRef<number | null>(null);

    const reportCaret = () => {
      if (taRef.current) onCaretChange?.(taRef.current.selectionStart);
    };

    // Restore the caret after a programmatic insert re-renders the textarea.
    useEffect(() => {
      if (pendingCaret.current !== null && taRef.current) {
        const caret = pendingCaret.current;
        pendingCaret.current = null;
        taRef.current.focus();
        taRef.current.setSelectionRange(caret, caret);
        onCaretChange?.(caret);
      }
    }, [currentText, onCaretChange]);

    useImperativeHandle(ref, () => ({
      insert(text: string, caretOffset: number) {
        const ta = taRef.current;
        const value = useHistoryStore.getState().currentText;
        const start = ta ? ta.selectionStart : value.length;
        const end = ta ? ta.selectionEnd : value.length;
        const next = value.slice(0, start) + text + value.slice(end);
        pendingCaret.current = start + caretOffset;
        setText(next);
      },
      focus() {
        taRef.current?.focus();
      }
    }));

    return (
      <div className="text-editor">
        <textarea
          ref={taRef}
          className={invalid ? 'editor-area invalid' : 'editor-area'}
          spellCheck={false}
          value={currentText}
          placeholder={t('editor.placeholder')}
          onChange={(e) => {
            setText(e.target.value);
            reportCaret();
          }}
          onSelect={reportCaret}
          onClick={reportCaret}
          onKeyUp={reportCaret}
          onFocus={reportCaret}
        />
      </div>
    );
  }
);
