import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const challengeId = searchParams.get('challengeId');

    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.role === 'RESULTS_MANAGER';
    const isJudge = user.role === 'JUDGE';

    let where: any = {};
    if (challengeId) where.challengeId = challengeId;

    if (isAdmin) {
      where.status = { not: 'DRAFT' };
    } else if (isJudge) {
      // Judge sees assigned submitted submissions only!
      const assignments = await prisma.judgeAssignment.findMany({
        where: { judgeId: user.id },
        select: { submissionId: true },
      });
      const assignedSubIds = assignments.map(a => a.submissionId).filter(Boolean) as string[];
      where.id = { in: assignedSubIds };
      where.status = { not: 'DRAFT' };
    } else {
      // Participant sees their own submissions or submissions from their teams
      const participantWhere: any = {
        OR: [
          { userId: user.id },
          {
            team: {
              members: {
                some: { userId: user.id },
              },
            },
          },
        ],
      };
      if (challengeId) {
        where = {
          AND: [
            participantWhere,
            { challengeId },
          ],
        };
      } else {
        where = participantWhere;
      }
    }

    const submissions = await prisma.submission.findMany({
      where,
      include: {
        challenge: true,
        hackathon: true,
        user: { select: { id: true, name: true, email: true, avatarInitials: true } },
        team: {
          include: {
            members: {
              include: {
                user: { select: { id: true, name: true, email: true, avatarInitials: true } },
              },
            },
          },
        },
        files: true,
        evaluations: isJudge
          ? { where: { judgeId: user.id }, include: { scores: true } }
          : isAdmin
          ? { include: { scores: true, judge: { select: { id: true, name: true } } } }
          : { where: { status: { not: 'DRAFT_SAVED' } }, include: { scores: { include: { criterion: true } }, judge: { select: { id: true, name: true } } } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ submissions });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { submissionId, teamId, title, shortDescription, detailedWriteup, demoUrl, githubUrl, videoUrl, thumbnailUrl, pdfUrl, isDraft, files } = body;
    let { challengeId, hackathonId } = body;

    // Cross-check challengeId vs hackathonId in case caller passed one in the other field
    if (challengeId && !hackathonId) {
      const maybeHackathon = await prisma.hackathon.findFirst({
        where: { OR: [{ id: challengeId }, { code: challengeId }] },
      });
      if (maybeHackathon) {
        hackathonId = maybeHackathon.id;
        challengeId = undefined;
      }
    }
    if (hackathonId && !challengeId) {
      const maybeChallenge = await prisma.challenge.findFirst({
        where: { OR: [{ id: hackathonId }, { code: hackathonId }] },
      });
      if (maybeChallenge) {
        challengeId = maybeChallenge.id;
        hackathonId = undefined;
      }
    }

    // Requirement 2: Challenges and Hackathons automatically close when time period exceeds. No more submissions will be taken.
    const now = new Date();
    if (challengeId) {
      const ch = await prisma.challenge.findFirst({
        where: { OR: [{ id: challengeId }, { code: challengeId }] },
      });
      if (ch) {
        challengeId = ch.id;
        const deadline = ch.challengeEnd || ch.submissionDeadline;
        const isTimeExceeded = deadline && now > new Date(deadline);
        const isClosed = isTimeExceeded || ch.status === 'COMPLETED' || ch.status === 'SUBMISSION_CLOSED' || ch.status === 'ARCHIVED' || ch.status === 'RESULTS_PUBLISHED';
        if (isClosed) {
          return NextResponse.json(
            { error: 'This challenge has automatically closed as the time period has exceeded. No more submissions will be taken.' },
            { status: 400 }
          );
        }
      }
    }

    if (hackathonId) {
      const hk = await prisma.hackathon.findFirst({
        where: { OR: [{ id: hackathonId }, { code: hackathonId }] },
      });
      if (hk) {
        hackathonId = hk.id;
        const deadline = hk.eventEnd || hk.submissionDeadline;
        const isTimeExceeded = deadline && now > new Date(deadline);
        const isClosed = isTimeExceeded || hk.status === 'COMPLETED' || hk.status === 'SUBMISSION_CLOSED' || hk.status === 'ARCHIVED' || hk.status === 'RESULTS_PUBLISHED';
        if (isClosed) {
          return NextResponse.json(
            { error: 'This hackathon has automatically closed as the time period has exceeded. No more submissions will be taken.' },
            { status: 400 }
          );
        }
      }
    }

    let effectiveSubmissionId: string | undefined = submissionId || undefined;

    let resolvedTeamId = teamId || null;
    if (!resolvedTeamId && challengeId) {
      const reg = await prisma.challengeRegistration.findFirst({
        where: {
          challengeId,
          status: { not: 'CANCELLED' },
          OR: [
            { userId: user.id },
            { team: { members: { some: { userId: user.id } } } },
          ],
        },
      });
      if (reg?.teamId) resolvedTeamId = reg.teamId;
    }
    if (!resolvedTeamId && hackathonId) {
      const reg = await prisma.hackathonRegistration.findFirst({
        where: {
          hackathonId,
          status: { not: 'CANCELLED' },
          OR: [
            { userId: user.id },
            { team: { members: { some: { userId: user.id } } } },
          ],
        },
      });
      if (reg?.teamId) resolvedTeamId = reg.teamId;
    }
    if (!resolvedTeamId && (challengeId || hackathonId)) {
      const teamForComp = await prisma.team.findFirst({
        where: {
          ...(challengeId ? { challengeId } : { hackathonId }),
          members: { some: { userId: user.id } },
        },
      });
      if (teamForComp) resolvedTeamId = teamForComp.id;
    }

    if (!effectiveSubmissionId && (challengeId || hackathonId)) {
      if (user.role !== 'SUPER_ADMIN') {
        const existingSubmitted = await prisma.submission.findFirst({
          where: {
            OR: [
              ...(challengeId ? [{ challengeId }] : []),
              ...(hackathonId ? [{ hackathonId }] : []),
            ],
            AND: [
              {
                OR: [
                  { userId: user.id },
                  ...(resolvedTeamId ? [{ teamId: resolvedTeamId }] : []),
                ],
              },
            ],
            status: { not: 'DRAFT' },
          },
        });
        if (existingSubmitted) {
          return NextResponse.json(
            { error: 'You can only submit once. This challenge / hackathon has already been submitted.' },
            { status: 400 }
          );
        }
      }

      const existingDraft = await prisma.submission.findFirst({
        where: {
          status: 'DRAFT',
          OR: [
            ...(challengeId ? [{ challengeId }] : []),
            ...(hackathonId ? [{ hackathonId }] : []),
          ],
          AND: [
            {
              OR: [
                { userId: user.id },
                ...(resolvedTeamId ? [{ teamId: resolvedTeamId }] : []),
              ],
            },
          ],
        },
        orderBy: { updatedAt: 'desc' },
      });
      if (existingDraft) {
        effectiveSubmissionId = existingDraft.id;
      }
    }

    if (effectiveSubmissionId) {
      // Update existing submission
      const existing = await prisma.submission.findUnique({
        where: { id: effectiveSubmissionId },
        include: { team: { include: { members: true } }, challenge: true, hackathon: true },
      });
      if (!existing) return NextResponse.json({ error: 'Submission not found' }, { status: 404 });

      // Check if associated challenge or hackathon has expired
      if (existing.challenge) {
        const deadline = existing.challenge.challengeEnd || existing.challenge.submissionDeadline;
        if ((deadline && now > new Date(deadline)) || existing.challenge.status === 'COMPLETED' || existing.challenge.status === 'SUBMISSION_CLOSED' || existing.challenge.status === 'ARCHIVED' || existing.challenge.status === 'RESULTS_PUBLISHED') {
          return NextResponse.json(
            { error: 'This challenge has automatically closed as the time period has exceeded. No more submissions will be taken.' },
            { status: 400 }
          );
        }
      }
      if (existing.hackathon) {
        const deadline = existing.hackathon.eventEnd || existing.hackathon.submissionDeadline;
        if ((deadline && now > new Date(deadline)) || existing.hackathon.status === 'COMPLETED' || existing.hackathon.status === 'SUBMISSION_CLOSED' || existing.hackathon.status === 'ARCHIVED' || existing.hackathon.status === 'RESULTS_PUBLISHED') {
          return NextResponse.json(
            { error: 'This hackathon has automatically closed as the time period has exceeded. No more submissions will be taken.' },
            { status: 400 }
          );
        }
      }

      const isTeamMember = existing.team?.members.some((m) => m.userId === user.id) || existing.team?.leaderId === user.id;
      if (existing.userId !== user.id && !isTeamMember && user.role !== 'SUPER_ADMIN') {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }

      // Requirement 5: If challenge/hackathon is already submitted, don't allow to re-submit
      if (existing.status !== 'DRAFT' && user.role !== 'SUPER_ADMIN') {
        return NextResponse.json(
          { error: 'You can only submit once. This challenge / hackathon has already been submitted.' },
          { status: 400 }
        );
      }

      // Also check if another submitted entry already exists for this competition + contender (handles rapid double-clicks)
      const compChId = existing.challengeId || challengeId;
      const compHkId = existing.hackathonId || hackathonId;
      const effectiveTeamId = teamId !== undefined ? (teamId || null) : (existing.teamId || resolvedTeamId);
      if (user.role !== 'SUPER_ADMIN' && (compChId || compHkId)) {
        const alreadySubmittedElsewhere = await prisma.submission.findFirst({
          where: {
            id: { not: effectiveSubmissionId },
            status: { not: 'DRAFT' },
            OR: [
              ...(compChId ? [{ challengeId: compChId }] : []),
              ...(compHkId ? [{ hackathonId: compHkId }] : []),
            ],
            AND: [
              {
                OR: [
                  { userId: user.id },
                  ...(effectiveTeamId ? [{ teamId: effectiveTeamId }] : []),
                ],
              },
            ],
          },
        });
        if (alreadySubmittedElsewhere) {
          return NextResponse.json(
            { error: 'You can only submit once. This challenge / hackathon has already been submitted.' },
            { status: 400 }
          );
        }
      }

      const nextVersion = existing.version === 'v1' ? 'v2' : existing.version === 'v2' ? 'v3' : 'v4';

      const updated = await prisma.submission.update({
        where: { id: effectiveSubmissionId },
        data: {
          teamId: effectiveTeamId,
          title: title || existing.title,
          shortDescription: shortDescription ?? existing.shortDescription,
          detailedWriteup: detailedWriteup ?? existing.detailedWriteup,
          demoUrl: demoUrl ?? existing.demoUrl,
          githubUrl: githubUrl ?? existing.githubUrl,
          videoUrl: videoUrl ?? existing.videoUrl,
          thumbnailUrl: thumbnailUrl ?? existing.thumbnailUrl,
          pdfUrl: pdfUrl ?? existing.pdfUrl,
          version: nextVersion,
          status: isDraft ? 'DRAFT' : 'SUBMITTED',
        },
      });

      if (Array.isArray(files)) {
        // Remove existing files and insert newly uploaded files
        await prisma.submissionFile.deleteMany({ where: { submissionId: effectiveSubmissionId } });
        for (const file of files) {
          await prisma.submissionFile.create({
            data: {
              submissionId: effectiveSubmissionId,
              fileName: file.fileName || file.name || 'file',
              fileType: file.fileType || file.type || 'image/png',
              fileSize: file.fileSize || file.size || '1 MB',
              fileUrl: file.fileUrl || file.url || '',
            },
          });
        }
      }

      if (existing.status === 'DRAFT' && !isDraft) {
        await prisma.notification.create({
          data: {
            userId: user.id,
            title: 'Submission received',
            message: `${updated.title} (${updated.code})`,
            link: '#submissions',
          },
        });
      }

      const fullUpdated = await prisma.submission.findUnique({
        where: { id: effectiveSubmissionId },
        include: { files: true, team: true, challenge: true, hackathon: true },
      });

      // If team submission, notify other members about update
      if (existing.teamId) {
        const otherMembers = await prisma.teamMember.findMany({
          where: { teamId: existing.teamId, userId: { not: user.id } },
        });
        for (const tm of otherMembers) {
          await prisma.notification.create({
            data: {
              userId: tm.userId,
              title: isDraft ? 'Team draft updated' : 'Team submission updated',
              message: `${user.name} updated the team submission for ${updated.title}.`,
              type: 'Teams',
              link: '#workspace',
            },
          });
        }
      }

      return NextResponse.json({ success: true, submission: fullUpdated });
    }

    // Create new submission with collision-safe code
    const existingCodes = await prisma.submission.findMany({ select: { code: true } });
    let maxNum = 5400 + existingCodes.length;
    for (const row of existingCodes) {
      const m = /^SUB-(\d+)$/.exec(row.code || '');
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
      }
    }
    const code = `SUB-${maxNum + 1}`;

    const newSub = await prisma.submission.create({
      data: {
        code,
        challengeId: challengeId || null,
        hackathonId: hackathonId || null,
        userId: user.id,
        teamId: resolvedTeamId,
        title: title || 'Untitled Project',
        shortDescription: shortDescription || '',
        detailedWriteup: detailedWriteup || '',
        demoUrl: demoUrl || '',
        githubUrl: githubUrl || '',
        videoUrl: videoUrl || '',
        thumbnailUrl: thumbnailUrl || '',
        pdfUrl: pdfUrl || '',
        version: 'v1',
        status: isDraft ? 'DRAFT' : 'SUBMITTED',
      },
    });

    if (files && Array.isArray(files) && files.length > 0) {
      for (const file of files) {
        await prisma.submissionFile.create({
          data: {
            submissionId: newSub.id,
            fileName: file.fileName || file.name || 'file',
            fileType: file.fileType || file.type || 'image/png',
            fileSize: file.fileSize || file.size || '1 MB',
            fileUrl: file.fileUrl || file.url || '',
          },
        });
      }
    }

    const fullNewSub = await prisma.submission.findUnique({
      where: { id: newSub.id },
      include: { files: true, team: true, challenge: true, hackathon: true },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: isDraft ? 'Draft saved' : 'Submission received',
        message: `${newSub.title} (${newSub.code})`,
        link: '#submissions',
      },
    });

    if (resolvedTeamId) {
      const otherMembers = await prisma.teamMember.findMany({
        where: { teamId: resolvedTeamId, userId: { not: user.id } },
      });
      for (const tm of otherMembers) {
        await prisma.notification.create({
          data: {
            userId: tm.userId,
            title: isDraft ? 'Team draft created' : 'Team project submitted',
            message: `${user.name} created ${isDraft ? 'a draft' : 'a submission'} for ${newSub.title} in your team workspace.`,
            type: 'Teams',
            link: '#workspace',
          },
        });
      }
    }

    return NextResponse.json({ success: true, submission: fullNewSub || newSub });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
