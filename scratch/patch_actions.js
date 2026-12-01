const fs = require('fs');

// 1. Update src/app/api/admin/actions/route.ts
const actionsPath = 'src/app/api/admin/actions/route.ts';
let actionsCode = fs.readFileSync(actionsPath, 'utf8');

// Replace issue_certificate implementation
const oldIssueCert = `    // Issue Certificate
    if (action === 'issue_certificate') {
      const { recipientName, awardTitle, eventName, certType } = body;
      const count = await prisma.certificate.count();
      const cert = await prisma.certificate.create({
        data: {
          code: \`CERT-\${2026}-\${String(840 + count + 1).padStart(4, '0')}\`,
          recipientId: user.id,
          recipientName: recipientName || 'Participant',
          awardTitle: awardTitle || 'Achievement Award',
          eventName: eventName || 'Portfolio Builders Challenge',
          certType: certType || 'Winner',
        },
      });
      return NextResponse.json({ success: true, certificate: cert });
    }`;

const newIssueCert = `    // Issue Certificate & Notify Participant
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
      const certCode = \`CERT-\${2026}-\${String(840 + count + 1).padStart(4, '0')}\`;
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
            message: \`Congratulations \${recipientName || 'Participant'}! Your official certificate (\${certCode}) for "\${awardTitle || 'Achievement Award'}" in "\${eventName || 'Portfolio Builders Challenge'}" has been issued by the platform Administrator.\`,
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
          record: \`\${certCode} · \${recipientName || 'Participant'} · \${awardTitle || 'Achievement Award'}\`,
          reason: reason || 'Administrator manual issuance.',
        },
      });

      return NextResponse.json({ success: true, certificate: cert });
    }`;

if (actionsCode.includes(oldIssueCert)) {
  actionsCode = actionsCode.replace(oldIssueCert, newIssueCert);
  console.log('Updated issue_certificate in actions route!');
} else {
  console.log('oldIssueCert exact match not found, looking for action === issue_certificate block');
  const regIssue = /\/\/ Issue Certificate\s*if \(action === 'issue_certificate'\) \{[\s\S]*?return NextResponse\.json\(\{ success: true, certificate: cert \}\);\s*\}/;
  if (regIssue.test(actionsCode)) {
    actionsCode = actionsCode.replace(regIssue, newIssueCert);
    console.log('Regex updated issue_certificate in actions route!');
  }
}

// Update publish_winners / publish_voting_results
const oldPublishWinnersStart = `    // Publish Winners (Requirement 1, 3.1, 3.3, 3.4)
    if (action === 'publish_winners') {`;

const newPublishWinners = `    // Publish Winners & Voting Results (Requirement 1, 3.1, 3.3, 3.4, 5)
    if (action === 'publish_winners' || action === 'publish_voting_results') {
      let finalists = await prisma.nomination.findMany({
        where: { status: { in: ['FINALIST', 'WINNER', 'SHORTLISTED'] } },
        orderBy: [{ voteCount: 'desc' }, { createdAt: 'asc' }],
        take: 3,
        include: { submission: { include: { user: true, team: true, challenge: true, hackathon: true } } },
      });

      if (finalists.length === 0) {
        const topSubs = await prisma.submission.findMany({
          where: { publishedScore: { gt: 0 } },
          orderBy: { publishedScore: 'desc' },
          take: 3,
          include: { user: true, team: true, challenge: true, hackathon: true },
        });
        const cat = await prisma.category.findFirst() || await prisma.category.create({ data: { name: 'Annual Design Excellence' } });
        for (const s of topSubs) {
          const nom = await prisma.nomination.create({
            data: {
              submissionId: s.id,
              categoryId: cat.id,
              nomineeName: s.user?.name || s.team?.name || 'Contender',
              nomineeTitle: s.title,
              status: 'FINALIST',
              voteCount: 1,
            },
            include: { submission: { include: { user: true, team: true, challenge: true, hackathon: true } } },
          });
          finalists.push(nom);
        }
      }

      const prizes = ['₹50,000', '₹30,000', '₹20,000'];
      const podiumTitles = ['Champion', '1st runner up', 'second runner up'];

      for (let i = 0; i < finalists.length; i++) {
        const f = finalists[i];
        const placement = \`\${podiumTitles[i]} · \${prizes[i]} Cash Prize\`;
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
        await prisma.nomination.update({
          where: { id: f.id },
          data: {
            status: 'WINNER',
            recommendedAs: \`\${podiumTitles[i]} (\${prizes[i]} Cash Prize)\`,
          },
        });
      }

      await prisma.challenge.updateMany({
        where: { status: { in: ['UNDER_EVALUATION', 'LIVE', 'SUBMISSION_CLOSED'] } },
        data: { status: 'RESULTS_PUBLISHED' },
      });

      await prisma.votingCampaign.updateMany({
        data: { status: 'Closed' },
      });

      const participants = await prisma.user.findMany({ where: { role: 'PARTICIPANT' } });
      if (participants.length > 0) {
        const champ = finalists[0]?.nomineeName || finalists[0]?.submission?.user?.name || 'Champion';
        const silver = finalists[1]?.nomineeName || finalists[1]?.submission?.user?.name || '1st Runner Up';
        const bronze = finalists[2]?.nomineeName || finalists[2]?.submission?.user?.name || 'Second Runner Up';
        await prisma.notification.createMany({
          data: participants.map((p) => ({
            userId: p.id,
            title: '🏆 Official Award Winners & Cash Prizes Published!',
            message: \`Official Results Announced: Champion (\${champ} - ₹50,000), 1st runner up (\${silver} - ₹30,000), second runner up (\${bronze} - ₹20,000). View the podium and winners showcase.\`,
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
          record: 'Official results published publicly: Champion (₹50,000), 1st runner up (₹30,000), second runner up (₹20,000).',
          reason: reason || 'Authorized result approval after voting.',
        },
      });

      return NextResponse.json({
        success: true,
        message: 'Official voting results published! Champion, 1st runner up, and second runner up with prize money and circular photos are now published.',
      });
    }`;

const oldPublishBlockRegex = /\/\/ Publish Winners \(Requirement 1, 3\.1, 3\.3, 3\.4\)\s*if \(action === 'publish_winners'\) \{[\s\S]*?return NextResponse\.json\(\{ success: true, message: 'Official winners and cash prizes published publicly and broadcast to all participants!' \}\);\s*\}/;

if (oldPublishBlockRegex.test(actionsCode)) {
  actionsCode = actionsCode.replace(oldPublishBlockRegex, newPublishWinners);
  console.log('Updated publish_winners block in actions route!');
} else {
  console.log('oldPublishBlockRegex did not match.');
}

fs.writeFileSync(actionsPath, actionsCode, 'utf8');
console.log('Finished updating admin actions route!');
