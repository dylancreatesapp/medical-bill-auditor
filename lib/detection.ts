export interface LineItem {
  id: string;
  code: string;
  serviceDate: Date | null;
  units: number;
  chargeCents: bigint;
}

export interface DetectionFinding {
  lineItemId?: string;
  type: 'duplicate' | 'unbundling' | 'upcoding' | 'price_outlier';
  severity: 'low' | 'medium' | 'high';
  score: number; // 0-100
  title: string;
  explanation: string;
  suggestedScript: string;
  estimatedSavingsMinCents?: number;
  estimatedSavingsMaxCents?: number;
}

/**
 * Detect duplicate charges
 * Same code + same date + same units + same charge
 */
export function detectDuplicates(items: LineItem[]): DetectionFinding[] {
  const findings: DetectionFinding[] = [];
  const seen = new Map<string, LineItem[]>();

  for (const item of items) {
    const key = `${item.code}|${item.serviceDate}|${item.units}|${item.chargeCents}`;
    if (!seen.has(key)) {
      seen.set(key, []);
    }
    seen.get(key)!.push(item);
  }

  for (const [_, duplicates] of seen) {
    if (duplicates.length > 1) {
      for (let i = 1; i < duplicates.length; i++) {
        const dup = duplicates[i];
        const chargeDollars = Number(dup.chargeCents) / 100;
        findings.push({
          lineItemId: dup.id,
          type: 'duplicate',
          severity: 'high',
          score: 95,
          title: `Possible duplicate charge for ${dup.code}`,
          explanation: `This line item (${dup.code}, ${dup.serviceDate?.toDateString()}, ${dup.units} unit(s), $${chargeDollars.toFixed(2)}) appears ${duplicates.length} times with identical attributes. This may be a billing error.`,
          suggestedScript: `"I noticed this service was billed multiple times with identical details. Can you verify if this is a duplicate and remove the extra charges?"`,
          estimatedSavingsMinCents: Number(dup.chargeCents),
          estimatedSavingsMaxCents: Number(dup.chargeCents),
        });
      }
    }
  }

  return findings;
}

/**
 * Detect unbundling (multiple codes that are often billed together)
 * Uses configurable bundle rules
 */
export interface BundleGroup {
  id: string;
  name: string;
  codes: string[];
  description: string;
  rationale: string;
}

export function detectUnbundling(
  items: LineItem[],
  bundles: BundleGroup[]
): DetectionFinding[] {
  const findings: DetectionFinding[] = [];
  const codes = new Set(items.map(i => i.code));

  for (const bundle of bundles) {
    const bundleCodes = bundle.codes.filter(c => codes.has(c));
    if (bundleCodes.length > 1) {
      // Multiple codes from same bundle appear on same bill
      const bundleItems = items.filter(i => bundleCodes.includes(i.code));
      let totalCharge = BigInt(0);
      for (const item of bundleItems) {
        totalCharge += item.chargeCents;
      }
      const totalChargeNum = Number(totalCharge);

      for (const item of bundleItems) {
        findings.push({
          lineItemId: item.id,
          type: 'unbundling',
          severity: 'medium',
          score: 65,
          title: `Possible unbundling: ${bundle.name}`,
          explanation: `Code ${item.code} appears on the same bill as other codes in the "${bundle.name}" bundle (${bundleCodes.join(', ')}). These services are typically packaged together. The total charge for this bundle is $${(totalChargeNum / 100).toFixed(2)}. Verify with your provider that unbundling is appropriate.`,
          suggestedScript: `"I see multiple codes related to ${bundle.name} billed separately. These services are typically bundled together. Can you explain why they're unbundled, or provide a bundled rate?"`,
          estimatedSavingsMinCents: Math.round(totalChargeNum * 0.1), // 10% potential savings
          estimatedSavingsMaxCents: Math.round(totalChargeNum * 0.3), // 30% potential savings
        });
      }
    }
  }

  return findings;
}

/**
 * Detect possible upcoding
 * Higher-level codes from the same family without supporting details
 */
export interface CodeFamily {
  id: string;
  name: string;
  orderedCodes: string[]; // From lowest to highest level
  notes?: string;
}

export interface RateEntry {
  code: string;
  minCents: bigint;
  medianCents: bigint;
  maxCents: bigint;
}

