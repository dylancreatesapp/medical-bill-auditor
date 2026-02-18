import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { parseCSV, validateLineItem } from '@/lib/parser';

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '20mb',
    },
  },
};

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }

    const filename = file.name;
    const fileType = filename.endsWith('.csv') ? 'csv' : filename.endsWith('.pdf') ? 'pdf' : 'unknown';

    if (!['csv', 'pdf'].includes(fileType)) {
      return NextResponse.json(
        { error: 'Only CSV and PDF files are supported' },
        { status: 400 }
      );
    }

    // Read file content
    const buffer = Buffer.from(await file.arrayBuffer());
    const content = buffer.toString('utf-8');

    // Parse based on file type
    let parsedItems = [];
    if (fileType === 'csv') {
      parsedItems = parseCSV(content);
    } else if (fileType === 'pdf') {
      // For PDF, we'll do basic text extraction
      // In production, use pdf-parse or similar
      parsedItems = parseCSV(content); // Simple fallback
    }

    if (parsedItems.length === 0) {
      return NextResponse.json(
        { error: 'No line items could be extracted from the file' },
        { status: 400 }
      );
    }

    // Validate items
    const validItems = parsedItems.filter(item => {
      const errors = validateLineItem(item);
      return errors.length === 0;
    });

    if (validItems.length === 0) {
      return NextResponse.json(
        { error: 'No valid line items after validation' },
        { status: 400 }
      );
    }

    // Create bill in database
    const bill = await prisma.bill.create({
      data: {
        filename,
        fileType,
        notes: `Imported from ${fileType.toUpperCase()} file`,
        lineItems: {
          createMany: {
            data: validItems.map(item => ({
              serviceDate: item.serviceDate || undefined,
              code: item.code,
              codeType: item.codeType,
              modifier: item.modifier,
              description: item.description,
              units: item.units,
              chargeCents: BigInt(item.chargeCents),
            })),
          },
        },
      },
      include: {
        lineItems: true,
      },
    });

    return NextResponse.json({
      id: bill.id,
      filename: bill.filename,
      lineItemCount: bill.lineItems.length,
      message: `Bill uploaded with ${bill.lineItems.length} line items`,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to process upload' },
      { status: 500 }
    );
  }
}
