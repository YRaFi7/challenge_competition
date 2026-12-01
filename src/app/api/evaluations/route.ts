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

    const where: any = {};
    const isParticipant = !isAdmin && !isJudge;
    if (isParticipant) {
      where.submission = {
        status: { not: 'DRAFT' },
        OR: [{ userId: user.id }, { team: { members: { some: { userId: user.id } } } }],
      };
      where.status = { not: 'DRAFT_SAVED' };
    } else {
      where.submission = { status: { not: 'DRAFT' } };
    }
    if (submissionId) where.submissionId = submissionId;
    if (isJudge && !isAdmin) where.judgeId = user.id;

    const rawEvaluations = await prisma.evaluation.findMany({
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

    const evaluations = rawEvaluations.map((ev) => {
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

    const metadataNotes = JSON.stringify({
      scores: scores || {},
      feedback: feedback || '',
      strengths: strengths || '',
      improvementAreas: improvementAreas || '',
      isDraft: !isFinal,
      savedAt: new Date().toISOString(),
    });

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
        additionalNotes: metadataNotes,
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
        additionalNotes: metadataNotes,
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

    // Note: Admin evaluation is strictly to evaluate and assign rubric marks.
    // Submissions are NOT automatically made finalists or visible for public voting.
    // Promoting to Finalist occurs only when an administrator explicitly selects "As Finalist" in the Shortlisted Tier.

    return NextResponse.json({ success: true, evaluation });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
