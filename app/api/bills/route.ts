import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Get single bill
      const bill = await prisma.bill.findUnique({
        where: { id },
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

      return NextResponse.json(bill);
    } else {
      // Get all bills
      const bills = await prisma.bill.findMany({
        include: {
          lineItems: true,
          findings: true,
        },
        orderBy: {
          createdAt: 'desc',
        },
      });

      return NextResponse.json(bills);
    }
  } catch (error) {
    console.error('Fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch bills' },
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
        { error: 'Bill ID is required' },
        { status: 400 }
      );
    }

    // Delete bill (cascade deletes line items and findings)
    await prisma.bill.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'Bill deleted successfully' });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Failed to delete bill' },
      { status: 500 }
    );
  }
}
