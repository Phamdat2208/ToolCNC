import type ExcelJS from 'exceljs';

export interface FlattenedCategoryItem {
  id: number;
  fullName: string;
  code?: string;
}

export interface BrandLookupItem {
  id: number;
  name: string;
  code?: string;
}

const PALETTE = {
  headerBg: 'FF1E293B',
  headerText: 'FFFFFFFF',
  headerDivider: 'FF334155',
  accentOrange: 'FFEA580C',
  sampleBg: 'FFFFF7ED',
  sampleBorder: 'FFFED7AA',
  rowEven: 'FFFFFFFF',
  rowOdd: 'FFF8FAFC',
  border: 'FFE2E8F0',
  textPrimary: 'FF0F172A',
  textMuted: 'FF64748B',
  requiredBg: 'FFFEF2F2',
  requiredText: 'FFDC2626',
  optionalBg: 'FFF0FDF4',
  optionalText: 'FF16A34A',
} as const;

const PRE_STYLED_EMPTY_ROWS = 50;

let exceljsPromise: Promise<typeof ExcelJS> | null = null;

function loadExcelJS(): Promise<typeof ExcelJS> {
  if (!exceljsPromise) {
    exceljsPromise = import(/* webpackChunkName: "exceljs" */ 'exceljs').then(
      (mod: any) => (mod.default ?? mod) as typeof ExcelJS,
    );
  }
  return exceljsPromise;
}

/**
 * Generates and downloads a styled ToolCNC bulk product import Excel template
 * using ExcelJS while keeping sheet 1 Row 1 as the direct table header.
 */
export async function generateBulkImportTemplateExcel(
  categories: FlattenedCategoryItem[],
  brands: BrandLookupItem[],
  fileName = 'ToolCNC_Products_Template.xlsx',
): Promise<void> {
  const ExcelJS = await loadExcelJS();
  const wb = new ExcelJS.Workbook();
  wb.creator = 'ToolCNC System';
  wb.created = new Date();

  buildProductsSheet(wb);
  buildGuideSheet(wb, categories, brands);

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function buildProductsSheet(wb: ExcelJS.Workbook): void {
  const ws = wb.addWorksheet('Dữ liệu sản phẩm', {
    views: [{ state: 'frozen', ySplit: 1, showGridLines: true }],
  });

  const columns: Partial<ExcelJS.Column>[] = [
    { header: '📦 Tên sản phẩm (*)', key: 'name', width: 36 },
    { header: '🏷️ Mã NSX / MPN (*)', key: 'manufacturerCode', width: 24 },
    { header: '💰 Giá bán (*)', key: 'price', width: 15 },
    { header: '📉 Giá cũ', key: 'oldPrice', width: 15 },
    { header: '🔢 Tồn kho (*)', key: 'stock', width: 14 },
    { header: '📂 ID Danh mục (*)', key: 'categoryId', width: 18 },
    { header: '🏢 ID Thương hiệu (*)', key: 'brandId', width: 20 },
    { header: '🖼️ Ảnh chính (URL/Tên file)', key: 'imageUrl', width: 26 },
    { header: '📝 Mô tả ngắn', key: 'description', width: 32 },
    { header: '⚙️ Thông số (Tên: Giá trị)', key: 'specifications', width: 32 },
    { header: '✨ Biến thể (Tên,Giá,Kho,MPN | ...)', key: 'variants', width: 38 },
    { header: '🖼️ Ảnh bổ sung (Cách nhau bởi dấu phẩy)', key: 'gallery', width: 38 },
  ];
  ws.columns = columns;
  ws.autoFilter = 'A1:L1';

  // Row 1: Header
  const headerRow = ws.getRow(1);
  headerRow.height = 38;
  for (let col = 1; col <= columns.length; col++) {
    const cell = headerRow.getCell(col);
    cell.fill = solidFill(PALETTE.headerBg);
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: PALETTE.headerText } };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: PALETTE.headerBg } },
      left: { style: 'thin', color: { argb: PALETTE.headerDivider } },
      right: { style: 'thin', color: { argb: PALETTE.headerDivider } },
      bottom: { style: 'medium', color: { argb: PALETTE.accentOrange } },
    };
  }

  // Row 2: Sample data row
  const sampleRow = ws.addRow([
    'Mũi taro M12x1.75 - Thép HSS-E',
    'M12-1.75-HSSE',
    150000,
    180000,
    100,
    10,
    1,
    'm12-taro.jpg',
    'Chất lượng tiêu chuẩn Đức.',
    'Vật liệu: HSS-E\nĐường kính: 12mm',
    'Ren thô,150000,50,M12-C | Ren mịn,160000,50,M12-F',
    'm12_side1.jpg, m12_side2.jpg',
  ]);
  sampleRow.height = 40;
  styleDataRow(sampleRow, columns.length, PALETTE.sampleBg, PALETTE.sampleBorder, true);

  // Pre-styled empty rows for clean data entry (values remain empty so parser ignores them)
  for (let i = 0; i < PRE_STYLED_EMPTY_ROWS; i++) {
    const emptyRow = ws.getRow(3 + i);
    emptyRow.height = 26;
    const bg = i % 2 === 0 ? PALETTE.rowEven : PALETTE.rowOdd;
    styleDataRow(emptyRow, columns.length, bg, PALETTE.border, false);
  }
}

