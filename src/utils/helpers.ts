import { Annotation, ConflictRecord, MergeStrategy } from '../types';

export const generateId = (): string => {
  return `id-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
};

export const deepClone = <T>(obj: T): T => {
  return JSON.parse(JSON.stringify(obj));
};

export const isAnnotationDifferent = (a: Annotation, b: Annotation): boolean => {
  return (
    a.label !== b.label ||
    a.x !== b.x ||
    a.y !== b.y ||
    a.width !== b.width ||
    a.height !== b.height
  );
};

export const detectConflict = (
  localAnnotation: Annotation,
  remoteAnnotation: Annotation
): boolean => {
  if (localAnnotation.version !== remoteAnnotation.version) {
    return isAnnotationDifferent(localAnnotation, remoteAnnotation);
  }
  return false;
};

export const createConflictRecord = (
  localVersion: Annotation,
  remoteVersion: Annotation
): ConflictRecord => {
  return {
    id: generateId(),
    annotationId: localVersion.id,
    localVersion: deepClone(localVersion),
    remoteVersion: deepClone(remoteVersion),
    resolved: false,
    timestamp: Date.now(),
  };
};

export const resolveConflict = (
  conflict: ConflictRecord,
  strategy: MergeStrategy,
  manualMerge?: Partial<Annotation>
): Annotation => {
  const now = Date.now();
  const baseVersion = Math.max(conflict.localVersion.version, conflict.remoteVersion.version);

  switch (strategy) {
    case 'keep-local':
      return {
        ...conflict.localVersion,
        version: baseVersion + 1,
        dirty: false,
        updatedAt: now,
      };
    case 'use-remote':
      return {
        ...conflict.remoteVersion,
        version: baseVersion + 1,
        dirty: false,
        updatedAt: now,
      };
    case 'manual':
      return {
        ...conflict.localVersion,
        ...manualMerge,
        version: baseVersion + 1,
        dirty: false,
        updatedAt: now,
      };
    default:
      return {
        ...conflict.localVersion,
        version: baseVersion + 1,
        dirty: false,
        updatedAt: now,
      };
  }
};

export const simulateRemoteUpdate = (annotation: Annotation): Annotation => {
  const now = Date.now();
  const labelVariations = [
    `${annotation.label} (远端修改)`,
    `更新的${annotation.label}`,
    `${annotation.label} v2`,
  ];
  const randomLabel = labelVariations[Math.floor(Math.random() * labelVariations.length)];
  const positionOffset = Math.floor(Math.random() * 30) - 15;
  const sizeOffset = Math.floor(Math.random() * 20) - 10;

  return {
    ...annotation,
    label: randomLabel,
    x: Math.max(0, annotation.x + positionOffset),
    y: Math.max(0, annotation.y + positionOffset),
    width: Math.max(50, annotation.width + sizeOffset),
    height: Math.max(50, annotation.height + sizeOffset),
    version: annotation.version + 1,
    updatedAt: now,
  };
};
