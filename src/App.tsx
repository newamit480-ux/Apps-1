import React, { useState, useEffect, useCallback } from 'react';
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
  FileCode,
  Maximize2,
  Minimize2,
  Share2,
  Download,
  Keyboard,
  X,
  Package
} from 'lucide-react';
import { jsPDF } from 'jspdf';

import Sidebar from './components/Sidebar';
import A4PagePreview from './components/A4PagePreview';
import PythonAppExporter from './components/PythonAppExporter';
import OfficeRibbon from './components/OfficeRibbon';
import { LayoutConfig, PhotoBoxContent, PAPER_SIZES, SIZE_PRESETS } from './types';
import { saveProjectToDb, loadProjectFromDb } from './lib/projectDb';

export const DEFAULT_CONFIG: LayoutConfig = {
    pageSizeId: 'A4',
    customPageWidthMm: 210,
    customPageHeightMm: 297,
    orientation: 'portrait',
    rows: 4,
    columns: 2,
    marginMm: 1,
    spacingMm: 0.5,
    presetId: 'autofit',
    customWidthMm: 35,
    customHeightMm: 45,
    showGridLines: true,
    showDimensionLabels: true,
    verticalAlign: 'top',
  };

  const getInitialConfig = (): LayoutConfig => {
    try {
      const stored = localStorage.getItem('kb_photo_last_used_options');
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (e) {
      console.error('Error parsing stored last used options:', e);
    }
    return DEFAULT_CONFIG;
  };

export default function App() {
  const [activeTab, setActiveTab] = useState<'workspace' | 'native-code'>('workspace');
  const [selectedBoxIndex, setSelectedBoxIndex] = useState<number | null>(null);
  
  // App default configuration synchronously synchronized with last used options from localStorage
  const [config, setConfig] = useState<LayoutConfig>(getInitialConfig);

  // Photos state (cell index -> content mapper)
  const [photos, setPhotos] = useState<{ [key: number]: PhotoBoxContent }>({});
  const [showStatusToast, setShowStatusToast] = useState<string | null>(null);
  const [recentLayouts, setRecentLayouts] = useState<LayoutConfig[]>([]);

  // Web App Integration States
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showHowToUseModal, setShowHowToUseModal] = useState(false);
  const [zoomMode, setZoomMode] = useState<'fit-width' | '25' | '50' | '75' | '100'>('100');
  const [rulerUnit, setRulerUnit] = useState<'mm' | 'in'>('mm');

  const totalBoxesNeeded = config.rows * config.columns;

  const triggerToast = (message: string) => {
    setShowStatusToast(message);
    const timer = setTimeout(() => setShowStatusToast(null), 3500);
    return () => clearTimeout(timer);
  };

  // PWA Install Event Listener
  useEffect(() => {
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
  }, []);

  const handleInstallPwa = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      triggerToast('🎉 Thank you for installing KB Photo Maker Web App!');
      setIsInstallable(false);
      setDeferredPrompt(null);
    }
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    const handleFSChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFSChange);
    return () => document.removeEventListener('fullscreenchange', handleFSChange);
  }, []);

  // Web Share API
  const handleWebShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'KB Photo Layout Maker',
          text: 'Check out KB Photo Layout Maker — Passport & Photo Studio to create and print photo layouts on A4 sheets offline!',
          url: window.location.href,
        });
      } catch (e) {
        // user cancelled share
      }
    } else {
      navigator.clipboard.writeText(window.location.href);
      triggerToast('🔗 Web App link copied to clipboard!');
    }
  };

  // Web Clipboard Image Paste Listener
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (activeTab !== 'workspace') return;
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const blob = items[i].getAsFile();
          if (!blob) continue;

          const reader = new FileReader();
          reader.onload = (event) => {
            const dataUrl = event.target?.result as string;
            const img = new Image();
            img.onload = () => {
              // Find target index: selectedBoxIndex if valid, else first empty box, else 0
              let targetIndex = selectedBoxIndex;
              if (targetIndex === null || targetIndex >= totalBoxesNeeded) {
                targetIndex = 0;
                for (let k = 0; k < totalBoxesNeeded; k++) {
                  if (!photos[k]?.imageUrl) {
                    targetIndex = k;
                    break;
                  }
                }
              }

              setPhotos(prev => ({
                ...prev,
                [targetIndex]: {
                  id: `photo-${targetIndex}`,
                  imageUrl: dataUrl,
                  cropX: 50,
                  cropY: 50,
                  zoom: 1,
                  rotation: 0,
                  aspectRatio: img.naturalWidth / img.naturalHeight,
                }
              }));
              triggerToast(`📋 Pasted image from clipboard into Slot ${targetIndex + 1}!`);
            };
            img.src = dataUrl;
          };
          reader.readAsDataURL(blob);
          e.preventDefault();
          break;
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [activeTab, selectedBoxIndex, totalBoxesNeeded, photos]);
  useEffect(() => {
    try {
      localStorage.setItem('kb_photo_last_used_options', JSON.stringify(config));
    } catch (e) {
      console.error('Could not save last used options to localStorage:', e);
    }
  }, [config]);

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
    const gridTop = (config.verticalAlign === 'center' && !isOverflowingH) 
      ? marginMm + (maxAvailH - gridH) / 2 
      : (marginMm > 0 ? marginMm : 1);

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
      const gridTop = (config.verticalAlign === 'center' && !isOverflowingH) 
        ? marginMm + (maxAvailH - gridH) / 2 
        : (marginMm > 0 ? marginMm : 1);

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

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTag === 'input' || targetTag === 'textarea' || targetTag === 'select') {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        handlePrint();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleExportPdf();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedBoxIndex !== null && photos[selectedBoxIndex]) {
          e.preventDefault();
          handleRemovePhoto(selectedBoxIndex);
        }
      } else if (e.key === 'Escape') {
        setSelectedBoxIndex(null);
        setShowShortcutsModal(false);
      } else if (e.key === '?') {
        setShowShortcutsModal(prev => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedBoxIndex, photos, handlePrint, handleExportPdf]);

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
    <div className="flex flex-col h-screen bg-[#121212] font-sans overflow-hidden text-[#e0e0e0]" id="main-frame-root">
      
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

      {/* Microsoft Office Ribbon Bar */}
      <OfficeRibbon 
        config={config}
        onConfigChange={handleConfigChange}
        onSmartFill={handleSmartFill}
        onClearAll={handleClearAll}
        onExportPdf={handleExportPdf}
        onExportImage={handleExportImage}
        onPrint={handlePrint}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        showHowToUseModal={showHowToUseModal}
        setShowHowToUseModal={setShowHowToUseModal}
        showShortcutsModal={showShortcutsModal}
        setShowShortcutsModal={setShowShortcutsModal}
        isFullscreen={isFullscreen}
        toggleFullscreen={toggleFullscreen}
        handleWebShare={handleWebShare}
        isInstallable={isInstallable}
        handleInstallPwa={handleInstallPwa}
        hasLoadedPhotos={hasLoadedPhotos}
        totalBoxesNeeded={totalBoxesNeeded}
        zoomMode={zoomMode}
        setZoomMode={setZoomMode}
        rulerUnit={rulerUnit}
        setRulerUnit={setRulerUnit}
      />

      <div className="flex-1 flex overflow-hidden w-full">
        {/* Main Center Preview Section - Full Width Canvas under Top Office Ribbon */}
        <div className="flex-1 flex flex-col items-center justify-between relative bg-[#121212]" id="center-panel-wrapper">
          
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
                zoomMode={zoomMode}
                setZoomMode={setZoomMode}
                rulerUnit={rulerUnit}
                setRulerUnit={setRulerUnit}
                showHowToUseModal={showHowToUseModal}
                setShowHowToUseModal={setShowHowToUseModal}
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

        {/* Keyboard Shortcuts Dialog Modal */}
        {showShortcutsModal && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4 text-left animate-fade-in" id="modal-shortcuts">
            <div className="bg-[#1e1e1e] border border-[#333] rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4 text-xs text-[#e0e0e0]">
              <div className="flex items-center justify-between pb-3 border-b border-[#333]">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Keyboard className="w-4 h-4 text-[#3584e4]" />
                  Web App Keyboard Shortcuts
                </h3>
                <button 
                  onClick={() => setShowShortcutsModal(false)}
                  className="text-[#888] hover:text-white p-1 rounded-lg hover:bg-[#2d2d2d] transition cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2.5 font-mono">
                <div className="flex items-center justify-between p-2 bg-[#121212] rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#aaa]">Print Sheet</span>
                  <kbd className="bg-[#2d2d2d] text-white px-2 py-0.5 rounded border border-[#444] text-[10px]">Ctrl + P</kbd>
                </div>

                <div className="flex items-center justify-between p-2 bg-[#121212] rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#aaa]">Export PDF Document</span>
                  <kbd className="bg-[#2d2d2d] text-white px-2 py-0.5 rounded border border-[#444] text-[10px]">Ctrl + S</kbd>
                </div>

                <div className="flex items-center justify-between p-2 bg-[#121212] rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#aaa]">Paste Copied Image</span>
                  <kbd className="bg-[#2d2d2d] text-white px-2 py-0.5 rounded border border-[#444] text-[10px]">Ctrl + V</kbd>
                </div>

                <div className="flex items-center justify-between p-2 bg-[#121212] rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#aaa]">Clear Selected Slot</span>
                  <kbd className="bg-[#2d2d2d] text-white px-2 py-0.5 rounded border border-[#444] text-[10px]">Delete / Backspace</kbd>
                </div>

                <div className="flex items-center justify-between p-2 bg-[#121212] rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#aaa]">Deselect / Close Modal</span>
                  <kbd className="bg-[#2d2d2d] text-white px-2 py-0.5 rounded border border-[#444] text-[10px]">Esc</kbd>
                </div>

                <div className="flex items-center justify-between p-2 bg-[#121212] rounded-lg border border-[#2a2a2a]">
                  <span className="text-[#aaa]">Show Shortcuts Help</span>
                  <kbd className="bg-[#2d2d2d] text-white px-2 py-0.5 rounded border border-[#444] text-[10px]">?</kbd>
                </div>
              </div>

              <div className="pt-2 text-center text-[11px] text-[#888]">
                Press <kbd className="text-white bg-[#2d2d2d] px-1 rounded">Esc</kbd> or click anywhere outside to close.
              </div>
            </div>
          </div>
        )}

        </div>
      </div>
    </div>
  );
}
