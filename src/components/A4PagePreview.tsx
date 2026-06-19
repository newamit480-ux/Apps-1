import React, { useRef, useState, useEffect } from 'react';
import { Camera, Trash, RefreshCw, Upload, AlertCircle, Trash2, ZoomIn, ZoomOut, Maximize2, Compass } from 'lucide-react';
import { LayoutConfig, PhotoBoxContent, PAPER_SIZES } from '../types';

interface A4PagePreviewProps {
  config: LayoutConfig;
  photos: { [key: number]: PhotoBoxContent };
  onUpdatePhoto: (cellIndex: number, file: File) => void;
  onRemovePhoto: (cellIndex: number) => void;
  selectedBoxIndex: number | null;
  setSelectedBoxIndex: (idx: number | null) => void;
  totalBoxesNeeded: number;
}

export default function A4PagePreview({
  config,
  photos,
  onUpdatePhoto,
  onRemovePhoto,
  selectedBoxIndex,
  setSelectedBoxIndex,
  totalBoxesNeeded,
}: A4PagePreviewProps) {
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [zoomMode, setZoomMode] = useState<'fit-page' | 'fit-width' | '25' | '50' | '75' | '100'>('fit-page');
  const [rulerUnit, setRulerUnit] = useState<'mm' | 'in'>('mm');
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  
  const fileInputRefs = useRef<{ [key: number]: HTMLInputElement | null }>({});
  const containerRef = useRef<HTMLDivElement>(null);

  const {
    pageSizeId,
    customPageWidthMm,
    customPageHeightMm,
    orientation,
    rows,
    columns,
    marginMm,
    spacingMm,
    presetId,
    customWidthMm,
    customHeightMm,
    showGridLines,
    showDimensionLabels,
  } = config;

  // Physical page dimensions
  const paper = PAPER_SIZES.find(p => p.id === pageSizeId) || PAPER_SIZES[0];
  let pageW = paper.widthMm;
  let pageH = paper.heightMm;

  if (paper.id === 'Custom') {
    pageW = customPageWidthMm || 210;
    pageH = customPageHeightMm || 297;
  }

  // Adjust for orientation
  if (orientation === 'landscape') {
    const temp = pageW;
    pageW = pageH;
    pageH = temp;
  }

  // Track outer container resize to handle 'fit-page' and 'fit-width' modes elegantly
  useEffect(() => {
    if (!containerRef.current) return;
    
    const handleResize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    
    // Tiny timeout to wait for sidebars transitions
    const timer = setTimeout(handleResize, 150);

    return () => {
      window.removeEventListener('resize', handleResize);
      clearTimeout(timer);
    };
  }, [config.orientation, config.pageSizeId]);

  // Compute box dimensions in coordinate mm
  let boxW = 35;
  let boxH = 45;

  if (presetId === 'autofit') {
    const totalSpacingW = (columns - 1) * spacingMm;
    const totalSpacingH = (rows - 1) * spacingMm;
    const availGridW = pageW - 2 * marginMm - totalSpacingW;
    const availGridH = pageH - 2 * marginMm - totalSpacingH;
    boxW = Math.max(1.0, availGridW / columns);
    boxH = Math.max(1.0, availGridH / rows);
  } else if (presetId === 'indian-passport') {
    boxW = 35;
    boxH = 45;
  } else if (presetId === 'us-passport') {
    boxW = 50.8;
    boxH = 50.8;
  } else if (presetId === 'one-inch') {
    boxW = 25.4;
    boxH = 25.4;
  } else if (presetId === 'stamp-size') {
    boxW = 20;
    boxH = 25;
  } else if (presetId === 'custom') {
    boxW = customWidthMm;
    boxH = customHeightMm;
  }

  // Check margins limit boundaries and grid metrics
  const gridW = columns * boxW + (columns - 1) * spacingMm;
  const gridH = rows * boxH + (rows - 1) * spacingMm;

  const maxAvailW = pageW - 2 * marginMm;
  const maxAvailH = pageH - 2 * marginMm;

  const isOverflowingW = gridW > maxAvailW + 0.1;
  const isOverflowingH = gridH > maxAvailH + 0.1;
  const isOverflowing = isOverflowingW || isOverflowingH;

  // Grid centering offsets (mm)
  const gridLeft = isOverflowingW ? marginMm : marginMm + (maxAvailW - gridW) / 2;
  const gridTop = isOverflowingH ? marginMm : marginMm + (maxAvailH - gridH) / 2;

  // Percentage dimensions for printing boundary frame guidelines
  const marginPctX = (marginMm / pageW) * 100;
  const marginPctY = (marginMm / pageH) * 100;

  // Zoom logic: Compute exact workspace canvas width and height in pixels
  const availWidth = Math.max(300, containerSize.width - 64);
  const availHeight = Math.max(300, containerSize.height - 110); // Subtract workspace header heights

  const pageAspect = pageW / pageH;
  let canvasWidthPx = 450;

  if (zoomMode === 'fit-page') {
    if (availWidth / availHeight > pageAspect) {
      canvasWidthPx = availHeight * pageAspect;
    } else {
      canvasWidthPx = availWidth;
    }
  } else if (zoomMode === 'fit-width') {
    canvasWidthPx = availWidth;
  } else {
    // Exact mm physical monitor estimation: 1mm ~ (96/25.4) pixels
    const baseScale = parseFloat(zoomMode) / 100;
    canvasWidthPx = pageW * (96 / 25.4) * baseScale;
  }

  const canvasHeightPx = canvasWidthPx / pageAspect;

  // Draw photo box double-clicks and selects
  const handleBoxClick = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedBoxIndex(index);
  };

  const handleBoxDoubleClick = (index: number) => {
    fileInputRefs.current[index]?.click();
  };

  const handleFileChange = (index: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpdatePhoto(index, file);
    }
  };

  // Drag and Drop
  const handleDragOver = (index: number, e: React.DragEvent) => {
    e.preventDefault();
    if (dragOverIndex !== index) {
      setDragOverIndex(index);
    }
  };

  const handleDragLeave = (index: number) => {
    if (dragOverIndex === index) {
      setDragOverIndex(null);
    }
  };

  const handleDrop = (index: number, e: React.DragEvent) => {
    e.preventDefault();
    setDragOverIndex(null);
    setSelectedBoxIndex(index);

    const files = Array.from(e.dataTransfer.files) as File[];
    if (files.length > 0) {
      files.forEach((file, listOffset) => {
        const targetIndex = index + listOffset;
        if (targetIndex < totalBoxesNeeded) {
          if (file.type && file.type.startsWith('image/')) {
            onUpdatePhoto(targetIndex, file);
          }
        }
      });
    }
  };

  // Compile visual grid cells
  const boxes: React.ReactNode[] = [];
  let boxIndex = 0;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < columns; c++) {
      const index = boxIndex++;
      const photo = photos[index];

      // Physical mm coordinate computations
      const xMm = gridLeft + c * (boxW + spacingMm);
      const yMm = gridTop + r * (boxH + spacingMm);

      // Map to exact percentage bounds inside the canvas background
      const leftPct = (xMm / pageW) * 100;
      const topPct = (yMm / pageH) * 100;
      const widthPct = (boxW / pageW) * 100;
      const heightPct = (boxH / pageH) * 100;

      const isSelected = selectedBoxIndex === index;
      const isDraggingOver = dragOverIndex === index;

      boxes.push(
        <div
          key={`box-${r}-${c}`}
          id={`photo-box-${index}`}
          onDragOver={(e) => handleDragOver(index, e)}
          onDragLeave={() => handleDragLeave(index)}
          onDrop={(e) => handleDrop(index, e)}
          onClick={(e) => handleBoxClick(index, e)}
          onDoubleClick={() => handleBoxDoubleClick(index)}
          style={{
            left: `${leftPct}%`,
            top: `${topPct}%`,
            width: `${widthPct}%`,
            height: `${heightPct}%`,
          }}
          className={`absolute rounded transition-all duration-150 group cursor-pointer border flex flex-col items-center justify-center overflow-hidden ${
            isSelected 
              ? 'ring-2 ring-[#3584e4] ring-offset-1 border-[#3584e4] z-10 shadow-lg shadow-[#3584e4]/20' 
              : isDraggingOver
                ? 'bg-[#3584e4]/15 border-[#3584e4] border-2 scale-[1.01]'
                : showGridLines
                  ? 'border-dashed border-[#ccc] bg-white hover:bg-[#fafafa]'
                  : 'border-[#eaeaea] bg-white hover:bg-[#fafafa]'
          }`}
        >
          <input
            id={`file-input-${index}`}
            type="file"
            accept="image/png, image/jpeg, image/jpg, image/webp"
            ref={(el) => { fileInputRefs.current[index] = el; }}
            onChange={(e) => handleFileChange(index, e)}
            className="hidden"
          />

          {photo?.imageUrl ? (
            <div className="relative w-full h-full flex items-center justify-center bg-[#f9f9f9]" id={`photo-container-${index}`}>
              <img
                id={`photo-img-${index}`}
                src={photo.imageUrl}
                alt={photo.imageName || `Cell ${index}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain pointer-events-none"
              />

              {/* Hover Delete Action Button */}
              <div 
                className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-rose-600 hover:bg-rose-700 text-white p-1.5 rounded-full shadow-lg z-10"
                id={`btn-del-photo-${index}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemovePhoto(index);
                }}
                title="Remove photo"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </div>

              {/* Individual Box Sizing HUD Overlay */}
              {showDimensionLabels && (
                <div 
                  className="absolute bottom-1.5 left-1.5 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-900/90 text-[9px] text-white px-1.5 py-0.5 font-mono rounded pointer-events-none border border-neutral-700"
                  id={`dim-tag-${index}`}
                >
                  {boxW.toFixed(1)} × {boxH.toFixed(1)} mm
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center p-1.5 text-center select-none" id={`photo-empty-${index}`}>
              <Camera className={`w-1/4 h-1/4 max-h-5 max-w-5 shrink-0 mb-1 ${isDraggingOver ? 'text-[#3584e4] animate-bounce' : 'text-[#888]'}`} />
              <span className="text-[10px] font-medium text-neutral-500 block pointer-events-none">
                {isDraggingOver ? 'Drop Image!' : 'Double-Click'}
              </span>
              <span className="text-[9px] text-neutral-400 block mt-0.5 pointer-events-none font-mono">
                {boxW.toFixed(1)}x{boxH.toFixed(1)} mm
              </span>
            </div>
          )}

          {/* Sizing grid guidelines outline wrapper */}
          {showGridLines && (
            <div className="absolute inset-0 border border-[#ccc]/25 pointer-events-none" />
          )}
        </div>
      );
    }
  }

  // Draw Ruler Ticks programmatically based on millimeter alignment coordinates
  const topMMTicks: React.ReactNode[] = [];
  const leftMMTicks: React.ReactNode[] = [];

  // 1. Horizontal Metric Ruler
  for (let i = 0; i <= pageW; i += i % 10 === 0 ? 10 : (i % 5 === 0 ? 5 : 1)) {
    const isMajor = i % 10 === 0;
    const isMedium = i % 5 === 0 && !isMajor;
    const tickH = isMajor ? 12 : (isMedium ? 8 : 4);
    
    topMMTicks.push(
      <g key={`top-tick-${i}`}>
        <line
          x1={i}
          y1={24 - tickH}
          x2={i}
          y2={24}
          stroke="#444"
          strokeWidth={isMajor ? 0.35 : 0.15}
        />
        {isMajor && i > 0 && i < pageW && (
          <text
            x={i}
            y={8}
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="bold"
            fill="#888"
            textAnchor="middle"
          >
            {i}
          </text>
        )}
      </g>
    );
  }

  // 2. Vertical Metric Ruler
  for (let i = 0; i <= pageH; i += i % 10 === 0 ? 10 : (i % 5 === 0 ? 5 : 1)) {
    const isMajor = i % 10 === 0;
    const isMedium = i % 5 === 0 && !isMajor;
    const tickW = isMajor ? 12 : (isMedium ? 8 : 4);

    leftMMTicks.push(
      <g key={`left-tick-${i}`}>
        <line
          x1={24 - tickW}
          y1={i}
          x2={24}
          y2={i}
          stroke="#444"
          strokeWidth={isMajor ? 0.35 : 0.15}
        />
        {isMajor && i > 0 && i < pageH && (
          <text
            x={6}
            y={i + 1.8}
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="bold"
            fill="#888"
            textAnchor="start"
          >
            {i}
          </text>
        )}
      </g>
    );
  }

  // 3. Horizontal Imperial Ruler (ticks at 1/8 inches = 3.175 mm)
  const topInTicks: React.ReactNode[] = [];
  const pageWIn = pageW / 25.4;
  for (let i = 0; i <= pageWIn * 8; i++) {
    const valIn = i / 8;
    const xMm = valIn * 25.4;
    if (xMm > pageW + 0.1) break;

    const isMajor = i % 8 === 0;
    const isMedium = i % 4 === 0 && !isMajor;
    const isMinor = i % 2 === 0 && !isMedium && !isMajor;
    const tickH = isMajor ? 12 : (isMedium ? 8 : (isMinor ? 6 : 4));

    topInTicks.push(
      <g key={`top-in-tick-${i}`}>
        <line
          x1={xMm}
          y1={24 - tickH}
          x2={xMm}
          y2={24}
          stroke="#444"
          strokeWidth={isMajor ? 0.35 : 0.15}
        />
        {isMajor && valIn > 0 && xMm < pageW && (
          <text
            x={xMm}
            y={8}
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="bold"
            fill="#888"
            textAnchor="middle"
          >
            {valIn}"
          </text>
        )}
      </g>
    );
  }

  // 4. Vertical Imperial Ruler
  const leftInTicks: React.ReactNode[] = [];
  const pageHIn = pageH / 25.4;
  for (let i = 0; i <= pageHIn * 8; i++) {
    const valIn = i / 8;
    const yMm = valIn * 25.4;
    if (yMm > pageH + 0.1) break;

    const isMajor = i % 8 === 0;
    const isMedium = i % 4 === 0 && !isMajor;
    const isMinor = i % 2 === 0 && !isMedium && !isMajor;
    const tickW = isMajor ? 12 : (isMedium ? 8 : (isMinor ? 6 : 4));

    leftInTicks.push(
      <g key={`left-in-tick-${i}`}>
        <line
          x1={24 - tickW}
          y1={yMm}
          x2={24}
          y2={yMm}
          stroke="#444"
          strokeWidth={isMajor ? 0.35 : 0.15}
        />
        {isMajor && valIn > 0 && yMm < pageH && (
          <text
            x={6}
            y={yMm + 1.8}
            fontSize="5.5"
            fontFamily="monospace"
            fontWeight="bold"
            fill="#888"
            textAnchor="start"
          >
            {valIn}"
          </text>
        )}
      </g>
    );
  }

  // Active status box coordinates display for selected item HUD
  const selectedBoxInfo = selectedBoxIndex !== null ? {
    index: selectedBoxIndex,
    name: `Cell ${selectedBoxIndex + 1}`,
    wMm: boxW,
    hMm: boxH,
    xMm: gridLeft + (selectedBoxIndex % columns) * (boxW + spacingMm),
    yMm: gridTop + Math.floor(selectedBoxIndex / columns) * (boxH + spacingMm),
  } : null;

  return (
    <div className="flex-1 flex flex-col items-center justify-stretch overflow-hidden w-full h-full text-[#e0e0e0] bg-[#121212] select-none" id="canvas-wrapper">
      
      {/* 2A. Floating Layout Spec HUD and Zoom Selection Controls */}
      <div className="w-full bg-[#181818] border-b border-[#333] px-6 py-2.5 flex flex-wrap items-center justify-between gap-4 z-20 shrink-0" id="canvas-hud-toolbar">
        
        {/* Dynamic sheet spec indicators */}
        <div className="flex flex-col text-left" id="paper-spec-hud">
          <p className="text-[10px] text-[#888] font-bold uppercase tracking-widest leading-none mb-1">Active Sheet Layout</p>
          <p className="text-xs font-semibold text-white font-mono flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#3584e4]" />
            {paper.name} — {orientation.toUpperCase()} ({pageW.toFixed(0)} × {pageH.toFixed(0)} mm)
          </p>
        </div>

        {/* Selected block indicator detail */}
        {selectedBoxInfo ? (
          <div className="hidden lg:flex items-center gap-3 bg-[#242424] border border-[#3c3c3c] px-3 py-1.5 rounded-lg text-xs font-mono" id="hud-selected-coords">
            <span className="text-[#3584e4] font-bold">● {selectedBoxInfo.name} Selected</span>
            <span className="text-[#6)6] opacity-30">|</span>
            <span>Size: <strong>{selectedBoxInfo.wMm.toFixed(1)}x{selectedBoxInfo.hMm.toFixed(1)}</strong> mm</span>
            <span className="text-[#656565] opacity-30">|</span>
            <span>Offset: <strong>X: {selectedBoxInfo.xMm.toFixed(1)}, Y: {selectedBoxInfo.yMm.toFixed(1)}</strong> mm</span>
          </div>
        ) : (
          <p className="hidden lg:block text-xs text-[#666] italic font-mono">Click any photo slot to inspect precise vector dimensions</p>
        )}

        {/* Enhancers HUD controls panel */}
        <div className="flex items-center gap-4 text-xs font-sans" id="hud-ui-modifiers">
          
          {/* Unit selection toggle */}
          <div className="flex bg-[#242424] border border-[#333] rounded-lg p-0.5" id="metric-system-toggle">
            <button
              onClick={() => setRulerUnit('mm')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${rulerUnit === 'mm' ? 'bg-[#3584e4] text-white' : 'text-[#888] hover:text-white'}`}
            >
              Metric (mm)
            </button>
            <button
              onClick={() => setRulerUnit('in')}
              className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${rulerUnit === 'in' ? 'bg-[#3584e4] text-white' : 'text-[#888] hover:text-white'}`}
            >
              Imperial (in)
            </button>
          </div>

          {/* Zoom Actions Toggle */}
          <div className="flex items-center gap-2" id="workspace-zoom-group">
            <button
              onClick={() => {
                const levels: typeof zoomMode[] = ['25', '50', '75', '100'];
                if (zoomMode === 'fit-page' || zoomMode === 'fit-width') {
                  setZoomMode('50');
                } else {
                  const idx = levels.indexOf(zoomMode);
                  if (idx > 0) setZoomMode(levels[idx - 1]);
                }
              }}
              className="p-1.5 bg-[#242424] hover:bg-[#333] border border-[#333] rounded-lg text-[#888] hover:text-white active:scale-95 transition"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            
            <select
              value={zoomMode}
              onChange={(e) => setZoomMode(e.target.value as any)}
              className="bg-[#242424] border border-[#333] text-white rounded-lg px-2 py-1 select-none text-xs cursor-pointer focus:outline-none focus:border-[#3584e4] font-mono"
            >
              <option value="fit-page">Fit Page</option>
              <option value="fit-width">Fit Width</option>
              <option value="25">25% Size</option>
              <option value="50">50% Size</option>
              <option value="75">75% Size</option>
              <option value="100">100% Size</option>
            </select>

            <button
              onClick={() => {
                const levels: typeof zoomMode[] = ['25', '50', '75', '100'];
                if (zoomMode === 'fit-page' || zoomMode === 'fit-width') {
                  setZoomMode('75');
                } else {
                  const idx = levels.indexOf(zoomMode);
                  if (idx > -1 && idx < levels.length - 1) setZoomMode(levels[idx + 1]);
                }
              }}
              className="p-1.5 bg-[#242424] hover:bg-[#333] border border-[#333] rounded-lg text-[#888] hover:text-white active:scale-95 transition"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </div>

      {/* 2B. Centered, Scrollable workspace drawing desk */}
      <div 
        ref={containerRef}
        onClick={() => setSelectedBoxIndex(null)}
        className="flex-1 w-full overflow-auto p-6 flex items-start justify-center relative bg-[#121212] scrollbar-thin"
        id="scrollable-workspace-stage"
      >
        
        {/* Physical blueprint drawing container alignment spacer */}
        <div 
          style={{ 
            width: `${canvasWidthPx + 24}px`, 
            height: `${canvasHeightPx + 24}px` 
          }}
          className="relative flex flex-col bg-[#1e1e1e] rounded-xl overflow-hidden shadow-2xl border border-[#333] transition-all duration-150 shrink-0" 
          id="drawing-board-draft"
          onClick={(e) => e.stopPropagation()}
        >
          
          {/* A. Dynamic Horizontal ruler ticks bar */}
          <div className="flex h-6 shrink-0" id="h-ruler-row">
            <div className="w-6 h-6 bg-[#161616] border-r border-[#333] border-b border-[#333] flex items-center justify-center text-[7px] font-mono text-[#555] uppercase font-bold select-none">
              {rulerUnit}
            </div>
            <div className="flex-1 h-6 relative bg-[#161616] border-b border-[#333] overflow-hidden select-none">
              <svg className="w-full h-full" viewBox={`0 0 ${pageW} 24`} preserveAspectRatio="none">
                {rulerUnit === 'mm' ? topMMTicks : topInTicks}
              </svg>
            </div>
          </div>

          {/* B. Vertical rule bar and high fidelity canvas layer */}
          <div className="flex flex-1" id="v-ruler-and-canvas-row">
            <div className="w-6 bg-[#161616] border-r border-[#333] relative overflow-hidden select-none">
              <svg className="w-full h-full" viewBox={`0 0 24 ${pageH}`} preserveAspectRatio="none">
                {rulerUnit === 'mm' ? leftMMTicks : leftInTicks}
              </svg>
            </div>

            {/* Direct pixel mapping physical sheet preview */}
            <div 
              id="a4-physical-canvas"
              style={{
                width: `${canvasWidthPx}px`,
                height: `${canvasHeightPx}px`,
              }}
              className="relative select-none bg-white overflow-hidden transition-all duration-150"
            >
              {/* Paper Printable Margin Bounds (red dashed guidelines) */}
              {marginMm > 0 && (
                <div
                  id="margin-guide-frame"
                  style={{
                    left: `${marginPctX}%`,
                    right: `${marginPctX}%`,
                    top: `${marginPctY}%`,
                    bottom: `${marginPctY}%`,
                  }}
                  className="absolute border border-dashed border-rose-400 pointer-events-none rounded"
                  title="Page Margins Boundary"
                />
              )}

              {/* Dynamic Photo grid boxes */}
              {boxes}

              {/* Overflow error border indicator */}
              {isOverflowing && (
                <div className="absolute inset-0 border-2 border-dashed border-rose-500 pointer-events-none ring-4 ring-rose-500/10" />
              )}
            </div>
          </div>

        </div>

        {/* Absolute floating indicators if sheet goes out of normal layout boundaries */}
        {isOverflowing && (
          <div 
            className="absolute top-4 right-4 flex items-center gap-1.5 bg-rose-500/90 border border-rose-400 text-white text-[11px] py-1.5 px-3 rounded-full shadow-lg font-sans" 
            id="warn-overflow-hud"
          >
            <AlertCircle className="w-4 h-4 text-white shrink-0 animate-bounce" />
            <span className="font-bold">Layout exceeds print margins limit!</span>
          </div>
        )}

      </div>

      {/* 2C. Instructions bottom guidelines panel */}
      <div className="w-full bg-[#181818] border-t border-[#333] p-4 text-center shrink-0 z-10" id="canvas-footer-bar">
        <p className="text-[11px] text-[#888] max-w-3xl mx-auto text-left leading-relaxed">
          💡 <strong className="text-white">Drag & Drop sequential workflow:</strong> Select multiple portrait or passport photographs on your operating system file manager, drag and drop them over any target cell box. Photos will cascadingly populate empty cells sequentially! Double click empty cell slots to selectively browse individual photograph images.
        </p>
      </div>

    </div>
  );
}
