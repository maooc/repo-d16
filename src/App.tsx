import React, { useState, useCallback, useMemo } from 'react';
import { Annotation, ConflictRecord, MergeStrategy } from './types';
import { INITIAL_ANNOTATIONS, MOCK_IMAGE_URL } from './data/mockData';
import {
  deepClone,
  detectConflict,
  createConflictRecord,
  resolveConflict,
  simulateRemoteUpdate,
  isAnnotationDifferent,
} from './utils/helpers';
import Canvas from './components/Canvas';
import AnnotationEditor from './components/AnnotationEditor';
import ConflictPanel from './components/ConflictPanel';
import HistoryList from './components/HistoryList';
import './App.css';

const App: React.FC = () => {
  const [annotations, setAnnotations] = useState<Annotation[]>(
    deepClone(INITIAL_ANNOTATIONS)
  );
  const [remoteAnnotations, setRemoteAnnotations] = useState<Annotation[]>(
    deepClone(INITIAL_ANNOTATIONS)
  );
  const [conflicts, setConflicts] = useState<ConflictRecord[]>([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(
    INITIAL_ANNOTATIONS[0]?.id || null
  );
  const [activeConflictId, setActiveConflictId] = useState<string | null>(null);

  const selectedAnnotation = useMemo(() => {
    return annotations.find((a) => a.id === selectedAnnotationId) || null;
  }, [annotations, selectedAnnotationId]);

  const activeConflict = useMemo(() => {
    return conflicts.find((c) => c.id === activeConflictId) || null;
  }, [conflicts, activeConflictId]);

  const handleSelectAnnotation = useCallback((id: string | null) => {
    setSelectedAnnotationId(id);
  }, []);

  const handleUpdateAnnotation = useCallback(
    (id: string, updates: Partial<Annotation>) => {
      setAnnotations((prev) =>
        prev.map((a) => {
          if (a.id === id) {
            const updated = {
              ...a,
              ...updates,
              dirty: true,
              updatedAt: Date.now(),
            };
            return updated;
          }
          return a;
        })
      );
    },
    []
  );

  const handleSimulateRemoteUpdate = useCallback(() => {
    if (!selectedAnnotationId) {
      alert('请先选择一个标注');
      return;
    }

    const localAnnotation = annotations.find((a) => a.id === selectedAnnotationId);
    if (!localAnnotation) return;

    const remoteAnnotation = remoteAnnotations.find((a) => a.id === selectedAnnotationId);
    if (!remoteAnnotation) return;

    const updatedRemote = simulateRemoteUpdate(remoteAnnotation);

    setRemoteAnnotations((prev) =>
      prev.map((a) => (a.id === selectedAnnotationId ? updatedRemote : a))
    );

    if (localAnnotation.dirty || isAnnotationDifferent(localAnnotation, updatedRemote)) {
      if (detectConflict(localAnnotation, updatedRemote) || localAnnotation.dirty) {
        const conflict = createConflictRecord(localAnnotation, updatedRemote);
        setConflicts((prev) => [...prev, conflict]);
        setActiveConflictId(conflict.id);
      }
    } else {
      setAnnotations((prev) =>
        prev.map((a) => (a.id === selectedAnnotationId ? updatedRemote : a))
      );
    }
  }, [annotations, remoteAnnotations, selectedAnnotationId]);

  const handleResolveConflict = useCallback(
    (conflictId: string, strategy: MergeStrategy, manualMerge?: Partial<Annotation>) => {
      const conflict = conflicts.find((c) => c.id === conflictId);
      if (!conflict) return;

      const mergedAnnotation = resolveConflict(conflict, strategy, manualMerge);

      setAnnotations((prev) =>
        prev.map((a) => (a.id === conflict.annotationId ? mergedAnnotation : a))
      );

      setRemoteAnnotations((prev) =>
        prev.map((a) => (a.id === conflict.annotationId ? mergedAnnotation : a))
      );

      setConflicts((prev) =>
        prev.map((c) =>
          c.id === conflictId
            ? {
                ...c,
                resolved: true,
                resolution: strategy,
                mergedVersion: mergedAnnotation,
              }
            : c
        )
      );

      setActiveConflictId(null);
    },
    [conflicts]
  );

  const handleReset = useCallback(() => {
    setAnnotations(deepClone(INITIAL_ANNOTATIONS));
    setRemoteAnnotations(deepClone(INITIAL_ANNOTATIONS));
    setConflicts([]);
    setSelectedAnnotationId(INITIAL_ANNOTATIONS[0]?.id || null);
    setActiveConflictId(null);
  }, []);

  return (
    <div className="app">
      <header className="app-header">
        <h1>图片标注协作冲突模拟器</h1>
        <button className="reset-btn" onClick={handleReset}>
          重置为初始数据
        </button>
      </header>

      <main className="app-main">
        <div className="canvas-section">
          <Canvas
            imageUrl={MOCK_IMAGE_URL}
            annotations={annotations}
            selectedAnnotationId={selectedAnnotationId}
            onSelectAnnotation={handleSelectAnnotation}
            onUpdateAnnotation={handleUpdateAnnotation}
          />
        </div>

        <div className="sidebar">
          <AnnotationEditor
            annotation={selectedAnnotation}
            onUpdate={handleUpdateAnnotation}
            onSimulateRemote={handleSimulateRemoteUpdate}
          />

          <ConflictPanel
            conflict={activeConflict}
            onResolve={handleResolveConflict}
          />

          <HistoryList
            conflicts={conflicts}
            activeConflictId={activeConflictId}
            onSelectConflict={setActiveConflictId}
          />
        </div>
      </main>
    </div>
  );
};

export default App;
