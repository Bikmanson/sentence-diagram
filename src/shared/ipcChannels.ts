/** IPC channel names shared between preload and the main process. */
export const IpcChannels = {
  loadDocument: 'document:load',
  saveDocument: 'document:save',
  openDocumentFile: 'document:open',
  exportJson: 'export:json',
  exportJpg: 'export:jpg',
  listDocuments: 'documents:list',
  getDocument: 'documents:get',
  saveDocumentById: 'documents:save',
  deleteDocument: 'documents:delete'
} as const;

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels];
