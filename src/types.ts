export type PageOrientation = 'portrait' | 'landscape';

export interface BoxSizePreset {
  id: string;
  name: string;
  widthMm?: number; // undefined means "Auto Fit"
  heightMm?: number; // undefined means "Auto Fit"
}

export interface PaperSize {
  id: string;
  name: string;
  widthMm: number;
  heightMm: number;
}

export const PAPER_SIZES: PaperSize[] = [
  { id: 'A4', name: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
  { id: 'A5', name: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
  { id: 'Letter', name: 'US Letter (215.9 × 279.4 mm)', widthMm: 215.9, heightMm: 279.4 },
  { id: 'Legal', name: 'US Legal (215.9 × 355.6 mm)', widthMm: 215.9, heightMm: 355.6 },
  { id: 'PassportSheet', name: 'Passport Sheet (4" × 6" / 101.6 × 152.4 mm)', widthMm: 101.6, heightMm: 152.4 },
  { id: 'Custom', name: 'Custom Paper Size', widthMm: 210, heightMm: 297 },
];

export const SIZE_PRESETS: BoxSizePreset[] = [
  { id: 'autofit', name: 'Auto Fit (Align to columns & rows)' },
  { id: 'indian-passport', name: '35 × 45 mm (Indian Passport)', widthMm: 35, heightMm: 45 },
  { id: 'us-passport', name: '2 × 2 inches (50.8 × 50.8 mm)', widthMm: 50.8, heightMm: 50.8 },
  { id: 'one-inch', name: '1 × 1 inches (25.4 × 25.4 mm)', widthMm: 25.4, heightMm: 25.4 },
  { id: 'stamp-size', name: 'Stamp Size (20 × 25 mm)', widthMm: 20, heightMm: 25 },
  { id: 'custom', name: 'Custom Photo Box Size' },
];

export interface LayoutConfig {
  pageSizeId: string;
  customPageWidthMm: number;
  customPageHeightMm: number;
  orientation: PageOrientation;
  rows: number;
  columns: number;
  marginMm: number;
  spacingMm: number;
  presetId: string;
  customWidthMm: number;
  customHeightMm: number;
  showGridLines: boolean;
  showDimensionLabels: boolean;
  verticalAlign?: 'top' | 'center';
}

export interface PhotoBoxContent {
  id: string; // "row-col" or unique index
  imageUrl?: string;
  imageName?: string;
  aspectRatio?: number;
}

