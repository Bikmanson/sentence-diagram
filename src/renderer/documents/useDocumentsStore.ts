import { create } from 'zustand';
import { createEmptyDocument, type DiagramDocument } from '../../shared/documentSchema';
import { documentsRepo } from './documentsRepo';

interface DocumentsState {
  docs: DiagramDocument[];
  loaded: boolean;
  loadAll(): Promise<void>;
  create(): Promise<string>;
  remove(id: string): Promise<void>;
}

export const useDocumentsStore = create<DocumentsState>((set, get) => ({
  docs: [],
  loaded: false,

  async loadAll() {
    const docs = await documentsRepo.list();
    docs.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    set({ docs, loaded: true });
  },

  async create() {
    const doc = createEmptyDocument();
    await documentsRepo.save(doc);
    set({ docs: [doc, ...get().docs] });
    return doc.id;
  },

  async remove(id: string) {
    await documentsRepo.remove(id);
    set({ docs: get().docs.filter((d) => d.id !== id) });
  }
}));
