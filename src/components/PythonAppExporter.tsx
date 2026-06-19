import React, { useState } from 'react';
import { NATIVE_PYTHON_CODE } from './native_python_code';
import { 
  Terminal, 
  Copy, 
  Check, 
  Download, 
  FileCode, 
  Cpu, 
  BookOpen, 
  Tv 
} from 'lucide-react';

export default function PythonAppExporter() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(NATIVE_PYTHON_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([NATIVE_PYTHON_CODE], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kb_photo_layout_maker.py';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 bg-[#121212] p-6 overflow-y-auto space-y-6 text-[#e0e0e0] font-sans h-full text-left" id="python-exporter">
      
      {/* Exporter header block */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#333] pb-5" id="exporter-header">
        <div id="hdr-text">
          <div className="flex items-center gap-2 mb-1" id="native-banner-title">
            <span className="bg-[#3584e4]/10 text-[#3584e4] border border-[#3584e4]/20 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider font-mono">
              Debian/Ubuntu/Mint Ready
            </span>
            <span className="bg-[#1e1e1e] text-[#888] text-[10px] font-semibold px-2 py-0.5 rounded border border-[#333]">
              Pure Offline App
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2" id="exporter-title">
            <FileCode className="w-5 h-5 text-[#3584e4]" />
            PyQt6 Native Python Application Code
          </h2>
          <p className="text-xs text-[#888] mt-1.5 max-w-2xl leading-relaxed">
            Extract this pre-bundled script directly to run native desktop software. CUPS spool integration displays local printers, and native Qt painters handle high-resolution image rendering.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 animate-fade-in" id="exporter-top-actions">
          <button
            id="btn-copy-pycode"
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 bg-[#2d2d2d] hover:bg-[#3d3d3d] text-white text-xs py-2 px-3.5 rounded-lg border border-[#444] transition font-medium cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-[#888]" />
                Copy Code
              </>
            )}
          </button>

          <button
            id="btn-download-py"
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 bg-[#3584e4] hover:bg-[#4a90e2] text-white text-xs py-2 px-4 rounded-lg transition font-semibold cursor-pointer shadow-md"
          >
            <Download className="w-3.5 h-3.5" />
            Download Source Script
          </button>
        </div>
      </div>

      {/* Structured layout for installation steps */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="install-guide-grid">
        
        {/* Step-by-Step Instructions */}
        <div className="bg-[#242424] p-5 rounded-xl border border-[#333] space-y-4 shadow-sm" id="deploy-guide-panel">
          <h3 className="font-bold text-white text-sm flex items-center gap-2 pb-1 border-b border-[#333]" id="guide-sec-title">
            <BookOpen className="w-4 h-4 text-[#3584e4]" />
            Linux Environment Setup Guide
          </h3>

          <div className="space-y-4 text-xs" id="deploy-guide-steps">
            <div className="space-y-1.5" id="step1">
              <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 1 — Deploy System Libraries</span>
              <p className="text-[#888] leading-relaxed text-[11px]">
                Your distribution utilizes standard packages. Deploy the PyQt6 graphical container environment along with processing wrappers:
              </p>
              <div className="relative group p-2 bg-[#1a1a1a] text-[#aaa] font-mono text-[11px] rounded border border-[#333] flex items-center justify-between" id="cmd-deps-copy">
                <span>sudo apt install python3-pyqt6 python3-pil</span>
                <button
                  id="btn-cmd-copy"
                  onClick={() => navigator.clipboard.writeText("sudo apt install python3-pyqt6 python3-pil")}
                  className="text-[10px] text-[#3584e4] hover:text-[#4a90e2] transition-colors font-mono tracking-wider font-semibold"
                >
                  COPY
                </button>
              </div>
            </div>

            <div className="space-y-1.5" id="step2">
              <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 2 — Save Application File</span>
              <p className="text-[#888] leading-relaxed text-[11px]">
                Save the file as <strong className="text-white font-mono bg-[#1a1a1a] py-0.5 px-1.5 rounded border border-[#333]">kb_photo_layout_maker.py</strong> inside any convenient folder on your system.
              </p>
            </div>

            <div className="space-y-1.5" id="step3">
              <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 3 — Run the native app</span>
              <p className="text-[#888] leading-relaxed text-[11px]">
                Launch the application from your terminal directly. It operates completely sandbox-contained without making outbound web calls:
              </p>
              <code className="block mt-1 p-2 bg-[#1a1a1a] text-emerald-400 font-mono text-[11px] rounded border border-[#333]">
                python3 kb_photo_layout_maker.py
              </code>
            </div>
          </div>
        </div>

        {/* PyQt6 App Architecture Highlights */}
        <div className="bg-[#242424] p-5 rounded-xl border border-[#333] space-y-4 shadow-sm" id="tech-highlights-panel">
          <h3 className="font-bold text-white text-sm flex items-center gap-2 pb-1 border-b border-[#333]" id="tech-sec-title">
            <Cpu className="w-4 h-4 text-[#3584e4]" />
            PyQt6 Core Feature Layout
          </h3>

          <ul className="space-y-3 text-xs text-[#888]" id="tech-points-list">
            <li className="flex gap-2 text-left" id="point-1">
              <span className="text-[#3584e4] font-bold shrink-0">✦</span>
              <span>
                <strong className="text-white">Drag & Drop Contexts:</strong> Full file descriptor listener matches local pixel grids securely, extracting dropped path indices mapping to respective layout slots.
              </span>
            </li>
            <li className="flex gap-2 text-left" id="point-2">
              <span className="text-[#3584e4] font-bold shrink-0">✦</span>
              <span>
                <strong className="text-white">High DPI Vector Engine:</strong> Painter renders layouts onto 300 DPI canvas configurations, guaranteeing professional print outputs.
              </span>
            </li>
            <li className="flex gap-2 text-left" id="point-3">
              <span className="text-[#3584e4] font-bold shrink-0">✦</span>
              <span>
                <strong className="text-white">Direct CUPS Integration:</strong> Uses <code className="text-[#aaa] bg-[#1a1a1a] font-mono py-0.5 px-1 rounded text-[11px] border border-[#333]">QPrinter</code> and <code className="text-[#aaa] bg-[#1a1a1a] font-mono py-0.5 px-1 rounded text-[11px] border border-[#333]">QPrintDialog</code> bindings to hook natively into your local printer queues.
              </span>
            </li>
          </ul>
        </div>
      </div>

      {/* Source Code Inspector Terminal Block */}
      <div className="bg-[#181818] border border-[#333] rounded-xl overflow-hidden flex flex-col shadow-md" id="src-code-block">
        <div className="bg-[#1e1e1e] p-3 border-b border-[#333] flex items-center justify-between" id="terminal-topbar">
          <div className="flex items-center gap-2 font-mono text-xs text-[#888]" id="terminal-lbl">
            <Terminal className="w-4 h-4 text-[#3584e4]" />
            <span>kb_photo_layout_maker.py — Python Inspector</span>
          </div>
          <button
            id="btn-terminal-copy"
            onClick={handleCopy}
            className="text-[11px] text-[#e0e0e0] hover:text-white transition flex items-center gap-1.5 font-mono uppercase bg-[#2d2d2d] py-1 px-3 rounded-lg border border-[#444] hover:border-[#666] cursor-pointer"
          >
            {copied ? <span className="text-emerald-400">Copied!</span> : <span>Copy Source</span>}
          </button>
        </div>

        <pre 
          id="terminal-code-body"
          className="p-5 overflow-auto font-mono text-xs text-slate-300 bg-[#121212] max-h-[480px] leading-relaxed scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-slate-950"
        >
          {NATIVE_PYTHON_CODE}
        </pre>
      </div>

    </div>
  );
}
