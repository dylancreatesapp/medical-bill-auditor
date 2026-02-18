import {
  detectDuplicates,
  detectUnbundling,
  detectUpcoding,
  detectPriceOutliers,
  BundleGroup,
  CodeFamily,
} from '@/lib/detection';
import { LineItem, RateEntry } from '@prisma/client';

describe('Detection Engine', () => {
  describe('detectDuplicates', () => {
    it('should find duplicate charges with identical attributes', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(18500),
        },
        {
          id: '2',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(18500),
        },
      ];

      const findings = detectDuplicates(items);
      expect(findings.length).toBeGreaterThan(0);
      expect(findings[0].type).toBe('duplicate');
      expect(findings[0].severity).toBe('high');
    });

    it('should not flag different charges as duplicates', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(18500),
        },
        {
          id: '2',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(19000),
        },
      ];

      const findings = detectDuplicates(items);
      expect(findings.length).toBe(0);
    });
  });

  describe('detectUnbundling', () => {
    it('should flag when multiple codes from same bundle appear', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(18500),
        },
        {
          id: '2',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '20610',
          codeType: 'CPT',
          modifier: null,
          description: 'Arthrocentesis',
          units: 1,
          chargeCents: BigInt(40000),
        },
      ];

      const bundles: BundleGroup[] = [
        {
          id: 'surgery-bundle',
          name: 'Surgical Services',
          codes: ['99214', '20610', '99215'],
          description: 'E&M + Surgery',
          rationale: 'Should not be unbundled',
        },
      ];

      const findings = detectUnbundling(items, bundles);
      expect(findings.length).toBeGreaterThan(0);
      expect(findings[0].type).toBe('unbundling');
    });
  });

  describe('detectUpcoding', () => {
    it('should flag highest-level code without context', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99215',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit - high complexity',
          units: 1,
          chargeCents: BigInt(25000),
        },
      ];

      const families: CodeFamily[] = [
        {
          id: 'em-family',
          name: 'E&M',
          orderedCodes: ['99211', '99212', '99213', '99214', '99215'],
          notes: 'Ordered by complexity',
        },
      ];

      const findings = detectUpcoding(items, families);
      expect(findings.length).toBeGreaterThan(0);
      expect(findings[0].type).toBe('upcoding');
    });

    it('should not flag mid-level codes', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99213',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit - moderate complexity',
          units: 1,
          chargeCents: BigInt(12500),
        },
      ];

      const families: CodeFamily[] = [
        {
          id: 'em-family',
          name: 'E&M',
          orderedCodes: ['99211', '99212', '99213', '99214', '99215'],
          notes: 'Ordered by complexity',
        },
      ];

      const findings = detectUpcoding(items, families);
      expect(findings.length).toBe(0);
    });
  });

  describe('detectPriceOutliers', () => {
    it('should flag charges exceeding reference max', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(50000),
        },
      ];

      const rates: RateEntry[] = [
        {
          id: '1',
          rateTableId: 'table1',
          code: '99214',
          description: 'Office visit',
          minCents: BigInt(11000),
          medianCents: BigInt(18000),
          maxCents: BigInt(25000),
          source: 'CMS',
        },
      ];

      const findings = detectPriceOutliers(items, rates);
      expect(findings.length).toBeGreaterThan(0);
      expect(findings[0].type).toBe('price_outlier');
    });

    it('should not flag charges within acceptable range', () => {
      const items: LineItem[] = [
        {
          id: '1',
          billId: 'bill1',
          serviceDate: new Date('2024-01-15'),
          code: '99214',
          codeType: 'CPT',
          modifier: null,
          description: 'Office visit',
          units: 1,
          chargeCents: BigInt(18000),
        },
      ];

      const rates: RateEntry[] = [
        {
          id: '1',
          rateTableId: 'table1',
          code: '99214',
          description: 'Office visit',
          minCents: BigInt(11000),
          medianCents: BigInt(18000),
          maxCents: BigInt(25000),
          source: 'CMS',
        },
      ];

      const findings = detectPriceOutliers(items, rates);
      expect(findings.length).toBe(0);
    });
  });
});
