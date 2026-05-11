import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Annotation } from '../types';
import './Canvas.css';

interface CanvasProps {
  imageUrl: string;
  annotations: Annotation[];
  selectedAnnotationId: string | null;
  onSelectAnnotation: (id: string | null) => void;
  onUpdateAnnotation: (id: string, updates: Partial<Annotation>) => void;
}

const Canvas: React.FC<CanvasProps> = ({
  imageUrl,
  annotations,
  selectedAnnotationId,
  onSelectAnnotation,
  onUpdateAnnotation,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageSize, setImageSize] = useState({ width: 800, height: 600 });
  const [displayScale, setDisplayScale] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [annotationStart, setAnnotationStart] = useState({ x: 0, y: 0 });

  const updateDisplayScale = useCallback(() => {
    if (imageRef.current && imageSize.width > 0) {
      const displayWidth = imageRef.current.clientWidth;
      const scale = displayWidth / imageSize.width;
      setDisplayScale(scale);
    }
  }, [imageSize.width]);

  const handleImageLoad = useCallback((e: React.SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    setImageSize({ width: img.naturalWidth, height: img.naturalHeight });
    setImageLoaded(true);
  }, []);

  useEffect(() => {
    if (imageLoaded) {
      updateDisplayScale();
      window.addEventListener('resize', updateDisplayScale);
      return () => window.removeEventListener('resize', updateDisplayScale);
    }
  }, [imageLoaded, updateDisplayScale]);

  const toDisplayCoords = useCallback(
    (x: number, y: number, width: number, height: number) => ({
      left: x * displayScale,
      top: y * displayScale,
      width: width * displayScale,
      height: height * displayScale,
    }),
    [displayScale]
  );

  const toImageCoords = useCallback(
    (displayX: number, displayY: number) => ({
      x: Math.round(displayX / displayScale),
      y: Math.round(displayY / displayScale),
    }),
    [displayScale]
  );

  const handleAnnotationClick = useCallback(
    (e: React.MouseEvent, annotationId: string) => {
      e.stopPropagation();
      onSelectAnnotation(annotationId);
    },
    [onSelectAnnotation]
  );

  const handleCanvasClick = useCallback(() => {
    onSelectAnnotation(null);
  }, [onSelectAnnotation]);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent, annotation: Annotation) => {
      if (annotation.id !== selectedAnnotationId) return;
      e.stopPropagation();
      setIsDragging(true);
      setDragStart({ x: e.clientX, y: e.clientY });
      setAnnotationStart({ x: annotation.x, y: annotation.y });
    },
    [selectedAnnotationId]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging || !selectedAnnotationId) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      const imageDelta = toImageCoords(dx, dy);
      const newX = Math.max(0, Math.min(imageSize.width - 50, annotationStart.x + imageDelta.x));
      const newY = Math.max(0, Math.min(imageSize.height - 50, annotationStart.y + imageDelta.y));
      onUpdateAnnotation(selectedAnnotationId, {
        x: newX,
        y: newY,
      });
    },
    [isDragging, selectedAnnotationId, dragStart, annotationStart, toImageCoords, onUpdateAnnotation, imageSize]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mouseup', handleMouseUp);
      return () => window.removeEventListener('mouseup', handleMouseUp);
    }
  }, [isDragging, handleMouseUp]);

  return (
    <div className="canvas-container" ref={containerRef}>
      <div
        className="canvas-wrapper"
        onClick={handleCanvasClick}
        onMouseMove={handleMouseMove}
      >
        <img
          ref={imageRef}
          src={imageUrl}
          alt="标注图片"
          className="canvas-image"
          onLoad={handleImageLoad}
          style={{ width: '100%', maxWidth: imageSize.width }}
        />
        {imageLoaded &&
          annotations.map((annotation) => {
            const display = toDisplayCoords(
              annotation.x,
              annotation.y,
              annotation.width,
              annotation.height
            );
            return (
              <div
                key={annotation.id}
                className={`annotation-box ${
                  selectedAnnotationId === annotation.id ? 'selected' : ''
                } ${annotation.dirty ? 'dirty' : ''}`}
                style={{
                  left: display.left,
                  top: display.top,
                  width: display.width,
                  height: display.height,
                }}
                onClick={(e) => handleAnnotationClick(e, annotation.id)}
                onMouseDown={(e) => handleMouseDown(e, annotation)}
              >
                <div className="annotation-label">{annotation.label}</div>
                <div className="annotation-info">
                  v{annotation.version}
                  {annotation.dirty && ' (未保存)'}
                </div>
              </div>
            );
          })}
      </div>
      {!imageLoaded && <div className="loading">加载图片中...</div>}
    </div>
  );
};

export default Canvas;
