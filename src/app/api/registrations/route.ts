import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Admins see all registrations, participants see their own and their team's
    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.role === 'PARTICIPANT_MANAGER';
    let where: any = {};
    if (!isAdmin) {
      const userTeams = await prisma.team.findMany({
        where: {
          OR: [
            { leaderId: user.id },
            { members: { some: { userId: user.id } } },
          ],
        },
        select: { id: true },
      });
      const teamIds = userTeams.map((t) => t.id);

      where = {
        OR: [
          { userId: user.id },
          ...(teamIds.length > 0 ? [{ teamId: { in: teamIds } }] : []),
        ],
      };
    }

    const challengeRegistrations = await prisma.challengeRegistration.findMany({
      where,
      include: {
        challenge: true,
        user: { select: { id: true, name: true, email: true } },
        team: true,
      },
      orderBy: { registeredAt: 'desc' },
    });

    const hackathonRegistrations = await prisma.hackathonRegistration.findMany({
      where,
      include: {
        hackathon: true,
        user: { select: { id: true, name: true, email: true } },
        team: true,
      },
      orderBy: { registeredAt: 'desc' },
    });

    return NextResponse.json({ challengeRegistrations, hackathonRegistrations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    let user = sessionUser;
    if (!user) {
      // Find fallback participant user so demo registrations and payments work seamlessly
      const fallbackUser = await prisma.user.findFirst({
        where: { role: 'PARTICIPANT' },
      });
      if (fallbackUser) {
        user = {
          id: fallbackUser.id,
          email: fallbackUser.email,
          name: fallbackUser.name,
          firstName: fallbackUser.firstName,
          lastName: fallbackUser.lastName,
          phone: fallbackUser.phone,
          location: fallbackUser.location,
          qualification: fallbackUser.qualification,
          profilePicture: fallbackUser.profilePicture,
          bio: fallbackUser.bio,
          role: fallbackUser.role,
          accountStatus: fallbackUser.accountStatus,
          avatarInitials: fallbackUser.avatarInitials || 'P',
        };
      }
    }

    if (!user) {
      return NextResponse.json({ error: 'Please sign in to register.' }, { status: 401 });
    }

    const body = await req.json();
    let { challengeId, hackathonId, teamId, paymentMethod, paymentDetails } = body;

    // Cross-check: If challengeId was passed but belongs to a hackathon, route properly
    if (challengeId && !hackathonId) {
      const isActuallyHackathon = await prisma.hackathon.findFirst({
        where: {
          OR: [
            { id: challengeId },
            { code: challengeId },
            { slug: challengeId.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
          ],
        },
      });
      if (isActuallyHackathon) {
        hackathonId = isActuallyHackathon.id;
        challengeId = undefined;
      }
    }

    // Cross-check: If hackathonId was passed but belongs to a challenge, route properly
    if (hackathonId && !challengeId) {
      const isActuallyChallenge = await prisma.challenge.findFirst({
        where: {
          OR: [
            { id: hackathonId },
            { code: hackathonId },
            { slug: hackathonId.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
          ],
        },
      });
      if (isActuallyChallenge) {
        challengeId = isActuallyChallenge.id;
        hackathonId = undefined;
      }
    }

    if (challengeId) {
      const challenge = await prisma.challenge.findFirst({
        where: {
          OR: [
            { id: challengeId },
            { code: challengeId },
            { slug: challengeId.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
          ],
        },
      });

      if (!challenge) {
        return NextResponse.json({ error: 'Challenge not found' }, { status: 404 });
      }

      const now = new Date();
      const chDeadline = challenge.challengeEnd || challenge.submissionDeadline;
      if (challenge.status === 'ARCHIVED' || !challenge.isPublished) {
        return NextResponse.json({ error: 'This challenge has been deleted or archived by administrator.' }, { status: 400 });
      }
      if ((chDeadline && now > new Date(chDeadline)) || challenge.status === 'COMPLETED' || challenge.status === 'SUBMISSION_CLOSED') {
        return NextResponse.json({ error: 'This challenge has automatically closed as the time period has exceeded.' }, { status: 400 });
      }

      // Group vs Individual validation (Requirements 1, 2, 4 & 5)
      let finalTeamId = teamId;
      const pType = (challenge.participationType || '').toLowerCase();
      const isTeamOnly = (challenge.minTeamSize && challenge.minTeamSize > 1) ||
                         ((pType.includes('team') || pType.includes('group')) && !pType.includes('solo'));
      const isIndividualOnly = (pType.includes('individual') || pType.includes('solo')) && !pType.includes('team') && !pType.includes('group') &&
                               (challenge.minTeamSize === 1 && challenge.maxTeamSize === 1);
      const isTeamEligible = (challenge.minTeamSize && challenge.minTeamSize > 1) ||
                             pType.includes('team') || pType.includes('group') ||
                             (challenge.maxTeamSize && challenge.maxTeamSize > 1 && !isIndividualOnly);

      if (finalTeamId && isIndividualOnly) {
        return NextResponse.json({ error: 'Participate as individual' }, { status: 400 });
      }

      if (isTeamOnly && !finalTeamId) {
        // Automatically check if user belongs to an eligible team
        const userTeam = await prisma.team.findFirst({
          where: {
            OR: [
              { leaderId: user.id },
              { members: { some: { userId: user.id } } },
            ],
          },
          include: { members: true },
        });
        if (userTeam && userTeam.members.length >= (challenge.minTeamSize || 2)) {
          finalTeamId = userTeam.id;
        } else {
          return NextResponse.json({ error: 'need atleast 2 members' }, { status: 400 });
        }
      }

      if (finalTeamId) {
        if (!isTeamEligible) {
          return NextResponse.json({ error: 'Participate as individual' }, { status: 400 });
        }

        const team = await prisma.team.findUnique({
          where: { id: finalTeamId },
          include: { members: true },
        });

        const minReq = challenge.minTeamSize && challenge.minTeamSize > 1 ? challenge.minTeamSize : 2;
        if (!team || team.members.length < minReq) {
          return NextResponse.json({ error: 'need atleast 2 members' }, { status: 400 });
        }

        // Validate participant's actual team membership (leader or member)
        const isMemberOrLeader = team.leaderId === user.id || team.members.some((m) => m.userId === user.id);
        if (!isMemberOrLeader) {
          return NextResponse.json({ error: 'You are not a member of this team.' }, { status: 403 });
        }

        // Prevent duplicate registrations by the same team for the same challenge
        const existingTeamReg = await prisma.challengeRegistration.findFirst({
          where: { challengeId: challenge.id, teamId: finalTeamId },
          include: { team: true },
        });
        if (existingTeamReg) {
          return NextResponse.json({
            success: true,
            registration: existingTeamReg,
            message: `Team "${existingTeamReg.team?.name || team.name}" is already registered for ${challenge.title}. Workspace unlocked.`,
          });
        }

        if (!team.challengeId) {
          await prisma.team.update({
            where: { id: finalTeamId },
            data: { challengeId: challenge.id },
          }).catch(() => {});
        }
      }

      // Check existing individual registration
      const existing = await prisma.challengeRegistration.findFirst({
        where: { challengeId: challenge.id, userId: user.id },
      });
      if (existing) {
        return NextResponse.json({
          success: true,
          registration: existing,
          message: `Already registered for ${challenge.title}. Workspace unlocked.`,
        });
      }

      const count = await prisma.challengeRegistration.count();
      const code = `REG-${24100 + count + 1}`;

      const reg = await prisma.challengeRegistration.create({
        data: {
          code,
          challengeId: challenge.id,
          userId: user.id,
          teamId: finalTeamId || null,
          status: 'APPROVED',
        },
      });

      // Send notification to participant
      const methodLabel = paymentMethod ? ` (Payment via ${paymentMethod})` : '';
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Registration & Payment Confirmed',
          message: `${challenge.title} · ${reg.code}${methodLabel}`,
          type: 'Challenges',
          link: '#registrations',
        },
      });

      // Send payment notification to all administrators (Requirement 6)
      const admins = await prisma.user.findMany({
        where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
      });
      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            title: `Payment: ₹${challenge.registrationFee ?? 149} via ${paymentMethod || 'UPI'}`,
            message: `${user.name} paid ₹${challenge.registrationFee ?? 149} for ${challenge.title} (${challenge.code}) via ${paymentMethod || 'UPI'}. Registration ID: ${reg.code}.`,
            type: 'Payments',
            link: '/admin#payments',
          },
        });
      }

      // Record in audit log for Admin Payment section tracking
      if (admins.length > 0) {
        await prisma.auditLog.create({
          data: {
            adminId: admins[0].id,
            adminName: user.name,
            action: 'Payment received',
            module: 'Payment',
            record: `${reg.code} · ${challenge.code}`,
            reason: JSON.stringify({
              type: 'CHALLENGE',
              amount: challenge.registrationFee ?? 149,
              paymentMethod: paymentMethod || 'UPI',
              participantId: user.id,
              participantName: user.name,
              participantEmail: user.email,
              challengeId: challenge.id,
              challengeCode: challenge.code,
              challengeTitle: challenge.title,
              registrationCode: reg.code,
              paidAt: new Date().toISOString(),
            }),
          },
        });
      }

      return NextResponse.json({ success: true, registration: reg, message: `Registration confirmed for ${challenge.title}` });
    }

    if (hackathonId) {
      const hackathon = await prisma.hackathon.findFirst({
        where: {
          OR: [
            { id: hackathonId },
            { code: hackathonId },
            { slug: hackathonId.toLowerCase().replace(/[^a-z0-9]+/g, '-') },
          ],
        },
      });

      if (!hackathon) {
        return NextResponse.json({ error: 'Hackathon not found' }, { status: 404 });
      }

      const now = new Date();
      const hkDeadline = hackathon.eventEnd || hackathon.submissionDeadline;
      if (hackathon.status === 'ARCHIVED' || !hackathon.isPublished) {
        return NextResponse.json({ error: 'This hackathon has been deleted or archived by administrator.' }, { status: 400 });
      }
      if ((hkDeadline && now > new Date(hkDeadline)) || hackathon.status === 'COMPLETED' || hackathon.status === 'SUBMISSION_CLOSED') {
        return NextResponse.json({ error: 'This hackathon has automatically closed as the time period has exceeded.' }, { status: 400 });
      }

      // Group vs Individual validation (Requirements 1, 2, 4 & 5)
      let finalHkTeamId = teamId;
      const isTeamOnly = (hackathon.minTeamSize && hackathon.minTeamSize > 1) ||
                         ((hackathon as any).participationType || '').toLowerCase().includes('team') ||
                         ((hackathon as any).participationType || '').toLowerCase().includes('group');
      const isIndividualOnly = hackathon.minTeamSize === 1 && hackathon.maxTeamSize === 1;
      const isTeamEligible = (hackathon.minTeamSize && hackathon.minTeamSize > 1) ||
                             (hackathon.maxTeamSize && hackathon.maxTeamSize > 1 && !isIndividualOnly);

      if (finalHkTeamId && isIndividualOnly) {
        return NextResponse.json({ error: 'Participate as individual' }, { status: 400 });
      }

      if (isTeamOnly && !finalHkTeamId) {
        // Automatically check if user belongs to an eligible team
        const userTeam = await prisma.team.findFirst({
          where: {
            OR: [
              { leaderId: user.id },
              { members: { some: { userId: user.id } } },
            ],
          },
          include: { members: true },
        });
        if (userTeam && userTeam.members.length >= (hackathon.minTeamSize || 2)) {
          finalHkTeamId = userTeam.id;
        } else {
          return NextResponse.json({ error: 'need atleast 2 members' }, { status: 400 });
        }
      }

      if (finalHkTeamId) {
        if (!isTeamEligible) {
          return NextResponse.json({ error: 'Participate as individual' }, { status: 400 });
        }

        const team = await prisma.team.findUnique({
          where: { id: finalHkTeamId },
          include: { members: true },
        });

        const minReq = hackathon.minTeamSize && hackathon.minTeamSize > 1 ? hackathon.minTeamSize : 2;
        if (!team || team.members.length < minReq) {
          return NextResponse.json({ error: 'need atleast 2 members' }, { status: 400 });
        }

        // Validate participant's actual team membership (leader or member)
        const isMemberOrLeader = team.leaderId === user.id || team.members.some((m) => m.userId === user.id);
        if (!isMemberOrLeader) {
          return NextResponse.json({ error: 'You are not a member of this team.' }, { status: 403 });
        }

        // Prevent duplicate registrations by the same team for the same hackathon
        const existingTeamReg = await prisma.hackathonRegistration.findFirst({
          where: { hackathonId: hackathon.id, teamId: finalHkTeamId },
          include: { team: true },
        });
        if (existingTeamReg) {
          return NextResponse.json({
            success: true,
            registration: existingTeamReg,
            message: `Team "${existingTeamReg.team?.name || team.name}" is already registered for ${hackathon.title}. Workspace unlocked.`,
          });
        }

        if (!team.hackathonId) {
          await prisma.team.update({
            where: { id: finalHkTeamId },
            data: { hackathonId: hackathon.id },
          }).catch(() => {});
        }
      }

      // Check existing individual registration
      const existing = await prisma.hackathonRegistration.findFirst({
        where: { hackathonId: hackathon.id, userId: user.id },
      });
      if (existing) {
        return NextResponse.json({
          success: true,
          registration: existing,
          message: `Already registered for ${hackathon.title}. Workspace unlocked.`,
        });
      }

      const count = await prisma.hackathonRegistration.count();
      const code = `REG-${24100 + count + 1}`;

      const reg = await prisma.hackathonRegistration.create({
        data: {
          code,
          hackathonId: hackathon.id,
          userId: user.id,
          teamId: finalHkTeamId || null,
          status: 'APPROVED',
        },
      });

      const methodLabel = paymentMethod ? ` (Payment via ${paymentMethod})` : '';
      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Hackathon Registration & Payment Confirmed',
          message: `${hackathon.title} · ${reg.code}${methodLabel}`,
          type: 'Challenges',
          link: '#registrations',
        },
      });

      const admins = await prisma.user.findMany({
        where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
      });
      for (const admin of admins) {
        await prisma.notification.create({
          data: {
            userId: admin.id,
            title: `Payment: ₹${hackathon.registrationFee ?? 199} via ${paymentMethod || 'UPI'}`,
            message: `${user.name} paid ₹${hackathon.registrationFee ?? 199} for ${hackathon.title} (${hackathon.code}) via ${paymentMethod || 'UPI'}. Registration ID: ${reg.code}.`,
            type: 'Payments',
            link: '/admin#payments',
          },
        });
      }

      // Record in audit log for Admin Payment section tracking
      if (admins.length > 0) {
        await prisma.auditLog.create({
          data: {
            adminId: admins[0].id,
            adminName: user.name,
            action: 'Payment received',
            module: 'Payment',
            record: `${reg.code} · ${hackathon.code}`,
            reason: JSON.stringify({
              type: 'HACKATHON',
              amount: hackathon.registrationFee ?? 199,
              paymentMethod: paymentMethod || 'UPI',
              participantId: user.id,
              participantName: user.name,
              participantEmail: user.email,
              hackathonId: hackathon.id,
              hackathonCode: hackathon.code,
              hackathonTitle: hackathon.title,
              registrationCode: reg.code,
              paidAt: new Date().toISOString(),
            }),
          },
        });
      }

      return NextResponse.json({
        success: true,
        registration: reg,
        message: `Registration confirmed for ${hackathon.title}. Workspace unlocked.`,
      });
    }

    return NextResponse.json({ error: 'Missing challengeId or hackathonId' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
