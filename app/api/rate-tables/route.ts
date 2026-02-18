import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';
import { parseCSV } from '@/lib/parser';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Get single rate table with entries
      const table = await prisma.rateTable.findUnique({
        where: { id },
        include: { entries: true },
      });

      if (!table) {
        return NextResponse.json(
          { error: 'Rate table not found' },
          { status: 404 }
        );
      }

      return NextResponse.json(table);
    } else {
      // Get all rate tables
      const tables = await prisma.rateTable.findMany({
        include: {
          entries: { select: { id: true } },
        },
        orderBy: { createdAt: 'desc' },
      });

      return NextResponse.json(tables);
    }
  } catch (error) {
    console.error('Fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch rate tables' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const name = formData.get('name') as string;
    const region = formData.get('region') as string | null;
    const file = formData.get('file') as File;

    if (!name) {
      return NextResponse.json(
        { error: 'Name is required' },
        { status: 400 }
      );
    }

    if (!file) {
      return NextResponse.json(
        { error: 'CSV file is required' },
        { status: 400 }
      );
    }

    // Parse CSV
    const buffer = Buffer.from(await file.arrayBuffer());
    const content = buffer.toString('utf-8');
    const lines = content.trim().split('\n');

    // Skip header
    const entries = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const parts = line.split(',').map(p => p.trim());
      if (parts.length < 6) continue; // code, desc, region?, min, median, max

      const code = parts[0];
      const minCents = Math.round(parseFloat(parts[parts.length - 3]) * 100);
      const medianCents = Math.round(parseFloat(parts[parts.length - 2]) * 100);
      const maxCents = Math.round(parseFloat(parts[parts.length - 1]) * 100);

      entries.push({
        code,
        description: parts[1] || undefined,
        minCents: BigInt(minCents),
        medianCents: BigInt(medianCents),
        maxCents: BigInt(maxCents),
      });
    }

    if (entries.length === 0) {
      return NextResponse.json(
        { error: 'No valid entries found in CSV' },
        { status: 400 }
      );
    }

    // Create rate table
    const table = await prisma.rateTable.create({
      data: {
        name,
        region: region || undefined,
        entries: {
          createMany: {
            data: entries,
          },
        },
      },
      include: { entries: true },
    });

    return NextResponse.json({
      id: table.id,
      name: table.name,
      entryCount: entries.length,
      message: `Rate table created with ${entries.length} entries`,
    });
  } catch (error) {
    console.error('Create error:', error);
    return NextResponse.json(
      { error: 'Failed to create rate table' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Table ID is required' },
        { status: 400 }
      );
    }

    await prisma.rateTable.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Rate table deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete rate table' },
      { status: 500 }
    );
  }
}
