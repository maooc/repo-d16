import React, { useCallback } from 'react';
import { Annotation } from '../types';
import './AnnotationEditor.css';

interface AnnotationEditorProps {
  annotation: Annotation | null;
  onUpdate: (id: string, updates: Partial<Annotation>) => void;
  onSimulateRemote: () => void;
}

const AnnotationEditor: React.FC<AnnotationEditorProps> = ({
  annotation,
  onUpdate,
  onSimulateRemote,
}) => {
  const handleLabelChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!annotation) return;
      onUpdate(annotation.id, { label: e.target.value });
    },
    [annotation, onUpdate]
  );

  const handlePositionChange = useCallback(
    (field: 'x' | 'y' | 'width' | 'height', value: string) => {
      if (!annotation) return;
      const numValue = Math.max(0, parseInt(value, 10) || 0);
      onUpdate(annotation.id, { [field]: numValue });
    },
    [annotation, onUpdate]
  );

  if (!annotation) {
    return (
      <div className="annotation-editor">
        <h3>标注编辑器</h3>
        <p className="no-selection">请在画布上点击选择一个标注</p>
      </div>
    );
  }

  return (
    <div className="annotation-editor">
      <h3>标注编辑器</h3>
      <div className="editor-content">
        <div className="guide-section">
          <p className="guide-text">
            <strong>演示步骤：</strong>
          </p>
          <ol className="guide-steps">
            <li>修改下方的标签、位置或尺寸</li>
            <li>状态会变为"本地修改"</li>
            <li>点击"模拟远端协作者更新"按钮</li>
            <li>观察冲突面板中的差异</li>
            <li>选择解决方式（保留本地/采用远端/手动合并）</li>
          </ol>
        </div>

        <div className="form-group">
          <label>标签名称</label>
          <input
            type="text"
            value={annotation.label}
            onChange={handleLabelChange}
            placeholder="输入标签名称"
          />
        </div>

        <div className="form-group">
          <label>位置 (X, Y)</label>
          <div className="position-inputs">
            <input
              type="number"
              value={annotation.x}
              onChange={(e) => handlePositionChange('x', e.target.value)}
              min="0"
            />
            <input
              type="number"
              value={annotation.y}
              onChange={(e) => handlePositionChange('y', e.target.value)}
              min="0"
            />
          </div>
        </div>

        <div className="form-group">
          <label>尺寸 (宽, 高)</label>
          <div className="position-inputs">
            <input
              type="number"
              value={annotation.width}
              onChange={(e) => handlePositionChange('width', e.target.value)}
              min="50"
            />
            <input
              type="number"
              value={annotation.height}
              onChange={(e) => handlePositionChange('height', e.target.value)}
              min="50"
            />
          </div>
        </div>

        <div className="annotation-meta">
          <div className="meta-item">
            <span className="meta-label">版本:</span>
            <span className="meta-value">v{annotation.version}</span>
          </div>
          <div className="meta-item">
            <span className="meta-label">状态:</span>
            <span className={`meta-value ${annotation.dirty ? 'dirty' : 'clean'}`}>
              {annotation.dirty ? '本地修改' : '已同步'}
            </span>
          </div>
        </div>

        <button className="simulate-btn" onClick={onSimulateRemote}>
          模拟远端协作者更新
        </button>
        <p className="hint">
          {annotation.dirty
            ? '当前已有本地修改，点击按钮将触发冲突'
            : '建议先修改标注内容，再点击此按钮模拟冲突'}
        </p>
      </div>
    </div>
  );
};

export default AnnotationEditor;