function styleDataRow(
  row: ExcelJS.Row,
  columnCount: number,
  bgArgb: string,
  bottomBorderArgb: string,
  isSample: boolean,
): void {
  const numericCols = new Set([3, 4, 5, 6, 7]);
  const centerCols = new Set([5, 6, 7]);
  const wrapCols = new Set([1, 9, 10, 11, 12]);

  for (let col = 1; col <= columnCount; col++) {
    const cell = row.getCell(col);
    cell.fill = solidFill(bgArgb);
    cell.font = {
      name: 'Arial',
      size: 10,
      italic: isSample,
      color: { argb: isSample ? PALETTE.textMuted : PALETTE.textPrimary },
    };
    cell.border = {
      top: { style: 'thin', color: { argb: PALETTE.border } },
      left: { style: 'thin', color: { argb: PALETTE.border } },
      right: { style: 'thin', color: { argb: PALETTE.border } },
      bottom: { style: isSample ? 'medium' : 'thin', color: { argb: bottomBorderArgb } },
    };

    if (numericCols.has(col)) {
      cell.numFmt = '#,##0';
    }

    const horizontal = centerCols.has(col)
      ? 'center'
      : numericCols.has(col)
        ? 'right'
        : 'left';

    cell.alignment = {
      horizontal,
      vertical: 'middle',
      wrapText: wrapCols.has(col),
    };
  }
}

