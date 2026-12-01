import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const includeArchived = searchParams.get('includeArchived') === 'true';
    const status = searchParams.get('status');

    const where: any = {};
    if (!includeArchived) {
      where.status = { not: 'ARCHIVED' };
      where.isPublished = true;
    }

    if (status && status !== 'All') {
      const normStatus = status.toUpperCase().replace(/\s+/g, '_');
      if (normStatus === 'LIVE') {
        where.status = { in: ['LIVE', 'REGISTRATION_OPEN', 'SUBMISSION_OPEN'] };
      } else if (normStatus === 'UPCOMING') {
        where.status = { in: ['UPCOMING', 'STARTING_SOON'] };
      } else if (normStatus === 'COMPLETED') {
        where.status = { in: ['COMPLETED', 'SUBMISSION_CLOSED', 'UNDER_EVALUATION', 'RESULTS_PUBLISHED'] };
      } else {
        where.status = normStatus;
      }
    }

    const hackathonsRaw = await prisma.hackathon.findMany({
      where,
      include: {
        sessions: { orderBy: { order: 'asc' } },
        registrations: true,
        submissions: { where: { status: { not: 'DRAFT' } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();

    const hackathons = await Promise.all(
      hackathonsRaw.map(async (h) => {
        const deadline = h.eventEnd || h.submissionDeadline;
        let effectiveStatus = h.status;
        let isExpired = false;
        let isClosingSoon = false;

        if (deadline) {
          const deadlineDate = new Date(deadline);
          const diffMs = deadlineDate.getTime() - now.getTime();
          if (diffMs <= 0) {
            isExpired = true;
            if (h.status === 'LIVE' || h.status === 'REGISTRATION_OPEN' || h.status === 'UPCOMING') {
              effectiveStatus = 'COMPLETED';
              try {
                await prisma.hackathon.update({
                  where: { id: h.id },
                  data: { status: 'COMPLETED' },
                });
              } catch {}
            }
          } else if (diffMs <= 48 * 60 * 60 * 1000) {
            isClosingSoon = true;
          }
        }

        // Calculate friendly durationDisplay from eventStart and eventEnd
        let durationDisplay = '48 hours';
        if (h.eventStart && h.eventEnd) {
          const diffHours = Math.round((new Date(h.eventEnd).getTime() - new Date(h.eventStart).getTime()) / (1000 * 60 * 60));
          if (diffHours <= 24) durationDisplay = `${diffHours} hours`;
          else if (diffHours <= 48) durationDisplay = `${diffHours} hours`;
          else if (diffHours <= 168) durationDisplay = `${Math.round(diffHours / 24)} days`;
          else durationDisplay = `${Math.round(diffHours / 24)} days`;
        }

        return {
          ...h,
          participationType: (h.minTeamSize && h.minTeamSize > 1) ? 'Team' : 'Individual',
          durationDisplay,
          status: effectiveStatus,
          isExpired,
          isClosingSoon,
        };
      })
    );

    return NextResponse.json({ hackathons });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      format,
      venue,
      description,
      coverImage,
      prizePool,
      registrationFee,
      minTeamSize: rawMinTeam,
      maxTeamSize: rawMaxTeam,
      status: rawStatus,
      durationType,
      hoursCount,
      durationDisplay: rawDurationDisplay,
      participationType: rawParticipationType,
    } = body;

    const count = await prisma.hackathon.count();
    const code = `HK-${20 + count + 1}`;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

    const validDurationType = durationType || 'DAILY';
    let durationDisplay = rawDurationDisplay;
    let durationMs = 48 * 60 * 60 * 1000;

    if (validDurationType === 'HOURLY') {
      const hours = Number(hoursCount) || 48;
      durationDisplay = `${hours} hours`;
      durationMs = hours * 60 * 60 * 1000;
    } else if (validDurationType === 'DAILY') {
      durationDisplay = durationDisplay || 'Daily (24 hours)';
      durationMs = 24 * 60 * 60 * 1000;
    } else if (validDurationType === 'WEEKLY') {
      durationDisplay = durationDisplay || 'Weekly (7 days)';
      durationMs = 7 * 24 * 60 * 60 * 1000;
    } else if (validDurationType === 'MONTHLY') {
      durationDisplay = durationDisplay || 'Monthly (30 days)';
      durationMs = 30 * 24 * 60 * 60 * 1000;
    } else if (validDurationType === 'YEARLY') {
      durationDisplay = durationDisplay || 'Yearly (365 days)';
      durationMs = 365 * 24 * 60 * 60 * 1000;
    }

    const isLive = (rawStatus || '').toUpperCase() === 'LIVE';
    const finalStatus = isLive ? 'LIVE' : 'UPCOMING';

    const isGroup = (rawParticipationType || '').toLowerCase() === 'group' || (rawParticipationType || '').toLowerCase() === 'team';
    const minTeamSize = isGroup ? (Number(rawMinTeam) || 2) : 1;
    const maxTeamSize = isGroup ? (Number(rawMaxTeam) || 4) : 1;

    const now = new Date();
    let eventStart = now;
    let eventEnd = new Date(now.getTime() + durationMs);

    if (!isLive) {
      eventStart = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      eventEnd = new Date(eventStart.getTime() + durationMs);
    }

    const validFormat = format ? (format.toUpperCase() === 'HYBRID' ? 'HYBRID' : format.toUpperCase() === 'OFFLINE' || format.toUpperCase() === 'IN-PERSON' ? 'OFFLINE' : 'ONLINE') : 'ONLINE';

    const hackathon = await prisma.hackathon.create({
      data: {
        code,
        title,
        slug: `${slug}-${count + 1}`,
        description: description || 'Intensive innovation hackathon.',
        format: validFormat,
        venue: venue || null,
        coverImage: coverImage || null,
        prizePool: prizePool || '₹1,00,000',
        registrationFee: Number(registrationFee) ?? 199,
        minTeamSize,
        maxTeamSize,
        status: finalStatus,
        registrationOpen: now,
        registrationClose: eventEnd,
        eventStart,
        eventEnd,
        submissionDeadline: eventEnd,
        isPublished: true,
      },
    });

    await prisma.auditLog.create({
      data: {
        adminId: user.id,
        adminName: user.name,
        action: 'Created hackathon',
        module: 'Hackathon',
        record: `${hackathon.code} ${hackathon.title}`,
        reason: `New ${finalStatus} hackathon created with duration of ${durationDisplay}.`,
      },
    });

    // Notify all participants with duration and link
    const participants = await prisma.user.findMany({
      where: { role: 'PARTICIPANT' },
      select: { id: true },
    });

    if (participants.length > 0) {
      await prisma.notification.createMany({
        data: participants.map((p) => ({
          userId: p.id,
          title: `New ${finalStatus === 'LIVE' ? 'Live' : 'Upcoming'} Hackathon: ${hackathon.title} (${durationDisplay})`,
          message: `A new hackathon "${hackathon.title}" (${hackathon.code}) with duration of ${durationDisplay} is now announced! Mode: ${isGroup ? 'Group' : 'Individual'} · Fee: ₹${hackathon.registrationFee}. Click here to explore and register.`,
          type: 'Challenges',
          link: `/participant?hackathonId=${hackathon.id}&tab=explore`,
        })),
      });
    }

    return NextResponse.json({ success: true, hackathon: { ...hackathon, durationDisplay } });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized. Admin permission required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      id,
      hackathonId,
      title,
      description,
      categoryName,
      format,
      venue,
      prizePool,
      registrationFee,
      coverImage,
      status,
      submissionDeadline,
      eventEnd,
    } = body;

    const targetId = id || hackathonId;
    if (!targetId) {
      return NextResponse.json({ error: 'Hackathon ID is required.' }, { status: 400 });
    }

    const updateData: any = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (categoryName !== undefined) updateData.categoryName = categoryName;
    if (format !== undefined) {
      updateData.format = format.toUpperCase() === 'HYBRID' ? 'HYBRID' : format.toUpperCase() === 'OFFLINE' || format.toUpperCase() === 'IN-PERSON' ? 'OFFLINE' : 'ONLINE';
    }
    if (venue !== undefined) updateData.venue = venue;
    if (prizePool !== undefined) updateData.prizePool = prizePool;
    if (registrationFee !== undefined) updateData.registrationFee = Number(registrationFee);
    if (coverImage !== undefined) updateData.coverImage = coverImage;
    if (status !== undefined) updateData.status = status;
    if (submissionDeadline !== undefined) {
      updateData.submissionDeadline = submissionDeadline ? new Date(submissionDeadline) : null;
    }
    if (body.participationType !== undefined) {
      const isGroup = (body.participationType || '').toLowerCase() === 'group' || (body.participationType || '').toLowerCase() === 'team';
      updateData.minTeamSize = isGroup ? 2 : 1;
      updateData.maxTeamSize = isGroup ? 4 : 1;
    }
    if (body.minTeamSize !== undefined) updateData.minTeamSize = Number(body.minTeamSize);
    if (body.maxTeamSize !== undefined) updateData.maxTeamSize = Number(body.maxTeamSize);
    if (body.durationType !== undefined) {
      let durationMs = 7 * 24 * 60 * 60 * 1000;
      if (body.durationType === 'HOURLY') {
        durationMs = 24 * 60 * 60 * 1000;
      } else if (body.durationType === 'WEEKLY') {
        durationMs = 7 * 24 * 60 * 60 * 1000;
      } else if (body.durationType === 'MONTHLY') {
        durationMs = 30 * 24 * 60 * 60 * 1000;
      }
      if (!submissionDeadline && !eventEnd) {
        const now = new Date();
        updateData.eventEnd = new Date(now.getTime() + durationMs);
        updateData.submissionDeadline = updateData.eventEnd;
      }
    }

    const updated = await prisma.hackathon.update({
      where: { id: targetId },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        adminId: user.id,
        adminName: user.name,
        action: 'Updated hackathon',
        module: 'Hackathon',
        record: `${updated.code} · ${updated.title}`,
        reason: 'Hackathon details and thumbnail updated by admin.',
      },
    });

    return NextResponse.json({ success: true, hackathon: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized. Admin permission required.' }, { status: 403 });
    }

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({ error: 'Hackathon ID is required.' }, { status: 400 });
    }

    const hackathon = await prisma.hackathon.findUnique({
      where: { id },
      include: {
        registrations: {
          include: { user: true },
        },
      },
    });

    if (!hackathon) {
      return NextResponse.json({ error: 'Hackathon not found.' }, { status: 404 });
    }

    // Soft-delete to remove from public and participant portals while preserving referential integrity
    await prisma.hackathon.update({
      where: { id },
      data: {
        status: 'ARCHIVED',
        isPublished: false,
      },
    });

    let refundedCount = 0;
    const fee = hackathon.registrationFee ?? 199;

    // Requirement 1.1: If hackathon was registered by Participant, and admin deletes it,
    // whoever registered by paying the fees gets a notification showing registered amount ("precise amount") refunded.
    if (hackathon.registrations && hackathon.registrations.length > 0) {
      for (const reg of hackathon.registrations) {
        await prisma.hackathonRegistration.update({
          where: { id: reg.id },
          data: { status: 'CANCELLED' },
        });

        if (fee > 0) {
          // Precise amount notification
          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Hackathon Deleted & ₹${fee} Refunded`,
              message: `The hackathon "${hackathon.title}" (${hackathon.code}) was deleted by Admin. Your registered amount of ₹${fee} has been refunded to your original payment method.`,
              type: 'Refunds',
              link: '#registrations',
            },
          });

          await prisma.auditLog.create({
            data: {
              adminId: user.id,
              adminName: user.name,
              action: 'Registration refunded',
              module: 'Payment',
              record: `${reg.code} · ${hackathon.code}`,
              reason: JSON.stringify({
                refundAmount: fee,
                participantId: reg.userId,
                participantName: reg.user.name,
                hackathonCode: hackathon.code,
                hackathonTitle: hackathon.title,
                reason: `Hackathon deleted by administrator. Precise registration fee of ₹${fee} automatically refunded.`,
              }),
            },
          });

          refundedCount++;
        } else {
          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Hackathon Deleted: ${hackathon.title}`,
              message: `The hackathon "${hackathon.title}" (${hackathon.code}) has been deleted by Admin.`,
              type: 'Challenges',
              link: '#registrations',
            },
          });
        }
      }
    }

    await prisma.auditLog.create({
      data: {
        adminId: user.id,
        adminName: user.name,
        action: 'Deleted hackathon',
        module: 'Hackathon',
        record: `${hackathon.code} · ${hackathon.title}`,
        reason: `Hackathon deleted by admin. Removed from public and participant portals. Refunds processed: ${refundedCount} (₹${fee} each).`,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Hackathon ${hackathon.code} deleted successfully. Removed from public and participant portals. ${refundedCount > 0 ? `${refundedCount} participant registration(s) refunded (₹${fee} each).` : 'No paid registrations to refund.'}`,
      refundedCount,
      refundAmount: fee,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
