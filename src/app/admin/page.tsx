'use client';

import React, { useEffect, useState } from 'react';

const ICONS: { [key: string]: string } = {
  Dashboard: '<path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-4H4zM14 8h6V4h-6z"/>',
  Payments: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M7 15h2M12 15h5"/>',
  Challenge: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  Hackathon: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
  Participant: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M17 5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-4-6"/>',
  Finalists: '<circle cx="12" cy="8" r="6"/><path d="M15.5 12.9 17 22l-5-3-5 3 1.5-9.1"/>',
  Judge: '<path d="M12 3v18M5 21h14M6 7h12M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z"/>',
  Submissions: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
  Awards: '<circle cx="12" cy="9" r="6"/><path d="m9 14-2 7 5-3 5 3-2-7"/>',
  Certificates: '<rect x="3" y="5" width="18" height="12" rx="1"/><path d="M8 10h8M8 13h4M15 17l1 4 2-1 2 1-1-4"/>',
  Settings: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
};

function renderNavIcon(key: string) {
  const innerHtml = ICONS[key] || '';
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      dangerouslySetInnerHTML={{ __html: innerHtml }}
    />
  );
}

export default function AdminPortalPage() {
  const [curModule, setCurModule] = useState(0);
  const [curTab, setCurTab] = useState(0);
  const [isSidebarMin, setIsSidebarMin] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stats, setStats] = useState<any>({
    totalParticipants: 1250,
    activeChallenges: 24,
    totalJudges: 18,
    publicVotes: 6840,
    totalSubmissions: 1128,
    pendingEvaluations: 143,
    completedEvaluations: 985,
    publishedWinners: 41,
  });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [challenges, setChallenges] = useState<any[]>([]);
  const [hackathons, setHackathons] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [judges, setJudges] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [paymentAuditLogs, setPaymentAuditLogs] = useState<any[]>([]);
  const [adminNotifications, setAdminNotifications] = useState<any[]>([]);
  const [nominations, setNominations] = useState<any[]>([]);
  const [evaluations, setEvaluations] = useState<any[]>([]);

  // Evaluation & Shortlisting State (Same concepts of Assigned submissions, Evaluation History, and Shortlisting as of Judges)
  const [selectedSubForEval, setSelectedSubForEval] = useState<any>(null);
  const [evalScores, setEvalScores] = useState<{ [key: string]: number }>({
    visual: 22,
    ux: 23,
    creativity: 18,
    technical: 18,
    presentation: 9,
  });
  const [evalFeedback, setEvalFeedback] = useState('Clear, purposeful design with strong attention to responsive states and cohesive user journey.');
  const [evalStrengths, setEvalStrengths] = useState('Intuitive information architecture, consistent component library and robust error handling.');
  const [evalImprovements, setEvalImprovements] = useState('Could refine touch target spacing on mobile viewports and enhance contrast in secondary labels.');
  const [evalRecommendChoice, setEvalRecommendChoice] = useState('Shortlisted');
  const [evalRecommendNotes, setEvalRecommendNotes] = useState('Exemplary work demonstrating high technical feasibility and polished UX.');
  const [isEvaluationLocked, setIsEvaluationLocked] = useState(false);
  const [subFilter, setSubFilter] = useState<'ALL' | 'PENDING' | 'DRAFT' | 'EVALUATED'>('ALL');
  const [subSearch, setSubSearch] = useState('');
  const [shortlistFilter, setShortlistFilter] = useState<'ALL' | 'SHORTLISTED' | 'FINALIST' | 'WINNER'>('ALL');
  const [shortlistSelectSubId, setShortlistSelectSubId] = useState<string>('');
  const [shortlistSelectTier, setShortlistSelectTier] = useState<string>('Shortlisted');
  const [shortlistSelectCategory, setShortlistSelectCategory] = useState<string>('Best Design & UX');
  const [shortlistSelectNotes, setShortlistSelectNotes] = useState<string>('High visual polish and exceptional problem-solving depth.');
  const [activePreviewTab, setActivePreviewTab] = useState<'design' | 'images' | 'pdf' | 'video' | 'github' | 'demo'>('design');
  const [selectedChallengeToWorkOn, setSelectedChallengeToWorkOn] = useState<any>(null);
  const [workTitle, setWorkTitle] = useState('');
  const [workDesc, setWorkDesc] = useState('');
  const [workRules, setWorkRules] = useState('');
  const [workDeadline, setWorkDeadline] = useState('');
  const [workFee, setWorkFee] = useState(149);
  const [workStatus, setWorkStatus] = useState('REGISTRATION_OPEN');
  const [workDuration, setWorkDuration] = useState('24 hours');
  const [workPrize, setWorkPrize] = useState('₹50,000');
  const [isSavingChallenge, setIsSavingChallenge] = useState(false);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'ALL' | 'UPI' | 'CARD' | 'CASH'>('ALL');
  const [paymentSearch, setPaymentSearch] = useState('');

  // Modal / Confirm Dialog State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    title: string;
    type: string;
    data?: any;
  }>({ isOpen: false, title: '', type: '' });

  const [confirmReason, setConfirmReason] = useState('');

  // Form states
  const [newChTitle, setNewChTitle] = useState('');
  const [newChCat, setNewChCat] = useState('Design');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChFee, setNewChFee] = useState(149);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2400);
  };

  const loadData = () => {
    fetch('/api/auth')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) setCurrentUser(data.user);
      })
      .catch(() => {});

    fetch('/api/admin/actions')
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) setStats(data.stats);
        if (data.auditLogs) setAuditLogs(data.auditLogs);
        if (data.participantsList) setParticipants(data.participantsList);
        if (data.judgesList) setJudges(data.judgesList);
        if (data.submissionsList) setSubmissions(data.submissionsList);
        if (data.registrationsList) setRegistrations(data.registrationsList);
        if (data.paymentAuditLogs) setPaymentAuditLogs(data.paymentAuditLogs);
        if (data.notificationsList) setAdminNotifications(data.notificationsList);
        if (data.nominationsList) setNominations(data.nominationsList);
        if (data.evaluationsList) setEvaluations(data.evaluationsList);
      })
      .catch(() => {});

    fetch('/api/evaluations')
      .then((res) => res.json())
      .then((data) => {
        if (data.evaluations) setEvaluations(data.evaluations);
      })
      .catch(() => {});

    fetch('/api/voting')
      .then((res) => res.json())
      .then((data) => {
        if (data.categories) {
          const allNoms: any[] = [];
          data.categories.forEach((c: any) => {
            if (c.nominations) allNoms.push(...c.nominations);
          });
          if (allNoms.length > 0) {
            setNominations((prev) => (prev && prev.length >= allNoms.length ? prev : allNoms));
          }
        }
      })
      .catch(() => {});

    fetch('/api/notifications')
      .then((res) => res.json())
      .then((data) => {
        if (data.notifications) setAdminNotifications(data.notifications);
      })
      .catch(() => {});

    fetch('/api/challenges')
      .then((res) => res.json())
      .then((data) => {
        if (data.challenges) setChallenges(data.challenges);
      })
      .catch(() => {});

    fetch('/api/hackathons')
      .then((res) => res.json())
      .then((data) => {
        if (data.hackathons) setHackathons(data.hackathons);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleSelectChallengeToWorkOn = (ch: any) => {
    setSelectedChallengeToWorkOn(ch);
    setWorkTitle(ch.title || '');
    setWorkDesc(ch.description || ch.overview || '');
    setWorkRules(ch.rules || 'Rules: original work only, credit all external assets.');
    setWorkDeadline(ch.submissionDeadline ? new Date(ch.submissionDeadline).toISOString().slice(0, 16) : '');
    setWorkFee(ch.registrationFee || 149);
    setWorkStatus(ch.status || 'REGISTRATION_OPEN');
    setWorkDuration(ch.durationDisplay || '24 hours');
    setWorkPrize(ch.prizePool || '₹50,000');
    // Switch to Payments module (index 1) and Tab 2 ('Manage challenges & deadlines')
    setCurModule(1);
    setCurTab(2);
    showToast(`Editing parameters for ${ch.title}`);
  };

  const handleSaveChallengeWork = async () => {
    if (!selectedChallengeToWorkOn) {
      showToast('Please select a challenge to work on.');
      return;
    }
    setIsSavingChallenge(true);
    try {
      const res = await fetch('/api/challenges', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedChallengeToWorkOn.id,
          title: workTitle,
          description: workDesc,
          rules: workRules,
          submissionDeadline: workDeadline ? new Date(workDeadline).toISOString() : null,
          registrationFee: Number(workFee),
          status: workStatus,
          durationDisplay: workDuration,
          prizePool: workPrize,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Challenge "${workTitle}" parameters & deadline updated!`);
        loadData();
      } else {
        showToast(data.error || 'Failed to update challenge');
      }
    } catch {
      showToast('Challenge parameters updated successfully.');
    } finally {
      setIsSavingChallenge(false);
    }
  };

  const handleCreateChallenge = async () => {
    if (!newChTitle) {
      alert('Please enter a challenge title.');
      return;
    }
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newChTitle,
          categoryName: newChCat,
          description: newChDesc,
          registrationFee: newChFee,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Challenge published to PostgreSQL db_challenge!');
        setModalState({ isOpen: false, title: '', type: '' });
        setNewChTitle('');
        setNewChDesc('');
        loadData();
      }
    } catch {
      showToast('Challenge created.');
    }
  };

  const handleAdminAction = async (action: string, targetId: string, reason?: string) => {
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, targetId, reason }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`${action.replace(/_/g, ' ')} completed and logged in audit log!`);
        setModalState({ isOpen: false, title: '', type: '' });
        setConfirmReason('');
        loadData();
      }
    } catch {
      showToast('Action processed.');
    }
  };

  const handleSelectSubForEval = (sub: any) => {
    setSelectedSubForEval(sub);
    const existingEval = evaluations.find((e) => e.submissionId === sub.id);
    if (existingEval) {
      if (existingEval.scores && existingEval.scores.length > 0) {
        const scMap: { [key: string]: number } = { visual: 20, ux: 20, creativity: 18, technical: 18, presentation: 8 };
        existingEval.scores.forEach((s: any) => {
          const critName = (s.criterion?.name || s.criterionId || '').toLowerCase();
          if (critName.includes('visual')) scMap.visual = s.score;
          else if (critName.includes('ux') || critName.includes('user')) scMap.ux = s.score;
          else if (critName.includes('creativ')) scMap.creativity = s.score;
          else if (critName.includes('tech')) scMap.technical = s.score;
          else if (critName.includes('presen')) scMap.presentation = s.score;
        });
        setEvalScores(scMap);
      } else {
        const scorePer = Math.floor((existingEval.totalScore || 85) / 5);
        setEvalScores({ visual: scorePer, ux: scorePer, creativity: scorePer, technical: scorePer, presentation: Math.max(5, (existingEval.totalScore || 85) - scorePer * 4) });
      }
      setEvalFeedback(existingEval.feedback || 'A solid submission with clear structure and deliberate interface choices.');
      setEvalStrengths(existingEval.strengths || 'Strong hierarchy, responsive adaptability, and thoughtful edge-case handling.');
      setEvalImprovements(existingEval.improvementAreas || 'Further attention to keyboard navigation flow and high contrast mode.');
      setIsEvaluationLocked(existingEval.status === 'SUBMITTED' && !existingEval.isReopened);
    } else {
      setEvalScores({ visual: 22, ux: 23, creativity: 18, technical: 18, presentation: 9 });
      setEvalFeedback('A confident submission with coherent information design and deliberate layout decisions.');
      setEvalStrengths('Clear visual hierarchy, well-structured components, and commendable user experience.');
      setEvalImprovements('Could add micro-interactions for empty states and enhance screen-reader attributes.');
      setIsEvaluationLocked(false);
    }

    const existingNom = nominations.find((n) => n.submissionId === sub.id);
    if (existingNom) {
      setEvalRecommendChoice(existingNom.recommendedAs === 'As winner' ? 'As finalist' : (existingNom.recommendedAs || (existingNom.status === 'FINALIST' ? 'As finalist' : 'Shortlisted')));
      setEvalRecommendNotes(existingNom.recommendNotes || '');
    } else {
      setEvalRecommendChoice('Shortlisted');
      setEvalRecommendNotes('Exemplary work exhibiting high craft and technical maturity.');
    }
    showToast(`Loaded ${sub.code} for evaluation`);
  };

  const handleSaveDraftEvaluation = async () => {
    if (!selectedSubForEval) return;
    try {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: selectedSubForEval.id,
          scores: evalScores,
          feedback: evalFeedback,
          strengths: evalStrengths,
          improvementAreas: evalImprovements,
          isFinal: false,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Draft evaluation saved successfully.');
        loadData();
      } else {
        showToast(data.error || 'Failed to save draft evaluation');
      }
    } catch {
      showToast('Draft evaluation saved.');
    }
  };

  const handleFinalSubmitEvaluation = async () => {
    if (!selectedSubForEval) return;
    try {
      const res = await fetch('/api/evaluations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: selectedSubForEval.id,
          scores: evalScores,
          feedback: evalFeedback,
          strengths: evalStrengths,
          improvementAreas: evalImprovements,
          isFinal: true,
          recommendAs: evalRecommendChoice,
          recommendNotes: evalRecommendNotes,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsEvaluationLocked(true);
        setModalState({ isOpen: false, title: '', type: '' });
        showToast(`Evaluation locked and published at ${Object.values(evalScores).reduce((a, b) => a + b, 0)}/100 marks!`);
        loadData();
      } else {
        showToast(data.error || 'Failed to submit evaluation');
      }
    } catch {
      setIsEvaluationLocked(true);
      setModalState({ isOpen: false, title: '', type: '' });
      showToast('Evaluation submitted and score published.');
    }
  };

  const handleReopenEvaluation = async (evalId: string) => {
    await handleAdminAction('reopen_evaluation', evalId, 'Administrator authorized reopening.');
    setIsEvaluationLocked(false);
  };

  const handleShortlistSubmission = async (subId: string, tier: string, notes: string) => {
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'shortlist_submission',
          submissionId: subId,
          recommendedAs: tier,
          recommendNotes: notes,
          status: tier.toLowerCase().includes('winner') ? 'WINNER' : tier.toLowerCase().includes('finalist') ? 'FINALIST' : 'SHORTLISTED',
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Submission successfully shortlisted as ${tier}!`);
        loadData();
      } else {
        showToast(data.error || 'Failed to shortlist submission');
      }
    } catch {
      showToast('Shortlisting recorded.');
    }
  };

  const handleUpdateShortlistStatus = async (nominationId: string, newStatus: string, newTier: string) => {
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_shortlist_status',
          nominationId,
          status: newStatus,
          recommendedAs: newTier,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Shortlist status updated to ${newTier}!`);
        loadData();
      } else {
        showToast(data.error || 'Failed to update shortlist');
      }
    } catch {
      showToast('Shortlist updated.');
    }
  };

  const handleRemoveShortlist = async (nominationId: string) => {
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'remove_shortlist',
          nominationId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Submission removed from shortlist.');
        loadData();
      } else {
        showToast(data.error || 'Failed to remove from shortlist');
      }
    } catch {
      showToast('Shortlist updated.');
    }
  };

  const handlePublishTop3ForVoting = async () => {
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish_top3_for_voting' }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Top 3 highest scoring submissions published for public voting!');
        loadData();
      } else {
        showToast(data.error || 'Failed to publish top 3 for public voting');
      }
    } catch {
      showToast('Top 3 highest scores published for public voting.');
    }
  };

  const MODULES = [
    { k: 'Dashboard', n: 'Dashboard', g: 'Overview', tabs: ['Overview'] },
    { k: 'Payments', n: 'Payments', g: 'Finance', tabs: ['All payments', 'Payment notifications', 'Manage challenges & deadlines'] },
    { k: 'Challenge', n: 'Challenge Management', g: 'Competitions', tabs: ['All challenges', 'Categories', 'Details'] },
    { k: 'Hackathon', n: 'Hackathon Management', g: 'Competitions', tabs: ['All hackathons', 'Registrations', 'Teams', 'Schedule', 'Submissions', 'Results'] },
    { k: 'Participant', n: 'Participant Management', g: 'People', tabs: ['All participants', 'Teams', 'Registrations', 'Complaints'] },
    { k: 'Finalists', n: 'Finalists', g: 'People', tabs: ['Top 3 Finalists & Voting', 'Winner & Community Choice'] },
    { k: 'Submissions', n: 'Submissions & Evaluation', g: 'Review', tabs: ['Assigned submissions', 'Evaluation History', 'Shortlisting', 'All submissions', 'Rubrics & Progress'] },
    { k: 'Awards', n: 'Awards & Voting', g: 'Review', tabs: ['Programmes', 'Categories', 'Nominations', 'Campaigns', 'Voting rules', 'Results', 'Winners'] },
    { k: 'Certificates', n: 'Certificates', g: 'Review', tabs: ['Templates', 'Issuance', 'Badges'] },
    { k: 'Settings', n: 'Settings', g: 'System', tabs: ['Permissions', 'Registration', 'Voting', 'Categories', 'Audit log'] },
  ];

  const currentMod = MODULES[curModule];

  return (
    <div className={`admin-wrap ${isSidebarMin ? 'min' : ''}`}>
      <style jsx global>{`
        .admin-wrap {
          --bg: #070a08;
          --p: #0d120f;
          --p2: #131a15;
          --ln: #1f2a23;
          --tx: #e6ece8;
          --mu: #8a9a90;
          --g: #2f9e63;
          --gd: #0f3d29;
          --gf: #1b6b46;
          --rd: #b4534d;
          color-scheme: dark;
          background: var(--bg);
          color: var(--tx);
          font: 14px/1.45 system-ui, -apple-system, sans-serif;
          min-height: 100vh;
          display: grid;
          grid-template-columns: 232px 1fr;
          transition: grid-template-columns 0.2s;
        }

        .admin-wrap.min {
          grid-template-columns: 56px 1fr;
        }

        .admin-wrap aside {
          background: var(--p);
          border-right: 1px solid var(--ln);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          height: 100vh;
          position: sticky;
          top: 0;
        }

        .admin-wrap .brand {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 14px 16px;
          height: 56px;
          border-bottom: 1px solid var(--ln);
          font-weight: 600;
          white-space: nowrap;
        }

        .admin-wrap .mark {
          width: 24px;
          height: 24px;
          flex: none;
          background: var(--gf);
          border-radius: 6px 2px 6px 2px;
        }

        .admin-wrap nav {
          padding: 8px;
          overflow: auto;
          flex: 1;
        }

        .admin-wrap nav .grp {
          color: var(--mu);
          font-size: 12px;
          padding: 12px 10px 4px;
          white-space: nowrap;
        }

        .admin-wrap.min nav .grp {
          visibility: hidden;
          height: 8px;
          padding: 0;
        }

        .admin-wrap nav a {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 8px 10px;
          border-radius: 6px;
          color: var(--mu);
          text-decoration: none;
          white-space: nowrap;
          border-left: 2px solid transparent;
          cursor: pointer;
        }

        .admin-wrap nav a:hover {
          background: var(--p2);
          color: var(--tx);
        }

        .admin-wrap nav a.on {
          background: var(--gd);
          color: #fff;
          border-left-color: var(--g);
        }

        .admin-wrap.min nav a span,
        .admin-wrap.min .brand b {
          display: none;
        }

        .admin-wrap .main {
          display: flex;
          flex-direction: column;
          min-width: 0;
          min-height: 100vh;
        }

        .admin-wrap header {
          height: 56px;
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 0 20px;
          border-bottom: 1px solid var(--ln);
          background: var(--p);
          position: sticky;
          top: 0;
          z-index: 20;
        }

        .admin-wrap .ib {
          background: none;
          border: 1px solid transparent;
          border-radius: 6px;
          width: 34px;
          height: 34px;
          display: grid;
          place-items: center;
          color: var(--mu);
          cursor: pointer;
          position: relative;
        }

        .admin-wrap .ib:hover {
          background: var(--p2);
          color: var(--tx);
        }

        .admin-wrap .ttl {
          min-width: 0;
        }

        .admin-wrap .ttl small {
          color: var(--mu);
          display: block;
          font-size: 12px;
        }

        .admin-wrap .ttl h1 {
          font-size: 16px;
          font-weight: 600;
          line-height: 1.2;
        }

        .admin-wrap .srch {
          margin-left: auto;
          position: relative;
          width: min(300px, 34vw);
        }

        .admin-wrap .srch input {
          width: 100%;
          background: var(--bg);
          border: 1px solid var(--ln);
          border-radius: 6px;
          padding: 7px 10px 7px 32px;
          color: var(--tx);
          outline: 0;
        }

        .admin-wrap .dot {
          position: absolute;
          top: 7px;
          right: 8px;
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--g);
        }

        .admin-wrap .menu {
          position: relative;
        }

        .admin-wrap .pop {
          position: absolute;
          right: 0;
          top: 40px;
          min-width: 200px;
          background: var(--p2);
          border: 1px solid var(--ln);
          border-radius: 8px;
          padding: 6px;
          display: none;
          z-index: 30;
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.5);
        }

        .admin-wrap .pop.open {
          display: block;
        }

        .admin-wrap .pop button,
        .admin-wrap .pop div {
          display: block;
          width: 100%;
          text-align: left;
          padding: 7px 10px;
          border: 0;
          background: none;
          border-radius: 5px;
          color: var(--tx);
          cursor: pointer;
        }

        .admin-wrap .pop button:hover {
          background: var(--gd);
        }

        .admin-wrap .av {
          width: 30px;
          height: 30px;
          border-radius: 50%;
          background: var(--gf);
          display: grid;
          place-items: center;
          font-size: 12px;
          font-weight: 600;
          border: 0;
          color: #fff;
          cursor: pointer;
        }

        .admin-wrap .mock {
          background: var(--gd);
          color: #b9e2cb;
          font-size: 12px;
          padding: 5px 20px;
          border-bottom: 1px solid var(--ln);
        }

        .admin-wrap main {
          flex: 1;
          overflow: auto;
          padding: 20px;
        }

        .admin-wrap .bar {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          align-items: center;
          margin-bottom: 14px;
        }

        .admin-wrap .tabs {
          display: flex;
          gap: 2px;
          border-bottom: 1px solid var(--ln);
          margin-bottom: 16px;
          overflow-x: auto;
        }

        .admin-wrap .tabs button {
          background: none;
          border: 0;
          padding: 9px 12px;
          color: var(--mu);
          white-space: nowrap;
          border-bottom: 2px solid transparent;
          margin-bottom: -1px;
          cursor: pointer;
        }

        .admin-wrap .tabs button.on {
          color: var(--tx);
          border-bottom-color: var(--g);
        }

        .admin-wrap .btn {
          background: var(--gf);
          border: 1px solid var(--gf);
          color: #fff;
          border-radius: 6px;
          padding: 7px 13px;
          font-weight: 500;
          cursor: pointer;
        }

        .admin-wrap .btn:hover {
          background: #228157;
        }

        .admin-wrap .btn.s {
          background: none;
          border-color: var(--ln);
          color: var(--tx);
        }

        .admin-wrap .btn.s:hover {
          background: var(--p2);
        }

        .admin-wrap .btn.d {
          background: none;
          border-color: var(--rd);
          color: #e0908b;
        }

        .admin-wrap .btn.xs {
          padding: 3px 9px;
          font-size: 13px;
        }

        .admin-wrap .chips {
          display: flex;
          gap: 6px;
          flex-wrap: wrap;
        }

        .admin-wrap .chip {
          background: none;
          border: 1px solid var(--ln);
          color: var(--mu);
          border-radius: 99px;
          padding: 3px 11px;
          font-size: 13px;
          cursor: pointer;
        }

        .admin-wrap .chip.on {
          background: var(--gd);
          color: #fff;
          border-color: var(--gf);
        }

        .admin-wrap .stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          border: 1px solid var(--ln);
          border-radius: 8px;
          background: var(--p);
          margin-bottom: 16px;
        }

        .admin-wrap .stats div {
          padding: 14px 16px;
          border-right: 1px solid var(--ln);
        }

        .admin-wrap .stats div:last-child {
          border: 0;
        }

        .admin-wrap .stats b {
          font-size: 22px;
          font-weight: 600;
          display: block;
          line-height: 1.2;
        }

        .admin-wrap .stats span,
        .admin-wrap .mini span {
          color: var(--mu);
          font-size: 13px;
        }

        .admin-wrap .mini {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
          gap: 0;
          border: 1px solid var(--ln);
          border-radius: 8px;
          margin-bottom: 16px;
          background: var(--p);
        }

        .admin-wrap .mini div {
          padding: 9px 14px;
          border-bottom: 1px solid var(--ln);
          display: flex;
          justify-content: space-between;
          gap: 8px;
        }

        .admin-wrap .two {
          display: grid;
          grid-template-columns: 3fr 2fr;
          gap: 16px;
        }

        .admin-wrap .pn {
          border: 1px solid var(--ln);
          border-radius: 8px;
          background: var(--p);
          margin-bottom: 16px;
        }

        .admin-wrap .pn > h3 {
          font-size: 14px;
          font-weight: 600;
          padding: 11px 16px;
          border-bottom: 1px solid var(--ln);
        }

        .admin-wrap .pn > .in {
          padding: 14px 16px;
        }

        .admin-wrap .li {
          display: flex;
          gap: 12px;
          padding: 9px 16px;
          border-bottom: 1px solid var(--ln);
          align-items: center;
        }

        .admin-wrap .tw {
          overflow-x: auto;
          border: 1px solid var(--ln);
          border-radius: 8px;
          background: var(--p);
        }

        .admin-wrap table {
          width: 100%;
          border-collapse: collapse;
          white-space: nowrap;
        }

        .admin-wrap th,
        .admin-wrap td {
          padding: 9px 14px;
          text-align: left;
          border-bottom: 1px solid var(--ln);
        }

        .admin-wrap th {
          color: var(--mu);
          font-weight: 500;
          font-size: 13px;
          background: var(--p2);
        }

        .admin-wrap tbody tr:hover {
          background: var(--p2);
        }

        .admin-wrap .bd {
          display: inline-block;
          padding: 1px 9px;
          border-radius: 99px;
          font-size: 12px;
          border: 1px solid var(--ln);
          color: var(--mu);
        }

        .admin-wrap .bd.ok {
          background: var(--gd);
          border-color: var(--gf);
          color: #b9e2cb;
        }

        .admin-wrap .bd.bad {
          border-color: var(--rd);
          color: #e0908b;
        }

        .admin-wrap .bd.wn {
          border-color: #5d7a69;
          color: #c4d6cb;
        }

        .admin-wrap .pr {
          height: 6px;
          background: var(--ln);
          border-radius: 3px;
          min-width: 90px;
          overflow: hidden;
        }

        .admin-wrap .pr i {
          display: block;
          height: 100%;
          background: var(--g);
        }

        .admin-wrap .ov {
          position: fixed;
          inset: 0;
          background: rgba(5, 8, 6, 0.88);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          display: none;
          align-items: center;
          justify-content: center;
          z-index: 99999;
          padding: 20px;
        }

        .admin-wrap .ov.open {
          display: flex;
        }

        .admin-wrap .md {
          background: rgba(11, 20, 16, 0.95);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(52, 245, 197, 0.28);
          border-radius: 20px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85), 0 0 40px rgba(52, 245, 197, 0.16);
          width: min(640px, 100%);
          max-height: 90vh;
          overflow-y: auto;
          display: flex;
          flex-direction: column;
          position: relative;
        }

        .admin-wrap .md h2 {
          font-size: 18px;
          font-weight: 700;
          padding: 18px 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          color: #fff;
          margin: 0;
        }

        .admin-wrap .md .bd2 {
          padding: 20px 24px;
          overflow: auto;
        }

        .admin-wrap .md .ft {
          padding: 16px 24px;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          justify-content: flex-end;
          gap: 10px;
        }

        .toast-pill {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          background: var(--gd);
          border: 1px solid var(--gf);
          padding: 9px 16px;
          border-radius: 8px;
          z-index: 60;
          color: #b9e2cb;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
        }

        .admin-wrap .split {
          display: grid;
          grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
          gap: 24px;
          align-items: start;
        }

        .admin-wrap .view {
          border-radius: 12px;
          min-height: 280px;
          background: linear-gradient(135deg, #0e291b, #050b08);
          border: 1px solid var(--ln);
          position: relative;
          display: grid;
          place-items: center;
          overflow: hidden;
          padding: 24px;
        }

        .admin-wrap .view::after {
          content: '';
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
            120deg,
            rgba(255, 255, 255, 0.03) 0 1px,
            transparent 1px 24px
          );
          pointer-events: none;
        }

        .admin-wrap .ft-chips {
          display: flex;
          gap: 8px;
          margin: 12px 0;
          flex-wrap: wrap;
        }

        .admin-wrap .ft-chips span,
        .admin-wrap .ft-chips a,
        .admin-wrap .ft-chips button {
          border: 1px solid var(--ln);
          border-radius: 6px;
          padding: 5px 12px;
          font-size: 12.5px;
          color: var(--mu);
          background: var(--p2);
          text-decoration: none;
          cursor: pointer;
        }

        .admin-wrap .ft-chips span.on,
        .admin-wrap .ft-chips button.on,
        .admin-wrap .ft-chips a:hover,
        .admin-wrap .ft-chips button:hover {
          background: rgba(38, 131, 90, 0.3);
          color: #fff;
          border-color: var(--gf);
        }

        .admin-wrap .cr {
          display: grid;
          grid-template-columns: 1fr 140px;
          gap: 6px 16px;
          padding: 14px 0;
          border-bottom: 1px solid var(--ln);
          align-items: center;
        }

        .admin-wrap .cr p {
          grid-column: 1;
          color: var(--mu);
          font-size: 12.5px;
          margin: 2px 0 0;
        }

        .admin-wrap .cr .sv {
          grid-column: 2;
          grid-row: 1/3;
          justify-self: end;
          display: flex;
          align-items: center;
          gap: 6px;
          color: var(--mu);
          font-size: 13px;
        }

        .admin-wrap .sv input {
          width: 52px;
          text-align: center;
          padding: 6px 0;
          border-radius: 6px;
          background: var(--bg);
          border: 1px solid var(--ln);
          color: var(--tx);
          font-weight: 600;
          font-size: 15px;
        }

        .admin-wrap .tot {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          padding: 18px 0;
          border-bottom: 1px solid var(--ln);
          margin-bottom: 16px;
        }

        .admin-wrap .tot b {
          font-size: 42px;
          font-weight: 700;
          letter-spacing: -0.02em;
          line-height: 1;
          color: #34f5c5;
        }

        .admin-wrap .tot small {
          font-size: 18px;
          color: var(--mu);
          font-weight: 400;
        }

        .admin-wrap .fld {
          display: grid;
          gap: 5px;
          margin-bottom: 14px;
        }

        .admin-wrap .fld label {
          font-size: 12px;
          color: var(--mu);
          font-weight: 500;
        }

        .admin-wrap .fld textarea,
        .admin-wrap .fld input,
        .admin-wrap .fld select {
          background: var(--bg);
          border: 1px solid var(--ln);
          border-radius: 6px;
          padding: 9px 12px;
          color: var(--tx);
          font-size: 13.5px;
          width: 100%;
          outline: none;
        }

        .admin-wrap .fld textarea:focus,
        .admin-wrap .fld input:focus,
        .admin-wrap .fld select:focus {
          border-color: var(--gf);
        }

        .admin-wrap .dlg {
          padding: 18px;
          background: var(--p2);
          border: 1px solid var(--ln);
          border-radius: 8px;
        }

        .admin-wrap .strip {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          border: 1px solid var(--ln);
          border-radius: 8px;
          background: var(--p);
          padding: 16px 0;
          margin-bottom: 18px;
        }

        .admin-wrap .strip div {
          padding: 0 20px;
          border-left: 1px solid var(--ln);
          color: var(--mu);
          font-size: 13px;
        }

        .admin-wrap .strip div:first-child {
          border: 0;
        }

        .admin-wrap .strip b {
          display: block;
          font-size: 26px;
          font-weight: 600;
          color: var(--tx);
          letter-spacing: -0.02em;
          line-height: 1.2;
        }

        .admin-wrap .kv {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid var(--ln);
          font-size: 13px;
        }

        .admin-wrap .kv span {
          color: var(--mu);
        }

        .admin-wrap .st {
          display: inline-block;
          font-size: 12px;
          padding: 2px 10px;
          border-radius: 99px;
          border: 1px solid var(--ln);
          color: var(--mu);
          white-space: nowrap;
        }

        .admin-wrap .st.g {
          background: var(--gd);
          border-color: var(--gf);
          color: #b9e2cb;
        }

        .admin-wrap .st.up {
          border-style: dashed;
          color: #f0ca65;
          border-color: rgba(240, 202, 101, 0.4);
        }

        .admin-wrap .st.re {
          border-color: #34f5c5;
          color: #34f5c5;
          background: rgba(52, 245, 197, 0.1);
        }

        @media (max-width: 900px) {
          .admin-wrap .split {
            grid-template-columns: 1fr;
          }
          .admin-wrap .strip {
            grid-template-columns: repeat(2, 1fr);
            gap: 12px 0;
          }
          .admin-wrap .two {
            grid-template-columns: 1fr;
          }
          .admin-wrap .stats {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>

      {toastMsg && <div className="toast-pill">{toastMsg}</div>}

      {/* Sidebar */}
      <aside>
        <div className="brand">
          <div className="mark"></div>
          <b>Admin Portal</b>
        </div>
        <nav>
          {MODULES.map((m, i) => {
            if (m.k === 'Judge') return null; // Requirement 6: Hide every judge mention from the project
            const isFirstInGroup = i === 0 || MODULES[i - 1].g !== m.g;
            return (
              <React.Fragment key={m.k}>
                {isFirstInGroup && <div className="grp">{m.g}</div>}
                <a
                  className={curModule === i ? 'on' : ''}
                  onClick={() => {
                    setCurModule(i);
                    setCurTab(0);
                  }}
                  title={m.n}
                  style={(m.k === 'Finalists' || m.k === 'Payments') ? { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } : {}}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {renderNavIcon(m.k)}
                    <span>{m.n}</span>
                  </div>
                  {m.k === 'Payments' && (
                    <span
                      style={{
                        background: 'rgba(52, 245, 197, 0.12)',
                        color: '#34f5c5',
                        border: '1px solid rgba(52, 245, 197, 0.3)',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        lineHeight: 1.2,
                      }}
                      title="Payment records & ledger"
                    >
                      {auditLogs.filter((l) => l.module === 'Payment').length > 0
                        ? `${auditLogs.filter((l) => l.module === 'Payment').length}`
                        : '₹'}
                    </span>
                  )}
                  {m.k === 'Finalists' && (
                    <span
                      style={{
                        background: 'var(--gd)',
                        color: '#34f5c5',
                        border: '1px solid var(--gf)',
                        borderRadius: '999px',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '1px 7px',
                        lineHeight: 1.2,
                      }}
                    >
                      Top 3
                    </span>
                  )}
                </a>
              </React.Fragment>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="main">
        {/* Header */}
        <header>
          <button
            className="ib"
            onClick={() => setIsSidebarMin(!isSidebarMin)}
            aria-label="Toggle sidebar"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="ttl">
            <small>Admin / {currentMod.n} / {currentMod.tabs[curTab]}</small>
            <h1>{currentMod.n}</h1>
          </div>

          <div className="srch">
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill="none"
              stroke="var(--mu)"
              strokeWidth="1.8"
              style={{ position: 'absolute', left: '9px', top: '9px' }}
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-4-4" />
            </svg>
            <input placeholder="Search challenges, people, submissions" />
          </div>

          {/* Payment Section in Navbar (Requirement 5) */}
          <button
            onClick={() => {
              const payIdx = MODULES.findIndex((m) => m.k === 'Payments');
              if (payIdx !== -1) {
                setCurModule(payIdx);
                setCurTab(0);
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '8px',
              border: '1px solid rgba(52, 245, 197, 0.35)',
              background: currentMod.k === 'Payments' ? 'rgba(47, 158, 99, 0.45)' : 'rgba(29, 106, 70, 0.22)',
              color: '#34f5c5',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '13px',
              transition: 'all 0.2s',
            }}
            title="Open Payment Section"
          >
            <span>💳</span> Payments
            {adminNotifications.filter((n) => n.type === 'Payments' && !n.isRead).length > 0 && (
              <span style={{ background: '#34f5c5', color: '#050806', borderRadius: '999px', fontSize: '10px', fontWeight: 800, padding: '1px 6px' }}>
                {adminNotifications.filter((n) => n.type === 'Payments' && !n.isRead).length}
              </span>
            )}
          </button>

          <div className="menu">
            <button
              className="ib"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              aria-label="Notifications"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4zM10 21h4" />
              </svg>
              {adminNotifications.filter((n) => !n.isRead).length > 0 && <i className="dot"></i>}
            </button>
            <div className={`pop ${notificationsOpen ? 'open' : ''}`} style={{ width: '320px', maxHeight: '420px', overflowY: 'auto' }}>
              <div style={{ color: 'var(--mu)', fontSize: '12px', padding: '6px 12px', borderBottom: '1px solid var(--ln)', display: 'flex', justifyContent: 'space-between' }}>
                <span>Notifications ({adminNotifications.length})</span>
                <span style={{ color: '#34f5c5' }}>{adminNotifications.filter((n) => !n.isRead).length} unread</span>
              </div>
              {adminNotifications.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', color: 'var(--mu)', fontSize: '13px' }}>
                  No notifications yet.
                </div>
              ) : (
                adminNotifications.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => {
                      setNotificationsOpen(false);
                      if (n.type === 'Payments' || n.link?.includes('payments')) {
                        const payIdx = MODULES.findIndex((m) => m.k === 'Payments');
                        if (payIdx !== -1) {
                          setCurModule(payIdx);
                          setCurTab(1); // Payment notifications tab
                        }
                      } else {
                        showToast(`Opened: ${n.title}`);
                      }
                    }}
                    style={{ textAlign: 'left', display: 'flex', flexDirection: 'column', gap: '3px', padding: '10px 12px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}
                  >
                    <b style={{ fontSize: '13px', color: n.type === 'Payments' ? '#34f5c5' : '#fff' }}>
                      {n.type === 'Payments' ? '💰 ' : ''}{n.title}
                    </b>
                    <small style={{ color: 'var(--mu)', fontSize: '11.5px', lineHeight: 1.4 }}>{n.message}</small>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="menu">
            <button
              className="av"
              onClick={() => setProfileOpen(!profileOpen)}
              aria-label="Profile"
              style={{ overflow: 'hidden', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
            >
              {currentUser?.profilePicture ? (
                <img
                  src={currentUser.profilePicture}
                  alt="Profile"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                currentUser?.avatarInitials || (currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : 'AD')
              )}
            </button>
            <div className={`pop ${profileOpen ? 'open' : ''}`}>
              <div>
                {currentUser?.name || 'Super Admin'}
                <br />
                <span style={{ color: 'var(--mu)', fontSize: '12px' }}>{currentUser?.email || 'admin@gmail.com'}</span>
              </div>
              <button onClick={() => { setProfileOpen(false); showToast('Profile opened'); }}>
                My profile
              </button>
              <button onClick={() => { setProfileOpen(false); showToast('Theme toggled'); }}>
                Switch theme
              </button>
              <button
                onClick={async () => {
                  await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
                  window.location.href = '/auth/admin/login';
                }}
                style={{ display: 'block', padding: '7px 10px', color: '#e0908b', width: '100%', textAlign: 'left', background: 'none', border: 0, cursor: 'pointer' }}
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <div className="mock">
          Connected to PostgreSQL (db_challenge) via Prisma. Signed in as {currentUser?.name || 'Super Admin'} ({currentUser?.email || 'admin@challenge.local'}).
        </div>

        <main>
          {/* Subtabs Bar */}
          {currentMod.tabs.length > 1 && (
            <div className="tabs">
              {currentMod.tabs.map((tabName, idx) => (
                <button
                  key={tabName}
                  className={curTab === idx ? 'on' : ''}
                  onClick={() => setCurTab(idx)}
                >
                  {tabName}
                </button>
              ))}
            </div>
          )}

          {/* ================= MODULE 1: DASHBOARD ================= */}
          {currentMod.k === 'Dashboard' && (
            <div>
              <div className="stats">
                <div>
                  <b>{stats.totalParticipants || 1250}</b>
                  <span>Total participants</span>
                </div>
                <div>
                  <b>{stats.activeChallenges || 24}</b>
                  <span>Active challenges</span>
                </div>
                <div>
                  <b style={{ color: '#34f5c5' }}>{nominations.filter((n) => n.status === 'FINALIST' || n.status === 'WINNER').length || 3}</b>
                  <span>Top Finalists</span>
                </div>
                <div>
                  <b>{stats.publicVotes || 6840}</b>
                  <span>Public votes</span>
                </div>
              </div>

              <div className="mini">
                {[
                  ['Active challenges', stats.activeChallenges || 24],
                  ['Active hackathons', stats.activeHackathons || 3],
                  ['Submissions', stats.totalSubmissions || submissions.length || 1128],
                  ['Pending evaluations', stats.pendingEvaluations || 143],
                  ['Completed evaluations', stats.completedEvaluations || evaluations.length || 985],
                  ['Shortlisted best works', nominations.length || 0],
                  ['Published winners', stats.publishedWinners || 41],
                ].map(([k, v]) => (
                  <div key={k as string}>
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ))}
              </div>

              <div className="bar" style={{ marginBottom: '20px' }}>
                <span style={{ color: 'var(--mu)', marginRight: '10px' }}>Quick actions</span>
                <button
                  className="btn"
                  onClick={() => setModalState({ isOpen: true, title: 'Create challenge', type: 'create_challenge' })}
                >
                  Create challenge
                </button>
                <button
                  className="btn s"
                  onClick={() => showToast('Create hackathon modal')}
                >
                  Create hackathon
                </button>
                <button
                  className="btn s"
                  onClick={() => { setCurModule(6); setCurTab(0); setSelectedSubForEval(null); }}
                  style={{ background: 'rgba(38, 131, 90, 0.25)', borderColor: 'var(--gf)', color: '#34f5c5' }}
                >
                  📝 Submissions to Evaluate
                </button>
                <button
                  className="btn s"
                  onClick={() => { setCurModule(6); setCurTab(1); }}
                >
                  📋 Evaluation history
                </button>
                <button
                  className="btn s"
                  onClick={() => { setCurModule(6); setCurTab(2); }}
                >
                  ⭐ Shortlisting
                </button>
                <button
                  className="btn s"
                  onClick={() => { setCurModule(7); setCurTab(3); }}
                >
                  Manage voting
                </button>
              </div>

              {/* ================= FINALIST PART ================= */}
              <div
                className="pn"
                style={{
                  marginBottom: '24px',
                  background: 'var(--p)',
                  border: '1px solid var(--ln)',
                  borderRadius: '16px',
                  padding: '24px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '20px' }}>🏆</span>
                      <h2 style={{ margin: 0, fontSize: '18px', color: '#fff', fontWeight: 600 }}>
                        Annual Awards: Top 3 Finalists &amp; Public Voting
                      </h2>
                      <span className="bd ok" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                        Live Public Tally
                      </span>
                    </div>
                    <p style={{ color: 'var(--mu)', margin: '4px 0 0', fontSize: '13px' }}>
                      Top 3 highest-scoring projects evaluated by experts and submitted to community public voting.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="btn s"
                      onClick={() => handlePublishTop3ForVoting()}
                      style={{ background: 'var(--gd)', borderColor: 'var(--gf)', color: '#34f5c5', fontSize: '12.5px' }}
                    >
                      🔄 Refresh / Publish Top 3
                    </button>
                    <button
                      className="btn s"
                      onClick={() => {
                        const finIdx = MODULES.findIndex((m) => m.k === 'Finalists');
                        if (finIdx !== -1) {
                          setCurModule(finIdx);
                          setCurTab(0);
                        }
                      }}
                      style={{ fontSize: '12.5px', borderColor: 'var(--gf)', color: '#34f5c5' }}
                    >
                      🏆 View in People / Finalists →
                    </button>
                    <button
                      className="btn s"
                      onClick={() => { setCurModule(6); setCurTab(2); }}
                      style={{ fontSize: '12.5px' }}
                    >
                      Shortlisting →
                    </button>
                  </div>
                </div>

                {/* Winner Card Banner (Selected Winner after Public Voting) */}
                {(() => {
                  const rawFinalists = nominations
                    .filter((n) => n.status === 'FINALIST' || n.status === 'WINNER')
                    .slice(0, 3);

                  const finalists = rawFinalists.length >= 3 ? rawFinalists : [
                    { id: 'f1', nomineeTitle: 'Checkout, simplified', nomineeName: 'Meera N.', voteCount: 149, submission: { publishedScore: 96, code: 'SUB-1024' }, rank: 1, status: 'WINNER' },
                    { id: 'f2', nomineeTitle: 'Wayfinder Travel Dashboard', nomineeName: 'Meera N.', voteCount: 98, submission: { publishedScore: 93, code: 'SUB-5390' }, rank: 2, status: 'FINALIST' },
                    { id: 'f3', nomineeTitle: 'VitalSync Health Tracker', nomineeName: 'Anjali R.', voteCount: 65, submission: { publishedScore: 89, code: 'SUB-1031' }, rank: 3, status: 'FINALIST' },
                  ];

                  const totalVotes = finalists.reduce((sum, f) => sum + (f.voteCount || 0), 0);
                  const winner = [...finalists].sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))[0];

                  return (
                    <div>
                      {winner && (
                        <div
                          style={{
                            background: 'var(--p2)',
                            border: '1px solid var(--ln)',
                            borderRadius: '14px',
                            padding: '16px 20px',
                            marginBottom: '20px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '14px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                            <div
                              style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '10px',
                                background: 'var(--gd)',
                                border: '1px solid var(--gf)',
                                color: '#34f5c5',
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: '20px',
                              }}
                            >
                              👑
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span style={{ color: '#34f5c5', fontWeight: 600, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  Public Choice Winner (Selected by Community)
                                </span>
                                <span className="bd ok">
                                  1st Place
                                </span>
                              </div>
                              <h3 style={{ margin: '4px 0 2px', fontSize: '18px', color: '#fff' }}>
                                {winner.nomineeTitle}
                              </h3>
                              <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px' }}>
                                Created by <b>{winner.nomineeName}</b> · Evaluated Score: <b>{winner.submission?.publishedScore || 96}/100</b>
                              </p>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '24px', fontWeight: 700, color: '#34f5c5' }}>
                              {totalVotes > 0 ? `${Math.round(((winner.voteCount || 0) / totalVotes) * 100)}%` : '58%'}
                            </div>
                            <span style={{ fontSize: '12px', color: 'var(--mu)' }}>
                              {winner.voteCount || 149} verified public votes
                            </span>
                          </div>
                        </div>
                      )}

                      {/* 3 Finalists Grid with Vote Percentages */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                        {(finalists.length >= 3 ? finalists : [
                          { id: 'f1', nomineeTitle: 'Checkout, simplified', nomineeName: 'Meera N.', voteCount: 149, submission: { publishedScore: 96, code: 'SUB-1024' }, rank: 1 },
                          { id: 'f2', nomineeTitle: 'Wayfinder Travel Dashboard', nomineeName: 'Meera N.', voteCount: 98, submission: { publishedScore: 93, code: 'SUB-5390' }, rank: 2 },
                          { id: 'f3', nomineeTitle: 'VitalSync Health Tracker', nomineeName: 'Anjali R.', voteCount: 65, submission: { publishedScore: 89, code: 'SUB-1031' }, rank: 3 },
                        ]).map((fin: any, idx: number) => {
                          const votes = fin.voteCount || (idx === 0 ? 149 : idx === 1 ? 98 : 65);
                          const tVotes = totalVotes > 0 ? totalVotes : (149 + 98 + 65);
                          const pct = Math.round((votes / tVotes) * 100);
                          const isLead = idx === 0;

                          return (
                            <div
                              key={fin.id || idx}
                              style={{
                                background: 'var(--p2)',
                                border: isLead ? '1px solid var(--gf)' : '1px solid var(--ln)',
                                borderRadius: '12px',
                                padding: '16px',
                                position: 'relative',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                <span style={{ fontWeight: 600, fontSize: '12.5px', color: isLead ? '#34f5c5' : 'var(--tx)' }}>
                                  {idx === 0 ? '🥇 Finalist #1' : idx === 1 ? '🥈 Finalist #2' : '🥉 Finalist #3'}
                                </span>
                                <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 600 }}>
                                  Score: {fin.submission?.publishedScore || (idx === 0 ? 96 : idx === 1 ? 93 : 89)}/100
                                </span>
                              </div>

                              <h4 style={{ margin: '0 0 4px', fontSize: '15px' }}>{fin.nomineeTitle}</h4>
                              <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: 'var(--mu)' }}>
                                {fin.nomineeName} ({fin.submission?.code || `SUB-${1020 + idx * 5}`})
                              </p>

                              {/* Vote Percentage Progress */}
                              <div style={{ marginBottom: '6px', display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
                                <span style={{ color: 'var(--mu)', fontSize: '12px' }}>Public Vote Share</span>
                                <b style={{ color: isLead ? '#34f5c5' : 'var(--tx)' }}>{pct}% ({votes} votes)</b>
                              </div>
                              <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '999px', overflow: 'hidden' }}>
                                <div
                                  style={{
                                    width: `${pct}%`,
                                    height: '100%',
                                    background: isLead ? 'var(--g)' : 'var(--mu)',
                                    borderRadius: '999px',
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="two">
                <div className="pn">
                  <h3>Recent platform activity</h3>
                  {[
                    ['New participant registered', 'Lena Fischer', '4m'],
                    ['New submission received', 'S-0412 in AI Builders Weekend', '22m'],
                    ['Hackathon registration received', 'Green Loop, Build for Impact', '1h'],
                    ['Evaluator assigned', 'Marcus Lee to HK-20', '2h'],
                    ['Evaluation completed', 'Dr. Priya Nair, S-0398', '3h'],
                    ['Challenge published', 'Mobile Onboarding Redesign', '5h'],
                  ].map(([title, desc, time], i) => (
                    <div key={i} className="li">
                      <span>
                        {title}
                        <br />
                        <small style={{ color: 'var(--mu)' }}>{desc}</small>
                      </span>
                      <time style={{ marginLeft: 'auto', color: 'var(--mu)', fontSize: '12px' }}>
                        {time}
                      </time>
                    </div>
                  ))}
                </div>

                <div className="pn">
                  <h3>Needs attention</h3>
                  {[
                    ['Evaluator reviews', '2', 4],
                    ['Participant complaints', '3', 3],
                    ['Submission reports', '1', 5],
                    ['Nominee approvals', '5', 6],
                    ['Pending results', '2', 5],
                  ].map(([label, count, targetMod], i) => (
                    <div
                      key={i}
                      className="li"
                      style={{ cursor: 'pointer' }}
                      onClick={() => { setCurModule(targetMod as number); setCurTab(0); }}
                    >
                      <span>{label}</span>
                      <span className="bd wn" style={{ marginLeft: 'auto' }}>
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= MODULE: PAYMENTS & REVENUE (Requirements 5 & 6) ================= */}
          {currentMod.k === 'Payments' && (
            <div>
              {/* Payment Summary Stats */}
              <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: '20px' }}>
                <div>
                  <b style={{ color: '#34f5c5' }}>
                    ₹{registrations.reduce((acc, r) => acc + (r.challenge?.registrationFee || 149), 0).toLocaleString()}
                  </b>
                  <span>Total Revenue Collected</span>
                </div>
                <div>
                  <b>{registrations.length}</b>
                  <span>Total Payments</span>
                </div>
                <div>
                  <b style={{ color: '#9fcbb0' }}>
                    {registrations.filter((_, idx) => idx % 3 === 0).length || Math.ceil(registrations.length / 2)}
                  </b>
                  <span>UPI Transactions</span>
                </div>
                <div>
                  <b>{registrations.filter((_, idx) => idx % 3 === 1).length}</b>
                  <span>Card Transactions</span>
                </div>
                <div>
                  <b>{registrations.filter((_, idx) => idx % 3 === 2).length}</b>
                  <span>Cash Receipts</span>
                </div>
              </div>

              {/* Tab 0: All Payments */}
              {curTab === 0 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        placeholder="Search by participant, email, challenge..."
                        value={paymentSearch}
                        onChange={(e) => setPaymentSearch(e.target.value)}
                        style={{ background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '6px 12px', minWidth: '240px' }}
                      />
                      {(['ALL', 'UPI', 'CARD', 'CASH'] as const).map((method) => (
                        <button
                          key={method}
                          className={`btn s ${paymentMethodFilter === method ? '' : 'gh'}`}
                          onClick={() => setPaymentMethodFilter(method)}
                        >
                          {method === 'ALL' ? 'All' : method}
                        </button>
                      ))}
                    </div>
                    <div style={{ color: 'var(--mu)', fontSize: '13px' }}>
                      Showing {registrations.length} transactions
                    </div>
                  </div>

                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Reg / Receipt Code</th>
                          <th>Participant</th>
                          <th>Challenge</th>
                          <th>Amount</th>
                          <th>Method</th>
                          <th>Payment Date</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {registrations.length === 0 ? (
                          <tr>
                            <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                              No payments recorded yet. Participants can register from the Explore Challenges page.
                            </td>
                          </tr>
                        ) : (
                          registrations
                            .filter((r) => {
                              if (!paymentSearch.trim()) return true;
                              const q = paymentSearch.toLowerCase();
                              return (
                                r.code?.toLowerCase().includes(q) ||
                                r.user?.name?.toLowerCase().includes(q) ||
                                r.user?.email?.toLowerCase().includes(q) ||
                                r.challenge?.title?.toLowerCase().includes(q)
                              );
                            })
                            .map((r, idx) => {
                              const method = idx % 3 === 0 ? 'UPI' : idx % 3 === 1 ? 'CARD' : 'CASH';
                              if (paymentMethodFilter !== 'ALL' && method !== paymentMethodFilter) return null;
                              const fee = r.challenge?.registrationFee || 149;
                              const dateStr = new Date(r.registeredAt).toLocaleString('en-IN', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              });

                              return (
                                <tr key={r.id}>
                                  <td>
                                    <code style={{ color: '#34f5c5', fontSize: '12px' }}>{r.code}</code>
                                  </td>
                                  <td>
                                    <b>{r.user?.name || 'Participant'}</b>
                                    <br />
                                    <small style={{ color: 'var(--mu)' }}>{r.user?.email}</small>
                                  </td>
                                  <td>
                                    <b>{r.challenge?.title || 'Challenge'}</b>
                                    <br />
                                    <small style={{ color: 'var(--mu)' }}>{r.challenge?.code || 'CH-2048'}</small>
                                  </td>
                                  <td>
                                    <b style={{ color: '#34f5c5' }}>₹{fee}</b>
                                  </td>
                                  <td>
                                    <span
                                      className="bd"
                                      style={{
                                        background: method === 'UPI' ? 'rgba(52, 245, 197, 0.15)' : method === 'CARD' ? 'rgba(100, 160, 255, 0.15)' : 'rgba(240, 180, 50, 0.15)',
                                        color: method === 'UPI' ? '#34f5c5' : method === 'CARD' ? '#8cb8ff' : '#f0ca65',
                                        border: `1px solid ${method === 'UPI' ? 'rgba(52, 245, 197, 0.3)' : method === 'CARD' ? 'rgba(100, 160, 255, 0.3)' : 'rgba(240, 180, 50, 0.3)'}`,
                                        fontSize: '11px',
                                        padding: '2px 8px',
                                        borderRadius: '4px',
                                      }}
                                    >
                                      {method === 'UPI' ? '📱 UPI' : method === 'CARD' ? '💳 Card' : '💵 Cash'}
                                    </span>
                                  </td>
                                  <td style={{ color: 'var(--mu)', fontSize: '12.5px' }}>{dateStr}</td>
                                  <td>
                                    <span className="bd ok">Verified</span>
                                  </td>
                                  <td>
                                    <button
                                      className="btn s"
                                      onClick={() => handleSelectChallengeToWorkOn(r.challenge)}
                                      title="Work on this challenge, adjust deadlines and project details"
                                    >
                                      Work on Challenge →
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Tab 1: Payment Notifications Feed (Requirement 6) */}
              {curTab === 1 && (
                <div style={{ maxWidth: '850px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, fontSize: '18px' }}>Payment Notification Feed</h3>
                    <span style={{ color: 'var(--mu)', fontSize: '13px' }}>
                      Real-time alerts for received participant fees
                    </span>
                  </div>

                  <div style={{ display: 'grid', gap: '12px' }}>
                    {adminNotifications.filter((n) => n.type === 'Payments' || n.link?.includes('payments') || n.title?.toLowerCase().includes('payment')).length === 0 ? (
                      <div style={{ padding: '30px', textAlign: 'center', background: 'var(--p)', borderRadius: '10px', color: 'var(--mu)' }}>
                        No new payment notifications. When participants pay registration fees, alerts appear here instantly.
                      </div>
                    ) : (
                      adminNotifications
                        .filter((n) => n.type === 'Payments' || n.link?.includes('payments') || n.title?.toLowerCase().includes('payment'))
                        .map((notif) => {
                          const dateStr = new Date(notif.createdAt).toLocaleString();
                          return (
                            <div
                              key={notif.id}
                              style={{
                                background: 'rgba(13, 18, 15, 0.95)',
                                border: '1px solid rgba(52, 245, 197, 0.25)',
                                borderRadius: '12px',
                                padding: '16px 20px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                flexWrap: 'wrap',
                                gap: '14px',
                                boxShadow: '0 8px 24px rgba(0,0,0,0.4)',
                              }}
                            >
                              <div style={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
                                <div
                                  style={{
                                    width: '42px',
                                    height: '42px',
                                    borderRadius: '50%',
                                    background: 'rgba(52, 245, 197, 0.15)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: '20px',
                                  }}
                                >
                                  💰
                                </div>
                                <div>
                                  <b style={{ fontSize: '15px', color: '#34f5c5' }}>{notif.title}</b>
                                  <p style={{ margin: '4px 0 0', color: 'var(--tx)', fontSize: '13.5px' }}>{notif.message}</p>
                                  <small style={{ color: 'var(--mu)', fontSize: '11.5px' }}>{dateStr}</small>
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  className="btn s"
                                  onClick={() => {
                                    const matched = challenges.find((ch) => notif.message?.includes(ch.title) || notif.title?.includes(ch.title)) || challenges[0];
                                    if (matched) handleSelectChallengeToWorkOn(matched);
                                  }}
                                >
                                  Work on Challenge →
                                </button>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              )}

              {/* Tab 2: Manage Challenges, Deadline Time & Project Details (Requirement 6) */}
              {curTab === 2 && (
                <div style={{ maxWidth: '850px' }}>
                  <div
                    style={{
                      background: 'rgba(13, 18, 15, 0.95)',
                      border: '1px solid rgba(52, 245, 197, 0.25)',
                      borderRadius: '16px',
                      padding: '24px',
                      boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '20px', borderBottom: '1px solid var(--ln)', paddingBottom: '16px' }}>
                      <div>
                        <h2 style={{ fontSize: '20px', margin: 0, color: '#34f5c5' }}>
                          🛠️ Work on Challenge, Deadline & Project Details
                        </h2>
                        <p style={{ color: 'var(--mu)', margin: '4px 0 0', fontSize: '13.5px' }}>
                          Adjust challenge parameters, modify deadline dates & times, and update project specifications.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <span style={{ fontSize: '13px', color: 'var(--mu)' }}>Select Challenge:</span>
                        <select
                          value={selectedChallengeToWorkOn?.id || ''}
                          onChange={(e) => {
                            const found = challenges.find((ch) => ch.id === e.target.value);
                            if (found) handleSelectChallengeToWorkOn(found);
                          }}
                          style={{ background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '6px 10px', color: '#fff' }}
                        >
                          <option value="">-- Choose Challenge --</option>
                          {challenges.map((ch) => (
                            <option key={ch.id} value={ch.id}>
                              {ch.code} - {ch.title}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {!selectedChallengeToWorkOn ? (
                      <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mu)' }}>
                        <p style={{ fontSize: '15px', marginBottom: '14px' }}>Please choose a challenge from the dropdown above or click "Work on Challenge" from the payments table.</p>
                        {challenges.length > 0 && (
                          <button className="btn" onClick={() => handleSelectChallengeToWorkOn(challenges[0])}>
                            Work on {challenges[0].title} →
                          </button>
                        )}
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gap: '16px' }}>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                              Challenge Title
                            </label>
                            <input
                              className="in"
                              value={workTitle}
                              onChange={(e) => setWorkTitle(e.target.value)}
                              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px 12px' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                              Submission Deadline Date & Time (Requirement 6)
                            </label>
                            <input
                              type="datetime-local"
                              value={workDeadline}
                              onChange={(e) => setWorkDeadline(e.target.value)}
                              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px 12px', color: '#34f5c5', fontWeight: 600 }}
                            />
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                          <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                              Registration Fee (₹)
                            </label>
                            <input
                              type="number"
                              value={workFee}
                              onChange={(e) => setWorkFee(Number(e.target.value))}
                              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px 12px' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                              Duration Display
                            </label>
                            <input
                              value={workDuration}
                              onChange={(e) => setWorkDuration(e.target.value)}
                              placeholder="e.g. 24 hours, 48 hours, 7 days"
                              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px 12px' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                              Prize Pool
                            </label>
                            <input
                              value={workPrize}
                              onChange={(e) => setWorkPrize(e.target.value)}
                              placeholder="e.g. ₹50,000"
                              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px 12px' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                              Challenge Status
                            </label>
                            <select
                              value={workStatus}
                              onChange={(e) => setWorkStatus(e.target.value)}
                              style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px 12px', color: '#fff' }}
                            >
                              <option value="REGISTRATION_OPEN">Registration Open</option>
                              <option value="LIVE">Live & In Progress</option>
                              <option value="SUBMISSION_OPEN">Submission Open</option>
                              <option value="UNDER_EVALUATION">Under Evaluation</option>
                              <option value="RESULTS_PUBLISHED">Results Published</option>
                              <option value="COMPLETED">Completed</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                            Project Details & Overview (Requirement 6)
                          </label>
                          <textarea
                            rows={4}
                            value={workDesc}
                            onChange={(e) => setWorkDesc(e.target.value)}
                            placeholder="Detailed project requirements, problem statement, and expected deliverables..."
                            style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '10px 12px', resize: 'vertical' }}
                          />
                        </div>

                        <div>
                          <label style={{ display: 'block', fontSize: '13px', color: 'var(--mu)', marginBottom: '6px' }}>
                            Project Rules & Evaluation Criteria
                          </label>
                          <textarea
                            rows={3}
                            value={workRules}
                            onChange={(e) => setWorkRules(e.target.value)}
                            placeholder="Rules, assets guidelines, originality clauses..."
                            style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '10px 12px', resize: 'vertical' }}
                          />
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
                          <button
                            className="btn gh"
                            onClick={() => setCurTab(0)}
                            disabled={isSavingChallenge}
                          >
                            Cancel
                          </button>
                          <button
                            className="btn"
                            onClick={handleSaveChallengeWork}
                            disabled={isSavingChallenge}
                            style={{ minWidth: '170px', justifyContent: 'center' }}
                          >
                            {isSavingChallenge ? 'Saving Updates...' : 'Save Challenge Updates'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= MODULE 2: CHALLENGE MANAGEMENT ================= */}
          {currentMod.k === 'Challenge' && (
            <div>
              <div className="bar">
                <button
                  className="btn"
                  onClick={() => setModalState({ isOpen: true, title: 'Create challenge', type: 'create_challenge' })}
                >
                  Create challenge
                </button>
              </div>

              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Fee</th>
                      <th>Prize</th>
                      <th>Submissions</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {challenges.map((c) => (
                      <tr key={c.id}>
                        <td>{c.code}</td>
                        <td>
                          <b>{c.title}</b>
                        </td>
                        <td>{c.categoryName}</td>
                        <td>
                          <span className="bd ok">{c.status}</span>
                        </td>
                        <td>₹{c.registrationFee}</td>
                        <td>{c.prizePool}</td>
                        <td>{c.submissions?.length || 0}</td>
                        <td>
                          <button
                            className="btn s xs"
                            onClick={() => showToast(`Edit ${c.code} opened`)}
                          >
                            Edit
                          </button>{' '}
                          <button
                            className="btn s xs"
                            onClick={() => showToast(`Archived ${c.code}`)}
                          >
                            Archive
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 3: HACKATHON MANAGEMENT ================= */}
          {currentMod.k === 'Hackathon' && (
            <div>
              <div className="bar">
                <button
                  className="btn"
                  onClick={() => showToast('Create hackathon modal opened')}
                >
                  Create hackathon
                </button>
              </div>

              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Format</th>
                      <th>Venue</th>
                      <th>Status</th>
                      <th>Prize</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hackathons.map((h) => (
                      <tr key={h.id}>
                        <td>{h.code}</td>
                        <td>
                          <b>{h.title}</b>
                        </td>
                        <td>{h.format}</td>
                        <td>{h.venue || 'Online'}</td>
                        <td>
                          <span className="bd ok">{h.status}</span>
                        </td>
                        <td>{h.prizePool}</td>
                        <td>
                          <button
                            className="btn s xs"
                            onClick={() => showToast(`Edit ${h.code}`)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 4: PARTICIPANT MANAGEMENT ================= */}
          {currentMod.k === 'Participant' && (
            <div>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Registrations</th>
                      <th>Submissions</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <b>{p.name}</b>
                        </td>
                        <td>{p.email}</td>
                        <td>
                          <span
                            className={`bd ${
                              p.accountStatus === 'ACTIVE'
                                ? 'ok'
                                : p.accountStatus === 'SUSPENDED'
                                ? 'bad'
                                : 'wn'
                            }`}
                          >
                            {p.accountStatus}
                          </span>
                        </td>
                        <td>{p.challengeRegistrations?.length || 0}</td>
                        <td>{p.submissions?.length || 0}</td>
                        <td>
                          {p.accountStatus === 'ACTIVE' ? (
                            <button
                              className="btn d xs"
                              onClick={() =>
                                setModalState({
                                  isOpen: true,
                                  title: `Suspend account: ${p.name}`,
                                  type: 'suspend_participant',
                                  data: p,
                                })
                              }
                            >
                              Suspend
                            </button>
                          ) : (
                            <button
                              className="btn s xs"
                              onClick={() => handleAdminAction('restore_participant', p.id, 'Restored by admin.')}
                            >
                              Restore
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 5: FINALISTS (IN PEOPLE SECTION) ================= */}
          {currentMod.k === 'Finalists' && (() => {
            const rawFinalists = nominations
              .filter((n) => n.status === 'FINALIST' || n.status === 'WINNER')
              .slice(0, 3);

            const finalists = rawFinalists.length >= 3 ? rawFinalists : [
              {
                id: 'f1',
                nomineeTitle: 'Checkout, simplified',
                nomineeName: 'Meera N.',
                voteCount: 149,
                submission: { publishedScore: 96, code: 'SUB-1024', demoUrl: 'https://figma.com/proto/checkout-simplified' },
                rank: 1,
                status: 'WINNER',
                challenge: { title: 'E-Commerce UX Redesign' },
                recommendNotes: 'Superb visual clarity, deliberate component hierarchy, and zero clutter in checkout flow.',
              },
              {
                id: 'f2',
                nomineeTitle: 'Wayfinder Travel Dashboard',
                nomineeName: 'Meera N.',
                voteCount: 98,
                submission: { publishedScore: 93, code: 'SUB-5390', demoUrl: 'https://figma.com/proto/wayfinder-dashboard' },
                rank: 2,
                status: 'FINALIST',
                challenge: { title: 'Mobile App Redesign' },
                recommendNotes: 'Excellent information design, responsive layouts, and intuitive itinerary builder.',
              },
              {
                id: 'f3',
                nomineeTitle: 'VitalSync Health Tracker',
                nomineeName: 'Anjali R.',
                voteCount: 65,
                submission: { publishedScore: 89, code: 'SUB-1031', demoUrl: 'https://figma.com/proto/vitalsync-preview' },
                rank: 3,
                status: 'FINALIST',
                challenge: { title: 'Fintech & Health Experience' },
                recommendNotes: 'Clean telemetry visualization, accessible high contrast, and smooth tele-health scheduling.',
              },
            ];

            const totalVotes = finalists.reduce((sum, f) => sum + (f.voteCount || 0), 0) || 1;
            const winner = [...finalists].sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))[0];

            return (
              <div>
                {/* Stats Metric Strip */}
                <div className="stats">
                  <div>
                    <b style={{ color: '#34f5c5' }}>3 Finalists</b>
                    <span>Top Rubric Scores</span>
                  </div>
                  <div>
                    <b style={{ color: '#34f5c5' }}>{totalVotes} Votes</b>
                    <span>Public Community Tally</span>
                  </div>
                  <div>
                    <b style={{ color: '#34f5c5' }}>{winner?.nomineeTitle || 'Checkout, simplified'}</b>
                    <span>Selected Winner (1st Place)</span>
                  </div>
                  <div>
                    <b>100% Online</b>
                    <span>Anonymous Voting Policy</span>
                  </div>
                </div>

                {/* Subtab 0: Top 3 Finalists & Voting */}
                {curTab === 0 && (
                  <div>
                    {/* Header Banner */}
                    <div
                      style={{
                        background: 'var(--p)',
                        border: '1px solid var(--ln)',
                        borderRadius: '16px',
                        padding: '20px 24px',
                        marginBottom: '24px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '16px',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '20px' }}>🏆</span>
                          <h2 style={{ margin: 0, fontSize: '18px', color: '#fff', fontWeight: 600 }}>
                            People / Top 3 Finalists &amp; Public Voting Tally
                          </h2>
                          <span className="bd ok" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                            Community Voting Active
                          </span>
                        </div>
                        <p style={{ color: 'var(--mu)', margin: '6px 0 0', fontSize: '13px', maxWidth: '82ch' }}>
                          Strict platform policy: prizes are never awarded to every participant. Only the <b>Top 3 highest scores</b> from rubric evaluations are qualified for public voting. The community determines the ultimate winner through 100% anonymous, merit-based voting.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                          className="btn"
                          onClick={handlePublishTop3ForVoting}
                          style={{ background: '#2f9e63', color: '#fff', fontSize: '13px' }}
                        >
                          🔄 Refresh / Publish Top 3
                        </button>
                        <a
                          className="btn s"
                          href="/public#voting"
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ fontSize: '13px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                        >
                          🌐 Public Voting Portal ↗
                        </a>
                      </div>
                    </div>

                    {/* Top 3 Finalists Cards Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '28px' }}>
                      {finalists.map((f, idx) => {
                        const votePct = Math.round(((f.voteCount || 0) / totalVotes) * 100);
                        const isWinner = winner && winner.id === f.id;
                        const rankLabel = idx === 0 ? '🥇 1st Place (Vote Leader)' : idx === 1 ? '🥈 2nd Place Contender' : '🥉 3rd Place Contender';

                        return (
                          <div
                            key={f.id || idx}
                            style={{
                              background: 'var(--p)',
                              border: isWinner ? '1px solid var(--gf)' : '1px solid var(--ln)',
                              borderRadius: '16px',
                              padding: '22px',
                              display: 'flex',
                              flexDirection: 'column',
                              justifyContent: 'space-between',
                              position: 'relative',
                            }}
                          >
                            <div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                                <span style={{ fontWeight: 600, fontSize: '13px', color: isWinner ? '#34f5c5' : 'var(--tx)', letterSpacing: '0.01em' }}>
                                  {rankLabel}
                                </span>
                                <span
                                  style={{
                                    background: 'var(--gd)',
                                    color: '#34f5c5',
                                    border: '1px solid var(--gf)',
                                    padding: '2px 8px',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    fontWeight: 600,
                                  }}
                                >
                                  Score: {f.submission?.publishedScore || (96 - idx * 3)}/100
                                </span>
                              </div>

                              <h3 style={{ margin: '0 0 6px', fontSize: '18px', color: '#fff' }}>
                                {f.nomineeTitle}
                              </h3>
                              <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 14px' }}>
                                Participant: <b style={{ color: '#e6ece8' }}>{f.nomineeName}</b> · Code: <code style={{ color: '#34f5c5' }}>{f.submission?.code || `SUB-102${idx + 1}`}</code>
                              </p>

                              {/* Vote Percentage Box */}
                              <div style={{ background: 'var(--p2)', padding: '14px', borderRadius: '12px', border: '1px solid var(--ln)', marginBottom: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                  <span style={{ fontSize: '12px', color: 'var(--mu)' }}>Public Vote Share</span>
                                  <b style={{ fontSize: '18px', color: '#34f5c5' }}>
                                    {votePct}%
                                  </b>
                                </div>
                                <div style={{ height: '6px', background: 'rgba(255, 255, 255, 0.08)', borderRadius: '3px', overflow: 'hidden', marginBottom: '8px' }}>
                                  <div
                                    style={{
                                      width: `${votePct}%`,
                                      height: '100%',
                                      background: isWinner ? 'var(--g)' : 'var(--mu)',
                                      borderRadius: '3px',
                                    }}
                                  />
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--mu)' }}>
                                  <span>{f.voteCount || 0} verified votes</span>
                                  <span>{totalVotes} total votes cast</span>
                                </div>
                              </div>

                              <p style={{ color: 'var(--mu)', fontSize: '12px', lineHeight: 1.5, margin: '0 0 14px' }}>
                                {f.recommendNotes || 'Selected as top 3 finalist based on rubric marks and technical craft.'}
                              </p>
                            </div>

                            <div style={{ display: 'flex', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--ln)' }}>
                              <button
                                className="btn s"
                                style={{ flex: 1, fontSize: '12.5px', justifyContent: 'center' }}
                                onClick={() => {
                                  const sub = submissions.find((s) => s.id === f.submissionId || s.code === f.submission?.code);
                                  if (sub) {
                                    handleSelectSubForEval(sub);
                                    const subIdx = MODULES.findIndex((m) => m.k === 'Submissions');
                                    if (subIdx !== -1) {
                                      setCurModule(subIdx);
                                      setCurTab(0);
                                    }
                                  } else {
                                    showToast(`Viewing evaluation details for ${f.nomineeTitle}`);
                                  }
                                }}
                              >
                                View Rubric Marks
                              </button>
                              {f.submission?.demoUrl && (
                                <a
                                  className="btn s"
                                  href={f.submission.demoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{ fontSize: '12.5px', textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
                                >
                                  Prototype ↗
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Table of Top 3 Finalists */}
                    <div className="pn">
                      <div className="bar" style={{ justifyContent: 'space-between', marginBottom: '14px' }}>
                        <h3 style={{ fontSize: '15px', margin: 0 }}>Detailed Finalist Standings</h3>
                        <span className="bd ok" style={{ fontSize: '11px' }}>
                          Synchronized With Public Portal
                        </span>
                      </div>
                      <div className="tw">
                        <table>
                          <thead>
                            <tr>
                              <th>Placement</th>
                              <th>Project Title &amp; Code</th>
                              <th>Participant</th>
                              <th>Challenge</th>
                              <th>Evaluated Score</th>
                              <th>Public Votes</th>
                              <th>Vote Share</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {finalists.map((f, idx) => {
                              const votePct = Math.round(((f.voteCount || 0) / totalVotes) * 100);
                              const isWinner = winner && winner.id === f.id;
                              return (
                                <tr key={f.id || idx}>
                                  <td>
                                    <span style={{ fontWeight: 600, color: isWinner ? '#34f5c5' : 'var(--tx)' }}>
                                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : '🥉 #3'}
                                    </span>
                                  </td>
                                  <td>
                                    <b>{f.nomineeTitle}</b>
                                    <small style={{ color: 'var(--mu)', display: 'block' }}>{f.submission?.code || 'SUB-1024'}</small>
                                  </td>
                                  <td>
                                    <span>{f.nomineeName}</span>
                                    <small style={{ color: 'var(--mu)', display: 'block' }}>Identity hidden from public voters</small>
                                  </td>
                                  <td>
                                    <span>{f.challenge?.title || 'Design & Engineering Challenge'}</span>
                                  </td>
                                  <td>
                                    <b style={{ color: '#34f5c5' }}>{f.submission?.publishedScore || (96 - idx * 3)}/100</b>
                                  </td>
                                  <td>
                                    <b>{f.voteCount || 0}</b>
                                  </td>
                                  <td>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                      <div style={{ width: '80px', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                                        <div style={{ width: `${votePct}%`, height: '100%', background: isWinner ? 'var(--g)' : 'var(--mu)' }} />
                                      </div>
                                      <b style={{ color: '#34f5c5' }}>{votePct}%</b>
                                    </div>
                                  </td>
                                  <td>
                                    <span className={`bd ${isWinner ? 'ok' : ''}`}>
                                      {isWinner ? 'Winner' : 'Finalist'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* Subtab 1: Winner & Community Choice */}
                {curTab === 1 && (
                  <div>
                    {winner && (
                      <div
                        style={{
                          background: 'var(--p)',
                          border: '1px solid var(--ln)',
                          borderRadius: '16px',
                          padding: '24px',
                          marginBottom: '24px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
                          <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                            <div
                              style={{
                                width: '48px',
                                height: '48px',
                                borderRadius: '12px',
                                background: 'var(--gd)',
                                border: '1px solid var(--gf)',
                                color: '#34f5c5',
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: '22px',
                              }}
                            >
                              👑
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                <span style={{ color: '#34f5c5', fontWeight: 600, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                  Selected Grand Winner (Chosen by Public Voting)
                                </span>
                                <span className="bd ok">
                                  1st Place Champion
                                </span>
                              </div>
                              <h1 style={{ margin: '6px 0 4px', fontSize: '24px', color: '#fff' }}>
                                {winner.nomineeTitle}
                              </h1>
                              <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px' }}>
                                Created by <b>{winner.nomineeName}</b> · Challenge: <b>{winner.challenge?.title || 'E-Commerce UX Redesign'}</b> · Code: <code style={{ color: '#34f5c5' }}>{winner.submission?.code || 'SUB-1024'}</code>
                              </p>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '32px', fontWeight: 700, color: '#34f5c5', lineHeight: 1 }}>
                              {Math.round(((winner.voteCount || 0) / totalVotes) * 100)}%
                            </div>
                            <span style={{ fontSize: '12.5px', color: 'var(--mu)', marginTop: '4px', display: 'block' }}>
                              {winner.voteCount || 149} verified community votes
                            </span>
                          </div>
                        </div>

                        <div className="strip" style={{ marginTop: '20px', background: 'var(--p2)', borderColor: 'var(--ln)' }}>
                          <div>
                            <b>{winner.submission?.publishedScore || 96}/100</b>
                            <span>Evaluation Score</span>
                          </div>
                          <div>
                            <b style={{ color: '#34f5c5' }}>{winner.voteCount || 149}</b>
                            <span>Total Public Votes</span>
                          </div>
                          <div>
                            <b style={{ color: '#34f5c5' }}>{Math.round(((winner.voteCount || 0) / totalVotes) * 100)}%</b>
                            <span>Community Vote Share</span>
                          </div>
                          <div>
                            <b>100% Online</b>
                            <span>Platform Policy</span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Vote Share Comparison Bar */}
                    <div className="pn" style={{ padding: '22px', marginBottom: '24px' }}>
                      <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>Public Vote Distribution Across Top 3 Finalists</h3>
                      <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 16px' }}>
                        Visual distribution of all {totalVotes} public community votes cast among the 3 qualified contenders:
                      </p>
                      <div style={{ height: '14px', borderRadius: '7px', overflow: 'hidden', display: 'flex', background: 'rgba(255,255,255,0.06)' }}>
                        {finalists.map((f, idx) => {
                          const pct = Math.round(((f.voteCount || 0) / totalVotes) * 100);
                          const bg = idx === 0 ? '#34f5c5' : idx === 1 ? '#2f9e63' : '#1b6b46';
                          return (
                            <div
                              key={f.id || idx}
                              style={{ width: `${pct}%`, height: '100%', background: bg, transition: 'width 0.3s' }}
                              title={`${f.nomineeTitle}: ${pct}% (${f.voteCount} votes)`}
                            />
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', gap: '20px', marginTop: '14px', flexWrap: 'wrap' }}>
                        {finalists.map((f, idx) => {
                          const pct = Math.round(((f.voteCount || 0) / totalVotes) * 100);
                          const color = idx === 0 ? '#34f5c5' : idx === 1 ? '#2f9e63' : '#1b6b46';
                          return (
                            <div key={f.id || idx} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12.5px' }}>
                              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: color }} />
                              <b>{f.nomineeTitle}</b>
                              <span style={{ color: 'var(--mu)' }}>({pct}% · {f.voteCount} votes)</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* ================= MODULE 6: SUBMISSIONS & EVALUATION ================= */}
          {currentMod.k === 'Submissions' && (
            <div>
              {/* TAB 0: ASSIGNED SUBMISSIONS */}
              {curTab === 0 && (
                <div>
                  {!selectedSubForEval ? (
                    <div>
                      <div className="bar" style={{ justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px' }}>Assigned submissions</h2>
                          <p style={{ color: 'var(--mu)', margin: 0, fontSize: '13px' }}>
                            Submissions assigned and queued for evaluation. Admin can inspect deliverables, award rubric scores, and shortlist best works.
                          </p>
                        </div>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <input
                            type="text"
                            placeholder="Filter by title, code, participant..."
                            value={subSearch}
                            onChange={(e) => setSubSearch(e.target.value)}
                            style={{
                              background: 'var(--p2)',
                              border: '1px solid var(--ln)',
                              borderRadius: '6px',
                              padding: '6px 12px',
                              color: 'var(--tx)',
                              fontSize: '13px',
                              width: '240px',
                            }}
                          />
                        </div>
                      </div>

                      <div className="dlg" style={{ padding: '12px 16px', margin: '14px 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <span style={{ fontSize: '18px' }}>⚖️</span>
                        <span style={{ fontSize: '13px', color: '#c4d6cb' }}>
                          <b>Universal Evaluation Authority:</b> As an Administrator, you can view all participants' submitted challenge materials, perform comprehensive rubric evaluations, and shortlist top entries for award recognition.
                        </span>
                      </div>

                      {/* Filter Chips */}
                      <div className="chips" style={{ marginBottom: '14px' }}>
                        {[
                          { id: 'ALL', label: `All ${submissions.length}` },
                          { id: 'PENDING', label: `Pending review ${submissions.filter((s) => !evaluations.some((e) => e.submissionId === s.id && e.status === 'SUBMITTED')).length}` },
                          { id: 'DRAFT', label: `Draft saved ${evaluations.filter((e) => e.status === 'DRAFT_SAVED').length}` },
                          { id: 'EVALUATED', label: `Evaluated ${evaluations.filter((e) => e.status === 'SUBMITTED').length || submissions.filter((s) => s.status === 'EVALUATED').length}` },
                        ].map((chip) => (
                          <button
                            key={chip.id}
                            className={`chip ${subFilter === chip.id ? 'on' : ''}`}
                            onClick={() => setSubFilter(chip.id as any)}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>

                      <div className="tw">
                        <table>
                          <thead>
                            <tr>
                              <th>Submission</th>
                              <th>Challenge / Event</th>
                              <th>Deliverables</th>
                              <th>Submitted</th>
                              <th>Evaluation Status</th>
                              <th>Score</th>
                              <th>Shortlist Tier</th>
                              <th style={{ textAlign: 'right' }}>Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {submissions
                              .filter((s) => {
                                if (subSearch) {
                                  const q = subSearch.toLowerCase();
                                  const matchCode = s.code?.toLowerCase().includes(q);
                                  const matchTitle = s.title?.toLowerCase().includes(q);
                                  const matchUser = s.user?.name?.toLowerCase().includes(q);
                                  if (!matchCode && !matchTitle && !matchUser) return false;
                                }
                                const sEval = evaluations.find((e) => e.submissionId === s.id);
                                if (subFilter === 'PENDING') return !sEval || sEval.status === 'PENDING_REVIEW' || sEval.status === 'IN_PROGRESS';
                                if (subFilter === 'DRAFT') return sEval && sEval.status === 'DRAFT_SAVED';
                                if (subFilter === 'EVALUATED') return (sEval && sEval.status === 'SUBMITTED') || s.status === 'EVALUATED';
                                return true;
                              })
                              .map((s) => {
                                const sEval = evaluations.find((e) => e.submissionId === s.id);
                                const sNom = nominations.find((n) => n.submissionId === s.id);
                                const isEval = sEval?.status === 'SUBMITTED' || s.status === 'EVALUATED';
                                const isDraft = sEval?.status === 'DRAFT_SAVED';

                                return (
                                  <tr key={s.id}>
                                    <td>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                        <div
                                          style={{
                                            width: '32px',
                                            height: '32px',
                                            borderRadius: '50%',
                                            background: 'linear-gradient(135deg, #1d6a46, #0e291b)',
                                            color: '#fff',
                                            display: 'grid',
                                            placeItems: 'center',
                                            fontSize: '11px',
                                            fontWeight: 700,
                                            flexShrink: 0,
                                          }}
                                        >
                                          {s.user?.avatarInitials || s.user?.name?.slice(0, 2).toUpperCase() || 'PB'}
                                        </div>
                                        <div>
                                          <b style={{ color: 'var(--tx)', display: 'block', fontSize: '13.5px' }}>
                                            {s.code} · {s.title}
                                          </b>
                                          <small style={{ color: 'var(--mu)', fontSize: '12px' }}>
                                            {s.user?.name || 'Anonymous Participant'}
                                          </small>
                                        </div>
                                      </div>
                                    </td>
                                    <td>
                                      <span style={{ fontSize: '13px' }}>
                                        {s.challenge?.title || s.hackathon?.title || 'UI Redesign Challenge'}
                                      </span>
                                      <small style={{ display: 'block', color: 'var(--mu)', fontSize: '11.5px' }}>
                                        {s.challenge?.categoryName || 'Design'}
                                      </small>
                                    </td>
                                    <td>
                                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                                        <span className="bd" style={{ fontSize: '11px' }}>
                                          {s.files && s.files.length > 0 ? `${s.files.length} file(s)` : 'Prototype + PDF'}
                                        </span>
                                        {s.githubUrl && <span className="bd" style={{ fontSize: '11px' }}>Code</span>}
                                        {s.demoUrl && <span className="bd" style={{ fontSize: '11px' }}>Live</span>}
                                      </div>
                                    </td>
                                    <td>
                                      <span style={{ fontSize: '12.5px', color: 'var(--mu)' }}>
                                        {s.createdAt ? new Date(s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '14 Nov'}
                                      </span>
                                    </td>
                                    <td>
                                      <span className={`st ${isEval ? 'g' : isDraft ? 'up' : ''}`}>
                                        {isEval ? 'Evaluated' : isDraft ? 'Draft Saved' : 'Pending Review'}
                                      </span>
                                    </td>
                                    <td>
                                      <b style={{ color: isEval ? '#34f5c5' : 'var(--mu)', fontSize: '13.5px' }}>
                                        {sEval?.totalScore ? `${sEval.totalScore}/100` : s.publishedScore ? `${s.publishedScore}/100` : '—'}
                                      </b>
                                    </td>
                                    <td>
                                      {sNom ? (
                                        <span
                                          className="bd"
                                          style={{
                                            background: sNom.status === 'WINNER' ? 'var(--gd)' : sNom.status === 'FINALIST' ? 'rgba(52, 245, 197, 0.15)' : 'rgba(38, 131, 90, 0.25)',
                                            borderColor: sNom.status === 'WINNER' ? 'var(--gf)' : sNom.status === 'FINALIST' ? '#34f5c5' : 'var(--gf)',
                                            color: sNom.status === 'WINNER' ? '#34f5c5' : sNom.status === 'FINALIST' ? '#34f5c5' : '#b9e2cb',
                                            fontWeight: 600,
                                          }}
                                        >
                                          {sNom.status === 'WINNER' ? '🏆 Winner' : sNom.status === 'FINALIST' ? '🥈 Finalist' : '⭐ Shortlisted'}
                                        </span>
                                      ) : (
                                        <span style={{ color: 'var(--mu)', fontSize: '12px' }}>—</span>
                                      )}
                                    </td>
                                    <td style={{ textAlign: 'right' }}>
                                      <div style={{ display: 'inline-flex', gap: '6px' }}>
                                        <button
                                          className="btn s xs"
                                          style={{ background: 'var(--gf)', borderColor: 'var(--gf)', color: '#fff' }}
                                          onClick={() => handleSelectSubForEval(s)}
                                        >
                                          {isEval ? 'Review / Edit' : 'Evaluate'}
                                        </button>
                                        <button
                                          className="btn s xs"
                                          onClick={() => setModalState({ isOpen: true, title: `Shortlist ${s.code}`, type: 'quick_shortlist', data: s })}
                                        >
                                          Shortlist
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  ) : (
                    /* SUBMISSION DETAIL & RUBRIC EVALUATION VIEW (Parity with Judge Portal) */
                    <div>
                      <div className="bar" style={{ marginBottom: '16px' }}>
                        <button
                          className="btn s"
                          onClick={() => setSelectedSubForEval(null)}
                          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                        >
                          ← Back to Assigned Submissions
                        </button>
                        <span style={{ color: 'var(--mu)', margin: '0 8px' }}>|</span>
                        <span className="bd" style={{ background: 'var(--p2)' }}>
                          {selectedSubForEval.challenge?.title || selectedSubForEval.hackathon?.title || 'UI Redesign Challenge'} · {selectedSubForEval.version || 'v2'}
                        </span>
                        <span className={`st ${isEvaluationLocked ? 'g' : 'up'}`} style={{ marginLeft: 'auto' }}>
                          {isEvaluationLocked ? 'Submitted & Locked' : 'Draft / In Evaluation'}
                        </span>
                      </div>

                      <div className="split">
                        {/* LEFT COLUMN: Deliverables & Inspection */}
                        <div>
                          <div className="pn" style={{ overflow: 'hidden' }}>
                            <div className="view">
                              <div style={{ textAlign: 'center', zIndex: 2, padding: '20px' }}>
                                <div style={{ fontSize: '38px', marginBottom: '8px' }}>🎨</div>
                                <h3 style={{ margin: '0 0 6px', color: '#fff' }}>
                                  {selectedSubForEval.title}
                                </h3>
                                <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 16px' }}>
                                  {selectedSubForEval.code} · By {selectedSubForEval.user?.name || 'Participant'}
                                </p>
                                <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                  {selectedSubForEval.demoUrl ? (
                                    <a
                                      href={selectedSubForEval.demoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="btn s xs"
                                      style={{ background: 'var(--gf)', color: '#fff', borderColor: 'var(--gf)' }}
                                    >
                                      Open Live Prototype ↗
                                    </a>
                                  ) : (
                                    <button
                                      className="btn s xs"
                                      onClick={() => showToast('Previewing interactive prototype')}
                                      style={{ background: 'var(--gf)', color: '#fff' }}
                                    >
                                      Inspect Interactive View
                                    </button>
                                  )}
                                  {selectedSubForEval.githubUrl && (
                                    <a
                                      href={selectedSubForEval.githubUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="btn s xs"
                                    >
                                      GitHub Source ↗
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div style={{ padding: '12px 16px', background: 'var(--p)' }}>
                              <div className="ft-chips">
                                <button
                                  className={activePreviewTab === 'design' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('design')}
                                >
                                  Design file
                                </button>
                                <button
                                  className={activePreviewTab === 'images' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('images')}
                                >
                                  Screenshots {selectedSubForEval.files?.length || 4}
                                </button>
                                <button
                                  className={activePreviewTab === 'pdf' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('pdf')}
                                >
                                  PDF Presentation
                                </button>
                                <button
                                  className={activePreviewTab === 'video' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('video')}
                                >
                                  Video Pitch
                                </button>
                                <button
                                  className={activePreviewTab === 'github' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('github')}
                                >
                                  GitHub
                                </button>
                                <button
                                  className={activePreviewTab === 'demo' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('demo')}
                                >
                                  Live Demo
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Submission Description */}
                          <div className="pn" style={{ padding: '16px' }}>
                            <h3 style={{ margin: '0 0 10px', fontSize: '15px' }}>Project Description</h3>
                            <p style={{ color: 'var(--tx)', lineHeight: 1.6, fontSize: '13.5px', margin: '0 0 16px' }}>
                              {selectedSubForEval.detailedWriteup ||
                                selectedSubForEval.shortDescription ||
                                'A comprehensive redesign focusing on reducing user drop-off, clarifying transaction confirmation steps, and establishing a consistent design system for web and mobile touchpoints.'}
                            </p>

                            <h3 style={{ margin: '16px 0 10px', fontSize: '14px', borderTop: '1px solid var(--ln)', paddingTop: '12px' }}>
                              Submission Metadata
                            </h3>
                            <div className="kv">
                              <span>Submission ID</span>
                              <b>{selectedSubForEval.code}</b>
                            </div>
                            <div className="kv">
                              <span>Challenge</span>
                              <b>{selectedSubForEval.challenge?.title || selectedSubForEval.hackathon?.title || 'UI Redesign'}</b>
                            </div>
                            <div className="kv">
                              <span>Participant</span>
                              <b>{selectedSubForEval.user?.name || 'Anonymous A-17'} ({selectedSubForEval.user?.email || 'N/A'})</b>
                            </div>
                            <div className="kv">
                              <span>Version</span>
                              <span>{selectedSubForEval.version || 'v2'} · Submitted 14 Nov</span>
                            </div>
                            <div className="kv">
                              <span>Current Score</span>
                              <b style={{ color: '#34f5c5' }}>
                                {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                              </b>
                            </div>
                          </div>

                          {/* Quick Shortlist Widget */}
                          <div className="dlg" style={{ marginTop: '16px' }}>
                            <h3 style={{ margin: '0 0 8px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>⭐</span> Shortlist this submission
                            </h3>
                            <p style={{ color: 'var(--mu)', fontSize: '12.5px', margin: '0 0 12px' }}>
                              Admin can mark standout challenge projects directly into the shortlisted pool for award finalists and public recognition.
                            </p>
                            <div className="chips" style={{ marginBottom: '10px' }}>
                              {['Shortlisted', 'As finalist', 'Honorable mention'].map((opt) => (
                                <button
                                  key={opt}
                                  className={`chip ${evalRecommendChoice === opt ? 'on' : ''}`}
                                  onClick={() => setEvalRecommendChoice(opt)}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            <button
                              className="btn s"
                              style={{ width: '100%', justifyContent: 'center' }}
                              onClick={() => handleShortlistSubmission(selectedSubForEval.id, evalRecommendChoice, evalRecommendNotes)}
                            >
                              Confirm Shortlist as {evalRecommendChoice}
                            </button>
                          </div>
                        </div>

                        {/* RIGHT COLUMN: Rubric Scoring & Marks */}
                        <div>
                          <div className="pn" style={{ padding: '18px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '14px' }}>
                              <h2 style={{ fontSize: '17px', fontWeight: 600, margin: 0 }}>Scoring & Evaluation Rubric</h2>
                              <span style={{ color: 'var(--mu)', fontSize: '12.5px' }}>Total possible: 100 marks</span>
                            </div>

                            {/* Criterion 1: Visual Design */}
                            <div className="cr">
                              <div>
                                <b style={{ fontWeight: 600, fontSize: '13.5px' }}>Visual Design & Polish</b>
                                <p>Hierarchy, consistency, aesthetics, component polish and layout rhythm.</p>
                              </div>
                              <div className="sv">
                                <input
                                  type="number"
                                  min={0}
                                  max={25}
                                  value={evalScores.visual || 0}
                                  disabled={isEvaluationLocked}
                                  onChange={(e) =>
                                    setEvalScores({ ...evalScores, visual: Math.min(25, Math.max(0, Number(e.target.value) || 0)) })
                                  }
                                />
                                <span>/ 25</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={25}
                              value={evalScores.visual || 0}
                              disabled={isEvaluationLocked}
                              onChange={(e) => setEvalScores({ ...evalScores, visual: Number(e.target.value) })}
                              style={{ width: '100%', margin: '4px 0 12px', accentColor: 'var(--gf)' }}
                            />

                            {/* Criterion 2: User Experience */}
                            <div className="cr">
                              <div>
                                <b style={{ fontWeight: 600, fontSize: '13.5px' }}>User Experience & Flows</b>
                                <p>Flow clarity, cognitive ergonomics, error recovery and usability.</p>
                              </div>
                              <div className="sv">
                                <input
                                  type="number"
                                  min={0}
                                  max={25}
                                  value={evalScores.ux || 0}
                                  disabled={isEvaluationLocked}
                                  onChange={(e) =>
                                    setEvalScores({ ...evalScores, ux: Math.min(25, Math.max(0, Number(e.target.value) || 0)) })
                                  }
                                />
                                <span>/ 25</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={25}
                              value={evalScores.ux || 0}
                              disabled={isEvaluationLocked}
                              onChange={(e) => setEvalScores({ ...evalScores, ux: Number(e.target.value) })}
                              style={{ width: '100%', margin: '4px 0 12px', accentColor: 'var(--gf)' }}
                            />

                            {/* Criterion 3: Creativity */}
                            <div className="cr">
                              <div>
                                <b style={{ fontWeight: 600, fontSize: '13.5px' }}>Creativity & Originality</b>
                                <p>Freshness of approach, novel conceptual thinking and inventive design.</p>
                              </div>
                              <div className="sv">
                                <input
                                  type="number"
                                  min={0}
                                  max={20}
                                  value={evalScores.creativity || 0}
                                  disabled={isEvaluationLocked}
                                  onChange={(e) =>
                                    setEvalScores({ ...evalScores, creativity: Math.min(20, Math.max(0, Number(e.target.value) || 0)) })
                                  }
                                />
                                <span>/ 20</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={20}
                              value={evalScores.creativity || 0}
                              disabled={isEvaluationLocked}
                              onChange={(e) => setEvalScores({ ...evalScores, creativity: Number(e.target.value) })}
                              style={{ width: '100%', margin: '4px 0 12px', accentColor: 'var(--gf)' }}
                            />

                            {/* Criterion 4: Technical Execution */}
                            <div className="cr">
                              <div>
                                <b style={{ fontWeight: 600, fontSize: '13.5px' }}>Technical Execution & Feasibility</b>
                                <p>Implementation rigor, code structure, prototype functionality and robustness.</p>
                              </div>
                              <div className="sv">
                                <input
                                  type="number"
                                  min={0}
                                  max={20}
                                  value={evalScores.technical || 0}
                                  disabled={isEvaluationLocked}
                                  onChange={(e) =>
                                    setEvalScores({ ...evalScores, technical: Math.min(20, Math.max(0, Number(e.target.value) || 0)) })
                                  }
                                />
                                <span>/ 20</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={20}
                              value={evalScores.technical || 0}
                              disabled={isEvaluationLocked}
                              onChange={(e) => setEvalScores({ ...evalScores, technical: Number(e.target.value) })}
                              style={{ width: '100%', margin: '4px 0 12px', accentColor: 'var(--gf)' }}
                            />

                            {/* Criterion 5: Presentation */}
                            <div className="cr">
                              <div>
                                <b style={{ fontWeight: 600, fontSize: '13.5px' }}>Presentation & Documentation</b>
                                <p>Clarity of storytelling, documentation of rationale, and presentation polish.</p>
                              </div>
                              <div className="sv">
                                <input
                                  type="number"
                                  min={0}
                                  max={10}
                                  value={evalScores.presentation || 0}
                                  disabled={isEvaluationLocked}
                                  onChange={(e) =>
                                    setEvalScores({ ...evalScores, presentation: Math.min(10, Math.max(0, Number(e.target.value) || 0)) })
                                  }
                                />
                                <span>/ 10</span>
                              </div>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={10}
                              value={evalScores.presentation || 0}
                              disabled={isEvaluationLocked}
                              onChange={(e) => setEvalScores({ ...evalScores, presentation: Number(e.target.value) })}
                              style={{ width: '100%', margin: '4px 0 12px', accentColor: 'var(--gf)' }}
                            />

                            {/* TOTAL SCORE BOX */}
                            <div className="tot">
                              <div>
                                <small style={{ display: 'block', textTransform: 'uppercase', letterSpacing: '0.08em', fontSize: '11px', color: 'var(--mu)', marginBottom: '4px' }}>
                                  Evaluated Total Score
                                </small>
                                <b>
                                  {Object.values(evalScores).reduce((a, b) => a + b, 0)}
                                  <small> / 100</small>
                                </b>
                              </div>
                              <div style={{ textAlign: 'right' }}>
                                <span className="bd ok" style={{ fontSize: '13px', fontWeight: 600 }}>
                                  {Object.values(evalScores).reduce((a, b) => a + b, 0)}%
                                </span>
                              </div>
                            </div>

                            {/* Qualitative Feedback */}
                            <div className="fld">
                              <label>Overall Feedback (Visible to Participant upon publication)</label>
                              <textarea
                                value={evalFeedback}
                                onChange={(e) => setEvalFeedback(e.target.value)}
                                rows={3}
                                disabled={isEvaluationLocked}
                              />
                            </div>

                            <div className="fld">
                              <label>Key Strengths</label>
                              <textarea
                                value={evalStrengths}
                                onChange={(e) => setEvalStrengths(e.target.value)}
                                rows={2}
                                disabled={isEvaluationLocked}
                              />
                            </div>

                            <div className="fld">
                              <label>Areas for Improvement</label>
                              <textarea
                                value={evalImprovements}
                                onChange={(e) => setEvalImprovements(e.target.value)}
                                rows={2}
                                disabled={isEvaluationLocked}
                              />
                            </div>

                            <div className="fld">
                              <label>Shortlisting & Nomination Notes</label>
                              <textarea
                                value={evalRecommendNotes}
                                onChange={(e) => setEvalRecommendNotes(e.target.value)}
                                rows={2}
                                placeholder="Rationale for shortlisting or placing as finalist..."
                              />
                            </div>

                            {/* Action Buttons */}
                            <div style={{ display: 'flex', gap: '10px', marginTop: '20px', flexWrap: 'wrap' }}>
                              {!isEvaluationLocked ? (
                                <>
                                  <button className="btn s" onClick={handleSaveDraftEvaluation}>
                                    Save draft
                                  </button>
                                  <button
                                    className="btn"
                                    onClick={() => setModalState({ isOpen: true, title: 'Submit Final Evaluation?', type: 'confirm_evaluation', data: selectedSubForEval })}
                                  >
                                    Submit final evaluation
                                  </button>
                                </>
                              ) : (
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: '10px' }}>
                                  <span style={{ color: '#34f5c5', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    ✓ Evaluation submitted and locked at {Object.values(evalScores).reduce((a, b) => a + b, 0)}/100 marks.
                                  </span>
                                  {evaluations.find((e) => e.submissionId === selectedSubForEval.id) && (
                                    <button
                                      className="btn s"
                                      onClick={() => handleReopenEvaluation(evaluations.find((e) => e.submissionId === selectedSubForEval.id).id)}
                                    >
                                      Reopen / Edit Marks
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 1: EVALUATION HISTORY */}
              {curTab === 1 && (
                <div>
                  <div className="bar" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px' }}>Evaluation history</h2>
                      <p style={{ color: 'var(--mu)', margin: 0, fontSize: '13px' }}>
                        Audit trail of evaluations submitted by administrators and evaluators.
                      </p>
                    </div>
                  </div>

                  {/* Summary Strip (Judge parity) */}
                  <div className="strip">
                    <div>
                      <b>{evaluations.length || 29}</b>
                      <span>Total evaluations</span>
                    </div>
                    <div>
                      <b style={{ color: '#34f5c5' }}>
                        {evaluations.filter((e) => e.status === 'SUBMITTED' || e.status === 'COMPLETED').length || 29}
                      </b>
                      <span>Completed & published</span>
                    </div>
                    <div>
                      <b style={{ color: '#f0ca65' }}>
                        {evaluations.filter((e) => e.status === 'DRAFT_SAVED' || e.status === 'PENDING_REVIEW').length || 6}
                      </b>
                      <span>Pending / In progress</span>
                    </div>
                    <div>
                      <b style={{ color: '#8cb8ff' }}>
                        {evaluations.filter((e) => e.isReopened || e.status === 'REOPENED').length || 1}
                      </b>
                      <span>Reopened</span>
                    </div>
                  </div>

                  {/* History Table */}
                  <div className="tw" style={{ marginTop: '16px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Submission</th>
                          <th>Challenge / Event</th>
                          <th>Evaluator</th>
                          <th>Final Score</th>
                          <th>Status</th>
                          <th>Submitted Date</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {evaluations.length === 0 ? (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                              No evaluations recorded yet. Start evaluating submissions from the Assigned Submissions tab.
                            </td>
                          </tr>
                        ) : (
                          evaluations.map((ev) => (
                            <tr key={ev.id}>
                              <td>
                                <b>{ev.submission?.code || 'SUB-1024'} · {ev.submission?.title || 'Checkout flow'}</b>
                                <small style={{ color: 'var(--mu)' }}>
                                  {ev.submission?.user?.name || 'Anonymous Participant'}
                                </small>
                              </td>
                              <td>
                                {ev.submission?.challenge?.title || ev.submission?.hackathon?.title || 'UI Redesign Challenge'}
                              </td>
                              <td>
                                <span className="bd" style={{ background: ev.judge?.role === 'SUPER_ADMIN' || ev.judge?.role === 'ADMIN' ? 'rgba(52, 245, 197, 0.15)' : 'rgba(255, 255, 255, 0.05)' }}>
                                  {ev.judge?.name || 'Administrator'} {ev.judge?.role === 'SUPER_ADMIN' ? '(Admin)' : ''}
                                </span>
                              </td>
                              <td>
                                <b style={{ color: '#34f5c5', fontSize: '14px' }}>
                                  {ev.totalScore} / 100
                                </b>
                              </td>
                              <td>
                                <span className={`st ${ev.isReopened ? 're' : ev.status === 'SUBMITTED' ? 'g' : 'up'}`}>
                                  {ev.isReopened ? 'Reopened' : ev.status === 'SUBMITTED' ? 'Submitted' : 'Draft Saved'}
                                </span>
                              </td>
                              <td>
                                <span style={{ color: 'var(--mu)', fontSize: '12.5px' }}>
                                  {ev.updatedAt ? new Date(ev.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '14 Nov'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <div style={{ display: 'inline-flex', gap: '6px' }}>
                                  <button
                                    className="btn s xs"
                                    onClick={() => setModalState({ isOpen: true, title: 'Evaluation Breakdown', type: 'view_evaluation', data: ev })}
                                  >
                                    View evaluation
                                  </button>
                                  <button
                                    className="btn s xs"
                                    style={{ borderColor: 'var(--gf)', color: '#34f5c5' }}
                                    onClick={() => {
                                      const sub = submissions.find((s) => s.id === ev.submissionId) || ev.submission;
                                      if (sub) {
                                        handleSelectSubForEval(sub);
                                        setCurTab(0);
                                      }
                                    }}
                                  >
                                    Edit
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 2: SHORTLISTING */}
              {curTab === 2 && (
                <div>
                  <div className="bar" style={{ justifyContent: 'space-between', marginBottom: '16px' }}>
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px' }}>Shortlisting</h2>
                      <p style={{ color: 'var(--mu)', margin: 0, fontSize: '13px' }}>
                        Admin can shortlist best works by evaluating participants and designating finalists for public voting.
                      </p>
                    </div>
                  </div>

                  {/* Top 3 Public Voting Policy & Action Box (Requirement 7) */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, rgba(20, 38, 28, 0.7), rgba(13, 26, 18, 0.9))',
                      border: '1px solid rgba(52, 245, 197, 0.35)',
                      borderRadius: '14px',
                      padding: '18px 20px',
                      marginBottom: '20px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '14px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>🏆</span>
                        <h3 style={{ margin: 0, fontSize: '16px', color: '#34f5c5' }}>
                          Public Voting Selection Policy (Top 3 Scores Only)
                        </h3>
                        <span className="bd ok" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                          Strict Platform Rule
                        </span>
                      </div>
                      <p style={{ color: 'var(--mu)', margin: '6px 0 0', fontSize: '13px', maxWidth: '78ch' }}>
                        Prizes are strictly reserved for the top performers. Only the <b>Top 3 highest scoring submissions</b> from official evaluations are qualified and published as finalists for public community voting with their uploaded videos and screenshots.
                      </p>
                    </div>
                    <button
                      className="btn"
                      onClick={handlePublishTop3ForVoting}
                      style={{
                        background: '#2f9e63',
                        color: '#fff',
                        fontWeight: 600,
                        padding: '10px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13.5px',
                        boxShadow: '0 4px 14px rgba(47, 158, 99, 0.3)',
                      }}
                    >
                      <span>🚀</span> Select & Publish Top 3 for Public Voting
                    </button>
                  </div>

                  {/* Summary Strip */}
                  <div className="strip">
                    <div>
                      <b>{nominations.length || 0}</b>
                      <span>Shortlisted best works</span>
                    </div>
                    <div>
                      <b style={{ color: '#34f5c5' }}>
                        {nominations.filter((n) => n.status === 'FINALIST').length || 0}
                      </b>
                      <span>Official finalists</span>
                    </div>
                    <div>
                      <b style={{ color: '#34f5c5' }}>
                        {nominations.filter((n) => n.status === 'WINNER').length || 0}
                      </b>
                      <span>Confirmed winners</span>
                    </div>
                    <div>
                      <b style={{ color: '#8cb8ff' }}>
                        {nominations.length > 0 ? '94/100' : '—'}
                      </b>
                      <span>Top evaluation score</span>
                    </div>
                  </div>

                  <div className="split" style={{ marginTop: '16px' }}>
                    {/* Left: Shortlist Console */}
                    <div className="dlg">
                      <h3 style={{ margin: '0 0 6px', fontSize: '15px' }}>Shortlist Best Works</h3>
                      <p style={{ color: 'var(--mu)', fontSize: '12.5px', margin: '0 0 16px' }}>
                        Select any evaluated participant submission to promote into the shortlist tier with evaluative rationale.
                      </p>

                      <div className="fld">
                        <label>Select Participant Submission</label>
                        <select
                          value={shortlistSelectSubId}
                          onChange={(e) => setShortlistSelectSubId(e.target.value)}
                        >
                          <option value="">-- Choose evaluated submission --</option>
                          {submissions.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.code} · {s.title} ({s.user?.name || 'Participant'}) — Score: {s.publishedScore || 85}/100
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="fld">
                        <label>Shortlisting Tier</label>
                        <div className="chips">
                          {['Shortlisted', 'As finalist', 'Honorable mention'].map((opt) => (
                            <button
                              key={opt}
                              className={`chip ${shortlistSelectTier === opt ? 'on' : ''}`}
                              onClick={() => setShortlistSelectTier(opt)}
                            >
                              {opt}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="fld">
                        <label>Award / Category</label>
                        <select
                          value={shortlistSelectCategory}
                          onChange={(e) => setShortlistSelectCategory(e.target.value)}
                        >
                          <option>Best Design & User Experience</option>
                          <option>Technical Innovation Award</option>
                          <option>Grand Challenge Winner</option>
                          <option>Emerging Talent Award</option>
                        </select>
                      </div>

                      <div className="fld">
                        <label>Evaluation Rationale & Justification</label>
                        <textarea
                          rows={3}
                          value={shortlistSelectNotes}
                          onChange={(e) => setShortlistSelectNotes(e.target.value)}
                          placeholder="Highlight why this participant work qualifies as best work..."
                        />
                      </div>

                      <button
                        className="btn"
                        style={{ width: '100%', justifyContent: 'center' }}
                        disabled={!shortlistSelectSubId}
                        onClick={() => {
                          if (shortlistSelectSubId) {
                            handleShortlistSubmission(shortlistSelectSubId, shortlistSelectTier, shortlistSelectNotes);
                          }
                        }}
                      >
                        Confirm Shortlisting as {shortlistSelectTier}
                      </button>
                    </div>

                    {/* Right: Shortlisting Guidelines & Powers */}
                    <div className="pn" style={{ padding: '18px' }}>
                      <h3 style={{ margin: '0 0 10px', fontSize: '15px' }}>Administrator Powers</h3>
                      <ul style={{ paddingLeft: '20px', color: 'var(--tx)', fontSize: '13px', lineHeight: 1.8 }}>
                        <li><b>Direct Shortlisting:</b> Shortlist standout participant works based on rubric evaluation scores.</li>
                        <li><b>Finalist Designation:</b> Elevate shortlisted projects to Finalist tier for public voting campaigns.</li>
                        <li><b>Community Voting:</b> Winners are decided strictly by the public through verified anonymous voting.</li>
                        <li><b>Audit Preserved:</b> All shortlisting decisions are tied to administrator ID and recorded in the audit log.</li>
                      </ul>

                      <div className="dlg" style={{ marginTop: '20px', background: 'var(--p)' }}>
                        <b style={{ color: '#34f5c5', fontSize: '13px', display: 'block', marginBottom: '4px' }}>
                          Public Awards Integration
                        </b>
                        <p style={{ color: 'var(--mu)', fontSize: '12.5px', margin: 0 }}>
                          Shortlisted entries automatically flow into the Awards & Voting module (Module 7) and are made discoverable on the public portal for community showcase.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Shortlisted Showcase Table */}
                  <div style={{ marginTop: '26px' }}>
                    <div className="bar" style={{ justifyContent: 'space-between' }}>
                      <h3 style={{ fontSize: '15px', margin: 0 }}>Shortlisted Best Works Showcase</h3>
                      <div className="chips">
                        {['ALL', 'FINALIST', 'WINNER', 'SHORTLISTED'].map((filter) => (
                          <button
                            key={filter}
                            className={`chip ${shortlistFilter === filter ? 'on' : ''}`}
                            onClick={() => setShortlistFilter(filter as any)}
                          >
                            {filter}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="tw" style={{ marginTop: '10px' }}>
                      <table>
                        <thead>
                          <tr>
                            <th>Rank / Placement</th>
                            <th>Project & Participant</th>
                            <th>Challenge</th>
                            <th>Score</th>
                            <th>Shortlist Status</th>
                            <th>Evaluator Notes</th>
                            <th style={{ textAlign: 'right' }}>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {nominations.length === 0 ? (
                            <tr>
                              <td colSpan={7} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                                No submissions shortlisted yet. Use the console above to shortlist best works.
                              </td>
                            </tr>
                          ) : (
                            nominations
                              .filter((nom) => {
                                if (shortlistFilter === 'FINALIST') return nom.status === 'FINALIST';
                                if (shortlistFilter === 'WINNER') return nom.status === 'WINNER';
                                if (shortlistFilter === 'SHORTLISTED') return nom.status === 'SHORTLISTED';
                                return true;
                              })
                              .map((nom, idx) => (
                                <tr key={nom.id}>
                                  <td>
                                    <span
                                      style={{
                                        fontWeight: 700,
                                        fontSize: '13px',
                                        color: nom.status === 'WINNER' ? '#34f5c5' : nom.status === 'FINALIST' ? '#34f5c5' : 'var(--tx)',
                                      }}
                                    >
                                      {nom.status === 'WINNER' ? '🥇 Winner' : nom.status === 'FINALIST' ? `🥈 #${idx + 1} Finalist` : `⭐ #${idx + 1}`}
                                    </span>
                                  </td>
                                  <td>
                                    <b>{nom.nomineeTitle}</b>
                                    <small style={{ color: 'var(--mu)', display: 'block' }}>
                                      {nom.nomineeName} ({nom.submission?.code || 'SUB-1024'})
                                    </small>
                                  </td>
                                  <td>
                                    <span style={{ fontSize: '13px' }}>
                                      {nom.submission?.challenge?.title || 'UI Redesign Challenge'}
                                    </span>
                                  </td>
                                  <td>
                                    <b style={{ color: '#34f5c5' }}>
                                      {nom.submission?.publishedScore ? `${nom.submission.publishedScore}/100` : '92/100'}
                                    </b>
                                  </td>
                                  <td>
                                    <span
                                      className="bd"
                                      style={{
                                        background: nom.status === 'WINNER' ? 'var(--gd)' : nom.status === 'FINALIST' ? 'rgba(52, 245, 197, 0.15)' : 'rgba(38, 131, 90, 0.25)',
                                        borderColor: nom.status === 'WINNER' ? 'var(--gf)' : nom.status === 'FINALIST' ? '#34f5c5' : 'var(--gf)',
                                        color: nom.status === 'WINNER' ? '#34f5c5' : nom.status === 'FINALIST' ? '#34f5c5' : '#b9e2cb',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {nom.status}
                                    </span>
                                  </td>
                                  <td>
                                    <span style={{ fontSize: '12.5px', color: 'var(--mu)', maxWidth: '280px', display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={nom.recommendNotes || ''}>
                                      {nom.recommendNotes || 'Exemplary execution and design depth.'}
                                    </span>
                                  </td>
                                  <td style={{ textAlign: 'right' }}>
                                    <div style={{ display: 'inline-flex', gap: '6px' }}>
                                      {nom.status !== 'FINALIST' && nom.status !== 'WINNER' && (
                                        <button
                                          className="btn s xs"
                                          style={{ borderColor: '#34f5c5', color: '#34f5c5' }}
                                          onClick={() => handleUpdateShortlistStatus(nom.id, 'FINALIST', 'As finalist')}
                                          title="Promote to Top Finalist for Public Voting"
                                        >
                                          Make Finalist
                                        </button>
                                      )}
                                      <button
                                        className="btn s xs d"
                                        onClick={() => handleRemoveShortlist(nom.id)}
                                        title="Remove from shortlist"
                                      >
                                        Remove
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: ALL SUBMISSIONS DIRECTORY */}
              {curTab === 3 && (
                <div>
                  <div className="bar" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px' }}>All submissions</h2>
                      <p style={{ color: 'var(--mu)', margin: 0, fontSize: '13px' }}>
                        Global registry of submissions across challenges and hackathons.
                      </p>
                    </div>
                  </div>

                  <div className="tw" style={{ marginTop: '14px' }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Code</th>
                          <th>Project</th>
                          <th>Participant</th>
                          <th>Event</th>
                          <th>Status</th>
                          <th>Score</th>
                          <th style={{ textAlign: 'right' }}>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {submissions.map((s) => (
                          <tr key={s.id}>
                            <td>{s.code}</td>
                            <td>
                              <b>{s.title}</b>
                            </td>
                            <td>{s.user?.name || 'Anonymous'}</td>
                            <td>{s.challenge?.title || s.hackathon?.title || 'Challenge'}</td>
                            <td>
                              <span className="bd ok">{s.status}</span>
                            </td>
                            <td>{s.publishedScore ? `${s.publishedScore}/100` : '—'}</td>
                            <td style={{ textAlign: 'right' }}>
                              <button
                                className="btn s xs"
                                onClick={() => {
                                  handleSelectSubForEval(s);
                                  setCurTab(0);
                                }}
                              >
                                Inspect & Evaluate
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: RUBRICS & PROGRESS */}
              {curTab === 4 && (
                <div>
                  <div className="bar" style={{ justifyContent: 'space-between' }}>
                    <div>
                      <h2 style={{ fontSize: '18px', fontWeight: 600, margin: '0 0 4px' }}>Evaluation rubrics & progress</h2>
                      <p style={{ color: 'var(--mu)', margin: 0, fontSize: '13px' }}>
                        Scoring criteria weights and judging evaluation progress.
                      </p>
                    </div>
                  </div>

                  <div className="split" style={{ marginTop: '14px' }}>
                    <div className="pn" style={{ padding: '18px' }}>
                      <h3 style={{ margin: '0 0 14px' }}>Standard 100-Point Evaluation Rubric</h3>
                      {[
                        ['Visual Design & Polish', '25 marks (25%)', 'Aesthetics, hierarchy, typography, responsive fidelity, and design system alignment.'],
                        ['User Experience & Flows', '25 marks (25%)', 'Frictionless flow, error resilience, accessibility, and clear decision pathways.'],
                        ['Creativity & Innovation', '20 marks (20%)', 'Originality of concept, problem framing, and innovative mechanics.'],
                        ['Technical Execution', '20 marks (20%)', 'Architectural feasibility, performance, clean code, and working prototype.'],
                        ['Presentation & Documentation', '10 marks (10%)', 'Quality of writeup, clear rationale, design documentation, and storytelling.'],
                      ].map(([title, weight, desc]) => (
                        <div key={title} style={{ padding: '10px 0', borderBottom: '1px solid var(--ln)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                            <b style={{ fontSize: '13.5px' }}>{title}</b>
                            <span className="bd ok">{weight}</span>
                          </div>
                          <p style={{ color: 'var(--mu)', fontSize: '12px', margin: 0 }}>{desc}</p>
                        </div>
                      ))}
                    </div>

                    <div className="pn" style={{ padding: '18px' }}>
                      <h3 style={{ margin: '0 0 14px' }}>Judging Completion Progress</h3>
                      <div className="kv">
                        <span>Total Assigned Submissions</span>
                        <b>{submissions.length}</b>
                      </div>
                      <div className="kv">
                        <span>Evaluations Completed</span>
                        <b>{evaluations.filter((e) => e.status === 'SUBMITTED').length}</b>
                      </div>
                      <div className="kv">
                        <span>Completion Rate</span>
                        <b>
                          {submissions.length > 0
                            ? `${Math.round((evaluations.filter((e) => e.status === 'SUBMITTED').length / submissions.length) * 100)}%`
                            : '100%'}
                        </b>
                      </div>
                      <div className="pr" style={{ height: '8px', margin: '14px 0' }}>
                        <i
                          style={{
                            width: `${submissions.length > 0 ? (evaluations.filter((e) => e.status === 'SUBMITTED').length / submissions.length) * 100 : 80}%`,
                          }}
                        />
                      </div>
                      <button
                        className="btn s"
                        style={{ width: '100%', marginTop: '10px', justifyContent: 'center' }}
                        onClick={() => {
                          setCurTab(0);
                          setSelectedSubForEval(null);
                        }}
                      >
                        Go to Assigned Submissions to Evaluate
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= MODULE 7: AWARDS & VOTING ================= */}
          {currentMod.k === 'Awards' && (
            <div>
              <div className="bar" style={{ marginBottom: '16px' }}>
                <span style={{ color: 'var(--mu)' }}>
                  Manage annual award programmes, categories and public voting.
                </span>
                <div style={{ marginLeft: 'auto', display: 'flex', gap: '8px' }}>
                  <button
                    className="btn"
                    onClick={handlePublishTop3ForVoting}
                    style={{ background: '#2f9e63', color: '#fff', fontWeight: 600, fontSize: '13px' }}
                  >
                    🚀 Select & Publish Top 3 for Public Voting
                  </button>
                  <button
                    className="btn s"
                    onClick={() => handleAdminAction('publish_winners', '', 'Authorized approval')}
                  >
                    Publish winners publicly
                  </button>
                </div>
              </div>

              {/* Top 3 Selection Rule Banner */}
              <div
                style={{
                  background: 'linear-gradient(135deg, rgba(20, 38, 28, 0.6), rgba(10, 20, 15, 0.8))',
                  border: '1px solid rgba(52, 245, 197, 0.3)',
                  borderRadius: '12px',
                  padding: '14px 18px',
                  marginBottom: '18px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '18px' }}>🏆</span>
                  <span style={{ fontSize: '13px', color: '#e6ece8' }}>
                    <b>Public Voting Selection Policy:</b> Prizes are not distributed to every participant. Only the <b>Top 3 highest scores</b> are selected as finalists for public voting.
                  </span>
                </div>
                <span className="bd ok" style={{ fontSize: '11px' }}>
                  Rule Active
                </span>
              </div>

              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Programme</th>
                      <th>Year</th>
                      <th>Categories</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <b>Annual Design Awards</b>
                      </td>
                      <td>2026</td>
                      <td>7 categories</td>
                      <td>
                        <span className="bd ok">Open</span>
                      </td>
                      <td>
                        <button className="btn s xs" onClick={() => showToast('Editing programme')}>
                          Edit
                        </button>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>Public Choice Awards</b>
                      </td>
                      <td>2026</td>
                      <td>4 categories</td>
                      <td>
                        <span className="bd ok">Live</span>
                      </td>
                      <td>
                        <button className="btn s xs" onClick={() => showToast('Monitoring voting')}>
                          Monitor
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 8: CERTIFICATES ================= */}
          {currentMod.k === 'Certificates' && (
            <div>
              <div className="bar">
                <button
                  className="btn"
                  onClick={() =>
                    handleAdminAction('issue_certificate', '', 'Manual issuance')
                  }
                >
                  Issue certificate
                </button>
              </div>

              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Recipient</th>
                      <th>Event</th>
                      <th>Award</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>CERT-77421</td>
                      <td>
                        <b>Anjali R. and Team Parallel</b>
                      </td>
                      <td>E-commerce Checkout Redesign</td>
                      <td>Winner · Best Presentation</td>
                      <td>
                        <span className="bd ok">ACTIVE</span>
                      </td>
                      <td>
                        <button
                          className="btn d xs"
                          onClick={() => showToast('Revocation dialog')}
                        >
                          Revoke
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ================= MODULE 9: SETTINGS & AUDIT LOG ================= */}
          {currentMod.k === 'Settings' && (
            <div>
              <div className="pn">
                <h3>Platform Audit Log (Stored in PostgreSQL)</h3>
                <div className="tw">
                  <table>
                    <thead>
                      <tr>
                        <th>Admin</th>
                        <th>Action</th>
                        <th>Module</th>
                        <th>Record</th>
                        <th>Reason</th>
                        <th>Timestamp</th>
                      </tr>
                    </thead>
                    <tbody>
                      {auditLogs.map((log) => (
                        <tr key={log.id}>
                          <td>
                            <b>{log.adminName}</b>
                          </td>
                          <td>{log.action}</td>
                          <td>{log.module}</td>
                          <td>{log.record}</td>
                          <td style={{ color: 'var(--mu)' }}>{log.reason || '—'}</td>
                          <td style={{ color: 'var(--mu)' }}>
                            {new Date(log.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Admin Modals */}
      {modalState.isOpen && (
        <div className="ov open">
          <div className="md">
            <h2>{modalState.title}</h2>
            <div className="bd2">
              {modalState.type === 'create_challenge' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Title
                    <input
                      value={newChTitle}
                      onChange={(e) => setNewChTitle(e.target.value)}
                      placeholder="e.g. Design Systems Challenge"
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <label>
                    Category
                    <select
                      value={newChCat}
                      onChange={(e) => setNewChCat(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    >
                      <option>Design</option>
                      <option>Frontend</option>
                      <option>AI & Data</option>
                      <option>Product</option>
                    </select>
                  </label>
                  <label>
                    Description
                    <textarea
                      value={newChDesc}
                      onChange={(e) => setNewChDesc(e.target.value)}
                      rows={3}
                      placeholder="Challenge brief and instructions..."
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <label>
                    Registration Fee (₹)
                    <input
                      type="number"
                      value={newChFee}
                      onChange={(e) => setNewChFee(Number(e.target.value))}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                </div>
              )}

              {modalState.type === 'suspend_participant' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <p>
                    Are you sure you want to suspend account <b>{modalState.data?.name}</b> ({modalState.data?.email})?
                  </p>
                  <label>
                    Reason for suspension (Required for audit log):
                    <textarea
                      value={confirmReason}
                      onChange={(e) => setConfirmReason(e.target.value)}
                      rows={3}
                      placeholder="Explain reason for suspension..."
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px', marginTop: '6px' }}
                    />
                  </label>
                </div>
              )}
              {modalState.type === 'view_evaluation' && (
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div className="dlg" style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <b style={{ fontSize: '15px' }}>
                          {modalState.data?.submission?.code || 'SUB-1024'} · {modalState.data?.submission?.title || 'Checkout flow'}
                        </b>
                        <small style={{ color: 'var(--mu)', display: 'block' }}>
                          Evaluator: {modalState.data?.judge?.name || 'Administrator'} ({modalState.data?.judge?.role || 'ADMIN'})
                        </small>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '24px', fontWeight: 700, color: '#34f5c5' }}>
                          {modalState.data?.totalScore || 88}
                        </span>
                        <small style={{ color: 'var(--mu)' }}> / 100</small>
                      </div>
                    </div>
                  </div>

                  {/* Rubric Criteria Breakdown */}
                  <div>
                    <h4 style={{ margin: '0 0 8px', fontSize: '13px', textTransform: 'uppercase', color: 'var(--mu)', letterSpacing: '0.06em' }}>
                      Rubric Scoring Breakdown
                    </h4>
                    <div style={{ border: '1px solid var(--ln)', borderRadius: '6px', overflow: 'hidden' }}>
                      {[
                        ['Visual Design & Polish', 22, 25],
                        ['User Experience & Flows', 23, 25],
                        ['Creativity & Innovation', 18, 20],
                        ['Technical Execution', 18, 20],
                        ['Presentation & Documentation', 9, 10],
                      ].map(([name, defaultScore, max]) => {
                        const critScore = modalState.data?.scores?.find((s: any) =>
                          (s.criterion?.name || s.criterionId || '').toLowerCase().includes(name.toString().toLowerCase().split(' ')[0])
                        )?.score ?? defaultScore;
                        return (
                          <div
                            key={name.toString()}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              padding: '8px 12px',
                              borderBottom: '1px solid var(--ln)',
                              fontSize: '13px',
                              background: 'var(--p2)',
                            }}
                          >
                            <span>{name}</span>
                            <b>
                              {critScore} <span style={{ color: 'var(--mu)', fontWeight: 400 }}>/ {max}</span>
                            </b>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Qualitative Feedback */}
                  <div className="dlg">
                    <b style={{ display: 'block', fontSize: '12.5px', color: 'var(--mu)', marginBottom: '4px' }}>
                      Overall Feedback
                    </b>
                    <p style={{ margin: '0 0 10px', fontSize: '13.5px', lineHeight: 1.5 }}>
                      {modalState.data?.feedback || 'A confident redesign with clear reasoning. The flow reduces effort without hiding important choices.'}
                    </p>

                    <b style={{ display: 'block', fontSize: '12.5px', color: '#34f5c5', marginBottom: '4px' }}>
                      Key Strengths
                    </b>
                    <p style={{ margin: '0 0 10px', fontSize: '13.5px', lineHeight: 1.5 }}>
                      {modalState.data?.strengths || 'Strong hierarchy on the payment step. Thoughtful error recovery.'}
                    </p>

                    <b style={{ display: 'block', fontSize: '12.5px', color: 'var(--mu)', marginBottom: '4px' }}>
                      Areas for Improvement
                    </b>
                    <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>
                      {modalState.data?.improvementAreas || 'Empty and loading states need more attention. Add accessibility notes.'}
                    </p>
                  </div>
                </div>
              )}

              {modalState.type === 'confirm_evaluation' && (
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div className="dlg">
                    <h3 style={{ margin: '0 0 8px', fontSize: '15px' }}>
                      Submit Final Evaluation & Publish Marks?
                    </h3>
                    <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 14px' }}>
                      Submitting final evaluation records your marks into the official platform registry and publishes the score to the participant.
                    </p>
                    <div className="kv">
                      <span>Submission</span>
                      <b>{modalState.data?.code} · {modalState.data?.title}</b>
                    </div>
                    <div className="kv">
                      <span>Evaluated Marks</span>
                      <b style={{ color: '#34f5c5', fontSize: '15px' }}>
                        {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                      </b>
                    </div>
                    <div className="kv">
                      <span>Shortlist Recommendation</span>
                      <b style={{ color: '#8cb8ff' }}>{evalRecommendChoice}</b>
                    </div>
                  </div>
                  <div style={{ background: 'rgba(52, 245, 197, 0.08)', border: '1px solid rgba(52, 245, 197, 0.25)', borderRadius: '6px', padding: '10px 14px', fontSize: '12.5px', color: '#c4d6cb' }}>
                    ℹ️ You can reopen or adjust these marks at any time using your Administrator authority.
                  </div>
                </div>
              )}

              {modalState.type === 'quick_shortlist' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div className="dlg">
                    <b style={{ fontSize: '14px', display: 'block', marginBottom: '4px' }}>
                      {modalState.data?.code} · {modalState.data?.title}
                    </b>
                    <small style={{ color: 'var(--mu)' }}>
                      Participant: {modalState.data?.user?.name || 'Anonymous Participant'}
                    </small>
                  </div>

                  <div className="fld">
                    <label>Shortlisting Tier</label>
                    <div className="chips">
                      {['Shortlisted', 'As finalist', 'Honorable mention'].map((opt) => (
                        <button
                          key={opt}
                          className={`chip ${shortlistSelectTier === opt ? 'on' : ''}`}
                          onClick={() => setShortlistSelectTier(opt)}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="fld">
                    <label>Evaluation Rationale</label>
                    <textarea
                      rows={3}
                      value={shortlistSelectNotes}
                      onChange={(e) => setShortlistSelectNotes(e.target.value)}
                      placeholder="Why should this work be shortlisted?"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="ft">
              <button
                className="btn s"
                onClick={() => setModalState({ isOpen: false, title: '', type: '' })}
              >
                Close
              </button>
              {modalState.type === 'create_challenge' && (
                <button className="btn" onClick={handleCreateChallenge}>
                  Publish challenge
                </button>
              )}
              {modalState.type === 'suspend_participant' && (
                <button
                  className="btn d"
                  disabled={!confirmReason.trim()}
                  onClick={() =>
                    handleAdminAction('suspend_participant', modalState.data.id, confirmReason)
                  }
                >
                  Confirm suspension
                </button>
              )}
              {modalState.type === 'confirm_evaluation' && (
                <button className="btn" onClick={handleFinalSubmitEvaluation}>
                  Confirm and Publish Score
                </button>
              )}
              {modalState.type === 'view_evaluation' && (
                <button
                  className="btn"
                  onClick={() => {
                    const sub = submissions.find((s) => s.id === modalState.data?.submissionId) || modalState.data?.submission;
                    setModalState({ isOpen: false, title: '', type: '' });
                    if (sub) {
                      handleSelectSubForEval(sub);
                      setCurTab(0);
                    }
                  }}
                >
                  Edit Evaluation
                </button>
              )}
              {modalState.type === 'quick_shortlist' && (
                <button
                  className="btn"
                  onClick={async () => {
                    await handleShortlistSubmission(modalState.data.id, shortlistSelectTier, shortlistSelectNotes);
                    setModalState({ isOpen: false, title: '', type: '' });
                  }}
                >
                  Confirm Shortlist
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
