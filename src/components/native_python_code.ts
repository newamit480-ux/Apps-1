export const NATIVE_PYTHON_CODE = `#!/usr/bin/env python3
import sys
import os
from PyQt6.QtWidgets import (
    QApplication, QMainWindow, QWidget, QVBoxLayout, QHBoxLayout,
    QGridLayout, QGroupBox, QLabel, QSpinBox, QDoubleSpinBox,
    QPushButton, QComboBox, QFileDialog, QScrollArea, QMessageBox,
    QFrame, QCheckBox
)
from PyQt6.QtCore import Qt, QRectF, QPoint, QSize
from PyQt6.QtGui import QPainter, QColor, QPen, QImage, QPixmap, QPageSize, QPageLayout
from PyQt6.QtPrintSupport import QPrinter, QPrintDialog

# Grid Cell representation
class PhotoBox:
    def __init__(self, index_id):
        self.id = index_id
        self.image_path = None
        self.pixmap = None

class CanvasWidget(QWidget):
    def __init__(self, parent=None):
        super().__init__(parent)
        self.parent_app = parent
        self.setAcceptDrops(True)
        self.hover_cell = -1
        self.selected_cell = -1

    def paintEvent(self, event):
        painter = QPainter(self)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        painter.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)

        # Draw dark canvas background
        painter.fillRect(self.rect(), QColor(30, 41, 59))  # Deep Slate Dark Theme

        # Retrieve current configuration from main app
        config = self.parent_app.get_layout_config()
        
        # A4 dimensions in mm
        a4_w_mm = 297 if config['orientation'] == 'landscape' else 210
        a4_h_mm = 210 if config['orientation'] == 'landscape' else 297

        # Scale canvas to fit in current widget space
        margin_padding = 40
        available_w = self.width() - margin_padding
        available_h = self.height() - margin_padding

        scale_w = available_w / a4_w_mm
        scale_h = available_h / a4_h_mm
        scale = min(scale_w, scale_h)

        # Centering the A4 page preview representation
        page_w_px = a4_w_mm * scale
        page_h_px = a4_h_mm * scale
        start_x = (self.width() - page_w_px) / 2
        start_y = (self.height() - page_h_px) / 2

        self.canvas_rect = QRectF(start_x, start_y, page_w_px, page_h_px)

        # Draw A4 page shadow
        shadow_offset = 6
        painter.fillRect(
          QRectF(start_x + shadow_offset, start_y + shadow_offset, page_w_px, page_h_px), 
          QColor(15, 23, 42, 100)
        )

        # Draw A4 white sheet
        painter.fillRect(self.canvas_rect, QColor(255, 255, 255))
        
        # Draw physical page border line
        painter.setPen(QPen(QColor(148, 163, 184), 1))
        painter.drawRect(self.canvas_rect)

        # Draw printable margins guideline (subtle gray)
        marg_px = config['margin_mm'] * scale
        margin_rect = QRectF(start_x + marg_px, start_y + marg_px, page_w_px - (2 * marg_px), page_h_px - (2 * marg_px))
        painter.setPen(QPen(QColor(226, 232, 240), 1, Qt.PenStyle.DashLine))
        painter.drawRect(margin_rect)

        # Calculate grid metrics
        rows = config['rows']
        cols = config['columns']
        spacing_px = config['spacing_mm'] * scale

        box_w_mm = config['box_width_mm']
        box_h_mm = config['box_height_mm']

        if config['auto_fit']:
            # Grid fills the margin box completely
            total_spac_w_mm = (cols - 1) * config['spacing_mm']
            total_spac_h_mm = (rows - 1) * config['spacing_mm']
            avail_grid_w_mm = a4_w_mm - (2 * config['margin_mm']) - total_spac_w_mm
            avail_grid_h_mm = a4_h_mm - (2 * config['margin_mm']) - total_spac_h_mm
            box_w_mm = max(1.0, avail_grid_w_mm / cols)
            box_h_mm = max(1.0, avail_grid_h_mm / rows)

        box_w_px = box_w_mm * scale
        box_h_px = box_h_mm * scale

        grid_w_px = (cols * box_w_px) + ((cols - 1) * spacing_px)
        grid_h_px = (rows * box_h_px) + ((rows - 1) * spacing_px)

        # Grid positioning (top-aligned start after 1mm / margin)
        outer_avail_w = page_w_px - (2 * marg_px)
        outer_avail_h = page_h_px - (2 * marg_px)
        grid_start_x = start_x + marg_px + (outer_avail_w - grid_w_px) / 2
        grid_start_y = start_y + (marg_px if marg_px > 0 else 1 * scale)

        self.cells_rects = []
        
        # Draw cells
        cell_idx = 0
        for r in range(rows):
            for c in range(cols):
                cx = grid_start_x + c * (box_w_px + spacing_px)
                cy = grid_start_y + r * (box_h_px + spacing_px)
                cell_rect = QRectF(cx, cy, box_w_px, box_h_px)
                self.cells_rects.append((cell_idx, cell_rect))

                # Highlight if hover or selected
                is_hovered = (self.hover_cell == cell_idx)
                is_selected = (self.selected_cell == cell_idx)

                # Draw cell background color
                if is_hovered:
                    painter.fillRect(cell_rect, QColor(241, 245, 249))
                else:
                    painter.fillRect(cell_rect, QColor(248, 250, 252))

                # If content exists, draw the photo
                photo_list = self.parent_app.photos
                if cell_idx < len(photo_list) and photo_list[cell_idx].image_path:
                    photo = photo_list[cell_idx]
                    if photo.pixmap and not photo.pixmap.isNull():
                        # Scale image smoothly keeping aspect ratio, centered in cell
                        scaled_pm = photo.pixmap.scaled(
                            QSize(int(box_w_px), int(box_h_px)),
                            Qt.AspectRatioMode.KeepAspectRatio,
                            Qt.TransformationMode.SmoothTransformation
                        )
                        px = cx + (box_w_px - scaled_pm.width()) / 2
                        py = cy + (box_h_px - scaled_pm.height()) / 2
                        painter.drawPixmap(int(px), int(py), scaled_pm)

                    # Highlight active selection
                    if is_selected:
                        painter.setPen(QPen(QColor(59, 130, 246), 2))
                    else:
                        painter.setPen(QPen(QColor(100, 116, 139, 150), 1))
                    painter.drawRect(cell_rect)
                else:
                    # Draw elegant empty box border (dashed/dotted)
                    if is_selected:
                        painter.setPen(QPen(QColor(59, 130, 246), 2))
                    elif is_hovered:
                        painter.setPen(QPen(QColor(99, 102, 241), 1.5, Qt.PenStyle.DashLine))
                    else:
                        painter.setPen(QPen(QColor(203, 213, 225), 1, Qt.PenStyle.DashLine))
                    painter.drawRect(cell_rect)

                    # Draw "+" text indicator inside the box
                    font = painter.font()
                    font.setPointSize(max(10, int(box_h_px / 5)))
                    painter.setFont(font)
                    painter.setPen(QPen(QColor(148, 163, 184)))
                    painter.drawText(cell_rect, Qt.AlignmentFlag.AlignCenter, "+ Drop Here")

                cell_idx += 1

        # Draw page metrics
        painter.setPen(QColor(148, 163, 184))
        metrics_font = painter.font()
        metrics_font.setPointSize(9)
        painter.setFont(metrics_font)
        painter.drawText(
            int(start_x), int(start_y - 12), 
            f"A4 Page Preview - {a4_w_mm} × {a4_h_mm} mm ({config['orientation'].capitalize()})"
        )

    # Mouse actions to support clicking and context file loading
    def mousePressEvent(self, event):
        pos = event.position()
        clicked_idx = -1
        for idx, rect in self.cells_rects:
            if rect.contains(pos):
                clicked_idx = idx
                break
        
        self.selected_cell = clicked_idx
        self.update()

        if event.button() == Qt.MouseButton.LeftButton and clicked_idx != -1:
            # Check for double click to manually browse photo
            pass

    def mouseDoubleClickEvent(self, event):
        pos = event.position()
        for idx, rect in self.cells_rects:
            if rect.contains(pos):
                self.parent_app.trigger_manual_upload(idx)
                break

    # Drag and Drop handlers
    def dragEnterEvent(self, event):
        if event.mimeData().hasUrls():
            event.acceptProposedAction()

    def dragMoveEvent(self, event):
        pos = event.position()
        found_cell = -1
        for idx, rect in self.cells_rects:
            if rect.contains(pos):
                found_cell = idx
                break
        
        if found_cell != self.hover_cell:
            self.hover_cell = found_cell
            self.update()

        if found_cell != -1:
            event.acceptProposedAction()
        else:
            event.ignore()

    def leaveEvent(self, event):
        self.hover_cell = -1
        self.update()

    def dropEvent(self, event):
        self.hover_cell = -1
        pos = event.position()
        target_cell = -1
        for idx, rect in self.cells_rects:
            if rect.contains(pos):
                target_cell = idx
                break

        if target_cell != -1 and event.mimeData().hasUrls():
            urls = event.mimeData().urls()
            if urls:
                path = urls[0].toLocalFile()
                if os.path.isfile(path) and path.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
                    self.parent_app.load_photo_into_cell(target_cell, path)
                    event.acceptProposedAction()
                    return
        event.ignore()


class KBPhotoLayoutMaker(QMainWindow):
    def __init__(self):
        super().__init__()
        self.setWindowTitle("KB Photo Layout Maker - Linux Desktop Edition")
        self.resize(1100, 750)
        
        # Initialize photos list (up to default max cells, e.g., 100)
        self.photos = [PhotoBox(i) for i in range(150)]

        self.setup_ui()
        self.regenerate_grid()

    def setup_ui(self):
        main_widget = QWidget()
        main_layout = QHBoxLayout(main_widget)
        main_layout.setContentsMargins(15, 15, 15, 15)
        main_layout.setSpacing(15)

        # ------------------ LEFT SIDE BAR CONTROL PANEL ------------------
        sidebar_scroll = QScrollArea()
        sidebar_scroll.setWidgetResizable(True)
        sidebar_scroll.setFixedWidth(340)
        sidebar_scroll.setFrameShape(QFrame.Shape.NoFrame)

        sidebar_content = QWidget()
        sidebar_layout = QVBoxLayout(sidebar_content)
        sidebar_layout.setContentsMargins(0, 0, 5, 0)
        sidebar_layout.setSpacing(16)

        # Title block
        title_lbl = QLabel("KB Photo Layout Maker")
        title_lbl.setStyleSheet("font-size: 18px; font-weight: bold; color: #f1f5f9; padding-bottom: 2px;")
        sub_lbl = QLabel("Multi-grid offline photo print master")
        sub_lbl.setStyleSheet("font-size: 11px; color: #94a3b8; margin-top: -5px;")
        sidebar_layout.addWidget(title_lbl)
        sidebar_layout.addWidget(sub_lbl)

        # 1. Page Setup Group
        gp_page = QGroupBox("1. Page & Alignment")
        gp_page.setStyleSheet("QGroupBox { font-weight: bold; color: #cbd5e1; }")
        gp_page_layout = QVBoxLayout(gp_page)
        
        gp_page_layout.addWidget(QLabel("Page Orientation:"))
        self.combo_orient = QComboBox()
        self.combo_orient.addItems(["A4 Portrait (210 × 297 mm)", "A4 Landscape (297 × 210 mm)"])
        self.combo_orient.currentIndexChanged.connect(self.on_setting_changed)
        gp_page_layout.addWidget(self.combo_orient)

        # Margins
        gp_page_layout.addWidget(QLabel("Page Margins (mm):"))
        self.spin_margin = QDoubleSpinBox()
        self.spin_margin.setRange(0, 50)
        self.spin_margin.setValue(10)
        self.spin_margin.setSingleStep(1)
        self.spin_margin.valueChanged.connect(self.on_setting_changed)
        gp_page_layout.addWidget(self.spin_margin)

        # Spacing
        gp_page_layout.addWidget(QLabel("Box Spacing / Gaps (mm):"))
        self.spin_spacing = QDoubleSpinBox()
        self.spin_spacing.setRange(0, 30)
        self.spin_spacing.setValue(4)
        self.spin_spacing.setSingleStep(1)
        self.spin_spacing.valueChanged.connect(self.on_setting_changed)
        gp_page_layout.addWidget(self.spin_spacing)

        sidebar_layout.addWidget(gp_page)

        # 2. Grid Setups
        gp_grid = QGroupBox("2. Grid Matrix")
        gp_grid_layout = QVBoxLayout(gp_grid)

        # Column settings
        gp_grid_layout.addWidget(QLabel("Number of Columns:"))
        self.spin_cols = QSpinBox()
        self.spin_cols.setRange(1, 15)
        self.spin_cols.setValue(4)
        self.spin_cols.valueChanged.connect(self.regenerate_grid)
        gp_grid_layout.addWidget(self.spin_cols)

        # Row settings
        gp_grid_layout.addWidget(QLabel("Number of Rows:"))
        self.spin_rows = QSpinBox()
        self.spin_rows.setRange(1, 15)
        self.spin_rows.setValue(2)
        self.spin_rows.valueChanged.connect(self.regenerate_grid)
        gp_grid_layout.addWidget(self.spin_rows)

        sidebar_layout.addWidget(gp_grid)

        # 3. Photo Box Sizing Controls
        gp_size = QGroupBox("3. Photo Cut-out Size")
        gp_size_layout = QVBoxLayout(gp_size)

        self.combo_preset = QComboBox()
        self.combo_preset.addItems([
            "Auto Fit (Grid Fills Margins)",
            "35 × 45 mm (Indian Passport)",
            "2 × 2 inches (51 × 51 mm)",
            "1 × 1 inches (25 × 25 mm)",
            "Custom Dimensions"
        ])
        self.combo_preset.currentIndexChanged.connect(self.on_preset_changed)
        gp_size_layout.addWidget(self.combo_preset)

        # Custom inputs
        self.custom_size_widget = QWidget()
        custom_size_layout = QHBoxLayout(self.custom_size_widget)
        custom_size_layout.setContentsMargins(0, 4, 0, 0)
        self.spin_w = QDoubleSpinBox()
        self.spin_w.setRange(5, 200)
        self.spin_w.setValue(35)
        self.spin_w.setSuffix(" w(mm)")
        self.spin_w.valueChanged.connect(self.on_setting_changed)
        self.spin_h = QDoubleSpinBox()
        self.spin_h.setRange(5, 250)
        self.spin_h.setValue(45)
        self.spin_h.setSuffix(" h(mm)")
        self.spin_h.valueChanged.connect(self.on_setting_changed)
        custom_size_layout.addWidget(self.spin_w)
        custom_size_layout.addWidget(self.spin_h)
        self.custom_size_widget.setVisible(False)
        gp_size_layout.addWidget(self.custom_size_widget)

        sidebar_layout.addWidget(gp_size)

        # 4. Smart Fill Utility Options
        gp_action = QGroupBox("4. Fast Layout Helpers")
        gp_action_layout = QVBoxLayout(gp_action)

        btn_smart_fill = QPushButton("🪄 Smart Fill Remaining Boxes")
        btn_smart_fill.setStyleSheet("background-color: #2563eb; color: white; font-weight: bold; padding: 6px;")
        btn_smart_fill.clicked.connect(self.action_smart_fill)
        gp_action_layout.addWidget(btn_smart_fill)

        btn_remove_selected = QPushButton("❌ Remove Photo from Box")
        btn_remove_selected.clicked.connect(self.action_remove_selected)
        gp_action_layout.addWidget(btn_remove_selected)

        btn_clear_all = QPushButton("🧹 Reset Blueprint/Clear All")
        btn_clear_all.clicked.connect(self.action_clear_all)
        gp_action_layout.addWidget(btn_clear_all)

        sidebar_layout.addWidget(gp_action)

        # 5. Output Exports
        gp_export = QGroupBox("5. Save & Print Outputs")
        gp_export_layout = QVBoxLayout(gp_export)

        btn_export_pdf = QPushButton("📑 Export PDF (Digital/Print)")
        btn_export_pdf.setStyleSheet("background-color: #10b981; color: white; font-weight: bold; padding: 6px;")
        btn_export_pdf.clicked.connect(self.export_to_pdf)
        gp_export_layout.addWidget(btn_export_pdf)

        btn_export_img = QPushButton("🖼️ Export High-Res Image (PNG)")
        btn_export_img.clicked.connect(self.export_to_image)
        gp_export_layout.addWidget(btn_export_img)

        btn_print = QPushButton("🖨️ Print Direct (CUPS Integration)")
        btn_print.setStyleSheet("background-color: #f59e0b; color: white; font-weight: bold; padding: 6px;")
        btn_print.clicked.connect(self.print_layout)
        gp_export_layout.addWidget(btn_print)

        sidebar_layout.addWidget(gp_export)

        # Dark theme stylesheet for sidebar
        sidebar_content.setStyleSheet("""
            QWidget { background-color: #1e293b; color: #e2e8f0; font-family: sans-serif; }
            QLabel { font-size: 11px; margin-top: 4px; color: #cbd5e1; }
            QComboBox, QSpinBox, QDoubleSpinBox {
                background-color: #334155; border: 1px solid #475569;
                border-radius: 4px; padding: 4px; color: white; min-height: 20px;
            }
            QPushButton {
                background-color: #334155; border: 1px solid #475569;
                border-radius: 4px; padding: 5px; color: white; font-size: 11px;
            }
            QPushButton:hover { background-color: #475569; }
        """)

        sidebar_scroll.setWidget(sidebar_content)
        main_layout.addWidget(sidebar_scroll)

        # ------------------ RIGHT A4 CANVAS AREA ------------------
        right_panel = QWidget()
        right_panel.setStyleSheet("background-color: #0f172a;")
        right_layout = QVBoxLayout(right_panel)
        right_layout.setContentsMargins(0, 0, 0, 0)

        # Top descriptive info bar
        info_bar = QHBoxLayout()
        tip_lbl = QLabel("💡 Tip: Drag images from file explorer and drop inside boxes. Double click or Select a box and press Double Click to select file.")
        tip_lbl.setStyleSheet("color: #94a3b8; font-size: 11px;")
        info_bar.addWidget(tip_lbl)
        right_layout.addLayout(info_bar)

        self.canvas = CanvasWidget(self)
        right_layout.addWidget(self.canvas)

        main_layout.addWidget(right_panel)
        main_layout.setStretch(1, 1)

        self.setCentralWidget(main_widget)

    def get_layout_config(self):
        orientation = 'landscape' if self.combo_orient.currentIndex() == 1 else 'portrait'
        rows = self.spin_rows.value()
        cols = self.spin_cols.value()
        margin = self.spin_margin.value()
        spacing = self.spin_spacing.value()

        # Sizes
        preset_idx = self.combo_preset.currentIndex()
        auto_fit = (preset_idx == 0)

        box_w = 35.0
        box_h = 45.0
        if preset_idx == 1: # Indian Passport
            box_w, box_h = 35.0, 45.0
        elif preset_idx == 2: # 2x2 inch
            box_w, box_h = 50.8, 50.8
        elif preset_idx == 3: # 1x1 inch
            box_w, box_h = 25.4, 25.4
        elif preset_idx == 4: # Custom
            box_w = self.spin_w.value()
            box_h = self.spin_h.value()

        return {
            'orientation': orientation,
            'rows': rows,
            'columns': cols,
            'margin_mm': margin,
            'spacing_mm': spacing,
            'auto_fit': auto_fit,
            'box_width_mm': box_w,
            'box_height_mm': box_h
        }

    def on_setting_changed(self):
        self.canvas.update()

    def on_preset_changed(self, index):
        self.custom_size_widget.setVisible(index == 4)
        self.canvas.update()

    def regenerate_grid(self):
        # We handle dynamic arrays. No explicit work needed other than calling paint update.
        self.canvas.update()

    def load_photo_into_cell(self, cell_idx, path):
        if 0 <= cell_idx < len(self.photos):
            photo = self.photos[cell_idx]
            photo.image_path = path
            photo.pixmap = QPixmap(path)
            self.canvas.update()

    def trigger_manual_upload(self, cell_idx):
        filepath, _ = QFileDialog.getOpenFileName(
            self, "Choose layout photo", "", "Images (*.png *.jpg *.jpeg *.webp)"
        )
        if filepath:
            self.load_photo_into_cell(cell_idx, filepath)

    def action_smart_fill(self):
        # Find the first cell that has valid photo inside
        source_photo = None
        for photo in self.photos:
            if photo.image_path:
                source_photo = photo
                break

        if not source_photo:
            QMessageBox.warning(self, "No Photo Detected", "Please drop or load at least one photo before using Smart Fill!")
            return

        total_cells = self.spin_rows.value() * self.spin_cols.value()
        for i in range(total_cells):
            if not self.photos[i].image_path:
                self.photos[i].image_path = source_photo.image_path
                self.photos[i].pixmap = source_photo.pixmap
        
        self.canvas.update()

    def action_remove_selected(self):
        sel = self.canvas.selected_cell
        if 0 <= sel < len(self.photos):
            self.photos[sel].image_path = None
            self.photos[sel].pixmap = None
            self.canvas.update()

    def action_clear_all(self):
        reply = QMessageBox.question(self, "Confirm Reset", "Are you sure you want to clear all loaded photos?",
                                     QMessageBox.StandardButton.Yes | QMessageBox.StandardButton.No)
        if reply == QMessageBox.StandardButton.Yes:
            for photo in self.photos:
                photo.image_path = None
                photo.pixmap = None
            self.canvas.update()

    # High fidelity direct PDF Export
    def export_to_pdf(self):
        filename, _ = QFileDialog.getSaveFileName(self, "Export PDF Document", "layout_maker_output.pdf", "PDF (*.pdf)")
        if not filename:
            return

        config = self.get_layout_config()
        printer = QPrinter(QPrinter.PrinterMode.HighResolution)
        printer.setOutputFormat(QPrinter.OutputFormat.PdfFormat)
        printer.setOutputFileName(filename)

        # Set standard A4 boundaries
        printer.setPageSize(QPageSize(QPageSize.PageSizeId.A4))
        
        # Margins & Orientations
        orient = QPageLayout.Orientation.Landscape if config['orientation'] == 'landscape' else QPageLayout.Orientation.Portrait
        layout = QPageLayout(
            QPageSize(QPageSize.PageSizeId.A4), 
            orient, 
            QPageLayout.Margins(0, 0, 0, 0, QPageLayout.Unit.Millimeter)
        )
        printer.setPageLayout(layout)

        painter = QPainter(printer)
        self.render_high_quality_page(painter, config, printer.pageRect(QPrinter.Unit.DevicePixel))
        painter.end()

        QMessageBox.information(self, "Success", f"A4 print ready layout successfully exported to:\\n{filename}")

    # High fidelity high-res image saver (300 DPI layout)
    def export_to_image(self):
        filename, _ = QFileDialog.getSaveFileName(self, "Export Layout Image", "layout_sheet.png", "Images (*.png)")
        if not filename:
            return

        config = self.get_layout_config()
        # Create standard 300 DPI A4 Canvas size
        orient = config['orientation']
        a4_w = 3508 if orient == 'landscape' else 2480  # 300 DPI standard
        a4_h = 2480 if orient == 'landscape' else 3508

        image = QImage(a4_w, a4_h, QImage.Format.Format_ARGB32)
        image.fill(Qt.GlobalColor.white)

        painter = QPainter(image)
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        painter.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)

        self.render_high_quality_page(painter, config, QRectF(0, 0, a4_w, a4_h))
        painter.end()

        image.save(filename, "PNG", 100)
        QMessageBox.information(self, "Success", f"High-resolution image printed successfully saved to:\\n{filename}")

    # Physical native Linux printing dialog leveraging CUPS and OS spoolers
    def print_layout(self):
        config = self.get_layout_config()
        printer = QPrinter(QPrinter.PrinterMode.HighResolution)
        
        # Set landscape or portrait on spooler
        printer.setPageSize(QPageSize(QPageSize.PageSizeId.A4))
        orient = QPageLayout.Orientation.Landscape if config['orientation'] == 'landscape' else QPageLayout.Orientation.Portrait
        layout = QPageLayout(
            QPageSize(QPageSize.PageSizeId.A4), 
            orient, 
            QPageLayout.Margins(0,0,0,0, QPageLayout.Unit.Millimeter)
        )
        printer.setPageLayout(layout)

        dialog = QPrintDialog(printer, self)
        if dialog.exec() == QPrintDialog.DialogCode.Accepted:
            painter = QPainter(printer)
            self.render_high_quality_page(painter, config, printer.pageRect(QPrinter.Unit.DevicePixel))
            painter.end()

    # Core shared high DPI vector renderer for direct printer, image export and PDF pipeline
    def render_high_quality_page(self, painter, config, rect_bound_px):
        painter.setRenderHint(QPainter.RenderHint.Antialiasing)
        painter.setRenderHint(QPainter.RenderHint.SmoothPixmapTransform)

        # Base clean white sheet filling
        painter.fillRect(rect_bound_px, QColor(255, 255, 255))

        a4_w_mm = 297 if config['orientation'] == 'landscape' else 210
        a4_h_mm = 210 if config['orientation'] == 'landscape' else 297

        # Deduce scaling from physical mm to pixel boundary
        scale_x = rect_bound_px.width() / a4_w_mm
        scale_y = rect_bound_px.height() / a4_h_mm
        scale = min(scale_x, scale_y)

        # High DPI positioning centers
        page_w_px = a4_w_mm * scale
        page_h_px = a4_h_mm * scale
        start_x = rect_bound_px.x() + (rect_bound_px.width() - page_w_px) / 2
        start_y = rect_bound_px.y() + (rect_bound_px.height() - page_h_px) / 2

        marg_px = config['margin_mm'] * scale
        spacing_px = config['spacing_mm'] * scale

        rows = config['rows']
        cols = config['columns']

        box_w_mm = config['box_width_mm']
        box_h_mm = config['box_height_mm']

        if config['auto_fit']:
            total_spac_w_mm = (cols - 1) * config['spacing_mm']
            total_spac_h_mm = (rows - 1) * config['spacing_mm']
            avail_grid_w_mm = a4_w_mm - (2 * config['margin_mm']) - total_spac_w_mm
            avail_grid_h_mm = a4_h_mm - (2 * config['margin_mm']) - total_spac_h_mm
            box_w_mm = max(1.0, avail_grid_w_mm / cols)
            box_h_mm = max(1.0, avail_grid_h_mm / rows)

        box_w_px = box_w_mm * scale
        box_h_px = box_h_mm * scale

        grid_w_px = (cols * box_w_px) + ((cols - 1) * spacing_px)
        grid_h_px = (rows * box_h_px) + ((rows - 1) * spacing_px)

        outer_avail_w = page_w_px - (2 * marg_px)
        outer_avail_h = page_h_px - (2 * marg_px)
        grid_start_x = start_x + marg_px + (outer_avail_w - grid_w_px) / 2
        grid_start_y = start_y + marg_px + (outer_avail_h - grid_h_px) / 2

        cell_idx = 0
        for r in range(rows):
            for c in range(cols):
                cx = grid_start_x + c * (box_w_px + spacing_px)
                cy = grid_start_y + r * (box_h_px + spacing_px)
                cell_rect = QRectF(cx, cy, box_w_px, box_h_px)

                # Draw physical photo in cell if valid path exists
                photo_list = self.photos
                if cell_idx < len(photo_list) and photo_list[cell_idx].image_path:
                    photo = photo_list[cell_idx]
                    if photo.pixmap and not photo.pixmap.isNull():
                        # Read high DPI source image representation directly
                        src_image = QImage(photo.image_path)
                        if not src_image.isNull():
                            # Draw photo with proper scaling to fit box maintaining aspect ratio
                            scaled_img = src_image.scaled(
                                int(box_w_px), int(box_h_px),
                                Qt.AspectRatioMode.KeepAspectRatio,
                                Qt.TransformationMode.SmoothTransformation
                            )
                            px = cx + (box_w_px - scaled_img.width()) / 2
                            py = cy + (box_h_px - scaled_img.height()) / 2
                            painter.drawImage(int(px), int(py), scaled_img)

                    # Subtle cut-box border lines
                    painter.setPen(QPen(QColor(180, 180, 180), 0.5))
                    painter.drawRect(cell_rect)
                else:
                    # Draw subtle cutter guidelines
                    painter.setPen(QPen(QColor(220, 220, 220), 0.5, Qt.PenStyle.DashLine))
                    painter.drawRect(cell_rect)

                cell_idx += 1


if __name__ == "__main__":
    app = QApplication(sys.argv)
    window = KBPhotoLayoutMaker()
    window.show()
    sys.exit(app.exec())
`;
