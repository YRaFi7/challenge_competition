import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import {
  getVerifiedVoteCountMap,
  evaluateWinnerStandings,
  getFinalEvaluationScore,
  isTeamNomination,
} from '@/lib/voting';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Fetch official published winners
    const dbWinners = await prisma.winner.findMany({
      include: {
        nomination: {
          include: {
            category: true,
            submission: {
              include: {
                files: true,
                user: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    profilePicture: true,
                    avatarInitials: true,
                  },
                },
                team: {
                  include: {
                    leader: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                        profilePicture: true,
                        avatarInitials: true,
                      },
                    },
                    members: {
                      include: {
                        user: {
                          select: {
                            id: true,
                            name: true,
                            email: true,
                            profilePicture: true,
                            avatarInitials: true,
                          },
                        },
                      },
                    },
                  },
                },
                challenge: true,
                hackathon: true,
                evaluations: {
                  include: {
                    scores: {
                      include: {
                        criterion: true,
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { publishedAt: 'desc' },
    });

    // 2. Fetch finalists / shortlisted nominations (excluding DRAFT submissions)
    const dbNominations = await prisma.nomination.findMany({
      where: {
        status: { in: ['FINALIST', 'WINNER', 'SHORTLISTED', 'APPROVED'] },
        OR: [
          { submissionId: null },
          { submission: { status: { not: 'DRAFT' } } },
        ],
      },
      include: {
        category: true,
        winner: true,
        submission: {
          include: {
            files: true,
            user: {
              select: {
                id: true,
                name: true,
                email: true,
                profilePicture: true,
                avatarInitials: true,
              },
            },
            team: {
              include: {
                leader: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    profilePicture: true,
                    avatarInitials: true,
                  },
                },
                members: {
                  include: {
                    user: {
                      select: {
                        id: true,
                        name: true,
                        email: true,
                        profilePicture: true,
                        avatarInitials: true,
                      },
                    },
                  },
                },
              },
            },
            challenge: true,
            hackathon: true,
            evaluations: {
              include: {
                scores: {
                  include: {
                    criterion: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    // Authoritative vote count aggregation from the Vote table
    const nomIdSet = new Set<string>(dbNominations.map((n) => n.id));
    for (const w of dbWinners) {
      if (w.nomination?.id) nomIdSet.add(w.nomination.id);
    }
    const voteCountMap = await getVerifiedVoteCountMap(prisma, Array.from(nomIdSet));

    const standingsByCategory = new Map<string, ReturnType<typeof evaluateWinnerStandings>>();
    const nomsByCat = new Map<string, any[]>();
    for (const nom of dbNominations) {
      const arr = nomsByCat.get(nom.categoryId) || [];
      arr.push(nom);
      nomsByCat.set(nom.categoryId, arr);
    }
    for (const [catId, catNoms] of Array.from(nomsByCat.entries())) {
      standingsByCategory.set(catId, evaluateWinnerStandings(catNoms, voteCountMap));
    }

    const overallStandings = evaluateWinnerStandings(dbNominations, voteCountMap);

    // Order nominations deterministically using vote count DESC, then finalized evaluation score DESC
    const orderedNominations = overallStandings.sortedContenders.map((c) => c.nomination);

    // Transform into clean unified list
    const entries: any[] = [];
    const seenIds = new Set<string>();

    // Process Nominations
    for (const nom of orderedNominations) {
      const id = nom.id;
      seenIds.add(id);

      const sub = nom.submission;
      const catStandings = standingsByCategory.get(nom.categoryId);
      const isWinner = nom.status === 'WINNER' || !!nom.winner;
      const rawPlacement = nom.winner?.placement || nom.recommendedAs || '';
      let podiumTitle = 'Finalist Contender';
      let prizeMoney = 'Pending Results';

      if (isWinner) {
        const lp = rawPlacement.toLowerCase();
        if (lp.includes('second runner') || lp.includes('2nd runner') || lp.includes('3rd')) {
          podiumTitle = '2nd Runnerup';
          prizeMoney = '₹20,000';
        } else if (lp.includes('1st runner') || lp.includes('first runner') || lp.includes('2nd')) {
          podiumTitle = '1st Runnerup';
          prizeMoney = '₹30,000';
        } else if (lp.includes('champion') || lp.includes('1st')) {
          podiumTitle = 'Champion';
          prizeMoney = '₹50,000';
        } else {
          podiumTitle = 'Champion';
          prizeMoney = '₹50,000';
        }
      }
      const placement = isWinner ? `${podiumTitle} · ${prizeMoney} Cash Prize` : 'Official Finalist Contender';

      const teamObj: any = sub?.team || null;
      const isGroup = isTeamNomination(nom);

      // Authoritative vote count and finalized evaluation score
      const authoritativeVotes = voteCountMap.get(nom.id) ?? 0;
      const evalItem = (sub?.evaluations || []).find((e: any) => e.status === 'SUBMITTED' || e.status === 'COMPLETED') || sub?.evaluations?.[0];
      const markScore = getFinalEvaluationScore(sub);
      const computedRank = catStandings
        ? catStandings.sortedContenders.findIndex((c) => c.nomination.id === nom.id) + 1
        : orderedNominations.findIndex((n) => n.id === nom.id) + 1;
      const markRank = sub?.publishedRank ?? (computedRank > 0 ? computedRank : 1);
      const adminFeedback = sub?.publishedFeedback || evalItem?.feedback || evalItem?.strengths || nom.recommendNotes || '';

      const criteriaBreakdown = evalItem?.scores?.length
        ? evalItem.scores.map((s: any) => ({
            criterion: s.criterion?.name || s.criterionId || 'Evaluation Criterion',
            weight: (s.criterion as any)?.weightPercent || 25,
            maxScore: (s.criterion as any)?.maxMarks || 25,
            score: s.score,
            feedback: null,
          }))
        : [];

      // Team members (include leader cleanly if not already in members)
      let teamMembers: any[] = [];
      if (teamObj) {
        teamMembers = (teamObj.members || []).map((m: any) => ({
          id: m.user.id,
          name: m.user.name,
          role: m.role || 'Contributor',
          profilePicture: m.user.profilePicture,
          avatarInitials: m.user.avatarInitials || m.user.name?.slice(0, 2).toUpperCase() || 'TM',
        }));
        if (teamObj.leader && !teamMembers.some((m) => m.id === teamObj.leader.id)) {
          teamMembers.unshift({
            id: teamObj.leader.id,
            name: teamObj.leader.name,
            role: 'Team Lead',
            profilePicture: teamObj.leader.profilePicture,
            avatarInitials: teamObj.leader.avatarInitials || teamObj.leader.name?.slice(0, 2).toUpperCase() || 'TL',
          });
        }
      }

      const actualName = isGroup ? (teamObj?.name || nom.nomineeName) : (sub?.user?.name || nom.nomineeName || 'Participant');
      const actualPic = isGroup ? (teamObj?.leader?.profilePicture || null) : (sub?.user?.profilePicture || null);
      const actualInitials = sub?.user?.avatarInitials || actualName?.slice(0, 2).toUpperCase() || (isGroup ? 'TM' : 'P');

      entries.push({
        id,
        nominationId: nom.id,
        categoryId: nom.categoryId,
        submissionId: sub?.id || null,
        title: sub?.title || nom.nomineeTitle,
        category: nom.category?.name || 'General Innovation',
        categoryDescription: nom.category?.description || '',
        challengeId: sub?.challengeId || null,
        hackathonId: sub?.hackathonId || null,
        challengeTitle: sub?.challenge?.title || sub?.hackathon?.title || 'Competition',
        challengeCode: sub?.challenge?.code || sub?.hackathon?.code || 'CH',
        coverUrl: sub?.challenge?.coverImage || sub?.hackathon?.coverImage || null,
        thumbnail: sub?.thumbnailUrl || sub?.challenge?.coverImage || sub?.hackathon?.coverImage || null,
        isGroup,
        type: isGroup ? 'group' : 'individual',
        status: isWinner ? 'Winner' : 'Finalist',
        placement,
        cashPrize: isWinner ? prizeMoney : null,
        podiumTitle: isWinner ? podiumTitle : 'Finalist',
        votes: authoritativeVotes,
        tieBrokenByEvaluation: Boolean(catStandings?.tieBrokenByEvaluation && catStandings.winner?.nomination.id === nom.id),
        unresolvedTie: Boolean(catStandings?.unresolvedTie && catStandings.tiedContenders.some((c) => c.nomination.id === nom.id)),
        tieReason: catStandings?.tieReason || null,
        marks: {
          score: markScore,
          rank: markRank,
          feedback: adminFeedback,
          criteria: criteriaBreakdown,
        },
        project: {
          code: sub?.code || `SUB-${nom.id.slice(-4).toUpperCase()}`,
          shortDescription: sub?.shortDescription || nom.description || '',
          detailedWriteup: sub?.detailedWriteup || '',
          demoUrl: sub?.demoUrl || null,
          githubUrl: sub?.githubUrl || null,
          videoUrl: sub?.videoUrl || null,
          files: sub?.files?.map((f: any) => ({
            id: f.id,
            fileName: f.fileName,
            fileType: f.fileType,
            fileSize: f.fileSize,
            fileUrl: f.fileUrl,
          })) || [],
        },
        contender: {
          id: sub?.userId || null,
          leaderId: teamObj?.leaderId || teamObj?.leader?.id || null,
          email: sub?.user?.email || null,
          teamId: sub?.teamId || teamObj?.id || null,
          name: actualName,
          realName: actualName,
          uniqueId: isGroup
            ? (teamObj?.code ? `UID-TM-${teamObj.code}` : `UID-TM-${nom.id.slice(-5).toUpperCase()}`)
            : (sub?.userId ? `UID-PART-${sub.userId.slice(-6).toUpperCase()}` : `UID-PART-${nom.id.slice(-6).toUpperCase()}`),
          avatarInitials: actualInitials,
          profilePicture: actualPic,
          image: actualPic,
          isDiscreet: false,
          teamMembers: isGroup ? teamMembers : [],
        },
        publishedAt: nom.winner?.publishedAt || nom.createdAt,
      });
    }

    // Include any additional published winners not in dbNominations
    for (const w of dbWinners) {
      if (w.nomination && !seenIds.has(w.nomination.id)) {
        seenIds.add(w.nomination.id);
        const nom = w.nomination;
        const sub = nom.submission;
        const isGroup = isTeamNomination(nom);
        const teamObj = sub?.team || null;
        const winnerActualName = isGroup ? (teamObj?.name || nom.nomineeName || 'Team') : (sub?.user?.name || nom.nomineeName || 'Winner');
        const winnerActualPic = isGroup ? (teamObj?.leader?.profilePicture || null) : (sub?.user?.profilePicture || null);
        const winnerActualInitials = sub?.user?.avatarInitials || winnerActualName?.slice(0, 2).toUpperCase() || 'WN';
        const authoritativeVotes = voteCountMap.get(nom.id) ?? 0;

        entries.push({
          id: w.id,
          nominationId: nom.id,
          categoryId: nom.categoryId,
          submissionId: sub?.id || null,
          title: sub?.title || nom.nomineeTitle,
          category: nom.category?.name || 'Grand Prize',
          challengeId: sub?.challengeId || null,
          hackathonId: sub?.hackathonId || null,
          challengeTitle: sub?.challenge?.title || sub?.hackathon?.title || 'Competition',
          challengeCode: sub?.challenge?.code || sub?.hackathon?.code || 'CH-WIN',
          coverUrl: sub?.challenge?.coverImage || sub?.hackathon?.coverImage || null,
          thumbnail: sub?.thumbnailUrl || sub?.challenge?.coverImage || sub?.hackathon?.coverImage || null,
          isGroup,
          type: isGroup ? 'group' : 'individual',
          status: 'Winner',
          placement: w.placement || 'Winner',
          cashPrize: (w.placement && w.placement.includes('₹'))
            ? w.placement.split('·')[1]?.trim()
            : '₹25,000',
          votes: authoritativeVotes,
          tieBrokenByEvaluation: false,
          unresolvedTie: false,
          tieReason: null,
          marks: {
            score: getFinalEvaluationScore(sub),
            rank: sub?.publishedRank ?? 1,
            feedback: sub?.publishedFeedback || nom.recommendNotes || '',
            criteria: [],
          },
          project: {
            code: sub?.code || 'SUB-WIN',
            shortDescription: sub?.shortDescription || nom.description || '',
            detailedWriteup: sub?.detailedWriteup || '',
            demoUrl: sub?.demoUrl || null,
            githubUrl: sub?.githubUrl || null,
            videoUrl: sub?.videoUrl || null,
            files: sub?.files || [],
          },
          contender: {
            id: sub?.userId || null,
            leaderId: teamObj?.leaderId || teamObj?.leader?.id || null,
            email: sub?.user?.email || null,
            teamId: sub?.teamId || teamObj?.id || null,
            name: winnerActualName,
            realName: winnerActualName,
            uniqueId: isGroup ? `UID-TM-${w.id.slice(-5).toUpperCase()}` : `UID-PART-${w.id.slice(-6).toUpperCase()}`,
            avatarInitials: winnerActualInitials,
            profilePicture: winnerActualPic,
            image: winnerActualPic,
            isDiscreet: false,
            teamMembers: [],
          },
          publishedAt: w.publishedAt,
        });
      }
    }

    const tieAlerts = Array.from(standingsByCategory.entries())
      .filter(([, s]) => s.unresolvedTie)
      .map(([categoryId, s]) => ({
        categoryId,
        reason: s.tieReason,
        tiedContenders: s.tiedContenders.map((c) => ({
          nominationId: c.nomination.id,
          title: c.nomination.nomineeTitle,
          name: c.nomination.nomineeName,
          votes: c.votes,
          evaluationScore: c.evalScore,
        })),
      }));

    return NextResponse.json({
      success: true,
      winners: entries.filter((e) => e.status === 'Winner'),
      finalists: entries.filter((e) => e.status === 'Finalist'),
      all: entries,
      tieAlerts,
      unresolvedTie: tieAlerts.length > 0,
    });
  } catch (error: any) {
    console.error('Winners API error:', error);
    return NextResponse.json({ error: error.message, stack: error.stack }, { status: 500 });
  }
}
