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
  Box,
  Layers,
  Sparkles,
  Package
} from 'lucide-react';

export const BUILD_APPIMAGE_SCRIPT = `#!/usr/bin/env bash
# =========================================================
# KB Photo Layout Maker - Automatic Linux AppImage Builder
# =========================================================

set -e

echo "🐧 [1/5] Checking python environment & dependencies..."
if ! command -v python3 &> /dev/null; then
    echo "❌ Error: python3 is required to build AppImage."
    exit 1
fi

echo "📦 [2/5] Installing PyInstaller & Pillow dependencies..."
python3 -m pip install --upgrade pip --quiet
python3 -m pip install pyqt6 pillow pyinstaller --quiet

echo "⚙️ [3/5] Bundling application with PyInstaller..."
pyinstaller --noconfirm --onedir --windowed \\
  --name "KBPhotoLayoutMaker" \\
  kb_photo_layout_maker.py

echo "📁 [4/5] Creating Linux AppDir hierarchy..."
rm -rf AppDir
mkdir -p AppDir/usr/bin
mkdir -p AppDir/usr/share/icons/hicolor/256x256/apps
mkdir -p AppDir/usr/share/applications

cp -r dist/KBPhotoLayoutMaker/* AppDir/usr/bin/

cat << 'EOF' > AppDir/usr/share/applications/kb_photo_layout_maker.desktop
[Desktop Entry]
Type=Application
Name=KB Photo Layout Maker
Exec=KBPhotoLayoutMaker
Icon=kb_photo_layout_maker
Categories=Graphics;Photography;Utility;
Comment=Passport & Photo Layout Maker Native Desktop App
Terminal=false
EOF

cp AppDir/usr/share/applications/kb_photo_layout_maker.desktop AppDir/kb_photo_layout_maker.desktop

# Generate app icon using PIL
python3 -c "
from PIL import Image, ImageDraw
img = Image.new('RGBA', (256, 256), (24, 24, 24, 255))
d = ImageDraw.Draw(img)
d.rectangle([20, 20, 236, 236], outline=(53, 132, 228, 255), width=10)
d.rectangle([40, 40, 116, 116], fill=(53, 132, 228, 255))
d.rectangle([140, 40, 216, 116], fill=(53, 132, 228, 180))
d.rectangle([40, 140, 116, 216], fill=(53, 132, 228, 180))
d.rectangle([140, 140, 216, 216], fill=(53, 132, 228, 255))
img.save('AppDir/usr/share/icons/hicolor/256x256/apps/kb_photo_layout_maker.png')
img.save('AppDir/kb_photo_layout_maker.png')
"

cat << 'EOF' > AppDir/AppRun
#!/bin/sh
HERE="$(dirname "$(readlink -f "\${0}")")"
export PATH="\${HERE}/usr/bin:\${PATH}"
export LD_LIBRARY_PATH="\${HERE}/usr/lib:\${LD_LIBRARY_PATH}"
exec "\${HERE}/usr/bin/KBPhotoLayoutMaker" "$@"
EOF

chmod +x AppDir/AppRun

echo "🚀 [5/5] Fetching appimagetool and building AppImage..."
if [ ! -f "appimagetool-x86_64.AppImage" ]; then
    wget -q "https://github.com/AppImage/AppImageKit/releases/download/13/appimagetool-x86_64.AppImage" -O appimagetool-x86_64.AppImage || \\
    curl -sL "https://github.com/AppImage/AppImageKit/releases/download/13/appimagetool-x86_64.AppImage" -o appimagetool-x86_64.AppImage
    chmod +x appimagetool-x86_64.AppImage
fi

ARCH=x86_64 ./appimagetool-x86_64.AppImage AppDir KB_Photo_Layout_Maker-x86_64.AppImage

echo ""
echo "🎉 SUCCESS! Your Linux AppImage is ready:"
echo " 📍 Path: $(pwd)/KB_Photo_Layout_Maker-x86_64.AppImage"
echo ""
echo "To launch your portable Linux AppImage:"
echo " chmod +x KB_Photo_Layout_Maker-x86_64.AppImage"
echo " ./KB_Photo_Layout_Maker-x86_64.AppImage"
`;

