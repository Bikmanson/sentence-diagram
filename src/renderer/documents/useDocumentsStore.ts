import { create } from 'zustand';
import { createEmptyDocument, type DiagramDocument } from '../../shared/documentSchema';
import { documentsRepo } from './documentsRepo';

interface DocumentsState {
  docs: DiagramDocument[];
  loaded: boolean;
  loadAll(): Promise<void>;
  create(): Promise<string>;
  remove(id: string): Promise<void>;
  rename(id: string, name: string): Promise<void>;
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
  },

  async rename(id: string, name: string) {
    const trimmed = name.trim();
    const doc = get().docs.find((d) => d.id === id);
    if (!doc) return;
    const updated: DiagramDocument = {
      ...doc,
      name: trimmed || undefined,
      updatedAt: new Date().toISOString()
    };
    await documentsRepo.save(updated);
    set({ docs: get().docs.map((d) => (d.id === id ? updated : d)) });
  }
}));
