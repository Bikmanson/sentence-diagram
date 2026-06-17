import { contextBridge, ipcRenderer } from 'electron';
import { IpcChannels } from '../shared/ipcChannels';
import type {
  BridgeResult,
  DiagramDocument,
  ElectronBridgeApi
} from '../shared/documentSchema';

const api: ElectronBridgeApi = {
  loadDocument(): Promise<DiagramDocument | null> {
    return ipcRenderer.invoke(IpcChannels.loadDocument);
  },
  saveDocument(doc: DiagramDocument): Promise<BridgeResult> {
    return ipcRenderer.invoke(IpcChannels.saveDocument, doc);
  },
  openDocumentFile(): Promise<DiagramDocument | null> {
    return ipcRenderer.invoke(IpcChannels.openDocumentFile);
  },
  exportJson(doc: DiagramDocument): Promise<BridgeResult> {
    return ipcRenderer.invoke(IpcChannels.exportJson, doc);
  },
  exportJpg(dataUrl: string): Promise<BridgeResult> {
    return ipcRenderer.invoke(IpcChannels.exportJpg, dataUrl);
  },
  listDocuments(): Promise<DiagramDocument[]> {
    return ipcRenderer.invoke(IpcChannels.listDocuments);
  },
  getDocument(id: string): Promise<DiagramDocument | null> {
    return ipcRenderer.invoke(IpcChannels.getDocument, id);
  },
  saveDocumentById(doc: DiagramDocument): Promise<BridgeResult> {
    return ipcRenderer.invoke(IpcChannels.saveDocumentById, doc);
  },
  deleteDocument(id: string): Promise<BridgeResult> {
    return ipcRenderer.invoke(IpcChannels.deleteDocument, id);
  }
};

contextBridge.exposeInMainWorld('electronApi', api);
