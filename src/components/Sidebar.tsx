import React from 'react';
import { 
  Layout, 
  Settings, 
  Sparkles, 
  Trash2, 
  Printer, 
  Download, 
  FileText, 
  Image, 
  ChevronRight, 
  AlertTriangle,
  Grid,
  Maximize2
} from 'lucide-react';
import { LayoutConfig, SIZE_PRESETS, BoxSizePreset, PAPER_SIZES } from '../types';

interface SidebarProps {
  config: LayoutConfig;
  onConfigChange: (newConfig: Partial<LayoutConfig>) => void;
  onSmartFill: () => void;
  onClearAll: () => void;
  onExportPdf: () => void;
  onExportImage: (format: 'png' | 'jpeg') => void;
  onPrint: () => void;
  activeTab: 'workspace' | 'native-code';
  setActiveTab: (tab: 'workspace' | 'native-code') => void;
  hasLoadedPhotos: boolean;
  totalBoxesNeeded: number;
  recentLayouts: LayoutConfig[];
}

export default function Sidebar({
  config,
  onConfigChange,
  onSmartFill,
  onClearAll,
  onExportPdf,
  onExportImage,
  onPrint,
  activeTab,
  setActiveTab,
  hasLoadedPhotos,
  totalBoxesNeeded,
  recentLayouts,
}: SidebarProps) {

  const [hasSavedPreferences, setHasSavedPreferences] = React.useState<boolean>(() => {
    try {
      return !!localStorage.getItem('kb_layout_standard_profile');
    } catch {
      return false;
    }
  });

  const handleSaveUserPreferences = () => {
    try {
      localStorage.setItem('kb_layout_standard_profile', JSON.stringify(config));
      setHasSavedPreferences(true);
      alert('💾 Saved current layout options under your Favorite profile in this browser!');
    } catch (err) {
      console.error('Failed to save preferences to localStorage:', err);
    }
  };

  const handleLoadUserPreferences = () => {
    try {
      const stored = localStorage.getItem('kb_layout_standard_profile');
      if (stored) {
        const parsed = JSON.parse(stored);
        onConfigChange(parsed);
        alert('📥 Restored your Favorite layout options successfully!');
      } else {
        alert('⚠️ No saved Favorite profile found.');
      }
    } catch (err) {
      console.error('Failed to load preferences from localStorage:', err);
    }
  };

  const DEFAULT_CONFIG_VALUES: LayoutConfig = {
    pageSizeId: 'A4',
    customPageWidthMm: 210,
    customPageHeightMm: 297,
    orientation: 'portrait',
    rows: 4,
    columns: 2,
    marginMm: 0,
    spacingMm: 0.5,
    presetId: 'autofit',
    customWidthMm: 35,
    customHeightMm: 45,
    showGridLines: true,
    showDimensionLabels: true,
  };

  const handleResetToSystemDefaults = () => {
    if (window.confirm('Reset all layout options to original system defaults (A4 Portrait, 4 Columns, 2 Rows)?')) {
      onConfigChange(DEFAULT_CONFIG_VALUES);
      alert('🔄 Reverted layout settings back to system defaults.');
    }
  };
  
  const handlePresetSelect = (presetId: string) => {
    const selected = SIZE_PRESETS.find(p => p.id === presetId);
    if (selected) {
      if (selected.id === 'custom') {
        onConfigChange({ presetId, customWidthMm: 35, customHeightMm: 45 });
      } else {
        onConfigChange({ presetId });
      }
    }
  };

  // Dimensions of layout
  const currentPreset = SIZE_PRESETS.find(p => p.id === config.presetId);
  const isCustom = config.presetId === 'custom';

  return (
    <div className="w-80 bg-[#181818] border-r border-[#333] flex flex-col h-full text-[#e0e0e0] font-sans" id="control-sidebar">
      {/* Top Header Row */}
      <div className="p-4 border-b border-[#333] bg-[#1e1e1e]" id="sidebar-header">
        <div className="flex items-center gap-2 mb-1" id="brand-container">
          <div className="p-1.5 bg-[#3584e4] rounded-md text-white font-bold" id="brand-logo">
            <Layout className="w-5 h-5" />
          </div>
          <h1 className="text-sm font-bold text-white tracking-tight leading-none" id="brand-name">
            KB Photo Layout Maker
          </h1>
        </div>
        <p className="text-[10px] text-[#888] font-mono text-left" id="brand-sub">Offline Page Blueprint Generator</p>
      </div>

      {/* Tabs */}
      <div className="bg-[#121212] text-xs border-b border-[#333]" id="tabs-container">
        <button
          id="tab-workspace"
          onClick={() => setActiveTab('workspace')}
          className="w-full py-2.5 px-4 text-left border-b-2 border-[#3584e4] text-white font-medium bg-[#181818]/60 flex items-center gap-2 cursor-pointer"
        >
          <span>🎛️ Workspace Layout Tool</span>
        </button>
      </div>

      {activeTab === 'workspace' ? (
        <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-slate-800" id="config-panel">
          
          {/* Section: Page Spec */}
          <div className="bg-[#242424] p-4 rounded-xl border border-[#333] flex flex-col gap-3 shadow-sm text-left animate-fade-in" id="sec-page-spec">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#888] uppercase tracking-widest pb-1 border-b border-[#333]" id="hdr-page-alignment">
              <Settings className="w-3.5 h-3.5 text-[#3584e4]" />
              <span>1. Page & Alignment</span>
            </div>

            {/* Paper Size selector */}
            <div className="space-y-1 text-left" id="field-page-size">
              <label className="text-[10px] text-[#aaa] font-medium block uppercase tracking-wider">Paper Size</label>
              <select
                id="select-page-size"
                value={config.pageSizeId}
                onChange={(e) => onConfigChange({ pageSizeId: e.target.value })}
                className="w-full bg-[#1f1f1f] border border-[#383838] hover:border-[#555] rounded py-1 px-2.5 text-xs text-white focus:outline-none focus:border-[#3584e4] cursor-pointer font-sans transition-all"
              >
                {PAPER_SIZES.map((paper) => (
                  <option key={paper.id} value={paper.id}>
                    {paper.name}
                  </option>
                ))}
              </select>
            </div>

            {config.pageSizeId === 'Custom' && (
              <div className="grid grid-cols-2 gap-2 bg-[#1a1a1a] p-2 rounded border border-[#333]" id="custom-page-size-inputs">
                <div className="space-y-1 text-left" id="field-custom-page-w">
                  <label className="text-[10px] text-[#aaa] font-medium uppercase tracking-wide">Width (mm)</label>
                  <input
                    id="input-custom-page-w"
                    type="number"
                    min="50"
                    max="500"
                    value={config.customPageWidthMm}
                    onChange={(e) => onConfigChange({ customPageWidthMm: Math.max(50, parseFloat(e.target.value) || 210) })}
                    className="w-full bg-[#242424] border border-[#383838] focus:border-[#3584e4] rounded p-1 text-xs text-white font-mono text-center focus:outline-none"
                  />
                </div>
                <div className="space-y-1 text-left" id="field-custom-page-h">
                  <label className="text-[10px] text-[#aaa] font-medium uppercase tracking-wide">Height (mm)</label>
                  <input
                    id="input-custom-page-h"
                    type="number"
                    min="50"
                    max="500"
                    value={config.customPageHeightMm}
                    onChange={(e) => onConfigChange({ customPageHeightMm: Math.max(50, parseFloat(e.target.value) || 297) })}
                    className="w-full bg-[#242424] border border-[#383838] focus:border-[#3584e4] rounded p-1 text-xs text-white font-mono text-center focus:outline-none"
                  />
                </div>
              </div>
            )}

            {/* Page Orientation */}
            <div className="space-y-1" id="field-orientation">
              <label className="text-[10px] text-[#aaa] font-medium block text-left uppercase tracking-wider">Page Orientation</label>
              <div className="grid grid-cols-2 gap-1.5" id="orientation-toggle-group">
                <button
                  id="btn-portrait"
                  type="button"
                  onClick={() => onConfigChange({ orientation: 'portrait' })}
                  className={`py-1.5 px-2 text-[11px] rounded transition-all cursor-pointer font-medium flex items-center justify-center gap-1 ${
                    config.orientation === 'portrait'
                      ? 'bg-[#3584e4] border border-[#3584e4] text-white shadow-sm'
                      : 'bg-[#222] border border-[#383838] text-[#aaa] hover:border-[#555] hover:text-white'
                  }`}
                >
                  <span>📄 Portrait</span>
                </button>
                <button
                  id="btn-landscape"
                  type="button"
                  onClick={() => onConfigChange({ orientation: 'landscape' })}
                  className={`py-1.5 px-2 text-[11px] rounded transition-all cursor-pointer font-medium flex items-center justify-center gap-1 ${
                    config.orientation === 'landscape'
                      ? 'bg-[#3584e4] border border-[#3584e4] text-white shadow-sm'
                      : 'bg-[#222] border border-[#383838] text-[#aaa] hover:border-[#555] hover:text-white'
                  }`}
                >
                  <span>📑 Landscape</span>
                </button>
              </div>
            </div>

            {/* Vertical Flow / Alignment Toggle */}
            <div className="space-y-1" id="field-vertical-align">
              <label className="text-[10px] text-[#aaa] font-medium block text-left uppercase tracking-wider">Vertical Flow / Start</label>
              <div className="grid grid-cols-2 gap-1.5" id="valign-toggle-group">
                <button
                  id="btn-align-top"
                  type="button"
                  onClick={() => onConfigChange({ verticalAlign: 'top' })}
                  className={`py-1.5 px-2 text-[11px] rounded transition-all cursor-pointer font-medium flex items-center justify-center gap-1 ${
                    (config.verticalAlign || 'top') === 'top'
                      ? 'bg-[#3584e4] border border-[#3584e4] text-white shadow-sm'
                      : 'bg-[#222] border border-[#383838] text-[#aaa] hover:border-[#555] hover:text-white'
                  }`}
                  title="Start layout from top of sheet (1mm)"
                >
                  <span>⬇️ Top (1mm)</span>
                </button>
                <button
                  id="btn-align-center"
                  type="button"
                  onClick={() => onConfigChange({ verticalAlign: 'center' })}
                  className={`py-1.5 px-2 text-[11px] rounded transition-all cursor-pointer font-medium flex items-center justify-center gap-1 ${
                    config.verticalAlign === 'center'
                      ? 'bg-[#3584e4] border border-[#3584e4] text-white shadow-sm'
                      : 'bg-[#222] border border-[#383838] text-[#aaa] hover:border-[#555] hover:text-white'
                  }`}
                  title="Center layout vertically on sheet"
                >
                  <span>↕️ Center</span>
                </button>
              </div>
            </div>

            {/* Page Margin slider */}
            <div className="space-y-1" id="field-margins">
              <div className="flex justify-between text-[10px] font-medium tracking-wider text-[#aaa]" id="margins-lbl">
                <span>MARGINS</span>
                <span className="font-mono text-[#3584e4] font-semibold">{config.marginMm} mm</span>
              </div>
              <input
                id="range-margins"
                type="range"
                min="0"
                max="40"
                step="1"
                value={config.marginMm}
                onChange={(e) => onConfigChange({ marginMm: parseInt(e.target.value) })}
                className="w-full h-1 bg-[#282828] rounded appearance-none cursor-pointer accent-[#3584e4]"
              />
            </div>

            {/* Grid spacing slider */}
            <div className="space-y-1" id="field-spacing">
              <div className="flex justify-between text-[10px] font-medium tracking-wider text-[#aaa]" id="spacing-lbl">
                <span>BOX SPACING / GAPS</span>
                <span className="font-mono text-[#3584e4] font-semibold">{config.spacingMm} mm</span>
              </div>
              <input
                id="range-spacing"
                type="range"
                min="0"
                max="25"
                step="0.5"
                value={config.spacingMm}
                onChange={(e) => onConfigChange({ spacingMm: parseFloat(e.target.value) })}
                className="w-full h-1 bg-[#1a1a1a] rounded appearance-none cursor-pointer accent-[#3584e4]"
              />
            </div>
          </div>

          {/* Section: Matrix grid */}
          <div className="bg-[#242424] p-4 rounded-xl border border-[#333] flex flex-col gap-3 shadow-sm text-left animate-fade-in" id="sec-grid-matrix">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#888] uppercase tracking-widest pb-1 border-b border-[#333]" id="hdr-matrix">
              <Grid className="w-3.5 h-3.5 text-[#3584e4]" />
              <span>2. Grid Matrix</span>
            </div>

            <div className="grid grid-cols-2 gap-3" id="grid-controls">
              <div className="space-y-1 text-left" id="field-columns">
                <label className="text-[10px] text-[#888]">Columns</label>
                <div className="flex items-center" id="col-spinner">
                  <button 
                    id="btn-col-dec"
                    type="button"
                    onClick={() => onConfigChange({ columns: Math.max(1, config.columns - 1) })}
                    className="w-8 h-8 rounded-l bg-[#1a1a1a] border-y border-l border-[#333] font-bold hover:bg-[#2d2d2d] transition text-[#888] hover:text-white cursor-pointer"
                  >
                    -
                  </button>
                  <div className="w-10 h-8 flex items-center justify-center bg-[#1a1a1a] border border-[#333] font-mono text-xs font-semibold text-white">
                    {config.columns}
                  </div>
                  <button 
                    id="btn-col-inc"
                    type="button"
                    onClick={() => onConfigChange({ columns: Math.min(12, config.columns + 1) })}
                    className="w-8 h-8 rounded-r bg-[#1a1a1a] border-y border-r border-[#333] font-bold hover:bg-[#2d2d2d] transition text-[#888] hover:text-white cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="space-y-1 text-left" id="field-rows">
                <label className="text-[10px] text-[#888]">Rows</label>
                <div className="flex items-center" id="row-spinner">
                  <button 
                    id="btn-row-dec"
                    type="button"
                    onClick={() => onConfigChange({ rows: Math.max(1, config.rows - 1) })}
                    className="w-8 h-8 rounded-l bg-[#1a1a1a] border-y border-l border-[#333] font-bold hover:bg-[#2d2d2d] transition text-[#888] hover:text-white cursor-pointer"
                  >
                    -
                  </button>
                  <div className="w-10 h-8 flex items-center justify-center bg-[#1a1a1a] border border-[#333] font-mono text-xs font-semibold text-white">
                    {config.rows}
                  </div>
                  <button 
                    id="btn-row-inc"
                    type="button"
                    onClick={() => onConfigChange({ rows: Math.min(14, config.rows + 1) })}
                    className="w-8 h-8 rounded-r bg-[#1a1a1a] border-y border-r border-[#333] font-bold hover:bg-[#2d2d2d] transition text-[#888] hover:text-white cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#888] text-left bg-[#1a1a1a] p-2 rounded border border-[#333]" id="label-count-total">
              💡 This matrix yields <strong className="text-[#3584e4] text-xs">{totalBoxesNeeded}</strong> photo boxes centered on the page.
            </p>
          </div>

          {/* Section: Size preset */}
          <div className="bg-[#242424] p-4 rounded-xl border border-[#333] flex flex-col gap-3 shadow-sm text-left animate-fade-in" id="sec-size-presets">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#888] uppercase tracking-widest pb-1 border-b border-[#333]" id="hdr-size">
              <Maximize2 className="w-3.5 h-3.5 text-[#3584e4]" />
              <span>3. Photo Box Size</span>
            </div>

            <div className="space-y-1 text-left" id="field-preset-selector">
              <label className="text-[10px] text-[#888] block uppercase tracking-wider">Preset Spec</label>
              <select
                id="select-preset"
                value={config.presetId}
                onChange={(e) => handlePresetSelect(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-[#333] hover:border-[#444] rounded-md py-1.5 px-3 text-xs text-white focus:outline-none focus:border-[#3584e4] cursor-pointer"
              >
                {SIZE_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>

            {isCustom && (
              <div className="grid grid-cols-2 gap-3 bg-[#1a1a1a] p-2.5 rounded border border-[#333]" id="custom-size-inputs">
                <div className="space-y-1 text-left" id="field-custom-w">
                  <label className="text-[10px] text-[#888] font-medium uppercase tracking-wide">Width (mm)</label>
                  <input
                    id="input-custom-w"
                    type="number"
                    min="5"
                    max="200"
                    value={config.customWidthMm}
                    onChange={(e) => onConfigChange({ customWidthMm: Math.max(5, parseFloat(e.target.value) || 35) })}
                    className="w-full bg-[#242424] border border-[#333] rounded p-1 text-xs text-white font-mono text-center"
                  />
                </div>
                <div className="space-y-1 text-left" id="field-custom-h">
                  <label className="text-[10px] text-[#888] font-medium uppercase tracking-wide">Height (mm)</label>
                  <input
                    id="input-custom-h"
                    type="number"
                    min="5"
                    max="250"
                    value={config.customHeightMm}
                    onChange={(e) => onConfigChange({ customHeightMm: Math.max(5, parseFloat(e.target.value) || 45) })}
                    className="w-full bg-[#242424] border border-[#333] rounded p-1 text-xs text-white font-mono text-center"
                  />
                </div>
              </div>
            )}

            {/* Formatting details checkboxes */}
            <div className="space-y-2 bg-[#1a1a1a] p-2 rounded text-left border border-[#333]" id="options-checks">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#888] hover:text-white" id="checkbox-container-gridlines">
                <input
                  id="checkbox-gridlines"
                  type="checkbox"
                  checked={config.showGridLines}
                  onChange={(e) => onConfigChange({ showGridLines: e.target.checked })}
                  className="rounded bg-[#242424] border-[#333] text-[#3584e4] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                <span>Draw photo guidelines</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-[#888] hover:text-white" id="checkbox-container-dims">
                <input
                  id="checkbox-dims"
                  type="checkbox"
                  checked={config.showDimensionLabels}
                  onChange={(e) => onConfigChange({ showDimensionLabels: e.target.checked })}
                  className="rounded bg-[#242424] border-[#333] text-[#3584e4] focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
                <span>Draw height / width rulers</span>
              </label>
            </div>
          </div>

          {/* Section: Saved Preferences (Browser Storage) */}
          <div className="bg-[#242424] p-4 rounded-xl border border-[#333] flex flex-col gap-3 shadow-sm text-left animate-fade-in" id="sec-browser-settings">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#888] uppercase tracking-widest pb-1 border-b border-[#333]" id="hdr-browser-settings">
              <span className="text-xs">💾</span>
              <span>3b. Saved Layout Preferences</span>
            </div>

            <p className="text-[11px] text-[#888] leading-relaxed" id="browser-desc">
              Your last choice is updated dynamically. Choose options below to pin a profile as standard startup default!
            </p>

            <div className="space-y-1.5" id="browser-actions-group">
              <button
                id="btn-save-pref"
                type="button"
                onClick={handleSaveUserPreferences}
                className="w-full bg-[#3584e4]/15 hover:bg-[#3584e4]/25 border border-[#3584e4]/40 text-white text-xs py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 cursor-pointer font-semibold"
              >
                🔒 Pin Selected Choices as Favorite Profile
              </button>

              <div className="grid grid-cols-2 gap-2" id="pref-grid-btns">
                <button
                  id="btn-load-pref"
                  type="button"
                  onClick={handleLoadUserPreferences}
                  className="w-full bg-[#1e1e1e] hover:bg-[#2d2d2d] border border-[#333] text-[#e0e0e0] text-[11px] py-1.5 px-2 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                  disabled={!hasSavedPreferences}
                >
                  📥 Load Favorite
                </button>
                <button
                  id="btn-reset-pref"
                  type="button"
                  onClick={handleResetToSystemDefaults}
                  className="w-full bg-[#1e1e1e] hover:bg-[#2d2d2d] border border-[#333] text-red-400 text-[11px] py-1.5 px-2 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                >
                  🔄 Reset Defaults
                </button>
              </div>
            </div>

            {hasSavedPreferences && (
              <div className="text-[10px] text-emerald-400 bg-emerald-500/5 p-1.5 rounded border border-emerald-500/10 text-center font-mono" id="pref-indicator">
                ✓ Personalized Favorite profile pinned
              </div>
            )}
          </div>

          {/* Section: Recently Used Layouts */}
          {recentLayouts && recentLayouts.length > 0 && (
            <div className="bg-[#242424] p-4 rounded-xl border border-[#333] flex flex-col gap-2.5 shadow-sm text-left animate-fade-in" id="sec-recent-layouts">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#888] uppercase tracking-widest pb-1 border-b border-[#333]">
                <Layout className="w-3.5 h-3.5 text-[#3584e4]" />
                <span>Recently Used Layouts</span>
              </div>
              <div className="space-y-1.5" id="recent-layout-items-list">
                {recentLayouts.map((item, index) => {
                  const itemPaper = PAPER_SIZES.find(p => p.id === item.pageSizeId) || PAPER_SIZES[0];
                  const itemPreset = SIZE_PRESETS.find(p => p.id === item.presetId);
                  return (
                    <button
                      key={`recent-${index}`}
                      type="button"
                      onClick={() => {
                        onConfigChange(item);
                      }}
                      className="w-full text-left bg-[#1a1a1a] border border-[#333] p-2 rounded-lg hover:border-[#3584e4] transition text-[11px] leading-tight flex items-center justify-between cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <p className="font-semibold text-white">{itemPaper.name}</p>
                        <p className="text-[10px] text-[#888]">
                          {item.columns}×{item.rows} Matrix • {item.spacingMm}mm gap • {itemPreset?.name.split(' ')[0]}
                        </p>
                      </div>
                      <ChevronRight className="w-3 h-3 text-[#555] shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Section: Helpers */}
          <div className="bg-[#242424] p-4 rounded-xl border border-[#333] flex flex-col gap-2.5 shadow-sm text-left animate-fade-in" id="sec-smart-helpers">
            <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#888] uppercase tracking-widest pb-1 border-b border-[#333]" id="hdr-helpers">
              <Sparkles className="w-3.5 h-3.5 text-[#3584e4]" />
              <span>4. Fast Layout Helpers</span>
            </div>

            <button
              id="btn-smart-fill"
              type="button"
              onClick={onSmartFill}
              className="w-full bg-[#3584e4] hover:bg-[#4a90e2] text-white text-xs font-bold py-2 px-3 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              🪄 Smart Fill Remaining Boxes
            </button>

            <button
              id="btn-clear-canvas"
              type="button"
              onClick={onClearAll}
              disabled={!hasLoadedPhotos}
              className="w-full bg-[#2d2d2d] hover:bg-[#3d3d3d] border border-[#444] text-[#888] disabled:opacity-40 disabled:hover:bg-[#2d2d2d] text-xs py-2 px-3 rounded-lg transition flex items-center justify-center gap-1.5 cursor-pointer disabled:cursor-not-allowed"
            >
              <Trash2 className="w-3.5 h-3.5" />
              🧹 Reset Grid / Empty Canvas
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 p-4 space-y-4 text-xs text-[#e0e0e0] overflow-y-auto text-left animate-fade-in" id="native-code-info">
          <div className="bg-[#242424] p-3 rounded-xl border border-[#333] space-y-2" id="linux-info-block">
            <h3 className="font-bold text-white text-sm">🐧 Offline Linux Native Companion</h3>
            <p className="leading-relaxed text-[#888]">
              Generate app packages for distributions including <strong>Ubuntu</strong>, <strong>Debian</strong>, and <strong>Linux Mint</strong>.
            </p>
            <p className="leading-relaxed text-[11px] text-[#888]">
              The companion leverages Python 3, PyQt6 graphics, Pillow processing, and native CUPS printing with no cloud internet requirements.
            </p>
          </div>

          <div className="bg-[#242424] p-4 rounded-xl border border-[#333] space-y-1.5" id="linux-install-steps">
            <h4 className="font-semibold text-white uppercase tracking-wider text-[10px]">Simple Deployment</h4>
            <ol className="list-decimal list-inside space-y-2 text-[11px] text-[#888] pl-1" id="list-steps">
              <li>Deploy the PyQt6 graphics library on your system:
                <code className="block mt-1 p-1 bg-[#1a1a1a] text-[#888] font-mono text-[10px] rounded border border-[#333]">
                  sudo apt install python3-pyqt6
                </code>
              </li>
              <li>Press the download icon to save your application:
                <span className="block text-[#3584e4] mt-1 font-semibold">"kb_photo_layout_maker.py"</span>
              </li>
              <li>Launch easily using standard launcher:
                <code className="block mt-1 p-1 bg-[#1a1a1a] text-[#888] font-mono text-[10px] rounded border border-[#333]">
                  python3 kb_photo_layout_maker.py
                </code>
              </li>
            </ol>
          </div>

          <div className="pt-2 animate-pulse-slow" id="compact-info-box">
            <p className="p-2.5 bg-amber-500/10 border border-amber-500/25 rounded-xl text-amber-300 text-[11px] leading-snug">
              ⚠️ Built-in Linux printers will index directly into the PyQt6 window via the system's active CUPS server!
            </p>
          </div>
        </div>
      )}

      {/* Persistent Export Panel at the Bottom */}
      <div className="p-2.5 border-t border-[#333] bg-[#1a1a1a] space-y-1.5 mt-auto shrink-0 z-10 animate-fade-in text-left" id="bottom-export-panel">
        <label className="text-[9px] font-bold text-[#888] uppercase tracking-wider block">
          5. Save & Print Outputs
        </label>

        <div className="grid grid-cols-2 gap-1.5" id="primary-export-grid">
          <button
            id="btn-export-pdf"
            type="button"
            onClick={onExportPdf}
            className="bg-[#3584e4] hover:bg-[#4a90e2] text-white text-[11px] font-semibold py-1.5 px-2 rounded transition flex items-center justify-center gap-1 cursor-pointer shadow-sm"
          >
            <FileText className="w-3 h-3 shrink-0" />
            <span>Save PDF</span>
          </button>

          <button
            id="btn-print-direct"
            type="button"
            onClick={onPrint}
            className="bg-[#2a2a2a] hover:bg-[#383838] border border-[#444] text-white text-[11px] font-semibold py-1.5 px-2 rounded transition flex items-center justify-center gap-1 cursor-pointer"
          >
            <Printer className="w-3 h-3 text-[#aaa] shrink-0" />
            <span>Print</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5" id="format-grid">
          <button
            id="btn-export-png"
            type="button"
            onClick={() => onExportImage('png')}
            className="bg-[#242424] hover:bg-[#333] border border-[#383838] text-[#ccc] hover:text-white text-[10px] py-1 px-1.5 rounded transition flex items-center justify-center gap-1 cursor-pointer"
          >
            <Image className="w-3 h-3 text-[#777]" />
            <span>Save PNG</span>
          </button>
          <button
            id="btn-export-jpg"
            type="button"
            onClick={() => onExportImage('jpeg')}
            className="bg-[#242424] hover:bg-[#333] border border-[#383838] text-[#ccc] hover:text-white text-[10px] py-1 px-1.5 rounded transition flex items-center justify-center gap-1 cursor-pointer"
          >
            <Image className="w-3 h-3 text-[#777]" />
            <span>Save JPG</span>
          </button>
        </div>
      </div>
    </div>
  );
}
