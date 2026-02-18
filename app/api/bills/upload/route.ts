import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { parseCSV, validateLineItem, parsePDFToText } from '@/lib/parser';

// CRITICAL: Force Node.js runtime for pdf-parse and file handling
export const runtime = 'nodejs';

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
    console.log(`📤 Upload started: ${filename} (${file.size} bytes, type: ${fileType})`);
    
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    console.log(`📦 Buffer created: ${buffer.length} bytes`);
    
    let content = '';

    // Extract text based on file type
    try {
      if (fileType === 'csv') {
        console.log(`📄 Processing CSV file...`);
        content = buffer.toString('utf-8');
      } else if (fileType === 'pdf') {
        console.log(`📄 Processing PDF file: ${filename}`);
        content = await parsePDFToText(buffer);
      }
      console.log(`✅ Text extraction complete: ${content.length} chars extracted`);
    } catch (extractError) {
      const errorMsg = extractError instanceof Error ? extractError.message : 'Failed to extract text from file';
      console.error(`❌ Text extraction failed for ${filename}:`, errorMsg);
      return NextResponse.json(
        { 
          error: errorMsg,
          step: 'text_extraction',
          fileSize: file.size,
          fileType: fileType
        },
        { status: 400 }
      );
    }

    if (!content.trim()) {
      console.warn(`⚠️ No content extracted from ${filename}`);
      return NextResponse.json(
        { 
          error: 'No text content could be extracted from the file. The PDF may be image-only (scanned). Try converting to PDF with better quality or upload as CSV.',
          step: 'empty_content',
          extractedLength: content.length
        },
        { status: 400 }
      );
    }

    console.log(`📊 Content stats: ${content.length} chars, ${content.split('\n').length} lines`);

    // Parse extracted text as CSV-like format
    let parsedItems: any[] = [];
    parsedItems = parseCSV(content);

    console.log(`✅ CSV parsing complete: ${parsedItems.length} items found`);
    if (parsedItems.length > 0) {
      console.log(`First item:`, JSON.stringify(parsedItems[0], null, 2));
    }

    if (parsedItems.length === 0) {
      console.warn(`⚠️ No items parsed from ${filename}`);
      return NextResponse.json(
        { 
          error: 'No line items could be extracted from the file. Ensure the file contains a table with medical codes and charges.',
          step: 'no_items_parsed',
          contentSample: content.substring(0, 200)
        },
        { status: 400 }
      );
    }

    // Validate items
    console.log(`🔍 Validating ${parsedItems.length} items...`);
    const validItems = parsedItems.filter(item => {
      const errors = validateLineItem(item);
      if (errors.length > 0) {
        console.warn(`  ❌ Item ${item.code}: ${errors.join(', ')}`);
      }
      return errors.length === 0;
    });

    console.log(`✅ Validation complete: ${validItems.length}/${parsedItems.length} valid items`);

    if (validItems.length === 0) {
      console.error(`❌ No valid items after validation`);
      return NextResponse.json(
        { 
          error: 'No valid line items after validation. Check that codes and charges are properly formatted.',
          step: 'validation_failed',
          invalidItemCount: parsedItems.length,
          validItemCount: validItems.length
        },
        { status: 400 }
      );
    }

    // Create bill in database
    console.log(`💾 Creating bill in database with ${validItems.length} items...`);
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

    console.log(`✅ Bill created successfully: ID=${bill.id}, items=${bill.lineItems.length}`);
    return NextResponse.json({
      id: bill.id,
      filename: bill.filename,
      lineItemCount: bill.lineItems.length,
      message: `Bill uploaded with ${bill.lineItems.length} line items`,
    });
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error('❌ Upload error:', errorMsg, error);
    return NextResponse.json(
      { 
        error: errorMsg,
        step: 'general_error',
        timestamp: new Date().toISOString()
      },
      { status: 500 }
    );
  }
}
