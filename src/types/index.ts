export interface Annotation {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  version: number;
  dirty: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface ConflictRecord {
  id: string;
  annotationId: string;
  localVersion: Annotation;
  remoteVersion: Annotation;
  resolved: boolean;
  resolution?: 'keep-local' | 'use-remote' | 'manual';
  mergedVersion?: Annotation;
  timestamp: number;
}

export type MergeStrategy = 'keep-local' | 'use-remote' | 'manual';

export interface AppState {
  annotations: Annotation[];
  remoteAnnotations: Annotation[];
  conflicts: ConflictRecord[];
  selectedAnnotationId: string | null;
  activeConflictId: string | null;
  imageUrl: string;
}
