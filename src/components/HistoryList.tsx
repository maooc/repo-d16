import React from 'react';
import { ConflictRecord } from '../types';
import './HistoryList.css';

interface HistoryListProps {
  conflicts: ConflictRecord[];
  activeConflictId: string | null;
  onSelectConflict: (id: string) => void;
}

const HistoryList: React.FC<HistoryListProps> = ({
  conflicts,
  activeConflictId,
  onSelectConflict,
}) => {
  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getResolutionLabel = (resolution?: string) => {
    switch (resolution) {
      case 'keep-local':
        return '保留本地';
      case 'use-remote':
        return '采用远端';
      case 'manual':
        return '手动合并';
      default:
        return '待处理';
    }
  };

  if (conflicts.length === 0) {
    return (
      <div className="history-list">
        <h3>冲突历史</h3>
        <p className="no-history">暂无冲突记录</p>
      </div>
    );
  }

  return (
    <div className="history-list">
      <h3>冲突历史 ({conflicts.length})</h3>
      <div className="history-items">
        {conflicts.map((conflict) => (
          <div
            key={conflict.id}
            className={`history-item ${
              activeConflictId === conflict.id ? 'active' : ''
            } ${conflict.resolved ? 'resolved' : 'unresolved'}`}
            onClick={() => onSelectConflict(conflict.id)}
          >
            <div className="history-header">
              <span className="conflict-id">{conflict.annotationId}</span>
              <span className={`status-badge ${conflict.resolved ? 'resolved' : 'pending'}`}>
                {conflict.resolved ? '已解决' : '待处理'}
              </span>
            </div>
            <div className="history-details">
              <div className="detail-row">
                <span className="detail-label">本地标签:</span>
                <span className="detail-value">{conflict.localVersion.label}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">远端标签:</span>
                <span className="detail-value">{conflict.remoteVersion.label}</span>
              </div>
              {conflict.resolution && (
                <div className="detail-row">
                  <span className="detail-label">解决方式:</span>
                  <span className="detail-value resolution">{getResolutionLabel(conflict.resolution)}</span>
                </div>
              )}
              <div className="detail-row time">
                <span>{formatTime(conflict.timestamp)}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HistoryList;
