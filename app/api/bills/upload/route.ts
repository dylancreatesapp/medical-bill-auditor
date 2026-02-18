import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { parseCSV, validateLineItem, parsePDFToText } from '@/lib/parser';

function getFileType(filename: string): 'csv' | 'pdf' | 'unknown' {
  const ext = filename.toLowerCase().split('.').pop() || '';
  if (ext === 'csv') return 'csv';
  if (ext === 'pdf') return 'pdf';
  return 'unknown';
}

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
    const fileType = getFileType(filename);

    if (!['csv', 'pdf'].includes(fileType)) {
      return NextResponse.json(
        { error: 'Unsupported file format. Supported formats: CSV, PDF. For image scans, please convert to PDF using your phone camera app or an online converter.' },
        { status: 400 }
      );
    }

    // Read file content
    const buffer = Buffer.from(await file.arrayBuffer());
    let content = '';

    // Extract text based on file type
    try {
      if (fileType === 'csv') {
        content = buffer.toString('utf-8');
      } else if (fileType === 'pdf') {
        console.log(`Extracting text from PDF: ${filename}`);
        content = await parsePDFToText(buffer);
      }
    } catch (extractError) {
      const errorMsg = extractError instanceof Error ? extractError.message : 'Failed to extract text from file';
      console.error(`Text extraction failed for ${filename}:`, errorMsg);
      return NextResponse.json(
        { error: errorMsg },
        { status: 400 }
      );
    }

    if (!content.trim()) {
      return NextResponse.json(
        { error: 'No text content could be extracted from the file. Ensure the file is readable and contains medical billing information.' },
        { status: 400 }
      );
    }

    console.log(`Extracted content length: ${content.length}`);
    console.log(`First 500 chars: ${content.substring(0, 500)}`);

    // Parse extracted text as CSV-like format
    let parsedItems: any[] = [];
    parsedItems = parseCSV(content);

    console.log(`Parsed items: ${parsedItems.length}`);
    if (parsedItems.length > 0) {
      console.log(`First item:`, parsedItems[0]);
    }

    if (parsedItems.length === 0) {
      return NextResponse.json(
        { error: 'No line items could be extracted from the file. Ensure the file contains a table with medical codes and charges.' },
        { status: 400 }
      );
    }

    // Validate items
    const validItems = parsedItems.filter(item => {
      const errors = validateLineItem(item);
      if (errors.length > 0) {
        console.log(`Item validation errors for ${item.code}:`, errors);
      }
      return errors.length === 0;
    });

    console.log(`Valid items after validation: ${validItems.length}`);

    if (validItems.length === 0) {
      return NextResponse.json(
        { error: 'No valid line items after validation. Check that codes and charges are properly formatted.' },
        { status: 400 }
      );
    }

    // Create bill in database
    const bill = await prisma.bill.create({
      data: {
        filename,
        fileType,
        notes: `Imported from ${fileType.charAt(0).toUpperCase() + fileType.slice(1)} file`,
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
      { error: error instanceof Error ? error.message : 'Failed to process upload' },
      { status: 500 }
    );
  }
}