function buildGuideSheet(
  wb: ExcelJS.Workbook,
  categories: FlattenedCategoryItem[],
  brands: BrandLookupItem[],
): void {
  const ws = wb.addWorksheet('Bảng Tra Cứu ID (HDSD)', {
    views: [{ showGridLines: true }],
  });

  ws.columns = [
    { key: 'colA', width: 28 },
    { key: 'colB', width: 50 },
    { key: 'colC', width: 62 },
  ];

  // Banner
  ws.mergeCells('A1:C1');
  const titleCell = ws.getCell('A1');
  titleCell.value = 'TOOLCNC — HƯỚNG DẪN NHẬP LIỆU & BẢNG TRA CỨU ID';
  titleCell.fill = solidFill(PALETTE.headerBg);
  titleCell.font = { name: 'Arial', size: 13, bold: true, color: { argb: PALETTE.headerText } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  titleCell.border = { bottom: { style: 'medium', color: { argb: PALETTE.accentOrange } } };
  ws.getRow(1).height = 38;

  ws.mergeCells('A2:C2');
  const subtitleCell = ws.getCell('A2');
  subtitleCell.value =
    'Mẹo: Dòng 2 ở sheet "Dữ liệu sản phẩm" là dòng mẫu minh họa. Bạn có thể ghi đè trực tiếp hoặc xóa dòng mẫu trước khi nhập.';
  subtitleCell.fill = solidFill(PALETTE.rowOdd);
  subtitleCell.font = { name: 'Arial', size: 9, italic: true, color: { argb: PALETTE.textMuted } };
  subtitleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  ws.getRow(2).height = 22;

  let rowIdx = 4;
  rowIdx = addGuideSectionHeader(ws, rowIdx, 'HƯỚNG DẪN NHẬP LIỆU CHI TIẾT');
  rowIdx = addTableHeader(ws, rowIdx, ['Tên cột', 'Yêu cầu', 'Mô tả chi tiết & Ví dụ']);

  const guideItems: [string, 'BẮT BUỘC' | 'TÙY CHỌN', string, number][] = [
    ['📦 Tên sản phẩm', 'BẮT BUỘC', 'Tên đầy đủ của sản phẩm công cụ.', 24],
    ['🏷️ Mã NSX (MPN)',
      'BẮT BUỘC',
      'Mã đầy đủ do nhà sản xuất cấp, chỉ gồm chữ, số, dấu . _ - (tối đa 50 ký tự). SKU được hệ thống tự ghép: {Mã danh mục}-{Mã thương hiệu}-{MPN}.',
      38,
    ],
    ['💰 Giá bán', 'BẮT BUỘC', 'Giá thực tế khách hàng trả (VNĐ). Ví dụ: 150000', 24],
    ['📉 Giá cũ', 'TÙY CHỌN', 'Giá niêm yết cũ. Nếu > Giá bán, hệ thống sẽ hiện gạch ngang (Sale).', 26],
    ['🔢 Tồn kho', 'BẮT BUỘC', 'Số lượng tồn kho ban đầu. Ví dụ: 100', 24],
    ['📂 ID Danh mục', 'BẮT BUỘC', 'Lấy mã ID số tương ứng ở bảng Danh mục phía dưới.', 24],
    ['🏢 ID Thương hiệu', 'BẮT BUỘC', 'Lấy mã ID số tương ứng ở bảng Thương hiệu phía dưới.', 24],
    ['🖼️ Ảnh chính', 'TÙY CHỌN', 'Tên file ảnh (ví dụ: m12-taro.jpg) hoặc URL ảnh (http...).', 24],
    ['📝 Mô tả ngắn', 'TÙY CHỌN', 'Mô tả tóm tắt đặc điểm nổi bật của sản phẩm.', 24],
    [
      '⚙️ Thông số',
      'TÙY CHỌN',
      'Định dạng: Tên: Giá trị (nhấn Alt + Enter để xuống dòng cho mỗi thông số; cũng hỗ trợ dấu | hoặc JSON cũ).',
      38,
    ],
    ['✨ Biến thể',
      'TÙY CHỌN',
      'Định dạng: Tên,Giá,Kho,MPN | Tên,Giá,Kho,MPN (dùng dấu | để tách các phân loại). MPN của từng biến thể là bắt buộc.',
      38,
    ],
    ['🖼️ Ảnh bổ sung', 'TÙY CHỌN', 'Tên file hoặc URL, cách nhau bởi dấu phẩy. Ví dụ: slide1.jpg, slide2.png', 28],
  ];

  guideItems.forEach(([colName, req, desc, height], idx) => {
    const row = ws.getRow(rowIdx++);
    row.height = height;
    const bg = idx % 2 === 0 ? PALETTE.rowEven : PALETTE.rowOdd;

    const c1 = row.getCell(1);
    c1.value = colName;
    c1.fill = solidFill(bg);
    c1.font = { name: 'Arial', size: 10, bold: true, color: { argb: PALETTE.textPrimary } };
    c1.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    applyThinBorder(c1);

    const c2 = row.getCell(2);
    c2.value = req;
    const isRequired = req === 'BẮT BUỘC';
    c2.fill = solidFill(isRequired ? PALETTE.requiredBg : PALETTE.optionalBg);
    c2.font = {
      name: 'Arial',
      size: 9,
      bold: true,
      color: { argb: isRequired ? PALETTE.requiredText : PALETTE.optionalText },
    };
    c2.alignment = { horizontal: 'center', vertical: 'middle' };
    applyThinBorder(c2);

    const c3 = row.getCell(3);
    c3.value = desc;
    c3.fill = solidFill(bg);
    c3.font = { name: 'Arial', size: 10, color: { argb: PALETTE.textPrimary } };
    c3.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    applyThinBorder(c3);
  });

  rowIdx += 1;
  rowIdx = addGuideSectionHeader(ws, rowIdx, '1. BẢNG TRA CỨU DANH MỤC SẢN PHẨM');
  rowIdx = addTableHeader(ws, rowIdx, ['ID số', 'Tên Danh mục', 'Ghi chú']);
  rowIdx = addLookupRows(
    ws,
    rowIdx,
    categories.map((c) => [c.id, c.fullName, `Copy ID vào cột F · Mã: ${c.code ?? '(chưa có)'}`]),
  );

  rowIdx += 1;
  rowIdx = addGuideSectionHeader(ws, rowIdx, '2. BẢNG TRA CỨU THƯƠNG HIỆU');
  rowIdx = addTableHeader(ws, rowIdx, ['ID số', 'Tên Thương hiệu', 'Ghi chú']);
  addLookupRows(
    ws,
    rowIdx,
    brands.map((b) => [b.id, b.name, `Copy ID vào cột G · Mã: ${b.code ?? '(chưa có)'}`]),
  );
}

function addGuideSectionHeader(ws: ExcelJS.Worksheet, rowIdx: number, title: string): number {
  ws.mergeCells(`A${rowIdx}:C${rowIdx}`);
  const cell = ws.getCell(`A${rowIdx}`);
  cell.value = title;
  cell.fill = solidFill(PALETTE.accentOrange);
  cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: PALETTE.headerText } };
  cell.alignment = { horizontal: 'left', vertical: 'middle', indent: 1 };
  ws.getRow(rowIdx).height = 26;
  return rowIdx + 1;
}