export default function PythonAppExporter() {
  const [activeTab, setActiveTab] = useState<'appimage' | 'python'>('appimage');
  const [copiedPy, setCopiedPy] = useState(false);
  const [copiedSh, setCopiedSh] = useState(false);

  const handleCopyPy = () => {
    navigator.clipboard.writeText(NATIVE_PYTHON_CODE);
    setCopiedPy(true);
    setTimeout(() => setCopiedPy(false), 2000);
  };

  const handleCopySh = () => {
    navigator.clipboard.writeText(BUILD_APPIMAGE_SCRIPT);
    setCopiedSh(true);
    setTimeout(() => setCopiedSh(false), 2000);
  };

  const handleDownloadPy = () => {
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

  const handleDownloadSh = () => {
    const blob = new Blob([BUILD_APPIMAGE_SCRIPT], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'build_appimage.sh';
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
              Linux AppImage Ready
            </span>
            <span className="bg-[#1e1e1e] text-[#888] text-[10px] font-semibold px-2 py-0.5 rounded border border-[#333]">
              Standalone Executable
            </span>
          </div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2" id="exporter-title">
            <Package className="w-5 h-5 text-[#3584e4]" />
            Linux AppImage & Native Python Application Builder
          </h2>
          <p className="text-xs text-[#888] mt-1.5 max-w-2xl leading-relaxed">
            Build a portable standalone <strong className="text-white">.AppImage</strong> executable or extract the pure PyQt6 Python script. Runs natively across Ubuntu, Debian, Fedora, Arch Linux, Linux Mint, and openSUSE!
          </p>
        </div>

        {/* Downloads */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 animate-fade-in" id="exporter-top-actions">
          <button
            id="btn-download-appimage-sh"
            type="button"
            onClick={handleDownloadSh}
            className="flex items-center gap-1.5 bg-[#3584e4] hover:bg-[#4a90e2] text-white text-xs py-2 px-3.5 rounded-lg transition font-semibold cursor-pointer shadow-md"
          >
            <Download className="w-3.5 h-3.5" />
            Download build_appimage.sh
          </button>

          <button
            id="btn-download-py"
            type="button"
            onClick={handleDownloadPy}
            className="flex items-center gap-1.5 bg-[#2d2d2d] hover:bg-[#3d3d3d] text-white text-xs py-2 px-3 rounded-lg border border-[#444] transition font-medium cursor-pointer"
          >
            <FileCode className="w-3.5 h-3.5 text-[#3584e4]" />
            Download .py Script
          </button>
        </div>
      </div>

      {/* Tab Selectors */}
      <div className="flex items-center gap-2 border-b border-[#333] pb-2" id="exporter-tabs">
        <button
          onClick={() => setActiveTab('appimage')}
          className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer ${
            activeTab === 'appimage' 
              ? 'bg-[#3584e4] text-white shadow-sm' 
              : 'bg-[#1e1e1e] hover:bg-[#2a2a2a] text-[#888] hover:text-white border border-[#333]'
          }`}
        >
          <Box className="w-4 h-4" />
          Linux AppImage Quick Build (.AppImage)
        </button>

        <button
          onClick={() => setActiveTab('python')}
          className={`flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-lg transition cursor-pointer ${
            activeTab === 'python' 
              ? 'bg-[#3584e4] text-white shadow-sm' 
              : 'bg-[#1e1e1e] hover:bg-[#2a2a2a] text-[#888] hover:text-white border border-[#333]'
          }`}
        >
          <FileCode className="w-4 h-4" />
          Raw PyQt6 Python Source (.py)
        </button>
      </div>

      {/* AppImage Tab Content */}
      {activeTab === 'appimage' && (
        <div className="space-y-6 animate-fade-in" id="tab-appimage-content">
          
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6" id="appimage-steps-grid">
            
            {/* Steps card */}
            <div className="bg-[#242424] p-5 rounded-xl border border-[#333] space-y-4 shadow-sm" id="appimage-guide-card">
              <h3 className="font-bold text-white text-sm flex items-center gap-2 pb-1 border-b border-[#333]">
                <Package className="w-4 h-4 text-[#3584e4]" />
                How to Build & Run Your Linux AppImage
              </h3>

              <div className="space-y-3.5 text-xs">
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 1 — Save Both Files</span>
                  <p className="text-[#aaa] leading-relaxed text-[11px]">
                    Download both <strong className="text-white font-mono bg-[#1a1a1a] px-1 rounded border border-[#333]">kb_photo_layout_maker.py</strong> and <strong className="text-white font-mono bg-[#1a1a1a] px-1 rounded border border-[#333]">build_appimage.sh</strong> in the same directory on your Linux system.
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 2 — Make Script Executable & Run</span>
                  <p className="text-[#aaa] leading-relaxed text-[11px]">
                    Open terminal in that folder and run the automated packager:
                  </p>
                  <div className="p-2 bg-[#1a1a1a] text-emerald-400 font-mono text-[11px] rounded border border-[#333] flex items-center justify-between">
                    <span>chmod +x build_appimage.sh && ./build_appimage.sh</span>
                    <button
                      onClick={() => navigator.clipboard.writeText("chmod +x build_appimage.sh && ./build_appimage.sh")}
                      className="text-[10px] text-[#3584e4] hover:text-[#4a90e2] font-mono tracking-wider font-bold cursor-pointer"
                    >
                      COPY
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 3 — Launch Portable AppImage</span>
                  <p className="text-[#aaa] leading-relaxed text-[11px]">
                    The script generates <strong className="text-white font-mono bg-[#1a1a1a] px-1 rounded border border-[#333]">KB_Photo_Layout_Maker-x86_64.AppImage</strong>. Double click or execute from terminal:
                  </p>
                  <code className="block p-2 bg-[#1a1a1a] text-emerald-400 font-mono text-[11px] rounded border border-[#333]">
                    ./KB_Photo_Layout_Maker-x86_64.AppImage
                  </code>
                </div>
              </div>
            </div>

            {/* AppImage benefits card */}
            <div className="bg-[#242424] p-5 rounded-xl border border-[#333] space-y-4 shadow-sm" id="appimage-benefits-card">
              <h3 className="font-bold text-white text-sm flex items-center gap-2 pb-1 border-b border-[#333]">
                <Sparkles className="w-4 h-4 text-amber-400" />
                Why AppImage for Linux?
              </h3>

              <ul className="space-y-3 text-xs text-[#aaa]">
                <li className="flex gap-2 text-left">
                  <span className="text-[#3584e4] font-bold shrink-0">✔</span>
                  <span>
                    <strong className="text-white">Zero Dependencies Required:</strong> Packages PyQt6, Qt runtime libraries, and image renderers inside a single executable binary.
                  </span>
                </li>
                <li className="flex gap-2 text-left">
                  <span className="text-[#3584e4] font-bold shrink-0">✔</span>
                  <span>
                    <strong className="text-white">Universal Compatibility:</strong> Runs out of the box on Ubuntu, Debian, Fedora, Arch Linux, Linux Mint, Manjaro, openSUSE, and Pop!_OS.
                  </span>
                </li>
                <li className="flex gap-2 text-left">
                  <span className="text-[#3584e4] font-bold shrink-0">✔</span>
                  <span>
                    <strong className="text-white">Portable Single-File:</strong> No installation required—simply double click the <code className="text-[#ccc] bg-[#1a1a1a] font-mono px-1 rounded border border-[#333]">.AppImage</code> file or copy it to a USB flash drive!
                  </span>
                </li>
              </ul>
            </div>

          </div>

          {/* AppImage build script terminal view */}
          <div className="bg-[#181818] border border-[#333] rounded-xl overflow-hidden flex flex-col shadow-md" id="appimage-code-block">
            <div className="bg-[#1e1e1e] p-3 border-b border-[#333] flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs text-[#888]">
                <Terminal className="w-4 h-4 text-[#3584e4]" />
                <span>build_appimage.sh — Automated Packaging Script</span>
              </div>
              <button
                onClick={handleCopySh}
                className="text-[11px] text-[#e0e0e0] hover:text-white transition flex items-center gap-1.5 font-mono uppercase bg-[#2d2d2d] py-1 px-3 rounded-lg border border-[#444] hover:border-[#666] cursor-pointer"
              >
                {copiedSh ? <span className="text-emerald-400">Copied Script!</span> : <span>Copy Script</span>}
              </button>
            </div>

            <pre className="p-5 overflow-auto font-mono text-xs text-slate-300 bg-[#121212] max-h-[420px] leading-relaxed scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-slate-950">
              {BUILD_APPIMAGE_SCRIPT}
            </pre>
          </div>

        </div>
      )}

      {/* Python Source Tab Content */}
      {activeTab === 'python' && (
        <div className="space-y-6 animate-fade-in" id="tab-python-content">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Step-by-Step Instructions */}
            <div className="bg-[#242424] p-5 rounded-xl border border-[#333] space-y-4 shadow-sm">
              <h3 className="font-bold text-white text-sm flex items-center gap-2 pb-1 border-b border-[#333]">
                <BookOpen className="w-4 h-4 text-[#3584e4]" />
                Direct Python Execution
              </h3>

              <div className="space-y-4 text-xs">
                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 1 — Deploy System Libraries</span>
                  <div className="p-2 bg-[#1a1a1a] text-[#aaa] font-mono text-[11px] rounded border border-[#333] flex items-center justify-between">
                    <span>sudo apt install python3-pyqt6 python3-pil</span>
                    <button
                      onClick={() => navigator.clipboard.writeText("sudo apt install python3-pyqt6 python3-pil")}
                      className="text-[10px] text-[#3584e4] hover:text-[#4a90e2] font-mono tracking-wider font-semibold cursor-pointer"
                    >
                      COPY
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 2 — Save Application File</span>
                  <p className="text-[#888] leading-relaxed text-[11px]">
                    Save the file as <strong className="text-white font-mono bg-[#1a1a1a] py-0.5 px-1.5 rounded border border-[#333]">kb_photo_layout_maker.py</strong>.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold text-[#3584e4] uppercase tracking-widest block font-mono">Step 3 — Run script</span>
                  <code className="block p-2 bg-[#1a1a1a] text-emerald-400 font-mono text-[11px] rounded border border-[#333]">
                    python3 kb_photo_layout_maker.py
                  </code>
                </div>
              </div>
            </div>

            {/* Architecture Highlights */}
            <div className="bg-[#242424] p-5 rounded-xl border border-[#333] space-y-4 shadow-sm">
              <h3 className="font-bold text-white text-sm flex items-center gap-2 pb-1 border-b border-[#333]">
                <Cpu className="w-4 h-4 text-[#3584e4]" />
                PyQt6 Architecture Highlights
              </h3>

              <ul className="space-y-3 text-xs text-[#888]">
                <li className="flex gap-2 text-left">
                  <span className="text-[#3584e4] font-bold shrink-0">✦</span>
                  <span>
                    <strong className="text-white">Drag & Drop Contexts:</strong> Secure file listener maps dropped photo paths into respective grid layout slots.
                  </span>
                </li>
                <li className="flex gap-2 text-left">
                  <span className="text-[#3584e4] font-bold shrink-0">✦</span>
                  <span>
                    <strong className="text-white">High DPI Vector Engine:</strong> Renders 300 DPI layouts for crisp printing outputs.
                  </span>
                </li>
                <li className="flex gap-2 text-left">
                  <span className="text-[#3584e4] font-bold shrink-0">✦</span>
                  <span>
                    <strong className="text-white">CUPS Printers:</strong> Hooks directly into local printer queues using native Qt bindings.
                  </span>
                </li>
              </ul>
            </div>

          </div>

          {/* Source Code Inspector Terminal Block */}
          <div className="bg-[#181818] border border-[#333] rounded-xl overflow-hidden flex flex-col shadow-md">
            <div className="bg-[#1e1e1e] p-3 border-b border-[#333] flex items-center justify-between">
              <div className="flex items-center gap-2 font-mono text-xs text-[#888]">
                <Terminal className="w-4 h-4 text-[#3584e4]" />
                <span>kb_photo_layout_maker.py — Python Inspector</span>
              </div>
              <button
                onClick={handleCopyPy}
                className="text-[11px] text-[#e0e0e0] hover:text-white transition flex items-center gap-1.5 font-mono uppercase bg-[#2d2d2d] py-1 px-3 rounded-lg border border-[#444] hover:border-[#666] cursor-pointer"
              >
                {copiedPy ? <span className="text-emerald-400">Copied!</span> : <span>Copy Source</span>}
              </button>
            </div>

            <pre className="p-5 overflow-auto font-mono text-xs text-slate-300 bg-[#121212] max-h-[480px] leading-relaxed scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-slate-950">
              {NATIVE_PYTHON_CODE}
            </pre>
          </div>
        </div>
      )}

    </div>
  );
}

