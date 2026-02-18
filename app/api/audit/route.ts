import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { runDetectionEngine, DetectionFinding } from '@/lib/detection';
import { loadBundleRules, loadFamilyRules } from '@/lib/rules-loader';

export async function POST(request: NextRequest) {
  try {
    const { billId, rateTableId } = await request.json();

    if (!billId) {
      return NextResponse.json(
        { error: 'billId is required' },
        { status: 400 }
      );
    }

    // Get bill with line items
    const bill = await prisma.bill.findUnique({
      where: { id: billId },
      include: {
        lineItems: true,
        findings: true,
      },
    });

    if (!bill) {
      return NextResponse.json(
        { error: 'Bill not found' },
        { status: 404 }
      );
    }

    // Get rate entries if rate table is specified
    let rateEntries = [];
    if (rateTableId) {
      rateEntries = await prisma.rateEntry.findMany({
        where: { rateTableId },
      });
    }

    // Clear existing findings
    await prisma.finding.deleteMany({
      where: { billId },
    });

    // Load rules
    const bundles = loadBundleRules();
    const families = loadFamilyRules();

    // Run detection engine
    const detectedFindings = runDetectionEngine(
      bill.lineItems,
      rateEntries,
      bundles,
      families
    );

    // Store findings in database
    const savedFindings = await Promise.all(
      detectedFindings.map(finding =>
        prisma.finding.create({
          data: {
            billId,
            lineItemId: finding.lineItemId,
            type: finding.type,
            severity: finding.severity,
            score: finding.score,
            title: finding.title,
            explanation: finding.explanation,
            suggestedScript: finding.suggestedScript,
            estimatedSavingsMinCents: finding.estimatedSavingsMinCents
              ? BigInt(finding.estimatedSavingsMinCents)
              : null,
            estimatedSavingsMaxCents: finding.estimatedSavingsMaxCents
              ? BigInt(finding.estimatedSavingsMaxCents)
              : null,
          },
        })
      )
    );

    // Calculate summary
    const summary = {
      totalLineItems: bill.lineItems.length,
      totalChargeCents: bill.lineItems.reduce((sum, item) => sum + item.chargeCents, BigInt(0)),
      findingsCount: savedFindings.length,
      findingsByType: {
        duplicate: savedFindings.filter(f => f.type === 'duplicate').length,
        unbundling: savedFindings.filter(f => f.type === 'unbundling').length,
        upcoding: savedFindings.filter(f => f.type === 'upcoding').length,
        price_outlier: savedFindings.filter(f => f.type === 'price_outlier').length,
      },
      estimatedTotalSavingsMinCents: savedFindings.reduce((sum, f) => {
        return sum + (f.estimatedSavingsMinCents ? Number(f.estimatedSavingsMinCents) : 0);
      }, 0),
      estimatedTotalSavingsMaxCents: savedFindings.reduce((sum, f) => {
        return sum + (f.estimatedSavingsMaxCents ? Number(f.estimatedSavingsMaxCents) : 0);
      }, 0),
    };

    return NextResponse.json({
      billId,
      summary,
      findings: savedFindings,
    });
  } catch (error) {
    console.error('Audit error:', error);
    return NextResponse.json(
      { error: 'Failed to run audit' },
      { status: 500 }
    );
  }
}
