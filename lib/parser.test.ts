import {
  parseCSV,
  normalizeCode,
  detectCodeType,
  parseDate,
  validateLineItem,
} from '@/lib/parser';

describe('Parser', () => {
  describe('parseCSV', () => {
    it('should parse CSV with standard format', () => {
      const csv = `serviceDate,code,description,units,charge
2024-01-15,99214,Office visit,1,185.00
2024-01-16,20610,Arthrocentesis,1,400.00`;

      const items = parseCSV(csv);
      expect(items.length).toBe(2);
      expect(items[0].code).toBe('99214');
      expect(items[0].chargeCents).toBe(18500);
      expect(items[1].code).toBe('20610');
    });

    it('should skip header row automatically', () => {
      const csv = `code,description,charge
99214,Office visit,185.00`;

      const items = parseCSV(csv);
      expect(items.length).toBe(1);
      expect(items[0].code).toBe('99214');
    });

    it('should handle missing dates', () => {
      const csv = `serviceDate,code,charge
,99214,185.00`;

      const items = parseCSV(csv);
      expect(items.length).toBe(1);
      expect(items[0].serviceDate).toBeUndefined();
    });

    it('should handle empty lines', () => {
      const csv = `code,charge
99214,185.00

20610,400.00`;

      const items = parseCSV(csv);
      expect(items.length).toBe(2);
    });
  });

  describe('normalizeCode', () => {
    it('should uppercase and remove spaces', () => {
      expect(normalizeCode('99 214')).toBe('99214');
      expect(normalizeCode('a1b2c')).toBe('A1B2C');
    });
  });

  describe('detectCodeType', () => {
    it('should detect CPT codes (5 digits)', () => {
      expect(detectCodeType('99214')).toBe('CPT');
      expect(detectCodeType('70450')).toBe('CPT');
    });

    it('should detect HCPCS codes (alphanumeric)', () => {
      expect(detectCodeType('J9999')).toBe('HCPCS');
      expect(detectCodeType('G0001')).toBe('HCPCS');
    });

    it('should return OTHER for non-standard codes', () => {
      expect(detectCodeType('ABC')).toBe('OTHER');
      expect(detectCodeType('1234')).toBe('OTHER');
    });
  });

  describe('parseDate', () => {
    it('should parse YYYY-MM-DD format', () => {
      const date = parseDate('2024-01-15');
      expect(date?.toISOString()).toContain('2024-01-15');
    });

    it('should parse MM/DD/YYYY format', () => {
      const date = parseDate('01/15/2024');
      expect(date?.toISOString()).toContain('2024-01-15');
    });

    it('should return undefined for invalid dates', () => {
      expect(parseDate('')).toBeUndefined();
      expect(parseDate('invalid')).toBeUndefined();
    });
  });

  describe('validateLineItem', () => {
    it('should validate correct items', () => {
      const item = {
        code: '99214',
        codeType: 'CPT' as const,
        units: 1,
        chargeCents: 18500,
      };

      const errors = validateLineItem(item);
      expect(errors.length).toBe(0);
    });

    it('should reject items with missing code', () => {
      const item = {
        code: '',
        codeType: 'CPT' as const,
        units: 1,
        chargeCents: 18500,
      };

      const errors = validateLineItem(item);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should reject items with negative charge', () => {
      const item = {
        code: '99214',
        codeType: 'CPT' as const,
        units: 1,
        chargeCents: -1000,
      };

      const errors = validateLineItem(item);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should reject items with zero/negative units', () => {
      const item = {
        code: '99214',
        codeType: 'CPT' as const,
        units: 0,
        chargeCents: 18500,
      };

      const errors = validateLineItem(item);
      expect(errors.length).toBeGreaterThan(0);
    });
  });
});
