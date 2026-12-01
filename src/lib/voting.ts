import { prisma } from '@/lib/db';
export {
  getFinalEvaluationScore,
  isTeamNomination,
  evaluateWinnerStandings,
  type EvaluatedContender,
  type WinnerStandingsResult,
} from '@/lib/votingRules';

/**
 * Returns a Map<nominationId, verifiedVoteCount> computed directly from the Vote table.
 * This is the single authoritative source of truth for vote counts across all APIs and portals.
 */
export async function getVerifiedVoteCountMap(
  db: any = prisma,
  nominationIds?: string[]
): Promise<Map<string, number>> {
  const where: any = { isVerified: true };
  if (nominationIds && nominationIds.length > 0) {
    where.nominationId = { in: nominationIds };
  }

  const grouped = await db.vote.groupBy({
    by: ['nominationId'],
    where,
    _count: { _all: true },
  });

  const countMap = new Map<string, number>();
  for (const row of grouped) {
    countMap.set(row.nominationId, row._count?._all ?? 0);
  }
  return countMap;
}

/**
 * Reconciles cached Nomination.voteCount columns against the authoritative Vote table counts.
 */
export async function syncNominationVoteCounts(
  db: any = prisma,
  nominationIds?: string[]
): Promise<{ updatedCount: number; countMap: Map<string, number> }> {
  const countMap = await getVerifiedVoteCountMap(db, nominationIds);
  const nominations = await db.nomination.findMany({
    where: nominationIds && nominationIds.length > 0 ? { id: { in: nominationIds } } : undefined,
    select: { id: true, voteCount: true },
  });

  let updatedCount = 0;
  for (const nom of nominations) {
    const authoritativeCount = countMap.get(nom.id) ?? 0;
    if (nom.voteCount !== authoritativeCount) {
      await db.nomination.update({
        where: { id: nom.id },
        data: { voteCount: authoritativeCount },
      });
      updatedCount++;
    }
  }

  return { updatedCount, countMap };
}
