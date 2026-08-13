# 📸 KB Photo Layout Maker

An offline-first, professional web application designed to quickly arrange, customize, and print photos in predefined sizes (such as **Indian Passport**, **US Passport**, **Stamp size**, **4x6"**, and **custom dimensions**) on A4, Letter, 4x6", or custom paper sheets.

Built with **React 19**, **TypeScript**, **Tailwind CSS**, and **Web Crypto API**, featuring an intuitive Microsoft Office-style Ribbon interface and zero-knowledge local client-side encryption.

---

## ✨ Key Features

- 🖼️ **Passport & Photo Size Presets**
  - **Indian Passport** (35 × 45 mm)
  - **Stamp Size** (20 × 25 mm)
  - **US / Global Passport** (2 × 2 inches / 51 × 51 mm)
  - Standard Sizes: **2×3"**, **3.5×5"**, **4×6"**, **5×7"**, and fully **Custom Dimensions**.
  
- 📄 **Flexible Paper & Page Controls**
  - Standard Paper Sizes: **A4**, **Letter**, **Legal**, **4x6" Photo Sheet**, **5x7"**, and Custom Page Sizes.
  - **Portrait & Landscape** orientations.
  - Customizable page margins (top, bottom, left, right) and row/column gaps.

- ✂️ **Print & Precision Tools**
  - **Cutting Lines / Grid Overlay**: Clear dashed/solid crop marks for effortless scissor or paper-cutter trimming.
  - **Real-Time Unit Switcher**: Easily toggle between **millimeters (mm)** and **inches (in)**.
  - **Canvas Zoom Controls**: Fit to width, 25%, 50%, 75%, 100% zoom levels.

- 🔒 **AES-256 Client-Side Encryption**
  - All project data and photo layout blueprints are encrypted locally using **AES-256-GCM** via the browser's native Web Crypto API before being stored in IndexedDB.
  - **100% Private & Zero-Knowledge**: Photos are processed purely on your device. Nothing is uploaded to any remote server or cloud service.

- 🖨️ **Flexible Export Options**
  - **High-Resolution PDF**: Direct print-ready PDF export via `jsPDF`.
  - **PNG / JPEG Export**: Download complete paper sheets in full DPI quality.
  - **Direct Browser Print**: Native 1:1 print setup with automatic print stylesheet optimization.

- 💻 **Microsoft Office-Style Ribbon Bar**
  - Organized tabbed navigation (**Home**, **Page Layout**, **Photo Presets**, **Export & Print**, **View & Tools**).

- ⚡ **Offline & PWA Ready**
  - Can be installed as a Progressive Web App (PWA) and run completely offline without an active internet connection.

---

## 🛠️ Tech Stack

| Technology | Purpose |
| :--- | :--- |
| **React 19** | UI framework with functional state management |
| **TypeScript** | Type-safe development |
| **Vite** | Fast frontend build tool & development server |
| **Tailwind CSS v4** | Modern utility-first CSS styling |
| **Lucide React** | Sleek iconography |
| **jsPDF & html2canvas** | High-precision PDF generation & canvas rasterization |
| **IndexedDB & Web Crypto API** | AES-256-GCM encrypted local persistence |

---

## 🚀 Getting Started

### Prerequisites

Ensure you have the following installed on your system:
- **Node.js** (v18.0 or higher recommended)
- **npm** (v9.0 or higher)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/kb-photo-layout-maker.git
   cd kb-photo-layout-maker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```
   Open your browser and navigate to `http://localhost:3000`.

---

## 📜 Available Scripts

- `npm run dev` – Starts the local Vite development server on port `3000`.
- `npm run build` – Builds the production-ready bundle into the `dist/` directory.
- `npm run preview` – Locally previews the production build.
- `npm run lint` – Runs TypeScript type checking (`tsc --noEmit`).

---

## 📖 How to Use

1. **Upload Photo**: Click **"Select / Upload Photo"** or drag and drop an image into the photo slot.
2. **Choose Paper Format**: Navigate to the **Page Layout** ribbon tab or sidebar to select your paper size (e.g., A4) and orientation.
3. **Select Preset**: In the **Photo Presets** tab, choose your desired format (e.g., *Indian Passport 35x45mm*). The grid will auto-calculate maximum photos per sheet.
4. **Fine-Tune Layout**: Adjust spacing, margins, or grid cutting lines as required.
5. **Print or Export**: Switch to the **Export & Print** tab to download as PDF, save as image, or print directly at 1:1 scale.

---

## 🔒 Security & Privacy

Your privacy is a core design principle:
- **Zero Server Uploads**: Images are held in local browser memory and decrypted locally on-the-fly.
- **Hardware-Bound AES-256-GCM**: Key generation occurs via `crypto.subtle` with non-extractable 256-bit keys.
- **IndexedDB Isolation**: Project states stored locally are completely inaccessible to external origins.

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
