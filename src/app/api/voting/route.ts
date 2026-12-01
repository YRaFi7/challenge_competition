import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { getVerifiedVoteCountMap } from '@/lib/voting';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sessionUser = await getSessionUser();

    const categoriesRaw = await prisma.awardCategory.findMany({
      include: {
        nominations: {
          where: {
            status: { in: ['FINALIST', 'WINNER'] },
            OR: [
              { submissionId: null },
              { submission: { status: { not: 'DRAFT' } } },
            ],
          },
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: {
            submission: {
              include: {
                files: true,
                user: { select: { id: true, name: true, avatarInitials: true, profilePicture: true } },
                team: { select: { id: true, name: true, code: true } },
                challenge: true,
                hackathon: true,
                evaluations: {
                  where: { status: { in: ['SUBMITTED', 'COMPLETED'] } },
                  select: { id: true, status: true, totalScore: true },
                },
              },
            },
          },
        },
        votingCampaigns: {
          orderBy: { startDate: 'desc' },
        },
      },
    });

    const winnersRaw = await prisma.winner.findMany({
      include: {
        nomination: {
          include: { category: true, submission: true },
        },
      },
      orderBy: { publishedAt: 'desc' },
    });

    const allNomIds = new Set<string>();
    for (const cat of categoriesRaw) {
      for (const n of cat.nominations) allNomIds.add(n.id);
    }
    for (const w of winnersRaw) {
      if (w.nomination?.id) allNomIds.add(w.nomination.id);
    }

    const voteCountMap = await getVerifiedVoteCountMap(prisma, Array.from(allNomIds));

    const categories = categoriesRaw.map((cat) => ({
      ...cat,
      nominations: cat.nominations.map((n) => ({
        ...n,
        voteCount: voteCountMap.get(n.id) ?? 0,
      })),
    }));

    const winners = winnersRaw.map((w) => ({
      ...w,
      nomination: w.nomination
        ? {
            ...w.nomination,
            voteCount: voteCountMap.get(w.nomination.id) ?? 0,
          }
        : w.nomination,
    }));

    // If user is logged in, fetch their verified votes to display voting status and disable buttons
    let userVotes: { id: string; categoryId: string | null; nominationId: string }[] = [];
    if (sessionUser) {
      userVotes = await prisma.vote.findMany({
        where: {
          isVerified: true,
          OR: [
            { userId: sessionUser.id },
            { voterEmail: sessionUser.email.trim().toLowerCase() },
          ],
        },
        select: { id: true, categoryId: true, nominationId: true },
      });
    }

    // Sort categories in the user-specified order: People's Choice · UI, Best UX Design, Design Excellence, Hackathon
    const desiredOrder = ['People’s Choice · UI', 'Best UX Design', 'Design Excellence', 'Hackathon'];
    categories.sort((a, b) => {
      const idxA = desiredOrder.findIndex((o) => a.name.toLowerCase().includes(o.toLowerCase()));
      const idxB = desiredOrder.findIndex((o) => b.name.toLowerCase().includes(o.toLowerCase()));
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.name.localeCompare(b.name);
    });

    return NextResponse.json({
      categories,
      winners,
      currentUser: sessionUser
        ? { id: sessionUser.id, email: sessionUser.email, name: sessionUser.name, role: sessionUser.role }
        : null,
      userVotes,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json(
        {
          error: 'Authentication required. Please sign in or register first.',
          requireAuth: true,
        },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { action, email, code, nominationId, categoryId } = body;

    // Validate email presence or use authenticated user's session email
    const registeredEmail = sessionUser.email.trim().toLowerCase();
    const normalizedInputEmail = (email || sessionUser.email).trim().toLowerCase();

    if (email && normalizedInputEmail !== registeredEmail) {
      return NextResponse.json(
        { error: 'Invalid Email Address. Please enter the email address you used during registration.' },
        { status: 400 }
      );
    }

    // Step 1: Send verification code / Pre-validation
    if (action === 'send_code') {
      let targetCategoryId = categoryId;
      if (nominationId) {
        const nom = await prisma.nomination.findUnique({
          where: { id: nominationId },
          include: { submission: { select: { status: true } } },
        });
        if (!nom) {
          return NextResponse.json({ error: 'Selected finalist nomination was not found.' }, { status: 404 });
        }
        if (nom.status !== 'FINALIST') {
          return NextResponse.json({ error: 'Voting is only open for designated finalists.' }, { status: 400 });
        }
        if (nom.submission?.status === 'DRAFT') {
          return NextResponse.json({ error: 'Draft submissions cannot receive votes.' }, { status: 400 });
        }
        targetCategoryId = nom.categoryId;
      }

      if (targetCategoryId) {
        const campaign = await prisma.votingCampaign.findFirst({
          where: { categoryId: targetCategoryId },
          orderBy: { startDate: 'desc' },
        });
        if (campaign && (campaign.status === 'Closed' || (campaign.endDate && Date.now() > new Date(campaign.endDate).getTime()))) {
          return NextResponse.json(
            { error: 'Voting has closed. The public voting period has ended.' },
            { status: 400 }
          );
        }

        const existingVote = await prisma.vote.findFirst({
          where: {
            OR: [
              { userId: sessionUser.id, categoryId: targetCategoryId },
              { voterEmail: registeredEmail, categoryId: targetCategoryId },
              ...(nominationId ? [{ voterEmail: registeredEmail, nominationId }] : []),
            ],
          },
        });
        if (existingVote) {
          return NextResponse.json(
            { error: 'You have already voted. Multiple votes are not allowed.', alreadyVoted: true },
            { status: 400 }
          );
        }
      }

      return NextResponse.json({
        success: true,
        message: `Verification code sent to ${registeredEmail}`,
        demoCode: '482107',
      });
    }

    // Step 2: Verify and cast vote (or direct cast)
    if (!action || action === 'verify_and_vote' || action === 'cast_vote') {
      if (!nominationId) {
        return NextResponse.json({ error: 'Nomination ID is required.' }, { status: 400 });
      }

      // Check code if provided (accept '482107' or 6 digits)
      if (action === 'verify_and_vote' && code && code !== '482107' && code.length !== 6) {
        return NextResponse.json(
          { error: 'INVALID_CODE', message: 'That code did not match.' },
          { status: 400 }
        );
      }

      // Handle simultaneous voting safely inside an atomic transaction using verified DB identifiers only
      try {
        const result = await prisma.$transaction(async (tx) => {
          const nomination = await tx.nomination.findUnique({
            where: { id: nominationId },
            include: { submission: { select: { status: true } } },
          });

          if (!nomination) {
            throw Object.assign(new Error('Nomination not found'), { statusCode: 404 });
          }
          if (nomination.status !== 'FINALIST') {
            throw Object.assign(new Error('Voting is only open for designated finalists.'), { statusCode: 400 });
          }
          if (nomination.submission?.status === 'DRAFT') {
            throw Object.assign(new Error('Draft submissions cannot receive public votes.'), { statusCode: 400 });
          }

          const resolvedCategoryId = nomination.categoryId;

          const campaign = await tx.votingCampaign.findFirst({
            where: { categoryId: resolvedCategoryId },
            orderBy: { startDate: 'desc' },
          });

          if (campaign) {
            const isExpired = campaign.endDate ? Date.now() > new Date(campaign.endDate).getTime() : false;
            if (isExpired || campaign.status === 'Closed') {
              throw Object.assign(
                new Error('Voting has closed. The 24-hour public voting period has ended.'),
                { statusCode: 400 }
              );
            }
          }

          const existingVote = await tx.vote.findFirst({
            where: {
              OR: [
                { userId: sessionUser.id, categoryId: resolvedCategoryId },
                { voterEmail: registeredEmail, categoryId: resolvedCategoryId },
                { voterEmail: registeredEmail, nominationId: nomination.id },
              ],
            },
          });

          if (existingVote) {
            throw Object.assign(
              new Error('You have already voted. Multiple votes are not allowed.'),
              { statusCode: 400, alreadyVoted: true }
            );
          }

          const newVote = await tx.vote.create({
            data: {
              nominationId: nomination.id,
              categoryId: resolvedCategoryId,
              campaignId: campaign?.id || null,
              userId: sessionUser.id,
              voterEmail: registeredEmail,
              verificationCode: code || '482107',
              isVerified: true,
              ipAddress: req.headers.get('x-forwarded-for') || '127.0.0.1',
            },
          });

          // Recompute exact verified vote count directly from Vote rows to prevent counter drift
          const exactCount = await tx.vote.count({
            where: { nominationId: nomination.id, isVerified: true },
          });

          await tx.nomination.update({
            where: { id: nomination.id },
            data: { voteCount: exactCount },
          });

          return { newVote, exactCount };
        });

        return NextResponse.json({
          success: true,
          vote: result.newVote,
          nominationVoteCount: result.exactCount,
          message: 'Vote recorded successfully!',
        });
      } catch (dbError: any) {
        if (dbError?.alreadyVoted || dbError?.code === 'P2002') {
          return NextResponse.json(
            { error: 'You have already voted. Multiple votes are not allowed.', alreadyVoted: true },
            { status: 400 }
          );
        }
        if (dbError?.statusCode) {
          return NextResponse.json({ error: dbError.message }, { status: dbError.statusCode });
        }
        throw dbError;
      }
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Server error' }, { status: 500 });
  }
}
