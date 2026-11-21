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
    const submissionId = searchParams.get('submissionId');

    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';
    const isJudge = user.role === 'JUDGE';

    if (!isJudge && !isAdmin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }

    const where: any = {};
    if (submissionId) where.submissionId = submissionId;
    if (isJudge && !isAdmin) where.judgeId = user.id;

    const evaluations = await prisma.evaluation.findMany({
      where,
      include: {
        judge: { select: { id: true, name: true, email: true, role: true } },
        scores: { include: { criterion: true } },
        submission: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarInitials: true } },
            challenge: { include: { rubric: { include: { criteria: true } } } },
            hackathon: true,
            files: true,
          },
        },
        revisions: true,
      },
      orderBy: { updatedAt: 'desc' },
    });

    return NextResponse.json({ evaluations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    const isAdmin = user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN');
    const isJudge = user && user.role === 'JUDGE';

    if (!user || (!isJudge && !isAdmin)) {
      return NextResponse.json({ error: 'Only authorized judges and administrators can evaluate submissions.' }, { status: 403 });
    }

    const body = await req.json();
    const { submissionId, rubricId, scores, feedback, strengths, improvementAreas, isFinal, recommendAs, recommendNotes, targetJudgeId } = body;

    if (!submissionId) {
      return NextResponse.json({ error: 'submissionId is required.' }, { status: 400 });
    }

    const evaluatorId = (isAdmin && targetJudgeId) ? targetJudgeId : user.id;

    // Verify judge assignment only for regular judges, not admins
    let assignment = null;
    if (!isAdmin) {
      assignment = await prisma.judgeAssignment.findFirst({
        where: { judgeId: evaluatorId, submissionId },
      });

      if (!assignment) {
        return NextResponse.json({ error: 'You are not assigned to evaluate this submission.' }, { status: 403 });
      }
    } else {
      assignment = await prisma.judgeAssignment.findFirst({
        where: { submissionId },
      });
    }

    // Check if evaluation already locked (admins can bypass lock to update/re-evaluate)
    const existing = await prisma.evaluation.findUnique({
      where: {
        submissionId_judgeId: {
          submissionId,
          judgeId: evaluatorId,
        },
      },
    });

    if (existing && existing.status === 'SUBMITTED' && !existing.isReopened && !isFinal && !isAdmin) {
      return NextResponse.json({ error: 'This evaluation is submitted and locked. Contact administrator to reopen.' }, { status: 400 });
    }

    let totalScore = 0;
    if (scores && typeof scores === 'object') {
      totalScore = Object.values(scores).reduce((acc: number, val: any) => acc + (Number(val) || 0), 0);
    }

    const status = isFinal ? 'SUBMITTED' : 'DRAFT_SAVED';

    const evaluation = await prisma.evaluation.upsert({
      where: {
        submissionId_judgeId: {
          submissionId,
          judgeId: evaluatorId,
        },
      },
      update: {
        totalScore,
        status,
        feedback: feedback !== undefined ? feedback : existing?.feedback,
        strengths: strengths !== undefined ? strengths : existing?.strengths,
        improvementAreas: improvementAreas !== undefined ? improvementAreas : existing?.improvementAreas,
        isReopened: false,
      },
      create: {
        submissionId,
        judgeId: evaluatorId,
        rubricId: rubricId || null,
        totalScore,
        status,
        feedback: feedback || '',
        strengths: strengths || '',
        improvementAreas: improvementAreas || '',
      },
    });

    // Save individual criteria scores
    if (scores && typeof scores === 'object') {
      for (const [criterionId, scoreVal] of Object.entries(scores)) {
        // If criterionId is one of the standard keys or a valid criterion
        await prisma.evaluationScore.upsert({
          where: {
            evaluationId_criterionId: {
              evaluationId: evaluation.id,
              criterionId,
            },
          },
          update: { score: Number(scoreVal) || 0 },
          create: {
            evaluationId: evaluation.id,
            criterionId,
            score: Number(scoreVal) || 0,
          },
        }).catch(() => {
          // Ignore if criterion doesn't exist in DB schema table directly
        });
      }
    }

    // If final, save revision snapshot and update assignment / submission status
    if (isFinal) {
      await prisma.evaluationRevision.create({
        data: {
          evaluationId: evaluation.id,
          version: evaluation.version,
          totalScore,
          feedback: feedback || '',
        },
      });

      // Update submission status and published score
      await prisma.submission.update({
        where: { id: submissionId },
        data: {
          publishedScore: totalScore,
          status: 'EVALUATED',
          publishedFeedback: feedback || '',
        },
      });

      if (assignment) {
        await prisma.judgeAssignment.update({
          where: { id: assignment.id },
          data: { status: 'COMPLETED' },
        });
      }

      await prisma.notification.create({
        data: {
          userId: user.id,
          title: 'Evaluation submitted successfully',
          message: `Evaluation for submission ${submissionId} submitted and saved at ${totalScore}/100 marks.`,
          link: '#history',
        },
      });

      if (isAdmin) {
        await prisma.auditLog.create({
          data: {
            adminId: user.id,
            adminName: user.name,
            action: 'Evaluated submission',
            module: 'Submissions & Evaluation',
            record: `Submission ${submissionId} evaluated (${totalScore}/100 marks)`,
            reason: 'Administrator evaluated participant challenge submission.',
          },
        });
      }
    }

    // Shortlisting recommendation / nomination
    if (recommendAs) {
      const sub = await prisma.submission.findUnique({
        where: { id: submissionId },
        include: { user: true },
      });
      if (sub) {
        let cat = await prisma.awardCategory.findFirst({ where: { isPublicVoting: true } });
        if (!cat) {
          cat = await prisma.awardCategory.findFirst();
        }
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

        let nomStatus: 'SHORTLISTED' | 'FINALIST' | 'WINNER' = 'SHORTLISTED';
        const lower = recommendAs.toLowerCase();
        if (lower.includes('winner')) nomStatus = 'WINNER';
        else if (lower.includes('finalist')) nomStatus = 'FINALIST';

        const existingNom = await prisma.nomination.findFirst({
          where: { submissionId: sub.id },
        });

        if (existingNom) {
          await prisma.nomination.update({
            where: { id: existingNom.id },
            data: {
              status: nomStatus,
              recommendedAs: recommendAs,
              recommendNotes: recommendNotes !== undefined ? recommendNotes : existingNom.recommendNotes,
              source: isAdmin ? 'Admin' : 'Judge',
            },
          });
        } else {
          await prisma.nomination.create({
            data: {
              categoryId: cat.id,
              submissionId: sub.id,
              nomineeTitle: sub.title,
              nomineeName: sub.user.name,
              source: isAdmin ? 'Admin' : 'Judge',
              status: nomStatus,
              recommendedAs: recommendAs,
              recommendNotes: recommendNotes || '',
            },
          });
        }

        if (isAdmin) {
          await prisma.auditLog.create({
            data: {
              adminId: user.id,
              adminName: user.name,
              action: 'Shortlisted best work',
              module: 'Submissions & Evaluation',
              record: `${sub.title} (${sub.code}) shortlisted as ${nomStatus}`,
              reason: recommendNotes || 'Evaluated and shortlisted as best work by administrator.',
            },
          });
        }
      }
    }

    return NextResponse.json({ success: true, evaluation });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
