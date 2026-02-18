import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { parseCSV, validateLineItem } from '@/lib/parser';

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

    if (fileType === 'pdf') {
      return NextResponse.json(
        { error: 'PDF files are not yet supported. Please convert your PDF to CSV format and upload again. You can extract line items from your bill PDF and save as CSV using Excel, Google Sheets, or similar tools.' },
        { status: 400 }
      );
    }

    if (fileType !== 'csv') {
      return NextResponse.json(
        { error: 'Only CSV files are supported' },
        { status: 400 }
      );
    }

    // Read file content
    const buffer = Buffer.from(await file.arrayBuffer());
    const content = buffer.toString('utf-8');

    // Parse CSV
    let parsedItems: any[] = [];
    parsedItems = parseCSV(content);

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
