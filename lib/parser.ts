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
 * Handles: comma-separated, tab-separated, multi-space separated
 */
export function parseCSV(content: string): ParsedLineItem[] {
  const lines = content.trim().split('\n');
  const items: ParsedLineItem[] = [];

  // Skip header if present
  let startIdx = 0;
  if (lines[0] && (lines[0].toLowerCase().includes('code') || lines[0].toLowerCase().includes('service'))) {
    startIdx = 1;
  }

  for (let i = startIdx; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue;

    // Try different delimiters: comma, tab, or multiple spaces
    let parts: string[] = [];
    if (line.includes('\t')) {
      parts = line.split('\t').map(p => p.trim());
    } else if (line.includes(',')) {
      parts = line.split(',').map(p => p.trim());
    } else {
      // Try multi-space delimiter
      parts = line.split(/\s{2,}/).map(p => p.trim());
    }
    
    if (parts.length < 2) continue; // Need at least code and charge

    try {
      // Try to find code and charge in the parts
      // Code is typically numeric (5 digits for CPT) or alphanumeric (HCPCS)
      let code = '';
      let codeIdx = -1;
      let charge = 0;
      let chargeIdx = -1;

      // Find code (first column that looks like a medical code)
      for (let j = 0; j < Math.min(3, parts.length); j++) {
        const part = parts[j];
        if (/^\d{5}$|^[A-Z]\d{4}[A-Z]?$|^[A-Z]{2}\d{4}$/.test(part)) {
          code = part.toUpperCase();
          codeIdx = j;
          break;
        }
      }

      if (!code) continue; // Skip if no valid code found

      // Find charge (first column that looks like a dollar amount)
      for (let j = Math.max(0, codeIdx + 1); j < parts.length; j++) {
        const part = parts[j];
        const num = parseFloat(part.replace(/[$,]/g, ''));
        if (!isNaN(num) && num > 0) {
          charge = num;
          chargeIdx = j;
          break;
        }
      }

      if (charge <= 0) continue; // Skip if no valid charge

      const chargeCents = Math.round(charge * 100);
      if (isNaN(chargeCents) || chargeCents <= 0) {
        console.warn(`Skipping line ${i}: invalid or zero charge`);
        continue;
      }

      // Try to extract other fields
      const serviceDate = codeIdx > 0 ? parseDate(parts[0]) : undefined;
      const description = codeIdx + 1 < chargeIdx ? parts[codeIdx + 1] : undefined;
      let units = 1;
      
      // If there's a field between code and charge, try parsing as units
      if (chargeIdx > codeIdx + 1) {
        const unitStr = parts[codeIdx + 1];
        const parsed = parseFloat(unitStr);
        if (!isNaN(parsed) && parsed > 0) {
          units = parsed;
        }
      }

      items.push({
        serviceDate,
        code,
        codeType: detectCodeType(code),
        description,
        units,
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
 * Note: This is limited and may not work well for complex scanned documents
 */
export async function parseImageToText(_buffer: Buffer): Promise<string> {
  // Tesseract.js doesn't work reliably in server-side Node.js
  // Provide helpful guidance instead
  throw new Error(
    'Image OCR is not supported in this version. Please convert your image to PDF first using an online tool or your camera app, then upload the PDF. ' +
    'Alternatively, you can crop the bill table and save as CSV directly.'
  );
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
