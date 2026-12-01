/**
 * Pure client- & server-safe winner-selection, tie-breaking, and submission score helpers.
 * Uses only verified final scores and authoritative vote counts.
 */

export function getFinalEvaluationScore(submission: any): number | null {
  if (!submission) return null;
  if (typeof submission.publishedScore === 'number') {
    return submission.publishedScore;
  }
  const finalizedEval = (submission.evaluations || []).find(
    (ev: any) =>
      (ev.status === 'SUBMITTED' || ev.status === 'COMPLETED') &&
      typeof ev.totalScore === 'number'
  );
  if (finalizedEval) {
    return finalizedEval.totalScore;
  }
  return null;
}

export function isTeamNomination(nom: any): boolean {
  const sub = nom?.submission;
  if (!sub) return false;
  if (sub.teamId || sub.team) return true;
  if (sub.challenge) {
    const minTeam = sub.challenge.minTeamSize ?? 1;
    const pType = String(sub.challenge.participationType || '').toLowerCase();
    if (minTeam > 1 || pType.includes('team') || pType.includes('group')) return true;
  }
  if (sub.hackathon) {
    const minTeam = sub.hackathon.minTeamSize ?? 1;
    const pType = String(sub.hackathon.participationType || '').toLowerCase();
    if (minTeam > 1 || pType.includes('team') || pType.includes('group')) return true;
  }
  return false;
}

export interface EvaluatedContender<T = any> {
  nomination: T;
  votes: number;
  evalScore: number | null;
}

export interface WinnerStandingsResult<T = any> {
  sortedContenders: EvaluatedContender<T>[];
  winner: EvaluatedContender<T> | null;
  hasTie: boolean;
  tieBrokenByEvaluation: boolean;
  unresolvedTie: boolean;
  tiedContenders: EvaluatedContender<T>[];
  tieReason: string | null;
}

/**
 * Resolves finalist rankings and winner selection:
 * 1. Highest authoritative public votes wins.
 * 2. If tied on highest votes, highest finalized evaluation score wins.
 * 3. If both public votes and finalized evaluation scores are tied (or score is missing),
 *    flags an unresolved tie for Admin review without arbitrarily choosing a winner.
 */
export function evaluateWinnerStandings<T extends Record<string, any>>(
  nominations: T[],
  countMap?: Map<string, number>
): WinnerStandingsResult<T> {
  if (!nominations || nominations.length === 0) {
    return {
      sortedContenders: [],
      winner: null,
      hasTie: false,
      tieBrokenByEvaluation: false,
      unresolvedTie: false,
      tiedContenders: [],
      tieReason: null,
    };
  }

  const wrapped: EvaluatedContender<T>[] = nominations.map((nom) => ({
    nomination: nom,
    votes: countMap
      ? (countMap.get(nom.id) ?? 0)
      : (typeof nom.voteCount === 'number' ? nom.voteCount : 0),
    evalScore: getFinalEvaluationScore(nom.submission),
  }));

  const sortedContenders = [...wrapped].sort((a, b) => {
    if (b.votes !== a.votes) return b.votes - a.votes;
    const scoreA = a.evalScore ?? Number.NEGATIVE_INFINITY;
    const scoreB = b.evalScore ?? Number.NEGATIVE_INFINITY;
    if (scoreB !== scoreA) return scoreB - scoreA;
    const timeA = a.nomination.createdAt ? new Date(a.nomination.createdAt).getTime() : 0;
    const timeB = b.nomination.createdAt ? new Date(b.nomination.createdAt).getTime() : 0;
    return timeA - timeB;
  });

  const maxVotes = sortedContenders[0].votes;
  const topVoteContenders = sortedContenders.filter((c) => c.votes === maxVotes);

  if (topVoteContenders.length === 1) {
    return {
      sortedContenders,
      winner: topVoteContenders[0],
      hasTie: false,
      tieBrokenByEvaluation: false,
      unresolvedTie: false,
      tiedContenders: [],
      tieReason: null,
    };
  }

  // Multiple finalists share the highest vote count -> apply evaluation-mark tie-breaker.
  const hasMissingScore = topVoteContenders.some((c) => c.evalScore === null);
  if (hasMissingScore) {
    return {
      sortedContenders,
      winner: null,
      hasTie: true,
      tieBrokenByEvaluation: false,
      unresolvedTie: true,
      tiedContenders: topVoteContenders,
      tieReason: `Tie detected at ${maxVotes} votes, and finalized evaluation marks are missing for one or more tied finalists. Admin review is required.`,
    };
  }

  const maxEvalScore = Math.max(...topVoteContenders.map((c) => c.evalScore as number));
  const topEvalContenders = topVoteContenders.filter((c) => c.evalScore === maxEvalScore);

  if (topEvalContenders.length === 1) {
    return {
      sortedContenders,
      winner: topEvalContenders[0],
      hasTie: true,
      tieBrokenByEvaluation: true,
      unresolvedTie: false,
      tiedContenders: topVoteContenders,
      tieReason: `Vote tie at ${maxVotes} votes resolved by finalized evaluation score (${maxEvalScore}/100).`,
    };
  }

  return {
    sortedContenders,
    winner: null,
    hasTie: true,
    tieBrokenByEvaluation: false,
    unresolvedTie: true,
    tiedContenders: topEvalContenders,
    tieReason: `Unresolved tie: ${topEvalContenders.length} finalists are tied with ${maxVotes} public votes and ${maxEvalScore}/100 evaluation marks. Admin review is required.`,
  };
}