export function detectUpcoding(
  items: LineItem[],
  families: CodeFamily[]
): DetectionFinding[] {
  const findings: DetectionFinding[] = [];

  for (const family of families) {
    const familyItems = items.filter(i => family.orderedCodes.includes(i.code));
    if (familyItems.length === 0) continue;

    // Find highest code used
    const usedIndices = familyItems.map(i =>
      family.orderedCodes.indexOf(i.code)
    );
    const maxIndex = Math.max(...usedIndices);

    // Flag if highest level is used without context
    if (maxIndex === family.orderedCodes.length - 1) {
      const highestItem = familyItems.find(
        i => family.orderedCodes.indexOf(i.code) === maxIndex
      );
      if (highestItem) {
        const chargeNum = Number(highestItem.chargeCents);
        findings.push({
          lineItemId: highestItem.id,
          type: 'upcoding',
          severity: 'medium',
          score: 60,
          title: `Possible upcoding: ${family.name}`,
          explanation: `Code ${highestItem.code} is the highest-level code in the ${family.name} family. Without supporting documentation (e.g., complexity factors, multiple components), this may be upcoding. Verify the charge is appropriate.`,
          suggestedScript: `"Code ${highestItem.code} seems to be the highest level in this family. Can you provide the clinical documentation supporting the use of this code instead of a lower level?"`,
          estimatedSavingsMinCents: Math.round(chargeNum * 0.15),
          estimatedSavingsMaxCents: Math.round(chargeNum * 0.4),
        });
      }
    }
  }

  return findings;
}

/**
 * Detect price outliers
 * Compare against reference rate table
 */
export function detectPriceOutliers(
  items: LineItem[],
  rateEntries: RateEntry[],
  outlierThresholdMultiplier: number = 2
): DetectionFinding[] {
  const findings: DetectionFinding[] = [];
  const rateMap = new Map<string, RateEntry>();

  for (const rate of rateEntries) {
    if (!rateMap.has(rate.code)) {
      rateMap.set(rate.code, rate);
    }
  }

  for (const item of items) {
    const rate = rateMap.get(item.code);
    if (!rate) continue; // No rate for this code

    const chargeNumCents = Number(item.chargeCents);
    const chargePerUnitCents = chargeNumCents / item.units;
    const maxAcceptableCents = Math.max(
      Number(rate.maxCents),
      Number(rate.medianCents) * outlierThresholdMultiplier
    );

    if (chargePerUnitCents > maxAcceptableCents) {
      const savingsCents = Math.round((chargePerUnitCents - Number(rate.medianCents)) * item.units);
      const maxDiff = Math.round((chargePerUnitCents - Number(rate.minCents)) * item.units);

      findings.push({
        lineItemId: item.id,
        type: 'price_outlier',
        severity: 'high',
        score: 85,
        title: `Price outlier: ${item.code}`,
        explanation: `Code ${item.code} is charged at $${(chargePerUnitCents / 100).toFixed(2)} per unit, which exceeds the reference maximum of $${(Number(rate.maxCents) / 100).toFixed(2)}. Fair market median is $${(Number(rate.medianCents) / 100).toFixed(2)}. Potential overcharge: $${(savingsCents / 100).toFixed(2)}.`,
        suggestedScript: `"I found that code ${item.code} is charged at $${(chargePerUnitCents / 100).toFixed(2)} per unit here, but the fair market rate is around $${(Number(rate.medianCents) / 100).toFixed(2)}. Can you adjust this to match the market rate or explain the difference?"`,
        estimatedSavingsMinCents: savingsCents,
        estimatedSavingsMaxCents: maxDiff,
      });
    }
  }

  return findings;
}

/**
 * Run all detection rules
 */
export function runDetectionEngine(
  items: LineItem[],
  rateEntries: RateEntry[],
  bundles: BundleGroup[],
  families: CodeFamily[]
): DetectionFinding[] {
  const findings: DetectionFinding[] = [];

  findings.push(...detectDuplicates(items));
  findings.push(...detectUnbundling(items, bundles));
  findings.push(...detectUpcoding(items, families));
  findings.push(...detectPriceOutliers(items, rateEntries));

  return findings;
}
