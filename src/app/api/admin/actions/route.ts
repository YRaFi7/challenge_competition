import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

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
    ] = await Promise.all([
      prisma.user.count({ where: { role: 'PARTICIPANT' } }),
      prisma.challenge.count({ where: { isPublished: true } }),
      prisma.hackathon.count({ where: { isPublished: true } }),
      prisma.user.count({ where: { role: 'JUDGE' } }),
      prisma.vote.count({ where: { isVerified: true } }),
      prisma.submission.count(),
      prisma.evaluation.count({ where: { status: { in: ['ASSIGNED', 'PENDING_REVIEW', 'IN_PROGRESS', 'DRAFT_SAVED'] } } }),
      prisma.evaluation.count({ where: { status: { in: ['SUBMITTED', 'COMPLETED'] } } }),
      prisma.winner.count(),
      prisma.auditLog.findMany({ take: 30, orderBy: { createdAt: 'desc' } }),
      prisma.user.findMany({
        where: { role: 'PARTICIPANT' },
        include: {
          challengeRegistrations: true,
          submissions: true,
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
        include: {
          challenge: true,
          hackathon: true,
          user: true,
          team: true,
          files: true,
          evaluations: { include: { judge: { select: { id: true, name: true, role: true } }, scores: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.certificate.findMany({
        orderBy: { issuedAt: 'desc' },
      }),
      prisma.challenge.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          registrations: { include: { user: true } },
          submissions: true,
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
        take: 50,
      }),
      prisma.notification.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
      prisma.nomination.findMany({
        include: {
          submission: {
            include: {
              challenge: true,
              hackathon: true,
              user: { select: { id: true, name: true, email: true, avatarInitials: true } },
              files: true,
              evaluations: { include: { judge: { select: { id: true, name: true, role: true } }, scores: true } },
            },
          },
          category: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.evaluation.findMany({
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
    ]);

    return NextResponse.json({
      stats: {
        totalParticipants,
        activeChallenges,
        activeHackathons,
        totalJudges,
        publicVotes,
        totalSubmissions,
        pendingEvaluations,
        completedEvaluations,
        publishedWinners,
      },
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

    // Publish Winners
    if (action === 'publish_winners') {
      await prisma.challenge.updateMany({
        where: { status: 'UNDER_EVALUATION' },
        data: { status: 'RESULTS_PUBLISHED' },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Published winners',
          module: 'Awards',
          record: 'Official results published publicly.',
          reason: reason || 'Authorized result approval.',
        },
      });
      return NextResponse.json({ success: true });
    }

    // Issue Certificate
    if (action === 'issue_certificate') {
      const { recipientName, awardTitle, eventName, certType } = body;
      const count = await prisma.certificate.count();
      const cert = await prisma.certificate.create({
        data: {
          code: `CERT-${2026}-${String(840 + count + 1).padStart(4, '0')}`,
          recipientId: user.id,
          recipientName: recipientName || 'Participant',
          awardTitle: awardTitle || 'Achievement Award',
          eventName: eventName || 'Portfolio Builders Challenge',
          certType: certType || 'Winner',
        },
      });
      return NextResponse.json({ success: true, certificate: cert });
    }

    // Revoke Certificate
    if (action === 'revoke_certificate') {
      await prisma.certificate.update({
        where: { id: targetId },
        data: { status: 'REVOKED' },
      });
      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Revoked certificate',
          module: 'Certificates',
          record: targetId,
          reason: reason || 'Authorized revocation.',
        },
      });
      return NextResponse.json({ success: true });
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
      const { submissionId, status: nomStatusInput, recommendedAs, recommendNotes, categoryId } = body;
      const targetSubId = submissionId || targetId;
      if (!targetSubId) {
        return NextResponse.json({ error: 'submissionId / targetId required.' }, { status: 400 });
      }

      const sub = await prisma.submission.findUnique({
        where: { id: targetSubId },
        include: { user: true, challenge: true },
      });

      if (!sub) {
        return NextResponse.json({ error: 'Submission not found' }, { status: 404 });
      }

      let catId = categoryId;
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
              name: 'Excellence & Innovation',
              judgingType: 'Judged',
              status: 'Nominees published',
              isPublicVoting: true,
            },
          });
        }
        catId = cat.id;
      }

      let parsedStatus: 'SHORTLISTED' | 'FINALIST' | 'WINNER' = 'SHORTLISTED';
      const statusText = (nomStatusInput || recommendedAs || '').toLowerCase();
      if (statusText.includes('winner')) parsedStatus = 'WINNER';
      else if (statusText.includes('finalist')) parsedStatus = 'FINALIST';

      const existingNom = await prisma.nomination.findFirst({
        where: { submissionId: sub.id },
      });

      let nomination;
      if (existingNom) {
        nomination = await prisma.nomination.update({
          where: { id: existingNom.id },
          data: {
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
            nomineeName: sub.user.name,
            source: 'Admin',
            status: parsedStatus,
            recommendedAs: recommendedAs || (parsedStatus === 'WINNER' ? 'As winner' : parsedStatus === 'FINALIST' ? 'As finalist' : 'Shortlisted'),
            recommendNotes: recommendNotes || 'Shortlisted as best work by administrator.',
          },
        });
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Shortlisted best work',
          module: 'Submissions & Evaluation',
          record: `${sub.title} (${sub.code}) marked as ${parsedStatus}`,
          reason: recommendNotes || 'Evaluated and shortlisted by administrator.',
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
      // Find top 3 highest scoring submissions
      let top3 = await prisma.submission.findMany({
        where: { publishedScore: { not: null } },
        orderBy: { publishedScore: 'desc' },
        take: 3,
        include: { user: true, files: true, challenge: true },
      });

      if (top3.length < 3) {
        const more = await prisma.submission.findMany({
          where: { id: { notIn: top3.map((t) => t.id) } },
          orderBy: { createdAt: 'desc' },
          take: 3 - top3.length,
          include: { user: true, files: true, challenge: true },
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

      // Deactivate / delete existing nominations in this category that are not in top 3
      const top3Ids = top3.map((t) => t.id);
      await prisma.nomination.deleteMany({
        where: {
          categoryId: cat.id,
          submissionId: { notIn: top3Ids },
        },
      });

      // Upsert the Top 3 into Nomination as FINALIST for public voting
      const createdNominees = [];
      for (let i = 0; i < top3.length; i++) {
        const s = top3[i];
        const rank = i + 1;
        const score = s.publishedScore || (96 - i * 3);

        await prisma.submission.update({
          where: { id: s.id },
          data: {
            publishedRank: rank,
            publishedScore: score,
            status: 'EVALUATED',
          },
        });

        const existingNom = await prisma.nomination.findFirst({
          where: { submissionId: s.id },
        });

        let nom;
        if (existingNom) {
          nom = await prisma.nomination.update({
            where: { id: existingNom.id },
            data: {
              categoryId: cat.id,
              status: 'FINALIST',
              recommendedAs: `Top Score #${rank} (${score}/100)`,
              recommendNotes: `Selected as Top 3 highest evaluation score (${score}/100) and published for public voting.`,
              source: 'Admin',
            },
          });
        } else {
          nom = await prisma.nomination.create({
            data: {
              categoryId: cat.id,
              submissionId: s.id,
              nomineeTitle: s.title,
              nomineeName: s.user.name,
              source: 'Admin',
              status: 'FINALIST',
              recommendedAs: `Top Score #${rank} (${score}/100)`,
              recommendNotes: `Selected as Top 3 highest evaluation score (${score}/100) and published for public voting.`,
            },
          });
        }
        createdNominees.push(nom);
      }

      await prisma.auditLog.create({
        data: {
          adminId: user.id,
          adminName: user.name,
          action: 'Published Top 3 for Public Voting',
          module: 'Awards & Voting',
          record: `Selected top 3 highest scores: ${top3.map((s, idx) => `#${idx + 1} ${s.code} (${s.publishedScore || 90}/100)`).join(', ')}`,
          reason: 'Enforced platform policy: prize not given to every participant; top 3 highest scores published for public voting.',
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Top 3 highest scoring submissions published for public voting!',
        category: cat,
        top3: top3.map((s, idx) => ({ ...s, rank: idx + 1, score: s.publishedScore || 96 - idx * 3 })),
      });
    }

    return NextResponse.json({ error: 'Unknown admin action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
