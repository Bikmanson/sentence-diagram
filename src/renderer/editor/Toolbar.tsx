import type { RefObject } from 'react';
import { toolbarItems } from '../config/symbolMap';
import type { EditorApi } from './TextEditor';
import { useTranslation } from '../i18n/i18n';

/**
 * Inserts a symbol (point) or symbol pair (paired) at the caret. This is purely
 * a convenience over typing the symbols manually — it shares the same config
 * (`symbolMap.json`) the parser reads.
 */
export function Toolbar({ editorRef }: { editorRef: RefObject<EditorApi> }) {
  const { t } = useTranslation();
  return (
    <div className="toolbar">
      {toolbarItems.map((item) => (
        <button
          key={item.key}
          type="button"
          className="toolbar-btn"
          title={t('toolbar.insertTitle', { label: item.label, symbol: item.insert })}
          onClick={() => editorRef.current?.insert(item.insert, item.caretOffset)}
        >
          <span className="toolbar-symbol">{item.insert}</span>
          <span className="toolbar-label">{item.label}</span>
        </button>
      ))}
    </div>
  );
}
