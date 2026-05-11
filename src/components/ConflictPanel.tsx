import React, { useState, useCallback, useEffect } from 'react';
import { Annotation, ConflictRecord, MergeStrategy } from '../types';
import './ConflictPanel.css';

interface ConflictPanelProps {
  conflict: ConflictRecord | null;
  onResolve: (
    conflictId: string,
    strategy: MergeStrategy,
    manualMerge?: Partial<Annotation>
  ) => void;
}

const ConflictPanel: React.FC<ConflictPanelProps> = ({ conflict, onResolve }) => {
  const [manualMerge, setManualMerge] = useState<Partial<Annotation>>({});
  const [showManual, setShowManual] = useState(false);

  useEffect(() => {
    if (conflict && !conflict.resolved) {
      setManualMerge({
        label: conflict.localVersion.label,
        x: conflict.localVersion.x,
        y: conflict.localVersion.y,
        width: conflict.localVersion.width,
        height: conflict.localVersion.height,
      });
      setShowManual(false);
    }
  }, [conflict]);

  const handleResolve = useCallback(
    (strategy: MergeStrategy) => {
      if (!conflict) return;
      if (strategy === 'manual') {
        const mergeData: Partial<Annotation> = {};
        if (manualMerge.label !== undefined) mergeData.label = manualMerge.label;
        if (manualMerge.x !== undefined) mergeData.x = manualMerge.x;
        if (manualMerge.y !== undefined) mergeData.y = manualMerge.y;
        if (manualMerge.width !== undefined) mergeData.width = manualMerge.width;
        if (manualMerge.height !== undefined) mergeData.height = manualMerge.height;
        onResolve(conflict.id, strategy, mergeData);
      } else {
        onResolve(conflict.id, strategy);
      }
    },
    [conflict, onResolve, manualMerge]
  );

  const handleManualChange = useCallback(
    (field: keyof Annotation, value: string | number) => {
      setManualMerge((prev) => ({
        ...prev,
        [field]: field === 'label' ? String(value) : parseInt(String(value), 10) || 0,
      }));
    },
    []
  );

  if (!conflict) {
    return (
      <div className="conflict-panel">
        <h3>冲突面板</h3>
        <p className="no-conflict">当前没有待处理的冲突</p>
      </div>
    );
  }

  if (conflict.resolved) {
    return (
      <div className="conflict-panel resolved">
        <h3>冲突已解决</h3>
        <div className="resolved-info">
          <p>
            解决方式: <span className="resolution">{conflict.resolution}</span>
          </p>
          <p>解决时间: {new Date(conflict.timestamp).toLocaleString()}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="conflict-panel active">
      <h3>⚠️ 检测到冲突</h3>
      <div className="conflict-content">
        <div className="version-comparison">
          <div className="version local">
            <h4>本地版本</h4>
            <div className="version-details">
              <div className="detail-item">
                <span className="detail-label">标签:</span>
                <span className="detail-value">{conflict.localVersion.label}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">位置:</span>
                <span className="detail-value">
                  ({conflict.localVersion.x}, {conflict.localVersion.y})
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">尺寸:</span>
                <span className="detail-value">
                  {conflict.localVersion.width} × {conflict.localVersion.height}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">版本:</span>
                <span className="detail-value">v{conflict.localVersion.version}</span>
              </div>
            </div>
          </div>

          <div className="version remote">
            <h4>远端版本</h4>
            <div className="version-details">
              <div className="detail-item">
                <span className="detail-label">标签:</span>
                <span className="detail-value">{conflict.remoteVersion.label}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">位置:</span>
                <span className="detail-value">
                  ({conflict.remoteVersion.x}, {conflict.remoteVersion.y})
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">尺寸:</span>
                <span className="detail-value">
                  {conflict.remoteVersion.width} × {conflict.remoteVersion.height}
                </span>
              </div>
              <div className="detail-item">
                <span className="detail-label">版本:</span>
                <span className="detail-value">v{conflict.remoteVersion.version}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="resolve-options">
          <h4>选择解决方式</h4>
          <div className="option-buttons">
            <button
              className="resolve-btn keep-local"
              onClick={() => handleResolve('keep-local')}
            >
              保留本地
            </button>
            <button
              className="resolve-btn use-remote"
              onClick={() => handleResolve('use-remote')}
            >
              采用远端
            </button>
            <button
              className="resolve-btn manual"
              onClick={() => setShowManual(!showManual)}
            >
              手动合并
            </button>
          </div>

          {showManual && (
            <div className="manual-merge">
              <h5>手动合并设置</h5>
              <div className="form-group">
                <label>标签名称</label>
                <input
                  type="text"
                  value={manualMerge.label || ''}
                  onChange={(e) => handleManualChange('label', e.target.value)}
                />
              </div>
              <div className="form-group">
                <label>位置 (X, Y)</label>
                <div className="position-inputs">
                  <input
                    type="number"
                    value={manualMerge.x ?? 0}
                    onChange={(e) => handleManualChange('x', e.target.value)}
                    min="0"
                  />
                  <input
                    type="number"
                    value={manualMerge.y ?? 0}
                    onChange={(e) => handleManualChange('y', e.target.value)}
                    min="0"
                  />
                </div>
              </div>
              <div className="form-group">
                <label>尺寸 (宽, 高)</label>
                <div className="position-inputs">
                  <input
                    type="number"
                    value={manualMerge.width ?? 0}
                    onChange={(e) => handleManualChange('width', e.target.value)}
                    min="50"
                  />
                  <input
                    type="number"
                    value={manualMerge.height ?? 0}
                    onChange={(e) => handleManualChange('height', e.target.value)}
                    min="50"
                  />
                </div>
              </div>
              <button
                className="confirm-manual-btn"
                onClick={() => handleResolve('manual')}
              >
                确认合并
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ConflictPanel;
