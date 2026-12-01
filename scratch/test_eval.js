const { PrismaClient } = require('@prisma/client');
const p = new PrismaClient();

async function testPostEvaluation() {
  const admin = await p.user.findFirst({ where: { role: 'SUPER_ADMIN' } });
  const sub = await p.submission.findFirst();
  console.log('Admin:', admin.id, 'Sub:', sub.id);

  const body = {
    submissionId: sub.id,
    scores: { visual: 22, ux: 23, creativity: 18, technical: 18, presentation: 9 },
    feedback: 'Test feedback',
    strengths: 'Test strengths',
    improvementAreas: 'Test improvements',
    isFinal: false,
  };

  // Check what /api/evaluations does
  const evaluatorId = admin.id;
  const existing = await p.evaluation.findUnique({
    where: {
      submissionId_judgeId: {
        submissionId: sub.id,
        judgeId: evaluatorId,
      },
    },
  });
  console.log('Existing evaluation:', existing);

  let totalScore = Object.values(body.scores).reduce((a, b) => a + b, 0);
  const status = body.isFinal ? 'SUBMITTED' : 'DRAFT_SAVED';

  const evaluation = await p.evaluation.upsert({
    where: {
      submissionId_judgeId: {
        submissionId: sub.id,
        judgeId: evaluatorId,
      },
    },
    update: {
      totalScore,
      status,
      feedback: body.feedback,
      strengths: body.strengths,
      improvementAreas: body.improvementAreas,
      isReopened: false,
    },
    create: {
      submissionId: sub.id,
      judgeId: evaluatorId,
      rubricId: null,
      totalScore,
      status,
      feedback: body.feedback,
      strengths: body.strengths,
      improvementAreas: body.improvementAreas,
    },
  });
  console.log('Upserted evaluation:', evaluation);
}

testPostEvaluation().catch(console.error).finally(() => p.$disconnect());
