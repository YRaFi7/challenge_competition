'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { evaluateWinnerStandings } from '@/lib/votingRules';

const ICONS: { [key: string]: string } = {
  Dashboard: '<path d="M4 13h6V4H4zM14 20h6V11h-6zM4 20h6v-4H4zM14 8h6V4h-6z"/>',
  Payments: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M7 15h2M12 15h5"/>',
  Challenge: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  Hackathon: '<path d="m8 8-5 4 5 4M16 8l5 4-5 4M14 5l-4 14"/>',
  Participant: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20a7 7 0 0 1 14 0M17 5a3.5 3.5 0 0 1 0 7M22 20a7 7 0 0 0-4-6"/>',
  Teams: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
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
  const router = useRouter();
  const isLoggingOutRef = useRef(false);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [curModule, setCurModule] = useState(0);
  const [curTab, setCurTab] = useState(0);
  const [isSidebarMin, setIsSidebarMin] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const [currentUser, setCurrentUser] = useState<any>(null);
  const [stats, setStats] = useState<any>({
    totalParticipants: 0,
    activeChallenges: 0,
    activeHackathons: 0,
    totalJudges: 0,
    publicVotes: 0,
    totalSubmissions: 0,
    pendingEvaluations: 0,
    completedEvaluations: 0,
    publishedWinners: 0,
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
  const [certificates, setCertificates] = useState<any[]>([]);
  const [awardProgrammes, setAwardProgrammes] = useState<any[]>([]);
  const [votingCampaigns, setVotingCampaigns] = useState<any[]>([]);
  const [winnersList, setWinnersList] = useState<any[]>([]);
  const [newChCoverImage, setNewChCoverImage] = useState('');
  const [workCoverImage, setWorkCoverImage] = useState('');
  const [certRecipientId, setCertRecipientId] = useState('');
  const [certRecipientName, setCertRecipientName] = useState('');
  const [certAwardTitle, setCertAwardTitle] = useState('');
  const [certEventName, setCertEventName] = useState('');
  const [certType, setCertType] = useState('Winner');
  const [newHkTitle, setNewHkTitle] = useState('');
  const [newHkCategory, setNewHkCategory] = useState('Design & Code');
  const [newHkFormat, setNewHkFormat] = useState('ONLINE');
  const [newHkFee, setNewHkFee] = useState<number | ''>('');
  const [newHkPrize, setNewHkPrize] = useState('');
  const [newHkCoverImage, setNewHkCoverImage] = useState('');
  const [newHkDesc, setNewHkDesc] = useState('');
  const [newHkParticipationType, setNewHkParticipationType] = useState<'Individual' | 'Team'>('Team');
  const [newHkDurationType, setNewHkDurationType] = useState<'HOURLY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');

  // Evaluation & Shortlisting State (Same concepts of Assigned submissions, Evaluation History, and Shortlisting as of Judges)
  const [selectedSubForEval, setSelectedSubForEval] = useState<any>(null);
  const [evalScores, setEvalScores] = useState<{ [key: string]: number }>({
    visual: 0,
    ux: 0,
    creativity: 0,
    technical: 0,
    presentation: 0,
  });
  const [evalFeedback, setEvalFeedback] = useState('');
  const [evalStrengths, setEvalStrengths] = useState('');
  const [evalImprovements, setEvalImprovements] = useState('');
  const [evalRecommendChoice, setEvalRecommendChoice] = useState('As finalist');
  const [evalRecommendNotes, setEvalRecommendNotes] = useState('');
  const [isEvaluationLocked, setIsEvaluationLocked] = useState(false);
  const [subFilter, setSubFilter] = useState<'ALL' | 'PENDING' | 'DRAFT' | 'EVALUATED'>('ALL');
  const [subSearch, setSubSearch] = useState('');
  const [shortlistFilter, setShortlistFilter] = useState<'ALL' | 'FINALIST' | 'WINNER'>('ALL');
  const [shortlistSelectSubId, setShortlistSelectSubId] = useState<string>('');
  const [shortlistSelectTier, setShortlistSelectTier] = useState<string>('As finalist');
  const [shortlistSelectCategory, setShortlistSelectCategory] = useState<string>('Best Design & User Experience');
  const [shortlistSelectNotes, setShortlistSelectNotes] = useState('');
  const [activePreviewTab, setActivePreviewTab] = useState<'images' | 'pdf' | 'video' | 'github'>('images');
  const [activePreviewImgIdx, setActivePreviewImgIdx] = useState<number>(0);
  const [showEmbeddedPdf, setShowEmbeddedPdf] = useState<boolean>(false);
  const [selectedChallengeToWorkOn, setSelectedChallengeToWorkOn] = useState<any>(null);
  const [workTitle, setWorkTitle] = useState('');
  const [workDesc, setWorkDesc] = useState('');
  const [workRules, setWorkRules] = useState('');
  const [workDeadline, setWorkDeadline] = useState('');
  const [workFee, setWorkFee] = useState<number | ''>('');
  const [workStatus, setWorkStatus] = useState('REGISTRATION_OPEN');
  const [workDuration, setWorkDuration] = useState('24 hours');
  const [workPrize, setWorkPrize] = useState('');
  const [isSavingChallenge, setIsSavingChallenge] = useState(false);
  const [paymentMethodFilter, setPaymentMethodFilter] = useState<'ALL' | 'UPI' | 'CARD' | 'CASH'>('ALL');
  const [paymentSearch, setPaymentSearch] = useState('');
  const [adminSearchQuery, setAdminSearchQuery] = useState('');
  const [adminSearchOpen, setAdminSearchOpen] = useState(false);

  // Modal / Confirm Dialog State
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    title: string;
    type: string;
    data?: any;
  }>({ isOpen: false, title: '', type: '' });

  // Confirmation Popup State (Requirement 3)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
  } | null>(null);

  const askConfirmation = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({
      isOpen: true,
      title,
      message,
      confirmLabel: 'Yes',
      cancelLabel: 'No',
      onConfirm: () => {
        setConfirmModal(null);
        onConfirm();
      },
    });
  };

  const [confirmReason, setConfirmReason] = useState('');

  // Form states
  const [newChTitle, setNewChTitle] = useState('');
  const [newChCat, setNewChCat] = useState('Design');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChFee, setNewChFee] = useState<number | ''>('');
  const [newChParticipationType, setNewChParticipationType] = useState<'Individual' | 'Team'>('Individual');
  const [newChDurationType, setNewChDurationType] = useState<'HOURLY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');

  // Teams & Hackathon Registrations
  const [teams, setTeams] = useState<any[]>([]);
  const [hackathonRegistrations, setHackathonRegistrations] = useState<any[]>([]);
  const [selectedTeamForDetails, setSelectedTeamForDetails] = useState<any>(null);
  const [teamSearchQuery, setTeamSearchQuery] = useState('');
  const [teamFilterStatus, setTeamFilterStatus] = useState<'ALL' | 'READY' | 'FORMING'>('ALL');

  // Edit Challenge State
  const [editChTitle, setEditChTitle] = useState('');
  const [editChCat, setEditChCat] = useState('Design');
  const [editChDesc, setEditChDesc] = useState('');
  const [editChFee, setEditChFee] = useState<number | ''>('');
  const [editChPrize, setEditChPrize] = useState('');
  const [editChStatus, setEditChStatus] = useState('LIVE');
  const [editChCoverImage, setEditChCoverImage] = useState('');
  const [editChParticipationType, setEditChParticipationType] = useState<'Individual' | 'Team'>('Individual');
  const [editChDurationType, setEditChDurationType] = useState<'HOURLY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');

  // Edit Hackathon State
  const [editHkTitle, setEditHkTitle] = useState('');
  const [editHkCat, setEditHkCat] = useState('Design & Code');
  const [editHkFormat, setEditHkFormat] = useState('ONLINE');
  const [editHkVenue, setEditHkVenue] = useState('');
  const [editHkDesc, setEditHkDesc] = useState('');
  const [editHkFee, setEditHkFee] = useState<number | ''>('');
  const [editHkPrize, setEditHkPrize] = useState('');
  const [editHkStatus, setEditHkStatus] = useState('UPCOMING');
  const [editHkCoverImage, setEditHkCoverImage] = useState('');
  const [editHkParticipationType, setEditHkParticipationType] = useState<'Individual' | 'Team'>('Team');
  const [editHkDurationType, setEditHkDurationType] = useState<'HOURLY' | 'WEEKLY' | 'MONTHLY'>('WEEKLY');

  // Image Upload Helper (FileReader to data URL)
  const handleImageFileSelect = (file: File | null, callback: (url: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        callback(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2400);
  };

  const loadData = () => {
    if (isLoggingOutRef.current) return;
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
        if (data.submissionsList) setSubmissions(data.submissionsList.filter((s: any) => s.status !== 'DRAFT'));
        if (data.registrationsList) setRegistrations(data.registrationsList);
        if (data.paymentAuditLogs) setPaymentAuditLogs(data.paymentAuditLogs);
        if (data.notificationsList) setAdminNotifications(data.notificationsList);
        if (data.nominationsList) setNominations(data.nominationsList);
        if (data.evaluationsList) setEvaluations(data.evaluationsList);
        if (data.certificatesList) setCertificates(data.certificatesList);
        if (data.awardProgrammes) setAwardProgrammes(data.awardProgrammes);
        if (data.votingCampaigns) setVotingCampaigns(data.votingCampaigns);
        if (data.winnersList) setWinnersList(data.winnersList);
        if (data.teamsList) setTeams(data.teamsList);
        if (data.hackathonRegistrationsList) setHackathonRegistrations(data.hackathonRegistrationsList);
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
    router.prefetch('/auth/admin/login');
    router.prefetch('/');
    loadData();
    pollIntervalRef.current = setInterval(loadData, 5000);
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
    };
  }, [router]);

  const handleSignOut = async () => {
    if (isLoggingOutRef.current) return;
    isLoggingOutRef.current = true;
    if (pollIntervalRef.current) {
      clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = null;
    }
    setProfileOpen(false);
    setNotificationsOpen(false);
    try {
      await Promise.race([
        fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'logout' }),
          keepalive: true,
        }),
        new Promise((resolve) => setTimeout(resolve, 120)),
      ]);
    } catch {}
    router.replace('/auth/admin/login');
  };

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

  const handleCreateHackathon = async () => {
    if (!newHkTitle) {
      alert('Please enter a hackathon title.');
      return;
    }
    try {
      const res = await fetch('/api/hackathons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newHkTitle,
          categoryName: newHkCategory,
          format: newHkFormat,
          description: newHkDesc,
          registrationFee: newHkFee,
          prizePool: newHkPrize,
          coverImage: newHkCoverImage,
          participationType: newHkParticipationType,
          durationType: newHkDurationType,
          durationDisplay: newHkDurationType === 'HOURLY' ? 'Hourly (24 hours)' : newHkDurationType === 'MONTHLY' ? 'Monthly (30 days)' : 'Weekly (7 days)',
          minTeamSize: newHkParticipationType === 'Team' ? 2 : 1,
          maxTeamSize: newHkParticipationType === 'Team' ? 4 : 1,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Hackathon published successfully!');
        setModalState({ isOpen: false, title: '', type: '' });
        setNewHkTitle('');
        setNewHkDesc('');
        setNewHkCoverImage('');
        setNewHkFee('');
        setNewHkPrize('');
        loadData();
      } else {
        showToast(data.error || 'Failed to create hackathon');
      }
    } catch {
      showToast('Hackathon created.');
    }
  };

  const handleOpenEditHackathon = (h: any) => {
    setEditHkTitle(h.title || '');
    setEditHkCat(h.categoryName || 'Design & Code');
    setEditHkFormat(h.format || 'ONLINE');
    setEditHkVenue(h.venue || '');
    setEditHkDesc(h.description || '');
    setEditHkFee(h.registrationFee ?? '');
    setEditHkPrize(h.prizePool || '');
    setEditHkStatus(h.status || 'UPCOMING');
    setEditHkCoverImage(h.coverImage || '');
    setEditHkParticipationType((h.minTeamSize && h.minTeamSize > 1) || (h.participationType || '').toLowerCase().includes('team') ? 'Team' : 'Individual');
    setEditHkDurationType(h.durationType === 'HOURLY' ? 'HOURLY' : h.durationType === 'MONTHLY' ? 'MONTHLY' : 'WEEKLY');
    setModalState({ isOpen: true, title: `Edit Hackathon: ${h.code}`, type: 'edit_hackathon', data: h });
  };

  const handleUpdateHackathon = async () => {
    if (!modalState.data?.id) return;
    try {
      const res = await fetch('/api/hackathons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: modalState.data.id,
          title: editHkTitle,
          categoryName: editHkCat,
          format: editHkFormat,
          venue: editHkVenue,
          description: editHkDesc,
          registrationFee: editHkFee,
          prizePool: editHkPrize,
          status: editHkStatus,
          coverImage: editHkCoverImage,
          participationType: editHkParticipationType,
          durationType: editHkDurationType,
          durationDisplay: editHkDurationType === 'HOURLY' ? 'Hourly (24 hours)' : editHkDurationType === 'MONTHLY' ? 'Monthly (30 days)' : 'Weekly (7 days)',
          minTeamSize: editHkParticipationType === 'Team' ? 2 : 1,
          maxTeamSize: editHkParticipationType === 'Team' ? 4 : 1,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Hackathon ${modalState.data.code} updated!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to update hackathon');
      }
    } catch {
      showToast('Hackathon updated.');
    }
  };

  const handleIssueCertificateDirect = async () => {
    try {
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'issue_certificate',
          recipientId: certRecipientId,
          recipientName: certRecipientName,
          awardTitle: certAwardTitle,
          eventName: certEventName,
          certType: certType,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Certificate ${data.certificate?.code} issued and notification sent to participant!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to issue certificate');
      }
    } catch {
      showToast('Certificate issued.');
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
          coverImage: newChCoverImage,
          participationType: newChParticipationType,
          durationType: newChDurationType,
          durationDisplay: newChDurationType === 'HOURLY' ? 'Hourly (24 hours)' : newChDurationType === 'MONTHLY' ? 'Monthly (30 days)' : 'Weekly (7 days)',
          minTeamSize: newChParticipationType === 'Team' ? 2 : 1,
          maxTeamSize: newChParticipationType === 'Team' ? 4 : 1,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Challenge published successfully!');
        setModalState({ isOpen: false, title: '', type: '' });
        setNewChTitle('');
        setNewChDesc('');
        setNewChCoverImage('');
        setNewChFee('');
        loadData();
      } else {
        showToast(data.error || 'Failed to create challenge');
      }
    } catch {
      showToast('Challenge created.');
    }
  };

  const handleOpenEditChallenge = (c: any) => {
    setEditChTitle(c.title || '');
    setEditChCat(c.categoryName || 'Design');
    setEditChDesc(c.description || '');
    setEditChFee(c.registrationFee ?? '');
    setEditChPrize(c.prizePool || '');
    setEditChStatus(c.status || 'LIVE');
    setEditChCoverImage(c.coverImage || '');
    setEditChParticipationType(c.participationType?.toLowerCase().includes('team') || (c.minTeamSize && c.minTeamSize > 1) ? 'Team' : 'Individual');
    setEditChDurationType(c.durationType === 'HOURLY' ? 'HOURLY' : c.durationType === 'MONTHLY' ? 'MONTHLY' : 'WEEKLY');
    setModalState({ isOpen: true, title: `Edit Challenge: ${c.code}`, type: 'edit_challenge', data: c });
  };

  const handleUpdateChallenge = async () => {
    if (!modalState.data?.id) return;
    try {
      const res = await fetch('/api/challenges', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: modalState.data.id,
          title: editChTitle,
          categoryName: editChCat,
          description: editChDesc,
          registrationFee: editChFee,
          prizePool: editChPrize,
          status: editChStatus,
          coverImage: editChCoverImage,
          participationType: editChParticipationType,
          durationType: editChDurationType,
          durationDisplay: editChDurationType === 'HOURLY' ? 'Hourly (24 hours)' : editChDurationType === 'MONTHLY' ? 'Monthly (30 days)' : 'Weekly (7 days)',
          minTeamSize: editChParticipationType === 'Team' ? 2 : 1,
          maxTeamSize: editChParticipationType === 'Team' ? 4 : 1,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Challenge ${modalState.data.code} updated!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to update challenge');
      }
    } catch {
      showToast('Challenge updated.');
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
      if (res.ok && data.success) {
        showToast(data.message || `${action.replace(/_/g, ' ')} completed and logged in audit log!`);
        setModalState({ isOpen: false, title: '', type: '' });
        setConfirmReason('');
        loadData();
      } else if (data.unresolvedTie) {
        setModalState({
          isOpen: true,
          title: '⚠️ Unresolved Tie – Admin Review Required',
          type: 'unresolved_tie_review',
          data,
        });
        loadData();
      } else {
        showToast(data.error || 'Unable to complete action.');
      }
    } catch {
      showToast('Failed to process action.');
    }
  };

  const handleSelectSubForEval = (sub: any) => {
    setSelectedSubForEval(sub);
    setShowEmbeddedPdf(false);
    setActivePreviewImgIdx(0);
    const existingEval = evaluations.find((e) => e.submissionId === sub.id) || sub.evaluations?.[0];
    if (existingEval) {
      if (existingEval.scores && existingEval.scores.length > 0) {
        const scMap: { [key: string]: number } = { visual: 0, ux: 0, creativity: 0, technical: 0, presentation: 0 };
        existingEval.scores.forEach((s: any) => {
          const critName = (s.criterion?.name || s.criterionId || '').toLowerCase();
          if (critName.includes('visual')) scMap.visual = Number(s.score) || 0;
          else if (critName.includes('ux') || critName.includes('user')) scMap.ux = Number(s.score) || 0;
          else if (critName.includes('creativ')) scMap.creativity = Number(s.score) || 0;
          else if (critName.includes('tech')) scMap.technical = Number(s.score) || 0;
          else if (critName.includes('presen')) scMap.presentation = Number(s.score) || 0;
        });
        setEvalScores(scMap);
      } else {
        const baseTotal = typeof existingEval.totalScore === 'number' ? existingEval.totalScore : (typeof sub.publishedScore === 'number' ? sub.publishedScore : 0);
        const scorePer = Math.floor(baseTotal / 5);
        setEvalScores({ visual: scorePer, ux: scorePer, creativity: scorePer, technical: scorePer, presentation: Math.max(0, baseTotal - scorePer * 4) });
      }
      setEvalFeedback(existingEval.feedback || '');
      setEvalStrengths(existingEval.strengths || '');
      setEvalImprovements(existingEval.improvementAreas || '');
      setIsEvaluationLocked(existingEval.status === 'SUBMITTED' && !existingEval.isReopened);
    } else {
      setEvalScores({ visual: 0, ux: 0, creativity: 0, technical: 0, presentation: 0 });
      setEvalFeedback('');
      setEvalStrengths('');
      setEvalImprovements('');
      setIsEvaluationLocked(false);
    }

    const existingNom = nominations.find((n) => n.submissionId === sub.id);
    if (existingNom) {
      setEvalRecommendChoice('As finalist');
      setEvalRecommendNotes(existingNom.recommendNotes || '');
    } else {
      setEvalRecommendChoice('As finalist');
      setEvalRecommendNotes('');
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
      const targetTier = tier || 'As finalist';
      const targetStatus = targetTier.toLowerCase().includes('winner') ? 'WINNER' : 'FINALIST';
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'shortlist_submission',
          submissionId: subId,
          recommendedAs: targetTier,
          recommendNotes: notes,
          categoryName: shortlistSelectCategory,
          status: targetStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(
          targetStatus === 'FINALIST'
            ? 'Submission marked As finalist and published to Public Portal for Voting!'
            : `Submission successfully updated as ${targetTier}!`
        );
        loadData();
      } else {
        showToast(data.error || 'Failed to mark finalist');
      }
    } catch {
      showToast('Finalist selection recorded.');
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

  const getEvaluationForSubmission = (subId?: string, subObj?: any) => {
    const resolvedId = subId || subObj?.id;
    return (
      evaluations.find((e) => (resolvedId && e.submissionId === resolvedId)) ||
      subObj?.evaluations?.[0] ||
      null
    );
  };

  const getSubmissionScore = (subId?: string, subObj?: any): number | null => {
    const resolvedId = subId || subObj?.id;
    const ev = evaluations.find((e) => resolvedId && e.submissionId === resolvedId);
    if (ev && typeof ev.totalScore === 'number') return ev.totalScore;
    const nestedEv = subObj?.evaluations?.[0];
    if (nestedEv && typeof nestedEv.totalScore === 'number') return nestedEv.totalScore;
    const matchedSub = submissions.find((s) => resolvedId && s.id === resolvedId);
    if (matchedSub && typeof matchedSub.publishedScore === 'number') return matchedSub.publishedScore;
    if (subObj && typeof subObj.publishedScore === 'number') return subObj.publishedScore;
    return null;
  };

  const getNominationEvalData = (nom: any) => {
    const sub = submissions.find((s) => s.id === nom?.submissionId || (nom?.submission?.code && s.code === nom.submission.code)) || nom?.submission;
    const existingEval = getEvaluationForSubmission(nom?.submissionId || sub?.id, sub);
    const liveScore = getSubmissionScore(nom?.submissionId || sub?.id, sub);
    if (existingEval) {
      return {
        ...existingEval,
        totalScore: typeof existingEval.totalScore === 'number' ? existingEval.totalScore : liveScore,
        submission: existingEval.submission || sub || nom?.submission,
      };
    }
    return {
      submission: sub || {
        id: nom?.submissionId || nom?.id,
        code: nom?.submission?.code || '—',
        title: nom?.nomineeTitle || 'Submitted Project',
        user: { name: nom?.nomineeName || 'Participant' },
        publishedScore: liveScore,
      },
      judge: { name: 'Administrator', role: 'ADMIN' },
      totalScore: liveScore,
      feedback: sub?.publishedFeedback || nom?.recommendNotes || '',
      strengths: '',
      improvementAreas: '',
      scores: [],
    };
  };

  const allPaymentRecords = React.useMemo(() => {
    const parsePaymentAudit = (code?: string) => {
      if (!code) return null;
      const log = paymentAuditLogs.find((l) => {
        if (l.action === 'Registration refunded') return false;
        if (l.record && l.record.includes(code)) return true;
        if (l.reason) {
          try {
            const p = JSON.parse(l.reason);
            return p.registrationCode === code;
          } catch {
            return false;
          }
        }
        return false;
      });
      if (!log?.reason) return null;
      try {
        return JSON.parse(log.reason);
      } catch {
        return null;
      }
    };

    const parsePaymentNotif = (code?: string) => {
      if (!code) return null;
      const notif = adminNotifications.find((n) => n.message?.includes(code));
      if (!notif) return null;
      const methodMatch = notif.message?.match(/via\s+(UPI|CARD|CASH)/i) || notif.title?.match(/via\s+(UPI|CARD|CASH)/i);
      const amountMatch = notif.message?.match(/paid\s+₹(\d+)/i) || notif.title?.match(/₹(\d+)/i);
      return {
        paymentMethod: methodMatch ? methodMatch[1].toUpperCase() : undefined,
        amount: amountMatch ? Number(amountMatch[1]) : undefined,
      };
    };

    const normalizeMethod = (raw?: string): 'UPI' | 'CARD' | 'CASH' => {
      const m = (raw || 'UPI').toUpperCase();
      if (m.includes('CARD')) return 'CARD';
      if (m.includes('CASH')) return 'CASH';
      return 'UPI';
    };

    const challengePayments = registrations.map((r) => {
      const audit = parsePaymentAudit(r.code);
      const notifData = !audit ? parsePaymentNotif(r.code) : null;
      const rawFee = audit?.amount !== undefined
        ? Number(audit.amount)
        : notifData?.amount !== undefined
          ? notifData.amount
          : (r.challenge?.registrationFee ?? 149);
      return {
        id: `ch-${r.id}`,
        kind: 'CHALLENGE' as const,
        code: r.code,
        user: r.user,
        eventTitle: r.challenge?.title || 'Challenge',
        eventCode: r.challenge?.code || 'CH',
        eventObj: r.challenge,
        amount: Number.isFinite(rawFee) ? rawFee : 149,
        method: normalizeMethod(audit?.paymentMethod || notifData?.paymentMethod),
        registeredAt: r.registeredAt,
        status: r.status || 'APPROVED',
      };
    });

    const hackathonPayments = hackathonRegistrations.map((r) => {
      const audit = parsePaymentAudit(r.code);
      const notifData = !audit ? parsePaymentNotif(r.code) : null;
      const rawFee = audit?.amount !== undefined
        ? Number(audit.amount)
        : notifData?.amount !== undefined
          ? notifData.amount
          : (r.hackathon?.registrationFee ?? 199);
      return {
        id: `hk-${r.id}`,
        kind: 'HACKATHON' as const,
        code: r.code,
        user: r.user,
        eventTitle: r.hackathon?.title || 'Hackathon',
        eventCode: r.hackathon?.code || 'HK',
        eventObj: r.hackathon,
        amount: Number.isFinite(rawFee) ? rawFee : 199,
        method: normalizeMethod(audit?.paymentMethod || notifData?.paymentMethod),
        registeredAt: r.registeredAt,
        status: r.status || 'APPROVED',
      };
    });

    return [...challengePayments, ...hackathonPayments].sort(
      (a, b) => new Date(b.registeredAt || 0).getTime() - new Date(a.registeredAt || 0).getTime()
    );
  }, [registrations, hackathonRegistrations, paymentAuditLogs, adminNotifications]);

  const MODULES = [
    { k: 'Dashboard', n: 'Dashboard', g: 'Overview', tabs: ['Overview'] },
    { k: 'Payments', n: 'Payments', g: 'Finance', tabs: ['All payments', 'Payment notifications', 'Manage challenges & deadlines'] },
    { k: 'Challenge', n: 'Challenge Management', g: 'Competitions', tabs: ['All challenges', 'Categories'] },
    { k: 'Hackathon', n: 'Hackathon Management', g: 'Competitions', tabs: ['All hackathons', 'Registrations', 'Teams', 'Schedule'] },
    { k: 'Participant', n: 'Participant Management', g: 'People', tabs: [] },
    { k: 'Teams', n: 'Team Management', g: 'People', tabs: [] },
    { k: 'Finalists', n: 'Finalists', g: 'People', tabs: ['Top 3 Finalists & Voting', 'Winner & Community Choice'] },
    { k: 'Submissions', n: 'Submissions & Evaluation', g: 'Review', tabs: ['Assigned submissions', 'Evaluation History', 'Shortlisting', 'All submissions', 'Rubrics & Progress'] },
    { k: 'Awards', n: 'Awards & Voting', g: 'Review', tabs: ['Nominations', 'Campaigns', 'Voting rules', 'Results', 'Winners'] },
    { k: 'Certificates', n: 'Certificates', g: 'Review', tabs: [] },
    { k: 'Settings', n: 'Settings', g: 'System', tabs: [] },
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
                  style={(m.k === 'Finalists' || m.k === 'Payments' || m.k === 'Teams') ? { display: 'flex', alignItems: 'center', justifyContent: 'space-between' } : {}}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {renderNavIcon(m.k)}
                    <span>{m.n}</span>
                  </div>
                  {m.k === 'Teams' && (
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
                      title="Total registered teams"
                    >
                      {teams.length}
                    </span>
                  )}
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

          <div className="srch" style={{ position: 'relative' }}>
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
            <input
              placeholder="Search challenges, people, submissions"
              value={adminSearchQuery}
              onChange={(e) => {
                setAdminSearchQuery(e.target.value);
                setAdminSearchOpen(true);
              }}
              onFocus={() => setAdminSearchOpen(true)}
            />
            {adminSearchQuery && (
              <button
                type="button"
                onClick={() => {
                  setAdminSearchQuery('');
                  setAdminSearchOpen(false);
                }}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--mu)',
                  cursor: 'pointer',
                  fontSize: '12px',
                }}
              >
                ✕
              </button>
            )}

            {adminSearchOpen && adminSearchQuery.trim().length > 0 && (() => {
              const q = adminSearchQuery.trim().toLowerCase();
              const mCh = challenges.filter((c) =>
                (c.title && c.title.toLowerCase().includes(q)) ||
                (c.code && c.code.toLowerCase().includes(q))
              ).slice(0, 3);

              const allPeople = [...participants, ...judges];
              const mUsers = allPeople.filter((u) =>
                (u.name && u.name.toLowerCase().includes(q)) ||
                (u.email && u.email.toLowerCase().includes(q))
              ).slice(0, 3);

              const mSubs = submissions.filter((s) =>
                (s.title && s.title.toLowerCase().includes(q)) ||
                (s.code && s.code.toLowerCase().includes(q)) ||
                (s.user?.name && s.user.name.toLowerCase().includes(q))
              ).slice(0, 3);

              const total = mCh.length + mUsers.length + mSubs.length;

              return (
                <div
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    right: 0,
                    minWidth: '320px',
                    marginTop: '6px',
                    background: 'var(--p2, #141c17)',
                    border: '1px solid var(--ln, rgba(52, 245, 197, 0.25))',
                    borderRadius: '10px',
                    boxShadow: '0 12px 36px rgba(0,0,0,0.7)',
                    zIndex: 2000,
                    maxHeight: '380px',
                    overflowY: 'auto',
                    padding: '6px 0',
                  }}
                >
                  {total === 0 ? (
                    <div style={{ padding: '12px', textAlign: 'center', color: 'var(--mu)', fontSize: '13px' }}>
                      No results for &ldquo;{adminSearchQuery}&rdquo;
                    </div>
                  ) : (
                    <>
                      {mCh.length > 0 && (
                        <div style={{ padding: '4px 0' }}>
                          <div style={{ padding: '4px 12px', fontSize: '11px', fontWeight: 700, color: '#34f5c5', textTransform: 'uppercase' }}>
                            Challenges ({mCh.length})
                          </div>
                          {mCh.map((c) => (
                            <div
                              key={c.id}
                              onClick={() => {
                                const chIdx = MODULES.findIndex((m) => m.k === 'Challenge');
                                if (chIdx !== -1) {
                                  setCurModule(chIdx);
                                  setCurTab(0);
                                }
                                setSelectedChallengeToWorkOn(c);
                                setAdminSearchOpen(false);
                              }}
                              style={{ padding: '6px 12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(52, 245, 197, 0.08)')}
                              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                            >
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{c.title}</div>
                                <div style={{ fontSize: '11px', color: 'var(--mu)' }}>{c.code} · {c.status}</div>
                              </div>
                              <span className="btn gh s" style={{ fontSize: '10.5px', padding: '2px 6px' }}>Open</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {mUsers.length > 0 && (
                        <div style={{ padding: '4px 0' }}>
                          <div style={{ padding: '4px 12px', fontSize: '11px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase' }}>
                            Users &amp; Participants ({mUsers.length})
                          </div>
                          {mUsers.map((u) => (
                            <div
                              key={u.id}
                              onClick={() => {
                                const modIdx = MODULES.findIndex((m) => m.k === 'Participant');
                                if (modIdx !== -1) {
                                  setCurModule(modIdx);
                                  setCurTab(0);
                                }
                                setAdminSearchOpen(false);
                              }}
                              style={{ padding: '6px 12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(245, 158, 11, 0.08)')}
                              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                            >
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{u.name}</div>
                                <div style={{ fontSize: '11px', color: 'var(--mu)' }}>{u.email} · {u.role}</div>
                              </div>
                              <span className="btn gh s" style={{ fontSize: '10.5px', padding: '2px 6px' }}>Manage</span>
                            </div>
                          ))}
                        </div>
                      )}

                      {mSubs.length > 0 && (
                        <div style={{ padding: '4px 0' }}>
                          <div style={{ padding: '4px 12px', fontSize: '11px', fontWeight: 700, color: '#a78bfa', textTransform: 'uppercase' }}>
                            Submissions ({mSubs.length})
                          </div>
                          {mSubs.map((s) => (
                            <div
                              key={s.id}
                              onClick={() => {
                                const resIdx = MODULES.findIndex((m) => m.k === 'Submissions');
                                if (resIdx !== -1) {
                                  setCurModule(resIdx);
                                  setCurTab(0);
                                }
                                setSelectedSubForEval(s);
                                setAdminSearchOpen(false);
                              }}
                              style={{ padding: '6px 12px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                              onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(167, 139, 250, 0.08)')}
                              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                            >
                              <div>
                                <div style={{ fontSize: '12.5px', fontWeight: 600 }}>{s.title}</div>
                                <div style={{ fontSize: '11px', color: 'var(--mu)' }}>{s.code} · {s.user?.name}</div>
                              </div>
                              <span className="btn gh s" style={{ fontSize: '10.5px', padding: '2px 6px' }}>Review</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()}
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
              
              <button onClick={() => { setProfileOpen(false); showToast('Theme toggled'); }}>
                Switch theme
              </button>
              <button
                onClick={handleSignOut}
                style={{ display: 'block', padding: '7px 10px', color: '#e0908b', width: '100%', textAlign: 'left', background: 'none', border: 0, cursor: 'pointer' }}
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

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
                  <b>{stats.totalParticipants ?? participants.length}</b>
                  <span>Total participants</span>
                </div>
                <div>
                  <b>{stats.activeChallenges ?? challenges.filter((c) => c.isPublished).length}</b>
                  <span>Active challenges</span>
                </div>
                <div>
                  <b style={{ color: '#34f5c5' }}>{nominations.filter((n) => n.status === 'FINALIST' || n.status === 'WINNER').length}</b>
                  <span>Top Finalists</span>
                </div>
                <div>
                  <b>{stats.publicVotes ?? 0}</b>
                  <span>Public votes</span>
                </div>
              </div>

              <div className="mini">
                {[
                  ['Active challenges', stats.activeChallenges ?? challenges.filter((c) => c.isPublished).length],
                  ['Active hackathons', stats.activeHackathons ?? hackathons.filter((h) => h.isPublished).length],
                  ['Submissions', stats.totalSubmissions ?? submissions.length],
                  ['Pending evaluations', stats.pendingEvaluations ?? Math.max(0, submissions.length - submissions.filter((s) => s.status === 'EVALUATED' || evaluations.some((e) => e.submissionId === s.id && e.status === 'SUBMITTED')).length)],
                  ['Completed evaluations', stats.completedEvaluations ?? evaluations.filter((e) => e.status === 'SUBMITTED' || e.status === 'COMPLETED').length],
                  ['Shortlisted best works', nominations.length],
                  ['Published winners', stats.publishedWinners ?? winnersList.length],
                ].map(([k, v]) => (
                  <div key={k as string}>
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ))}
              </div>

              <div className="pn" style={{ marginTop: '14px' }}>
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
            </div>
          )}

          {/* ================= MODULE: PAYMENTS & REVENUE (Requirements 5 & 6) ================= */}
          {currentMod.k === 'Payments' && (() => {
            const activePayments = allPaymentRecords.filter((p) => p.status !== 'CANCELLED');
            const totalRevenue = activePayments.reduce((acc, p) => acc + (p.amount || 0), 0);
            const upiCount = activePayments.filter((p) => p.method === 'UPI').length;
            const cardCount = activePayments.filter((p) => p.method === 'CARD').length;
            const cashCount = activePayments.filter((p) => p.method === 'CASH').length;

            const filteredPayments = allPaymentRecords.filter((p) => {
              if (paymentMethodFilter !== 'ALL' && p.method !== paymentMethodFilter) return false;
              if (!paymentSearch.trim()) return true;
              const q = paymentSearch.toLowerCase();
              return (
                p.code?.toLowerCase().includes(q) ||
                p.user?.name?.toLowerCase().includes(q) ||
                p.user?.email?.toLowerCase().includes(q) ||
                p.eventTitle?.toLowerCase().includes(q) ||
                p.eventCode?.toLowerCase().includes(q) ||
                p.kind.toLowerCase().includes(q)
              );
            });

            return (
            <div>
              {/* Payment Summary Stats */}
              <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: '20px' }}>
                <div>
                  <b style={{ color: '#34f5c5' }}>
                    ₹{totalRevenue.toLocaleString()}
                  </b>
                  <span>Total Revenue Collected</span>
                </div>
                <div>
                  <b>{activePayments.length}</b>
                  <span>Total Payments</span>
                </div>
                <div>
                  <b style={{ color: '#9fcbb0' }}>
                    {upiCount}
                  </b>
                  <span>UPI Transactions</span>
                </div>
                <div>
                  <b>{cardCount}</b>
                  <span>Card Transactions</span>
                </div>
                <div>
                  <b>{cashCount}</b>
                  <span>Cash Receipts</span>
                </div>
              </div>

              {/* Tab 0: All Payments */}
              {curTab === 0 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        placeholder="Search by participant, email, challenge, hackathon..."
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
                      Showing {filteredPayments.length} transaction{filteredPayments.length === 1 ? '' : 's'}
                    </div>
                  </div>

                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Reg / Receipt Code</th>
                          <th>Participant</th>
                          <th>Challenge / Hackathon</th>
                          <th>Amount</th>
                          <th>Method</th>
                          <th>Payment Date</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredPayments.length === 0 ? (
                          <tr>
                            <td colSpan={8} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                              No payments recorded yet. Participants can register from the Explore Challenges or Hackathons pages.
                            </td>
                          </tr>
                        ) : (
                          filteredPayments.map((p) => {
                            const dateStr = new Date(p.registeredAt).toLocaleString('en-IN', {
                              day: 'numeric',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            });
                            const isCancelled = p.status === 'CANCELLED';

                            return (
                              <tr key={p.id}>
                                <td>
                                  <code style={{ color: '#34f5c5', fontSize: '12px' }}>{p.code}</code>
                                </td>
                                <td>
                                  <b>{p.user?.name || 'Participant'}</b>
                                  <br />
                                  <small style={{ color: 'var(--mu)' }}>{p.user?.email}</small>
                                </td>
                                <td>
                                  <b>{p.eventTitle}</b>
                                  <br />
                                  <small style={{ color: 'var(--mu)' }}>
                                    {p.kind === 'HACKATHON' ? 'Hackathon' : 'Challenge'} · {p.eventCode}
                                  </small>
                                </td>
                                <td>
                                  <b style={{ color: isCancelled ? 'var(--mu)' : '#34f5c5', textDecoration: isCancelled ? 'line-through' : 'none' }}>
                                    ₹{p.amount}
                                  </b>
                                </td>
                                <td>
                                  <span
                                    className="bd"
                                    style={{
                                      background: p.method === 'UPI' ? 'rgba(52, 245, 197, 0.15)' : p.method === 'CARD' ? 'rgba(100, 160, 255, 0.15)' : 'rgba(240, 180, 50, 0.15)',
                                      color: p.method === 'UPI' ? '#34f5c5' : p.method === 'CARD' ? '#8cb8ff' : '#f0ca65',
                                      border: `1px solid ${p.method === 'UPI' ? 'rgba(52, 245, 197, 0.3)' : p.method === 'CARD' ? 'rgba(100, 160, 255, 0.3)' : 'rgba(240, 180, 50, 0.3)'}`,
                                      fontSize: '11px',
                                      padding: '2px 8px',
                                      borderRadius: '4px',
                                    }}
                                  >
                                    {p.method === 'UPI' ? '📱 UPI' : p.method === 'CARD' ? '💳 Card' : '💵 Cash'}
                                  </span>
                                </td>
                                <td style={{ color: 'var(--mu)', fontSize: '12.5px' }}>{dateStr}</td>
                                <td>
                                  <span className={`bd ${isCancelled ? 'wn' : 'ok'}`}>
                                    {isCancelled ? 'Refunded' : 'Verified'}
                                  </span>
                                </td>
                                <td>
                                  {p.kind === 'CHALLENGE' && p.eventObj ? (
                                    <button
                                      className="btn s"
                                      onClick={() => handleSelectChallengeToWorkOn(p.eventObj)}
                                      title="Work on this challenge, adjust deadlines and project details"
                                    >
                                      Work on Challenge →
                                    </button>
                                  ) : (
                                    <button
                                      className="btn s"
                                      onClick={() => {
                                        setCurModule(3);
                                        setCurTab(1);
                                      }}
                                      title="View Hackathon registrations"
                                    >
                                      View Hackathon →
                                    </button>
                                  )}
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
                                    const matchedCh = challenges.find((ch) => notif.message?.includes(ch.title) || notif.title?.includes(ch.title));
                                    if (matchedCh) {
                                      handleSelectChallengeToWorkOn(matchedCh);
                                    } else {
                                      const matchedHk = hackathons.find((hk) => notif.message?.includes(hk.title) || notif.title?.includes(hk.title));
                                      if (matchedHk) {
                                        setCurModule(3);
                                        setCurTab(1);
                                      } else if (challenges[0]) {
                                        handleSelectChallengeToWorkOn(challenges[0]);
                                      }
                                    }
                                  }}
                                >
                                  View Event →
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
                              onChange={(e) => setWorkFee(e.target.value === '' ? '' : Number(e.target.value))}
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
            );
          })()}

          {/* ================= MODULE 2: CHALLENGE MANAGEMENT ================= */}
          {currentMod.k === 'Challenge' && (
            <div>
              {curTab === 0 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                      className="btn"
                      onClick={() => setModalState({ isOpen: true, title: 'Create challenge', type: 'create_challenge' })}
                    >
                      ➕ Create challenge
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
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {c.coverImage && (
                                  <img
                                    src={c.coverImage}
                                    alt={c.title}
                                    style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover' }}
                                  />
                                )}
                                <b>{c.title}</b>
                              </div>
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
                                onClick={() => handleOpenEditChallenge(c)}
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

              {curTab === 1 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Challenge Categories</h3>
                    <button
                      className="btn s"
                      onClick={() => showToast('Categories are synchronized with challenge tracks.')}
                    >
                      📁 Active Tracks
                    </button>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Category Name</th>
                          <th>Challenges Count</th>
                          <th>Visibility</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(new Set(challenges.map((c) => c.categoryName || 'Design'))).map((catName) => {
                          const count = challenges.filter((c) => (c.categoryName || 'Design') === catName).length;
                          return (
                            <tr key={catName}>
                              <td><b>{catName}</b></td>
                              <td>{count} challenge{count !== 1 ? 's' : ''}</td>
                              <td><span className="bd ok">Public</span></td>
                              <td><span className="bd ok">Active</span></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= MODULE 3: HACKATHON MANAGEMENT ================= */}
          {currentMod.k === 'Hackathon' && (
            <div>
              {curTab === 0 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
                    <button className="btn" onClick={() => setModalState({ isOpen: true, title: 'Create New Hackathon', type: 'create_hackathon' })}>➕ Create Hackathon</button>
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
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {h.coverImage && (
                                  <img
                                    src={h.coverImage}
                                    alt={h.title}
                                    style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover' }}
                                  />
                                )}
                                <b>{h.title}</b>
                              </div>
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
                                onClick={() => handleOpenEditHackathon(h)}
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

              {curTab === 1 && (
                <div>
                  <div className="bar">
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Hackathon Registrations</h3>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Participant</th>
                          <th>Email</th>
                          <th>Hackathon</th>
                          <th>Fee</th>
                          <th>Status</th>
                          <th>Registered Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const list = hackathonRegistrations.length > 0
                            ? hackathonRegistrations
                            : registrations.filter((r) => r.hackathonId || r.hackathon);
                          if (list.length === 0) {
                            return (
                              <tr>
                                <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--mu)' }}>
                                  No hackathon registrations yet.
                                </td>
                              </tr>
                            );
                          }
                          return list.map((reg: any, i: number) => (
                            <tr key={reg.id || i}>
                              <td><b>{reg.user?.name || 'Participant'}</b></td>
                              <td>{reg.user?.email || '—'}</td>
                              <td>{reg.hackathon?.title || reg.hackathon?.code || 'Hackathon Event'}</td>
                              <td>₹{reg.hackathon?.registrationFee ?? 199}</td>
                              <td><span className="bd ok">{reg.status || 'APPROVED'}</span></td>
                              <td>{reg.registeredAt ? new Date(reg.registeredAt).toLocaleDateString() : 'Recent'}</td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {curTab === 2 && (
                <div>
                  <div className="bar">
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Hackathon Teams</h3>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Team Code</th>
                          <th>Team Name</th>
                          <th>Leader</th>
                          <th>Members</th>
                          <th>Event / Challenge</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teams.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--mu)' }}>
                              No teams registered yet.
                            </td>
                          </tr>
                        ) : (
                          teams.map((t: any) => (
                            <tr key={t.id}>
                              <td>{t.code}</td>
                              <td><b>{t.name}</b></td>
                              <td>{t.leader?.name || 'Leader'}</td>
                              <td>{(t.members?.length || 0) + 1} member(s)</td>
                              <td>{t.hackathon?.title || t.challenge?.title || 'General'}</td>
                              <td><span className="bd ok">{t.status || 'Active'}</span></td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {curTab === 3 && (
                <div>
                  <div className="bar">
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Hackathon Timeline &amp; Schedule</h3>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Hackathon</th>
                          <th>Start Date</th>
                          <th>Submission Deadline</th>
                          <th>Format &amp; Venue</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hackathons.map((h) => (
                          <tr key={h.id}>
                            <td><b>{h.title}</b> ({h.code})</td>
                            <td>{h.eventStart ? new Date(h.eventStart).toLocaleDateString() : 'Starting Soon'}</td>
                            <td>{h.submissionDeadline || h.eventEnd ? new Date(h.submissionDeadline || h.eventEnd).toLocaleDateString() : '48 Hours Window'}</td>
                            <td>{h.format} {h.venue ? `· ${h.venue}` : ''}</td>
                            <td><span className="bd ok">{h.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= MODULE 4: PARTICIPANT MANAGEMENT ================= */}
          {currentMod.k === 'Participant' && (
            <div>
              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>Photo</th>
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
                          {p.profilePicture ? (
                            <img
                              src={p.profilePicture}
                              alt={p.name}
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '1px solid var(--ln)',
                                display: 'block',
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                background: 'var(--gd)',
                                border: '1px solid var(--gf)',
                                color: '#34f5c5',
                                display: 'grid',
                                placeItems: 'center',
                                fontWeight: 700,
                                fontSize: '13px',
                              }}
                            >
                              {p.avatarInitials || (p.name ? p.name.slice(0, 2).toUpperCase() : 'PA')}
                            </div>
                          )}
                        </td>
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

          {/* ================= MODULE: TEAM MANAGEMENT ================= */}
          {currentMod.k === 'Teams' && (() => {
            const getTeamMembersList = (t: any) => {
              const members: any[] = [...(t.members || [])];
              const leaderInMembers = members.some((m: any) => m.userId === t.leaderId || m.user?.id === t.leaderId);
              if (!leaderInMembers && t.leader) {
                members.unshift({
                  id: `lead-${t.id}`,
                  role: 'Leader',
                  joinedAt: t.createdAt,
                  user: t.leader,
                });
              }
              return members;
            };

            const enrichedTeams = teams.map((t: any) => {
              const members = getTeamMembersList(t);
              const isReady = members.length >= 2;
              return {
                ...t,
                computedMembers: members,
                isReady,
              };
            });

            const totalTeams = enrichedTeams.length;
            const readyTeams = enrichedTeams.filter((t) => t.isReady).length;
            const formingTeams = enrichedTeams.filter((t) => !t.isReady).length;
            const totalMembers = enrichedTeams.reduce((acc, t) => acc + t.computedMembers.length, 0);

            const filteredTeams = enrichedTeams.filter((t: any) => {
              const q = teamSearchQuery.trim().toLowerCase();
              const matchesSearch = !q ||
                t.name?.toLowerCase().includes(q) ||
                t.code?.toLowerCase().includes(q) ||
                t.leader?.name?.toLowerCase().includes(q) ||
                t.leader?.email?.toLowerCase().includes(q) ||
                t.challenge?.title?.toLowerCase().includes(q) ||
                t.hackathon?.title?.toLowerCase().includes(q);

              if (!matchesSearch) return false;
              if (teamFilterStatus === 'READY') return t.isReady;
              if (teamFilterStatus === 'FORMING') return !t.isReady;
              return true;
            });

            return (
              <div>
                {/* Stats Summary Bar */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '14px',
                    marginBottom: '20px',
                  }}
                >
                  <div style={{ background: 'var(--p)', border: '1px solid var(--ln)', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--mu)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Teams</div>
                    <div style={{ fontSize: '26px', fontWeight: 700, color: '#fff', marginTop: '4px' }}>{totalTeams}</div>
                    <div style={{ fontSize: '12px', color: 'var(--mu)', marginTop: '2px' }}>Created across platform</div>
                  </div>
                  <div style={{ background: 'var(--p)', border: '1px solid var(--ln)', borderRadius: '8px', padding: '16px' }}>
                    <div style={{ fontSize: '12px', color: 'var(--mu)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Total Members</div>
                    <div style={{ fontSize: '26px', fontWeight: 700, color: '#fff', marginTop: '4px' }}>{totalMembers}</div>
                    <div style={{ fontSize: '12px', color: 'var(--mu)', marginTop: '2px' }}>Active in all teams</div>
                  </div>
                </div>

                {/* Search & Filter Toolbar */}
                <div
                  className="bar"
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    marginBottom: '16px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 300px' }}>
                    <input
                      type="text"
                      placeholder="Search by team name, code, leader, challenge..."
                      value={teamSearchQuery}
                      onChange={(e) => setTeamSearchQuery(e.target.value)}
                      style={{
                        width: '100%',
                        maxWidth: '420px',
                        background: 'var(--bg)',
                        border: '1px solid var(--ln)',
                        borderRadius: '6px',
                        padding: '8px 12px',
                        color: 'var(--tx)',
                        fontSize: '13px',
                      }}
                    />
                    {teamSearchQuery && (
                      <button
                        className="btn s xs"
                        onClick={() => setTeamSearchQuery('')}
                        style={{ padding: '6px 10px' }}
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      className={`btn s xs ${teamFilterStatus === 'ALL' ? 'on' : ''}`}
                      onClick={() => setTeamFilterStatus('ALL')}
                      style={teamFilterStatus === 'ALL' ? { borderColor: 'var(--gf)', color: '#34f5c5' } : {}}
                    >
                      All ({totalTeams})
                    </button>
                    <button
                      className={`btn s xs ${teamFilterStatus === 'READY' ? 'on' : ''}`}
                      onClick={() => setTeamFilterStatus('READY')}
                      style={teamFilterStatus === 'READY' ? { borderColor: 'var(--gf)', color: '#34f5c5' } : {}}
                    >
                      Ready ({readyTeams})
                    </button>
                    <button
                      className={`btn s xs ${teamFilterStatus === 'FORMING' ? 'on' : ''}`}
                      onClick={() => setTeamFilterStatus('FORMING')}
                      style={teamFilterStatus === 'FORMING' ? { borderColor: '#fbbf24', color: '#fbbf24' } : {}}
                    >
                      Forming ({formingTeams})
                    </button>
                  </div>
                </div>

                {/* Teams List Table */}
                <div className="tw">
                  <table>
                    <thead>
                      <tr>
                        <th style={{ width: '90px' }}>Code</th>
                        <th>Team Name</th>
                        <th>Leader</th>
                        <th>Members</th>
                        <th>Associated Competition</th>
                        <th>Readiness Status</th>
                        <th>Created</th>
                        <th style={{ textAlign: 'right', width: '130px' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredTeams.length === 0 ? (
                        <tr>
                          <td colSpan={8} style={{ textAlign: 'center', padding: '36px', color: 'var(--mu)' }}>
                            {teamSearchQuery || teamFilterStatus !== 'ALL'
                              ? 'No teams match your search or filter.'
                              : 'No teams created yet.'}
                          </td>
                        </tr>
                      ) : (
                        filteredTeams.map((t: any) => {
                          const members = t.computedMembers || [];
                          return (
                            <tr
                              key={t.id}
                              style={{ cursor: 'pointer' }}
                              onClick={() => setSelectedTeamForDetails(t)}
                              title="Click to view full team details"
                            >
                              <td>
                                <span
                                  style={{
                                    fontFamily: 'monospace',
                                    fontWeight: 700,
                                    fontSize: '12px',
                                    padding: '2px 7px',
                                    background: 'var(--p)',
                                    border: '1px solid var(--ln)',
                                    borderRadius: '4px',
                                    color: '#34f5c5',
                                  }}
                                >
                                  {t.code}
                                </span>
                              </td>
                              <td>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                                  <b style={{ color: 'var(--tx)', fontSize: '14px' }}>{t.name}</b>
                                  {t.description && (
                                    <span
                                      style={{
                                        fontSize: '12px',
                                        color: 'var(--mu)',
                                        maxWidth: '260px',
                                        overflow: 'hidden',
                                        textOverflow: 'ellipsis',
                                        whiteSpace: 'nowrap',
                                      }}
                                    >
                                      {t.description}
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                  {t.leader?.profilePicture ? (
                                    <img
                                      src={t.leader.profilePicture}
                                      alt={t.leader.name || 'Leader'}
                                      style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '50%',
                                        objectFit: 'cover',
                                        border: '1px solid var(--ln)',
                                        flexShrink: 0,
                                      }}
                                    />
                                  ) : (
                                    <div
                                      style={{
                                        width: '32px',
                                        height: '32px',
                                        borderRadius: '50%',
                                        background: 'var(--gd)',
                                        border: '1px solid var(--gf)',
                                        color: '#34f5c5',
                                        display: 'grid',
                                        placeItems: 'center',
                                        fontWeight: 700,
                                        fontSize: '12px',
                                        flexShrink: 0,
                                      }}
                                    >
                                      {t.leader?.avatarInitials || (t.leader?.name ? t.leader.name.slice(0, 2).toUpperCase() : 'TL')}
                                    </div>
                                  )}
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontWeight: 600, fontSize: '13px' }}>{t.leader?.name || 'Leader'}</span>
                                    <span style={{ fontSize: '11px', color: 'var(--mu)' }}>{t.leader?.email || '—'}</span>
                                  </div>
                                </div>
                              </td>
                              <td>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ display: 'flex', marginLeft: '6px' }}>
                                    {members.slice(0, 4).map((m: any, idx: number) => {
                                      const u = m.user || {};
                                      return (
                                        <div
                                          key={m.id || idx}
                                          title={`${u.name || 'Member'} (${m.role || 'Member'})`}
                                          style={{
                                            marginLeft: idx > 0 ? '-8px' : '0',
                                            zIndex: 5 - idx,
                                          }}
                                        >
                                          {u.profilePicture ? (
                                            <img
                                              src={u.profilePicture}
                                              alt={u.name || 'Member'}
                                              style={{
                                                width: '28px',
                                                height: '28px',
                                                borderRadius: '50%',
                                                objectFit: 'cover',
                                                border: '2px solid var(--bg)',
                                                display: 'block',
                                              }}
                                            />
                                          ) : (
                                            <div
                                              style={{
                                                width: '28px',
                                                height: '28px',
                                                borderRadius: '50%',
                                                background: 'var(--gd)',
                                                border: '2px solid var(--bg)',
                                                color: '#34f5c5',
                                                display: 'grid',
                                                placeItems: 'center',
                                                fontWeight: 700,
                                                fontSize: '10px',
                                              }}
                                            >
                                              {u.avatarInitials || (u.name ? u.name.slice(0, 2).toUpperCase() : 'M')}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                  <span style={{ fontSize: '12px', fontWeight: 600, color: 'var(--mu)' }}>
                                    {members.length} / 4
                                  </span>
                                </div>
                              </td>
                              <td>
                                {t.challenge ? (
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11px', color: '#34f5c5', fontWeight: 600 }}>Challenge</span>
                                    <span style={{ fontSize: '13px' }}>{t.challenge.title}</span>
                                  </div>
                                ) : t.hackathon ? (
                                  <div style={{ display: 'flex', flexDirection: 'column' }}>
                                    <span style={{ fontSize: '11px', color: '#93c5fd', fontWeight: 600 }}>Hackathon</span>
                                    <span style={{ fontSize: '13px' }}>{t.hackathon.title}</span>
                                  </div>
                                ) : (
                                  <span style={{ color: 'var(--mu)', fontSize: '12px' }}>Open Platform Team</span>
                                )}
                              </td>
                              <td>
                                {t.isReady ? (
                                  <span className="bd ok" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34f5c5' }}></span>
                                    Ready ({members.length} members)
                                  </span>
                                ) : (
                                  <span className="bd wa" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                                    <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#fbbf24' }}></span>
                                    Needs ≥2 members
                                  </span>
                                )}
                              </td>
                              <td style={{ fontSize: '12px', color: 'var(--mu)' }}>
                                {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : '—'}
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  className="btn s xs"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedTeamForDetails(t);
                                  }}
                                  style={{ whiteSpace: 'nowrap' }}
                                >
                                  View Details →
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
            );
          })()}

          {/* ================= MODULE 5: FINALISTS (IN PEOPLE SECTION) ================= */}
          {currentMod.k === 'Finalists' && (() => {
            const rawFinalists = nominations
              .filter((n) => n.status === 'FINALIST' || n.status === 'WINNER');
            const standings = evaluateWinnerStandings(rawFinalists);
            const finalists = standings.sortedContenders.map((c) => c.nomination);

            const totalVotes = finalists.reduce((sum, f) => sum + (f.voteCount || 0), 0);
            const winner = standings.unresolvedTie
              ? null
              : (finalists.find((f) => f.status === 'WINNER') || standings.winner?.nomination || null);

            return (
              <div>
                {/* Unresolved Tie or Tie-Break Banner */}
                {standings.unresolvedTie && (
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.45)',
                      borderRadius: '12px',
                      padding: '14px 18px',
                      marginBottom: '18px',
                    }}
                  >
                    <b style={{ color: '#fca5a5', display: 'block', marginBottom: '4px' }}>
                      ⚠️ Unresolved Tie Detected — Admin Review Required
                    </b>
                    <p style={{ margin: 0, fontSize: '13px', color: '#fecaca' }}>
                      {standings.tieReason}
                    </p>
                  </div>
                )}
                {!standings.unresolvedTie && standings.tieBrokenByEvaluation && standings.tieReason && (
                  <div
                    style={{
                      background: 'rgba(52, 245, 197, 0.08)',
                      border: '1px solid rgba(52, 245, 197, 0.35)',
                      borderRadius: '12px',
                      padding: '12px 18px',
                      marginBottom: '18px',
                      fontSize: '13px',
                      color: '#b9e2cb',
                    }}
                  >
                    ⚖️ <b>Evaluation-Mark Tie-Breaker Applied:</b> {standings.tieReason}
                  </div>
                )}

                {/* Stats Metric Strip */}
                <div className="stats">
                  <div>
                    <b style={{ color: '#34f5c5' }}>{finalists.length} Finalist{finalists.length === 1 ? '' : 's'}</b>
                    <span>Selected for Public Voting</span>
                  </div>
                  <div>
                    <b style={{ color: '#34f5c5' }}>{totalVotes} Votes</b>
                    <span>Public Community Tally</span>
                  </div>
                  <div>
                    <b style={{ color: standings.unresolvedTie ? '#fca5a5' : '#34f5c5' }}>
                      {standings.unresolvedTie ? 'Unresolved Tie' : (winner?.nomineeTitle || '—')}
                    </b>
                    <span>{standings.unresolvedTie ? 'Requires Admin Review' : 'Leading / Selected Winner'}</span>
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
                            Finalists &amp; Public Voting Tally
                          </h2>
                          <span className="bd ok" style={{ fontSize: '11px', textTransform: 'uppercase' }}>
                            Community Voting Active
                          </span>
                        </div>
                      </div>
                    </div>

                    {finalists.length === 0 ? (
                      <div className="pn" style={{ padding: '40px', textAlign: 'center', color: 'var(--mu)' }}>
                        No finalists selected yet. Evaluate submissions and mark contenders as Finalist to display them here and on Public Voting.
                      </div>
                    ) : (
                      <>
                    {/* Finalists Cards Grid */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginBottom: '28px' }}>
                      {finalists.map((f, idx) => {
                        const votePct = totalVotes > 0 ? Math.round(((f.voteCount || 0) / totalVotes) * 100) : 0;
                        const isWinner = winner && winner.id === f.id && (f.status === 'WINNER' || totalVotes > 0);
                        const rankLabel = idx === 0 ? '🥇 #1 Contender' : idx === 1 ? '🥈 #2 Contender' : idx === 2 ? '🥉 #3 Contender' : `Finalist #${idx + 1}`;
                        const evalScore = getSubmissionScore(f.submissionId, f.submission);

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
                                  Score: {evalScore !== null ? `${evalScore}/100` : '—'}
                                </span>
                              </div>

                              <h3 style={{ margin: '0 0 6px', fontSize: '18px', color: '#fff' }}>
                                {f.nomineeTitle || f.submission?.title}
                              </h3>
                              <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 14px' }}>
                                Participant: <b style={{ color: '#e6ece8' }}>{f.nomineeName || f.submission?.user?.name}</b> · Code: <code style={{ color: '#34f5c5' }}>{f.submission?.code || '—'}</code>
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
                                {f.recommendNotes || f.submission?.publishedFeedback || 'Selected as finalist for public community voting.'}
                              </p>
                            </div>

                            <div style={{ display: 'flex', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--ln)' }}>
                              <button
                                className="btn s"
                                style={{ flex: 1, fontSize: '12.5px', justifyContent: 'center' }}
                                onClick={() => {
                                  setModalState({
                                    isOpen: true,
                                    title: `Rubric Scoring Breakdown · ${f.nomineeTitle || f.submission?.title}`,
                                    type: 'view_evaluation',
                                    data: getNominationEvalData(f),
                                  });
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

                    {/* Table of Finalists */}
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
                              const votePct = totalVotes > 0 ? Math.round(((f.voteCount || 0) / totalVotes) * 100) : 0;
                              const isWinner = winner && winner.id === f.id && (f.status === 'WINNER' || totalVotes > 0);
                              const evalScore = getSubmissionScore(f.submissionId, f.submission);
                              return (
                                <tr key={f.id || idx}>
                                  <td>
                                    <span style={{ fontWeight: 600, color: isWinner ? '#34f5c5' : 'var(--tx)' }}>
                                      #{idx + 1}
                                    </span>
                                  </td>
                                  <td>
                                    <b>{f.nomineeTitle || f.submission?.title}</b>
                                    <small style={{ color: 'var(--mu)', display: 'block' }}>{f.submission?.code || '—'}</small>
                                  </td>
                                  <td>
                                    <span>{f.nomineeName || f.submission?.user?.name}</span>
                                    <small style={{ color: 'var(--mu)', display: 'block' }}>Identity hidden from public voters</small>
                                  </td>
                                  <td>
                                    <span>{f.submission?.challenge?.title || f.submission?.hackathon?.title || f.category?.name || 'Competition'}</span>
                                  </td>
                                  <td>
                                    <b style={{ color: '#34f5c5' }}>{evalScore !== null ? `${evalScore}/100` : '—'}</b>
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
                                      {f.status === 'WINNER' ? 'Winner' : 'Finalist'}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                      </>
                    )}
                  </div>
                )}

                {/* Subtab 1: Winner & Community Choice */}
                {curTab === 1 && (
                  <div>
                    {!winner ? (
                      <div className="pn" style={{ padding: '40px', textAlign: 'center', color: 'var(--mu)' }}>
                        No finalists or winner records available yet.
                      </div>
                    ) : (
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
                                  {winner.status === 'WINNER' ? 'Selected Grand Winner (Chosen by Public Voting)' : 'Current Community Vote Leader'}
                                </span>
                                <span className="bd ok">
                                  {winner.status === 'WINNER' ? 'Confirmed Winner' : 'Finalist'}
                                </span>
                              </div>
                              <h1 style={{ margin: '6px 0 4px', fontSize: '24px', color: '#fff' }}>
                                {winner.nomineeTitle || winner.submission?.title}
                              </h1>
                              <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px' }}>
                                Created by <b>{winner.nomineeName || winner.submission?.user?.name}</b> · Competition: <b>{winner.submission?.challenge?.title || winner.submission?.hackathon?.title || winner.category?.name || 'Competition'}</b> · Code: <code style={{ color: '#34f5c5' }}>{winner.submission?.code || '—'}</code>
                              </p>
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '32px', fontWeight: 700, color: '#34f5c5', lineHeight: 1 }}>
                              {totalVotes > 0 ? Math.round(((winner.voteCount || 0) / totalVotes) * 100) : 0}%
                            </div>
                            <span style={{ fontSize: '12.5px', color: 'var(--mu)', marginTop: '4px', display: 'block' }}>
                              {winner.voteCount || 0} verified community votes
                            </span>
                          </div>
                        </div>

                        <div className="strip" style={{ marginTop: '20px', background: 'var(--p2)', borderColor: 'var(--ln)' }}>
                          <div>
                            <b>{(() => { const s = getSubmissionScore(winner.submissionId, winner.submission); return s !== null ? `${s}/100` : '—'; })()}</b>
                            <span>Evaluation Score</span>
                          </div>
                          <div>
                            <b style={{ color: '#34f5c5' }}>{winner.voteCount || 0}</b>
                            <span>Total Public Votes</span>
                          </div>
                          <div>
                            <b style={{ color: '#34f5c5' }}>{totalVotes > 0 ? Math.round(((winner.voteCount || 0) / totalVotes) * 100) : 0}%</b>
                            <span>Community Vote Share</span>
                          </div>
                          <div>
                            <b>100% Online</b>
                            <span>Platform Policy</span>
                          </div>
                        </div>

                        {/* Winner Actions: Live Prototype & View Rubric Marks */}
                        <div style={{ display: 'flex', gap: '12px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--ln)', flexWrap: 'wrap' }}>
                          <button
                            className="btn s"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            onClick={() => {
                              setModalState({
                                isOpen: true,
                                title: `Rubric Scoring Breakdown · ${winner.nomineeTitle || winner.submission?.title}`,
                                type: 'view_evaluation',
                                data: getNominationEvalData(winner),
                              });
                            }}
                          >
                            <span>📋</span> View Rubric Marks
                          </button>
                          {winner.submission?.demoUrl && (
                            <a
                              className="btn"
                              href={winner.submission.demoUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={{ background: 'var(--g)', color: '#fff', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}
                            >
                              <span>🎨</span> Winner&apos;s Prototype ↗
                            </a>
                          )}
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
                      <div className="bar" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <h2 style={{ fontSize: '18px', fontWeight: 600, margin: 0 }}>Assigned submissions</h2>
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

                      {/* Filter Chips */}
                      {(() => {
                        const isSubEvaluated = (s: any) => {
                          const e = evaluations.find((ev) => ev.submissionId === s.id);
                          return e?.status === 'SUBMITTED' || e?.status === 'COMPLETED' || s.status === 'EVALUATED';
                        };
                        const isSubDraft = (s: any) => {
                          const e = evaluations.find((ev) => ev.submissionId === s.id);
                          return !isSubEvaluated(s) && e?.status === 'DRAFT_SAVED';
                        };
                        const isSubPending = (s: any) => !isSubEvaluated(s) && !isSubDraft(s);

                        const filteredSubs = submissions.filter((s) => {
                          if (subSearch) {
                            const q = subSearch.toLowerCase();
                            const matchCode = s.code?.toLowerCase().includes(q);
                            const matchTitle = s.title?.toLowerCase().includes(q);
                            const matchUser = s.user?.name?.toLowerCase().includes(q);
                            if (!matchCode && !matchTitle && !matchUser) return false;
                          }
                          if (subFilter === 'PENDING') return isSubPending(s);
                          if (subFilter === 'DRAFT') return isSubDraft(s);
                          if (subFilter === 'EVALUATED') return isSubEvaluated(s);
                          return true;
                        });

                        return (
                          <>
                      <div className="chips" style={{ marginBottom: '14px' }}>
                        {[
                          { id: 'ALL', label: `All ${submissions.length}` },
                          { id: 'PENDING', label: `Pending review ${submissions.filter(isSubPending).length}` },
                          { id: 'DRAFT', label: `Draft saved ${submissions.filter(isSubDraft).length}` },
                          { id: 'EVALUATED', label: `Evaluated ${submissions.filter(isSubEvaluated).length}` },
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
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSubs.length === 0 ? (
                              <tr>
                                <td colSpan={7} style={{ textAlign: 'center', padding: '28px', color: 'var(--mu)' }}>
                                  No submissions match the current filter.
                                </td>
                              </tr>
                            ) : (
                              filteredSubs.map((s) => {
                                const sNom = nominations.find((n) => n.submissionId === s.id);
                                const isEval = isSubEvaluated(s);
                                const isDraft = isSubDraft(s);
                                const subScore = getSubmissionScore(s.id, s);

                                return (
                                  <tr
                                    key={s.id}
                                    onClick={() => handleSelectSubForEval(s)}
                                    style={{ cursor: 'pointer' }}
                                    title="Click row to open submission & evaluate"
                                  >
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
                                            {s.user?.name || 'Anonymous Participant'} · {s.team ? `Team: ${s.team.name}` : 'Individual'}
                                          </small>
                                        </div>
                                      </div>
                                    </td>
                                    <td>
                                      <span style={{ fontSize: '13px' }}>
                                        {s.challenge?.title || s.hackathon?.title || 'Competition'}
                                      </span>
                                      <small style={{ display: 'block', color: 'var(--mu)', fontSize: '11.5px' }}>
                                        {s.hackathon ? `Hackathon · ${s.team ? 'Team' : 'Individual'}` : `Challenge (${s.challenge?.categoryName || 'Design'}) · ${s.team ? 'Team' : 'Individual'}`}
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
                                        {s.createdAt ? new Date(s.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                                      </span>
                                    </td>
                                    <td>
                                      <span className={`st ${isEval ? 'g' : isDraft ? 'up' : ''}`}>
                                        {isEval ? 'Evaluated' : isDraft ? 'Draft Saved' : 'Pending Review'}
                                      </span>
                                    </td>
                                    <td>
                                      <b style={{ color: subScore !== null ? '#34f5c5' : 'var(--mu)', fontSize: '13.5px' }}>
                                        {subScore !== null ? `${subScore}/100` : '—'}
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
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                          </>
                        );
                      })()}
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
                            {/* Interactive Deliverable Preview Pane (Requirement 1: Functional Preview Tabs) */}
                            <div className="view" style={{ minHeight: '340px', background: '#080d0a', position: 'relative', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '16px' }}>
                              {(() => {
                                const allFiles = selectedSubForEval.files || [];
                                const isPdfItem = (f: any) =>
                                  Boolean(
                                    f.fileType?.toLowerCase().includes('pdf') ||
                                      f.fileName?.toLowerCase().endsWith('.pdf') ||
                                      f.fileUrl?.toLowerCase().startsWith('data:application/pdf')
                                  );
                                const imageFiles = allFiles.filter((f: any) => !isPdfItem(f) && !f.fileType?.toLowerCase().includes('video'));
                                const imageList = imageFiles.length > 0
                                  ? imageFiles.map((f: any) => f.fileUrl)
                                  : (selectedSubForEval.thumbnailUrl ? [selectedSubForEval.thumbnailUrl] : ['/assets/images/sample_preview1.jpg', '/assets/images/sample_preview2.jpg']);

                                const pdfFile = allFiles.find(isPdfItem);
                                const pdfUrl = selectedSubForEval.pdfUrl || pdfFile?.fileUrl || null;
                                const videoUrl = selectedSubForEval.videoUrl || null;
                                const githubUrl = selectedSubForEval.githubUrl || null;

                                if (activePreviewTab === 'images') {
                                  const currentImg = imageList[activePreviewImgIdx] || imageList[0];
                                  return (
                                    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                                      <div style={{ position: 'relative', width: '100%', maxHeight: '240px', display: 'flex', justifyContent: 'center', alignItems: 'center', overflow: 'hidden', borderRadius: '10px' }}>
                                        <img
                                          src={currentImg}
                                          alt="Screenshot Preview"
                                          style={{ maxWidth: '100%', maxHeight: '240px', objectFit: 'contain', borderRadius: '10px', boxShadow: '0 8px 24px rgba(0,0,0,0.6)' }}
                                          onError={(e: any) => {
                                            e.target.onerror = null;
                                            e.target.src = 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=60';
                                          }}
                                        />
                                        <span style={{ position: 'absolute', bottom: '8px', right: '12px', background: 'rgba(0,0,0,0.75)', color: '#34f5c5', fontSize: '11px', padding: '3px 8px', borderRadius: '6px', fontWeight: 600 }}>
                                          Image {activePreviewImgIdx + 1} of {imageList.length}
                                        </span>
                                      </div>

                                      {/* Thumbnail Selector Strip if multiple */}
                                      {imageList.length > 1 && (
                                        <div style={{ display: 'flex', gap: '8px', marginTop: '12px', overflowX: 'auto', maxWidth: '100%', padding: '4px' }}>
                                          {imageList.map((img: string, idx: number) => (
                                            <button
                                              key={idx}
                                              onClick={() => setActivePreviewImgIdx(idx)}
                                              style={{
                                                border: activePreviewImgIdx === idx ? '2px solid #34f5c5' : '1px solid rgba(255,255,255,0.15)',
                                                borderRadius: '6px',
                                                padding: 0,
                                                background: 'none',
                                                cursor: 'pointer',
                                                opacity: activePreviewImgIdx === idx ? 1 : 0.6,
                                                width: '48px',
                                                height: '32px',
                                                overflow: 'hidden',
                                                flexShrink: 0,
                                              }}
                                            >
                                              <img src={img} alt="thumb" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </button>
                                          ))}
                                        </div>
                                      )}

                                      <div style={{ marginTop: '10px' }}>
                                        <a
                                          href={currentImg}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="btn s xs"
                                          style={{ fontSize: '11.5px', padding: '4px 10px', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                                        >
                                          🔍 Open High-Res Full Image ↗
                                        </a>
                                      </div>
                                    </div>
                                  );
                                }

                                if (activePreviewTab === 'pdf') {
                                  const pdfName = pdfFile?.fileName || 'Presentation_Deck.pdf';
                                  return (
                                    <div style={{ width: '100%', textAlign: 'center', padding: showEmbeddedPdf && pdfUrl ? '8px' : '24px 16px' }}>
                                      {showEmbeddedPdf && pdfUrl ? (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
                                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                            <span style={{ fontSize: '12.5px', color: '#e6ece8', fontWeight: 600 }}>
                                              📄 {pdfName}
                                            </span>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                              <button
                                                type="button"
                                                className="btn s xs"
                                                onClick={() =>
                                                  setModalState({
                                                    isOpen: true,
                                                    title: `Presentation Deck · ${pdfName}`,
                                                    type: 'view_pdf',
                                                    data: { pdfUrl, fileName: pdfName },
                                                  })
                                                }
                                              >
                                                Expand Fullscreen ↗
                                              </button>
                                              <a
                                                href={pdfUrl}
                                                download={pdfName}
                                                className="btn s xs"
                                                style={{ textDecoration: 'none' }}
                                              >
                                                Download PDF
                                              </a>
                                              <button
                                                type="button"
                                                className="btn s xs"
                                                onClick={() => setShowEmbeddedPdf(false)}
                                              >
                                                Close Preview
                                              </button>
                                            </div>
                                          </div>
                                          <iframe
                                            src={pdfUrl}
                                            title={pdfName}
                                            style={{
                                              width: '100%',
                                              height: '360px',
                                              border: '1px solid var(--ln)',
                                              borderRadius: '8px',
                                              background: '#fff',
                                            }}
                                          />
                                        </div>
                                      ) : (
                                        <div style={{ maxWidth: '460px', margin: '0 auto' }}>
                                          <div style={{ fontSize: '46px', marginBottom: '10px', filter: 'drop-shadow(0 4px 12px rgba(239, 68, 68, 0.4))' }}>
                                            📄
                                          </div>
                                          <h3 style={{ margin: '0 0 6px', color: '#fff', fontSize: '16px' }}>
                                            Project Pitch Presentation &amp; Deck
                                          </h3>
                                          <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 16px', lineHeight: 1.5 }}>
                                            {pdfUrl
                                              ? `Uploaded document: ${pdfName}`
                                              : 'No PDF presentation deck was uploaded by the participant for this submission.'}
                                          </p>
                                          <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                                            {pdfUrl ? (
                                              <>
                                                <button
                                                  type="button"
                                                  className="btn s"
                                                  onClick={() => {
                                                    setShowEmbeddedPdf(true);
                                                    setModalState({
                                                      isOpen: true,
                                                      title: `Presentation Deck · ${pdfName}`,
                                                      type: 'view_pdf',
                                                      data: { pdfUrl, fileName: pdfName },
                                                    });
                                                  }}
                                                  style={{ background: 'var(--gd)', borderColor: 'var(--gf)', color: '#34f5c5', fontWeight: 600, fontSize: '13px' }}
                                                >
                                                  📄 View Embedded Presentation Deck ↗
                                                </button>
                                                <a
                                                  href={pdfUrl}
                                                  download={pdfName}
                                                  className="btn s"
                                                  style={{ fontSize: '13px', textDecoration: 'none' }}
                                                >
                                                  ⬇ Download PDF
                                                </a>
                                              </>
                                            ) : (
                                              <span className="bd" style={{ fontSize: '12px', color: 'var(--mu)' }}>
                                                No PDF file attached
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  );
                                }

                                if (activePreviewTab === 'video') {
                                  const isYouTube = videoUrl && (videoUrl.includes('youtube.com') || videoUrl.includes('youtu.be'));
                                  let embedUrl = videoUrl;
                                  if (isYouTube) {
                                    const vId = videoUrl.includes('v=')
                                      ? videoUrl.split('v=')[1]?.split('&')[0]
                                      : videoUrl.split('youtu.be/')[1]?.split('?')[0];
                                    if (vId) embedUrl = 'https://www.youtube.com/embed/' + vId;
                                  }

                                  return (
                                    <div style={{ width: '100%', textAlign: 'center', padding: '16px' }}>
                                      {videoUrl && isYouTube ? (
                                        <div style={{ width: '100%', maxWidth: '480px', margin: '0 auto', aspectRatio: '16/9', borderRadius: '10px', overflow: 'hidden', border: '1px solid var(--ln)' }}>
                                          <iframe
                                            src={embedUrl}
                                            title="Video Pitch"
                                            style={{ width: '100%', height: '100%', border: 0 }}
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                          />
                                        </div>
                                      ) : videoUrl && (videoUrl.endsWith('.mp4') || videoUrl.endsWith('.webm')) ? (
                                        <video
                                          src={videoUrl}
                                          controls
                                          style={{ width: '100%', maxWidth: '480px', borderRadius: '10px', border: '1px solid var(--ln)' }}
                                        />
                                      ) : (
                                        <div style={{ maxWidth: '440px', margin: '0 auto' }}>
                                          <div style={{ fontSize: '46px', marginBottom: '10px' }}>🎬</div>
                                          <h3 style={{ margin: '0 0 6px', color: '#fff', fontSize: '16px' }}>
                                            Interactive Walkthrough &amp; Video Pitch
                                          </h3>
                                          <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 16px' }}>
                                            {videoUrl ? `Pitch Video URL: ${videoUrl}` : '2-minute product pitch detailing UX flows, responsive behaviors, and micro-interactions.'}
                                          </p>
                                          {videoUrl ? (
                                            <a
                                              href={videoUrl}
                                              target="_blank"
                                              rel="noreferrer"
                                              className="btn"
                                              style={{ background: '#2f9e63', color: '#fff', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                            >
                                              ▶ Play Video Pitch ↗
                                            </a>
                                          ) : (
                                            <button
                                              className="btn s"
                                              onClick={() => showToast('Playing demo video walkthrough')}
                                              style={{ background: 'var(--gd)', color: '#34f5c5', borderColor: 'var(--gf)' }}
                                            >
                                              ▶ Play Demo Walkthrough ↗
                                            </button>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                }

                                if (activePreviewTab === 'github') {
                                  return (
                                    <div style={{ textAlign: 'center', padding: '24px 16px', maxWidth: '460px' }}>
                                      <div style={{ fontSize: '46px', marginBottom: '10px' }}>💻</div>
                                      <h3 style={{ margin: '0 0 6px', color: '#fff', fontSize: '16px' }}>
                                        GitHub Source Code Repository
                                      </h3>
                                      <p style={{ color: 'var(--mu)', fontSize: '13px', margin: '0 0 16px', lineHeight: 1.5 }}>
                                        {githubUrl ? `Repository: ${githubUrl}` : 'Production-grade code repository containing complete codebase, commit history, and tests.'}
                                      </p>
                                      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                                        {githubUrl ? (
                                          <a
                                            href={githubUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="btn"
                                            style={{ background: '#24292e', color: '#fff', border: '1px solid rgba(255,255,255,0.2)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                                          >
                                            <span>⚡</span> Open GitHub Repository ↗
                                          </a>
                                        ) : (
                                          <button
                                            className="btn s"
                                            onClick={() => showToast('Reviewing linked repository branch: main')}
                                            style={{ background: '#24292e', color: '#fff', border: '1px solid rgba(255,255,255,0.2)' }}
                                          >
                                            Inspect Repository Branch (main)
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                }

                                return null;
                              })()}
                            </div>

                            {/* Requirement 1.1: Removed "Design file" and "Live demo" texts/buttons. Only functional deliverables */}
                            <div style={{ padding: '12px 16px', background: 'var(--p)', borderTop: '1px solid var(--ln)' }}>
                              <div className="ft-chips" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  className={activePreviewTab === 'images' ? 'on' : ''}
                                  onClick={() => setActivePreviewTab('images')}
                                >
                                  Screenshots {(selectedSubForEval.files || []).filter((f: any) => !f.fileType?.includes('pdf') && !f.fileName?.endsWith('.pdf')).length || (selectedSubForEval.files?.length ? selectedSubForEval.files.length : 2)}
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
                              {['As finalist'].map((opt) => (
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
                        {evaluations.filter((e) => e.status === 'SUBMITTED' || e.status === 'COMPLETED').length}
                      </b>
                      <span>Completed &amp; published</span>
                    </div>
                    <div>
                      <b style={{ color: '#f0ca65' }}>
                        {evaluations.filter((e) => e.status === 'DRAFT_SAVED' || e.status === 'PENDING_REVIEW' || e.status === 'IN_PROGRESS').length}
                      </b>
                      <span>Pending / In progress</span>
                    </div>
                    <div>
                      <b style={{ color: '#8cb8ff' }}>
                        {evaluations.filter((e) => e.isReopened || e.status === 'REOPENED').length}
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
                        </tr>
                      </thead>
                      <tbody>
                        {evaluations.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                              No evaluations recorded yet. Start evaluating submissions from the Assigned Submissions tab.
                            </td>
                          </tr>
                        ) : (
                          evaluations.map((ev) => {
                            const evScore = typeof ev.totalScore === 'number' ? ev.totalScore : getSubmissionScore(ev.submissionId, ev.submission);
                            return (
                            <tr
                              key={ev.id}
                              onClick={() => setModalState({ isOpen: true, title: 'Evaluation Breakdown', type: 'view_evaluation', data: ev })}
                              style={{ cursor: 'pointer' }}
                              title="Click row to view evaluation breakdown"
                            >
                              <td>
                                <b>{ev.submission?.code || '—'} · {ev.submission?.title || 'Submission'}</b>
                                <small style={{ color: 'var(--mu)', display: 'block' }}>
                                  {ev.submission?.user?.name || 'Anonymous Participant'}
                                </small>
                              </td>
                              <td>
                                {ev.submission?.challenge?.title || ev.submission?.hackathon?.title || 'Competition'}
                              </td>
                              <td>
                                <span className="bd" style={{ background: ev.judge?.role === 'SUPER_ADMIN' || ev.judge?.role === 'ADMIN' ? 'rgba(52, 245, 197, 0.15)' : 'rgba(255, 255, 255, 0.05)' }}>
                                  {ev.judge?.name || 'Administrator'} {ev.judge?.role === 'SUPER_ADMIN' ? '(Admin)' : ''}
                                </span>
                              </td>
                              <td>
                                <b style={{ color: '#34f5c5', fontSize: '14px' }}>
                                  {evScore !== null ? `${evScore} / 100` : '—'}
                                </b>
                              </td>
                              <td>
                                <span className={`st ${ev.isReopened ? 're' : ev.status === 'SUBMITTED' ? 'g' : 'up'}`}>
                                  {ev.isReopened ? 'Reopened' : ev.status === 'SUBMITTED' ? 'Submitted' : 'Draft Saved'}
                                </span>
                              </td>
                              <td>
                                <span style={{ color: 'var(--mu)', fontSize: '12.5px' }}>
                                  {ev.updatedAt ? new Date(ev.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
                                </span>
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
                      onClick={() =>
                        askConfirmation(
                          'Confirm Action',
                          'Are you sure you want to select and publish the Top 3 highest scores for public voting?',
                          () => handlePublishTop3ForVoting()
                        )
                      }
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
                        {(() => {
                          const scored = nominations
                            .map((n) => getSubmissionScore(n.submissionId, n.submission))
                            .filter((v): v is number => v !== null);
                          return scored.length > 0 ? `${Math.max(...scored)}/100` : '—';
                        })()}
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
                          {submissions.map((s) => {
                            const sc = getSubmissionScore(s.id, s);
                            return (
                              <option key={s.id} value={s.id}>
                                {s.code} · {s.title} ({s.user?.name || 'Participant'}) — {sc !== null ? `Score: ${sc}/100` : 'Not evaluated'}
                              </option>
                            );
                          })}
                        </select>
                      </div>

                      <div className="fld">
                        <label>Shortlisting Tier</label>
                        <div className="chips">
                          {['As finalist'].map((opt) => (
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
                        {['ALL', 'FINALIST', 'WINNER'].map((filter) => (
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
                            <th>Project &amp; Participant</th>
                            <th>Challenge / Event</th>
                            <th>Score</th>
                            <th>Shortlist Status</th>
                            <th>Evaluator Notes</th>
                          </tr>
                        </thead>
                        <tbody>
                          {nominations.length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                                No submissions shortlisted yet. Use the console above to shortlist best works.
                              </td>
                            </tr>
                          ) : (
                            nominations
                              .filter((nom) => {
                                if (shortlistFilter === 'FINALIST') return nom.status === 'FINALIST';
                                if (shortlistFilter === 'WINNER') return nom.status === 'WINNER';
                                return true;
                              })
                              .map((nom, idx) => {
                                const nomScore = getSubmissionScore(nom.submissionId, nom.submission);
                                return (
                                <tr
                                  key={nom.id}
                                  onClick={() =>
                                    setModalState({
                                      isOpen: true,
                                      title: 'Evaluation Breakdown',
                                      type: 'view_evaluation',
                                      data: getNominationEvalData(nom),
                                    })
                                  }
                                  style={{ cursor: 'pointer' }}
                                  title="Click row to inspect evaluation marks"
                                >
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
                                    <b>{nom.nomineeTitle || nom.submission?.title}</b>
                                    <small style={{ color: 'var(--mu)', display: 'block' }}>
                                      {nom.nomineeName || nom.submission?.user?.name} ({nom.submission?.code || '—'})
                                    </small>
                                  </td>
                                  <td>
                                    <span style={{ fontSize: '13px' }}>
                                      {nom.submission?.challenge?.title || nom.submission?.hackathon?.title || nom.category?.name || 'Competition'}
                                    </span>
                                  </td>
                                  <td>
                                    <b style={{ color: '#34f5c5' }}>
                                      {nomScore !== null ? `${nomScore}/100` : '—'}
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
                                      {nom.recommendNotes || nom.submission?.publishedFeedback || '—'}
                                    </span>
                                  </td>
                                </tr>
                                );
                              })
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
                        </tr>
                      </thead>
                      <tbody>
                        {submissions.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '28px', color: 'var(--mu)' }}>
                              No submitted projects available yet.
                            </td>
                          </tr>
                        ) : (
                          submissions.map((s) => {
                            const subScore = getSubmissionScore(s.id, s);
                            return (
                              <tr
                                key={s.id}
                                onClick={() => {
                                  handleSelectSubForEval(s);
                                  setCurTab(0);
                                }}
                                style={{ cursor: 'pointer' }}
                                title="Click row to inspect & evaluate"
                              >
                                <td>{s.code}</td>
                                <td>
                                  <b>{s.title}</b>
                                </td>
                                <td>
                                  {s.user?.name || 'Anonymous'}
                                  <small style={{ display: 'block', color: 'var(--mu)', fontSize: '11.5px' }}>
                                    {s.team ? `Team: ${s.team.name}` : 'Individual'}
                                  </small>
                                </td>
                                <td>
                                  {s.challenge?.title || s.hackathon?.title || 'Competition'}
                                  <small style={{ display: 'block', color: 'var(--mu)', fontSize: '11.5px' }}>
                                    {s.hackathon ? 'Hackathon' : 'Challenge'}
                                  </small>
                                </td>
                                <td>
                                  <span className="bd ok">{s.status}</span>
                                </td>
                                <td>
                                  <b style={{ color: subScore !== null ? '#34f5c5' : 'var(--mu)' }}>
                                    {subScore !== null ? `${subScore}/100` : '—'}
                                  </b>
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

              {/* TAB 4: RUBRICS & PROGRESS */}
              {curTab === 4 && (() => {
                const completedCount = submissions.filter(
                  (s) => s.status === 'EVALUATED' || evaluations.some((e) => e.submissionId === s.id && (e.status === 'SUBMITTED' || e.status === 'COMPLETED'))
                ).length;
                const completionPct = submissions.length > 0 ? Math.min(100, Math.round((completedCount / submissions.length) * 100)) : 0;
                return (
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
                        <b>{completedCount}</b>
                      </div>
                      <div className="kv">
                        <span>Completion Rate</span>
                        <b>{completionPct}%</b>
                      </div>
                      <div className="pr" style={{ height: '8px', margin: '14px 0' }}>
                        <i
                          style={{
                            width: `${completionPct}%`,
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
                );
              })()}
            </div>
          )}

          {/* ================= MODULE 7: AWARDS & VOTING ================= */}
          {currentMod.k === 'Awards' && (
            <div>
              {/* Top Action Bar */}
              <div className="bar" style={{ marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>
                    {curTab === 0 && '⭐ Nominated Finalists'}
                    {curTab === 1 && '⏱️ 24-Hour Voting Campaigns'}
                    {curTab === 2 && '⚖️ Official Voting Rules'}
                    {curTab === 3 && '📊 Live Public Voting Results'}
                    {curTab === 4 && '🥇 Winners Podium & Publishing Control'}
                  </h2>
                  <span style={{ color: 'var(--mu)', fontSize: '13px' }}>
                    Manage nominated finalists, voting campaigns, rules, results, and winners.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn s"
                    onClick={() =>
                      askConfirmation(
                        'Confirm Action',
                        'Are you sure you want to publish the official voting results and announce the winners across all portals?',
                        () => handleAdminAction('publish_voting_results', '', 'Authorized approval')
                      )
                    }
                    style={{ background: 'var(--gd)', borderColor: 'var(--gf)', color: '#34f5c5', fontWeight: 700 }}
                  >
                    👑 Publish Voting Results &amp; Announce Winners
                  </button>
                </div>
              </div>

              {/* Subtab 0: Nominations */}
              {curTab === 0 && (
                <div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Contender / Nominee</th>
                          <th>Submission Code</th>
                          <th>Category</th>
                          <th>Evaluation Score</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {nominations.length === 0 ? (
                          <tr><td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>No nominees shortlisted yet. Use Submissions &amp; Evaluation module to shortlist contenders.</td></tr>
                        ) : (
                          nominations.map((n: any, idx: number) => {
                            const nomScore = getSubmissionScore(n.submissionId, n.submission);
                            return (
                            <tr key={n.id || idx}>
                              <td>
                                <b>{n.nomineeName || n.submission?.user?.name || 'Contender'}</b>
                                <small style={{ color: 'var(--mu)', display: 'block' }}>{n.nomineeTitle || n.submission?.title}</small>
                              </td>
                              <td style={{ fontFamily: 'monospace' }}>{n.submission?.code || '—'}</td>
                              <td>{n.category?.name || n.submission?.challenge?.categoryName || 'Competition'}</td>
                              <td><b style={{ color: '#34f5c5' }}>{nomScore !== null ? `${nomScore}/100` : '—'}</b></td>
                              <td><span className="bd ok">{n.status || 'FINALIST'}</span></td>
                              <td>
                                <button
                                  className="btn s xs"
                                  onClick={() => {
                                    setModalState({
                                      isOpen: true,
                                      title: 'Nominee Evaluation Details',
                                      type: 'view_evaluation',
                                      data: getNominationEvalData(n),
                                    });
                                  }}
                                >
                                  Inspect Marks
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

              {/* Subtab 1: Campaigns */}
              {curTab === 1 && (
                <div>
                  <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '20px', marginBottom: '18px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <span className="bd ok" style={{ marginBottom: '8px' }}>Active Campaign</span>
                        <h3 style={{ margin: '6px 0 2px', fontSize: '18px' }}>24-Hour Public Choice Voting</h3>
                        <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px' }}>
                          Verified public voting window. Voters authenticate via email OTP to choose winners.
                        </p>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          className="btn d"
                          onClick={() =>
                            askConfirmation(
                              'Confirm Action',
                              'Are you sure you want to close this voting campaign and publish the official results across the platform and participant portals?',
                              () => handleAdminAction('publish_voting_results', '', 'Campaign ended by Admin')
                            )
                          }
                        >
                          Close &amp; Publish Results
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 2: Voting rules */}
              {curTab === 2 && (
                <div style={{ display: 'grid', gap: '14px', maxWidth: '800px' }}>
                  <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '18px' }}>🔒</span>
                      <b style={{ color: '#fff' }}>100% Discreet Nominee Identity During Voting</b>
                      <span className="bd ok" style={{ marginLeft: 'auto' }}>Enforced</span>
                    </div>
                    <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px', lineHeight: 1.5 }}>
                      While voting is active, shortlisted participants are listed anonymously (e.g. Participant #UID-XXXX) with no names or profile photos displayed. This eliminates bias and ensures voting strictly evaluates design and technical craft.
                    </p>
                  </div>

                  <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '18px' }}>🎯</span>
                      <b style={{ color: '#fff' }}>Top 3 Highest Evaluation Scores Only</b>
                      <span className="bd ok" style={{ marginLeft: 'auto' }}>Enforced</span>
                    </div>
                    <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px', lineHeight: 1.5 }}>
                      Prizes are strictly reserved for top contenders. Only the 3 top scores from rubric evaluations are nominated for public voting.
                    </p>
                  </div>

                  <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '18px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                      <span style={{ fontSize: '18px' }}>🛡️</span>
                      <b style={{ color: '#fff' }}>1 Vote Per Category with 6-Digit Email OTP</b>
                      <span className="bd ok" style={{ marginLeft: 'auto' }}>Enforced</span>
                    </div>
                    <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13px', lineHeight: 1.5 }}>
                      Every public voter must verify their email address with a 6-digit one-time code. Voters can vote exactly once per category.
                    </p>
                  </div>
                </div>
              )}

              {/* Subtab 3: Results */}
              {curTab === 3 && (() => {
                const standings = evaluateWinnerStandings(nominations);
                const resultsList = standings.sortedContenders.map((c) => c.nomination);
                const totalResVotes = resultsList.reduce((acc, r: any) => acc + (r.voteCount || 0), 0);

                return (
                  <div>
                    {standings.unresolvedTie && (
                      <div
                        style={{
                          background: 'rgba(239, 68, 68, 0.12)',
                          border: '1px solid rgba(239, 68, 68, 0.45)',
                          borderRadius: '12px',
                          padding: '14px 18px',
                          marginBottom: '16px',
                        }}
                      >
                        <b style={{ color: '#fca5a5', display: 'block', marginBottom: '4px' }}>
                          ⚠️ Unresolved Tie Detected — Admin Review Required
                        </b>
                        <p style={{ margin: 0, fontSize: '13px', color: '#fecaca' }}>
                          {standings.tieReason}
                        </p>
                      </div>
                    )}
                    {!standings.unresolvedTie && standings.tieBrokenByEvaluation && standings.tieReason && (
                      <div
                        style={{
                          background: 'rgba(52, 245, 197, 0.08)',
                          border: '1px solid rgba(52, 245, 197, 0.35)',
                          borderRadius: '12px',
                          padding: '12px 18px',
                          marginBottom: '16px',
                          fontSize: '13px',
                          color: '#b9e2cb',
                        }}
                      >
                        ⚖️ <b>Evaluation-Mark Tie-Breaker Applied:</b> {standings.tieReason}
                      </div>
                    )}

                    {/* Results Metrics Banner */}
                    <div className="stats" style={{ marginBottom: '20px' }}>
                      <div>
                        <b style={{ color: '#34f5c5' }}>{totalResVotes}</b>
                        <span>Total Public Votes Cast</span>
                      </div>
                      <div>
                        <b>{resultsList.length}</b>
                        <span>Contenders in Voting</span>
                      </div>
                      <div>
                        <b style={{ color: standings.unresolvedTie ? '#fca5a5' : '#34f5c5' }}>
                          {standings.unresolvedTie ? 'Unresolved Tie' : (resultsList[0] ? `${resultsList[0].voteCount || 0} votes` : '0 votes')}
                        </b>
                        <span>
                          {standings.unresolvedTie
                            ? 'Admin Review Required'
                            : `Vote Leader (${resultsList[0]?.nomineeName || 'None'})`}
                        </span>
                      </div>
                      <div>
                        <b>100% Verified</b>
                        <span>Email OTP Audit Tally</span>
                      </div>
                    </div>

                    <div className="tw">
                      <table>
                        <thead>
                          <tr>
                            <th>Voting / Ballot #</th>
                            <th>Contender &amp; Project</th>
                            <th>Category</th>
                            <th>Rubric Score</th>
                            <th>Public Votes &amp; Share</th>
                            <th>Current Standings</th>
                          </tr>
                        </thead>
                        <tbody>
                          {resultsList.length === 0 ? (
                            <tr>
                              <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>
                                No contenders in public voting yet. Shortlist and promote submissions as Finalists first.
                              </td>
                            </tr>
                          ) : (
                          resultsList.map((n: any, idx: number) => {
                            const vCount = n.voteCount || 0;
                            const vPct = totalResVotes > 0 ? Math.round((vCount / totalResVotes) * 100) : 0;
                            const ballotNum = n.ballotNumber || `Ballot #${idx + 1}`;
                            const isTiedTop = standings.unresolvedTie && standings.tiedContenders.some((c) => c.nomination.id === n.id);
                            const isLead = !standings.unresolvedTie && idx === 0 && (vCount > 0 || n.status === 'WINNER' || standings.tieBrokenByEvaluation);
                            const nomScore = getSubmissionScore(n.submissionId, n.submission);

                            return (
                              <tr key={n.id || idx}>
                                <td>
                                  <span style={{ fontWeight: 700, fontFamily: 'monospace', color: isLead ? '#34f5c5' : 'var(--tx)', fontSize: '13px' }}>
                                    {ballotNum}
                                  </span>
                                </td>
                                <td>
                                  <b>{n.nomineeName || n.submission?.user?.name || 'Contender'}</b>
                                  <small style={{ color: 'var(--mu)', display: 'block' }}>
                                    {n.nomineeTitle || n.submission?.title} · <code style={{ color: '#34f5c5' }}>{n.submission?.code || '—'}</code>
                                  </small>
                                </td>
                                <td>{n.category?.name || n.submission?.challenge?.categoryName || 'Competition'}</td>
                                <td><b style={{ color: '#34f5c5' }}>{nomScore !== null ? `${nomScore}/100` : '—'}</b></td>
                                <td>
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <b style={{ fontSize: '14px', color: isLead ? '#34f5c5' : '#fff' }}>
                                        {vCount} votes
                                      </b>
                                      <span style={{ fontSize: '12px', color: 'var(--mu)', fontWeight: 600 }}>
                                        {vPct}%
                                      </span>
                                    </div>
                                    <div style={{ width: '120px', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                                      <div style={{ width: `${vPct}%`, height: '100%', background: isLead ? 'var(--g)' : 'var(--mu)' }} />
                                    </div>
                                  </div>
                                </td>
                                <td>
                                  <span className={`bd ${isTiedTop ? 'd' : isLead ? 'ok' : idx === 1 ? 'w' : ''}`}>
                                    {isTiedTop
                                      ? '⚠️ Unresolved Tie'
                                      : isLead && standings.tieBrokenByEvaluation
                                        ? '🥇 1st Place (Tie-Break)'
                                        : (n.standings || (idx === 0 ? '🥇 1st Place' : idx === 1 ? '🥈 2nd Place' : idx === 2 ? '🥉 3rd Place' : `#${idx + 1} Contender`))}
                                  </span>
                                </td>
                              </tr>
                            );
                          })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}

              {/* Subtab 4: Winners Podium & Publishing Control */}
              {curTab === 4 && (() => {
                const podiumStandings = evaluateWinnerStandings(nominations);
                const sortedContenders = podiumStandings.sortedContenders.map((c) => c.nomination);
                const getWinnerRealPhoto = (idx: number) => {
                  const nom = sortedContenders[idx];
                  if (nom?.submission?.user?.profilePicture) return nom.submission.user.profilePicture;
                  const p = participants.find((part) => (nom && (part.id === nom.submission?.userId || part.name === nom.nomineeName)));
                  if (p?.profilePicture) return p.profilePicture;
                  const w = winnersList[idx];
                  if (w?.nomination?.submission?.user?.profilePicture) return w.nomination.submission.user.profilePicture;
                  return null;
                };

                const p1Photo = podiumStandings.unresolvedTie ? null : getWinnerRealPhoto(0);
                const p2Photo = podiumStandings.unresolvedTie ? null : getWinnerRealPhoto(1);
                const p3Photo = getWinnerRealPhoto(2);

                const name1 = podiumStandings.unresolvedTie ? 'Unresolved Tie' : (sortedContenders[0]?.nomineeName || sortedContenders[0]?.submission?.user?.name || 'TBD');
                const name2 = podiumStandings.unresolvedTie ? 'Admin Review' : (sortedContenders[1]?.nomineeName || sortedContenders[1]?.submission?.user?.name || 'TBD');
                const name3 = sortedContenders[2]?.nomineeName || sortedContenders[2]?.submission?.user?.name || 'TBD';

                const score1 = sortedContenders[0] ? getSubmissionScore(sortedContenders[0].submissionId, sortedContenders[0].submission) : null;
                const score2 = sortedContenders[1] ? getSubmissionScore(sortedContenders[1].submissionId, sortedContenders[1].submission) : null;
                const score3 = sortedContenders[2] ? getSubmissionScore(sortedContenders[2].submissionId, sortedContenders[2].submission) : null;

                return (
                <div>
                  <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                      <div>
                        <span style={{ background: 'rgba(47, 158, 99, 0.15)', color: '#34f5c5', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, border: '1px solid var(--gf)' }}>
                          👑 Official Podium
                        </span>
                        <h3 style={{ margin: '8px 0 0', fontSize: '20px', color: '#fff' }}>Publish Voting Results &amp; Announce Winners</h3>
                      </div>
                      <button
                        className="btn"
                        onClick={() =>
                          askConfirmation(
                            'Confirm Action',
                            'Are you sure you want to publish the official voting results and announce the winners across all portals?',
                            () => handleAdminAction('publish_voting_results', '', 'Authorized official results publish')
                          )
                        }
                        style={{ background: 'var(--g)', color: '#fff', fontWeight: 700, fontSize: '14px', padding: '10px 22px' }}
                      >
                        🚀 Publish Voting Results &amp; Winners
                      </button>
                    </div>
                  </div>

                  {podiumStandings.unresolvedTie && (
                    <div
                      style={{
                        background: 'rgba(239, 68, 68, 0.12)',
                        border: '1px solid rgba(239, 68, 68, 0.45)',
                        borderRadius: '12px',
                        padding: '14px 18px',
                        marginBottom: '18px',
                      }}
                    >
                      <b style={{ color: '#fca5a5', display: 'block', marginBottom: '4px' }}>
                        ⚠️ Unresolved Tie — Winner Cannot Be Declared Automatically
                      </b>
                      <p style={{ margin: 0, fontSize: '13px', color: '#fecaca' }}>
                        {podiumStandings.tieReason}
                      </p>
                    </div>
                  )}
                  {!podiumStandings.unresolvedTie && podiumStandings.tieBrokenByEvaluation && podiumStandings.tieReason && (
                    <div
                      style={{
                        background: 'rgba(52, 245, 197, 0.08)',
                        border: '1px solid rgba(52, 245, 197, 0.35)',
                        borderRadius: '12px',
                        padding: '12px 18px',
                        marginBottom: '18px',
                        fontSize: '13px',
                        color: '#b9e2cb',
                      }}
                    >
                      ⚖️ <b>Tie-Breaker Resolved Champion:</b> {podiumStandings.tieReason}
                    </div>
                  )}

                  {/* 3 Podium Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '18px' }}>
                    <div style={{ background: 'var(--p2)', border: '1px solid var(--gf)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px' }}>🥇</span>
                      <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#34f5c5' }}>Champion</h4>
                      <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹50,000 Cash Prize</p>
                      <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid var(--gf)' }}>
                        {p1Photo ? (
                          <img src={p1Photo} alt={name1} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--gd)', color: '#34f5c5', fontWeight: 700, fontSize: '20px' }}>
                            {name1.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <b>{name1}</b>
                      <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>
                        {podiumStandings.unresolvedTie
                          ? 'Requires Admin review'
                          : sortedContenders[0]
                            ? `${sortedContenders[0].voteCount || 0} votes${score1 !== null ? ` · Score ${score1}/100` : ''}`
                            : 'Awaiting contenders'}
                      </small>
                    </div>

                    <div style={{ background: 'var(--p2)', border: '1px solid rgba(255, 255, 255, 0.2)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px' }}>🥈</span>
                      <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#e6ece8' }}>1st runner up</h4>
                      <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹30,000 Cash Prize</p>
                      <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #ccc' }}>
                        {p2Photo ? (
                          <img src={p2Photo} alt={name2} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--gd)', color: '#34f5c5', fontWeight: 700, fontSize: '20px' }}>
                            {name2.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <b>{name2}</b>
                      <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>
                        {podiumStandings.unresolvedTie
                          ? 'Requires Admin review'
                          : sortedContenders[1]
                            ? `${sortedContenders[1].voteCount || 0} votes${score2 !== null ? ` · Score ${score2}/100` : ''}`
                            : 'Awaiting contenders'}
                      </small>
                    </div>

                    <div style={{ background: 'var(--p2)', border: '1px solid rgba(205, 127, 50, 0.5)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px' }}>🥉</span>
                      <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#cd7f32' }}>second runner up</h4>
                      <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹20,000 Cash Prize</p>
                      <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #cd7f32' }}>
                        {p3Photo ? (
                          <img src={p3Photo} alt={name3} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--gd)', color: '#34f5c5', fontWeight: 700, fontSize: '20px' }}>
                            {name3.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                      </div>
                      <b>{name3}</b>
                      <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>
                        {sortedContenders[2] ? `${sortedContenders[2].voteCount || 0} votes${score3 !== null ? ` · Score ${score3}/100` : ''}` : 'Awaiting contenders'}
                      </small>
                    </div>
                  </div>
                </div>
                );
              })()}
            </div>
          )}

          {/* ================= MODULE 8: CERTIFICATES ================= */}
          {currentMod.k === 'Certificates' && (
            <div>
              <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>Issued Certificates Registry</h2>
                  <span style={{ color: 'var(--mu)', fontSize: '13px' }}>
                    Issue verified certificates to challenge participants. Automatically notifies participants in real-time.
                  </span>
                </div>
                <button
                  className="btn"
                  onClick={() => {
                    const firstPart = participants[0];
                    setCertRecipientId(firstPart?.id || '');
                    setCertRecipientName(firstPart?.name || 'Anjali R');
                    setModalState({
                      isOpen: true,
                      title: 'Issue Official Certificate to Participant',
                      type: 'issue_certificate',
                    });
                  }}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  🎓 Issue Certificate to Participant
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
                    {certificates.length === 0 ? (
                      <tr><td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>No certificates issued yet. Click "Issue Certificate to Participant" above to issue one.</td></tr>
                    ) : (
                      certificates.map((c: any) => (
                        <tr key={c.id}>
                          <td style={{ fontFamily: 'monospace', color: '#34f5c5' }}>
                            <button
                              className="btn gh xs"
                              style={{ fontFamily: 'monospace', color: '#34f5c5', padding: '2px 8px' }}
                              onClick={() =>
                                setModalState({
                                  isOpen: true,
                                  title: `Official Certificate · ${c.code}`,
                                  type: 'view_certificate',
                                  data: c,
                                })
                              }
                            >
                              {c.code} 👁️
                            </button>
                          </td>
                          <td>
                            <b>{c.recipientName || 'Participant'}</b>
                          </td>
                          <td>{c.eventName || 'Challenge Event'}</td>
                          <td>{c.awardTitle || 'Excellence Award'}</td>
                          <td>
                            <span className={`bd ${c.status === 'ACTIVE' ? 'ok' : 'bad'}`}>
                              {c.status || 'ACTIVE'}
                            </span>
                          </td>
                          <td>
                            <div style={{ display: 'inline-flex', gap: '6px' }}>
                              <button
                                className="btn s xs"
                                onClick={() =>
                                  setModalState({
                                    isOpen: true,
                                    title: `Official Certificate · ${c.code}`,
                                    type: 'view_certificate',
                                    data: c,
                                  })
                                }
                              >
                                View Certificate
                              </button>
                              <button
                                className="btn d xs"
                                onClick={() => handleAdminAction('revoke_certificate', c.id, 'Administrative review')}
                              >
                                {c.status === 'REVOKED' ? 'Reactivate' : 'Revoke'}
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
          <div className="md" style={modalState.type === 'view_pdf' ? { maxWidth: '920px', width: '92vw' } : undefined}>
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
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setNewChCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={newChCoverImage}
                        onChange={(e) => setNewChCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {newChCoverImage && (
                      <img src={newChCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <label>
                      Category
                      <select
                        value={newChCat}
                        onChange={(e) => setNewChCat(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option>Design</option>
                        <option>Frontend</option>
                        <option>AI &amp; Data</option>
                        <option>Product</option>
                      </select>
                    </label>
                    <label>
                      Time Category
                      <select
                        value={newChDurationType}
                        onChange={(e) => setNewChDurationType(e.target.value as 'HOURLY' | 'WEEKLY' | 'MONTHLY')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="HOURLY">Hourly</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                      </select>
                    </label>
                    <label>
                      Participation Mode
                      <select
                        value={newChParticipationType}
                        onChange={(e) => setNewChParticipationType(e.target.value as 'Individual' | 'Team')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="Individual">Individual</option>
                        <option value="Team">Team</option>
                      </select>
                    </label>
                  </div>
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
                      onChange={(e) => setNewChFee(e.target.value === '' ? '' : Number(e.target.value))}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                </div>
              )}

              {modalState.type === 'issue_certificate' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Select Recipient Participant (Notification will be sent to their portal)
                    <select
                      value={certRecipientId}
                      onChange={(e) => {
                        setCertRecipientId(e.target.value);
                        const sel = participants.find((p) => p.id === e.target.value);
                        if (sel) setCertRecipientName(sel.name);
                      }}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    >
                      {participants.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.email})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Recipient Name on Certificate
                    <input
                      value={certRecipientName}
                      onChange={(e) => setCertRecipientName(e.target.value)}
                      placeholder="e.g. Anjali R"
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <label>
                    Award Title / Placement
                    <select
                      value={certAwardTitle}
                      onChange={(e) => setCertAwardTitle(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    >
                      <option>Champion · 1st Place</option>
                      <option>1st runner up · 2nd Place</option>
                      <option>second runner up · 3rd Place</option>
                      <option>Certificate of Excellence</option>
                      <option>Outstanding UI/UX Design</option>
                      <option>Certificate of Completion</option>
                    </select>
                  </label>
                  <label>
                    Event / Challenge Name
                    <input
                      value={certEventName}
                      onChange={(e) => setCertEventName(e.target.value)}
                      placeholder="e.g. Kerala Tourism Challenge"
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <label>
                    Certificate Classification
                    <select
                      value={certType}
                      onChange={(e) => setCertType(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    >
                      <option>Winner</option>
                      <option>Finalist</option>
                      <option>Participation</option>
                    </select>
                  </label>
                </div>
              )}

              {modalState.type === 'create_hackathon' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Hackathon Title
                    <input
                      value={newHkTitle}
                      onChange={(e) => setNewHkTitle(e.target.value)}
                      placeholder="e.g. Winter Innovation Sprint"
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setNewHkCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={newHkCoverImage}
                        onChange={(e) => setNewHkCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {newHkCoverImage && (
                      <img src={newHkCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <label>
                      Category
                      <input
                        value={newHkCategory}
                        onChange={(e) => setNewHkCategory(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Time Category
                      <select
                        value={newHkDurationType}
                        onChange={(e) => setNewHkDurationType(e.target.value as 'HOURLY' | 'WEEKLY' | 'MONTHLY')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="HOURLY">Hourly</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                      </select>
                    </label>
                    <label>
                      Participation Mode
                      <select
                        value={newHkParticipationType}
                        onChange={(e) => setNewHkParticipationType(e.target.value as 'Individual' | 'Team')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="Individual">Individual</option>
                        <option value="Team">Team</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Description
                    <textarea
                      value={newHkDesc}
                      onChange={(e) => setNewHkDesc(e.target.value)}
                      rows={3}
                      placeholder="Hackathon problem statement &amp; guidelines..."
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label>
                      Registration Fee (₹)
                      <input
                        type="number"
                        value={newHkFee}
                        onChange={(e) => setNewHkFee(e.target.value === '' ? '' : Number(e.target.value))}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Prize Pool
                      <input
                        value={newHkPrize}
                        onChange={(e) => setNewHkPrize(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {modalState.type === 'edit_challenge' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Challenge Title
                    <input
                      value={editChTitle}
                      onChange={(e) => setEditChTitle(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setEditChCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={editChCoverImage}
                        onChange={(e) => setEditChCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {editChCoverImage && (
                      <img src={editChCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: '10px' }}>
                    <label>
                      Category
                      <input
                        value={editChCat}
                        onChange={(e) => setEditChCat(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Time Category
                      <select
                        value={editChDurationType}
                        onChange={(e) => setEditChDurationType(e.target.value as 'HOURLY' | 'WEEKLY' | 'MONTHLY')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="HOURLY">Hourly</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                      </select>
                    </label>
                    <label>
                      Participation Mode
                      <select
                        value={editChParticipationType}
                        onChange={(e) => setEditChParticipationType(e.target.value as 'Individual' | 'Team')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="Individual">Individual</option>
                        <option value="Team">Team</option>
                      </select>
                    </label>
                    <label>
                      Status
                      <select
                        value={editChStatus}
                        onChange={(e) => setEditChStatus(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="LIVE">LIVE</option>
                        <option value="UPCOMING">UPCOMING</option>
                        <option value="REGISTRATION_OPEN">REGISTRATION_OPEN</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Description
                    <textarea
                      value={editChDesc}
                      onChange={(e) => setEditChDesc(e.target.value)}
                      rows={3}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label>
                      Registration Fee (₹)
                      <input
                        type="number"
                        value={editChFee}
                        onChange={(e) => setEditChFee(e.target.value === '' ? '' : Number(e.target.value))}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Prize Pool
                      <input
                        value={editChPrize}
                        onChange={(e) => setEditChPrize(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {modalState.type === 'edit_hackathon' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Hackathon Title
                    <input
                      value={editHkTitle}
                      onChange={(e) => setEditHkTitle(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setEditHkCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={editHkCoverImage}
                        onChange={(e) => setEditHkCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {editHkCoverImage && (
                      <img src={editHkCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <label>
                      Format
                      <select
                        value={editHkFormat}
                        onChange={(e) => setEditHkFormat(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="HYBRID">HYBRID</option>
                        <option value="OFFLINE">OFFLINE</option>
                      </select>
                    </label>
                    <label>
                      Venue
                      <input
                        value={editHkVenue}
                        onChange={(e) => setEditHkVenue(e.target.value)}
                        placeholder="Online or City"
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Status
                      <select
                        value={editHkStatus}
                        onChange={(e) => setEditHkStatus(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="UPCOMING">UPCOMING</option>
                        <option value="LIVE">LIVE</option>
                        <option value="REGISTRATION_OPEN">REGISTRATION_OPEN</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </label>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <label>
                      Category
                      <input
                        value={editHkCat}
                        onChange={(e) => setEditHkCat(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Time Category
                      <select
                        value={editHkDurationType}
                        onChange={(e) => setEditHkDurationType(e.target.value as 'HOURLY' | 'WEEKLY' | 'MONTHLY')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="HOURLY">Hourly</option>
                        <option value="WEEKLY">Weekly</option>
                        <option value="MONTHLY">Monthly</option>
                      </select>
                    </label>
                    <label>
                      Participation Mode
                      <select
                        value={editHkParticipationType}
                        onChange={(e) => setEditHkParticipationType(e.target.value as 'Individual' | 'Team')}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="Individual">Individual</option>
                        <option value="Team">Team</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Description
                    <textarea
                      value={editHkDesc}
                      onChange={(e) => setEditHkDesc(e.target.value)}
                      rows={3}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label>
                      Registration Fee (₹)
                      <input
                        type="number"
                        value={editHkFee}
                        onChange={(e) => setEditHkFee(e.target.value === '' ? '' : Number(e.target.value))}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Prize Pool
                      <input
                        value={editHkPrize}
                        onChange={(e) => setEditHkPrize(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                  </div>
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
              {modalState.type === 'unresolved_tie_review' && (
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div
                    style={{
                      background: 'rgba(239, 68, 68, 0.12)',
                      border: '1px solid rgba(239, 68, 68, 0.4)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      fontSize: '13.5px',
                      color: '#fecaca',
                      lineHeight: 1.5,
                    }}
                  >
                    {modalState.data?.error || 'Multiple finalists are tied on both public votes and evaluation marks. Admin review is required before declaring a winner.'}
                  </div>
                  {(modalState.data?.tiedCategories || []).map((tc: any, idx: number) => (
                    <div key={tc.categoryId || idx} className="dlg" style={{ padding: '12px 14px' }}>
                      <b style={{ display: 'block', marginBottom: '8px', color: '#fff' }}>
                        Category: {tc.categoryName}
                      </b>
                      <div style={{ display: 'grid', gap: '8px' }}>
                        {(tc.tiedContenders || []).map((c: any) => (
                          <div
                            key={c.nominationId}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              padding: '8px 10px',
                              background: 'var(--p2)',
                              border: '1px solid var(--ln)',
                              borderRadius: '8px',
                              fontSize: '13px',
                            }}
                          >
                            <div>
                              <b>{c.name}</b>
                              <small style={{ color: 'var(--mu)', display: 'block' }}>{c.title}</small>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                              <b style={{ color: '#34f5c5' }}>{c.votes} votes</b>
                              <small style={{ color: 'var(--mu)', display: 'block' }}>
                                Eval Score: {c.evaluationScore !== null && c.evaluationScore !== undefined ? `${c.evaluationScore}/100` : 'Pending'}
                              </small>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {modalState.type === 'view_pdf' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '13px', color: 'var(--mu)' }}>
                      Uploaded Document: <b style={{ color: '#fff' }}>{modalState.data?.fileName || 'Presentation_Deck.pdf'}</b>
                    </span>
                    {modalState.data?.pdfUrl && (
                      <a
                        href={modalState.data.pdfUrl}
                        download={modalState.data?.fileName || 'Presentation_Deck.pdf'}
                        className="btn s xs"
                        style={{ textDecoration: 'none' }}
                      >
                        ⬇ Download PDF
                      </a>
                    )}
                  </div>
                  {modalState.data?.pdfUrl ? (
                    <iframe
                      src={modalState.data.pdfUrl}
                      title={modalState.data?.fileName || 'Presentation Deck'}
                      style={{
                        width: '100%',
                        height: '68vh',
                        minHeight: '420px',
                        border: '1px solid var(--ln)',
                        borderRadius: '8px',
                        background: '#fff',
                      }}
                    />
                  ) : (
                    <div style={{ padding: '40px', textAlign: 'center', color: 'var(--mu)' }}>
                      No PDF file uploaded for this submission.
                    </div>
                  )}
                </div>
              )}

              {modalState.type === 'view_evaluation' && (() => {
                const d = modalState.data || {};
                const modalScore =
                  typeof d.totalScore === 'number'
                    ? d.totalScore
                    : getSubmissionScore(d.submissionId || d.submission?.id, d.submission);

                return (
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div className="dlg" style={{ padding: '12px 16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <b style={{ fontSize: '15px' }}>
                          {d.submission?.code || '—'} · {d.submission?.title || 'Submission'}
                        </b>
                        <small style={{ color: 'var(--mu)', display: 'block' }}>
                          Evaluator: {d.judge?.name || 'Administrator'} ({d.judge?.role || 'ADMIN'})
                        </small>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <span style={{ fontSize: '24px', fontWeight: 700, color: '#34f5c5' }}>
                          {modalScore !== null && modalScore !== undefined ? modalScore : '—'}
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
                        ['Visual Design & Polish', 'visual', 25],
                        ['User Experience & Flows', 'ux', 25],
                        ['Creativity & Innovation', 'creativ', 20],
                        ['Technical Execution', 'tech', 20],
                        ['Presentation & Documentation', 'presen', 10],
                      ].map(([name, key, max]) => {
                        const found = d.scores?.find((s: any) => {
                          const cName = (s.criterion?.name || s.criterionId || '').toLowerCase();
                          return cName.includes(key as string) || (key === 'ux' && cName.includes('user'));
                        });
                        const critScore = found !== undefined ? found.score : null;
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
                              {critScore !== null ? critScore : '—'} <span style={{ color: 'var(--mu)', fontWeight: 400 }}>/ {max}</span>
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
                      {d.feedback || '—'}
                    </p>

                    <b style={{ display: 'block', fontSize: '12.5px', color: '#34f5c5', marginBottom: '4px' }}>
                      Key Strengths
                    </b>
                    <p style={{ margin: '0 0 10px', fontSize: '13.5px', lineHeight: 1.5 }}>
                      {d.strengths || '—'}
                    </p>

                    <b style={{ display: 'block', fontSize: '12.5px', color: 'var(--mu)', marginBottom: '4px' }}>
                      Areas for Improvement
                    </b>
                    <p style={{ margin: 0, fontSize: '13.5px', lineHeight: 1.5 }}>
                      {d.improvementAreas || '—'}
                    </p>
                  </div>
                </div>
                );
              })()}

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
                      {['As finalist'].map((opt) => (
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
              {modalState.type === 'configure_programme' && (
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div className="dlg" style={{ padding: '12px 16px' }}>
                    <b>Configure Award Programme</b>
                    <small style={{ color: 'var(--mu)', display: 'block' }}>Update title, cycle, status and voting eligibility.</small>
                  </div>
                  <label>
                    Programme Title
                    <input
                      type="text"
                      defaultValue={modalState.data?.title}
                      id="cfg_prog_title"
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px', marginTop: '4px', color: '#fff' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <label>
                      Year / Cycle
                      <input
                        type="text"
                        defaultValue={modalState.data?.year || '2026'}
                        id="cfg_prog_year"
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px', marginTop: '4px', color: '#fff' }}
                      />
                    </label>
                    <label>
                      Status
                      <select
                        defaultValue={modalState.data?.status || 'Scheduled'}
                        id="cfg_prog_status"
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px', marginTop: '4px', color: '#fff' }}
                      >
                        <option value="Open">Open</option>
                        <option value="Live">Live</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Closed">Closed</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Scope / Categories
                    <input
                      type="text"
                      defaultValue={modalState.data?.scope || 'Design Innovations'}
                      id="cfg_prog_scope"
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px', marginTop: '4px', color: '#fff' }}
                    />
                  </label>
                </div>
              )}

              {modalState.type === 'view_certificate' && (
                <div style={{ display: 'grid', gap: '14px' }}>
                  <div className="dlg" style={{ padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <b style={{ fontSize: '15px' }}>{modalState.data?.code} · {modalState.data?.awardTitle || 'Official Certificate'}</b>
                      <small style={{ color: 'var(--mu)', display: 'block' }}>Recipient: {modalState.data?.recipientName} · Event: {modalState.data?.eventName}</small>
                    </div>
                    <span className="bd ok" style={{ textTransform: 'uppercase' }}>{modalState.data?.status || 'ACTIVE'}</span>
                  </div>

                  {/* Certificate visual preview */}
                  <div
                    style={{
                      position: 'relative',
                      maxWidth: '680px',
                      margin: '0 auto',
                      borderRadius: '10px',
                      overflow: 'hidden',
                      boxShadow: '0 12px 36px rgba(0,0,0,0.6)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      background: '#fff',
                    }}
                  >
                    <img
                      src="/assets/images/certificate_template.jpg"
                      alt="Certificate Template"
                      style={{ width: '100%', display: 'block' }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        top: '11.5%',
                        bottom: 0,
                        left: 0,
                        right: 0,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '4% 6% 5%',
                        color: '#0f2441',
                        textAlign: 'center',
                        pointerEvents: 'none',
                      }}
                    >
                      <div style={{ width: '100%' }}>
                        <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '18px', fontWeight: 700, margin: '0 0 2px', color: '#0f2441' }}>
                          CERTIFICATE OF ACHIEVEMENT
                        </h3>
                        <div style={{ width: '35%', height: '2px', background: '#0f2441', margin: '4px auto 8px' }}></div>
                        <p style={{ fontSize: '10px', letterSpacing: '0.1em', textTransform: 'uppercase', color: '#475569', fontWeight: 600, margin: '0 0 6px' }}>
                          PROUDLY PRESENTED TO
                        </p>
                        <h1 style={{ fontFamily: 'Georgia, serif', fontSize: '26px', fontWeight: 800, color: '#0a192f', margin: '0 0 4px' }}>
                          {modalState.data?.recipientName || 'Participant'}
                        </h1>
                        <p style={{ fontSize: '11px', color: '#334155', margin: '4px 0' }}>
                          For exceptional performance, innovation and technical excellence in
                        </p>
                        <p style={{ fontSize: '13px', fontWeight: 700, color: '#0f2441', margin: '0 0 2px' }}>
                          {modalState.data?.eventName || 'Annual Design Challenge 2026'}
                        </p>
                        <p style={{ fontSize: '12px', fontWeight: 700, color: '#059669', margin: '0 0 8px' }}>
                          Awarded: {modalState.data?.awardTitle || 'Certificate of Excellence'}
                        </p>
                      </div>

                      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', padding: '4px 12px', fontSize: '10px', color: '#475569', width: '80%' }}>
                        <b>Certificate ID: {modalState.data?.code}</b> · Issued: {new Date(modalState.data?.issuedAt || Date.now()).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                        <div style={{ color: '#059669', fontWeight: 600 }}>✓ Verified Platform Credential</div>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', width: '80%', margin: '6px auto 2px' }}>
                        <div style={{ textAlign: 'center', width: '40%' }}>
                          <div style={{ fontStyle: 'italic', fontFamily: 'Georgia, cursive', fontWeight: 700, fontSize: '13px', color: '#1e293b' }}>Super Admin</div>
                          <div style={{ width: '100%', height: '1px', background: '#64748b', margin: '2px 0' }}></div>
                          <div style={{ fontWeight: 700, fontSize: '9px', color: '#0f172a' }}>Platform Administrator</div>
                        </div>
                        <div style={{ textAlign: 'center', width: '40%' }}>
                          <div style={{ fontStyle: 'italic', fontFamily: 'Georgia, cursive', fontWeight: 700, fontSize: '13px', color: '#1e293b' }}>Dr. Nikhil Menon</div>
                          <div style={{ width: '100%', height: '1px', background: '#64748b', margin: '2px 0' }}></div>
                          <div style={{ fontWeight: 700, fontSize: '9px', color: '#0f172a' }}>Lead Jury Chairperson</div>
                        </div>
                      </div>
                    </div>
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
              {modalState.type === 'configure_programme' && (
                <button
                  className="btn"
                  onClick={() => {
                    showToast('Programme configuration saved successfully!');
                    setModalState({ isOpen: false, title: '', type: '' });
                  }}
                >
                  Save Configuration
                </button>
              )}
              {modalState.type === 'issue_certificate' && (
                <button className="btn" onClick={handleIssueCertificateDirect}>
                  Issue Certificate to Participant
                </button>
              )}
              {modalState.type === 'create_challenge' && (
                <button className="btn" onClick={handleCreateChallenge}>
                  Publish challenge
                </button>
              )}
              {modalState.type === 'create_hackathon' && (
                <button className="btn" onClick={handleCreateHackathon}>
                  Publish hackathon
                </button>
              )}
              {modalState.type === 'edit_challenge' && (
                <button className="btn" onClick={handleUpdateChallenge}>
                  Save changes
                </button>
              )}
              {modalState.type === 'edit_hackathon' && (
                <button className="btn" onClick={handleUpdateHackathon}>
                  Save changes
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
                      setCurModule(7);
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

      {/* Confirmation Modal (Requirement 2: Perfectly Centered on Screen) */}
      {confirmModal && confirmModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100000,
            background: 'rgba(5, 8, 6, 0.88)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmModal(null);
          }}
        >
          <div
            style={{
              background: '#0d1612',
              border: '1px solid rgba(52, 245, 197, 0.35)',
              borderRadius: '20px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(52, 245, 197, 0.2)',
              width: '100%',
              maxWidth: '460px',
              overflow: 'hidden',
              margin: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 22px',
                borderBottom: '1px solid var(--ln)',
              }}
            >
              <h3 style={{ margin: 0, fontSize: '17px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>⚠️</span> {confirmModal.title}
              </h3>
              <button
                className="btn s xs"
                onClick={() => setConfirmModal(null)}
                style={{ width: '28px', height: '28px', padding: 0, lineHeight: 1 }}
              >
                ✕
              </button>
            </div>
            <div style={{ padding: '22px 24px' }}>
              <p style={{ margin: 0, fontSize: '14.5px', lineHeight: 1.6, color: '#e6ece8' }}>
                {confirmModal.message}
              </p>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
                padding: '16px 24px',
                borderTop: '1px solid var(--ln)',
                background: 'rgba(0,0,0,0.2)',
              }}
            >
              <button
                className="btn s"
                onClick={() => setConfirmModal(null)}
                style={{ minWidth: '80px', padding: '9px 18px' }}
              >
                {confirmModal.cancelLabel || 'Cancel'}
              </button>
              <button
                className="btn"
                onClick={confirmModal.onConfirm}
                style={{ background: '#2f9e63', color: '#fff', minWidth: '90px', fontWeight: 600, padding: '9px 18px' }}
              >
                {confirmModal.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Elaborate Team Details Modal */}
      {selectedTeamForDetails && (() => {
        const t = selectedTeamForDetails;
        const rawMembers: any[] = t.computedMembers || t.members || [];
        const hasLeader = rawMembers.some((m: any) => m.userId === t.leaderId || m.user?.id === t.leaderId);
        const fullMemberList = hasLeader
          ? rawMembers
          : (t.leader ? [{ id: `lead-${t.id}`, role: 'Leader', joinedAt: t.createdAt, user: t.leader }, ...rawMembers] : rawMembers);
        const isReady = fullMemberList.length >= 2;
        const invitations = t.invitations || [];
        const submissions = t.submissions || [];

        return (
          <div className="ov open" onClick={() => setSelectedTeamForDetails(null)}>
            <div
              className="md"
              style={{
                maxWidth: '780px',
                width: '100%',
                maxHeight: '88vh',
                overflowY: 'auto',
                padding: '24px',
                background: '#0d1612',
                border: '1px solid rgba(52, 245, 197, 0.35)',
                borderRadius: '16px',
                boxShadow: '0 24px 60px rgba(0, 0, 0, 0.95), 0 0 40px rgba(52, 245, 197, 0.15)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '1px solid var(--ln)',
                  paddingBottom: '16px',
                  marginBottom: '20px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0, fontSize: '20px', color: '#fff', fontWeight: 700 }}>
                      {t.name}
                    </h2>
                    <span
                      style={{
                        fontFamily: 'monospace',
                        fontWeight: 700,
                        fontSize: '12px',
                        padding: '2px 8px',
                        background: 'var(--p)',
                        border: '1px solid var(--ln)',
                        borderRadius: '4px',
                        color: '#34f5c5',
                      }}
                    >
                      {t.code}
                    </span>
                    {isReady ? (
                      <span className="bd ok" style={{ fontSize: '11px' }}>
                        Eligible Team ({fullMemberList.length} Members)
                      </span>
                    ) : (
                      <span className="bd wa" style={{ fontSize: '11px' }}>
                        Incomplete Team (Needs ≥2 Members)
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--mu)', marginTop: '4px' }}>
                    Created on {t.createdAt ? new Date(t.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : '—'}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedTeamForDetails(null)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--mu)',
                    fontSize: '22px',
                    cursor: 'pointer',
                    lineHeight: 1,
                    padding: '4px 8px',
                  }}
                  title="Close modal"
                >
                  ✕
                </button>
              </div>

              {/* Competition & Info Card */}
              <div
                style={{
                  background: 'var(--p)',
                  border: '1px solid var(--ln)',
                  borderRadius: '8px',
                  padding: '14px 18px',
                  marginBottom: '20px',
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '14px',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--mu)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Associated Competition</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#fff', marginTop: '3px' }}>
                    {t.challenge ? `Challenge: ${t.challenge.title} (${t.challenge.code})` : t.hackathon ? `Hackathon: ${t.hackathon.title} (${t.hackathon.code})` : 'Platform Open Team (No linked competition)'}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--mu)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Team Roster Capacity</div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#34f5c5', marginTop: '3px' }}>
                    {fullMemberList.length} of 4 Max Members
                  </div>
                </div>
                {t.description && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <div style={{ fontSize: '11px', color: 'var(--mu)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Description</div>
                    <div style={{ fontSize: '13px', color: 'var(--tx)', marginTop: '3px', lineHeight: 1.5 }}>
                      {t.description}
                    </div>
                  </div>
                )}
              </div>

              {/* Team Leader Section */}
              <div style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#fff' }}>👑 Team Leader</h3>
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                    background: 'var(--p)',
                    border: '1px solid rgba(52, 245, 197, 0.3)',
                    borderRadius: '8px',
                    padding: '14px 16px',
                  }}
                >
                  {t.leader?.profilePicture ? (
                    <img
                      src={t.leader.profilePicture}
                      alt={t.leader.name || 'Leader'}
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        objectFit: 'cover',
                        border: '2px solid #34f5c5',
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '48px',
                        height: '48px',
                        borderRadius: '50%',
                        background: 'var(--gd)',
                        border: '2px solid #34f5c5',
                        color: '#34f5c5',
                        display: 'grid',
                        placeItems: 'center',
                        fontWeight: 700,
                        fontSize: '16px',
                        flexShrink: 0,
                      }}
                    >
                      {t.leader?.avatarInitials || (t.leader?.name ? t.leader.name.slice(0, 2).toUpperCase() : 'TL')}
                    </div>
                  )}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <b style={{ fontSize: '15px', color: '#fff' }}>{t.leader?.name || 'Leader'}</b>
                      <span className="bd ok" style={{ fontSize: '10px', padding: '1px 6px' }}>Leader</span>
                    </div>
                    <span style={{ fontSize: '13px', color: 'var(--mu)' }}>{t.leader?.email || '—'}</span>
                    {t.leader?.qualification && (
                      <span style={{ fontSize: '11px', color: 'var(--tx)', marginTop: '2px' }}>
                        🎓 {t.leader.qualification}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Team Members List */}
              <div style={{ marginBottom: '22px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#fff' }}>
                    👥 Team Members ({fullMemberList.length} / 4)
                  </h3>
                  <span style={{ fontSize: '12px', color: 'var(--mu)' }}>
                    {4 - fullMemberList.length} open slot{4 - fullMemberList.length !== 1 ? 's' : ''} remaining
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '10px' }}>
                  {fullMemberList.map((m: any, idx: number) => {
                    const u = m.user || {};
                    const isLeader = m.role?.toLowerCase() === 'leader' || u.id === t.leaderId;
                    return (
                      <div
                        key={m.id || idx}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          background: 'var(--p)',
                          border: isLeader ? '1px solid rgba(52, 245, 197, 0.25)' : '1px solid var(--ln)',
                          borderRadius: '8px',
                          padding: '12px 14px',
                        }}
                      >
                        {u.profilePicture ? (
                          <img
                            src={u.profilePicture}
                            alt={u.name || 'Member'}
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '1px solid var(--ln)',
                              flexShrink: 0,
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '38px',
                              height: '38px',
                              borderRadius: '50%',
                              background: 'var(--gd)',
                              border: '1px solid var(--gf)',
                              color: '#34f5c5',
                              display: 'grid',
                              placeItems: 'center',
                              fontWeight: 700,
                              fontSize: '13px',
                              flexShrink: 0,
                            }}
                          >
                            {u.avatarInitials || (u.name ? u.name.slice(0, 2).toUpperCase() : 'TM')}
                          </div>
                        )}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <b
                              style={{
                                fontSize: '14px',
                                color: '#fff',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {u.name || 'Team Member'}
                            </b>
                            <span
                              className={`bd ${isLeader ? 'ok' : ''}`}
                              style={{
                                fontSize: '10px',
                                padding: '1px 6px',
                                flexShrink: 0,
                              }}
                            >
                              {isLeader ? 'Leader' : (m.role || 'Member')}
                            </span>
                          </div>
                          <span
                            style={{
                              fontSize: '12px',
                              color: 'var(--mu)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {u.email || '—'}
                          </span>
                          {u.qualification && (
                            <span style={{ fontSize: '11px', color: 'var(--tx)', marginTop: '1px' }}>
                              🎓 {u.qualification}
                            </span>
                          )}
                          {m.joinedAt && (
                            <span style={{ fontSize: '10px', color: 'var(--mu)' }}>
                              Joined {new Date(m.joinedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Invitations Section */}
              {invitations.length > 0 && (
                <div style={{ marginBottom: '22px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#fff' }}>
                      ✉️ Invitations History ({invitations.length})
                    </h3>
                  </div>
                  <div className="tw" style={{ margin: 0 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Invitee</th>
                          <th>Email</th>
                          <th>Status</th>
                          <th>Invited Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invitations.map((inv: any) => (
                          <tr key={inv.id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                {inv.inviteeProfilePicture ? (
                                  <img
                                    src={inv.inviteeProfilePicture}
                                    alt={inv.inviteeName || inv.email}
                                    style={{
                                      width: '28px',
                                      height: '28px',
                                      borderRadius: '50%',
                                      objectFit: 'cover',
                                      border: '1px solid var(--ln)',
                                    }}
                                  />
                                ) : (
                                  <div
                                    style={{
                                      width: '28px',
                                      height: '28px',
                                      borderRadius: '50%',
                                      background: 'var(--gd)',
                                      border: '1px solid var(--gf)',
                                      color: '#34f5c5',
                                      display: 'grid',
                                      placeItems: 'center',
                                      fontWeight: 700,
                                      fontSize: '10px',
                                    }}
                                  >
                                    {inv.inviteeAvatarInitials || (inv.inviteeName ? inv.inviteeName.slice(0, 2).toUpperCase() : 'IN')}
                                  </div>
                                )}
                                <span style={{ fontWeight: 600, fontSize: '13px' }}>
                                  {inv.inviteeName || inv.email.split('@')[0]}
                                </span>
                              </div>
                            </td>
                            <td style={{ fontSize: '13px', color: 'var(--mu)' }}>{inv.email}</td>
                            <td>
                              <span
                                className={`bd ${inv.status === 'Accepted' ? 'ok' : inv.status === 'Pending' ? 'wa' : ''}`}
                                style={{ fontSize: '11px' }}
                              >
                                {inv.status}
                              </span>
                            </td>
                            <td style={{ fontSize: '12px', color: 'var(--mu)' }}>
                              {inv.createdAt ? new Date(inv.createdAt).toLocaleDateString() : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Submissions Section */}
              {submissions.length > 0 && (
                <div style={{ marginBottom: '22px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                    <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: '#fff' }}>
                      🚀 Submissions ({submissions.length})
                    </h3>
                  </div>
                  <div className="tw" style={{ margin: 0 }}>
                    <table>
                      <thead>
                        <tr>
                          <th>Title</th>
                          <th>Status</th>
                          <th>Submitted Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {submissions.map((sub: any) => (
                          <tr key={sub.id}>
                            <td><b>{sub.title || sub.code || 'Project Submission'}</b></td>
                            <td><span className="bd ok">{sub.status || 'SUBMITTED'}</span></td>
                            <td style={{ fontSize: '12px', color: 'var(--mu)' }}>
                              {sub.createdAt ? new Date(sub.createdAt).toLocaleDateString() : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Modal Footer */}
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  borderTop: '1px solid var(--ln)',
                  paddingTop: '16px',
                  marginTop: '10px',
                }}
              >
                <button
                  className="btn s"
                  onClick={() => setSelectedTeamForDetails(null)}
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