function addTableHeader(ws: ExcelJS.Worksheet, rowIdx: number, labels: [string, string, string]): number {
  const row = ws.getRow(rowIdx);
  row.height = 26;
  labels.forEach((label, idx) => {
    const cell = row.getCell(idx + 1);
    cell.value = label;
    cell.fill = solidFill(PALETTE.headerBg);
    cell.font = { name: 'Arial', size: 10, bold: true, color: { argb: PALETTE.headerText } };
    cell.alignment = { horizontal: idx <= 1 ? 'center' : 'left', vertical: 'middle' };
    applyThinBorder(cell, PALETTE.headerDivider);
  });
  return rowIdx + 1;
}

function addLookupRows(
  ws: ExcelJS.Worksheet,
  startRow: number,
  rows: [number, string, string][],
): number {
  let rowIdx = startRow;
  rows.forEach(([id, name, note], idx) => {
    const row = ws.getRow(rowIdx++);
    row.height = name.length > 48 ? 36 : 22; // tên danh mục dài thì tăng chiều cao để không bị cắt
    const bg = idx % 2 === 0 ? PALETTE.rowEven : PALETTE.rowOdd;

    const c1 = row.getCell(1);
    c1.value = id;
    c1.fill = solidFill(bg);
    c1.font = { name: 'Arial', size: 10, bold: true, color: { argb: PALETTE.accentOrange } };
    c1.alignment = { horizontal: 'center', vertical: 'middle' };
    applyThinBorder(c1);

    const c2 = row.getCell(2);
    c2.value = name;
    c2.fill = solidFill(bg);
    c2.font = { name: 'Arial', size: 10, color: { argb: PALETTE.textPrimary } };
    c2.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true };
    applyThinBorder(c2);

    const c3 = row.getCell(3);
    c3.value = note;
    c3.fill = solidFill(bg);
    c3.font = { name: 'Arial', size: 9, italic: true, color: { argb: PALETTE.textMuted } };
    c3.alignment = { horizontal: 'left', vertical: 'middle' };
    applyThinBorder(c3);
  });
  return rowIdx;
}

function solidFill(argb: string): ExcelJS.Fill {
  return { type: 'pattern', pattern: 'solid', fgColor: { argb } };
}

function applyThinBorder(cell: ExcelJS.Cell, color: string = PALETTE.border): void {
  cell.border = {
    top: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } },
  };
}
