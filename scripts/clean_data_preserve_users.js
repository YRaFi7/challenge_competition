const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('=== STEP 1: Inspecting current database state ===');
  const initialUsers = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, accountStatus: true }
  });
  console.log(`Initial total users: ${initialUsers.length}`);
  const admins = initialUsers.filter(u => u.role === 'SUPER_ADMIN' || u.role === 'ADMIN');
  const participants = initialUsers.filter(u => u.role === 'PARTICIPANT');
  const publics = initialUsers.filter(u => u.role === 'PUBLIC_USER');
  console.log(`- Admins: ${admins.length} (${admins.map(u => u.email).join(', ')})`);
  console.log(`- Participants: ${participants.length}`);
  console.log(`- Public users: ${publics.length} (${publics.map(u => u.email).join(', ')})`);

  const initialProfiles = await prisma.participantProfile.count();
  console.log(`Initial participant profiles: ${initialProfiles}`);

  console.log('\n=== STEP 2: Deleting activity data (payments, challenges, hackathons, votes, submissions, certificates, notifications, logs) ===');
  
  await prisma.$transaction(async (tx) => {
    // 1. Voting and Awards Data
    const delVotes = await tx.vote.deleteMany({});
    console.log(`Deleted votes: ${delVotes.count}`);

    const delWinners = await tx.winner.deleteMany({});
    console.log(`Deleted winners: ${delWinners.count}`);

    const delNominations = await tx.nomination.deleteMany({});
    console.log(`Deleted nominations: ${delNominations.count}`);

    const delCampaigns = await tx.votingCampaign.deleteMany({});
    console.log(`Deleted voting campaigns: ${delCampaigns.count}`);

    // 2. Evaluations & Submissions
    const delEvalScores = await tx.evaluationScore.deleteMany({});
    console.log(`Deleted evaluation scores: ${delEvalScores.count}`);

    const delEvalRevisions = await tx.evaluationRevision.deleteMany({});
    console.log(`Deleted evaluation revisions: ${delEvalRevisions.count}`);

    const delEvaluations = await tx.evaluation.deleteMany({});
    console.log(`Deleted evaluations: ${delEvaluations.count}`);

    const delEvalCriteria = await tx.evaluationCriterion.deleteMany({});
    console.log(`Deleted evaluation criteria: ${delEvalCriteria.count}`);

    const delEvalRubrics = await tx.evaluationRubric.deleteMany({});
    console.log(`Deleted evaluation rubrics: ${delEvalRubrics.count}`);

    const delJudgeAssignments = await tx.judgeAssignment.deleteMany({});
    console.log(`Deleted judge assignments: ${delJudgeAssignments.count}`);

    const delPeerReviews = await tx.peerReview.deleteMany({});
    console.log(`Deleted peer reviews: ${delPeerReviews.count}`);

    const delResubmissions = await tx.resubmissionRequest.deleteMany({});
    console.log(`Deleted resubmission requests: ${delResubmissions.count}`);

    const delSubmissionFiles = await tx.submissionFile.deleteMany({});
    console.log(`Deleted submission files: ${delSubmissionFiles.count}`);

    const delSubmissions = await tx.submission.deleteMany({});
    console.log(`Deleted submissions: ${delSubmissions.count}`);

    // 3. Teams
    const delTeamInvitations = await tx.teamInvitation.deleteMany({});
    console.log(`Deleted team invitations: ${delTeamInvitations.count}`);

    const delTeamMembers = await tx.teamMember.deleteMany({});
    console.log(`Deleted team members: ${delTeamMembers.count}`);

    const delTeams = await tx.team.deleteMany({});
    console.log(`Deleted teams: ${delTeams.count}`);

    // 4. Registrations & Payments
    const delChallengeRegistrations = await tx.challengeRegistration.deleteMany({});
    console.log(`Deleted challenge registrations (payments): ${delChallengeRegistrations.count}`);

    const delHackathonRegistrations = await tx.hackathonRegistration.deleteMany({});
    console.log(`Deleted hackathon registrations (payments): ${delHackathonRegistrations.count}`);

    // 5. Challenges & Hackathons
    const delHackathonSessions = await tx.hackathonSession.deleteMany({});
    console.log(`Deleted hackathon sessions: ${delHackathonSessions.count}`);

    const delChallenges = await tx.challenge.deleteMany({});
    console.log(`Deleted challenges: ${delChallenges.count}`);

    const delHackathons = await tx.hackathon.deleteMany({});
    console.log(`Deleted hackathons: ${delHackathons.count}`);

    const delChallengeCategories = await tx.challengeCategory.deleteMany({});
    console.log(`Deleted challenge categories: ${delChallengeCategories.count}`);

    // 6. Certificates, Badges, Notifications, Audit Logs, Complaints
    const delCertificates = await tx.certificate.deleteMany({});
    console.log(`Deleted certificates: ${delCertificates.count}`);

    const delBadges = await tx.achievementBadge.deleteMany({});
    console.log(`Deleted achievement badges: ${delBadges.count}`);

    const delNotifications = await tx.notification.deleteMany({});
    console.log(`Deleted notifications: ${delNotifications.count}`);

    const delAuditLogs = await tx.auditLog.deleteMany({});
    console.log(`Deleted audit logs: ${delAuditLogs.count}`);

    const delComplaints = await tx.complaint.deleteMany({});
    console.log(`Deleted complaints: ${delComplaints.count}`);
  });

  console.log('\n=== STEP 3: Verifying final database state ===');
  const finalUsers = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: true, accountStatus: true }
  });
  const finalProfiles = await prisma.participantProfile.count();

  console.log(`Final total users in DB: ${finalUsers.length} (Expected: ${initialUsers.length})`);
  console.log(`Final participant profiles in DB: ${finalProfiles} (Expected: ${initialProfiles})`);

  if (finalUsers.length !== initialUsers.length) {
    throw new Error(`CRITICAL: User count changed! Was ${initialUsers.length}, now ${finalUsers.length}`);
  }
  if (finalProfiles !== initialProfiles) {
    throw new Error(`CRITICAL: ParticipantProfile count changed! Was ${initialProfiles}, now ${finalProfiles}`);
  }

  // Check all tables
  const tables = await prisma.$queryRawUnsafe(
    "SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename != '_prisma_migrations' ORDER BY tablename;"
  );

  console.log('\n--- Final Row Counts ---');
  let hasUnexpectedData = false;
  const allowedNonZero = ['User', 'ParticipantProfile', 'AwardProgramme', 'AwardCategory'];

  for (const t of tables) {
    const res = await prisma.$queryRawUnsafe(`SELECT count(*)::int as count FROM "${t.tablename}";`);
    const count = res[0].count;
    console.log(`${t.tablename}: ${count}`);
    if (count > 0 && !allowedNonZero.includes(t.tablename)) {
      console.error(`❌ Table ${t.tablename} still has ${count} rows!`);
      hasUnexpectedData = true;
    }
  }

  if (hasUnexpectedData) {
    console.error('\n⚠️ Cleanup finished with warnings - unexpected data remains in some tables.');
    process.exitCode = 1;
  } else {
    console.log('\n✅ Cleanup complete! All payments, challenges, hackathons, votes and activity data successfully removed while completely preserving all registered users (admin, participants, public users) and their profiles.');
  }
}

main()
  .catch((err) => {
    console.error('Fatal error during cleanup:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
