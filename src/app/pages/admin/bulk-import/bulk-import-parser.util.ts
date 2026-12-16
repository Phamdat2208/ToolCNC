export interface SpecItem {
  key: string;
  value: string;
}

export interface ParsedSpecificationsResult {
  json: string;
  items: SpecItem[];
  warnings: string[];
}

export interface ParsedVariant {
  variantName: string;
  price: number;
  stock: number;
  manufacturerCode: string;
}

/**
 * Parses the Excel variants cell "Tên,Giá,Kho,MPN | Tên,Giá,Kho,MPN".
 * Missing price/stock fall back to the defaults. A missing MPN becomes an empty string
 * so the preview can flag it. Entries without a name are dropped.
 */
export function parseVariantsWithMpn(raw: string, defaultPrice = 0, defaultStock = 0): ParsedVariant[] {
  if (!raw || raw.trim() === '') return [];

  return raw
    .split('|')
    .map(entry => {
      const parts = entry.split(',');
      const priceText = parts[1]?.trim();
      const stockText = parts[2]?.trim();
      return {
        variantName: parts[0]?.trim() ?? '',
        price: priceText ? Number(priceText) : defaultPrice,
        stock: stockText ? Number(stockText) : defaultStock,
        manufacturerCode: parts[3]?.trim() ?? ''
      };
    })
    .filter(variant => variant.variantName);
}

const SPEC_SEPARATORS = [':', '=', '\t'] as const;

/**
 * Parses a raw Excel specifications cell into normalized SpecItem[] JSON,
 * supporting multi-line text, pipe-separated pairs, and legacy JSON formats.
 */
export function parseSpecificationsWithWarnings(raw: unknown): ParsedSpecificationsResult {
  if (raw === null || raw === undefined) {
    return { json: '[]', items: [], warnings: [] };
  }

  const trimmed = String(raw).trim();
  if (!trimmed) {
    return { json: '[]', items: [], warnings: [] };
  }

  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    const jsonItems = tryParseJsonSpecs(trimmed);
    if (jsonItems !== null) {
      return {
        json: JSON.stringify(jsonItems),
        items: jsonItems,
        warnings: []
      };
    }
  }

  const items: SpecItem[] = [];
  const warnings: string[] = [];

  for (const segment of trimmed.split(/\r?\n|\|/)) {
    const line = segment.trim();
    if (!line) continue;

    const parsed = splitKeyValueLine(line);
    if (parsed) {
      items.push(parsed);
    } else {
      warnings.push(line);
    }
  }

  return {
    json: JSON.stringify(items),
    items,
    warnings
  };
}

function tryParseJsonSpecs(text: string): SpecItem[] | null {
  try {
    const parsed: unknown = JSON.parse(text);

    if (Array.isArray(parsed)) {
      return parsed
        .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
        .map(entry => ({
          key: String(entry['key'] ?? '').trim(),
          value: String(entry['value'] ?? '').trim()
        }))
        .filter(item => item.key.length > 0);
    }

    if (typeof parsed === 'object' && parsed !== null) {
      return Object.entries(parsed)
        .map(([key, value]) => ({
          key: key.trim(),
          value: String(value ?? '').trim()
        }))
        .filter(item => item.key.length > 0);
    }
  } catch {
    // Not valid JSON; fall back to line-based parsing.
  }

  return null;
}

function splitKeyValueLine(line: string): SpecItem | null {
  for (const separator of SPEC_SEPARATORS) {
    const idx = line.indexOf(separator);
    if (idx === -1) continue;

    const key = line.slice(0, idx).trim();
    if (!key) return null;

    const value = line.slice(idx + 1).trim();
    return { key, value };
  }

  return null;
}
