import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    const url = new URL(req.url);
    const queryEmail = url.searchParams.get('email');

    if (!user && !queryEmail) {
      return NextResponse.json({ complaints: [] });
    }

    const isAdmin = user ? (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') : false;

    let filterCondition: any = {};
    if (isAdmin) {
      filterCondition = {};
    } else if (user) {
      filterCondition = { filedByUserId: user.id };
    } else if (queryEmail) {
      filterCondition = {
        filedByUser: { email: queryEmail.trim().toLowerCase() },
      };
    }

    const complaints = await prisma.complaint.findMany({
      where: filterCondition,
      include: {
        filedByUser: {
          select: { id: true, name: true, email: true, role: true, avatarInitials: true, profilePicture: true },
        },
        againstUser: {
          select: { id: true, name: true, email: true, role: true, avatarInitials: true, profilePicture: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const parsedComplaints = complaints.map((c) => {
      let parsedReason: any = {};
      try {
        parsedReason = JSON.parse(c.reason);
      } catch {
        parsedReason = { category: 'Complaint', details: c.reason, target: 'Platform' };
      }

      return {
        id: c.id,
        category: parsedReason.category || 'General Complaint',
        details: parsedReason.details || c.reason,
        target: parsedReason.target || 'General',
        status: c.status,
        resolution: parsedReason.resolution || null,
        resolvedAt: parsedReason.resolvedAt || null,
        resolvedBy: parsedReason.resolvedBy || null,
        createdAt: c.createdAt,
        filedByUser: c.filedByUser,
        againstUser: c.againstUser,
      };
    });

    return NextResponse.json({ complaints: parsedComplaints });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    let user = await getSessionUser();
    const body = await req.json();
    const { action, category, details, target, againstUserId, complaintId, resolutionNotes, email, name } = body;

    if (!user && email) {
      const normalizedEmail = email.trim().toLowerCase();
      let dbUser = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (!dbUser) {
        dbUser = await prisma.user.create({
          data: {
            email: normalizedEmail,
            name: name?.trim() || normalizedEmail.split('@')[0],
            role: 'PUBLIC_USER',
            passwordHash: 'public_guest_hash',
            accountStatus: 'ACTIVE',
          },
        });
      }
      user = dbUser as any;
    }

    if (!user) {
      return NextResponse.json({ error: 'Please provide your email address or sign in to file a complaint.' }, { status: 401 });
    }

    // 2.1: Submit complaint
    if (action === 'create') {
      if (!details || !details.trim()) {
        return NextResponse.json({ error: 'Complaint details are required.' }, { status: 400 });
      }

      // Find an admin user to associate againstUserId if not explicitly supplied
      let resolvedAgainst = againstUserId;
      if (!resolvedAgainst) {
        const defaultAdmin = await prisma.user.findFirst({
          where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
        });
        resolvedAgainst = defaultAdmin ? defaultAdmin.id : user.id;
      }

      const reasonPayload = {
        category: category || 'General Grievance',
        details: details.trim(),
        target: target?.trim() || 'Platform / Evaluation',
        resolution: null,
        resolvedAt: null,
      };

      const newComplaint = await prisma.complaint.create({
        data: {
          filedByUserId: user.id,
          againstUserId: resolvedAgainst,
          reason: JSON.stringify(reasonPayload),
          status: 'Review',
        },
      });

      // Notify all admins (Requirement 2.1)
      const admins = await prisma.user.findMany({
        where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
      });

      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            title: `New Complaint Filed: ${category || 'Grievance'}`,
            message: `${user.name} (${user.role === 'PUBLIC_USER' ? 'Public User' : 'Participant'}) filed a complaint regarding "${target || 'General'}": ${details.slice(0, 100)}...`,
            type: 'Complaints',
            link: '/admin#complaints',
          },
        });
      }

      return NextResponse.json({
        success: true,
        complaint: newComplaint,
        message: 'Your complaint has been submitted successfully to Platform Administrators.',
      });
    }

    // 2.2: Resolve complaint (Admin only)
    if (action === 'resolve') {
      if (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN') {
        return NextResponse.json({ error: 'Unauthorized. Admin permission required.' }, { status: 403 });
      }

      if (!complaintId) {
        return NextResponse.json({ error: 'complaintId is required.' }, { status: 400 });
      }

      const existing = await prisma.complaint.findUnique({
        where: { id: complaintId },
        include: { filedByUser: true },
      });

      if (!existing) {
        return NextResponse.json({ error: 'Complaint not found.' }, { status: 404 });
      }

      let parsedReason: any = {};
      try {
        parsedReason = JSON.parse(existing.reason);
      } catch {
        parsedReason = { category: 'Complaint', details: existing.reason, target: 'General' };
      }

      const updatedPayload = {
        ...parsedReason,
        resolution: resolutionNotes?.trim() || 'Reviewed and resolved by Platform Administrator.',
        resolvedAt: new Date().toISOString(),
        resolvedBy: user.name,
      };

      await prisma.complaint.update({
        where: { id: complaintId },
        data: {
          status: 'Resolved',
          reason: JSON.stringify(updatedPayload),
        },
      });

      // Notify the participant or public user who filed the complaint (Requirement 2.2)
      const isPublicUser = existing.filedByUser?.role === 'PUBLIC_USER';
      const targetPortal = isPublicUser ? '/public#complaints' : '/participant#complaints';

      await prisma.notification.create({
        data: {
          userId: existing.filedByUserId,
          title: `Complaint Resolved: ${parsedReason.category || 'Grievance'}`,
          message: `Your complaint regarding "${parsedReason.target || 'Platform'}" has been resolved by Admin: "${resolutionNotes?.trim() || 'Reviewed and resolved.'}". Thank you.`,
          type: 'Complaints',
          link: targetPortal,
        },
      });

      // Audit log
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Resolved complaint',
          module: 'Complaints',
          record: `Complaint ${complaintId} by ${existing.filedByUser?.name || 'User'}`,
          reason: resolutionNotes || 'Admin resolution',
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Complaint resolved and notification sent to user.',
      });
    }

    return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
