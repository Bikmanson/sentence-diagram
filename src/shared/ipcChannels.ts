/** IPC channel names shared between preload and the main process. */
export const IpcChannels = {
  loadDocument: 'document:load',
  saveDocument: 'document:save',
  openDocumentFile: 'document:open',
  exportJson: 'export:json',
  exportJpg: 'export:jpg'
} as const;

export type IpcChannel = (typeof IpcChannels)[keyof typeof IpcChannels];
