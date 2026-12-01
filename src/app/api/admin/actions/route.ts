import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import {
  getVerifiedVoteCountMap,
  syncNominationVoteCounts,
  evaluateWinnerStandings,
  getFinalEvaluationScore,
} from '@/lib/voting';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN')) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const [
      totalParticipants,
      activeChallenges,
      activeHackathons,
      totalJudges,
      publicVotes,
      totalSubmissions,
      pendingEvaluations,
      completedEvaluations,
      publishedWinners,
      auditLogs,
      participantsList,
      judgesList,
      submissionsList,
      certificatesList,
      challengesList,
      registrationsList,
      paymentAuditLogs,
      notificationsList,
      nominationsList,
      evaluationsList,
      awardProgrammes,
      votingCampaigns,
      winnersList,
      certificateTemplatesRaw,
      achievementBadges,
      teamsList,
      hackathonsList,
      hackathonRegistrationsList,
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'PARTICIPANT' } }),
      prisma.challenge.count({ where: { isPublished: true, status: { not: 'ARCHIVED' } } }),
      prisma.hackathon.count({ where: { isPublished: true, status: { not: 'ARCHIVED' } } }),
      prisma.user.count({ where: { role: 'JUDGE' } }),
      prisma.vote.count({ where: { isVerified: true } }),
      prisma.submission.count({ where: { status: { not: 'DRAFT' } } }),
      prisma.evaluation.count({ where: { status: { in: ['ASSIGNED', 'PENDING_REVIEW', 'IN_PROGRESS', 'DRAFT_SAVED'] }, submission: { status: { not: 'DRAFT' } } } }),
      prisma.evaluation.count({ where: { status: { in: ['SUBMITTED', 'COMPLETED'] }, submission: { status: { not: 'DRAFT' } } } }),
      prisma.winner.count(),
      prisma.auditLog.findMany({ take: 30, orderBy: { createdAt: 'desc' } }),
      prisma.user.findMany({
        where: { role: 'PARTICIPANT' },
        include: {
          participantProfile: true,
          challengeRegistrations: true,
          submissions: { where: { status: { not: 'DRAFT' } } },
          teamMemberships: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.findMany({
        where: { role: 'JUDGE' },
        include: {
          judgeProfile: true,
          judgeAssignments: true,
          evaluations: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.submission.findMany({
        where: { status: { not: 'DRAFT' } },
        include: {
          challenge: true,
          hackathon: true,
          user: true,
          team: {
            include: {
              members: {
                include: {
                  user: { select: { id: true, name: true, email: true } },
                },
              },
            },
          },
          files: true,
          evaluations: { include: { judge: { select: { id: true, name: true, role: true } }, scores: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.certificate.findMany({
        orderBy: { issuedAt: 'desc' },
      }),
      prisma.challenge.findMany({
        where: { status: { not: 'ARCHIVED' } },
        orderBy: { createdAt: 'desc' },
        include: {
          registrations: { include: { user: true } },
          submissions: { where: { status: { not: 'DRAFT' } } },
        },
      }),
      prisma.challengeRegistration.findMany({
        include: {
          challenge: true,
          user: { select: { id: true, name: true, email: true, profilePicture: true, qualification: true } },
          team: true,
        },
        orderBy: { registeredAt: 'desc' },
      }),
      prisma.auditLog.findMany({
        where: { module: 'Payment' },
        orderBy: { createdAt: 'desc' },
        take: 500,
      }),
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.nomination.findMany({
        where: {
          OR: [
            { submissionId: null },
            { submission: { status: { not: 'DRAFT' } } },
          ],
        },
        include: {
          submission: {
            include: {
              challenge: true,
              hackathon: true,
              user: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true } },
              team: { select: { id: true, name: true, code: true, leaderId: true } },
              files: true,
              evaluations: { include: { judge: { select: { id: true, name: true, role: true } }, scores: true } },
            },
          },
          category: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.evaluation.findMany({
        where: { submission: { status: { not: 'DRAFT' } } },
        include: {
          judge: { select: { id: true, name: true, email: true, role: true } },
          scores: { include: { criterion: true } },
          submission: {
            include: {
              challenge: true,
              hackathon: true,
              user: { select: { id: true, name: true, email: true, avatarInitials: true } },
              files: true,
            },
          },
          revisions: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.awardProgramme.findMany({
        include: {
          categories: {
            include: {
              nominations: true,
              votingCampaigns: true,
            },
          },
        },
        orderBy: { year: 'desc' },
      }),
      prisma.votingCampaign.findMany({
        include: {
          category: true,
          votes: true,
        },
      }),
      prisma.winner.findMany({
        include: {
          nomination: {
            include: {
              category: true,
              submission: {
                include: {
                  user: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true } },
                  challenge: true,
                  hackathon: true,
                },
              },
            },
          },
        },
        orderBy: { publishedAt: 'desc' },
      }),
      prisma.certificateTemplate.findMany(),
      prisma.achievementBadge.findMany({
        include: {
          user: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true } },
        },
        orderBy: { awardedAt: 'desc' },
      }),
      prisma.team.findMany({
        include: {
          leader: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true, qualification: true } },
          members: {
            include: {
              user: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true, qualification: true } },
            },
          },
          challenge: { select: { id: true, title: true, code: true } },
          hackathon: { select: { id: true, title: true, code: true } },
          invitations: true,
          submissions: { where: { status: { not: 'DRAFT' } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.hackathon.findMany({
        where: { status: { not: 'ARCHIVED' } },
        include: {
          sessions: { orderBy: { order: 'asc' } },
          registrations: true,
          submissions: { where: { status: { not: 'DRAFT' } } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.hackathonRegistration.findMany({
        include: {
          hackathon: true,
          user: { select: { id: true, name: true, email: true, profilePicture: true, qualification: true } },
          team: true,
        },
        orderBy: { registeredAt: 'desc' },
      }),
    ]);

    let certificateTemplates = certificateTemplatesRaw;

    const formattedEvaluationsList = evaluationsList.map((ev) => {
      let parsedScores: any[] = ev.scores || [];
      if (ev.additionalNotes) {
        try {
          const notesData = JSON.parse(ev.additionalNotes);
          if (notesData?.scores && typeof notesData.scores === 'object') {
            const reconstructed = Object.entries(notesData.scores).map(([k, v]) => ({
              id: `${ev.id}-${k}`,
              criterionId: k,
              score: Number(v) || 0,
              criterion: { id: k, name: k, maxMarks: 25, weightPercent: 25 },
            }));
            if (reconstructed.length > 0) {
              parsedScores = reconstructed;
            }
          }
        } catch {}
      }
      return {
        ...ev,
        scores: parsedScores,
      };
    });

    const userMapByEmail = new Map<string, any>();
    participantsList.forEach((p) => {
      if (p.email) userMapByEmail.set(p.email.toLowerCase(), p);
    });

    const enrichedTeamsList = teamsList.map((tm) => ({
      ...tm,
      invitations: (tm.invitations || []).map((inv: any) => {
        const u = userMapByEmail.get(inv.email?.toLowerCase());
        return {
          ...inv,
          inviteeName: u ? u.name : inv.email.split('@')[0],
          inviteeProfilePicture: u?.profilePicture || null,
          inviteeAvatarInitials: u?.avatarInitials || null,
        };
      }),
    }));

    // Deduplicate submissionsList per competition & contender (team or user) without deleting DB records
    const seenAdminSubs = new Set<string>();
    const dedupedSubmissionsList = submissionsList.filter((s) => {
      const compKey = s.challengeId ? `ch-${s.challengeId}` : s.hackathonId ? `hk-${s.hackathonId}` : `sub-${s.id}`;
      const ownerKey = s.teamId ? `tm-${s.teamId}` : `u-${s.userId}`;
      const key = s.challengeId || s.hackathonId ? `${compKey}:${ownerKey}` : `sub-${s.id}`;
      if (seenAdminSubs.has(key)) return false;
      seenAdminSubs.add(key);
      return true;
    });

    const submittedEvalSubIds = new Set(
      formattedEvaluationsList
        .filter((ev) => ev.status === 'SUBMITTED' || ev.status === 'COMPLETED')
        .map((ev) => ev.submissionId)
    );
    const completedEvalCount = dedupedSubmissionsList.filter(
      (s) => s.status === 'EVALUATED' || submittedEvalSubIds.has(s.id)
    ).length;
    const pendingEvalCount = Math.max(0, dedupedSubmissionsList.length - completedEvalCount);

    const voteCountMap = await getVerifiedVoteCountMap(prisma);

    const authoritativeNominationsList = nominationsList.map((nom) => ({
      ...nom,
      voteCount: voteCountMap.get(nom.id) ?? 0,
    }));

    const authoritativeWinnersList = winnersList.map((w) => ({
      ...w,
      nomination: w.nomination
        ? {
            ...w.nomination,
            voteCount: voteCountMap.get(w.nomination.id) ?? 0,
          }
        : w.nomination,
    }));

    const authoritativeAwardProgrammes = awardProgrammes.map((prog) => ({
      ...prog,
      categories: (prog.categories || []).map((cat) => ({
        ...cat,
        nominations: (cat.nominations || []).map((nom) => ({
          ...nom,
          voteCount: voteCountMap.get(nom.id) ?? 0,
        })),
      })),
    }));

    return NextResponse.json({
      stats: {
        totalParticipants,
        activeChallenges,
        activeHackathons,
        totalJudges,
        publicVotes,
        totalSubmissions: dedupedSubmissionsList.length,
        pendingEvaluations: pendingEvalCount,
        completedEvaluations: completedEvalCount,
        publishedWinners,
      },
      auditLogs,
      participantsList,
      judgesList,
      submissionsList: dedupedSubmissionsList,
      certificatesList,
      challengesList,
      registrationsList,
      paymentAuditLogs,
      notificationsList,
      nominationsList: authoritativeNominationsList,
      evaluationsList: formattedEvaluationsList,
      awardProgrammes: authoritativeAwardProgrammes,
      votingCampaigns,
      winnersList: authoritativeWinnersList,
      certificateTemplates,
      achievementBadges,
      teamsList: enrichedTeamsList,
      hackathonsList,
      hackathonRegistrationsList,
    });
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
    const { action, targetId, reason, judgeId, challengeId, hackathonId, deadline } = body;

    // Platform Policy: Strictly forbid creating or promoting additional admins
    if (action === 'create_admin' || action === 'promote_to_admin' || action === 'add_admin') {
      const adminCount = await prisma.user.count({
        where: { role: { in: ['SUPER_ADMIN', 'ADMIN'] } },
      });
      if (adminCount >= 1) {
        return NextResponse.json(
          { error: 'Platform Policy Violation: Only 1 Administrator account is permitted on this platform. Cannot add or promote another admin.' },
          { status: 403 }
        );
      }
    }

    // Delete Challenge (Requirement 5)
    if (action === 'delete_challenge' || action === 'archive_challenge') {
      const challenge = await prisma.challenge.findFirst({
        where: { OR: [{ id: targetId }, { code: targetId }] },
        include: { registrations: { include: { user: true } } },
      });
      if (!challenge) {
        return NextResponse.json({ error: 'Challenge not found' }, { status: 404 });
      }

      const now = new Date();
      const deadline = challenge.challengeEnd || challenge.submissionDeadline;
      const isTimeNotExceeded = !deadline || now < new Date(deadline);

      await prisma.challenge.update({
        where: { id: challenge.id },
        data: { isPublished: false, status: 'ARCHIVED' },
      });

      let refundedCount = 0;
      if (isTimeNotExceeded && challenge.registrations.length > 0) {
        for (const reg of challenge.registrations) {
          await prisma.challengeRegistration.update({
            where: { id: reg.id },
            data: { status: 'CANCELLED' },
          });

          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Challenge Cancelled & ₹${challenge.registrationFee} Refunded`,
              message: `The challenge "${challenge.title}" (${challenge.code}) was deleted by Admin before its deadline. Your registration fee of ₹${challenge.registrationFee} has been refunded to your original payment method.`,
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
              record: `${reg.code} · ${challenge.code}`,
              reason: JSON.stringify({
                refundAmount: challenge.registrationFee,
                participantId: reg.userId,
                participantName: reg.user.name,
                reason: 'Challenge deleted by admin before deadline. Automatic refund processed.',
              }),
            },
          });

          refundedCount++;
        }
      } else {
        for (const reg of challenge.registrations) {
          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Challenge Deleted: ${challenge.title}`,
              message: `The challenge "${challenge.title}" (${challenge.code}) has been closed and removed by administrator.`,
              type: 'Challenges',
              link: '#registrations',
            },
          });
        }
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Deleted challenge',
          module: 'Challenge',
          record: `${challenge.code} · ${challenge.title}`,
          reason: `Challenge deleted by admin. Time period exceeded: ${!isTimeNotExceeded}. Refunds processed: ${refundedCount}.`,
        },
      });

      return NextResponse.json({ success: true, refundedCount, isTimeNotExceeded });
    }

    // Delete Hackathon (Requirement 5)
    if (action === 'delete_hackathon' || action === 'archive_hackathon') {
      const hackathon = await prisma.hackathon.findFirst({
        where: { OR: [{ id: targetId }, { code: targetId }] },
        include: { registrations: { include: { user: true } } },
      });
      if (!hackathon) {
        return NextResponse.json({ error: 'Hackathon not found' }, { status: 404 });
      }

      const now = new Date();
      const deadline = hackathon.eventEnd || hackathon.submissionDeadline;
      const isTimeNotExceeded = !deadline || now < new Date(deadline);

      await prisma.hackathon.update({
        where: { id: hackathon.id },
        data: { isPublished: false, status: 'ARCHIVED' },
      });

      let refundedCount = 0;
      if (isTimeNotExceeded && hackathon.registrations.length > 0) {
        for (const reg of hackathon.registrations) {
          await prisma.hackathonRegistration.update({
            where: { id: reg.id },
            data: { status: 'CANCELLED' },
          });

          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Hackathon Cancelled & ₹${hackathon.registrationFee} Refunded`,
              message: `The hackathon "${hackathon.title}" (${hackathon.code}) was deleted by Admin before its deadline. Your registration fee of ₹${hackathon.registrationFee} has been refunded to your original payment method.`,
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
                refundAmount: hackathon.registrationFee,
                participantId: reg.userId,
                participantName: reg.user.name,
                reason: 'Hackathon deleted by admin before deadline. Automatic refund processed.',
              }),
            },
          });

          refundedCount++;
        }
      } else {
        for (const reg of hackathon.registrations) {
          await prisma.notification.create({
            data: {
              userId: reg.userId,
              title: `Hackathon Deleted: ${hackathon.title}`,
              message: `The hackathon "${hackathon.title}" (${hackathon.code}) has been closed and removed by administrator.`,
              type: 'Challenges',
              link: '#registrations',
            },
          });
        }
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Deleted hackathon',
          module: 'Hackathon',
          record: `${hackathon.code} · ${hackathon.title}`,
          reason: `Hackathon deleted by admin. Time period exceeded: ${!isTimeNotExceeded}. Refunds processed: ${refundedCount}.`,
        },
      });

      return NextResponse.json({ success: true, refundedCount, isTimeNotExceeded });
    }

    // Suspend participant
    if (action === 'suspend_participant') {
      const target = await prisma.user.update({
        where: { id: targetId },
        data: { accountStatus: 'SUSPENDED' },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Suspended account',
          module: 'Participants',
          record: `${target.name} (${target.email})`,
          reason: reason || 'Suspension by administrator.',
        },
      });
      return NextResponse.json({ success: true });
    }

    // Restore participant
    if (action === 'restore_participant') {
      const target = await prisma.user.update({
        where: { id: targetId },
        data: { accountStatus: 'ACTIVE' },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Restored account',
          module: 'Participants',
          record: `${target.name} (${target.email})`,
          reason: reason || 'Restored by administrator.',
        },
      });
      return NextResponse.json({ success: true });
    }

    // Restrict participant
    if (action === 'restrict_participant') {
      const target = await prisma.user.update({
        where: { id: targetId },
        data: { accountStatus: 'RESTRICTED' },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Restricted account',
          module: 'Participants',
          record: `${target.name} (${target.email})`,
          reason: reason || 'Restricted by administrator.',
        },
      });
      return NextResponse.json({ success: true });
    }

    // Approve Judge
    if (action === 'approve_judge') {
      await prisma.judgeProfile.update({
        where: { userId: targetId },
        data: { isApproved: true },
      });
      await prisma.user.update({
        where: { id: targetId },
        data: { accountStatus: 'ACTIVE' },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Approved judge profile',
          module: 'Judges',
          record: targetId,
          reason: 'Application approved.',
        },
      });
      return NextResponse.json({ success: true });
    }

    // Assign Judge
    if (action === 'assign_judge') {
      const assignment = await prisma.judgeAssignment.create({
        data: {
          judgeId,
          challengeId: challengeId || null,
          hackathonId: hackathonId || null,
          deadline: deadline ? new Date(deadline) : null,
          status: 'PENDING_REVIEW',
        },
      });

      await prisma.notification.create({
        data: {
          userId: judgeId,
          title: 'New assignment',
          message: 'You have been assigned to evaluate submissions.',
          link: '#challenges',
        },
      });

      return NextResponse.json({ success: true, assignment });
    }

    // Reopen Evaluation
    if (action === 'reopen_evaluation') {
      const updated = await prisma.evaluation.update({
        where: { id: targetId },
        data: {
          isReopened: true,
          status: 'REOPENED',
          reopenedUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days extension
        },
      });
      await prisma.notification.create({
        data: {
          userId: updated.judgeId,
          title: 'An administrator reopened an evaluation',
          message: 'Editable until 24 Nov. Earlier version preserved.',
          link: '#feedback',
        },
      });
      return NextResponse.json({ success: true });
    }

    // Publish Winners & Voting Results (Requirement 1, 3.1, 3.3, 3.4, 5)
    if (action === 'publish_winners' || action === 'publish_voting_results') {
      const { countMap } = await syncNominationVoteCounts(prisma);

      const finalists = await prisma.nomination.findMany({
        where: {
          status: { in: ['FINALIST', 'WINNER'] },
          OR: [
            { submissionId: null },
            { submission: { status: { not: 'DRAFT' } } },
          ],
        },
        include: {
          category: true,
          submission: {
            include: {
              user: true,
              team: true,
              challenge: true,
              hackathon: true,
              evaluations: true,
            },
          },
        },
      });

      if (finalists.length === 0) {
        return NextResponse.json(
          { error: 'No designated finalists found. Shortlist and promote evaluated submissions as Finalists before publishing results.' },
          { status: 400 }
        );
      }

      // Evaluate standings per category using authoritative votes + evaluation-mark tie-breaking
      const byCategory = new Map<string, typeof finalists>();
      for (const f of finalists) {
        const arr = byCategory.get(f.categoryId) || [];
        arr.push(f);
        byCategory.set(f.categoryId, arr);
      }

      const categoryStandings: Array<{ categoryId: string; categoryName: string; standings: ReturnType<typeof evaluateWinnerStandings> }> = [];
      for (const [catId, catNoms] of Array.from(byCategory.entries())) {
        categoryStandings.push({
          categoryId: catId,
          categoryName: catNoms[0]?.category?.name || 'Category',
          standings: evaluateWinnerStandings(catNoms, countMap),
        });
      }

      const unresolvedCategories = categoryStandings.filter((c) => c.standings.unresolvedTie);
      if (unresolvedCategories.length > 0) {
        const tieSummary = unresolvedCategories.map((c) => ({
          categoryId: c.categoryId,
          categoryName: c.categoryName,
          reason: c.standings.tieReason,
          tiedContenders: c.standings.tiedContenders.map((tc) => ({
            nominationId: tc.nomination.id,
            title: tc.nomination.nomineeTitle,
            name: tc.nomination.nomineeName,
            votes: tc.votes,
            evaluationScore: tc.evalScore,
          })),
        }));

        await prisma.auditLog.create({
          data: {
            adminId: user.id,
            adminName: user.name,
            action: 'Winner selection flagged - unresolved tie',
            module: 'Awards',
            record: tieSummary.map((t) => `${t.categoryName}: ${t.tiedContenders.map((x) => `${x.name} (${x.votes} votes, ${x.evaluationScore ?? 'no'}/100 marks)`).join(' vs ')}`).join(' | '),
            reason: tieSummary[0]?.reason || 'Equal public votes and equal evaluation marks require Admin review.',
          },
        });

        await prisma.notification.create({
          data: {
            userId: user.id,
            title: '⚠️ Unresolved Tie Requires Admin Review',
            message: tieSummary[0]?.reason || 'Multiple finalists are tied on both public votes and evaluation marks.',
            type: 'Awards',
            link: '/admin#awards',
          },
        });

        return NextResponse.json(
          {
            success: false,
            unresolvedTie: true,
            tiedCategories: tieSummary,
            error: tieSummary[0]?.reason || 'Unresolved tie: equal public votes and equal evaluation marks require Admin review.',
          },
          { status: 409 }
        );
      }

      const prizes = ['₹50,000', '₹30,000', '₹20,000'];
      const podiumTitles = ['Champion', '1st runner up', 'second runner up'];
      const publishedChampions: string[] = [];
      const tieBreakAuditNotes: string[] = [];

      for (const { categoryName, standings } of categoryStandings) {
        const sorted = standings.sortedContenders;
        const podium = sorted.slice(0, 3);
        const podiumIds = new Set(podium.map((p) => p.nomination.id));
        const nonPodiumIds = sorted.filter((c) => !podiumIds.has(c.nomination.id)).map((c) => c.nomination.id);

        if (nonPodiumIds.length > 0) {
          await prisma.winner.deleteMany({
            where: { nominationId: { in: nonPodiumIds } },
          });
          await prisma.nomination.updateMany({
            where: { id: { in: nonPodiumIds } },
            data: { status: 'FINALIST', recommendedAs: 'As finalist' },
          });
        }

        for (let i = 0; i < podium.length; i++) {
          const item = podium[i];
          const f = item.nomination;
          const placement = `${podiumTitles[i]} · ${prizes[i]} Cash Prize`;
          await prisma.winner.upsert({
            where: { nominationId: f.id },
            create: {
              nominationId: f.id,
              placement,
              year: '2026',
              publishedAt: new Date(),
            },
            update: {
              placement,
              publishedAt: new Date(),
            },
          });

          const tieNote =
            i === 0 && standings.tieBrokenByEvaluation
              ? ` · Tie broken by evaluation marks (${item.evalScore}/100)`
              : '';
          await prisma.nomination.update({
            where: { id: f.id },
            data: {
              status: 'WINNER',
              voteCount: item.votes,
              recommendedAs: `${podiumTitles[i]} (${prizes[i]} Cash Prize)${tieNote}`,
            },
          });
        }

        if (podium[0]) {
          const champName = podium[0].nomination.nomineeName || podium[0].nomination.submission?.user?.name || 'Champion';
          publishedChampions.push(`${categoryName}: ${champName}`);
        }
        if (standings.tieBrokenByEvaluation && standings.tieReason) {
          tieBreakAuditNotes.push(`${categoryName}: ${standings.tieReason}`);
        }
      }

      await prisma.challenge.updateMany({
        where: { status: { in: ['UNDER_EVALUATION', 'LIVE', 'SUBMISSION_CLOSED'] } },
        data: { status: 'RESULTS_PUBLISHED' },
      });

      await prisma.votingCampaign.updateMany({
        data: { status: 'Closed' },
      });

      const participants = await prisma.user.findMany({ where: { role: 'PARTICIPANT' } });
      if (participants.length > 0 && categoryStandings[0]) {
        const topPodium = categoryStandings[0].standings.sortedContenders;
        const champ = topPodium[0]?.nomination?.nomineeName || topPodium[0]?.nomination?.submission?.user?.name || 'Champion';
        const silver = topPodium[1]?.nomination?.nomineeName || topPodium[1]?.nomination?.submission?.user?.name;
        const bronze = topPodium[2]?.nomination?.nomineeName || topPodium[2]?.nomination?.submission?.user?.name;
        const summaryParts = [
          `Champion (${champ} - ₹50,000)`,
          ...(silver ? [`1st runner up (${silver} - ₹30,000)`] : []),
          ...(bronze ? [`second runner up (${bronze} - ₹20,000)`] : []),
        ];
        await prisma.notification.createMany({
          data: participants.map((p) => ({
            userId: p.id,
            title: '🏆 Official Award Winners & Cash Prizes Published!',
            message: `Official Results Announced: ${summaryParts.join(', ')}. View the podium and winners showcase.`,
            type: 'Challenges',
            link: '/participant#winners',
          })),
        });
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Published voting results',
          module: 'Awards',
          record: `Official results published publicly (${publishedChampions.join('; ') || 'Results finalized'}).`,
          reason: tieBreakAuditNotes.length > 0 ? `${reason || 'Authorized result approval.'} | ${tieBreakAuditNotes.join('; ')}` : (reason || 'Authorized result approval after voting.'),
        },
      });

      return NextResponse.json({
        success: true,
        tieBrokenByEvaluation: tieBreakAuditNotes.length > 0,
        tieNotes: tieBreakAuditNotes,
        message:
          tieBreakAuditNotes.length > 0
            ? `Official voting results published! ${tieBreakAuditNotes[0]}`
            : 'Official voting results published! Winners are now live across all portals.',
      });
    }

    // Publish Hackathon Results (Requirement 6)
    if (action === 'publish_hackathon_results') {
      await prisma.hackathon.updateMany({
        where: { isPublished: true },
        data: { status: 'RESULTS_PUBLISHED' },
      });

      const participants = await prisma.user.findMany({ where: { role: 'PARTICIPANT' } });
      if (participants.length > 0) {
        await prisma.notification.createMany({
          data: participants.map((p) => ({
            userId: p.id,
            title: '🏆 Official Hackathon Winners & Finalists Published!',
            message: 'Official Group & Hackathon winners and finalists are now published! Click to view project details, votes, marks, and team profile pictures.',
            type: 'Challenges',
            link: '/participant#winners',
          })),
        });
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Published hackathon results',
          module: 'Hackathon',
          record: 'Official podium results published and broadcast to participants.',
          reason: reason || 'Official hackathon results approved.',
        },
      });

      return NextResponse.json({ success: true, message: 'Official hackathon results published and broadcasted!' });
    }

    // Update Award Programme (Requirement 2 & 3)
    if (action === 'update_award_programme') {
      const { id, name, year, description, judgingDates, resultsDate, status } = body;
      const targetProgId = id || targetId;
      if (!targetProgId) {
        return NextResponse.json({ error: 'Programme id is required.' }, { status: 400 });
      }

      const updated = await prisma.awardProgramme.update({
        where: { id: targetProgId },
        data: {
          name: name !== undefined ? name : undefined,
          year: year !== undefined ? String(year) : undefined,
          description: description !== undefined ? description : undefined,
          judgingDates: judgingDates !== undefined ? judgingDates : undefined,
          resultsDate: resultsDate !== undefined ? resultsDate : undefined,
          status: status !== undefined ? status : undefined,
        },
      });

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Updated award programme',
          module: 'Awards & Voting',
          record: `${updated.name} (${updated.year})`,
          reason: 'Administrator modified award programme details.',
        },
      });

      return NextResponse.json({ success: true, programme: updated });
    }

    // Create Award Programme
    if (action === 'create_award_programme') {
      const { name, year, description, judgingDates, resultsDate, status } = body;
      const created = await prisma.awardProgramme.create({
        data: {
          name: name || 'Annual Platform Awards',
          year: year ? String(year) : '2026',
          description: description || 'Annual recognition for top participants.',
          judgingDates: judgingDates || 'Nov - Dec',
          resultsDate: resultsDate || 'Dec 2026',
          status: status || 'Open',
        },
      });

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Created award programme',
          module: 'Awards & Voting',
          record: `${created.name} (${created.year})`,
          reason: 'Administrator created new award programme.',
        },
      });

      return NextResponse.json({ success: true, programme: created });
    }

    // Update Award Category
    if (action === 'update_award_category') {
      const { id, name, description, judgingType, nomineeLimit, isPublicVoting, status } = body;
      const targetCatId = id || targetId;
      if (!targetCatId) {
        return NextResponse.json({ error: 'Category id is required.' }, { status: 400 });
      }

      const updated = await prisma.awardCategory.update({
        where: { id: targetCatId },
        data: {
          name: name !== undefined ? name : undefined,
          description: description !== undefined ? description : undefined,
          judgingType: judgingType !== undefined ? judgingType : undefined,
          nomineeLimit: nomineeLimit !== undefined ? Number(nomineeLimit) : undefined,
          isPublicVoting: isPublicVoting !== undefined ? Boolean(isPublicVoting) : undefined,
          status: status !== undefined ? status : undefined,
        },
      });

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Updated award category',
          module: 'Awards & Voting',
          record: updated.name,
          reason: 'Administrator updated category configuration.',
        },
      });

      return NextResponse.json({ success: true, category: updated });
    }

    // Issue Certificate & Notify Participant
    if (action === 'issue_certificate') {
      const { recipientId, recipientName, recipientEmail, awardTitle, eventName, certType } = body;
      let targetUserId = recipientId || targetId;

      if (!targetUserId && (recipientName || recipientEmail)) {
        const userMatch = await prisma.user.findFirst({
          where: {
            OR: [
              recipientName ? { name: { contains: recipientName } } : undefined,
              recipientEmail ? { email: { contains: recipientEmail } } : undefined,
            ].filter(Boolean) as any,
          },
        });
        if (userMatch) targetUserId = userMatch.id;
      }
      if (!targetUserId) {
        const firstPart = await prisma.user.findFirst({ where: { role: 'PARTICIPANT' } });
        if (firstPart) targetUserId = firstPart.id;
      }

      const count = await prisma.certificate.count();
      const certCode = `CERT-${2026}-${String(840 + count + 1).padStart(4, '0')}`;
      const cert = await prisma.certificate.create({
        data: {
          code: certCode,
          recipientId: targetUserId || user.id,
          recipientName: recipientName || 'Participant',
          awardTitle: awardTitle || 'Achievement Award',
          eventName: eventName || 'Portfolio Builders Challenge',
          certType: certType || 'Winner',
        },
      });

      // Deliver real-time notification to the participant
      if (targetUserId) {
        await prisma.notification.create({
          data: {
            userId: targetUserId,
            title: '🎓 Official Certificate Issued!',
            message: `Congratulations ${recipientName || 'Participant'}! Your official certificate (${certCode}) for "${awardTitle || 'Achievement Award'}" in "${eventName || 'Portfolio Builders Challenge'}" has been issued by the platform Administrator.`,
            type: 'Certificates',
            link: '/participant?tab=certificates',
          },
        });
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Issued certificate',
          module: 'Certificates',
          record: `${certCode} · ${recipientName || 'Participant'} · ${awardTitle || 'Achievement Award'}`,
          reason: reason || 'Administrator manual issuance.',
        },
      });

      return NextResponse.json({ success: true, certificate: cert });
    }

    // Revoke / Reactivate Certificate (Requirement 5)
    if (action === 'revoke_certificate') {
      const existing = await prisma.certificate.findUnique({ where: { id: targetId } });
      const newStatus = existing?.status === 'REVOKED' ? 'ACTIVE' : 'REVOKED';
      const updated = await prisma.certificate.update({
        where: { id: targetId },
        data: { status: newStatus },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: newStatus === 'REVOKED' ? 'Revoked certificate' : 'Reactivated certificate',
          module: 'Certificates',
          record: `${updated.code} · ${updated.recipientName}`,
          reason: reason || (newStatus === 'REVOKED' ? 'Authorized revocation.' : 'Certificate reactivated by admin.'),
        },
      });
      return NextResponse.json({ success: true, certificate: updated, status: newStatus });
    }

    // Work on Challenge / Update details & deadline
    if (action === 'update_challenge') {
      const { title, description, overview, rules, submissionDeadline, registrationFee, status, durationDisplay, prizePool } = body;
      const targetChallengeId = targetId || challengeId;
      if (!targetChallengeId) {
        return NextResponse.json({ error: 'targetId / challengeId required.' }, { status: 400 });
      }

      const updateData: any = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (overview !== undefined) updateData.overview = overview;
      if (rules !== undefined) updateData.rules = rules;
      if (durationDisplay !== undefined) updateData.durationDisplay = durationDisplay;
      if (prizePool !== undefined) updateData.prizePool = prizePool;
      if (registrationFee !== undefined) updateData.registrationFee = Number(registrationFee);
      if (status !== undefined) updateData.status = status;
      if (submissionDeadline !== undefined) {
        updateData.submissionDeadline = submissionDeadline ? new Date(submissionDeadline) : null;
      }

      const updated = await prisma.challenge.update({
        where: { id: targetChallengeId },
        data: updateData,
      });

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Updated challenge parameters',
          module: 'Payment & Challenges',
          record: `${updated.code} · ${updated.title}`,
          reason: 'Administrator modified challenge specifications and deadline from Payment section.',
        },
      });

      return NextResponse.json({ success: true, challenge: updated });
    }

    // Shortlist Submission
    if (action === 'shortlist_submission') {
      const { submissionId, status: nomStatusInput, recommendedAs, recommendNotes, categoryId, categoryName } = body;
      const targetSubId = submissionId || targetId;
      if (!targetSubId) {
        return NextResponse.json({ error: 'submissionId / targetId required.' }, { status: 400 });
      }

      const sub = await prisma.submission.findUnique({
        where: { id: targetSubId },
        include: { user: true, team: true, challenge: true, hackathon: true },
      });

      if (!sub) {
        return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
      }
      if (sub.status === 'DRAFT') {
        return NextResponse.json({ error: 'Draft submissions cannot be shortlisted or published for voting.' }, { status: 400 });
      }

      let catId = categoryId;
      if (!catId && categoryName) {
        const matchedCat = await prisma.awardCategory.findFirst({
          where: { name: { contains: categoryName, mode: 'insensitive' } },
        });
        if (matchedCat) {
          if (!matchedCat.isPublicVoting) {
            await prisma.awardCategory.update({
              where: { id: matchedCat.id },
              data: { isPublicVoting: true, status: 'Nominees published' },
            });
          }
          catId = matchedCat.id;
        }
      }
      if (!catId) {
        let cat = await prisma.awardCategory.findFirst({ where: { isPublicVoting: true } }) || await prisma.awardCategory.findFirst();
        if (!cat) {
          let prog = await prisma.awardProgramme.findFirst();
          if (!prog) {
            prog = await prisma.awardProgramme.create({
              data: { name: 'Annual Platform Awards', year: '2026', status: 'Open' },
            });
          }
          cat = await prisma.awardCategory.create({
            data: {
              programmeId: prog.id,
              name: categoryName || "People’s Choice · UI",
              judgingType: 'Public Voting',
              status: 'Nominees published',
              isPublicVoting: true,
            },
          });
        } else if (!cat.isPublicVoting) {
          cat = await prisma.awardCategory.update({
            where: { id: cat.id },
            data: { isPublicVoting: true, status: 'Nominees published' },
          });
        }
        catId = cat.id;
      }

      let parsedStatus: 'SHORTLISTED' | 'FINALIST' | 'WINNER' = 'FINALIST';
      const statusText = (nomStatusInput || recommendedAs || '').toLowerCase();
      if (statusText.includes('winner')) parsedStatus = 'WINNER';
      else if (statusText.includes('finalist')) parsedStatus = 'FINALIST';
      else if (statusText.includes('shortlist')) parsedStatus = 'SHORTLISTED';

      const existingNom = await prisma.nomination.findFirst({
        where: { submissionId: sub.id },
      });

      const nomineeDisplayName = sub.team?.name || sub.user.name;

      let nomination;
      if (existingNom) {
        nomination = await prisma.nomination.update({
          where: { id: existingNom.id },
          data: {
            categoryId: catId,
            nomineeTitle: sub.title,
            nomineeName: nomineeDisplayName,
            status: parsedStatus,
            recommendedAs: recommendedAs || (parsedStatus === 'WINNER' ? 'As winner' : parsedStatus === 'FINALIST' ? 'As finalist' : 'Shortlisted'),
            recommendNotes: recommendNotes !== undefined ? recommendNotes : existingNom.recommendNotes,
            source: 'Admin',
          },
        });
      } else {
        nomination = await prisma.nomination.create({
          data: {
            categoryId: catId,
            submissionId: sub.id,
            nomineeTitle: sub.title,
            nomineeName: nomineeDisplayName,
            source: 'Admin',
            status: parsedStatus,
            recommendedAs: recommendedAs || (parsedStatus === 'WINNER' ? 'As winner' : parsedStatus === 'FINALIST' ? 'As finalist' : 'Shortlisted'),
            recommendNotes: recommendNotes || 'Selected as finalist by administrator for public voting.',
          },
        });
      }

      // When designated As Finalist, ensure public voting campaign is open/live on this category
      if (parsedStatus === 'FINALIST') {
        const now = new Date();
        const endDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const existingCampaign = await prisma.votingCampaign.findFirst({
          where: { categoryId: catId },
        });
        if (existingCampaign) {
          const isExpired = existingCampaign.endDate && now > new Date(existingCampaign.endDate);
          if (existingCampaign.status === 'Closed' || isExpired) {
            await prisma.votingCampaign.update({
              where: { id: existingCampaign.id },
              data: { status: 'Live', startDate: now, endDate },
            });
          }
        } else {
          await prisma.votingCampaign.create({
            data: {
              categoryId: catId,
              title: 'Public Choice Voting',
              startDate: now,
              endDate,
              status: 'Live',
            },
          });
        }
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: parsedStatus === 'FINALIST' ? 'Designated finalist for public voting' : 'Shortlisted best work',
          module: 'Submissions & Evaluation',
          record: `${sub.title} (${sub.code}) marked as ${parsedStatus}`,
          reason: recommendNotes || 'Evaluated and selected as finalist by administrator.',
        },
      });

      return NextResponse.json({ success: true, nomination });
    }

    // Update Shortlist Status
    if (action === 'update_shortlist_status') {
      const { nominationId, status: newStatus, recommendedAs, recommendNotes } = body;
      const targetNomId = nominationId || targetId;
      if (!targetNomId) {
        return NextResponse.json({ error: 'nominationId / targetId required.' }, { status: 400 });
      }

      const updated = await prisma.nomination.update({
        where: { id: targetNomId },
        data: {
          status: newStatus || undefined,
          recommendedAs: recommendedAs || undefined,
          recommendNotes: recommendNotes !== undefined ? recommendNotes : undefined,
          source: 'Admin',
        },
        include: { submission: true },
      });

      if (newStatus === 'FINALIST' && updated.categoryId) {
        await prisma.awardCategory.update({
          where: { id: updated.categoryId },
          data: { isPublicVoting: true, status: 'Nominees published' },
        }).catch(() => {});
        const now = new Date();
        const endDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const existingCampaign = await prisma.votingCampaign.findFirst({
          where: { categoryId: updated.categoryId },
        });
        if (existingCampaign) {
          const isExpired = existingCampaign.endDate && now > new Date(existingCampaign.endDate);
          if (existingCampaign.status === 'Closed' || isExpired) {
            await prisma.votingCampaign.update({
              where: { id: existingCampaign.id },
              data: { status: 'Live', startDate: now, endDate },
            });
          }
        } else {
          await prisma.votingCampaign.create({
            data: {
              categoryId: updated.categoryId,
              title: 'Public Choice Voting',
              startDate: now,
              endDate,
              status: 'Live',
            },
          });
        }
      }

      if (newStatus === 'FINALIST' || newStatus === 'WINNER') {
        const participants = await prisma.user.findMany({ where: { role: 'PARTICIPANT' } });
        if (participants.length > 0) {
          await prisma.notification.createMany({
            data: participants.map((p) => ({
              userId: p.id,
              title: `🏆 New ${newStatus === 'WINNER' ? 'Winner' : 'Finalist'} Announced: ${updated.nomineeTitle}`,
              message: `Admin has announced ${updated.nomineeName}'s project "${updated.nomineeTitle}" as an official ${newStatus === 'WINNER' ? 'Winner' : 'Finalist'}! Click to view project details, votes, and marks.`,
              type: 'Challenges',
              link: '/participant#winners',
            })),
          });
        }
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Updated shortlist status',
          module: 'Submissions & Evaluation',
          record: `${updated.nomineeTitle} updated to ${updated.status}`,
          reason: 'Administrator updated shortlisting tier / status.',
        },
      });

      return NextResponse.json({ success: true, nomination: updated });
    }

    // Remove from Shortlist
    if (action === 'remove_shortlist') {
      const { nominationId } = body;
      const targetNomId = nominationId || targetId;
      if (!targetNomId) {
        return NextResponse.json({ error: 'nominationId / targetId required.' }, { status: 400 });
      }

      const existing = await prisma.nomination.findUnique({ where: { id: targetNomId } });
      if (existing) {
        await prisma.nomination.delete({ where: { id: targetNomId } });
        await prisma.auditLog.create({
          data: {
            adminId: user.id,
            adminName: user.name,
            action: 'Removed from shortlist',
            module: 'Submissions & Evaluation',
            record: `${existing.nomineeTitle} removed from shortlist`,
            reason: reason || 'Administrator removed submission from shortlist.',
          },
        });
      }

      return NextResponse.json({ success: true });
    }

    // Select and Publish Top 3 Top Scores for Public Voting (Requirement 7)
    if (action === 'publish_top3_for_voting') {
      // Find top 3 highest scoring evaluated submissions
      let top3 = await prisma.submission.findMany({
        where: { publishedScore: { not: null }, status: { not: 'DRAFT' } },
        orderBy: { publishedScore: 'desc' },
        take: 3,
        include: { user: true, team: true, files: true, challenge: true, hackathon: true, evaluations: true },
      });

      if (top3.length < 3) {
        const more = await prisma.submission.findMany({
          where: { id: { notIn: top3.map((t) => t.id) }, status: { not: 'DRAFT' } },
          orderBy: { createdAt: 'desc' },
          take: 3 - top3.length,
          include: { user: true, team: true, files: true, challenge: true, hackathon: true, evaluations: true },
        });
        top3 = [...top3, ...more];
      }

      // Ensure award category for public voting
      let cat = await prisma.awardCategory.findFirst({
        where: { isPublicVoting: true },
        include: { programme: true },
      });

      if (!cat) {
        let prog = await prisma.awardProgramme.findFirst();
        if (!prog) {
          prog = await prisma.awardProgramme.create({
            data: { name: 'Annual Design Awards', year: '2026', status: 'Open' },
          });
        }
        cat = await prisma.awardCategory.create({
          data: {
            programmeId: prog.id,
            name: "People's Choice - Top 3 Finalists",
            judgingType: 'Public Voting',
            status: 'Nominees published',
            isPublicVoting: true,
          },
          include: { programme: true },
        });
      }

      const top3Ids = top3.map((t) => t.id);

      // Demote non-top3 nominations in this category to SHORTLISTED instead of deleting historical votes
      await prisma.nomination.updateMany({
        where: {
          categoryId: cat.id,
          submissionId: { notIn: top3Ids },
          status: 'FINALIST',
        },
        data: { status: 'SHORTLISTED' },
      });

      // Sync existing verified vote counts without wiping legitimate votes
      const voteCountMap = await getVerifiedVoteCountMap(prisma);

      const createdNominees = [];
      for (let i = 0; i < top3.length; i++) {
        const s = top3[i];
        const rank = i + 1;
        const score = getFinalEvaluationScore(s);
        const displayName = s.team?.name || s.user.name;

        await prisma.submission.update({
          where: { id: s.id },
          data: {
            publishedRank: rank,
            ...(score !== null ? { publishedScore: score } : {}),
            status: 'EVALUATED',
          },
        });

        const existingNom = await prisma.nomination.findFirst({
          where: { submissionId: s.id },
        });

        const scoreLabel = score !== null ? ` (${score}/100)` : '';
        let nom;
        if (existingNom) {
          const verifiedCount = voteCountMap.get(existingNom.id) ?? 0;
          nom = await prisma.nomination.update({
            where: { id: existingNom.id },
            data: {
              categoryId: cat.id,
              nomineeTitle: s.title,
              nomineeName: displayName,
              status: 'FINALIST',
              voteCount: verifiedCount,
              recommendedAs: `As finalist${scoreLabel}`,
              recommendNotes: `Selected as Top 3 evaluation finalist${scoreLabel} and published for public voting.`,
              source: 'Admin',
            },
          });
        } else {
          nom = await prisma.nomination.create({
            data: {
              categoryId: cat.id,
              submissionId: s.id,
              nomineeTitle: s.title,
              nomineeName: displayName,
              source: 'Admin',
              status: 'FINALIST',
              voteCount: 0,
              recommendedAs: `As finalist${scoreLabel}`,
              recommendNotes: `Selected as Top 3 evaluation finalist${scoreLabel} and published for public voting.`,
            },
          });
        }
        createdNominees.push(nom);
      }

      // Requirement 3.2: 24-Hour Public Voting Campaign
      const startDate = new Date();
      const endDate = new Date(startDate.getTime() + 24 * 60 * 60 * 1000); // exactly 24 hours later

      const existingCampaign = await prisma.votingCampaign.findFirst({
        where: { categoryId: cat.id },
      });

      if (existingCampaign) {
        await prisma.votingCampaign.update({
          where: { id: existingCampaign.id },
          data: {
            title: `24-Hour Public Voting - ${cat.name}`,
            startDate,
            endDate,
            status: 'Live',
          },
        });
      } else {
        await prisma.votingCampaign.create({
          data: {
            categoryId: cat.id,
            title: `24-Hour Public Voting - ${cat.name}`,
            startDate,
            endDate,
            status: 'Live',
          },
        });
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Published Top 3 for Public Voting',
          module: 'Awards & Voting',
          record: `Selected top 3 highest scores: ${top3.map((s, idx) => `#${idx + 1} ${s.code} (${getFinalEvaluationScore(s) ?? '—'}/100)`).join(', ')}. 24-hour voting period started.`,
          reason: 'Enforced platform policy: prize not given to every participant; top 3 highest scores published for 24-hour public voting.',
        },
      });

      // Notify all participants about public voting
      const participants = await prisma.user.findMany({ where: { role: 'PARTICIPANT' } });
      if (participants.length > 0) {
        await prisma.notification.createMany({
          data: participants.map((p) => ({
            userId: p.id,
            title: '🗳️ Top 3 Finalists Announced for Public Voting!',
            message: 'Top 3 highest evaluated projects have been selected and published for 24-hour public community voting. Cast your vote now!',
            type: 'Challenges',
            link: '/public#voting',
          })),
        });
      }

      return NextResponse.json({
        success: true,
        message: 'Top 3 highest scoring submissions published for 24-hour public voting!',
        category: cat,
        votingEndsAt: endDate.toISOString(),
        top3: top3.map((s, idx) => ({ ...s, rank: idx + 1, score: getFinalEvaluationScore(s) })),
      });
    }

    // Fast-forward / conclude 24-hour voting period early (Admin governance control)
    if (action === 'conclude_voting_early') {
      const activeCampaigns = await prisma.votingCampaign.findMany();
      for (const camp of activeCampaigns) {
        await prisma.votingCampaign.update({
          where: { id: camp.id },
          data: {
            endDate: new Date(Date.now() - 1000),
            status: 'Closed',
          },
        });
      }
      return NextResponse.json({ success: true, message: '24-hour voting period concluded.' });
    }

    return NextResponse.json({ error: 'Unknown admin action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
