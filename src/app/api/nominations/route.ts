import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { getVerifiedVoteCountMap } from '@/lib/voting';

export async function GET() {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rawNominations = await prisma.nomination.findMany({
      where: {
        AND: [
          {
            OR: [
              { submission: { userId: user.id } },
              { submission: { team: { leaderId: user.id } } },
              { submission: { team: { members: { some: { userId: user.id } } } } },
            ],
          },
          {
            OR: [
              { submissionId: null },
              { submission: { status: { not: 'DRAFT' } } },
            ],
          },
        ],
      },
      include: {
        category: { include: { programme: true } },
        submission: {
          include: {
            challenge: true,
            hackathon: true,
            team: { select: { id: true, name: true, code: true, leaderId: true } },
            files: true,
            evaluations: {
              include: {
                scores: { include: { criterion: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const voteCountMap = await getVerifiedVoteCountMap(
      prisma,
      rawNominations.map((n) => n.id)
    );

    const nominations = rawNominations.map((nom) => ({
      ...nom,
      voteCount: voteCountMap.get(nom.id) ?? 0,
    }));

    return NextResponse.json({ nominations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
