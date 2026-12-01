import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get('category');
    const status = searchParams.get('status');
    const duration = searchParams.get('duration');
    const search = searchParams.get('search');
    const includeArchived = searchParams.get('includeArchived') === 'true';

    const where: any = {};
    if (!includeArchived) {
      where.status = { not: 'ARCHIVED' };
      where.isPublished = true;
    }

    if (category && category !== 'All') {
      where.categoryName = { contains: category, mode: 'insensitive' };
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
    if (duration && duration !== 'All' && duration !== 'Any duration') {
      where.durationType = duration.toUpperCase();
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { code: { contains: search, mode: 'insensitive' } },
      ];
    }

    const challengesRaw = await prisma.challenge.findMany({
      where,
      include: {
        rubric: {
          include: { criteria: true },
        },
        registrations: true,
        submissions: { where: { status: { not: 'DRAFT' } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();

    // Dynamically check expiration & closing soon status
    const challenges = await Promise.all(
      challengesRaw.map(async (c) => {
        const deadline = c.challengeEnd || c.submissionDeadline;
        let effectiveStatus = c.status;
        let isExpired = false;
        let isClosingSoon = false;

        if (deadline) {
          const deadlineDate = new Date(deadline);
          const diffMs = deadlineDate.getTime() - now.getTime();
          if (diffMs <= 0) {
            isExpired = true;
            if (c.status === 'LIVE' || c.status === 'REGISTRATION_OPEN' || c.status === 'SUBMISSION_OPEN') {
              effectiveStatus = 'COMPLETED';
              // Update in database to automatically close
              try {
                await prisma.challenge.update({
                  where: { id: c.id },
                  data: { status: 'COMPLETED' },
                });
              } catch {}
            }
          } else if (diffMs <= 48 * 60 * 60 * 1000) {
            // Ending within 48 hours
            isClosingSoon = true;
          }
        }

        // Hourly or Daily challenges that are live are also closing soon
        if (c.durationType === 'HOURLY' && (c.status === 'LIVE' || effectiveStatus === 'LIVE')) {
          isClosingSoon = true;
        }

        return {
          ...c,
          status: effectiveStatus,
          isExpired,
          isClosingSoon,
        };
      })
    );

    return NextResponse.json({ challenges });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN' && user.role !== 'CHALLENGE_MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized. Admin permission required.' }, { status: 403 });
    }

    const body = await req.json();
    const {
      title,
      categoryName,
      description,
      coverImage,
      durationType,
      hoursCount,
      durationDisplay: rawDurationDisplay,
      registrationFee,
      prizePool,
      participationType: rawParticipationType,
      minTeamSize: rawMinTeam,
      maxTeamSize: rawMaxTeam,
      status: rawStatus,
    } = body;

    const count = await prisma.challenge.count();
    const code = `CH-${100 + count + 1}`;
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const validDurationType = durationType || 'DAILY';
    let durationDisplay = rawDurationDisplay;
    let durationMs = 24 * 60 * 60 * 1000;

    if (validDurationType === 'HOURLY') {
      const hours = Number(hoursCount) || 24;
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
    const participationType = isGroup ? 'Team' : 'Individual';
    const minTeamSize = isGroup ? (Number(rawMinTeam) || 2) : 1;
    const maxTeamSize = isGroup ? (Number(rawMaxTeam) || 4) : 1;

    const now = new Date();
    let challengeStart = now;
    let challengeEnd = new Date(now.getTime() + durationMs);

    if (!isLive) {
      // Upcoming: starts in 2 days, ends 2 days + duration
      challengeStart = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      challengeEnd = new Date(challengeStart.getTime() + durationMs);
    }

    const challenge = await prisma.challenge.create({
      data: {
        code,
        title,
        slug: `${slug}-${count + 1}`,
        categoryName: categoryName || 'Design',
        description,
        coverImage: coverImage || null,
        durationType: validDurationType,
        durationDisplay,
        registrationFee: Number(registrationFee) ?? 149,
        prizePool: prizePool || '₹50,000',
        participationType,
        minTeamSize,
        maxTeamSize,
        status: finalStatus,
        registrationOpen: now,
        registrationClose: challengeEnd,
        challengeStart,
        challengeEnd,
        submissionDeadline: challengeEnd,
        isPublished: true,
      },
    });

    // Create Audit Log
    await prisma.auditLog.create({
      data: {
        adminId: user.id,
        adminName: user.name,
        action: 'Created challenge',
        module: 'Challenge',
        record: `${challenge.code} ${challenge.title}`,
        reason: `New ${finalStatus} ${participationType} challenge created with duration of ${durationDisplay}.`,
      },
    });

    // Notify all participants about newly published challenge with duration & redirect link
    const participants = await prisma.user.findMany({
      where: { role: 'PARTICIPANT' },
      select: { id: true },
    });

    if (participants.length > 0) {
      await prisma.notification.createMany({
        data: participants.map((p) => ({
          userId: p.id,
          title: `New ${finalStatus === 'LIVE' ? 'Live' : 'Upcoming'} Challenge: ${challenge.title} (${challenge.durationDisplay})`,
          message: `A new ${challenge.durationType.toLowerCase()} challenge "${challenge.title}" (${challenge.code}) with duration of ${challenge.durationDisplay} is now open! Mode: ${challenge.participationType} · Fee: ₹${challenge.registrationFee}. Click here to explore and register.`,
          type: 'Challenges',
          link: `/participant?challengeId=${challenge.id}&tab=explore`,
        })),
      });
    }

    return NextResponse.json({ success: true, challenge });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN' && user.role !== 'CHALLENGE_MANAGER')) {
      return NextResponse.json({ error: 'Unauthorized. Admin permission required.' }, { status: 403 });
    }

    const body = await req.json();
    const { id, challengeId, title, description, overview, rules, submissionDeadline, registrationFee, status, durationDisplay, durationType, prizePool, participationType, coverImage } = body;

    const targetId = id || challengeId;
    if (!targetId) {
      return NextResponse.json({ error: 'Challenge id is required.' }, { status: 400 });
    }

    const updateData: any = {};
    if (coverImage !== undefined) updateData.coverImage = coverImage;
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (overview !== undefined) updateData.overview = overview;
    if (rules !== undefined) updateData.rules = rules;
    if (registrationFee !== undefined) updateData.registrationFee = Number(registrationFee);
    if (durationDisplay !== undefined) updateData.durationDisplay = durationDisplay;
    if (durationType !== undefined) {
      updateData.durationType = durationType;
      let durationMs = 7 * 24 * 60 * 60 * 1000;
      if (durationType === 'HOURLY') {
        durationMs = 24 * 60 * 60 * 1000;
        updateData.durationDisplay = durationDisplay || 'Hourly (24 hours)';
      } else if (durationType === 'WEEKLY') {
        durationMs = 7 * 24 * 60 * 60 * 1000;
        updateData.durationDisplay = durationDisplay || 'Weekly (7 days)';
      } else if (durationType === 'MONTHLY') {
        durationMs = 30 * 24 * 60 * 60 * 1000;
        updateData.durationDisplay = durationDisplay || 'Monthly (30 days)';
      }
      if (!submissionDeadline) {
        const now = new Date();
        updateData.challengeEnd = new Date(now.getTime() + durationMs);
        updateData.submissionDeadline = updateData.challengeEnd;
      }
    }
    if (prizePool !== undefined) updateData.prizePool = prizePool;
    if (status !== undefined) updateData.status = status;
    if (participationType !== undefined) {
      const isGroup = participationType.toLowerCase() === 'team' || participationType.toLowerCase() === 'group';
      updateData.participationType = isGroup ? 'Team' : 'Individual';
      updateData.minTeamSize = isGroup ? 2 : 1;
      updateData.maxTeamSize = isGroup ? 4 : 1;
    }
    if (submissionDeadline !== undefined) {
      updateData.submissionDeadline = submissionDeadline ? new Date(submissionDeadline) : null;
      updateData.challengeEnd = submissionDeadline ? new Date(submissionDeadline) : null;
    }

    const updated = await prisma.challenge.update({
      where: { id: targetId },
      data: updateData,
    });

    await prisma.auditLog.create({
      data: {
        adminId: user.id,
        adminName: user.name,
        action: 'Updated challenge details and deadline',
        module: 'Challenge',
        record: `${updated.code} · ${updated.title}`,
        reason: 'Administrator updated challenge parameters.',
      },
    });

    return NextResponse.json({ success: true, challenge: updated });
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
      return NextResponse.json({ error: 'Challenge ID is required.' }, { status: 400 });
    }

    const challenge = await prisma.challenge.findUnique({
      where: { id },
      include: {
        registrations: {
          include: { user: true },
        },
      },
    });

    if (!challenge) {
      return NextResponse.json({ error: 'Challenge not found.' }, { status: 404 });
    }

    // Soft-delete the challenge to remove from participants & public portals while preserving referential integrity
    await prisma.challenge.update({
      where: { id },
      data: {
        status: 'ARCHIVED',
        isPublished: false,
      },
    });

    let refundedCount = 0;
    const fee = challenge.registrationFee ?? 149;

    // Requirement 1.1: If the challenge was already registered by Participant, and admin deletes it,
    // whoever registered by paying the fees gets a notification showing registered amount ("precise amount") refunded.
    if (challenge.registrations && challenge.registrations.length > 0) {
      for (const reg of challenge.registrations) {
        // Mark registration as CANCELLED (refunded)
        await prisma.challengeRegistration.update({
          where: { id: reg.id },
          data: { status: 'CANCELLED' },
        });

        if (fee > 0) {
          // Precise amount notification
          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Challenge Deleted & ₹${fee} Refunded`,
              message: `The challenge "${challenge.title}" (${challenge.code}) was deleted by Admin. Your registered amount of ₹${fee} has been refunded to your original payment method.`,
              type: 'Refunds',
              link: '#registrations',
            },
          });

          // Record refund in Payment audit log
          await prisma.auditLog.create({
            data: {
              adminId: user.id,
              adminName: user.name,
              action: 'Registration refunded',
              module: 'Payment',
              record: `${reg.code} · ${challenge.code}`,
              reason: JSON.stringify({
                refundAmount: fee,
                participantId: reg.userId,
                participantName: reg.user.name,
                challengeCode: challenge.code,
                challengeTitle: challenge.title,
                reason: `Challenge deleted by administrator. Precise registration fee of ₹${fee} automatically refunded.`,
              }),
            },
          });

          refundedCount++;
        } else {
          // Free registration notification
          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Challenge Deleted: ${challenge.title}`,
              message: `The challenge "${challenge.title}" (${challenge.code}) has been deleted by Admin.`,
              type: 'Challenges',
              link: '#registrations',
            },
          });
        }
      }
    }

    // Log deletion in admin audit log
    await prisma.auditLog.create({
      data: {
        adminId: user.id,
        adminName: user.name,
        action: 'Deleted challenge',
        module: 'Challenge',
        record: `${challenge.code} · ${challenge.title}`,
        reason: `Challenge deleted by admin. Removed from public and participant portals. Refunds processed: ${refundedCount} (₹${fee} each).`,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Challenge ${challenge.code} deleted successfully. Removed from public and participant portals. ${refundedCount > 0 ? `${refundedCount} participant registration(s) refunded (₹${fee} each).` : 'No paid registrations to refund.'}`,
      refundedCount,
      refundAmount: fee,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
