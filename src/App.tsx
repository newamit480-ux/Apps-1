import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Printer, 
  Sparkles, 
  Trash2, 
  Computer, 
  Heart, 
  Info,
  Check,
  AlertTriangle,
  FileCode
} from 'lucide-react';
import { jsPDF } from 'jspdf';

import Sidebar from './components/Sidebar';
import A4PagePreview from './components/A4PagePreview';
import PythonAppExporter from './components/PythonAppExporter';
import { LayoutConfig, PhotoBoxContent, PAPER_SIZES, SIZE_PRESETS } from './types';
import { saveProjectToDb, loadProjectFromDb } from './lib/projectDb';

export default function App() {
  const [activeTab, setActiveTab] = useState<'workspace' | 'native-code'>('workspace');
  const [selectedBoxIndex, setSelectedBoxIndex] = useState<number | null>(null);
  
  // App default configuration with expanded page size and dimensions fields
  const [config, setConfig] = useState<LayoutConfig>({
    pageSizeId: 'A4',
    customPageWidthMm: 210,
    customPageHeightMm: 297,
    orientation: 'portrait',
    rows: 4,
    columns: 2,
    marginMm: 10,
    spacingMm: 4,
    presetId: 'autofit',
    customWidthMm: 35,
    customHeightMm: 45,
    showGridLines: true,
    showDimensionLabels: true,
  });

  // Photos state (cell index -> content mapper)
  const [photos, setPhotos] = useState<{ [key: number]: PhotoBoxContent }>({});
  const [showStatusToast, setShowStatusToast] = useState<string | null>(null);
  const [recentLayouts, setRecentLayouts] = useState<LayoutConfig[]>([]);

  const totalBoxesNeeded = config.rows * config.columns;

  const triggerToast = (message: string) => {
    setShowStatusToast(message);
    const timer = setTimeout(() => setShowStatusToast(null), 3500);
    return () => clearTimeout(timer);
  };

  // 1. Recover last project session and user configs on application mount
  useEffect(() => {
    async function initProject() {
      try {
        const saved = await loadProjectFromDb();
        if (saved) {
          if (saved.config) setConfig(saved.config);
          if (saved.photos) setPhotos(saved.photos);
          if (saved.recentLayoutConfigs) setRecentLayouts(saved.recentLayoutConfigs);
          triggerToast('📂 Restored your last active working project!');
        }
      } catch (err) {
        console.error('IndexedDB loading error:', err);
      }
    }
    initProject();
  }, []);

  // 2. Debounced auto-saves whenever layout configs, photos database, or user bookmarks change
  useEffect(() => {
    const timer = setTimeout(async () => {
      try {
        await saveProjectToDb({
          id: 'current_project',
          config,
          photos,
          recentLayoutConfigs: recentLayouts,
          updatedAt: Date.now()
        });
      } catch (err) {
        console.error('IndexedDB autosave crash:', err);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [config, photos, recentLayouts]);

  const handleConfigChange = (newConfig: Partial<LayoutConfig>) => {
    setConfig(prev => ({
      ...prev,
      ...newConfig
    }));
  };

  // Record an layout configuration profile as recently used (maintaining last 5 items)
  const recordLayoutAsRecent = (currentConfig: LayoutConfig) => {
    setRecentLayouts(prev => {
      // Avoid duplication
      const isDuplicate = prev.some(item => 
        item.pageSizeId === currentConfig.pageSizeId &&
        item.orientation === currentConfig.orientation &&
        item.rows === currentConfig.rows &&
        item.columns === currentConfig.columns &&
        item.marginMm === currentConfig.marginMm &&
        item.spacingMm === currentConfig.spacingMm &&
        item.presetId === currentConfig.presetId &&
        item.customWidthMm === currentConfig.customWidthMm &&
        item.customHeightMm === currentConfig.customHeightMm
      );

      if (isDuplicate) return prev;
      return [currentConfig, ...prev].slice(0, 5);
    });
  };

  // Process dropped/selected photos offline
  const handleUpdatePhoto = (index: number, file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        // Read native image dimensions to determine aspect ratio
        const img = new Image();
        img.onload = () => {
          setPhotos(prev => ({
            ...prev,
            [index]: {
              id: `photo-${index}`,
              imageUrl: dataUrl,
              imageName: file.name,
              aspectRatio: img.naturalWidth / img.naturalHeight,
            }
          }));
          triggerToast(`Loaded "${file.name}" to Slot ${index + 1}`);
        };
        img.src = dataUrl;
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhoto = (index: number) => {
    setPhotos(prev => {
      const copy = { ...prev };
      delete copy[index];
      return copy;
    });
    triggerToast(`Cleared Slot ${index + 1}`);
  };

  // Smart Fill logic: duplicates the first found non-empty photo into all empty cells
  const handleSmartFill = () => {
    const firstPhotoId = Object.keys(photos)
      .map(Number)
      .sort((a,b) => a - b)
      .find(key => photos[key]?.imageUrl);

    if (firstPhotoId === undefined || !photos[firstPhotoId]) {
      triggerToast('⚠️ Load at least one photo first to replicate!');
      return;
    }

    const sourcePhoto = photos[firstPhotoId];
    const updated: { [key: number]: PhotoBoxContent } = { ...photos };

    let populatedCount = 0;
    for (let i = 0; i < totalBoxesNeeded; i++) {
      if (!updated[i]) {
        updated[i] = {
          ...sourcePhoto,
          id: `photo-${i}`,
        };
        populatedCount++;
      }
    }

    setPhotos(updated);
    if (populatedCount > 0) {
      triggerToast(`🪄 Filled ${populatedCount} empty layout slots automatically!`);
    } else {
      triggerToast('All layout slots are populated!');
    }
  };

  const handleClearAll = () => {
    if (window.confirm('Reset workspace canvas and empty all loaded photos?')) {
      setPhotos({});
      setSelectedBoxIndex(null);
      triggerToast('Grid slots emptied successfully!');
    }
  };

  // High quality digital vector PDF compiler using accurate physical dimensions match
  const handleExportPdf = () => {
    const {
      pageSizeId,
      customPageWidthMm,
      customPageHeightMm,
      orientation,
      marginMm,
      spacingMm,
      presetId,
      customWidthMm,
      customHeightMm,
      showGridLines
    } = config;

    // Physical bounds of sheet depending on selected presets or custom bounds
    const paper = PAPER_SIZES.find(p => p.id === pageSizeId) || PAPER_SIZES[0];
    let pageW = paper.widthMm;
    let pageH = paper.heightMm;

    if (paper.id === 'Custom') {
      pageW = customPageWidthMm || 210;
      pageH = customPageHeightMm || 297;
    }

    if (orientation === 'landscape') {
      const temp = pageW;
      pageW = pageH;
      pageH = temp;
    }

    // Build jsPDF instance with exact paper configuration dimensions (width, height in mm)
    const doc = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: [pageW, pageH],
      compress: true
    });

    // Compute dimensions
    let boxW = 35;
    let boxH = 45;

    if (presetId === 'autofit') {
      const totalSpacingW = (config.columns - 1) * spacingMm;
      const totalSpacingH = (config.rows - 1) * spacingMm;
      const availGridW = pageW - 2 * marginMm - totalSpacingW;
      const availGridH = pageH - 2 * marginMm - totalSpacingH;
      boxW = Math.max(1.0, availGridW / config.columns);
      boxH = Math.max(1.0, availGridH / config.rows);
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

    const gridW = config.columns * boxW + (config.columns - 1) * spacingMm;
    const gridH = config.rows * boxH + (config.rows - 1) * spacingMm;

    const maxAvailW = pageW - 2 * marginMm;
    const maxAvailH = pageH - 2 * marginMm;

    const isOverflowingW = gridW > maxAvailW + 0.1;
    const isOverflowingH = gridH > maxAvailH + 0.1;

    const gridLeft = isOverflowingW ? marginMm : marginMm + (maxAvailW - gridW) / 2;
    const gridTop = isOverflowingH ? marginMm : marginMm + (maxAvailH - gridH) / 2;

    let cellIndex = 0;

    // Set document meta attributes
    doc.setProperties({
      title: 'KB Photo Layout Maker Sheet Print',
      creator: 'KB Photo Layout Maker',
      author: 'Offline User Tool'
    });

    // Draw printable boundary guideline border representing safety margins
    if (showGridLines && marginMm > 0) {
      doc.setDrawColor(240, 240, 240);
      doc.setLineWidth(0.15);
      doc.rect(marginMm, marginMm, pageW - 2 * marginMm, pageH - 2 * marginMm);
    }

    // Grid painting loops
    for (let r = 0; r < config.rows; r++) {
      for (let c = 0; c < config.columns; c++) {
        const index = cellIndex++;
        const photo = photos[index];

        const x = gridLeft + c * (boxW + spacingMm);
        const y = gridTop + r * (boxH + spacingMm);

        // Subtly print cell slot outline borders
        if (showGridLines) {
          doc.setDrawColor(200, 200, 200);
          doc.setLineWidth(0.1);
          doc.rect(x, y, boxW, boxH);
        }

        if (photo?.imageUrl) {
          try {
            // Letterbox rendering mapping keeps accurate aspect ratio
            const imgAspect = photo.aspectRatio || (boxW / boxH);
            let renderW = boxW;
            let renderH = boxH;

            if (imgAspect > (boxW / boxH)) {
              renderW = boxW;
              renderH = boxW / imgAspect;
            } else {
              renderH = boxH;
              renderW = boxH * imgAspect;
            }

            const renderX = x + (boxW - renderW) / 2;
            const renderY = y + (boxH - renderH) / 2;

            doc.addImage(
              photo.imageUrl, 
              'JPEG', 
              renderX, 
              renderY, 
              renderW, 
              renderH, 
              undefined, 
              'FAST'
            );
          } catch (err) {
            console.error('Failed to draw photo onto PDF canvas:', err);
          }
        }
      }
    }

    doc.save(`photo_layout_sheet_${pageSizeId.toLowerCase()}_portrait.pdf`);
    recordLayoutAsRecent(config);
    triggerToast('📑 High Fidelity Vector PDF exported successfully!');
  };

  // Pixel-Perfect 300 DPI high-resolution HTML5 canvas rendering exporter (repairing html2canvas constraints)
  const handleExportImage = async (format: 'png' | 'jpeg') => {
    try {
      triggerToast('Generative high-DPI sheet compile...');
      
      const paper = PAPER_SIZES.find(p => p.id === config.pageSizeId) || PAPER_SIZES[0];
      let pageW = paper.widthMm;
      let pageH = paper.heightMm;

      if (paper.id === 'Custom') {
        pageW = config.customPageWidthMm || 210;
        pageH = config.customPageHeightMm || 297;
      }

      if (config.orientation === 'landscape') {
        const temp = pageW;
        pageW = pageH;
        pageH = temp;
      }

      // Standard printing resolution target: 300 DPI
      const exportDPI = 300;
      const pxPerMm = exportDPI / 25.4;

      const canvas = document.createElement('canvas');
      canvas.width = Math.round(pageW * pxPerMm);
      canvas.height = Math.round(pageH * pxPerMm);
      
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        triggerToast('⚠️ Unable to build standard canvas element');
        return;
      }

      // Clear layout background with solid printable white color
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Preload all loaded cell photos
      const loadPromises = Object.keys(photos).map(async (keyStr) => {
        const index = parseInt(keyStr);
        const photo = photos[index];
        if (!photo?.imageUrl) return null;

        return new Promise<{ index: number; img: HTMLImageElement }>((resolve) => {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve({ index, img });
          img.onerror = () => resolve({ index, img }); 
          img.src = photo.imageUrl;
        });
      });

      const loadedList = await Promise.all(loadPromises);
      const imgMap: { [key: number]: HTMLImageElement } = {};
      loadedList.forEach(item => {
        if (item) imgMap[item.index] = item.img;
      });

      // Calculate cell dimensions in mm coordinates
      let boxW = 35;
      let boxH = 45;

      const { presetId, customWidthMm, customHeightMm, spacingMm, marginMm, rows, columns, showGridLines } = config;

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

      const gridW = columns * boxW + (columns - 1) * spacingMm;
      const gridH = rows * boxH + (rows - 1) * spacingMm;

      const maxAvailW = pageW - 2 * marginMm;
      const maxAvailH = pageH - 2 * marginMm;

      const isOverflowingW = gridW > maxAvailW + 0.1;
      const isOverflowingH = gridH > maxAvailH + 0.1;

      const gridLeft = isOverflowingW ? marginMm : marginMm + (maxAvailW - gridW) / 2;
      const gridTop = isOverflowingH ? marginMm : marginMm + (maxAvailH - gridH) / 2;

      // Draw margins safety frame boundary guidelines
      if (showGridLines && marginMm > 0) {
        ctx.strokeStyle = '#fca5a5'; 
        ctx.lineWidth = 0.5 * pxPerMm;
        ctx.setLineDash([4 * pxPerMm, 4 * pxPerMm]);
        ctx.strokeRect(marginMm * pxPerMm, marginMm * pxPerMm, (pageW - 2 * marginMm) * pxPerMm, (pageH - 2 * marginMm) * pxPerMm);
        ctx.setLineDash([]); 
      }

      // Render cells grids
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < columns; c++) {
          const index = r * columns + c;
          const photo = photos[index];
          const img = imgMap[index];

          const x = gridLeft + c * (boxW + spacingMm);
          const y = gridTop + r * (boxH + spacingMm);

          const xPx = x * pxPerMm;
          const yPx = y * pxPerMm;
          const boxWPx = boxW * pxPerMm;
          const boxHPx = boxH * pxPerMm;

          // Draw item grid constraints if requested
          if (showGridLines) {
            ctx.strokeStyle = '#cccccc';
            ctx.lineWidth = 0.25 * pxPerMm;
            ctx.strokeRect(xPx, yPx, boxWPx, boxHPx);
          }

          if (photo && img) {
            const imgAspect = photo.aspectRatio || (img.naturalWidth / img.naturalHeight);
            let renderWPx = boxWPx;
            let renderHPx = boxHPx;

            if (imgAspect > (boxW / boxH)) {
              renderWPx = boxWPx;
              renderHPx = boxWPx / imgAspect;
            } else {
              renderHPx = boxHPx;
              renderWPx = boxHPx * imgAspect;
            }

            const renderXPx = xPx + (boxWPx - renderWPx) / 2;
            const renderYPx = yPx + (boxHPx - renderHPx) / 2;

            ctx.drawImage(img, renderXPx, renderYPx, renderWPx, renderHPx);
          }
        }
      }

      // Convert layout frame to direct download base payload link
      const dataUrl = canvas.toDataURL(`image/${format}`, format === 'jpeg' ? 0.95 : 1.0);
      const link = document.createElement('a');
      link.download = `kb_photo_layout_sheet_${config.pageSizeId.toLowerCase()}.${format === 'jpeg' ? 'jpg' : 'png'}`;
      link.href = dataUrl;
      link.click();

      recordLayoutAsRecent(config);
      triggerToast(`🖼️ High DPI ${format.toUpperCase()} exported successfully!`);
    } catch (err) {
      console.error('Canvas export error:', err);
      triggerToast('⚠️ Grid compilation error!');
    }
  };

  // Print system spool launcher
  const handlePrint = () => {
    recordLayoutAsRecent(config);
    triggerToast('Preparing system printer settings...');
    // micro timeout handles layouts flushing safely
    setTimeout(() => {
      window.print();
    }, 250);
  };

  const hasLoadedPhotos = Object.keys(photos).length > 0;

  // Compute active sheet parameters for dynamic @media print style rendering in background
  const activePaper = PAPER_SIZES.find(p => p.id === config.pageSizeId) || PAPER_SIZES[0];
  let pageW = activePaper.widthMm;
  let pageH = activePaper.heightMm;

  if (activePaper.id === 'Custom') {
    pageW = config.customPageWidthMm || 210;
    pageH = config.customPageHeightMm || 297;
  }

  if (config.orientation === 'landscape') {
    const temp = pageW;
    pageW = pageH;
    pageH = temp;
  }

  // Dynamic style string injected in react window allows system browser printing engine
  // to perfectly match the current Paper Size, margins and aspect boundaries dynamically!
  const landscapeRuleValue = config.orientation === 'landscape' ? 'landscape' : 'portrait';

  return (
    <div className="flex h-screen bg-[#121212] font-sans overflow-hidden text-[#e0e0e0]" id="main-frame-root">
      
      {/* 1. Dynamic @media print overrides style element */}
      <style>
        {`
          @media print {
            body, html {
              background: #fff !important;
              background-color: #fff !important;
              color: #000 !important;
              margin: 0 !important;
              padding: 0 !important;
              width: ${pageW}mm !important;
              height: ${pageH}mm !important;
            }

            @page {
              size: ${pageW}mm ${pageH}mm ${landscapeRuleValue};
              margin: 0 !important;
            }

            #main-frame-root {
              display: block !important;
              height: auto !important;
              background: #fff !important;
              padding: 0 !important;
              margin: 0 !important;
            }

            #center-panel-wrapper,
            #workspace-viewport,
            #canvas-wrapper,
            #scrollable-workspace-stage {
              display: block !important;
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: ${pageW}mm !important;
              height: ${pageH}mm !important;
              padding: 0 !important;
              margin: 0 !important;
              background: #fff !important;
              background-color: #fff !important;
              overflow: visible !important;
            }

            /* Hide everything that isn't the physical canvas sheets */
            #control-sidebar, 
            #navbar, 
            #canvas-hud-toolbar,
            #h-ruler-row,
            [id^="btn-del-photo-"],
            #canvas-footer-bar,
            #toast-alert,
            #warn-overflow-hud,
            .w-6 {
              display: none !important;
              visibility: hidden !important;
              opacity: 0 !important;
              pointer-events: none !important;
            }

            #v-ruler-and-canvas-row {
              display: block !important;
              width: ${pageW}mm !important;
              height: ${pageH}mm !important;
            }

            #drawing-board-draft {
              border: none !important;
              box-shadow: none !important;
              border-radius: 0 !important;
              width: ${pageW}mm !important;
              height: ${pageH}mm !important;
              margin: 0 !important;
              padding: 0 !important;
            }

            #a4-physical-canvas {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: ${pageW}mm !important;
              height: ${pageH}mm !important;
              max-width: none !important;
              max-height: none !important;
              aspect-ratio: ${pageW} / ${pageH} !important;
              box-shadow: none !important;
              border: none !important;
              border-radius: 0 !important;
              margin: 0 !important;
              padding: 0 !important;
              background: #fff !important;
              background-color: #fff !important;
              page-break-inside: avoid !important;
              image-rendering: -webkit-optimize-contrast !important;
            }
          }
        `}
      </style>

      {/* 2. Left Side Control Panel */}
      <Sidebar 
        config={config}
        onConfigChange={handleConfigChange}
        onSmartFill={handleSmartFill}
        onClearAll={handleClearAll}
        onExportPdf={handleExportPdf}
        onExportImage={handleExportImage}
        onPrint={handlePrint}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        hasLoadedPhotos={hasLoadedPhotos}
        totalBoxesNeeded={totalBoxesNeeded}
        recentLayouts={recentLayouts}
      />

      {/* 3. Main Center Preview Section */}
      <div className="flex-1 flex flex-col items-center justify-between relative bg-[#121212] border-l border-[#333]" id="center-panel-wrapper">
        
        {/* Navigation Headbar banner */}
        <header className="w-full h-14 bg-[#1e1e1e] py-2.5 px-6 border-b border-[#333] flex items-center justify-between z-10 shrink-0" id="navbar">
          <div className="flex items-center gap-3" id="navbar-brand">
            <span className="text-[10px] bg-[#121212] flex items-center gap-1 text-[#888] font-bold px-2.5 py-1 rounded border border-[#333] uppercase font-mono tracking-widest" id="badge-offline">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Fully Offline
            </span>
            <span className="hidden sm:inline-block text-[11px] text-[#888] font-mono" id="notice-desc">
              Local Processing Engine • Encrypted Sandbox
            </span>
          </div>

          <div className="flex items-center gap-2" id="nav-btn-tab">
            <button
              id="workspace-layout-toggle"
              type="button"
              onClick={() => {
                setActiveTab('workspace');
                setSelectedBoxIndex(null);
              }}
              className={`text-xs py-1.5 px-3 rounded-lg font-medium transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'workspace' 
                  ? 'bg-[#3584e4] text-white shadow' 
                  : 'bg-[#2d2d2d] text-[#888] border border-[#444] hover:text-white'
              }`}
            >
              <Computer className="w-3.5 h-3.5" />
              Live Workspace
            </button>
            <button
              id="python-source-toggle"
              type="button"
              onClick={() => setActiveTab('native-code')}
              className={`text-xs py-1.5 px-3 rounded-lg font-medium transition flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'native-code' 
                  ? 'bg-[#3584e4] text-white shadow' 
                  : 'bg-[#2d2d2d] text-[#888] border border-[#444] hover:text-white'
              }`}
            >
              <FileCode className="w-3.5 h-3.5" />
              PyQt6 Python Script
            </button>
          </div>
        </header>

        {/* Dynamic Inner Panel View depending on Active View Mode */}
        <main className="flex-1 w-full bg-[#121212]/35 overflow-hidden flex flex-col items-center justify-stretch" id="workspace-viewport">
          {activeTab === 'workspace' ? (
            <A4PagePreview
              config={config}
              photos={photos}
              onUpdatePhoto={handleUpdatePhoto}
              onRemovePhoto={handleRemovePhoto}
              selectedBoxIndex={selectedBoxIndex}
              setSelectedBoxIndex={setSelectedBoxIndex}
              totalBoxesNeeded={totalBoxesNeeded}
            />
          ) : (
            <PythonAppExporter />
          )}
        </main>

        {/* Custom status logs popup banner toast */}
        {showStatusToast && (
          <div 
            className="absolute bottom-5 right-5 bg-neutral-900 border border-neutral-700 text-white shadow-xl text-xs py-2 px-4 rounded-xl flex items-center gap-2 z-50 animate-bounce-short text-left"
            id="toast-alert"
          >
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-mono text-[#aaa]"><strong className="text-white">STATUS:</strong> {showStatusToast}</span>
          </div>
        )}

      </div>
    </div>
  );
}
