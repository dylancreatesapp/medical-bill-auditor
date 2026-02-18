export interface ParsedLineItem {
  serviceDate?: Date;
  code: string;
  codeType: 'CPT' | 'HCPCS' | 'OTHER';
  modifier?: string;
  description?: string;
  units: number;
  chargeCents: number;
}

/**
 * Parse CSV content from file or text
 * Expected format: serviceDate, code, description, units, charge
 * Dates can be empty, codes are required
 */
export function parseCSV(content: string): ParsedLineItem[] {
  const lines = content.trim().split('\n');
  const items: ParsedLineItem[] = [];

  // Skip header if present
  let startIdx = 0;
  if (lines[0] && lines[0].toLowerCase().includes('code')) {
    startIdx = 1;
  }

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    const parts = line.split(',').map(p => p.trim());
    if (parts.length < 2) continue; // Need at least code and charge

    try {
      const code = parts[1]?.toUpperCase() || '';
      if (!code) continue;

      const charge = parseFloat(parts[parts.length - 1] || '0');
      const chargeCents = Math.round(charge * 100);

      // Skip if charge is invalid (NaN or 0)
      if (isNaN(chargeCents) || chargeCents <= 0) {
        console.warn(`Skipping line ${i}: invalid or zero charge`);
        continue;
      }

      const units = parts.length > 3 ? parseFloat(parts[parts.length - 2] || '1') : 1;

      items.push({
        serviceDate: parts[0] ? parseDate(parts[0]) : undefined,
        code,
        codeType: detectCodeType(code),
        description: parts[2] || undefined,
        units: isNaN(units) ? 1 : units,
        chargeCents,
      });
    } catch (e) {
      console.error(`Failed to parse line ${i}:`, line, e);
    }
  }

  return items;
}

/**
 * Extract text from PDF using pdf-parse
 */
export async function parsePDFToText(buffer: Buffer): Promise<string> {
  try {
    const pdfParse = (await import('pdf-parse')).default;
    const data = await pdfParse(buffer);
    return data.text || '';
  } catch (error) {
    console.error('PDF parsing error:', error);
    throw new Error('Failed to extract text from PDF. Ensure the file is a valid PDF.');
  }
}

/**
 * Extract text from image using Tesseract.js OCR
 */
export async function parseImageToText(buffer: Buffer): Promise<string> {
  try {
    const Tesseract = require('tesseract.js');
    const worker = await Tesseract.createWorker();
    
    // Convert buffer to base64 for Tesseract
    const base64 = buffer.toString('base64');
    const dataUrl = `data:image/png;base64,${base64}`;
    
    const result = await worker.recognize(dataUrl);
    const text = result.data.text || '';
    
    await worker.terminate();
    return text;
  } catch (error) {
    console.error('Image OCR error:', error);
    throw new Error('Failed to extract text from image. Ensure the file is a valid image (JPG, PNG, etc).');
  }
}

/**
 * Normalize CPT/HCPCS codes
 */
export function normalizeCode(code: string): string {
  return code
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[^0-9A-Z]/g, '');
}

/**
 * Detect if code is CPT (5 digits) or HCPCS (alphanumeric)
 */
export function detectCodeType(code: string): 'CPT' | 'HCPCS' | 'OTHER' {
  const normalized = normalizeCode(code);
  if (/^\d{5}$/.test(normalized)) return 'CPT';
  if (/^[A-Z0-9]{5}$/.test(normalized)) return 'HCPCS';
  return 'OTHER';
}

/**
 * Parse date from various formats
 */
export function parseDate(dateStr: string): Date | undefined {
  if (!dateStr) return undefined;

  // Try common formats
  const formats = [
    /(\d{4})-(\d{2})-(\d{2})/, // YYYY-MM-DD
    /(\d{2})\/(\d{2})\/(\d{4})/, // MM/DD/YYYY
    /(\d{2})-(\d{2})-(\d{4})/, // MM-DD-YYYY
  ];

  for (const format of formats) {
    const match = dateStr.match(format);
    if (match) {
      if (format === formats[0]) {
        return new Date(`${match[1]}-${match[2]}-${match[3]}`);
      } else if (format === formats[1]) {
        return new Date(`${match[3]}-${match[1]}-${match[2]}`);
      } else {
        return new Date(`${match[3]}-${match[1]}-${match[2]}`);
      }
    }
  }

  return undefined;
}

/**
 * Validate line item data
 */
export function validateLineItem(item: ParsedLineItem): string[] {
  const errors: string[] = [];

  if (!item.code || item.code.length === 0) {
    errors.push('Code is required');
  }

  if (item.chargeCents < 0) {
    errors.push('Charge must be non-negative');
  }

  if (item.units <= 0) {
    errors.push('Units must be positive');
  }

  return errors;
}
