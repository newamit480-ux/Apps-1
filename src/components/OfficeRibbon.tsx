import React, { useState } from 'react';
import { 
  FileText, Printer, Image, Sparkles, Trash2, Layout, Sliders, 
  HelpCircle, Keyboard, Maximize2, Minimize2, Share2, Package, Computer, 
  Check, Compass, ZoomIn, Grid, Layers, Eye, RefreshCw, FileCode, Lock, ShieldCheck, Key
} from 'lucide-react';
import { LayoutConfig, PAPER_SIZES, SIZE_PRESETS } from '../types';

interface OfficeRibbonProps {
  config: LayoutConfig;
  onConfigChange: (updated: Partial<LayoutConfig>) => void;
  onSmartFill: () => void;
  onClearAll: () => void;
  onExportPdf: () => void;
  onExportImage: (format: 'png' | 'jpeg') => void;
  onPrint: () => void;
  activeTab: 'workspace' | 'native-code';
  setActiveTab: (tab: 'workspace' | 'native-code') => void;
  showHowToUseModal: boolean;
  setShowHowToUseModal: (show: boolean) => void;
  showShortcutsModal: boolean;
  setShowShortcutsModal: (show: boolean) => void;
  isFullscreen: boolean;
  toggleFullscreen: () => void;
  handleWebShare: () => void;
  isInstallable: boolean;
  handleInstallPwa: () => void;
  hasLoadedPhotos: boolean;
  totalBoxesNeeded: number;
  zoomMode: 'fit-width' | '25' | '50' | '75' | '100';
  setZoomMode: (zoom: 'fit-width' | '25' | '50' | '75' | '100') => void;
  rulerUnit: 'mm' | 'in';
  setRulerUnit: (unit: 'mm' | 'in') => void;
}

