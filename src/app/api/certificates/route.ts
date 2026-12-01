import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ certificates: [] });
    }

    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.role === 'RESULTS_MANAGER';

    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.name || '';

    // If admin, return all certificates
    if (isAdmin) {
      const certificates = await prisma.certificate.findMany({
        include: {
          recipient: {
            select: { id: true, name: true, email: true, firstName: true, lastName: true },
          },
        },
        orderBy: { issuedAt: 'desc' },
      });
      return NextResponse.json({ certificates });
    }

    // For participants, return ONLY certificates officially issued to them
    const certificates = await prisma.certificate.findMany({
      where: {
        OR: [
          { recipientId: user.id },
          fullName ? { recipientName: { equals: fullName, mode: 'insensitive' } } : undefined,
          user.name ? { recipientName: { equals: user.name, mode: 'insensitive' } } : undefined,
          user.email ? { recipient: { email: user.email } } : undefined,
        ].filter(Boolean) as any,
        status: 'ACTIVE',
      },
      include: {
        recipient: {
          select: { id: true, name: true, email: true, firstName: true, lastName: true },
        },
      },
      orderBy: { issuedAt: 'desc' },
    });

    return NextResponse.json({ certificates });
  } catch (error: any) {
    console.error('Error fetching certificates:', error);
    return NextResponse.json({ certificates: [] });
  }
}
