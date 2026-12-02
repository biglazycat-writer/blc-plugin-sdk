import type { SharedAPI, Json, Task, ViewSession, ColorScheme } from './index.js';
export interface LiveDocumentState { version: string; title: string }
export interface ReviewSnapshot {
  text: string; offset: number; draftHash: string; format: 'markdown' | 'tiptap'; canEdit: boolean;
}
export interface ReviewRange {
  from: number; to: number; expected: string; draftHash: string; format: ReviewSnapshot['format'];
  replacement?: string; agent?: boolean;
}
export interface BrowserAPI extends SharedAPI {
  readonly apiVersion: 1;
  readonly apiRevision: number;
  /** API 1 revision 2. Initial mode is available synchronously before the first render. */
  appearance: {
    getColorScheme(): ColorScheme;
    onDidChangeColorScheme(listener: (mode: ColorScheme) => void): () => void;
  };
  /** API 1 revision 2. Call after the first usable frame, including an error screen. */
  ready(): Promise<void>;
  onSave(handler: () => void | Promise<void>): () => void;
  context(): Promise<ViewSession>;
  setState(state: Json, dirty?: boolean): Promise<void>;
  documents: SharedAPI['documents'] & {
    /** API 1 revision 9. Observes the editor bound to this view. Null means unavailable. */
    onDidChange(listener: (document: LiveDocumentState | null) => void): () => void;
    /** API 1 revision 9. UTF-16 offsets are relative to the editor's review projection. */
    review(request: { scope: 'document' | 'selection' }): Promise<ReviewSnapshot>;
    /** API 1 revision 9. Locate a range, replace it, or pass it to platform AI. */
    reviewRange(request: ReviewRange): Promise<void>;
  };
  commands: { invoke(command: string, args?: Json): Promise<Task> };
  tasks: { list(): Promise<Omit<Task, 'result'>[]>; get(id: string): Promise<Task>; cancel(id: string): Promise<void> };
}
export function connect(): Promise<BrowserAPI>;