export default function OfficeRibbon({
  config,
  onConfigChange,
  onSmartFill,
  onClearAll,
  onExportPdf,
  onExportImage,
  onPrint,
  activeTab,
  setActiveTab,
  showHowToUseModal,
  setShowHowToUseModal,
  showShortcutsModal,
  setShowShortcutsModal,
  isFullscreen,
  toggleFullscreen,
  handleWebShare,
  isInstallable,
  handleInstallPwa,
  hasLoadedPhotos,
  totalBoxesNeeded,
  zoomMode,
  setZoomMode,
  rulerUnit,
  setRulerUnit,
}: OfficeRibbonProps) {
  const [ribbonTab, setRibbonTab] = useState<'home' | 'layout' | 'presets' | 'export' | 'view'>('home');
  const [showEncryptionModal, setShowEncryptionModal] = useState(false);

  return (
    <div className="w-full bg-[#2d2d2d] border-b border-[#3e3e3e] text-[#e0e0e0] flex flex-col shrink-0 select-none shadow-md z-30" id="office-ribbon-container">
      
      {/* 1. Office Title Bar */}
      <header className="w-full h-8 bg-[#181818] border-b border-[#2d2d2d] px-3 flex items-center justify-between text-xs" id="navbar">
        {/* Left: App Logo + Quick Access Toolbar */}
        <div className="flex items-center gap-2" id="sidebar-header">
          <div className="flex items-center gap-1.5 font-bold text-white text-[12px] tracking-wide pr-2 border-r border-[#333]">
            <div className="w-5 h-5 rounded bg-[#0078d4] text-white flex items-center justify-center text-[11px] font-mono shadow-sm">
              P
            </div>
            <span className="bg-gradient-to-r from-white to-[#ccc] bg-clip-text text-transparent font-sans">
              Photo Studio <span className="text-[#0078d4] text-[10px] font-mono font-normal">Ribbon</span>
            </span>
          </div>

          {/* Quick Access Toolbar */}
          <div className="flex items-center gap-1" id="quick-access-toolbar">
            <button
              onClick={onExportPdf}
              title="Quick Save PDF (Ctrl+S)"
              className="p-1 hover:bg-[#2c2c2c] text-[#0078d4] hover:text-white rounded transition cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onPrint}
              title="Quick Print (Ctrl+P)"
              className="p-1 hover:bg-[#2c2c2c] text-[#aaa] hover:text-white rounded transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onSmartFill}
              title="Smart Fill All Slots"
              className="p-1 hover:bg-[#2c2c2c] text-emerald-400 hover:text-emerald-300 rounded transition cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onClearAll}
              title="Clear All Photos"
              className="p-1 hover:bg-[#2c2c2c] text-rose-400 hover:text-rose-300 rounded transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <div className="h-3 w-px bg-[#333] mx-1" />
            <button
              onClick={() => setShowShortcutsModal(true)}
              title="Keyboard Shortcuts (?)"
              className="p-1 hover:bg-[#2c2c2c] text-[#888] hover:text-white rounded transition cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleWebShare}
              title="Share Web App"
              className="p-1 hover:bg-[#2c2c2c] text-[#888] hover:text-white rounded transition cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={toggleFullscreen}
              title="Toggle Fullscreen"
              className="p-1 hover:bg-[#2c2c2c] text-[#888] hover:text-white rounded transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Right: Encryption Info + Offline Badge + Workspace View Switcher */}
        <div className="flex items-center gap-2">
          {/* AES-256 Encrypted Badge */}
          <button
            onClick={() => setShowEncryptionModal(true)}
            className="flex items-center gap-1 text-[10px] font-mono bg-emerald-950/60 hover:bg-emerald-900/80 text-emerald-300 border border-emerald-700/60 px-2 py-0.5 rounded transition cursor-pointer shadow-sm"
            title="Click for Local Data Encryption Information"
          >
            <Lock className="w-3 h-3 text-emerald-400" />
            <span className="font-semibold">AES-256 Encrypted</span>
          </button>

          {isInstallable && (
            <button
              onClick={handleInstallPwa}
              className="bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] py-0.5 px-2 rounded font-medium transition flex items-center gap-1 shadow-sm cursor-pointer animate-pulse"
              title="Install Desktop PWA"
            >
              <Package className="w-3 h-3" />
              <span>Install App</span>
            </button>
          )}

          <span className="hidden md:flex text-[9px] bg-[#121212] items-center gap-1 text-[#888] font-bold px-1.5 py-0.5 rounded border border-[#333] uppercase font-mono">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Offline PWA
          </span>

          <div className="flex bg-[#222] p-0.5 rounded border border-[#333]">
            <button
              id="tab-workspace"
              onClick={() => setActiveTab('workspace')}
              className={`text-[11px] py-0.5 px-2 rounded font-medium transition flex items-center gap-1 cursor-pointer ${
                activeTab === 'workspace'
                  ? 'bg-[#0078d4] text-white shadow-sm'
                  : 'text-[#888] hover:text-white'
              }`}
            >
              <Computer className="w-3 h-3" />
              <span>Live Workspace</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. Office Ribbon Tabs */}
      <div className="flex items-center bg-[#1e1e1e] px-2 text-xs border-b border-[#383838]" id="ribbon-tab-bar">
        <button
          onClick={() => setRibbonTab('home')}
          className={`px-3 py-1 font-medium transition-all cursor-pointer border-b-2 ${
            ribbonTab === 'home'
              ? 'border-[#0078d4] text-white bg-[#2d2d2d]'
              : 'border-transparent text-[#aaa] hover:text-white hover:bg-[#282828]'
          }`}
        >
          Home
        </button>

        <button
          onClick={() => setRibbonTab('layout')}
          className={`px-3 py-1 font-medium transition-all cursor-pointer border-b-2 ${
            ribbonTab === 'layout'
              ? 'border-[#0078d4] text-white bg-[#2d2d2d]'
              : 'border-transparent text-[#aaa] hover:text-white hover:bg-[#282828]'
          }`}
        >
          Page Layout
        </button>

        <button
          onClick={() => setRibbonTab('presets')}
          className={`px-3 py-1 font-medium transition-all cursor-pointer border-b-2 ${
            ribbonTab === 'presets'
              ? 'border-[#0078d4] text-white bg-[#2d2d2d]'
              : 'border-transparent text-[#aaa] hover:text-white hover:bg-[#282828]'
          }`}
        >
          Photo Presets
        </button>

        <button
          onClick={() => setRibbonTab('export')}
          className={`px-3 py-1 font-medium transition-all cursor-pointer border-b-2 ${
            ribbonTab === 'export'
              ? 'border-[#0078d4] text-white bg-[#2d2d2d]'
              : 'border-transparent text-[#aaa] hover:text-white hover:bg-[#282828]'
          }`}
        >
          Export & Print
        </button>

        <button
          onClick={() => setRibbonTab('view')}
          className={`px-3 py-1 font-medium transition-all cursor-pointer border-b-2 ${
            ribbonTab === 'view'
              ? 'border-[#0078d4] text-white bg-[#2d2d2d]'
              : 'border-transparent text-[#aaa] hover:text-white hover:bg-[#282828]'
          }`}
        >
          View & Tools
        </button>
      </div>

      {/* 3. Office Ribbon Command Toolbar Body */}
      <div className="bg-[#2d2d2d] px-3 py-1.5 flex items-center gap-3 overflow-x-auto min-h-[58px]" id="ribbon-command-body">
        
        {/* TAB 1: HOME */}
        {ribbonTab === 'home' && (
          <>
            {/* Group: Smart Actions */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onSmartFill}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold py-1 px-2.5 rounded transition flex items-center gap-1 cursor-pointer shadow-sm"
                  title="Auto-repeat uploaded photo across all slots"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Smart Fill ({totalBoxesNeeded})</span>
                </button>

                <button
                  onClick={onClearAll}
                  className="bg-[#2d2d2d] hover:bg-rose-900/60 border border-[#444] text-rose-300 text-[11px] font-medium py-1 px-2 rounded transition flex items-center gap-1 cursor-pointer"
                  title="Clear all photo slots"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Actions</span>
            </div>

            {/* Group: Grid Configuration */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-2 text-xs">
                <div className="flex items-center gap-1 bg-[#141414] px-2 py-0.5 rounded border border-[#333]">
                  <span className="text-[10px] text-[#888]">Rows:</span>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={config.rows}
                    onChange={(e) => onConfigChange({ rows: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="w-10 bg-[#222] border border-[#444] rounded text-center text-xs text-white font-mono py-0.5 focus:outline-none focus:border-[#0078d4]"
                  />
                </div>

                <div className="flex items-center gap-1 bg-[#141414] px-2 py-0.5 rounded border border-[#333]">
                  <span className="text-[10px] text-[#888]">Cols:</span>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={config.columns}
                    onChange={(e) => onConfigChange({ columns: Math.max(1, parseInt(e.target.value) || 1) })}
                    className="w-10 bg-[#222] border border-[#444] rounded text-center text-xs text-white font-mono py-0.5 focus:outline-none focus:border-[#0078d4]"
                  />
                </div>

                <span className="text-[11px] font-mono text-[#aaa]">Total: <strong className="text-white">{totalBoxesNeeded}</strong> slots</span>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Grid Setup</span>
            </div>

            {/* Group: Canvas Zoom */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full" id="workspace-zoom-group">
              <div className="flex items-center gap-1 bg-[#141414] p-0.5 rounded border border-[#333]">
                <span className="text-[10px] text-[#888] px-1">Zoom:</span>
                {(['fit-width', '50', '75', '100'] as const).map((z) => (
                  <button
                    key={z}
                    onClick={() => setZoomMode(z)}
                    className={`px-1.5 py-0.5 text-[10px] font-mono rounded transition cursor-pointer ${
                      zoomMode === z
                        ? 'bg-[#0078d4] text-white font-bold'
                        : 'text-[#aaa] hover:text-white'
                    }`}
                  >
                    {z === 'fit-width' ? 'Fit' : `${z}%`}
                  </button>
                ))}
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Zoom</span>
            </div>

            {/* Group: Metric System Units */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full" id="metric-system-toggle">
              <div className="flex bg-[#141414] p-0.5 rounded border border-[#333]">
                <button
                  onClick={() => setRulerUnit('mm')}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded transition cursor-pointer ${
                    rulerUnit === 'mm' ? 'bg-[#0078d4] text-white font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  mm
                </button>
                <button
                  onClick={() => setRulerUnit('in')}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded transition cursor-pointer ${
                    rulerUnit === 'in' ? 'bg-[#0078d4] text-white font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  inches
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Units</span>
            </div>

            {/* Group: Quick Export */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={onExportPdf}
                  className="bg-[#0078d4] hover:bg-[#106ebe] text-white text-[11px] font-semibold py-1 px-2.5 rounded transition flex items-center gap-1 cursor-pointer shadow-sm"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Export PDF</span>
                </button>
                <button
                  onClick={onPrint}
                  className="bg-[#2a2a2a] hover:bg-[#383838] border border-[#444] text-white text-[11px] font-medium py-1 px-2.5 rounded transition flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#aaa]" />
                  <span>Print</span>
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Output</span>
            </div>
          </>
        )}

        {/* TAB 2: PAGE LAYOUT */}
        {ribbonTab === 'layout' && (
          <>
            {/* Paper Size */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-[#aaa] font-medium">Paper:</span>
                <select
                  value={config.pageSizeId}
                  onChange={(e) => onConfigChange({ pageSizeId: e.target.value })}
                  className="bg-[#141414] border border-[#383838] hover:border-[#555] rounded py-1 px-2 text-xs text-white focus:outline-none focus:border-[#0078d4] cursor-pointer"
                >
                  {PAPER_SIZES.map((paper) => (
                    <option key={paper.id} value={paper.id}>
                      {paper.name} ({paper.widthMm}×{paper.heightMm}mm)
                    </option>
                  ))}
                </select>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Sheet Size</span>
            </div>

            {/* Orientation */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex bg-[#141414] p-0.5 rounded border border-[#333]">
                <button
                  onClick={() => onConfigChange({ orientation: 'portrait' })}
                  className={`px-2 py-0.5 text-[11px] rounded transition cursor-pointer font-medium ${
                    config.orientation === 'portrait'
                      ? 'bg-[#0078d4] text-white shadow-sm'
                      : 'text-[#aaa] hover:text-white'
                  }`}
                >
                  📄 Portrait
                </button>
                <button
                  onClick={() => onConfigChange({ orientation: 'landscape' })}
                  className={`px-2 py-0.5 text-[11px] rounded transition cursor-pointer font-medium ${
                    config.orientation === 'landscape'
                      ? 'bg-[#0078d4] text-white shadow-sm'
                      : 'text-[#aaa] hover:text-white'
                  }`}
                >
                  📑 Landscape
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Orientation</span>
            </div>

            {/* Margins & Spacing Sliders */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-3 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-[#aaa]">Margin:</span>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    value={config.marginMm}
                    onChange={(e) => onConfigChange({ marginMm: parseInt(e.target.value) })}
                    className="w-16 h-1 bg-[#282828] rounded appearance-none cursor-pointer accent-[#0078d4]"
                  />
                  <span className="font-mono text-[10px] text-[#0078d4] font-semibold w-8">{config.marginMm}mm</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-[#aaa]">Gap:</span>
                  <input
                    type="range"
                    min="0"
                    max="15"
                    value={config.spacingMm}
                    onChange={(e) => onConfigChange({ spacingMm: parseInt(e.target.value) })}
                    className="w-16 h-1 bg-[#282828] rounded appearance-none cursor-pointer accent-[#0078d4]"
                  />
                  <span className="font-mono text-[10px] text-[#0078d4] font-semibold w-8">{config.spacingMm}mm</span>
                </div>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Spacing & Margins</span>
            </div>

            {/* Vertical Flow */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex bg-[#141414] p-0.5 rounded border border-[#333]">
                <button
                  onClick={() => onConfigChange({ verticalAlign: 'top' })}
                  className={`px-2 py-0.5 text-[11px] rounded transition cursor-pointer font-medium ${
                    (config.verticalAlign || 'top') === 'top'
                      ? 'bg-[#0078d4] text-white shadow-sm'
                      : 'text-[#aaa] hover:text-white'
                  }`}
                >
                  Top Flow
                </button>
                <button
                  onClick={() => onConfigChange({ verticalAlign: 'center' })}
                  className={`px-2 py-0.5 text-[11px] rounded transition cursor-pointer font-medium ${
                    config.verticalAlign === 'center'
                      ? 'bg-[#0078d4] text-white shadow-sm'
                      : 'text-[#aaa] hover:text-white'
                  }`}
                >
                  Center Sheet
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Vertical Align</span>
            </div>
          </>
        )}

        {/* TAB 3: PHOTO PRESETS */}
        {ribbonTab === 'presets' && (
          <>
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="grid grid-rows-2 grid-flow-col gap-1 auto-cols-max overflow-x-auto py-0.5">
                {SIZE_PRESETS.map((preset) => {
                  const isSelected = config.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => {
                        onConfigChange({
                          presetId: preset.id,
                          customWidthMm: preset.widthMm || config.customWidthMm,
                          customHeightMm: preset.heightMm || config.customHeightMm,
                        });
                      }}
                      className={`py-0.5 px-2 rounded text-[10px] font-medium transition cursor-pointer whitespace-nowrap text-left ${
                        isSelected
                          ? 'bg-[#0078d4] text-white shadow-sm font-semibold'
                          : 'bg-[#141414] border border-[#333] text-[#aaa] hover:text-white hover:border-[#555]'
                      }`}
                    >
                      {preset.name}
                    </button>
                  );
                })}
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Standard Presets</span>
            </div>

            {config.presetId === 'custom' && (
              <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
                <div className="flex items-center gap-2 text-xs">
                  <div className="flex items-center gap-1 bg-[#141414] px-2 py-0.5 rounded border border-[#333]">
                    <span className="text-[10px] text-[#888]">Width:</span>
                    <input
                      type="number"
                      value={config.customWidthMm}
                      onChange={(e) => onConfigChange({ customWidthMm: parseFloat(e.target.value) || 35 })}
                      className="w-12 bg-[#222] border border-[#444] rounded text-center text-xs text-white font-mono py-0.5"
                    />
                    <span className="text-[10px] text-[#666]">mm</span>
                  </div>
                  <div className="flex items-center gap-1 bg-[#141414] px-2 py-0.5 rounded border border-[#333]">
                    <span className="text-[10px] text-[#888]">Height:</span>
                    <input
                      type="number"
                      value={config.customHeightMm}
                      onChange={(e) => onConfigChange({ customHeightMm: parseFloat(e.target.value) || 45 })}
                      className="w-12 bg-[#222] border border-[#444] rounded text-center text-xs text-white font-mono py-0.5"
                    />
                    <span className="text-[10px] text-[#666]">mm</span>
                  </div>
                </div>
                <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Custom Photo Dimension</span>
              </div>
            )}
          </>
        )}

        {/* TAB 4: EXPORT & PRINT */}
        {ribbonTab === 'export' && (
          <div className="flex items-center gap-3 w-full" id="bottom-export-panel">
            {/* Primary Vector PDF Export */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-2">
                <button
                  id="btn-export-pdf"
                  onClick={onExportPdf}
                  className="bg-[#0078d4] hover:bg-[#106ebe] text-white text-[11px] font-semibold py-1 px-3 rounded transition flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Save Vector PDF</span>
                </button>
                <button
                  id="btn-print-direct"
                  onClick={onPrint}
                  className="bg-[#2a2a2a] hover:bg-[#383838] border border-[#444] text-white text-[11px] font-semibold py-1 px-3 rounded transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-[#aaa]" />
                  <span>Print Blueprint</span>
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">High Precision Export</span>
            </div>

            {/* Image Exports */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-2">
                <button
                  id="btn-export-png"
                  onClick={() => onExportImage('png')}
                  className="bg-[#242424] hover:bg-[#333] border border-[#383838] text-[#ccc] hover:text-white text-[11px] py-1 px-2.5 rounded transition flex items-center gap-1 cursor-pointer"
                >
                  <Image className="w-3.5 h-3.5 text-[#777]" />
                  <span>Save PNG</span>
                </button>
                <button
                  id="btn-export-jpg"
                  onClick={() => onExportImage('jpeg')}
                  className="bg-[#242424] hover:bg-[#333] border border-[#383838] text-[#ccc] hover:text-white text-[11px] py-1 px-2.5 rounded transition flex items-center gap-1 cursor-pointer"
                >
                  <Image className="w-3.5 h-3.5 text-[#777]" />
                  <span>Save JPG</span>
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Raster Formats</span>
            </div>
          </div>
        )}

        {/* TAB 5: VIEW & TOOLS */}
        {ribbonTab === 'view' && (
          <div className="flex items-center gap-3 w-full" id="canvas-hud-toolbar">
            {/* How to Use Modal Trigger */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <button
                id="btn-how-to-use"
                onClick={() => setShowHowToUseModal(true)}
                className="flex items-center gap-1 px-2.5 py-1 bg-[#242424] hover:bg-[#333] border border-[#383838] hover:border-[#0078d4] text-[#ccc] hover:text-white rounded text-[11px] transition cursor-pointer font-medium"
              >
                <HelpCircle className="w-3.5 h-3.5 text-[#0078d4]" />
                <span className="font-semibold text-white">How to Use</span>
              </button>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Guide</span>
            </div>

            {/* Zoom Controls */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-1 bg-[#141414] p-0.5 rounded border border-[#333]">
                <span className="text-[10px] text-[#888] px-1">Zoom:</span>
                {(['fit-width', '50', '75', '100'] as const).map((z) => (
                  <button
                    key={z}
                    onClick={() => setZoomMode(z)}
                    className={`px-1.5 py-0.5 text-[10px] font-mono rounded transition cursor-pointer ${
                      zoomMode === z
                        ? 'bg-[#0078d4] text-white font-bold'
                        : 'text-[#aaa] hover:text-white'
                    }`}
                  >
                    {z === 'fit-width' ? 'Fit Width' : `${z}%`}
                  </button>
                ))}
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Canvas Zoom</span>
            </div>

            {/* Ruler Metric System */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex bg-[#141414] p-0.5 rounded border border-[#333]">
                <button
                  onClick={() => setRulerUnit('mm')}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded transition cursor-pointer ${
                    rulerUnit === 'mm' ? 'bg-[#0078d4] text-white font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  mm
                </button>
                <button
                  onClick={() => setRulerUnit('in')}
                  className={`px-2 py-0.5 text-[10px] font-mono rounded transition cursor-pointer ${
                    rulerUnit === 'in' ? 'bg-[#0078d4] text-white font-bold' : 'text-[#888] hover:text-white'
                  }`}
                >
                  inches
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Ruler Units</span>
            </div>

            {/* Grid & Dimension Visual Toggles */}
            <div className="flex flex-col items-center justify-between border-r border-[#333] pr-3 h-full">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => onConfigChange({ showGridLines: !config.showGridLines })}
                  className={`px-2 py-1 text-[10px] font-medium rounded transition flex items-center gap-1 cursor-pointer ${
                    config.showGridLines
                      ? 'bg-[#0078d4] text-white'
                      : 'bg-[#141414] border border-[#333] text-[#aaa]'
                  }`}
                >
                  <Grid className="w-3 h-3" />
                  <span>Grid Lines</span>
                </button>

                <button
                  onClick={() => onConfigChange({ showDimensionLabels: !config.showDimensionLabels })}
                  className={`px-2 py-1 text-[10px] font-medium rounded transition flex items-center gap-1 cursor-pointer ${
                    config.showDimensionLabels
                      ? 'bg-[#0078d4] text-white'
                      : 'bg-[#141414] border border-[#333] text-[#aaa]'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  <span>Dimension Labels</span>
                </button>
              </div>
              <span className="text-[9px] text-[#777] font-semibold uppercase tracking-wider mt-1">Visual Helpers</span>
            </div>
          </div>
        )}

      </div>

      {/* Encryption Information Dialog */}
      {showEncryptionModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-[#1e1e1e] border border-[#333] rounded-xl max-w-md w-full p-5 shadow-2xl text-left relative text-xs">
            <button
              onClick={() => setShowEncryptionModal(false)}
              className="absolute top-3 right-3 text-[#888] hover:text-white p-1 rounded hover:bg-[#2c2c2c] transition"
            >
              ✕
            </button>

            <div className="flex items-center gap-2.5 mb-3 border-b border-[#333] pb-3">
              <div className="p-2 rounded-lg bg-emerald-950/80 border border-emerald-700/60 text-emerald-400">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  Client-Side Data Encryption
                  <span className="text-[10px] bg-emerald-900/60 text-emerald-300 px-1.5 py-0.2 rounded font-mono">ACTIVE</span>
                </h3>
                <p className="text-[11px] text-[#aaa]">100% Zero-Knowledge Local Storage Security</p>
              </div>
            </div>

            <div className="space-y-3 text-[#ccc] leading-relaxed">
              <p>
                All your photo layouts, uploaded images, and project configurations are automatically encrypted before being written to your device&apos;s IndexedDB local database.
              </p>

              <div className="bg-[#141414] border border-[#2d2d2d] rounded-lg p-3 space-y-2 font-mono text-[11px]">
                <div className="flex justify-between items-center border-b border-[#222] pb-1.5">
                  <span className="text-[#888]">Cipher Standard:</span>
                  <span className="text-emerald-400 font-bold">AES-256-GCM</span>
                </div>
                <div className="flex justify-between items-center border-b border-[#222] pb-1.5">
                  <span className="text-[#888]">Key Length:</span>
                  <span className="text-white">256-bit Hardware-Bound</span>
                </div>
                <div className="flex justify-between items-center border-b border-[#222] pb-1.5">
                  <span className="text-[#888]">Key Management:</span>
                  <span className="text-white">Web Crypto API (Non-Extractable)</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-[#888]">Transmission:</span>
                  <span className="text-emerald-400">0% Cloud Transmission (Local Only)</span>
                </div>
              </div>

              <div className="bg-emerald-950/30 border border-emerald-900/50 rounded-lg p-2.5 flex items-start gap-2">
                <Lock className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <p className="text-[10px] text-emerald-200">
                  Your data never leaves your browser sandbox. No server or third party can inspect or access your personal photo blueprints.
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#333] flex justify-end">
              <button
                onClick={() => setShowEncryptionModal(false)}
                className="bg-[#0078d4] hover:bg-[#106ebe] text-white font-medium py-1.5 px-4 rounded text-xs transition cursor-pointer"
              >
                Close Security Info
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
