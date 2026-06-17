import { dialog, ipcMain, type BrowserWindow } from 'electron';
import { promises as fs } from 'node:fs';
import { IpcChannels } from '../../shared/ipcChannels';
import type { BridgeResult, DiagramDocument } from '../../shared/documentSchema';
import {
  deleteDocumentById,
  listDocuments,
  readDocument,
  readDocumentById,
  scheduleAutosave,
  writeDocumentById
} from '../storage';

/**
 * Registers all document-related IPC handlers. `getWindow` resolves the window
 * used to anchor native dialogs.
 */
export function registerDocumentHandlers(
  getWindow: () => BrowserWindow | null
): void {
  ipcMain.handle(IpcChannels.loadDocument, async (): Promise<
    DiagramDocument | null
  > => {
    return readDocument();
  });

  ipcMain.handle(
    IpcChannels.saveDocument,
    async (_evt, doc: DiagramDocument): Promise<BridgeResult> => {
      try {
        scheduleAutosave(doc);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
  );

  ipcMain.handle(IpcChannels.openDocumentFile, async (): Promise<
    DiagramDocument | null
  > => {
    const win = getWindow();
    const options = {
      title: 'Open Sentence Diagram document',
      filters: [{ name: 'JSON', extensions: ['json'] }],
      properties: ['openFile' as const]
    };
    const result = win
      ? await dialog.showOpenDialog(win, options)
      : await dialog.showOpenDialog(options);
    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }
    try {
      const raw = await fs.readFile(result.filePaths[0], 'utf-8');
      return JSON.parse(raw) as DiagramDocument;
    } catch {
      return null;
    }
  });

  ipcMain.handle(
    IpcChannels.exportJson,
    async (_evt, doc: DiagramDocument): Promise<BridgeResult> => {
      const win = getWindow();
      const options = {
        title: 'Export document as JSON',
        defaultPath: 'sentence-diagram.json',
        filters: [{ name: 'JSON', extensions: ['json'] }]
      };
      const result = win
        ? await dialog.showSaveDialog(win, options)
        : await dialog.showSaveDialog(options);
      if (result.canceled || !result.filePath) {
        return { ok: false, canceled: true };
      }
      try {
        await fs.writeFile(
          result.filePath,
          JSON.stringify(doc, null, 2),
          'utf-8'
        );
        return { ok: true, path: result.filePath };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
  );

  ipcMain.handle(
    IpcChannels.exportJpg,
    async (_evt, dataUrl: string): Promise<BridgeResult> => {
      const win = getWindow();
      const options = {
        title: 'Export diagram as JPG',
        defaultPath: 'sentence-diagram.jpg',
        filters: [{ name: 'JPEG image', extensions: ['jpg', 'jpeg'] }]
      };
      const result = win
        ? await dialog.showSaveDialog(win, options)
        : await dialog.showSaveDialog(options);
      if (result.canceled || !result.filePath) {
        return { ok: false, canceled: true };
      }
      try {
        const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');
        await fs.writeFile(result.filePath, Buffer.from(base64, 'base64'));
        return { ok: true, path: result.filePath };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
  );

  ipcMain.handle(IpcChannels.listDocuments, async (): Promise<DiagramDocument[]> => {
    return listDocuments();
  });

  ipcMain.handle(
    IpcChannels.getDocument,
    async (_evt, id: string): Promise<DiagramDocument | null> => {
      return readDocumentById(id);
    }
  );

  ipcMain.handle(
    IpcChannels.saveDocumentById,
    async (_evt, doc: DiagramDocument): Promise<BridgeResult> => {
      try {
        await writeDocumentById(doc);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
  );

  ipcMain.handle(
    IpcChannels.deleteDocument,
    async (_evt, id: string): Promise<BridgeResult> => {
      try {
        await deleteDocumentById(id);
        return { ok: true };
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
  );
}
