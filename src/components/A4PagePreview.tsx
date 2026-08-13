import React, { useRef, useState, useEffect } from 'react';
import { Camera, Trash, RefreshCw, Upload, AlertCircle, Trash2, ZoomIn, ZoomOut, Maximize2, Compass, HelpCircle, X, Sparkles, FileText, MousePointer } from 'lucide-react';
import { LayoutConfig, PhotoBoxContent, PAPER_SIZES } from '../types';

interface A4PagePreviewProps {
  config: LayoutConfig;
  photos: { [key: number]: PhotoBoxContent };
  onUpdatePhoto: (cellIndex: number, file: File) => void;
  onRemovePhoto: (cellIndex: number) => void;
  selectedBoxIndex: number | null;
  setSelectedBoxIndex: (idx: number | null) => void;
  totalBoxesNeeded: number;
  zoomMode?: 'fit-width' | '25' | '50' | '75' | '100';
  setZoomMode?: (zoom: 'fit-width' | '25' | '50' | '75' | '100') => void;
  rulerUnit?: 'mm' | 'in';
  setRulerUnit?: (unit: 'mm' | 'in') => void;
  showHowToUseModal?: boolean;
  setShowHowToUseModal?: (show: boolean) => void;
}

export default function A4PagePreview({
  config,
  photos,
  onUpdatePhoto,
  onRemovePhoto,
  selectedBoxIndex,
  setSelectedBoxIndex,
  totalBoxesNeeded,
  zoomMode: controlledZoomMode,
  setZoomMode: controlledSetZoomMode,
  rulerUnit: controlledRulerUnit,
  setRulerUnit: controlledSetRulerUnit,
  showHowToUseModal: controlledShowHowToUseModal,
  setShowHowToUseModal: controlledSetShowHowToUseModal,
}: A4PagePreviewProps) {
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [internalZoomMode, setInternalZoomMode] = useState<'fit-width' | '25' | '50' | '75' | '100'>('100');
  const [internalRulerUnit, setInternalRulerUnit] = useState<'mm' | 'in'>('mm');
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 });
  const [internalShowHowToUseModal, setInternalShowHowToUseModal] = useState(false);

  const zoomMode = controlledZoomMode ?? internalZoomMode;
  const setZoomMode = controlledSetZoomMode ?? setInternalZoomMode;
  const rulerUnit = controlledRulerUnit ?? internalRulerUnit;
  const setRulerUnit = controlledSetRulerUnit ?? setInternalRulerUnit;
  const showHowToUseModal = controlledShowHowToUseModal ?? internalShowHowToUseModal;
  const setShowHowToUseModal = controlledSetShowHowToUseModal ?? setInternalShowHowToUseModal;
  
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

  // Grid positioning offsets (mm) - default starts top-aligned after 1mm / marginMm
  const gridLeft = isOverflowingW ? marginMm : marginMm + (maxAvailW - gridW) / 2;
  const gridTop = (config.verticalAlign === 'center' && !isOverflowingH) 
    ? marginMm + (maxAvailH - gridH) / 2 
    : (marginMm > 0 ? marginMm : 1);

  // Percentage dimensions for printing boundary frame guidelines
  const marginPctX = (marginMm / pageW) * 100;
  const marginPctY = (marginMm / pageH) * 100;

  // Zoom logic: Compute exact workspace canvas width and height in pixels
  const availWidth = Math.max(300, containerSize.width - 64);
  const availHeight = Math.max(300, containerSize.height - 110); // Subtract workspace header heights

  const pageAspect = pageW / pageH;
  let canvasWidthPx = 450;

  if (zoomMode === 'fit-width') {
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

      {/* How to Use Modal Overlay */}
      {showHowToUseModal && (
        <div 
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setShowHowToUseModal(false)}
          id="modal-how-to-use"
        >
          <div 
            className="bg-[#1e1e1e] border border-[#333] rounded-2xl max-w-lg w-full p-6 text-left shadow-2xl relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#333] pb-3">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-[#3584e4]/20 border border-[#3584e4]/40 rounded-lg text-[#3584e4]">
                  <HelpCircle className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-white text-base">How to Use KB Photo Layout Maker</h3>
              </div>
              <button 
                onClick={() => setShowHowToUseModal(false)}
                className="p-1 rounded-lg hover:bg-[#2d2d2d] text-[#888] hover:text-white transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3.5 text-xs text-[#ccc] leading-relaxed">
              <div className="flex items-start gap-3 bg-[#242424] p-3 rounded-xl border border-[#333]">
                <MousePointer className="w-5 h-5 text-[#3584e4] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Drag & Drop Sequential Workflow</h4>
                  <p className="text-[#aaa]">
                    Select multiple portrait or passport photographs from your computer's file manager, then drag and drop them over any target cell box. Photos will cascadingly populate empty cells sequentially!
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#242424] p-3 rounded-xl border border-[#333]">
                <Upload className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Double Click Slot Browsing</h4>
                  <p className="text-[#aaa]">
                    Double-click any empty cell slot in the workspace canvas to selectively browse and upload individual photograph images.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#242424] p-3 rounded-xl border border-[#333]">
                <Sparkles className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Smart Fill & Fast Layout Helpers</h4>
                  <p className="text-[#aaa]">
                    Load a single photo and click "Smart Fill Remaining Boxes" in the left sidebar to duplicate it across all remaining empty slots instantly.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 bg-[#242424] p-3 rounded-xl border border-[#333]">
                <FileText className="w-5 h-5 text-[#3584e4] shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-white text-xs mb-1">Export & High-Quality Printing</h4>
                  <p className="text-[#aaa]">
                    Export your completed sheet layout as vector-quality PDF, 300 DPI PNG/JPG, or send it directly to your system printer.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowHowToUseModal(false)}
                className="bg-[#3584e4] hover:bg-[#4a90e2] text-white text-xs font-bold py-2 px-5 rounded-xl transition cursor-pointer shadow-md"
              >
                Got it!
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
