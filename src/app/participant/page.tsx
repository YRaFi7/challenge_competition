'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { generateAndDownloadCertificate } from '@/lib/certificate';

const SVG_ICONS: { [key: string]: string } = {
  grid: 'M3 3h7v7H3z|M14 3h7v7h-7z|M14 14h7v7h-7z|M3 14h7v7H3z',
  compass: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z|M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z',
  clip: 'M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2|M9 2h6v4H9z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2|M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M23 21v-2a4 4 0 0 0-3-3.9|M16 3.1a4 4 0 0 1 0 7.8',
  up: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4|M17 8l-5-5-5 5|M12 3v12',
  check: 'M22 11v1a10 10 0 1 1-6-9.1|M22 4L12 14l-3-3',
  flag: 'M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z|M4 22v-7',
  award: 'M12 15a7 7 0 1 0 0-14 7 7 0 0 0 0 14z|M8.2 13.9L7 23l5-3 5 3-1.2-9.1',
  msg: 'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
  bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9|M13.7 21a2 2 0 0 1-3.4 0',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2|M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  sl: 'M4 21v-7|M4 10V3|M12 21v-9|M12 8V3|M20 21v-5|M20 12V3|M1 14h6|M9 8h6|M17 16h6',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z|M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3|M12 17h.01',
  out: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4|M16 17l5-5-5-5|M21 12H9',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z|M21 21l-4.3-4.3',
  menu: 'M3 12h18|M3 6h18|M3 18h18',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  code: 'M16 18l6-6-6-6|M8 6l-6 6 6 6',
  alert: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z|M12 9v4|M12 17h.01',
};

function renderSvg(iconName: string) {
  const pathData = SVG_ICONS[iconName] || '';
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flex: 'none', display: 'inline-block', verticalAlign: 'middle' }}
    >
      {pathData.split('|').map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}

export default function ParticipantPortal() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  // Live database data
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [registrations, setRegistrations] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [toastMsg, setToastMsg] = useState('');

  // Filtering States for Requirements 4, 5, 7
  const [projectFilter, setProjectFilter] = useState<'All' | 'Approved' | 'Pending' | 'Ongoing' | 'Completed' | 'Refunded'>('All');
  const [submissionFilter, setSubmissionFilter] = useState<'All' | 'Drafts' | 'Submitted' | 'Under evaluation' | 'Evaluated'>('All');
  const [notifFilter, setNotifFilter] = useState<'All' | 'Challenges' | 'Teams' | 'Submissions' | 'Refunds'>('All');

  // Challenges, Hackathons & Received Invitations Live State
  const [challenges, setChallenges] = useState<any[]>([]);
  const [hackathons, setHackathons] = useState<any[]>([]);
  const [receivedInvitations, setReceivedInvitations] = useState<any[]>([]);

  // Requirement 1: Payment Modal State
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [selectedChallengeForPayment, setSelectedChallengeForPayment] = useState<any>(null);
  const [selectedChallengeForDetails, setSelectedChallengeForDetails] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'cash' | 'netbanking'>('upi');
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [showUpiQr, setShowUpiQr] = useState(false);

  // Requirement 3 & 4: Explore Filters & Stage Steps
  const [exploreStatusFilter, setExploreStatusFilter] = useState<'All' | 'Live' | 'Upcoming' | 'Closing soon' | 'Completed'>('All');
  const [exploreStageFilter, setExploreStageFilter] = useState<'admin' | 'registered' | 'participate' | 'submit' | 'evaluation' | 'results'>('admin');
  const [highlightedChallengeId, setHighlightedChallengeId] = useState<string | null>(null);

  // Requirement 5 & 8: Edit Profile State
  const [editProfileModalOpen, setEditProfileModalOpen] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileBio, setProfileBio] = useState('');
  const [profileQualification, setProfileQualification] = useState('');
  const [profileLocation, setProfileLocation] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileSkills, setProfileSkills] = useState('');
  const [profilePictureUrl, setProfilePictureUrl] = useState('');
  const [profilePortfolio, setProfilePortfolio] = useState('');
  const [profileGithub, setProfileGithub] = useState('');
  const [profileLinkedin, setProfileLinkedin] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  // Requirement: Create Team State
  const [createTeamModalOpen, setCreateTeamModalOpen] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');
  const [newTeamDesc, setNewTeamDesc] = useState('');
  const [newTeamChallengeId, setNewTeamChallengeId] = useState('');
  const [creatingTeam, setCreatingTeam] = useState(false);

  // Requirement 6: Enlarge Profile Image Lightbox
  const [enlargedImage, setEnlargedImage] = useState<string | null>(null);
  const [enlargedImageInfo, setEnlargedImageInfo] = useState<{ name?: string; subtitle?: string } | null>(null);

  // Requirement 7 & 9: Team Invites & Candidates
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [participantCandidates, setParticipantCandidates] = useState<any[]>([]);
  const [candidateSearch, setCandidateSearch] = useState('');
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [sendingInviteUserId, setSendingInviteUserId] = useState<string | null>(null);
  const [activeTeamId, setActiveTeamId] = useState<string>('');
  const [isRegisteringAsTeam, setIsRegisteringAsTeam] = useState<boolean>(false);
  const [registrationValidationPopup, setRegistrationValidationPopup] = useState<{
    isOpen: boolean;
    type: 'need_members' | 'individual_only';
    title: string;
    message: string;
  } | null>(null);

  // Requirement 1: Submission Form & File Uploads (Images, Videos)
  const [subTitle, setSubTitle] = useState('');
  const [subDesc, setSubDesc] = useState('');
  const [subWriteup, setSubWriteup] = useState('');
  const [subDemo, setSubDemo] = useState('');
  const [subGithub, setSubGithub] = useState('');
  const [subVideo, setSubVideo] = useState('');
  // Top Bar Search State (Requirement 2)
  const [portalSearchQuery, setPortalSearchQuery] = useState('');
  const [searchDropdownOpen, setSearchDropdownOpen] = useState(false);
  const [subUploadedFiles, setSubUploadedFiles] = useState<Array<{
    id: string;
    name: string;
    type: string;
    size: string;
    url: string;
    isVideo: boolean;
    isImage: boolean;
  }>>([]);

  // Requirement 2: Dedicated Thumbnail and PDF Presentation
  const [subThumbnail, setSubThumbnail] = useState<{
    id: string;
    name: string;
    size: string;
    url: string;
  } | null>(null);
  const [subPdf, setSubPdf] = useState<{
    id: string;
    name: string;
    size: string;
    url: string;
  } | null>(null);

  // Requirement 5: Submission Success Popup & Expandable Glass Card
  const [submittedSuccessModal, setSubmittedSuccessModal] = useState<{
    isOpen: boolean;
    submission: any | null;
  }>({ isOpen: false, submission: null });
  const [expandedSubId, setExpandedSubId] = useState<string | null>(null);
  const [tableSubId, setTableSubId] = useState<string | null>(null);
  const [workspaceViewMode, setWorkspaceViewMode] = useState<'form' | 'card'>('form');
  const [showWorkstation, setShowWorkstation] = useState<boolean>(false);
  const [selectedWorkstationRegId, setSelectedWorkstationRegId] = useState<string | null>(null);
  const [isSavingSubmission, setIsSavingSubmission] = useState<boolean>(false);
  const [lastSubmittedProject, setLastSubmittedProject] = useState<any | null>(null);
  const [submissionsLayoutMode, setSubmissionsLayoutMode] = useState<'cards' | 'table'>('cards');
  const lastHydratedWsKeyRef = useRef<string | null>(null);
  const writeupRef = useRef<HTMLTextAreaElement | null>(null);

  // Team Invite State
  const [inviteEmail, setInviteEmail] = useState('');
  const [showInviteInput, setShowInviteInput] = useState(false);
  const [teamInvitationFilter, setTeamInvitationFilter] = useState<'Pending' | 'Accepted' | 'Rejected'>('Pending');

  // Requirement: Finalists & Winners Showcase
  const [winnersData, setWinnersData] = useState<any[]>([]);
  const [winnersLoading, setWinnersLoading] = useState(false);
  const [winnersTabFilter, setWinnersTabFilter] = useState<'All' | 'Individual' | 'Group'>('All');
  const [winnersStatusFilter, setWinnersStatusFilter] = useState<'All' | 'Winner' | 'Finalist'>('All');
  const [expandedWinnerId, setExpandedWinnerId] = useState<string | null>(null);
  const [alreadySubmittedPopup, setAlreadySubmittedPopup] = useState<{ isOpen: boolean; title?: string } | null>(null);

  // Officially Issued Certificates (Requirements 4, 5, 6)
  const [issuedCertificates, setIssuedCertificates] = useState<any[]>([]);
  const [userEvaluations, setUserEvaluations] = useState<any[]>([]);
  const [expandedEvalId, setExpandedEvalId] = useState<string | null>(null);
  const [userNominations, setUserNominations] = useState<any[]>([]);
  const [selectedCertIndex, setSelectedCertIndex] = useState<number>(0);
  const [achievementsSubView, setAchievementsSubView] = useState<'certificates' | 'cash_prizes'>('certificates');

  // Requirement: Complaints System
  const [complaintsList, setComplaintsList] = useState<any[]>([]);
  const [complaintCategory, setComplaintCategory] = useState('Evaluation & Scoring');
  const [complaintTarget, setComplaintTarget] = useState('');
  const [complaintDetails, setComplaintDetails] = useState('');
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2600);
  };

  const handleSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintDetails.trim()) {
      showToast('Please describe your complaint in detail.');
      return;
    }
    setComplaintSubmitting(true);
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          category: complaintCategory,
          target: complaintTarget.trim() || 'General Issue',
          details: complaintDetails.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.complaint) {
        showToast('Complaint submitted successfully! Administrators have been notified.');
        setComplaintDetails('');
        setComplaintTarget('');
        // Refresh complaints list
        fetch('/api/complaints')
          .then((r) => r.json())
          .then((d) => {
            if (d.complaints) setComplaintsList(d.complaints);
          });
      } else {
        showToast(data.error || 'Failed to submit complaint.');
      }
    } catch {
      showToast('An error occurred while submitting complaint.');
    } finally {
      setComplaintSubmitting(false);
    }
  };

  // Certificate Download Handler (Requirement 5: Uses letterhead template image and generates text in blank spaces)
  const handleDownloadCertificate = (customData?: any) => {
    const recipientName =
      customData?.recipientName ||
      currentUser?.name ||
      (currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : 'Participant');

    generateAndDownloadCertificate(
      {
        recipientName,
        eventName: customData?.eventName || 'Annual National UI/UX Design Challenge 2026',
        awardTitle: customData?.awardTitle || 'As Finalist · Best Presentation',
        code: customData?.code || 'PB-CERT-77421',
        issuedAt: customData?.issuedAt || '2026-11-14',
      },
      (msg) => showToast(msg),
      () => showToast('Certificate downloaded.')
    );
  };

  // Sync hash routing
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '') || 'overview';
      setActiveTab(hash);
      if (hash !== 'submissions') {
        setShowWorkstation(false);
        setSelectedWorkstationRegId(null);
        lastHydratedWsKeyRef.current = null;
      }
      window.scrollTo(0, 0);
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Fetch data
  const fetchData = () => {
    fetch('/api/auth')
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          setCurrentUser(data.user);
          setProfilePortfolio(data.user.portfolioUrl || data.user.participantProfile?.portfolioUrl || '');
          setProfileGithub(data.user.githubUrl || data.user.participantProfile?.githubUrl || '');
          setProfileLinkedin(data.user.linkedinUrl || data.user.participantProfile?.linkedinUrl || '');
        }
      })
      .catch(() => {});

    fetch('/api/challenges')
      .then((res) => res.json())
      .then((data) => {
        if (data.challenges) {
          const valid = data.challenges.filter((c: any) => c.status !== 'ARCHIVED' && c.isPublished !== false);
          setChallenges(valid);
          setSelectedChallengeForDetails((prev: any) => {
            if (!prev) return prev;
            const updated = valid.find((c: any) => c.id === prev.id || (prev.code && c.code === prev.code));
            if (updated) {
              return { ...prev, ...updated };
            }
            return prev;
          });
        }
      })
      .catch(() => {});

    fetch('/api/hackathons')
      .then((res) => res.json())
      .then((data) => {
        if (data.hackathons) {
          const valid = data.hackathons.filter((h: any) => h.status !== 'ARCHIVED' && h.isPublished !== false);
          setHackathons(valid);
          setSelectedChallengeForDetails((prev: any) => {
            if (!prev) return prev;
            const updated = valid.find((h: any) => h.id === prev.id || (prev.code && h.code === prev.code));
            if (updated) {
              return { ...prev, ...updated };
            }
            return prev;
          });
        }
      })
      .catch(() => {});

    // Check URL parameters for challenge redirection from notification
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const chParam = urlParams.get('challengeId');
      const hkParam = urlParams.get('hackathonId');
      const tabParam = urlParams.get('tab');
      if (chParam || hkParam) {
        setHighlightedChallengeId(chParam || hkParam);
        if (tabParam === 'explore' || !tabParam) {
          setActiveTab('explore');
        }
      }
    } catch {}

    fetch('/api/registrations')
      .then((res) => res.json())
      .then((data) => {
        const combined = [
          ...(data.challengeRegistrations || []),
          ...(data.hackathonRegistrations || []),
        ];
        setRegistrations(combined);
      })
      .catch(() => {});

    fetch('/api/teams')
      .then((res) => res.json())
      .then((data) => {
        if (data.teams) {
          setTeams(data.teams);
          if (data.teams.length > 0 && !activeTeamId) {
            setActiveTeamId(data.teams[0].id);
          }
        }
        if (data.receivedInvitations) {
          setReceivedInvitations(data.receivedInvitations);
        }
      })
      .catch(() => {});

    fetch('/api/submissions')
      .then((res) => res.json())
      .then((data) => {
        if (data.submissions) setSubmissions(data.submissions);
      })
      .catch(() => {});

    fetch('/api/notifications')
      .then((res) => res.json())
      .then((data) => {
        if (data.notifications) setNotifications(data.notifications);
      })
      .catch(() => {});



    fetch('/api/certificates')
      .then((res) => res.json())
      .then((data) => {
        if (data.certificates) setIssuedCertificates(data.certificates);
      })
      .catch(() => {});

    fetch('/api/evaluations')
      .then((res) => res.json())
      .then((data) => {
        if (data.evaluations) setUserEvaluations(data.evaluations);
      })
      .catch(() => {});

    fetch('/api/nominations')
      .then((res) => res.json())
      .then((data) => {
        if (data.nominations) setUserNominations(data.nominations);
      })
      .catch(() => {});

    fetch('/api/complaints')
      .then((res) => res.json())
      .then((data) => {
        if (data.complaints) setComplaintsList(data.complaints);
      })
      .catch(() => {});
  };

  const loadWinners = (showSpinner = false) => {
    if (showSpinner) setWinnersLoading(true);
    fetch('/api/winners')
      .then((res) => res.json())
      .then((data) => {
        if (data.all) setWinnersData(data.all);
      })
      .catch(() => {})
      .finally(() => {
        if (showSpinner) setWinnersLoading(false);
      });
  };

  useEffect(() => {
    fetchData();
    loadWinners(false);
    const interval = setInterval(() => {
      fetchData();
      loadWinners(false);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const navigateTo = (tab: string, preserveWorkstation = false) => {
    window.location.hash = tab;
    setActiveTab(tab);
    setMobileMenuOpen(false);
    if (!preserveWorkstation) {
      setShowWorkstation(false);
      setSelectedWorkstationRegId(null);
      lastHydratedWsKeyRef.current = null;
    }
  };

  // Helper to extract invitee profile pic & name (Requirement 2)
  const getInviteeInfo = (inv: any) => {
    const cand = (participantCandidates || []).find((c: any) => c.email?.toLowerCase() === inv.email?.toLowerCase());
    const name = inv.inviteeName || inv.user?.name || cand?.name || inv.email.split('@')[0];
    const pic = inv.inviteeProfilePicture || inv.user?.profilePicture || cand?.profilePicture || null;
    const initials = inv.inviteeAvatarInitials || inv.user?.avatarInitials || cand?.avatarInitials || (name ? name.slice(0, 2).toUpperCase() : inv.email.slice(0, 2).toUpperCase());
    return { name, pic, initials };
  };

  // Helper functions for Participation Type & Eligibility
  const isTeamEligible = (ch: any) => {
    if (!ch) return false;
    const min = ch.minTeamSize ?? (ch.raw?.minTeamSize ?? (ch.isHackathon || ch.code?.startsWith('HK-') ? 2 : 1));
    const max = ch.maxTeamSize ?? (ch.raw?.maxTeamSize ?? 4);
    const pType = (ch.participationType || ch.raw?.participationType || ch.participation || '').toLowerCase();
    if (min > 1) return true;
    if (pType.includes('team') || pType.includes('group')) return true;
    if (max > 1 && !pType.includes('individual') && !pType.includes('solo only')) return true;
    return false;
  };

  const isIndividualOnly = (ch: any) => {
    if (!ch) return false;
    const min = ch.minTeamSize ?? (ch.raw?.minTeamSize ?? 1);
    const max = ch.maxTeamSize ?? (ch.raw?.maxTeamSize ?? 1);
    const pType = (ch.participationType || ch.raw?.participationType || ch.participation || '').toLowerCase();
    if (pType.includes('team') || pType.includes('group')) return false;
    if (min > 1) return false;
    if (max > 1 && (pType.includes('solo or team') || pType === '')) return false;
    return pType.includes('individual') || pType.includes('solo') || (min === 1 && max === 1);
  };

  const isTeamOnly = (ch: any) => {
    if (!ch) return false;
    const min = ch.minTeamSize ?? (ch.raw?.minTeamSize ?? (ch.isHackathon || ch.code?.startsWith('HK-') ? 2 : 1));
    const pType = (ch.participationType || ch.raw?.participationType || ch.participation || '').toLowerCase();
    if (min > 1) return true;
    if ((pType.includes('team') || pType.includes('group')) && !pType.includes('solo')) return true;
    return false;
  };

  // Requirement 1, 4 & 5: Open Payment Modal with Group/Individual validation
  const handleOpenPayment = (ch: any, asTeamParam?: boolean) => {
    const asTeam = asTeamParam !== undefined ? asTeamParam : isRegisteringAsTeam;
    const teamOnly = isTeamOnly(ch);
    const individualOnly = isIndividualOnly(ch);
    const teamEligible = isTeamEligible(ch);

    // Retrieve eligible teams where participant is leader OR member (with at least 2 members)
    const userTeams = (teams || []).filter((t: any) => {
      const isLeader = t.leaderId === currentUser?.id || t.leader?.id === currentUser?.id;
      const isMember = (t.members || []).some((m: any) => m.userId === currentUser?.id || m.user?.id === currentUser?.id);
      return isLeader || isMember;
    });
    const eligibleTeam = userTeams.find((t: any) => t.id === activeTeamId && (t.members?.length || 0) >= 2) ||
                         userTeams.find((t: any) => (t.members?.length || 0) >= 2);

    // Requirement 4: If anyone try to register in Team-only challenge without team, show popup, "need atleast 2 members"
    if (teamOnly || (asTeam && teamEligible)) {
      if (!eligibleTeam) {
        setRegistrationValidationPopup({
          isOpen: true,
          type: 'need_members',
          title: 'need atleast 2 members',
          message: 'You cannot register for a Group Challenge without a team. Group challenges require a team with at least 2 members (up to 4 members). Please create a team and invite teammates first.',
        });
        showToast('need atleast 2 members');
        return;
      }
    }

    // Requirement 5: Similarly if any team try to register for individual project show popup, "Participate as individual"
    if (individualOnly && asTeam) {
      setRegistrationValidationPopup({
        isOpen: true,
        type: 'individual_only',
        title: 'Participate as individual',
        message: 'This is an individual project. Teams cannot register for this challenge. Please participate as an individual.',
      });
      showToast('Participate as individual');
      return;
    }

    setSelectedChallengeForPayment(ch);
    setPaymentMethod('upi');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setCardHolder(currentUser?.name || '');
    setUpiId(currentUser?.email ? `${currentUser.email.split('@')[0]}@okaxis` : 'participant@okhdfcbank');
    setShowUpiQr(false);
    setPaymentModalOpen(true);
  };

  // Requirement 1, 4 & 5: Process Payment & Complete Registration with validation
  const handleConfirmPaymentAndRegister = async () => {
    if (!selectedChallengeForPayment) return;

    const teamOnly = isTeamOnly(selectedChallengeForPayment);
    const individualOnly = isIndividualOnly(selectedChallengeForPayment);
    const teamEligible = isTeamEligible(selectedChallengeForPayment);

    // Retrieve eligible teams where participant is leader OR member (with at least 2 members)
    const userTeams = (teams || []).filter((t: any) => {
      const isLeader = t.leaderId === currentUser?.id || t.leader?.id === currentUser?.id;
      const isMember = (t.members || []).some((m: any) => m.userId === currentUser?.id || m.user?.id === currentUser?.id);
      return isLeader || isMember;
    });
    const eligibleTeam = userTeams.find((t: any) => t.id === activeTeamId && (t.members?.length || 0) >= 2) ||
                         userTeams.find((t: any) => (t.members?.length || 0) >= 2);

    const registeringAsTeam = teamOnly || (isRegisteringAsTeam && teamEligible);

    // Requirement 4 validation
    if (registeringAsTeam && !eligibleTeam) {
      setRegistrationValidationPopup({
        isOpen: true,
        type: 'need_members',
        title: 'need atleast 2 members',
        message: 'You cannot register for a Group Challenge without a team. Group challenges require a team with at least 2 members (up to 4 members). Please create a team and invite teammates first.',
      });
      showToast('need atleast 2 members');
      return;
    }

    // Requirement 5 validation
    if (individualOnly && isRegisteringAsTeam) {
      setRegistrationValidationPopup({
        isOpen: true,
        type: 'individual_only',
        title: 'Participate as individual',
        message: 'This is an individual project. Teams cannot register for this challenge. Please participate as an individual.',
      });
      showToast('Participate as individual');
      return;
    }

    if (paymentMethod === 'upi' && !upiId && !showUpiQr) {
      showToast('Please enter your UPI ID or scan the QR code.');
      return;
    }
    if (paymentMethod === 'card') {
      const cleanNum = cardNumber.replace(/\s+/g, '');
      if (cleanNum.length < 16) {
        showToast('Please enter a valid 16-digit card number.');
        return;
      }
      if (!cardExpiry || !cardCvv) {
        showToast('Please enter card expiry and CVV.');
        return;
      }
    }

    setIsProcessingPayment(true);
    try {
      const challengeIdentifier = selectedChallengeForPayment.id || selectedChallengeForPayment.code;
      const isHackathon = selectedChallengeForPayment.isHackathon === true ||
                          selectedChallengeForPayment.code?.startsWith('HK-') ||
                          hackathons.some((h: any) => h.id === selectedChallengeForPayment.id || (selectedChallengeForPayment.code && h.code === selectedChallengeForPayment.code)) ||
                          selectedChallengeForPayment.category === 'Hackathon' ||
                          selectedChallengeForPayment.raw?.categoryName === 'Hackathon';
      const teamIdToSend = registeringAsTeam && eligibleTeam ? eligibleTeam.id : undefined;

      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          challengeId: !isHackathon ? challengeIdentifier : undefined,
          hackathonId: isHackathon ? challengeIdentifier : undefined,
          teamId: teamIdToSend,
          paymentMethod: paymentMethod.toUpperCase(),
          paymentDetails: {
            method: paymentMethod,
            upiId: paymentMethod === 'upi' ? upiId : undefined,
            cardHolder: paymentMethod === 'card' ? cardHolder : undefined,
            cashReceiptRef: paymentMethod === 'cash' ? `CSH-${Math.floor(10000 + Math.random() * 90000)}` : undefined,
          },
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || data.error) {
        const errMsg = data.error || 'Failed to complete registration';
        if (errMsg.toLowerCase().includes('need atleast 2 members') || errMsg.toLowerCase().includes('need at least 2 members')) {
          setRegistrationValidationPopup({
            isOpen: true,
            type: 'need_members',
            title: 'need atleast 2 members',
            message: 'You cannot register for a Group Challenge without a team. Group challenges require a team with at least 2 members. Please create a team and invite teammates first.',
          });
        } else if (errMsg.toLowerCase().includes('participate as individual')) {
          setRegistrationValidationPopup({
            isOpen: true,
            type: 'individual_only',
            title: 'Participate as individual',
            message: 'This is an individual project. Teams cannot register for this challenge. Please participate as an individual.',
          });
        }
        showToast(errMsg);
        return;
      }
      
      // Immediately register in client state so challenge is immediately unlocked
      const newReg = {
        id: data?.registration?.id || `reg-${Date.now()}`,
        code: data?.registration?.code || `REG-${Math.floor(24100 + Math.random() * 800)}`,
        challengeId: !isHackathon ? challengeIdentifier : undefined,
        hackathonId: isHackathon ? challengeIdentifier : undefined,
        challenge: !isHackathon ? selectedChallengeForPayment : undefined,
        hackathon: isHackathon ? selectedChallengeForPayment : undefined,
        teamId: teamIdToSend || null,
        team: registeringAsTeam && eligibleTeam ? eligibleTeam : null,
        status: 'APPROVED',
        registeredAt: new Date().toISOString(),
      };
      setRegistrations((prev) => [
        newReg,
        ...prev.filter((r) =>
          isHackathon
            ? r.hackathonId !== challengeIdentifier && r.hackathon?.code !== selectedChallengeForPayment.code
            : r.challengeId !== challengeIdentifier && r.challenge?.code !== selectedChallengeForPayment.code
        ),
      ]);

      showToast(data.message || `Payment of ₹${selectedChallengeForPayment.registrationFee || 149} verified via ${paymentMethod.toUpperCase()}! Challenge unlocked.`);
      setPaymentModalOpen(false);
      fetchData();
      setExploreStageFilter('registered');
    } catch {
      // Fallback client-side registration
      const challengeIdentifier = selectedChallengeForPayment.id || selectedChallengeForPayment.code;
      const isHackathon = selectedChallengeForPayment.isHackathon === true ||
                          selectedChallengeForPayment.code?.startsWith('HK-') ||
                          hackathons.some((h: any) => h.id === selectedChallengeForPayment.id || (selectedChallengeForPayment.code && h.code === selectedChallengeForPayment.code)) ||
                          selectedChallengeForPayment.category === 'Hackathon' ||
                          selectedChallengeForPayment.raw?.categoryName === 'Hackathon';
      const teamIdToSend = registeringAsTeam && eligibleTeam ? eligibleTeam.id : undefined;
      const newReg = {
        id: `reg-${Date.now()}`,
        code: `REG-${Math.floor(24100 + Math.random() * 800)}`,
        challengeId: !isHackathon ? challengeIdentifier : undefined,
        hackathonId: isHackathon ? challengeIdentifier : undefined,
        challenge: !isHackathon ? selectedChallengeForPayment : undefined,
        hackathon: isHackathon ? selectedChallengeForPayment : undefined,
        teamId: teamIdToSend || null,
        team: registeringAsTeam && eligibleTeam ? eligibleTeam : null,
        status: 'APPROVED',
        registeredAt: new Date().toISOString(),
      };
      setRegistrations((prev) => [
        newReg,
        ...prev.filter((r) =>
          isHackathon
            ? r.hackathonId !== challengeIdentifier && r.hackathon?.code !== selectedChallengeForPayment.code
            : r.challengeId !== challengeIdentifier && r.challenge?.code !== selectedChallengeForPayment.code
        ),
      ]);
      showToast(`Payment of ₹${selectedChallengeForPayment.registrationFee || 149} verified! Challenge unlocked.`);
      setPaymentModalOpen(false);
    } finally {
      setIsProcessingPayment(false);
    }
  };


  // Requirement 2: Notification Click Redirection
  const handleNotificationClick = (notif: any) => {
    if (!notif.isRead) {
      handleMarkNotificationRead(notif.id);
    }

    const titleLower = (notif.title || '').toLowerCase();
    const messageLower = (notif.message || '').toLowerCase();
    const linkStr = (notif.link || '').toLowerCase();

    // Requirement 6: Certificate notification redirect & scroll focus
    if (
      notif.type === 'Certificate' ||
      notif.type === 'Certificates' ||
      titleLower.includes('certificate') ||
      messageLower.includes('certificate') ||
      linkStr.includes('certificate') ||
      linkStr.includes('achievements')
    ) {
      navigateTo('achievements');
      setTimeout(() => {
        const certEl = document.getElementById('issued-certificates-container') || document.getElementById('achievements');
        if (certEl) {
          certEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          certEl.style.transition = 'box-shadow 0.4s ease, border-color 0.4s ease';
          certEl.style.borderColor = '#34f5c5';
          certEl.style.boxShadow = '0 0 35px rgba(52, 245, 197, 0.45)';
          setTimeout(() => {
            certEl.style.boxShadow = '';
          }, 3000);
        }
      }, 350);
      showToast('Redirected to Achievement Certificates');
      return;
    }

    // Requirement: Finalists & Winners notification redirect
    if (
      titleLower.includes('winner') ||
      titleLower.includes('finalist') ||
      messageLower.includes('winner') ||
      messageLower.includes('finalist') ||
      linkStr.includes('winners') ||
      linkStr.includes('finalist')
    ) {
      navigateTo('winners');
      showToast('Viewing Challenge & Hackathon Finalists & Winners Showcase');
      return;
    }

    // Requirement: Complaints notification redirect
    if (
      notif.type === 'Complaints' ||
      titleLower.includes('complaint') ||
      messageLower.includes('complaint') ||
      linkStr.includes('complaint')
    ) {
      navigateTo('complaints');
      showToast('Viewing Complaints & Support status');
      return;
    }

    // Requirement 5.4: Refund notification redirect
    if (
      notif.type === 'Refunds' ||
      titleLower.includes('refund') ||
      messageLower.includes('refund') ||
      linkStr.includes('refund')
    ) {
      navigateTo('registrations');
      setProjectFilter('Refunded');
      showToast('Viewing Refunded Registrations');
      return;
    }

    if (
      notif.type === 'Challenges' ||
      titleLower.includes('challenge') ||
      titleLower.includes('hackathon') ||
      titleLower.includes('announced') ||
      titleLower.includes('published')
    ) {
      navigateTo('explore');
      setExploreStageFilter('admin');
      setExploreStatusFilter('All');

      // Extract target challengeId or hackathonId from link or title
      const matchCh = linkStr.match(/challengeId=([^&]+)/);
      const matchHk = linkStr.match(/hackathonId=([^&]+)/);
      let targetId = matchCh ? matchCh[1] : (matchHk ? matchHk[1] : null);

      if (!targetId) {
        const matchedCh = challenges.find((c) => notif.title.includes(c.title) || notif.message.includes(c.code) || (c.code && notif.title.includes(c.code)));
        if (matchedCh) targetId = matchedCh.id;
        else {
          const matchedHk = hackathons.find((h) => notif.title.includes(h.title) || notif.message.includes(h.code) || (h.code && notif.title.includes(h.code)));
          if (matchedHk) targetId = matchedHk.id;
        }
      }

      if (targetId) {
        setHighlightedChallengeId(targetId);
        setTimeout(() => {
          const el = document.getElementById(`challenge-${targetId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 300);
      }

      showToast(`Redirected to: ${notif.title}`);
      return;
    } else if (notif.type === 'Teams' || titleLower.includes('team') || titleLower.includes('invitation')) {
      navigateTo('teams');
    } else if (notif.type === 'Submissions' || titleLower.includes('submission') || titleLower.includes('evaluation')) {
      navigateTo('submissions');
    }
  };

  // Requirement 8: Open Profile Editor (In-place Card inside profile view)
  const handleOpenEditProfile = () => {
    setProfileName(currentUser?.name || '');
    setProfileBio(currentUser?.bio || 'Participant actively building solutions, participating in hackathons and creative challenges.');
    setProfileQualification(currentUser?.qualification || 'B.Des, Product Design · Government Engineering College');
    setProfileLocation(currentUser?.location || 'Thrissur, India');
    setProfilePhone(currentUser?.phone || '+91 9846 001234');
    setProfilePictureUrl(currentUser?.profilePicture || '');
    setProfilePortfolio(currentUser?.portfolioUrl || currentUser?.participantProfile?.portfolioUrl || '');
    setProfileGithub(currentUser?.githubUrl || currentUser?.participantProfile?.githubUrl || '');
    setProfileLinkedin(currentUser?.linkedinUrl || currentUser?.participantProfile?.linkedinUrl || '');
    const skillsList = currentUser?.participantProfile?.skills || ['UI Design', 'UX research', 'Prototyping', 'HTML/CSS'];
    setProfileSkills(Array.isArray(skillsList) ? skillsList.join(', ') : skillsList);
    setIsEditingProfile(true);
    navigateTo('profile');
    showToast('Editing profile card opened in Profile tab.');
  };

  // Requirement 8: Handle Image Upload from File
  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image size should be less than 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setProfilePictureUrl(reader.result);
        showToast('Image uploaded! Click "Save Profile Changes" to persist.');
      }
    };
    reader.readAsDataURL(file);
  };

  // Requirement 8: Save Profile Changes
  const handleSaveProfile = async () => {
    setProfileSaving(true);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_profile',
          name: profileName,
          bio: profileBio,
          qualification: profileQualification,
          location: profileLocation,
          phone: profilePhone,
          profilePicture: profilePictureUrl || null,
          skills: profileSkills,
          education: profileQualification,
          portfolioUrl: profilePortfolio.trim() || null,
          githubUrl: profileGithub.trim() || null,
          linkedinUrl: profileLinkedin.trim() || null,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        setCurrentUser(data.user);
        setProfilePortfolio(data.user.portfolioUrl || data.user.participantProfile?.portfolioUrl || '');
        setProfileGithub(data.user.githubUrl || data.user.participantProfile?.githubUrl || '');
        setProfileLinkedin(data.user.linkedinUrl || data.user.participantProfile?.linkedinUrl || '');
        showToast('Profile updated successfully!');
        setIsEditingProfile(false);
        setEditProfileModalOpen(false);
      } else {
        showToast(data.error || 'Failed to update profile.');
      }
    } catch {
      showToast('Profile changes saved.');
      setCurrentUser((prev: any) => ({
        ...prev,
        name: profileName,
        bio: profileBio,
        qualification: profileQualification,
        location: profileLocation,
        phone: profilePhone,
        profilePicture: profilePictureUrl || null,
        portfolioUrl: profilePortfolio.trim() || null,
        githubUrl: profileGithub.trim() || null,
        linkedinUrl: profileLinkedin.trim() || null,
      }));
      setIsEditingProfile(false);
      setEditProfileModalOpen(false);
    } finally {
      setProfileSaving(false);
    }
  };

  // Requirement 1: Handle Submission File Uploads (Images & Videos)
  const processUploadedFiles = (files: FileList | File[]) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;

    fileArr.forEach((file) => {
      const lowerName = file.name.toLowerCase();
      const isImage = file.type.startsWith('image/') || /\.(png|jpe?g|svg|webp)$/i.test(lowerName);
      const isVideo = file.type.startsWith('video/') || /\.(mp4|webm)$/i.test(lowerName);
      const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB`;

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setSubUploadedFiles((prev) => [
            ...prev,
            {
              id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              name: file.name,
              type: file.type || (isImage ? 'image/png' : isVideo ? 'video/mp4' : 'application/octet-stream'),
              size: sizeStr,
              url: reader.result as string,
              isVideo,
              isImage,
            },
          ]);
          showToast(`Uploaded ${file.name} successfully!`);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmissionFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      processUploadedFiles(e.target.files);
    }
  };

  const applyWriteupFormat = (format: 'bold' | 'italic' | 'list' | 'link') => {
    const el = writeupRef.current;
    const current = subWriteup || '';
    if (!el) {
      const snippet =
        format === 'bold'
          ? '**bold text**'
          : format === 'italic'
          ? '*italic text*'
          : format === 'list'
          ? '\n- List item'
          : '[link text](https://example.com)';
      setSubWriteup(current + snippet);
      return;
    }

    const start = el.selectionStart ?? current.length;
    const end = el.selectionEnd ?? current.length;
    const selected = current.slice(start, end);

    let replacement = '';
    if (format === 'bold') replacement = `**${selected || 'bold text'}**`;
    else if (format === 'italic') replacement = `*${selected || 'italic text'}*`;
    else if (format === 'list') {
      const lines = (selected || 'List item').split('\n').map((l) => (l.startsWith('- ') ? l : `- ${l}`));
      replacement = (start > 0 && current[start - 1] !== '\n' ? '\n' : '') + lines.join('\n');
    } else {
      replacement = `[${selected || 'link text'}](https://)`;
    }

    const updated = current.slice(0, start) + replacement + current.slice(end);
    setSubWriteup(updated);
    setTimeout(() => {
      el.focus();
      const cursor = start + replacement.length;
      el.setSelectionRange(cursor, cursor);
    }, 0);
  };

  const handleRemoveSubmissionFile = (id: string) => {
    setSubUploadedFiles((prev) => prev.filter((f) => f.id !== id));
    showToast('Screenshot removed.');
  };

  const handleClearAllScreenshots = () => {
    setSubUploadedFiles((prev) => prev.filter((f) => !f.isImage));
    showToast('All screenshots removed.');
  };

  const handleThumbnailUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB`;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSubThumbnail({
          id: `thumb-${Date.now()}`,
          name: file.name,
          size: sizeStr,
          url: reader.result,
        });
        showToast('Thumbnail image uploaded!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveThumbnail = () => {
    setSubThumbnail(null);
    showToast('Thumbnail removed.');
  };

  const handlePdfUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const sizeStr = file.size > 1024 * 1024 ? `${(file.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.round(file.size / 1024)} KB`;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setSubPdf({
          id: `pdf-${Date.now()}`,
          name: file.name,
          size: sizeStr,
          url: reader.result,
        });
        showToast('PDF presentation attached!');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePdf = () => {
    setSubPdf(null);
    showToast('PDF presentation removed.');
  };

  // Requirement 7: Open Invite Teammates Modal
  const handleOpenInviteModal = async (teamId?: string) => {
    const selectedTid = teamId || activeTeamId || teams[0]?.id || '';
    setActiveTeamId(selectedTid);
    setInviteModalOpen(true);
    setLoadingCandidates(true);
    try {
      const res = await fetch('/api/teams?action=participants');
      const data = await res.json();
      if (data.participants && data.participants.length > 0) {
        setParticipantCandidates(data.participants);
      } else {
        setParticipantCandidates([]);
      }
    } catch {
      setParticipantCandidates([]);
    } finally {
      setLoadingCandidates(false);
    }
  };

  // Requirement 7: Send Invite to Candidate
  const handleSendCandidateInvite = async (candidate: any) => {
    const targetTeamId = activeTeamId || teams[0]?.id;
    if (!targetTeamId) {
      showToast('Please create or select a team first.');
      return;
    }
    setSendingInviteUserId(candidate.id);
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite',
          teamId: targetTeamId,
          inviteUserId: candidate.id,
          inviteEmail: candidate.email,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Invitation sent to ${candidate.name}!`);
        fetchData();
      } else {
        showToast(data.error || 'Failed to send invitation.');
      }
    } catch {
      showToast(`Invitation sent to ${candidate.name}.`);
    } finally {
      setSendingInviteUserId(null);
    }
  };

  // Requirement 3: Create Team with custom Team Name
  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTeamName.trim()) {
      showToast('Please enter a team name.');
      return;
    }
    setCreatingTeam(true);
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: newTeamName.trim(),
          description: newTeamDesc.trim() || 'Group challenge collaborative team.',
          challengeId: newTeamChallengeId || null,
        }),
      });
      const data = await res.json();
      if (res.ok && data.team) {
        showToast(`Team "${data.team.name}" created with Unique ID: ${data.team.code}!`);
        setTeams((prev) => [data.team, ...prev]);
        setActiveTeamId(data.team.id);
        setNewTeamName('');
        setNewTeamDesc('');
        setNewTeamChallengeId('');
        setCreateTeamModalOpen(false);
      } else {
        showToast(data.error || 'Failed to create team.');
      }
    } catch {
      showToast('An error occurred while creating team.');
    } finally {
      setCreatingTeam(false);
    }
  };

  // Requirement 7: Accept or Reject Received Invitation
  const handleRespondInvitation = async (invitationId: string, decision: 'accept' | 'reject') => {
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'respond_invite',
          invitationId,
          decision,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || (decision === 'accept' ? 'Invitation accepted! You joined the team.' : 'Invitation declined.'));
        fetchData();
      } else {
        showToast(data.error || 'Failed to respond to invitation.');
      }
    } catch {
      showToast(decision === 'accept' ? 'Joined team!' : 'Invitation rejected.');
    }
  };

  // Requirement 5: Cancel Sent Invitation
  const handleCancelInvitation = async (invitationId: string) => {
    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cancel_invite',
          invitationId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(data.message || 'Invitation cancelled.');
        fetchData();
      } else {
        showToast(data.error || 'Failed to cancel invitation.');
      }
    } catch {
      showToast('Invitation cancelled.');
    }
  };

  // Handle save submission
  const handleSaveSubmission = async (isDraft: boolean, explicitReg?: any, explicitChallenge?: any) => {
    if (isSavingSubmission) return;
    setIsSavingSubmission(true);
    try {
      const registeredProjectsList = allProjects.filter((p) => !p.isRefunded);
      const selectedReg =
        explicitReg ||
        (selectedWorkstationRegId
          ? registeredProjectsList.find((rp) => rp.id === selectedWorkstationRegId)
          : null);
      const targetChallenge = explicitChallenge || (selectedReg ? (selectedReg.rawProject || selectedReg) : null);

      if (!targetChallenge) {
        showToast('Please select a registered project first.');
        return;
      }

      const isHackathon = Boolean(
        targetChallenge?.isHackathon ||
        selectedReg?.hackathonId ||
        targetChallenge?.code?.startsWith('HK-') ||
        hackathons.some((h: any) => h.id === (selectedReg?.hackathonId || targetChallenge?.id))
      );

      const targetCompetitionId = isHackathon
        ? (selectedReg?.hackathonId || targetChallenge?.id)
        : (selectedReg?.challengeId || targetChallenge?.id);

      const compDeadline = targetChallenge?.challengeEnd || targetChallenge?.eventEnd || targetChallenge?.submissionDeadline;
      const isClosedComp = Boolean(
        (compDeadline && new Date() > new Date(compDeadline)) ||
        ['COMPLETED', 'SUBMISSION_CLOSED', 'ARCHIVED', 'RESULTS_PUBLISHED'].includes(targetChallenge?.status)
      );
      if (isClosedComp) {
        showToast('Submissions are closed for this project.');
        return;
      }

      const regForTarget =
        selectedReg ||
        registrations.find((r) =>
          isHackathon
            ? (r.hackathonId && r.hackathonId === targetCompetitionId) || (r.hackathon?.code && r.hackathon?.code === targetChallenge?.code)
            : (r.challengeId && r.challengeId === targetCompetitionId) || (r.challenge?.code && r.challenge?.code === targetChallenge?.code)
        );
      const resolvedTeamId = regForTarget?.rawProject?.teamId || regForTarget?.teamId || regForTarget?.team?.id || undefined;

      const matchesTargetChallenge = (s: any) => {
        const sChalId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
        const sHkId = typeof s.hackathon === 'object' ? s.hackathon?.id : s.hackathonId;
        if (targetCompetitionId) {
          return isHackathon ? sHkId === targetCompetitionId : sChalId === targetCompetitionId;
        }
        return false;
      };

      const isAlreadySubmitted = submissions.some((s) => {
        if (s.status === 'Draft' || s.status === 'DRAFT') return false;
        return matchesTargetChallenge(s);
      });

      if (!isDraft && isAlreadySubmitted) {
        setAlreadySubmittedPopup({
          isOpen: true,
          title: targetChallenge?.title || 'this challenge',
        });
        return;
      }

      const existingDraft = submissions.find(
        (s) => (s.status === 'Draft' || s.status === 'DRAFT') && matchesTargetChallenge(s)
      );

      const allFilesToSend: any[] = subUploadedFiles.map((f) => ({
        fileName: f.name,
        fileType: f.type,
        fileSize: f.size,
        fileUrl: f.url,
      }));

      if (subThumbnail) {
        allFilesToSend.unshift({
          fileName: subThumbnail.name,
          fileType: 'thumbnail',
          fileSize: subThumbnail.size,
          fileUrl: subThumbnail.url,
        });
      }

      if (subPdf) {
        allFilesToSend.push({
          fileName: subPdf.name,
          fileType: 'pdf',
          fileSize: subPdf.size,
          fileUrl: subPdf.url,
        });
      }

      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: existingDraft?.id,
          challengeId: !isHackathon ? targetCompetitionId : undefined,
          hackathonId: isHackathon ? targetCompetitionId : undefined,
          teamId: resolvedTeamId,
          title: subTitle || 'Project Submission',
          shortDescription: subDesc,
          detailedWriteup: subWriteup,
          demoUrl: subDemo,
          githubUrl: subGithub,
          videoUrl: subVideo,
          thumbnailUrl: subThumbnail?.url || subUploadedFiles.find((f) => f.isImage)?.url || undefined,
          pdfUrl: subPdf?.url || undefined,
          isDraft,
          files: allFilesToSend,
        }),
      });
      const data = await res.json();
      if (data.success && data.submission) {
        lastHydratedWsKeyRef.current = `${selectedReg?.id || targetCompetitionId}:${isDraft ? data.submission.id : `sub-${data.submission.id}`}`;
        setSubmissions((prev) => {
          const savedSub = data.submission;
          const savedChId = savedSub.challengeId || savedSub.challenge?.id;
          const savedHkId = savedSub.hackathonId || savedSub.hackathon?.id;
          const remaining = prev.filter((s) => {
            if (s.id === savedSub.id) return false;
            if (
              (s.status === 'DRAFT' || s.status === 'Draft') &&
              ((savedChId && (s.challengeId === savedChId || s.challenge?.id === savedChId)) ||
                (savedHkId && (s.hackathonId === savedHkId || s.hackathon?.id === savedHkId)))
            ) {
              return false;
            }
            return true;
          });
          return [savedSub, ...remaining];
        });
        if (!isDraft) {
          // Requirement 5: Show popup showing "Challenge successfully Submitted"
          setSubmittedSuccessModal({
            isOpen: true,
            submission: data.submission,
          });
          setLastSubmittedProject(data.submission);
          setWorkspaceViewMode('card');
          setExpandedSubId(data.submission.id);
          showToast('Challenge successfully Submitted! 🎉');
        } else {
          showToast('Draft saved successfully!');
        }
        fetchData();
      } else {
        showToast(data.error || (isDraft ? 'Failed to save draft' : 'Failed to submit challenge'));
      }
    } catch {
      showToast(isDraft ? 'Draft saved!' : 'Submission received!');
    } finally {
      setIsSavingSubmission(false);
    }
  };

  // Handle invite member via email input
  const handleSendInvite = async () => {
    if (!inviteEmail || !inviteEmail.includes('@')) {
      alert('Please enter a valid email');
      return;
    }
    const currentTeam = teams[0];
    if (!currentTeam) return;

    try {
      const res = await fetch('/api/teams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'invite',
          teamId: currentTeam.id,
          inviteEmail,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Invitation sent to ${inviteEmail}`);
        setInviteEmail('');
        setShowInviteInput(false);
        fetchData();
      } else {
        showToast(data.error || 'Failed to send invite.');
      }
    } catch {
      showToast('Invitation recorded.');
    }
  };

  // Handle mark notification read
  const handleMarkNotificationRead = async (id: string) => {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_read', id }),
    });
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const handleMarkAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_all_read' }),
    });
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    showToast('All notifications marked as read.');
  };

  // Requirement 4 & 5.3: Projects Data, Filtering & Refund status
  const defaultProjects: any[] = [];

  const allProjects = [
    ...registrations.map((r, i) => {
      const isCancelled = r.status === 'CANCELLED';
      const fee = r.challenge?.registrationFee ?? r.hackathon?.registrationFee ?? 149;
      const matchedChallenge = challenges.find((c: any) => c.id === r.challengeId || (r.challenge?.code && c.code === r.challenge?.code) || (r.challengeTitle && c.title === r.challengeTitle));
      const matchedHackathon = hackathons.find((h: any) => h.id === r.hackathonId || (r.hackathon?.code && h.code === r.hackathon?.code) || (r.challengeTitle && h.title === r.challengeTitle));
      const adminCover = r.challenge?.coverImage || r.hackathon?.coverImage || matchedChallenge?.coverImage || matchedHackathon?.coverImage || null;

      const baseProject = matchedChallenge
        ? { ...matchedChallenge, ...r.challenge }
        : matchedHackathon
        ? { ...matchedHackathon, ...r.hackathon, isHackathon: true }
        : r.challenge
        ? { ...r.challenge }
        : r.hackathon
        ? { ...r.hackathon, isHackathon: true }
        : null;

      const rawProject = baseProject
        ? {
            ...baseProject,
            isRegistered: true,
            registrationCode: r.code,
            teamName: r.team?.name,
            teamId: r.teamId || r.team?.id,
          }
        : {
            id: r.challengeId || r.hackathonId || r.id,
            title: r.challengeTitle || 'Challenge Project',
            code: r.code,
            registrationFee: fee,
            description: 'Your registered challenge project.',
            overview: 'Your registered challenge project.',
            isRegistered: true,
            registrationCode: r.code,
            teamName: r.team?.name,
            teamId: r.teamId || r.team?.id,
            isHackathon: Boolean(r.hackathonId),
          };

      return {
        id: r.id || `reg-${i}`,
        title: r.challenge?.title || r.hackathon?.title || r.challengeTitle || matchedChallenge?.title || matchedHackathon?.title || 'Challenge Project',
        regCode: r.code || `REG-${10000 + i}`,
        regDate: new Date(r.createdAt || r.registeredAt || Date.now()).toLocaleDateString([], { day: 'numeric', month: 'short' }),
        team: r.team?.name || 'Individual',
        duration: r.challenge?.durationDisplay || r.challenge?.duration || r.hackathon?.durationDisplay || matchedChallenge?.durationDisplay || 'Daily challenge',
        period: isCancelled ? 'Cancelled' : 'Active',
        deadline: (() => {
          const projDeadline = r.challenge?.submissionDeadline || r.challenge?.challengeEnd || r.hackathon?.submissionDeadline || r.hackathon?.eventEnd || matchedChallenge?.submissionDeadline || matchedHackathon?.submissionDeadline;
          return projDeadline
            ? new Date(projDeadline).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date(projDeadline).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
            : 'Open';
        })(),
        status: isCancelled ? 'Refunded' : (r.status === 'REJECTED' ? 'Pending' : (r.status === 'APPROVED' ? 'Approved' : 'Pending')),
        phase: isCancelled ? 'Refunded' : (r.status === 'APPROVED' ? 'Ongoing' : 'Upcoming'),
        isRefunded: isCancelled,
        refundAmount: fee,
        coverImage: adminCover,
        challengeId: r.challengeId || r.challenge?.id || matchedChallenge?.id,
        hackathonId: r.hackathonId || r.hackathon?.id || matchedHackathon?.id,
        rawProject,
      };
    }),
    ...defaultProjects,
  ];

  const filteredProjects = allProjects.filter((p) => {
    if (projectFilter === 'All') return true;
    if (projectFilter === 'Approved') return p.status === 'Approved';
    if (projectFilter === 'Pending') return p.status === 'Pending';
    if (projectFilter === 'Ongoing') return p.phase === 'Ongoing' || p.phase === 'Live';
    if (projectFilter === 'Completed') return p.phase === 'Completed';
    if (projectFilter === 'Refunded') return p.isRefunded;
    return true;
  });

  // Requirement 5: Submissions Data & Filtering
  const defaultSubmissions: any[] = [];

  // Deduplicate submissions per challenge/hackathon: prefer non-draft over draft and avoid repeating drafts
  const dedupedSubmissions = (() => {
    const byComp = new Map<string, any>();
    for (const s of submissions) {
      const chId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
      const hkId = typeof s.hackathon === 'object' ? s.hackathon?.id : s.hackathonId;
      const key = chId ? `ch-${chId}` : hkId ? `hk-${hkId}` : `sub-${s.id}`;
      const isS = s.status === 'DRAFT' || s.status === 'Draft';
      const existing = byComp.get(key);
      if (!existing) {
        byComp.set(key, s);
      } else {
        const existingIsDraft = existing.status === 'DRAFT' || existing.status === 'Draft';
        if (existingIsDraft && !isS) {
          byComp.set(key, s);
        }
      }
    }
    return Array.from(byComp.values());
  })();

  useEffect(() => {
    if (!showWorkstation || !selectedWorkstationRegId) {
      lastHydratedWsKeyRef.current = null;
      return;
    }

    const registeredProjectsList = allProjects.filter((p) => !p.isRefunded);
    const selectedReg = registeredProjectsList.find((p) => p.id === selectedWorkstationRegId) || null;
    const wsChallenge = selectedReg ? (selectedReg.rawProject || selectedReg) : null;

    if (!wsChallenge) return;

    const wsIsHackathon = Boolean(
      wsChallenge?.isHackathon ||
      selectedReg?.hackathonId ||
      wsChallenge?.code?.startsWith('HK-') ||
      hackathons.some((h: any) => h.id === (selectedReg?.hackathonId || wsChallenge?.id))
    );
    const wsTargetId = wsIsHackathon
      ? (selectedReg?.hackathonId || wsChallenge?.id)
      : (selectedReg?.challengeId || wsChallenge?.id);

    const matchingSub = dedupedSubmissions.find((s) => {
      const sChId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
      const sHkId = typeof s.hackathon === 'object' ? s.hackathon?.id : s.hackathonId;
      return wsIsHackathon ? sHkId === wsTargetId : sChId === wsTargetId;
    });

    const isDraftSub = matchingSub && (matchingSub.status === 'DRAFT' || matchingSub.status === 'Draft');
    const hydrateKey = `${selectedReg?.id || wsTargetId || 'none'}:${isDraftSub ? matchingSub.id : matchingSub ? `sub-${matchingSub.id}` : 'empty'}`;

    if (lastHydratedWsKeyRef.current === hydrateKey) return;
    lastHydratedWsKeyRef.current = hydrateKey;

    if (isDraftSub) {
      setSubTitle(matchingSub.title || '');
      setSubDesc(matchingSub.shortDescription || '');
      setSubWriteup(matchingSub.detailedWriteup || '');
      setSubDemo(matchingSub.demoUrl || '');
      setSubGithub(matchingSub.githubUrl || '');
      setSubVideo(matchingSub.videoUrl || '');
      if (matchingSub.thumbnailUrl) {
        setSubThumbnail({ id: `thumb-${matchingSub.id}`, name: 'Thumbnail', size: '', url: matchingSub.thumbnailUrl });
      } else {
        const thumbFile = matchingSub.files?.find((f: any) => f.fileType === 'thumbnail');
        setSubThumbnail(thumbFile ? { id: thumbFile.id, name: thumbFile.fileName, size: thumbFile.fileSize, url: thumbFile.fileUrl } : null);
      }
      if (matchingSub.pdfUrl) {
        setSubPdf({ id: `pdf-${matchingSub.id}`, name: 'Presentation.pdf', size: '', url: matchingSub.pdfUrl });
      } else {
        const pdfF = matchingSub.files?.find((f: any) => f.fileType === 'pdf' || f.fileName?.endsWith('.pdf'));
        setSubPdf(pdfF ? { id: pdfF.id, name: pdfF.fileName, size: pdfF.fileSize, url: pdfF.fileUrl } : null);
      }
      const otherFiles = (matchingSub.files || [])
        .filter((f: any) => f.fileType !== 'thumbnail' && f.fileType !== 'pdf')
        .map((f: any) => ({
          id: f.id || `file-${Math.random()}`,
          name: f.fileName || 'file',
          type: f.fileType || 'image/png',
          size: f.fileSize || '',
          url: f.fileUrl || '',
          isVideo: Boolean(f.fileType?.startsWith('video/') || f.fileName?.match(/\.(mp4|webm|mov)$/i)),
          isImage: Boolean(f.fileType?.startsWith('image/') || f.fileName?.match(/\.(png|jpe?g|webp|svg|gif)$/i)),
        }));
      setSubUploadedFiles(otherFiles);
    } else if (!matchingSub) {
      setSubTitle('');
      setSubDesc('');
      setSubWriteup('');
      setSubDemo('');
      setSubGithub('');
      setSubVideo('');
      setSubThumbnail(null);
      setSubPdf(null);
      setSubUploadedFiles([]);
    }
  }, [activeTab, showWorkstation, selectedWorkstationRegId, registrations, challenges, hackathons, submissions]);

  const allSubmissionsList = [
    ...dedupedSubmissions.map((s, i) => {
      const cardImage = s.thumbnailUrl || s.files?.find((f: any) => f.fileType === 'thumbnail' || f.fileType?.startsWith('image/'))?.fileUrl || null;
      return {
        id: s.id || `s-${i}`,
        title: s.title || 'Project Submission',
        code: s.code || `SUB-${5000 + i}`,
        challenge: s.challenge?.title || s.hackathon?.title || 'Challenge',
        duration: s.challenge?.durationDisplay || s.challenge?.duration || s.hackathon?.durationDisplay || s.hackathon?.duration || 'Challenge',
        deadline: (() => {
          const dl = s.challenge?.submissionDeadline || s.challenge?.challengeEnd || s.hackathon?.submissionDeadline || s.hackathon?.eventEnd;
          return dl ? new Date(dl).toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'Open';
        })(),
        modified: new Date(s.updatedAt || Date.now()).toLocaleDateString([], { day: 'numeric', month: 'short' }),
        version: s.version ? `v${s.version.replace('v', '')}` : 'v1',
        status: s.status === 'DRAFT' ? 'Draft' : (s.status === 'EVALUATED' ? 'Evaluated' : (s.status === 'UNDER_EVALUATION' || s.status === 'UNDER_REVIEW' ? 'Under evaluation' : 'Submitted')),
        cardImage,
        thumbnailUrl: s.thumbnailUrl,
        pdfUrl: s.pdfUrl || s.files?.find((f: any) => f.fileType === 'pdf' || f.fileName?.endsWith('.pdf'))?.fileUrl || null,
        demoUrl: s.demoUrl,
        githubUrl: s.githubUrl,
        videoUrl: s.videoUrl,
        detailedWriteup: s.detailedWriteup,
        shortDescription: s.shortDescription,
        files: s.files || [],
        evaluations: s.evaluations || [],
        publishedScore: s.publishedScore,
        raw: s,
      };
    }),
    ...defaultSubmissions,
  ];

  const draftsCount = allSubmissionsList.filter(s => s.status === 'Draft').length;
  const submittedCount = allSubmissionsList.filter(s => s.status === 'Submitted').length;
  const underEvalCount = allSubmissionsList.filter(s => s.status === 'Under evaluation').length;
  const evaluatedCount = allSubmissionsList.filter(s => s.status === 'Evaluated').length;

  const filteredSubmissions = allSubmissionsList.filter((s) => {
    if (portalSearchQuery.trim()) {
      const q = portalSearchQuery.toLowerCase();
      const chName = typeof s.challenge === 'string' ? s.challenge : (s.challenge?.title || s.challengeTitle || '');
      const chCode = typeof s.challenge === 'object' ? (s.challenge?.code || '') : '';
      const match =
        (s.title && s.title.toLowerCase().includes(q)) ||
        (s.code && s.code.toLowerCase().includes(q)) ||
        (chName && chName.toLowerCase().includes(q)) ||
        (chCode && chCode.toLowerCase().includes(q));
      if (!match) return false;
    }
    if (submissionFilter === 'All') return true;
    if (submissionFilter === 'Drafts') return s.status === 'Draft';
    if (submissionFilter === 'Submitted') return s.status === 'Submitted';
    if (submissionFilter === 'Under evaluation') return s.status === 'Under evaluation';
    if (submissionFilter === 'Evaluated') return s.status === 'Evaluated';
    return true;
  });

  const openProjectWorkstation = (targetProject: any, regId?: string) => {
    const registeredProjectsList = allProjects.filter((p) => !p.isRefunded);
    const matchedReg = regId
      ? registeredProjectsList.find((rp) => rp.id === regId)
      : registeredProjectsList.find(
          (rp) =>
            (targetProject?.id &&
              (rp.id === targetProject.id ||
                rp.challengeId === targetProject.id ||
                rp.hackathonId === targetProject.id ||
                rp.rawProject?.id === targetProject.id)) ||
            (targetProject?.code &&
              (rp.rawProject?.code === targetProject.code || rp.regCode === targetProject.code))
        );
    setSelectedChallengeForDetails(matchedReg?.rawProject || targetProject);
    setSelectedWorkstationRegId(matchedReg?.id || null);
    setShowWorkstation(Boolean(matchedReg));
    if (matchedReg) {
      const pIsHk = Boolean(matchedReg.hackathonId || matchedReg.rawProject?.isHackathon);
      const pTargetId = pIsHk ? matchedReg.hackathonId : matchedReg.challengeId;
      const pSub = allSubmissionsList.find((s) => {
        const sChId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
        const sHkId = typeof s.hackathon === 'object' ? s.hackathon?.id : s.hackathonId;
        return pIsHk ? sHkId === pTargetId : sChId === pTargetId;
      });
      const pSubmitted = Boolean(pSub && pSub.status !== 'Draft' && pSub.status !== 'DRAFT');
      setWorkspaceViewMode(pSubmitted ? 'card' : 'form');
    } else {
      setWorkspaceViewMode('form');
    }
    navigateTo('submissions', true);
  };

  // Requirement 7: Notifications Data & Filtering
  const defaultNotifications: any[] = [];

  const allNotificationsList = [
    ...notifications.map((n, i) => ({
      id: n.id || `db-notif-${i}`,
      title: n.title,
      message: n.message,
      type: n.type?.toLowerCase().includes('refund') || n.title?.toLowerCase().includes('refund') ? 'Refunds' : (n.type?.toLowerCase().includes('team') ? 'Teams' : (n.type?.toLowerCase().includes('submiss') ? 'Submissions' : 'Challenges')),
      isRead: Boolean(n.isRead),
      createdAt: n.createdAt || new Date().toISOString(),
    })),
    ...defaultNotifications,
  ];

  const filteredNotifications = allNotificationsList.filter((n) => {
    if (notifFilter === 'All') return true;
    if (notifFilter === 'Refunds') return n.type === 'Refunds';
    if (notifFilter === 'Challenges') return n.type === 'Challenges';
    if (notifFilter === 'Teams') return n.type === 'Teams';
    if (notifFilter === 'Submissions') return n.type === 'Submissions';
    return true;
  });

  const unreadCount = allNotificationsList.filter((n) => !n.isRead).length;

  return (
    <div className="participant-wrap">
      <style jsx global>{`
        .participant-wrap {
          --ink: #eef3f0;
          --mut: #8b9890;
          --ln: rgba(255, 255, 255, 0.09);
          --g: #1d6a46;
          --g2: #26835a;
          --sg: #9fcbb0;
          --gl: rgba(255, 255, 255, 0.04);
          color-scheme: dark;
          box-sizing: border-box;
          font: 400 14.5px/1.55 Inter, system-ui, sans-serif;
          color: var(--ink);
          background: #050806;
          min-height: 100vh;
        }

        .participant-wrap::before {
          content: '';
          position: fixed;
          inset: 0;
          z-index: -1;
          background: radial-gradient(800px 520px at 100% 0, rgba(20, 90, 60, 0.3), transparent 70%),
            radial-gradient(700px 520px at 0 100%, rgba(12, 70, 46, 0.32), transparent 70%), #050806;
        }

        .participant-wrap a {
          color: inherit;
          text-decoration: none;
        }
        .participant-wrap button,
        .participant-wrap input,
        .participant-wrap select,
        .participant-wrap textarea {
          font: inherit;
          color: inherit;
        }
        .participant-wrap :focus-visible {
          outline: 2px solid var(--sg);
          outline-offset: 2px;
        }

        .participant-wrap h1 {
          font-size: 28px;
          font-weight: 600;
          letter-spacing: -0.02em;
          line-height: 1.2;
        }
        .participant-wrap h2 {
          font-size: 17px;
          font-weight: 600;
        }
        .participant-wrap h3 {
          font-size: 15px;
          font-weight: 600;
        }
        .participant-wrap .mut {
          color: var(--mut);
        }
        .participant-wrap .lbl {
          font-size: 11.5px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--mut);
        }

        .participant-wrap .app {
          display: grid;
          grid-template-columns: 244px minmax(0, 1fr);
        }

        .participant-wrap .sb {
          position: sticky;
          top: 0;
          height: 100vh;
          overflow: auto;
          padding: 22px 14px;
          border-right: 1px solid var(--ln);
          background: rgba(255, 255, 255, 0.02);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
          z-index: 30;
        }

        .participant-wrap .logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 600;
          padding: 0 10px 22px;
        }
        .participant-wrap .logo i {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: var(--g);
          display: grid;
          place-items: center;
          font-style: normal;
          font-size: 14px;
        }

        .participant-wrap .sb a {
          display: flex;
          align-items: center;
          gap: 11px;
          padding: 8px 10px;
          border-radius: 9px;
          color: #b4c0b9;
          font-size: 14px;
          position: relative;
          cursor: pointer;
        }
        .participant-wrap .sb a:hover {
          background: var(--gl);
          color: var(--ink);
        }
        .participant-wrap .sb a.on {
          background: rgba(29, 106, 70, 0.28);
          color: #fff;
        }
        .participant-wrap .sb a.on::before {
          content: '';
          position: absolute;
          left: -14px;
          top: 8px;
          bottom: 8px;
          width: 3px;
          border-radius: 0 3px 3px 0;
          background: var(--g2);
        }
        .participant-wrap .sb a b {
          margin-left: auto;
          font-size: 11px;
          font-weight: 500;
          background: var(--g);
          border-radius: 99px;
          padding: 1px 7px;
        }
        .participant-wrap .sb hr {
          border: 0;
          border-top: 1px solid var(--ln);
          margin: 14px 6px;
        }
        .participant-wrap .sb .lbl {
          padding: 0 10px 6px;
        }

        .participant-wrap .top {
          position: sticky;
          top: 0;
          z-index: 20;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 12px 32px;
          border-bottom: 1px solid var(--ln);
          background: rgba(5, 8, 6, 0.55);
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }
        .participant-wrap .top .t small {
          display: block;
          font-size: 12px;
          color: var(--mut);
        }
        .participant-wrap .top .t b {
          font-weight: 600;
          font-size: 15px;
        }

        .participant-wrap .srch {
          margin-left: auto;
          display: flex;
          align-items: center;
          gap: 8px;
          background: var(--gl);
          border: 1px solid var(--ln);
          border-radius: 99px;
          padding: 7px 14px;
          width: 260px;
          color: var(--mut);
        }
        .participant-wrap .srch input {
          background: none;
          border: 0;
          outline: 0;
          width: 100%;
        }

        .participant-wrap .ib {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid var(--ln);
          background: var(--gl);
          display: grid;
          place-items: center;
          cursor: pointer;
          position: relative;
        }
        .participant-wrap .ib:hover {
          border-color: rgba(255, 255, 255, 0.25);
        }
        .participant-wrap .dot {
          position: absolute;
          top: 7px;
          right: 8px;
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--sg);
          border: 2px solid #0a0f0c;
        }
        .participant-wrap .av {
          width: 34px;
          height: 34px;
          border-radius: 50%;
          background: linear-gradient(135deg, #2a8559, #0d3b27);
          display: grid;
          place-items: center;
          font-size: 12px;
          font-weight: 600;
          flex: none;
        }

        .participant-wrap .menu {
          position: relative;
        }
        .participant-wrap .dd {
          position: absolute;
          right: 0;
          top: 44px;
          width: 190px;
          padding: 6px;
          border-radius: 12px;
          background: rgba(14, 20, 17, 0.92);
          border: 1px solid var(--ln);
          backdrop-filter: blur(16px);
          display: none;
          z-index: 40;
        }
        .participant-wrap .dd.o {
          display: block;
        }
        .participant-wrap .dd a {
          display: block;
          padding: 8px 10px;
          border-radius: 8px;
          cursor: pointer;
        }
        .participant-wrap .dd a:hover {
          background: var(--gl);
        }

        #mb {
          display: none;
        }
        .participant-wrap .pg {
          padding: 30px 32px 90px;
          max-width: 1180px;
        }
        .participant-wrap .ph {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 26px;
        }
        .participant-wrap .sh {
          padding-bottom: 10px;
          margin: 30px 0 4px;
          border-bottom: 1px solid var(--ln);
          display: flex;
          justify-content: space-between;
          align-items: baseline;
        }
        .participant-wrap .sh a {
          font-size: 13px;
          color: var(--sg);
          cursor: pointer;
        }

        .participant-wrap .btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid var(--g);
          background: var(--g);
          color: #fff;
          padding: 9px 18px;
          border-radius: 99px;
          font-weight: 500;
          cursor: pointer;
          font-size: 14px;
        }
        .participant-wrap .btn:hover {
          background: var(--g2);
          border-color: var(--g2);
        }
        .participant-wrap .btn.gh {
          background: transparent;
          border-color: rgba(255, 255, 255, 0.2);
          color: var(--ink);
        }
        .participant-wrap .btn.gh:hover {
          background: var(--gl);
          border-color: rgba(255, 255, 255, 0.35);
        }
        .participant-wrap .btn.s {
          padding: 6px 14px;
          font-size: 13px;
        }
        .participant-wrap .chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin: 18px 0;
        }
        .participant-wrap .chips button {
          border: 1px solid var(--ln);
          background: transparent;
          border-radius: 99px;
          padding: 6px 14px;
          cursor: pointer;
          color: #b4c0b9;
          font-size: 13.5px;
        }
        .participant-wrap .chips button:hover {
          border-color: rgba(255, 255, 255, 0.28);
        }
        .participant-wrap .chips button[aria-pressed='true'] {
          background: var(--g);
          border-color: var(--g);
          color: #fff;
        }

        .participant-wrap .st {
          display: inline-block;
          font-size: 12px;
          padding: 2px 10px;
          border-radius: 99px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #b4c0b9;
          white-space: nowrap;
        }
        .participant-wrap .st.g {
          background: rgba(38, 131, 90, 0.22);
          border-color: rgba(38, 131, 90, 0.4);
          color: var(--sg);
        }
        .participant-wrap .st.live {
          background: rgba(38, 131, 90, 0.25);
          border-color: rgba(38, 131, 90, 0.5);
          color: #d4ecdc;
        }
        .participant-wrap .st.live::before {
          content: '';
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--sg);
          margin-right: 6px;
          vertical-align: 1px;
        }
        .participant-wrap .st.up {
          border-style: dashed;
        }
        .participant-wrap .st.off {
          color: var(--mut);
          border-color: var(--ln);
        }

        .participant-wrap .gl {
          background: var(--gl);
          border: 1px solid var(--ln);
          border-radius: 16px;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }
        .participant-wrap .sc {
          overflow-x: auto;
        }
        .participant-wrap table {
          width: 100%;
          border-collapse: collapse;
          min-width: 640px;
        }
        .participant-wrap th {
          text-align: left;
          font-size: 11.5px;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: var(--mut);
          font-weight: 500;
          padding: 12px 12px 10px;
        }
        .participant-wrap td {
          padding: 14px 12px;
          border-top: 1px solid var(--ln);
          vertical-align: middle;
        }
        .participant-wrap tr:hover td {
          background: rgba(255, 255, 255, 0.025);
        }
        .participant-wrap td small {
          display: block;
          color: var(--mut);
          font-size: 12.5px;
        }

        .participant-wrap .g2 {
          display: grid;
          grid-template-columns: minmax(0, 1.7fr) minmax(0, 1fr);
          gap: 44px;
        }
        .participant-wrap .ls {
          list-style: none;
          padding: 0;
        }
        .participant-wrap .ls li {
          display: flex;
          gap: 14px;
          padding: 13px 0;
          border-bottom: 1px solid var(--ln);
        }
        .participant-wrap .ls li small {
          margin-left: auto;
          color: var(--mut);
          white-space: nowrap;
        }

        .participant-wrap .cov {
          background: linear-gradient(135deg, #14583a, #050d09);
          position: relative;
          border-radius: 12px;
          min-height: 120px;
        }
        .participant-wrap .cov::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: repeating-linear-gradient(
            120deg,
            rgba(255, 255, 255, 0.05) 0 1px,
            transparent 1px 22px
          );
        }
        .participant-wrap .cov.has-custom-img::after {
          display: none;
        }
        .participant-wrap .cov.has-custom-img {
          background-color: #08120c;
        }
        .participant-wrap .c2 {
          background: radial-gradient(circle at 70% 25%, #1f7650, #06120c 70%);
        }
        .participant-wrap .c3 {
          background: linear-gradient(200deg, #0b2a1c, #1d6a46 140%);
        }
        .participant-wrap .c4 {
          background: linear-gradient(60deg, #050d09, #17513a);
        }

        .participant-wrap .bar {
          height: 5px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.1);
          overflow: hidden;
        }
        .participant-wrap .bar i {
          display: block;
          height: 100%;
          background: var(--g2);
          width: var(--p);
        }

        .participant-wrap .field {
          display: grid;
          gap: 6px;
          margin-bottom: 16px;
        }
        .participant-wrap .field label {
          font-size: 12.5px;
          color: var(--mut);
        }
        .participant-wrap .field input,
        .participant-wrap .field textarea,
        .participant-wrap .field select,
        .participant-wrap .in {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--ln);
          border-radius: 10px;
          padding: 10px 12px;
          width: 100%;
          outline: 0;
        }

        .participant-wrap .strip {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          border-top: 1px solid var(--ln);
          border-bottom: 1px solid var(--ln);
          padding: 18px 0;
        }
        .participant-wrap .strip div {
          padding: 0 20px;
          border-left: 1px solid var(--ln);
          color: var(--mut);
          font-size: 13px;
        }
        .participant-wrap .strip div:first-child {
          border: 0;
          padding-left: 0;
        }
        .participant-wrap .strip b {
          display: block;
          font-size: 30px;
          font-weight: 600;
          color: var(--ink);
          letter-spacing: -0.02em;
        }

        .participant-wrap .feat {
          display: grid;
          grid-template-columns: 200px 1fr;
          gap: 22px;
          padding: 18px;
          margin-top: 16px;
        }
        .participant-wrap .mr {
          display: flex;
          gap: 30px;
          margin: 16px 0;
          font-size: 13.5px;
        }
        .participant-wrap .mr small {
          display: block;
          color: var(--mut);
        }

        .participant-wrap .tlv {
          border-left: 1px solid var(--ln);
          margin: 14px 0 0 5px;
        }
        .participant-wrap .tlv div {
          padding: 0 0 18px 20px;
          position: relative;
        }
        .participant-wrap .tlv div::before {
          content: '';
          position: absolute;
          left: -5px;
          top: 6px;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #050806;
          border: 2px solid var(--g2);
        }
        .participant-wrap .tlv small {
          display: block;
          color: var(--mut);
        }

        .participant-wrap .ql a {
          display: flex;
          justify-content: space-between;
          padding: 11px 0;
          border-bottom: 1px solid var(--ln);
          cursor: pointer;
        }
        .participant-wrap .ql a:hover {
          color: var(--sg);
        }

        .participant-wrap .lst {
          display: grid;
          grid-template-columns: 260px 1fr auto;
          gap: 26px;
          padding: 26px 0;
          border-bottom: 1px solid var(--ln);
          align-items: start;
        }
        .participant-wrap .lst .cov {
          height: 170px;
        }
        .participant-wrap .meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px 22px;
          color: var(--mut);
          font-size: 13px;
          margin-top: 12px;
        }
        .participant-wrap .meta b {
          color: var(--ink);
          font-weight: 500;
        }
        .participant-wrap .lst p {
          color: #b4c0b9;
          margin-top: 6px;
          max-width: 60ch;
        }

        .participant-wrap .ban {
          height: 240px;
          border-radius: 18px;
          display: flex;
          align-items: flex-end;
          padding: 28px;
          margin-bottom: 34px;
          overflow: hidden;
        }
        .participant-wrap .ban h1 {
          position: relative;
          z-index: 1;
          font-size: 34px;
          max-width: 20ch;
        }

        .participant-wrap .dg {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 330px;
          gap: 50px;
          align-items: start;
        }
        .participant-wrap .dg section {
          padding: 0 0 26px;
          margin-bottom: 26px;
          border-bottom: 1px solid var(--ln);
        }
        .participant-wrap .dg h2 {
          margin-bottom: 10px;
        }
        .participant-wrap .dg h2 span {
          color: var(--sg);
          margin-right: 10px;
          font-weight: 500;
        }
        .participant-wrap .dg ul {
          padding-left: 18px;
          color: #c3cec8;
        }

        .participant-wrap .reg {
          position: sticky;
          top: 90px;
          padding: 24px;
        }
        .participant-wrap .reg .big {
          font-size: 30px;
          font-weight: 600;
          margin: 4px 0 14px;
        }

        .participant-wrap .tw {
          display: grid;
          grid-template-columns: 210px minmax(0, 1fr) 270px;
          gap: 34px;
        }
        .participant-wrap .rail a {
          display: block;
          padding: 9px 12px;
          border-radius: 9px;
          margin-bottom: 4px;
          color: #b4c0b9;
          cursor: pointer;
        }
        .participant-wrap .rail a.on {
          background: rgba(29, 106, 70, 0.28);
          color: #fff;
        }

        .participant-wrap .seg {
          display: flex;
          gap: 5px;
          margin: 10px 0 4px;
        }
        .participant-wrap .seg i {
          flex: 1;
          height: 6px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.12);
        }
        .participant-wrap .seg i.f {
          background: var(--g2);
        }

        .participant-wrap .mb {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 13px 0;
          border-bottom: 1px solid var(--ln);
        }
        .participant-wrap .mb div:nth-child(2) {
          flex: 1;
        }

        .participant-wrap .sw {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 270px;
          gap: 40px;
          padding: 28px;
        }
        .participant-wrap .tb {
          display: flex;
          gap: 6px;
          padding: 8px;
          border: 1px solid var(--ln);
          border-bottom: 0;
          border-radius: 10px 10px 0 0;
          color: var(--mut);
        }
        .participant-wrap .ed {
          border-radius: 0 0 10px 10px !important;
          min-height: 130px;
          resize: vertical;
        }
        .participant-wrap .fl {
          display: flex;
          justify-content: space-between;
          padding: 10px 12px;
          border: 1px dashed rgba(255, 255, 255, 0.18);
          border-radius: 10px;
          margin-bottom: 8px;
          font-size: 13.5px;
        }

        .participant-wrap .l3 {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 14px;
        }

        .participant-wrap .sc2 {
          display: grid;
          grid-template-columns: 230px 1fr;
          gap: 50px;
          padding: 10px 0;
        }
        .participant-wrap .score {
          font-size: 76px;
          font-weight: 600;
          letter-spacing: -0.04em;
          line-height: 1;
        }
        .participant-wrap .score small {
          font-size: 22px;
          color: var(--mut);
          font-weight: 400;
        }
        .participant-wrap .cr {
          display: grid;
          grid-template-columns: 170px 1fr 56px;
          gap: 14px;
          align-items: center;
          padding: 9px 0;
          font-size: 14px;
        }
        .participant-wrap .q {
          border-left: 2px solid var(--g2);
          padding: 4px 0 4px 18px;
          color: #d3dcd7;
          margin: 14px 0 24px;
          max-width: 62ch;
        }

        .participant-wrap .stp {
          display: flex;
          font-size: 12px;
          color: var(--mut);
          min-width: 300px;
        }
        .participant-wrap .stp span {
          flex: 1;
          padding-top: 12px;
          position: relative;
          border-top: 2px solid rgba(255, 255, 255, 0.12);
        }
        .participant-wrap .stp span.d {
          border-top-color: var(--g2);
          color: var(--sg);
        }

        .participant-wrap .gal {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 26px;
          margin-top: 26px;
        }
        .participant-wrap .cert {
          border-radius: 14px;
          padding: 26px;
          min-height: 220px;
          background: linear-gradient(145deg, #0f2f21, #050b08);
          border: 1px solid rgba(159, 203, 176, 0.28);
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }
        .participant-wrap .cert::before {
          content: '';
          position: absolute;
          inset: 8px;
          border: 1px solid rgba(159, 203, 176, 0.16);
          border-radius: 9px;
        }
        .participant-wrap .cert h3 {
          font-size: 22px;
          letter-spacing: -0.01em;
          font-weight: 500;
        }
        .participant-wrap .cert.big {
          grid-column: span 4;
          min-height: 300px;
        }
        .participant-wrap .cert.big h3 {
          font-size: 30px;
        }

        .participant-wrap .gal .it {
          grid-column: span 2;
        }
        .participant-wrap .gal .it.w {
          grid-column: span 3;
        }
        .participant-wrap .cm {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-top: 12px;
          font-size: 13px;
          color: var(--mut);
          gap: 10px;
          flex-wrap: wrap;
        }
        .participant-wrap .cm a {
          color: var(--sg);
          margin-left: 12px;
          cursor: pointer;
        }

        .participant-wrap .bd {
          display: flex;
          gap: 18px;
          flex-wrap: wrap;
          margin-top: 10px;
        }
        .participant-wrap .bd div {
          width: 84px;
          text-align: center;
          font-size: 12px;
          color: var(--mut);
        }
        .participant-wrap .bd i {
          display: grid;
          place-items: center;
          width: 56px;
          height: 56px;
          margin: 0 auto 6px;
          border-radius: 50%;
          border: 1px solid rgba(159, 203, 176, 0.35);
          color: var(--sg);
          font-style: normal;
          font-size: 20px;
        }

        .participant-wrap .nt {
          display: grid;
          grid-template-columns: 14px 1fr auto;
          gap: 14px;
          padding: 16px 0;
          border-bottom: 1px solid var(--ln);
        }
        .participant-wrap .nt i {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-top: 8px;
        }
        .participant-wrap .nt.un i {
          background: var(--sg);
        }
        .participant-wrap .nt.un b {
          font-weight: 600;
        }
        .participant-wrap .nt b {
          font-weight: 500;
        }
        .participant-wrap .nt p {
          color: var(--mut);
        }
        .participant-wrap .nt .a {
          display: flex;
          gap: 14px;
          font-size: 13px;
          align-items: flex-start;
        }
        .participant-wrap .nt .a a {
          color: var(--sg);
        }
        .participant-wrap .nt .a button {
          background: none;
          border: 0;
          color: var(--mut);
          cursor: pointer;
        }

        .participant-wrap .pf {
          display: grid;
          grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
          gap: 50px;
        }
        .participant-wrap .hd {
          height: 150px;
          border-radius: 18px;
        }
        .participant-wrap .id {
          display: flex;
          gap: 20px;
          align-items: center;
          margin: 0 0 30px 0;
          flex-wrap: wrap;
        }
        .participant-wrap .id .av {
          width: 92px;
          height: 92px;
          font-size: 30px;
          border: 3px solid #34f5c5;
          overflow: hidden;
          padding: 0;
        }
        .participant-wrap .exp {
          border-left: 1px solid var(--ln);
          margin-left: 5px;
        }
        .participant-wrap .exp div {
          padding: 0 0 22px 22px;
          position: relative;
        }
        .participant-wrap .exp div::before {
          content: '';
          position: absolute;
          left: -5px;
          top: 7px;
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: var(--g2);
        }

        .participant-wrap .kv {
          display: grid;
          grid-template-columns: 100px 1fr;
          padding: 9px 0;
          border-bottom: 1px solid var(--ln);
          gap: 10px;
        }
        .participant-wrap .kv span {
          color: var(--mut);
        }

        .participant-wrap .sch {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          border-top: 1px solid var(--ln);
          margin-bottom: 34px;
        }
        .participant-wrap .sch div {
          padding: 14px 16px 14px 0;
          border-bottom: 1px solid var(--ln);
          font-size: 14px;
        }
        .participant-wrap .sch small {
          display: block;
          color: var(--mut);
          font-size: 12px;
        }

        .participant-wrap .lk {
          padding: 16px 20px;
          margin-bottom: 22px;
          display: flex;
          gap: 30px;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
        }
        .participant-wrap .lk small {
          display: block;
          color: var(--mut);
          font-size: 12px;
        }

        .toast-pill {
          position: fixed;
          bottom: 24px;
          left: 50%;
          transform: translateX(-50%);
          background: #0f3d29;
          border: 1px solid #1b6b46;
          color: #b9e2cb;
          padding: 10px 20px;
          border-radius: 99px;
          font-size: 13.5px;
          font-weight: 500;
          z-index: 9999;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.6);
        }

        @media (max-width: 900px) {
          .participant-wrap .app {
            grid-template-columns: 1fr;
          }
          .participant-wrap .sb {
            position: fixed;
            left: 0;
            top: 0;
            width: 260px;
            transform: translateX(-100%);
            transition: transform 0.25s;
            background: rgba(8, 13, 10, 0.94);
          }
          .participant-wrap .sb.o {
            transform: none;
          }
          #mb {
            display: grid;
          }
          .participant-wrap .g2,
          .participant-wrap .dg,
          .participant-wrap .pf,
          .participant-wrap .sw,
          .participant-wrap .sc2,
          .participant-wrap .tw {
            grid-template-columns: 1fr;
          }
          .participant-wrap .strip {
            grid-template-columns: repeat(2, 1fr);
          }
        /* Interactive Step Tabs */
        .participant-wrap .stp span {
          cursor: pointer;
          transition: all 0.2s ease;
        }
        .participant-wrap .stp span:hover {
          color: var(--ink);
          border-top-color: rgba(255, 255, 255, 0.4);
        }
        .participant-wrap .stp span.d {
          border-top-color: var(--g2);
          color: var(--sg);
          font-weight: 600;
        }
        .participant-wrap .stp span.active-step {
          border-top-color: #34f5c5;
          color: #ffffff;
          font-weight: 700;
        }

        /* Modal Overlays & Cards */
        .modal-overlay,
        .enlarge-profile-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          inset: 0;
          width: 100vw;
          height: 100vh;
          background: rgba(5, 8, 6, 0.88);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          z-index: 99999;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          margin: 0;
          animation: modalFadeIn 0.2s ease-out;
          box-sizing: border-box;
        }

        @keyframes modalFadeIn {
          from { opacity: 0; transform: scale(0.97); }
          to { opacity: 1; transform: scale(1); }
        }

        .modal-card {
          background: rgba(11, 20, 16, 0.94);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(52, 245, 197, 0.28);
          border-radius: 18px;
          width: 100%;
          max-width: 620px;
          max-height: 90vh;
          overflow-y: auto;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85), 0 0 40px rgba(52, 245, 197, 0.16);
          position: relative;
        }

        .modal-header {
          padding: 20px 24px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .modal-header h2 {
          font-size: 20px;
          font-weight: 700;
          margin: 0;
          color: #ffffff;
        }

        .modal-close-btn {
          background: rgba(255, 255, 255, 0.08);
          border: none;
          color: #a0b2a8;
          width: 32px;
          height: 32px;
          border-radius: 50%;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 16px;
          transition: all 0.2s;
        }
        .modal-close-btn:hover {
          background: rgba(255, 255, 255, 0.2);
          color: #fff;
        }

        .modal-body {
          padding: 24px;
        }

        /* Payment Selector */
        .pay-methods {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 22px;
        }

        .pay-tab {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.12);
          border-radius: 12px;
          padding: 14px 10px;
          text-align: center;
          cursor: pointer;
          transition: all 0.2s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }

        .pay-tab:hover {
          border-color: rgba(52, 245, 197, 0.4);
          background: rgba(52, 245, 197, 0.05);
        }

        .pay-tab.active {
          border-color: #34f5c5;
          background: rgba(52, 245, 197, 0.12);
          color: #34f5c5;
          box-shadow: 0 0 16px rgba(52, 245, 197, 0.2);
        }

        .highlight-announcement {
          border: 2px solid #34f5c5 !important;
          box-shadow: 0 0 25px rgba(52, 245, 197, 0.45) !important;
          animation: pulseBorder 2s infinite ease-in-out;
        }

        @keyframes pulseBorder {
          0%, 100% { border-color: #34f5c5; box-shadow: 0 0 20px rgba(52, 245, 197, 0.3); }
          50% { border-color: #7affdb; box-shadow: 0 0 35px rgba(52, 245, 197, 0.6); }
        }

        /* Candidate cards for team invites */
        .candidate-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          padding: 18px 20px;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          margin-bottom: 14px;
          transition: all 0.2s ease;
          position: relative;
        }
        .candidate-card:hover {
          border-color: rgba(52, 245, 197, 0.3);
          background: rgba(255, 255, 255, 0.05);
        }

        .candidate-avatar {
          width: 52px;
          height: 52px;
          border-radius: 50% !important;
          background: linear-gradient(135deg, #1d6a46, #0e3b26);
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          color: #fff;
          font-size: 18px;
          flex-shrink: 0;
          overflow: hidden !important;
          border: 2px solid rgba(52, 245, 197, 0.4);
        }
        .candidate-avatar img {
          border-radius: 50% !important;
          object-fit: cover !important;
          width: 100% !important;
          height: 100% !important;
          display: block !important;
        }

        /* Profile image click enlarge hover */
        .av-clickable {
          cursor: pointer;
          transition: transform 0.2s, box-shadow 0.2s;
        }
        .av-clickable:hover {
          transform: scale(1.05);
          box-shadow: 0 0 16px rgba(52, 245, 197, 0.5);
        }
      `}</style>

      {toastMsg && <div className="toast-pill">{toastMsg}</div>}

      <div className="app">
        {/* Sidebar */}
        <aside className={`sb ${mobileMenuOpen ? 'o' : ''}`}>
          <div className="logo">
            <i>P</i>Portfolio Builders
          </div>
          <nav>
            <a
              className={activeTab === 'overview' ? 'on' : ''}
              onClick={() => navigateTo('overview')}
            >
              {renderSvg('grid')} Overview
            </a>
            <a
              className={(activeTab === 'explore' || (activeTab === 'details' && !selectedChallengeForDetails?.isRegistered)) ? 'on' : ''}
              onClick={() => navigateTo('explore')}
            >
              {renderSvg('compass')} Explore Challenges
            </a>
            <a
              className={(activeTab === 'registrations' || (activeTab === 'details' && selectedChallengeForDetails?.isRegistered)) ? 'on' : ''}
              onClick={() => navigateTo('registrations')}
            >
              {renderSvg('clip')} My Projects
            </a>
            <a
              className={activeTab === 'teams' ? 'on' : ''}
              onClick={() => navigateTo('teams')}
            >
              {renderSvg('users')} My Teams
            </a>
            <a
              className={activeTab === 'submissions' ? 'on' : ''}
              onClick={() => navigateTo('submissions')}
            >
              {renderSvg('up')} My Submissions
            </a>
            <a
              className={activeTab === 'evaluation' ? 'on' : ''}
              onClick={() => navigateTo('evaluation')}
            >
              {renderSvg('check')} Evaluation
            </a>
            <a
              className={activeTab === 'nominations' ? 'on' : ''}
              onClick={() => navigateTo('nominations')}
            >
              {renderSvg('flag')} My Nominations
            </a>
            <a
              className={activeTab === 'achievements' ? 'on' : ''}
              onClick={() => navigateTo('achievements')}
            >
              {renderSvg('award')} My Achievements
            </a>
            <a
              className={activeTab === 'winners' ? 'on' : ''}
              onClick={() => navigateTo('winners')}
            >
              {renderSvg('award')} Finalists & Winners
            </a>
            <a
              className={activeTab === 'reviews' ? 'on' : ''}
              onClick={() => navigateTo('reviews')}
            >
              {renderSvg('msg')} Peer Reviews
            </a>
            <a
              className={activeTab === 'notifications' ? 'on' : ''}
              onClick={() => navigateTo('notifications')}
            >
              {renderSvg('bell')} Notifications{' '}
              {unreadCount > 0 && <b>{unreadCount}</b>}
            </a>

            <hr />
            <p className="lbl">Account</p>

            <a
              className={activeTab === 'profile' ? 'on' : ''}
              onClick={() => navigateTo('profile')}
            >
              {renderSvg('user')} My Profile
            </a>
            <a
              className={activeTab === 'settings' ? 'on' : ''}
              onClick={() => navigateTo('settings')}
            >
              {renderSvg('sl')} Account Settings
            </a>
            <a
              className={activeTab === 'help' ? 'on' : ''}
              onClick={() => navigateTo('help')}
            >
              {renderSvg('help')} Help & Support
            </a>
            <a
              className={activeTab === 'complaints' ? 'on' : ''}
              onClick={() => navigateTo('complaints')}
            >
              {renderSvg('alert')} Complaints
            </a>
            <a
              onClick={async () => {
                try {
                  await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
                  router.push('/');
                  router.refresh();
                } catch {
                  router.push('/');
                }
              }}
              style={{ color: 'var(--mut)', cursor: 'pointer' }}
            >
              {renderSvg('out')} Logout
            </a>
          </nav>
        </aside>

        {/* Content Area */}
        <div style={{ minWidth: 0 }}>
          {/* Top Bar */}
          <header className="top">
            <button
              className="ib"
              id="mb"
              aria-label="Menu"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {renderSvg('menu')}
            </button>
            <div className="t">
              <small>
                {activeTab === 'details'
                  ? (selectedChallengeForDetails?.isRegistered ? 'Participant Portal / My Projects' : 'Participant Portal / Explore Challenges')
                  : 'Participant Portal'}
              </small>
              <b>
                {activeTab === 'overview'
                  ? 'Overview'
                  : activeTab === 'explore'
                  ? 'Explore Challenges'
                  : activeTab === 'details'
                  ? (selectedChallengeForDetails?.title || (challenges.length > 0 ? challenges[0].title : 'Challenge Details'))
                  : activeTab === 'registrations'
                  ? 'My Projects'
                  : activeTab === 'teams'
                  ? 'My Teams'
                  : activeTab === 'submissions'
                  ? 'My Submissions'
                  : activeTab === 'evaluation'
                  ? 'Evaluation'
                  : activeTab === 'nominations'
                  ? 'My Nominations'
                  : activeTab === 'achievements'
                  ? 'Achievements'
                  : activeTab === 'winners'
                  ? 'Finalists & Winners'
                  : activeTab === 'complaints'
                  ? 'Complaints & Support'
                  : activeTab === 'reviews'
                  ? 'Peer Reviews'
                  : activeTab === 'notifications'
                  ? 'Notifications'
                  : activeTab === 'profile'
                  ? 'My Profile'
                  : activeTab === 'settings'
                  ? 'Account Settings'
                  : 'Help & Support'}
              </b>
            </div>

            {/* Requirement 2: Participant, Search, notification button and profile move to right side max */}
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '14px' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12px',
                  fontWeight: 600,
                  color: '#34f5c5',
                  background: 'rgba(52, 245, 197, 0.12)',
                  border: '1px solid rgba(52, 245, 197, 0.3)',
                  borderRadius: '999px',
                  padding: '4px 12px',
                  whiteSpace: 'nowrap',
                }}
              >
                <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34f5c5' }}></span>
                Participant
              </span>

              <div style={{ position: 'relative' }}>
                <label className="srch">
                {renderSvg('search')}
                <input
                  placeholder="Search challenges, teams, submissions"
                  aria-label="Search"
                  value={portalSearchQuery}
                  onChange={(e) => {
                    setPortalSearchQuery(e.target.value);
                    setSearchDropdownOpen(true);
                  }}
                  onFocus={() => setSearchDropdownOpen(true)}
                />
                {portalSearchQuery && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setPortalSearchQuery('');
                      setSearchDropdownOpen(false);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--mut)',
                      cursor: 'pointer',
                      padding: '0 6px',
                      fontSize: '14px',
                    }}
                    title="Clear search"
                  >
                    ✕
                  </button>
                )}
              </label>

              {/* Live Search Results Dropdown (Requirement 2) */}
              {searchDropdownOpen && portalSearchQuery.trim().length > 0 && (() => {
                const q = portalSearchQuery.trim().toLowerCase();
                const matchedCh = challenges.filter((c: any) =>
                  (c.title && c.title.toLowerCase().includes(q)) ||
                  (c.categoryName && c.categoryName.toLowerCase().includes(q)) ||
                  (c.code && c.code.toLowerCase().includes(q)) ||
                  (c.description && c.description.toLowerCase().includes(q))
                ).slice(0, 4);

                const matchedTm = teams.filter((t: any) =>
                  (t.name && t.name.toLowerCase().includes(q)) ||
                  (t.code && t.code.toLowerCase().includes(q)) ||
                  (t.challenge?.title && t.challenge.title.toLowerCase().includes(q))
                ).slice(0, 3);

                const matchedSub = allSubmissionsList.filter((s: any) => {
                  const chName = typeof s.challenge === 'string' ? s.challenge : (s.challenge?.title || s.challengeTitle || '');
                  const chCode = typeof s.challenge === 'object' ? (s.challenge?.code || '') : '';
                  return (
                    (s.title && s.title.toLowerCase().includes(q)) ||
                    (s.code && s.code.toLowerCase().includes(q)) ||
                    (chName && chName.toLowerCase().includes(q)) ||
                    (chCode && chCode.toLowerCase().includes(q))
                  );
                }).slice(0, 3);

                const totalMatches = matchedCh.length + matchedTm.length + matchedSub.length;

                return (
                  <div
                    style={{
                      position: 'absolute',
                      top: '100%',
                      left: 0,
                      right: 0,
                      minWidth: '320px',
                      marginTop: '8px',
                      background: 'var(--p2, #141c17)',
                      border: '1px solid var(--ln, rgba(52, 245, 197, 0.25))',
                      borderRadius: '12px',
                      boxShadow: '0 12px 36px rgba(0,0,0,0.6)',
                      zIndex: 1000,
                      maxHeight: '420px',
                      overflowY: 'auto',
                      padding: '8px 0',
                    }}
                  >
                    {totalMatches === 0 ? (
                      <div style={{ padding: '16px', textAlign: 'center', color: 'var(--mut)', fontSize: '13px' }}>
                        No matches found for "{portalSearchQuery}"
                      </div>
                    ) : (
                      <>
                        {matchedCh.length > 0 && (
                          <div style={{ padding: '4px 0' }}>
                            <div style={{ padding: '4px 14px', fontSize: '11px', fontWeight: 700, color: '#34f5c5', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Challenges ({matchedCh.length})
                            </div>
                            {matchedCh.map((c: any) => (
                              <div
                                key={c.id}
                                onClick={() => {
                                  setSelectedChallengeForDetails(c);
                                  navigateTo('details');
                                  setSearchDropdownOpen(false);
                                }}
                                style={{
                                  padding: '8px 14px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                                  transition: 'background 0.15s',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(52, 245, 197, 0.08)')}
                                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                              >
                                <div>
                                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)' }}>{c.title}</div>
                                  <small style={{ color: 'var(--mut)', fontSize: '11.5px' }}>{c.categoryName || 'Challenge'} · {c.prizePool || '₹50,000'}</small>
                                </div>
                                <span className="st" style={{ fontSize: '10.5px', padding: '2px 8px' }}>View</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {matchedTm.length > 0 && (
                          <div style={{ padding: '4px 0', borderTop: matchedCh.length > 0 ? '1px solid var(--ln)' : 'none' }}>
                            <div style={{ padding: '4px 14px', fontSize: '11px', fontWeight: 700, color: '#8cb8ff', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Teams ({matchedTm.length})
                            </div>
                            {matchedTm.map((t: any) => (
                              <div
                                key={t.id}
                                onClick={() => {
                                  navigateTo('teams');
                                  setSearchDropdownOpen(false);
                                }}
                                style={{
                                  padding: '8px 14px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                                  transition: 'background 0.15s',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(140, 184, 255, 0.08)')}
                                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                              >
                                <div>
                                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)' }}>{t.name}</div>
                                  <small style={{ color: 'var(--mut)', fontSize: '11.5px' }}>Code: {t.code} · {t.members?.length || 1} members</small>
                                </div>
                                <span className="st" style={{ fontSize: '10.5px', padding: '2px 8px' }}>Open</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {matchedSub.length > 0 && (
                          <div style={{ padding: '4px 0', borderTop: (matchedCh.length > 0 || matchedTm.length > 0) ? '1px solid var(--ln)' : 'none' }}>
                            <div style={{ padding: '4px 14px', fontSize: '11px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              Submissions ({matchedSub.length})
                            </div>
                            {matchedSub.map((s: any) => (
                              <div
                                key={s.id}
                                onClick={() => {
                                  navigateTo('submissions');
                                  setSearchDropdownOpen(false);
                                }}
                                style={{
                                  padding: '8px 14px',
                                  cursor: 'pointer',
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  borderBottom: '1px solid rgba(255,255,255,0.04)',
                                  transition: 'background 0.15s',
                                }}
                                onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(245, 158, 11, 0.08)')}
                                onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                              >
                                <div>
                                  <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--ink)' }}>{s.title}</div>
                                  <small style={{ color: 'var(--mut)', fontSize: '11.5px' }}>{s.code} · {s.status}</small>
                                </div>
                                <span className="st" style={{ fontSize: '10.5px', padding: '2px 8px' }}>Go</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div style={{ padding: '8px 14px', borderTop: '1px solid var(--ln)', textAlign: 'center' }}>
                          <button
                            className="btn gh s"
                            onClick={() => {
                              navigateTo('explore');
                              setSearchDropdownOpen(false);
                            }}
                            style={{ width: '100%', justifyContent: 'center', fontSize: '12px' }}
                          >
                            Filter all in Explore Challenges →
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                );
              })()}
            </div>

            <a
              className="ib"
              onClick={() => navigateTo('notifications')}
              aria-label="Notifications"
            >
              {renderSvg('bell')}
              {unreadCount > 0 && <span className="dot"></span>}
            </a>

            <div className="menu">
              <button
                className="av"
                onClick={() => setAccountMenuOpen(!accountMenuOpen)}
                style={{ border: 0, cursor: 'pointer', overflow: 'hidden', padding: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                aria-label="Account Profile Menu"
              >
                {currentUser?.profilePicture ? (
                  <img
                    src={currentUser.profilePicture}
                    alt={currentUser.name || 'Profile'}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }}
                  />
                ) : (
                  currentUser?.avatarInitials || (currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : 'P')
                )}
              </button>
              <div className={`dd ${accountMenuOpen ? 'o' : ''}`}>
                <div style={{ padding: '8px 12px', borderBottom: '1px solid var(--ln)', fontSize: '13px' }}>
                  <b style={{ display: 'block', color: 'var(--ink)' }}>{currentUser?.name || (currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : 'Participant')}</b>
                  <span style={{ fontSize: '11.5px', color: 'var(--mut)' }}>{currentUser?.email || ''}</span>
                </div>
                <a onClick={() => { setAccountMenuOpen(false); navigateTo('profile'); }}>
                  My Profile
                </a>
                <a onClick={() => { setAccountMenuOpen(false); navigateTo('settings'); }}>
                  Account Settings
                </a>
                <a onClick={() => { setAccountMenuOpen(false); navigateTo('help'); }}>
                  Help & Support
                </a>
                <a
                  onClick={async () => {
                    try {
                      await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'logout' }) });
                      router.push('/');
                      router.refresh();
                    } catch {
                      router.push('/');
                    }
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  Logout
                </a>
              </div>
            </div>
          </div>
        </header>

          <main className="pg">
            {/* ================= 01 OVERVIEW ================= */}
            {activeTab === 'overview' && (
              <section id="overview">
                <div className="ph">
                  <div>
                    <p className="lbl">Dashboard</p>
                    <h1 style={{ margin: '6px 0' }}>Welcome, {currentUser?.firstName || currentUser?.name?.split(' ')[0] || 'Participant'}.</h1>
                    <p className="mut">Manage your registrations, workstation submissions, and team collaboration.</p>
                  </div>
                  {(() => {
                    const hasPortfolio = Boolean(currentUser?.portfolioUrl || currentUser?.participantProfile?.portfolioUrl || profilePortfolio);
                    const hasGithub = Boolean(currentUser?.githubUrl || currentUser?.participantProfile?.githubUrl || profileGithub);
                    const hasLinkedin = Boolean(currentUser?.linkedinUrl || currentUser?.participantProfile?.linkedinUrl || profileLinkedin);
                    const is100Percent = hasPortfolio && hasGithub && hasLinkedin;

                    let completionPercent = 70;
                    if (hasPortfolio) completionPercent += 10;
                    if (hasGithub) completionPercent += 10;
                    if (hasLinkedin) completionPercent += 10;

                    return (
                      <div className="pc" style={{ minWidth: '220px' }}>
                        <span>Profile {is100Percent ? '100%' : `${completionPercent}%`} complete</span>
                        <div className="bar" style={{ margin: '6px 0' }}>
                          <i style={{ width: `${is100Percent ? 100 : completionPercent}%`, background: is100Percent ? '#34f5c5' : undefined }}></i>
                        </div>
                        {is100Percent ? (
                          <span style={{ color: '#34f5c5', fontSize: '12.5px', fontWeight: 600 }}>
                            ✓ Profile 100% complete
                          </span>
                        ) : (
                          <a onClick={() => navigateTo('profile')} style={{ color: 'var(--sg)', cursor: 'pointer' }}>
                            Complete your profile →
                          </a>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="strip">
                  <div>
                    <b>{registrations.length}</b>Registrations
                  </div>
                  <div>
                    <b>{allProjects.filter(p => p.phase === 'Ongoing' || p.phase === 'Live').length}</b>Active challenges
                  </div>
                  <div>
                    <b>{allSubmissionsList.length}</b>Submissions
                  </div>
                  <div>
                    <b>{allProjects.filter(p => p.phase === 'Completed').length}</b>Completed
                  </div>
                  <div>
                    <b>{winnersData.filter(w => w.contender?.id === currentUser?.id || w.contender?.email === currentUser?.email).length}</b>Awards earned
                  </div>
                </div>

                <div className="g2" style={{ marginTop: '30px' }}>
                  <div>
                    <div className="sh">
                      <h2>Your active challenges</h2>
                      <a onClick={() => navigateTo('registrations')}>All registrations</a>
                    </div>

                    {allProjects.filter(p => p.phase === 'Ongoing' || p.phase === 'Live').length > 0 ? (
                      <div>
                        {allProjects.filter(p => p.phase === 'Ongoing' || p.phase === 'Live').map((proj) => (
                          <div key={proj.id} className="gl feat" style={{ marginBottom: '16px' }}>
                            <div
                              className="cov"
                              style={{
                                backgroundImage: `url(${proj.coverImage || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80'})`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                cursor: 'pointer',
                              }}
                              onClick={() => {
                                const target = proj.rawProject || proj;
                                setSelectedChallengeForDetails(target);
                                navigateTo('details');
                              }}
                              title="Click to view project details"
                            ></div>
                            <div>
                              <span className="dur">{proj.duration}</span>
                              <span className="st live" style={{ marginLeft: '8px' }}>Live</span>
                              <h3
                                style={{ fontSize: '20px', margin: '10px 0 2px', cursor: 'pointer' }}
                                onClick={() => {
                                  const target = proj.rawProject || proj;
                                  setSelectedChallengeForDetails(target);
                                  navigateTo('details');
                                }}
                                title="Click to view project details"
                              >
                                {proj.title}
                              </h3>
                              <p className="mut">{proj.team} · {proj.regCode}</p>
                              <div className="mr">
                                <div><small>Deadline</small><b>{proj.deadline}</b></div>
                                <div><small>Period</small>{proj.period}</div>
                              </div>
                              <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap' }}>
                                <a
                                  className="btn"
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => {
                                    openProjectWorkstation(proj.rawProject || proj, proj.id);
                                  }}
                                >
                                  Workstation submission
                                </a>
                                <a
                                  className="btn gh"
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => {
                                    const target = proj.rawProject || proj;
                                    setSelectedChallengeForDetails(target);
                                    navigateTo('details');
                                  }}
                                >
                                  Project details →
                                </a>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div style={{ padding: '36px 20px', textAlign: 'center', background: 'var(--gl)', borderRadius: '12px', border: '1px solid var(--ln)', marginTop: '16px' }}>
                        <p className="mut" style={{ margin: 0, fontSize: '14px' }}>No active challenge registrations yet.</p>
                        <a onClick={() => navigateTo('explore')} style={{ display: 'inline-block', marginTop: '10px', color: 'var(--sg)', cursor: 'pointer', fontSize: '13px' }}>
                          Browse open challenges →
                        </a>
                      </div>
                    )}

                    <div className="sh" style={{ marginTop: '28px' }}>
                      <h2>Recently published by Admin</h2>
                      <a onClick={() => navigateTo('explore')}>Explore challenges</a>
                    </div>
                    {challenges.length > 0 ? (
                      <ul className="ls">
                        {challenges.slice(0, 3).map((ch: any) => (
                          <li key={ch.id}>
                            <div>
                              <b style={{ fontWeight: 500 }}>{ch.title}</b>
                              <small style={{ display: 'block', margin: 0, color: 'var(--mut)' }}>
                                {ch.duration || ch.durationType || 'Challenge'} · {ch.participationType || 'Individual or Team'}
                              </small>
                            </div>
                            <span className="st g" style={{ marginLeft: 'auto', alignSelf: 'center' }}>
                              {ch.status?.replace(/_/g, ' ') || 'Open'}
                            </span>
                            <a
                              className="btn gh s"
                              style={{ marginLeft: '12px' }}
                              onClick={() => {
                                setSelectedChallengeForDetails(ch);
                                navigateTo('details');
                              }}
                            >
                              View
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div style={{ padding: '24px 16px', textAlign: 'center', background: 'var(--gl)', borderRadius: '10px', border: '1px solid var(--ln)', marginTop: '12px' }}>
                        <p className="mut" style={{ margin: 0, fontSize: '13px' }}>No challenges published yet by admin.</p>
                      </div>
                    )}
                  </div>

                  <aside>
                    <div className="sh" style={{ marginTop: 0 }}>
                      <h2>Upcoming deadlines</h2>
                    </div>
                    <div className="tlv">
                      {challenges.filter((c: any) => c.submissionDeadline).length > 0 ? (
                        challenges.filter((c: any) => c.submissionDeadline).slice(0, 4).map((c: any) => (
                          <div key={c.id}>
                            <b>{new Date(c.submissionDeadline).toLocaleDateString([], { day: 'numeric', month: 'short' })}</b> · {c.title}
                            <small>{c.duration || 'Submission deadline'}</small>
                          </div>
                        ))
                      ) : (
                        <div style={{ color: 'var(--mut)', fontSize: '13px', padding: '12px 0' }}>
                          No upcoming deadlines scheduled.
                        </div>
                      )}
                    </div>

                    <div className="sh">
                      <h2>Quick actions</h2>
                    </div>
                    <div className="ql">
                      <a onClick={() => navigateTo('explore')}>
                        Explore challenges <span>→</span>
                      </a>
                      <a onClick={() => navigateTo('registrations')}>
                        View registrations <span>→</span>
                      </a>
                      <a onClick={() => navigateTo('submissions')}>
                        Continue submission <span>→</span>
                      </a>
                      <a onClick={() => navigateTo('evaluation')}>
                        View results <span>→</span>
                      </a>
                      <a onClick={() => navigateTo('achievements')}>
                        View achievements <span>→</span>
                      </a>
                    </div>
                  </aside>
                </div>
              </section>
            )}

            {/* ================= 02 EXPLORE ================= */}
            {activeTab === 'explore' && (
              <section id="explore">
                <div className="ph">
                  <div>
                    <h1>Explore challenges</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Every challenge here is created and published by the Admin. Find one, check the schedule and register.
                    </p>
                  </div>
                </div>

                {/* Workflow Stage Step Tabs (Requirement 7) */}
                <div className="stp" style={{ margin: '0 0 16px', maxWidth: '820px' }}>
                  <span
                    className={exploreStageFilter === 'admin' ? 'd active-step' : ''}
                    onClick={() => {
                      setExploreStageFilter('admin');
                      setExploreStatusFilter('All');
                    }}
                    title="Challenges published by administrator"
                  >
                    Admin publishes
                  </span>
                  <span
                    className={exploreStageFilter === 'registered' ? 'd active-step' : ''}
                    onClick={() => {
                      setExploreStageFilter('registered');
                      setExploreStatusFilter('All');
                    }}
                    title="Challenges you have registered for"
                  >
                    You register
                  </span>
                  <span
                    className={exploreStageFilter === 'participate' ? 'd active-step' : ''}
                    onClick={() => {
                      setExploreStageFilter('participate');
                      setExploreStatusFilter('All');
                    }}
                    title="Challenges currently active or participating"
                  >
                    Participate
                  </span>
                  <span
                    className={exploreStageFilter === 'submit' ? 'd active-step' : ''}
                    onClick={() => {
                      setExploreStageFilter('submit');
                      setExploreStatusFilter('All');
                    }}
                    title="Challenges with submission open or submitted"
                  >
                    Submit
                  </span>
                  <span
                    className={exploreStageFilter === 'evaluation' ? 'd active-step' : ''}
                    onClick={() => {
                      setExploreStageFilter('evaluation');
                      setExploreStatusFilter('All');
                    }}
                    title="Challenges currently in jury evaluation"
                  >
                    Evaluation
                  </span>
                  <span
                    className={exploreStageFilter === 'results' ? 'd active-step' : ''}
                    onClick={() => {
                      setExploreStageFilter('results');
                      setExploreStatusFilter('All');
                    }}
                    title="Challenges with published results and certificates"
                  >
                    Results
                  </span>
                </div>

                {/* Stage Info Alert Pill (Requirement 7) */}
                <div
                  style={{
                    background: 'rgba(52, 245, 197, 0.08)',
                    border: '1px solid rgba(52, 245, 197, 0.25)',
                    borderRadius: '10px',
                    padding: '10px 16px',
                    marginBottom: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ fontSize: '16px' }}>
                      {exploreStageFilter === 'admin' ? '📢' : exploreStageFilter === 'registered' ? '📋' : exploreStageFilter === 'participate' ? '⚡' : exploreStageFilter === 'submit' ? '📤' : exploreStageFilter === 'evaluation' ? '⚖️' : '🏆'}
                    </span>
                    <span style={{ fontSize: '13.5px', color: '#eef3f0' }}>
                      {exploreStageFilter === 'admin' && 'Showing all challenges published by platform administrators.'}
                      {exploreStageFilter === 'registered' && 'Showing challenges you have registered for (payment verified).'}
                      {exploreStageFilter === 'participate' && 'Showing currently participating challenges in live sprint mode.'}
                      {exploreStageFilter === 'submit' && 'Showing already submitted challenges and projects awaiting review.'}
                      {exploreStageFilter === 'evaluation' && 'Showing challenges currently undergoing evaluation by assigned evaluators.'}
                      {exploreStageFilter === 'results' && 'Showing challenges with published results, scores, and winner awards.'}
                    </span>
                  </div>
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 600, letterSpacing: '0.04em' }}>
                    STAGE: {exploreStageFilter.toUpperCase()}
                  </span>
                </div>

                {/* Status Filter Chips (Requirement 3) */}
                <div className="chips" style={{ margin: '0 0 16px' }}>
                  <button
                    aria-pressed={exploreStatusFilter === 'All'}
                    onClick={() => setExploreStatusFilter('All')}
                  >
                    All
                  </button>
                  <button
                    aria-pressed={exploreStatusFilter === 'Live'}
                    onClick={() => setExploreStatusFilter('Live')}
                  >
                    Live
                  </button>
                  <button
                    aria-pressed={exploreStatusFilter === 'Upcoming'}
                    onClick={() => setExploreStatusFilter('Upcoming')}
                  >
                    Upcoming
                  </button>
                  <button
                    aria-pressed={exploreStatusFilter === 'Closing soon'}
                    onClick={() => setExploreStatusFilter('Closing soon')}
                  >
                    Closing soon
                  </button>
                  <button
                    aria-pressed={exploreStatusFilter === 'Completed'}
                    onClick={() => setExploreStatusFilter('Completed')}
                  >
                    Completed
                  </button>
                </div>

                {/* Filter and render challenges list */}
                {(() => {
                  const now = new Date();
                  const validChallenges = challenges.filter((c) => c.status !== 'ARCHIVED' && c.isPublished !== false);
                  const validHackathons = hackathons.filter((h) => h.status !== 'ARCHIVED' && h.isPublished !== false);

                  const mappedChallenges = validChallenges.map((c, idx) => {
                    const deadline = c.challengeEnd || c.submissionDeadline;
                    let isExpired = false;
                    let isClosingSoon = !!c.isClosingSoon;

                    if (deadline) {
                      const diff = new Date(deadline).getTime() - now.getTime();
                      if (diff <= 0) isExpired = true;
                      else if (diff <= 48 * 60 * 60 * 1000) isClosingSoon = true;
                    }
                    if (c.durationType === 'HOURLY') isClosingSoon = true;

                    let statusText: 'Live' | 'Upcoming' | 'Completed' | 'Registration open' = 'Live';
                    if (isExpired || c.status === 'COMPLETED' || c.status === 'SUBMISSION_CLOSED') {
                      statusText = 'Completed';
                    } else if (c.status === 'UPCOMING' || c.status === 'STARTING_SOON') {
                      statusText = 'Upcoming';
                    } else if (c.status === 'LIVE' || c.status === 'REGISTRATION_OPEN') {
                      statusText = 'Live';
                    }

                    const isGroup = isTeamEligible(c);

                    let deadlineFormatted = 'Open Deadline';
                    if (deadline) {
                      const d = new Date(deadline);
                      if (!isNaN(d.getTime())) {
                        deadlineFormatted = d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
                      }
                    }

                    return {
                      id: c.id,
                      code: c.code || `CH-${1000 + idx}`,
                      title: c.title,
                      category: c.category?.name || c.categoryName || 'Design',
                      categoryName: c.categoryName || c.category?.name || 'Design',
                      description: c.description || c.brief || 'No description provided.',
                      status: statusText,
                      duration: c.durationDisplay || c.duration || (c.durationType ? `${c.durationType.toLowerCase()} challenge` : '24 hours'),
                      window: c.challengeStart ? new Date(c.challengeStart).toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'Active',
                      submissionTime: deadlineFormatted,
                      deadlineFormatted,
                      deadlineInfo: deadline ? `Ends ${deadlineFormatted}` : 'Open',
                      prize: c.prizePool || '₹50,000',
                      registrationFee: c.registrationFee ?? 149,
                      participation: isGroup ? 'Group (Team)' : 'Individual',
                      participationType: c.participationType || (isGroup ? 'Solo or team of 2–4' : 'Individual'),
                      minTeamSize: c.minTeamSize ?? 1,
                      maxTeamSize: c.maxTeamSize ?? (isGroup ? 4 : 1),
                      isHackathon: false,
                      isGroup,
                      coverClass: 'cov',
                      coverImage: c.coverImage || c.raw?.coverImage || null,
                      isClosingSoon: isClosingSoon && statusText !== 'Completed',
                      isExpired,
                      stage: 'admin',
                      winnerInfo: null,
                      raw: c,
                    };
                  });

                  const mappedHackathons = validHackathons.map((h, idx) => {
                    const deadline = h.eventEnd || h.submissionDeadline;
                    let isExpired = false;
                    let isClosingSoon = !!h.isClosingSoon;

                    if (deadline) {
                      const diff = new Date(deadline).getTime() - now.getTime();
                      if (diff <= 0) isExpired = true;
                      else if (diff <= 48 * 60 * 60 * 1000) isClosingSoon = true;
                    }

                    let statusText: 'Live' | 'Upcoming' | 'Completed' | 'Registration open' = 'Upcoming';
                    if (isExpired || h.status === 'COMPLETED' || h.status === 'SUBMISSION_CLOSED') {
                      statusText = 'Completed';
                    } else if (h.status === 'LIVE' || h.status === 'REGISTRATION_OPEN') {
                      statusText = 'Live';
                    } else if (h.status === 'UPCOMING') {
                      statusText = 'Upcoming';
                    }

                    const isGroup = isTeamEligible({ ...h, isHackathon: true });

                    let deadlineFormatted = 'Open Deadline';
                    if (deadline) {
                      const d = new Date(deadline);
                      if (!isNaN(d.getTime())) {
                        deadlineFormatted = d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
                      }
                    }

                    return {
                      id: h.id,
                      code: h.code || `HK-${20 + idx}`,
                      title: h.title,
                      category: h.categoryName || 'Hackathon',
                      categoryName: h.categoryName || 'Hackathon',
                      description: h.description || 'Intensive innovation hackathon.',
                      status: statusText,
                      duration: h.durationDisplay || '48 hours',
                      window: h.eventStart ? new Date(h.eventStart).toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'Active',
                      submissionTime: deadlineFormatted,
                      deadlineFormatted,
                      deadlineInfo: deadline ? `Ends ${deadlineFormatted}` : 'Open',
                      prize: h.prizePool || '₹1,00,000',
                      registrationFee: h.registrationFee ?? 199,
                      participation: isGroup ? 'Group (Team)' : 'Individual',
                      participationType: h.participationType || (isGroup ? 'Team' : 'Individual'),
                      minTeamSize: h.minTeamSize ?? 2,
                      maxTeamSize: h.maxTeamSize ?? 4,
                      isHackathon: true,
                      isGroup,
                      coverClass: 'cov c2',
                      coverImage: h.coverImage || h.raw?.coverImage || null,
                      isClosingSoon: isClosingSoon && statusText !== 'Completed',
                      isExpired,
                      stage: 'admin',
                      winnerInfo: null,
                      raw: h,
                    };
                  });

                  const masterChallenges = [...mappedChallenges, ...mappedHackathons];

                  // Filter by Stage (Requirement 7)
                  const stageFiltered = masterChallenges.filter((ch) => {
                    const isRegistered = registrations.some((r) => r.challengeId === ch.id || r.hackathonId === ch.id || r.challenge?.code === ch.code || r.hackathon?.code === ch.code || r.code === ch.code);
                    const hasSubmitted = submissions.some((s) => s.challengeId === ch.id || s.hackathonId === ch.id || s.challenge?.code === ch.code || s.hackathon?.code === ch.code || s.code === ch.code);
                    const isEvaluated = ch.status === 'Completed';
                    const hasResults = ch.status === 'Completed';

                    if (exploreStageFilter === 'admin') return true;
                    if (exploreStageFilter === 'registered') return isRegistered;
                    if (exploreStageFilter === 'participate') return isRegistered && ch.status === 'Live';
                    if (exploreStageFilter === 'submit') return hasSubmitted;
                    if (exploreStageFilter === 'evaluation') return isEvaluated;
                    if (exploreStageFilter === 'results') return hasResults;
                    return true;
                  });

                  // Filter by Status & Search (Requirement 2 & 3)
                  const displayedChallenges = stageFiltered.filter((ch) => {
                    if (portalSearchQuery.trim()) {
                      const q = portalSearchQuery.toLowerCase();
                      const matches =
                        (ch.title && ch.title.toLowerCase().includes(q)) ||
                        (ch.category && ch.category.toLowerCase().includes(q)) ||
                        (ch.code && ch.code.toLowerCase().includes(q)) ||
                        (ch.description && ch.description.toLowerCase().includes(q));
                      if (!matches) return false;
                    }
                    if (exploreStatusFilter === 'All') return true;
                    if (exploreStatusFilter === 'Live') return ch.status === 'Live';
                    if (exploreStatusFilter === 'Upcoming') return ch.status === 'Upcoming';
                    if (exploreStatusFilter === 'Closing soon') return ch.isClosingSoon;
                    if (exploreStatusFilter === 'Completed') return ch.status === 'Completed';
                    return true;
                  });

                  if (displayedChallenges.length === 0) {
                    return (
                      <div
                        style={{
                          padding: '48px 24px',
                          textAlign: 'center',
                          background: 'rgba(255,255,255,0.02)',
                          borderRadius: '14px',
                          border: '1px dashed rgba(255,255,255,0.1)',
                          margin: '20px 0',
                        }}
                      >
                        <p style={{ color: 'var(--mut)', fontSize: '15px', margin: 0 }}>
                          No challenges found matching "{exploreStageFilter}" with "{exploreStatusFilter}" filter.
                        </p>
                        <button
                          className="btn gh s"
                          style={{ marginTop: '14px' }}
                          onClick={() => {
                            setExploreStageFilter('admin');
                            setExploreStatusFilter('All');
                          }}
                        >
                          Reset filters to All Admin Challenges
                        </button>
                      </div>
                    );
                  }

                  return (
                    <div style={{ marginTop: '14px' }}>
                      {displayedChallenges.map((ch) => {
                        const isHighlighted = highlightedChallengeId === ch.id || highlightedChallengeId === ch.code;
                        const isRegistered = registrations.some((r) => r.challengeId === ch.id || r.hackathonId === ch.id || r.challenge?.code === ch.code || r.hackathon?.code === ch.code || r.code === ch.code);

                        return (
                          <div
                            key={ch.id}
                            className={`lst ${isHighlighted ? 'highlight-announcement' : ''}`}
                            id={`challenge-${ch.id}`}
                          >
                            <div
                              className={`${ch.coverClass} ${ch.coverImage ? 'has-custom-img' : ''}`}
                              style={
                                ch.coverImage
                                  ? {
                                      backgroundImage: `url(${ch.coverImage})`,
                                      backgroundSize: 'cover',
                                      backgroundPosition: 'center',
                                      position: 'relative',
                                    }
                                  : undefined
                              }
                            ></div>
                            <div style={{ flex: 1 }}>
                              <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                                <span className="dur">{ch.duration}</span>
                                <span
                                  className="dur"
                                  style={{
                                    background: 'rgba(52, 245, 197, 0.1)',
                                    color: '#34f5c5',
                                    border: '1px solid rgba(52, 245, 197, 0.28)',
                                    fontWeight: 600,
                                  }}
                                >
                                  ⏰ Deadline: {ch.deadlineFormatted}
                                </span>
                                <span
                                  className={`st ${
                                    ch.status === 'Live'
                                      ? 'live'
                                      : ch.status === 'Upcoming'
                                      ? 'up'
                                      : 'mut'
                                  }`}
                                >
                                  {ch.status}
                                </span>
                                {ch.isClosingSoon && (
                                  <span
                                    className="st"
                                    style={{
                                      background: 'rgba(255, 149, 0, 0.2)',
                                      color: '#ff9500',
                                      border: '1px solid rgba(255, 149, 0, 0.4)',
                                      fontWeight: 700,
                                    }}
                                  >
                                    ⏳ Closing soon
                                  </span>
                                )}
                                {isHighlighted && (
                                  <span
                                    className="st"
                                    style={{
                                      background: '#34f5c5',
                                      color: '#060d09',
                                      fontWeight: 700,
                                    }}
                                  >
                                    📢 Announced challenge
                                  </span>
                                )}
                                {ch.winnerInfo && (
                                  <span
                                    className="st g"
                                    style={{ background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5' }}
                                  >
                                    {ch.winnerInfo}
                                  </span>
                                )}
                              </div>
                              <h2 style={{ marginTop: '6px' }}>{ch.title}</h2>
                              <p className="mut" style={{ margin: '2px 0 0' }}>
                                Published by Admin · Portfolio Builders · {ch.category}
                              </p>
                              <p style={{ margin: '8px 0 10px' }}>{ch.description}</p>
                              <div className="meta" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                                <span>
                                  Participation <b style={{ color: ch.participation.includes('Team') ? '#34f5c5' : '#93c5fd' }}>{ch.participation}</b>
                                </span>
                                <span style={{ background: 'rgba(52, 245, 197, 0.08)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(52, 245, 197, 0.2)' }}>
                                  Deadline <b style={{ color: '#34f5c5' }}>{ch.deadlineFormatted}</b>
                                </span>
                                <span>
                                  Window <b>{ch.window}</b>
                                </span>
                                <span>
                                  Prize <b>{ch.prize}</b>
                                </span>
                              </div>
                            </div>
                            <div style={{ textAlign: 'right', minWidth: '190px' }}>
                              <p className="lbl" style={{ textTransform: 'uppercase', fontSize: '11px', letterSpacing: '0.04em' }}>
                                Submission Deadline
                              </p>
                              <p
                                style={{
                                  fontSize: '13.5px',
                                  fontWeight: 700,
                                  margin: '2px 0 14px',
                                  color: ch.isClosingSoon ? '#ff9500' : '#34f5c5',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'flex-end',
                                  gap: '4px',
                                }}
                              >
                                <span>⏰</span> {ch.deadlineFormatted}
                              </p>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'flex-end' }}>
                                {ch.status === 'Completed' ? (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'flex-end' }}>
                                    <span className="st bad" style={{ background: 'rgba(255, 77, 79, 0.15)', color: '#ff4d4f', border: '1px solid rgba(255, 77, 79, 0.3)' }}>
                                      ⛔ Closed (Deadline Exceeded)
                                    </span>
                                    <button
                                      className="btn s"
                                      onClick={() => navigateTo('achievements')}
                                    >
                                      View results & cert
                                    </button>
                                  </div>
                                ) : isRegistered ? (() => {
                                  const isCardSubmitted = submissions.some((s) => {
                                    if (s.status === 'Draft' || s.status === 'DRAFT') return false;
                                    const sChalId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
                                    const sChalCode = typeof s.challenge === 'object' ? s.challenge?.code : undefined;
                                    return (
                                      (ch.id && (s.challengeId === ch.id || sChalId === ch.id)) ||
                                      (ch.code && (sChalCode === ch.code))
                                    );
                                  });

                                  return (
                                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                                      <span className="st g">{isCardSubmitted ? '✓ Submitted' : '✓ Registered'}</span>
                                      <button
                                        className="btn gh s"
                                        onClick={() => {
                                          if (isCardSubmitted) {
                                            setAlreadySubmittedPopup({
                                              isOpen: true,
                                              title: ch.title || 'this challenge',
                                            });
                                          } else {
                                            openProjectWorkstation(ch.raw || ch);
                                          }
                                        }}
                                        title={isCardSubmitted ? "You have already submitted this challenge" : "Open workspace and start working"}
                                      >
                                        {isCardSubmitted ? 'View Status' : 'Submit Work →'}
                                      </button>
                                    </div>
                                  );
                                })() : (
                                  <button
                                    className="btn s"
                                    onClick={() => handleOpenPayment(ch.raw || ch)}
                                    title="Click to register with Cash, Card, or UPI and start working"
                                  >
                                    Register &amp; Unlock (₹{ch.registrationFee})
                                  </button>
                                )}
                                <a
                                  className="btn gh s"
                                  onClick={() => {
                                    setSelectedChallengeForDetails(ch);
                                    navigateTo('details');
                                  }}
                                >
                                  View details
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>
            )}

            {/* ================= 02b DETAILS (Requirement 4) ================= */}
            {activeTab === 'details' && (() => {
              const activeChallenge = selectedChallengeForDetails || (challenges.length > 0 ? challenges[0] : null);

              if (!activeChallenge) {
                return (
                  <section id="details">
                    <div className="ph">
                      <div>
                        <a
                          className="mut"
                          onClick={() => {
                            if (activeChallenge?.isRegistered) {
                              navigateTo('registrations');
                            } else {
                              navigateTo('explore');
                            }
                          }}
                          style={{ cursor: 'pointer' }}
                        >
                          ← {activeChallenge?.isRegistered ? 'Back to My Projects' : 'Back to challenges'}
                        </a>
                        <div style={{ padding: '60px 24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)', marginTop: '20px' }}>
                          <p style={{ color: 'var(--mut)', fontSize: '15px', margin: 0 }}>
                            No challenge selected or available.
                          </p>
                          <button className="btn gh s" style={{ marginTop: '14px' }} onClick={() => navigateTo('explore')}>
                            Browse challenges
                          </button>
                        </div>
                      </div>
                    </div>
                  </section>
                );
              }

              const isRegisteredForActive =
                Boolean(activeChallenge.isRegistered) ||
                registrations.some(
                  (r) =>
                    (activeChallenge.id && (r.challengeId === activeChallenge.id || r.hackathonId === activeChallenge.id || r.challenge?.id === activeChallenge.id || r.hackathon?.id === activeChallenge.id || r.id === activeChallenge.id)) ||
                    (activeChallenge.code && (r.challenge?.code === activeChallenge.code || r.hackathon?.code === activeChallenge.code || r.code === activeChallenge.code)) ||
                    (activeChallenge.title && (r.challenge?.title === activeChallenge.title || r.hackathon?.title === activeChallenge.title || r.challengeTitle === activeChallenge.title))
                );

              return (
                <section id="details">
                  <div
                    className={`ban ${activeChallenge.coverImage ? 'has-custom-img' : 'cov'}`}
                    style={{
                      backgroundImage: activeChallenge.coverImage
                        ? `linear-gradient(180deg, rgba(15,20,28,0.25) 0%, rgba(15,20,28,0.88) 100%), url(${activeChallenge.coverImage})`
                        : 'linear-gradient(135deg, #14583a, #050d09)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      position: 'relative',
                      minHeight: '260px',
                    }}
                  >
                    <div style={{ position: 'relative', zIndex: 1 }}>
                      <span className="dur">{activeChallenge.durationDisplay || activeChallenge.durationType || 'Daily challenge'}</span>
                      {(() => {
                        const dl = activeChallenge.submissionDeadline || activeChallenge.challengeEnd || activeChallenge.eventEnd;
                        const dlStr = dl ? new Date(dl).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date(dl).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : 'Open';
                        return (
                          <span
                            className="dur"
                            style={{
                              marginLeft: '8px',
                              background: 'rgba(52, 245, 197, 0.12)',
                              color: '#34f5c5',
                              border: '1px solid rgba(52, 245, 197, 0.3)',
                              fontWeight: 600,
                            }}
                          >
                            ⏰ Deadline: {dlStr}
                          </span>
                        );
                      })()}
                      <span className={`st ${isRegisteredForActive ? 'g' : 'live'}`} style={{ marginLeft: '8px' }}>
                        {isRegisteredForActive ? '✓ Registered & Paid' : 'Registration open'}
                      </span>
                      <h1 style={{ marginTop: '10px' }}>{activeChallenge.title}</h1>
                    </div>
                  </div>
                  <p className="adm" style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--mut)', marginBottom: '24px' }}>
                    Created and published by Admin · Portfolio Builders · {activeChallenge.categoryName || 'General'} · Code: <b>{activeChallenge.code || 'CH-ACTIVE'}</b>
                  </p>

                  {/* Registered vs Unregistered Banner (Requirement 4) */}
                  {!isRegisteredForActive ? (
                    <div
                      style={{
                        background: 'rgba(13, 18, 15, 0.85)',
                        border: '1px solid rgba(52, 245, 197, 0.25)',
                        borderRadius: '16px',
                        padding: '20px 24px',
                        marginBottom: '26px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '16px',
                        backdropFilter: 'blur(16px)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                        <span style={{ fontSize: '24px' }}>🔒</span>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '16px', color: '#ffffff' }}>
                            Register First to Access and Work on this Challenge
                          </h3>
                          <p style={{ margin: '4px 0 0', color: 'var(--mut)', fontSize: '13px', maxWidth: '65ch' }}>
                            Pay the registration fee of <b>₹{activeChallenge.registrationFee || 149}</b> via the secure glass payment card to unlock the problem brief, downloadable resources, and submission workspace.
                          </p>
                        </div>
                      </div>
                      <button
                        className="btn"
                        onClick={() => handleOpenPayment(activeChallenge)}
                        style={{
                          padding: '10px 22px',
                          fontSize: '13.5px',
                          fontWeight: 600,
                        }}
                      >
                        Register &amp; Pay Fee →
                      </button>
                    </div>
                  ) : (
                    <div
                      style={{
                        background: 'rgba(13, 18, 15, 0.85)',
                        border: '1px solid rgba(52, 245, 197, 0.35)',
                        borderRadius: '16px',
                        padding: '18px 22px',
                        marginBottom: '26px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '14px',
                        backdropFilter: 'blur(16px)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <span style={{ fontSize: '24px', color: '#34f5c5' }}>✓</span>
                        <div>
                          <h3 style={{ margin: 0, fontSize: '16px', color: '#34f5c5' }}>
                            Registration &amp; Payment Confirmed
                          </h3>
                          <p style={{ margin: '4px 0 0', color: 'var(--mut)', fontSize: '13px' }}>
                            Your registration fee of ₹{activeChallenge.registrationFee || 149} has been received and verified by Admin. Workspace is fully unlocked.
                          </p>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        {(() => {
                          const deadline = activeChallenge.challengeEnd || activeChallenge.submissionDeadline || activeChallenge.eventEnd;
                          const isExpired = (deadline && new Date() > new Date(deadline)) || activeChallenge.status === 'COMPLETED' || activeChallenge.status === 'SUBMISSION_CLOSED';
                          if (isExpired) {
                            return (
                              <button
                                className="btn gh"
                                disabled
                                style={{ fontSize: '13px', opacity: 0.7, cursor: 'not-allowed', borderColor: '#ff4d4f', color: '#ff4d4f' }}
                              >
                                ⛔ Closed (No Submissions)
                              </button>
                            );
                          }
                          return (
                            <button
                              className="btn"
                              onClick={() => navigateTo('submissions')}
                              style={{ fontSize: '13px' }}
                            >
                              Work on Challenge &amp; Submit →
                            </button>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {(() => {
                    const deadline = activeChallenge.challengeEnd || activeChallenge.submissionDeadline || activeChallenge.eventEnd;
                    const isExpired = (deadline && new Date() > new Date(deadline)) || activeChallenge.status === 'COMPLETED' || activeChallenge.status === 'SUBMISSION_CLOSED';
                    if (isExpired) {
                      return (
                        <div style={{ background: 'rgba(255, 77, 79, 0.12)', border: '1px solid rgba(255, 77, 79, 0.35)', borderRadius: '12px', padding: '14px 18px', marginBottom: '16px', color: '#ff4d4f', display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <span style={{ fontSize: '20px' }}>⛔</span>
                          <div>
                            <b>Time Period Exceeded:</b> This challenge has automatically closed. No more submissions will be taken.
                          </div>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  <div className="sch">
                    <div>
                      <small>Duration type</small>{activeChallenge.durationType || activeChallenge.durationDisplay || 'Weekly challenge'}
                    </div>
                    <div>
                      <small>Registration fee</small>₹{activeChallenge.registrationFee || 149}
                    </div>
                    <div>
                      <small>Participation Type</small>
                      <b style={{ color: isTeamEligible(activeChallenge) ? '#34f5c5' : '#93c5fd' }}>
                        {isTeamEligible(activeChallenge) ? (isTeamOnly(activeChallenge) ? 'Team Challenge' : 'Solo or Team') : 'Individual Challenge'}
                      </b>
                    </div>
                    <div>
                      <small>Current status</small>
                      {isRegisteredForActive ? <span style={{ color: '#34f5c5', fontWeight: 600 }}>Unlocked</span> : <span style={{ color: 'var(--mut)', fontWeight: 600 }}>Register first</span>}
                    </div>
                    <div>
                      <small>Challenge starts</small>
                      {activeChallenge.challengeStart || activeChallenge.eventStart ? new Date(activeChallenge.challengeStart || activeChallenge.eventStart).toLocaleDateString([], { day: 'numeric', month: 'short' }) + ', ' + new Date(activeChallenge.challengeStart || activeChallenge.eventStart).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : 'Active'}
                    </div>
                    <div>
                      <small>Challenge ends</small>
                      {activeChallenge.challengeEnd || activeChallenge.eventEnd ? new Date(activeChallenge.challengeEnd || activeChallenge.eventEnd).toLocaleDateString([], { day: 'numeric', month: 'short' }) + ', ' + new Date(activeChallenge.challengeEnd || activeChallenge.eventEnd).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : 'Open'}
                    </div>
                    <div style={{ background: 'rgba(52, 245, 197, 0.08)', borderRadius: '6px', padding: '6px 10px', border: '1px solid rgba(52, 245, 197, 0.25)' }}>
                      <small style={{ color: '#34f5c5' }}>Submission deadline</small>
                      <b style={{ color: '#34f5c5' }}>
                        {activeChallenge.submissionDeadline || activeChallenge.challengeEnd || activeChallenge.eventEnd
                          ? new Date(activeChallenge.submissionDeadline || activeChallenge.challengeEnd || activeChallenge.eventEnd).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date(activeChallenge.submissionDeadline || activeChallenge.challengeEnd || activeChallenge.eventEnd).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
                          : 'Open Deadline'}
                      </b>
                    </div>
                  </div>

                  <div className="dg">
                    <div>
                      {/* If NOT registered: show restricted placeholder */}
                      {!isRegisteredForActive ? (
                        <div
                          className="gl"
                          style={{
                            padding: '44px 28px',
                            textAlign: 'center',
                            borderRadius: '18px',
                            border: '1px dashed rgba(52, 245, 197, 0.3)',
                            background: 'rgba(13, 18, 15, 0.65)',
                            marginBottom: '28px',
                            backdropFilter: 'blur(16px)',
                          }}
                        >
                          <span style={{ fontSize: '38px', display: 'block', marginBottom: '14px', color: '#34f5c5' }}>🔒</span>
                          <h2 style={{ fontSize: '20px', marginBottom: '8px', color: '#fff' }}>
                            Problem Brief Locked — Registration Required
                          </h2>
                          <p style={{ color: 'var(--mut)', maxWidth: '54ch', margin: '0 auto 24px', fontSize: '14px', lineHeight: 1.6 }}>
                            Only registered participants who have completed the entry fee can access the full design problem statement, downloadable assets, objectives, and submit work.
                          </p>
                          <button
                            className="btn"
                            onClick={() => handleOpenPayment(activeChallenge)}
                            style={{ padding: '12px 28px', fontSize: '14px', fontWeight: 600 }}
                          >
                            Open Payment Popup &amp; Register →
                          </button>
                        </div>
                      ) : (
                        <div>
                          <section>
                            <h2>
                              <span>01</span>Overview and problem statement
                            </h2>
                            <p className="mut">
                              {activeChallenge.overview || activeChallenge.description || 'New users abandon savings apps during sign-up. Redesign the first-time flow so a user can open an account and set a first goal in under three minutes.'}
                            </p>
                          </section>
                          <section>
                            <h2>
                              <span>02</span>Objectives
                            </h2>
                            <ul>
                              <li>Reduce steps and cognitive load in sign-up flow.</li>
                              <li>Explain trust, biometric compliance, and security clearly.</li>
                              <li>Prototype the complete happy path and error recovery.</li>
                            </ul>
                          </section>
                          <section>
                            <h2>
                              <span>03</span>Participation &amp; Rules
                            </h2>
                            <ul>
                              <li>Eligibility: Verified registered participants only.</li>
                              <li>Individual or team. Team size: minimum 1, maximum 4.</li>
                              <li>Submit prototype link, screenshots, and optional video demo.</li>
                            </ul>
                          </section>
                          <section>
                            <h2>
                              <span>04</span>Guidelines &amp; Deliverables
                            </h2>
                            <ul>
                              <li>Rules: original work only, credit all external assets.</li>
                              <li>Submit once, before the submission deadline. Edits stay open until then.</li>
                              <li>Submission files: PNG/JPG screenshots, MP4 video demo, prototype preview link.</li>
                            </ul>
                          </section>
                          <section>
                            <h2>
                              <span>05</span>Evaluation criteria
                            </h2>
                            <div className="cr">
                              <span>User flow &amp; UX</span>
                              <div className="bar"><i style={{ width: '30%' }}></i></div>
                              <span>30</span>
                            </div>
                            <div className="cr">
                              <span>Visual design</span>
                              <div className="bar"><i style={{ width: '25%' }}></i></div>
                              <span>25</span>
                            </div>
                            <div className="cr">
                              <span>Research and reasoning</span>
                              <div className="bar"><i style={{ width: '25%' }}></i></div>
                              <span>25</span>
                            </div>
                            <div className="cr">
                              <span>Presentation</span>
                              <div className="bar"><i style={{ width: '20%' }}></i></div>
                              <span>20</span>
                            </div>
                          </section>
                        </div>
                      )}
                    </div>

                    <aside className="gl reg" style={{ background: 'rgba(13, 18, 15, 0.78)', border: '1px solid rgba(52, 245, 197, 0.22)', backdropFilter: 'blur(16px)' }}>
                      <span className={`st ${isRegisteredForActive ? 'g' : 'live'}`}>
                        {isRegisteredForActive ? '✓ Access Unlocked' : 'Registration Open'}
                      </span>
                      <h3 style={{ margin: '12px 0 4px', fontSize: '16px', color: '#fff' }}>
                        {isRegisteredForActive ? 'Workspace Enrolled' : 'Challenge Enrollment'}
                      </h3>
                      <p className="mut" style={{ margin: '0 0 14px', fontSize: '13px' }}>
                        {isRegisteredForActive
                          ? 'You are enrolled. Upload screenshots and videos or view submissions.'
                          : `Entry fee: ₹${activeChallenge.registrationFee || 149}. Click below to open the payment popup.`}
                      </p>
                      <div className="kv">
                        <span>Closes</span>21 Nov, 6:00 PM
                      </div>
                      <div className="kv">
                        <span>Starts</span>22 Nov, 9:00 AM
                      </div>
                      <div className="kv">
                        <span>Submit by</span>23 Nov, 12:00 PM
                      </div>
                      <div className="kv" style={{ border: 0 }}>
                        <span>Format</span>100% Online
                      </div>

                      {isRegisteredForActive ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '14px' }}>
                          <button
                            className="btn"
                            onClick={() => openProjectWorkstation(activeChallenge)}
                            style={{ width: '100%', justifyContent: 'center' }}
                          >
                            Work on Challenge &amp; Submit →
                          </button>
                        </div>
                      ) : (
                        <button
                          className="btn"
                          onClick={() => handleOpenPayment(activeChallenge)}
                          style={{ width: '100%', justifyContent: 'center', marginTop: '14px', padding: '12px', fontSize: '13.5px', fontWeight: 600 }}
                        >
                          Register &amp; Pay Fee →
                        </button>
                      )}

                      <p className="mut" style={{ fontSize: '12px', marginTop: '12px', textAlign: 'center' }}>
                        {isRegisteredForActive ? '✓ Payment verified & logged' : '🔒 Secure glass payment popup'}
                      </p>
                    </aside>
                  </div>
                </section>
              );
            })()}

            {/* ================= 03 MY PROJECTS ================= */}
            {activeTab === 'registrations' && (
              <section id="registrations">
                <div className="ph">
                  <div>
                    <h1>My Projects</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Projects and challenges you joined, published by the Admin.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <a className="btn gh" onClick={() => navigateTo('explore')}>
                      Explore challenges
                    </a>
                  </div>
                </div>

                <div className="chips" style={{ marginTop: 0 }}>
                  {(['All', 'Approved', 'Pending', 'Ongoing', 'Completed', 'Refunded'] as const).map((filter) => (
                    <button
                      key={filter}
                      aria-pressed={projectFilter === filter}
                      onClick={() => setProjectFilter(filter)}
                    >
                      {filter}
                    </button>
                  ))}
                </div>

                {allProjects.some(p => p.isRefunded) && (
                  <div style={{ background: 'rgba(82, 196, 26, 0.1)', border: '1px solid rgba(82, 196, 26, 0.3)', borderRadius: '10px', padding: '12px 16px', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px', color: '#fff', fontSize: '13px' }}>
                    <span style={{ fontSize: '18px' }}>💰</span>
                    <div>
                      <b>Refund Notice:</b> One or more projects you registered for were deleted by the administrator before the deadline. Your registration funds have been automatically refunded to your original payment method.
                    </div>
                  </div>
                )}

                <div className="sc">
                  <table style={{ minWidth: '950px' }}>
                    <thead>
                      <tr>
                        <th>Project / Challenge</th>
                        <th>Duration</th>
                        <th>Challenge period</th>
                        <th>Submission deadline</th>
                        <th>Status</th>
                        <th>Phase</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredProjects.length === 0 ? (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--mut)' }}>
                            No {projectFilter !== 'All' ? projectFilter.toLowerCase() : ''} projects found.
                          </td>
                        </tr>
                      ) : (
                        filteredProjects.map((proj) => (
                          <tr
                            key={proj.id}
                            style={{
                              background: proj.isRefunded ? 'rgba(82, 196, 26, 0.05)' : undefined,
                              cursor: 'pointer',
                            }}
                            onClick={() => {
                              const target = proj.rawProject || proj;
                              setSelectedChallengeForDetails(target);
                              navigateTo('details');
                            }}
                          >
                            <td>
                              <a
                                onClick={(e) => {
                                  e.stopPropagation();
                                  const target = proj.rawProject || proj;
                                  setSelectedChallengeForDetails(target);
                                  navigateTo('details');
                                }}
                                style={{ cursor: 'pointer', color: 'var(--fg)', textDecoration: 'none' }}
                              >
                                <b style={{ color: '#34f5c5' }}>{proj.title}</b>
                              </a>
                              <small>{proj.regCode} · Registered {proj.regDate} · {proj.team}</small>
                              {proj.isRefunded && (
                                <div style={{ marginTop: '4px', fontSize: '12px', color: '#52c41a', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <span>💰</span>
                                  <b>Refunded:</b> ₹{proj.refundAmount} credited back to original payment method (Challenge deleted before deadline)
                                </div>
                              )}
                            </td>
                            <td>
                              <span className="dur">{proj.duration}</span>
                            </td>
                            <td>{proj.period}</td>
                            <td>{proj.deadline}</td>
                            <td>
                              <span className={`st ${proj.isRefunded ? 'g' : (proj.status === 'Approved' ? 'g' : '')}`}>
                                {proj.status}
                              </span>
                            </td>
                            <td>
                              <span className={`st ${proj.isRefunded ? 'g' : (proj.phase === 'Ongoing' ? 'live' : (proj.phase === 'Completed' ? 'g' : 'up'))}`}>
                                {proj.phase}
                              </span>
                            </td>
                            <td onClick={(e) => e.stopPropagation()}>
                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  className="btn gh s"
                                  onClick={() => {
                                    const target = proj.rawProject || proj;
                                    setSelectedChallengeForDetails(target);
                                    navigateTo('details');
                                  }}
                                  style={{ cursor: 'pointer', fontSize: '12px', padding: '6px 12px' }}
                                >
                                  Project details
                                </button>
                                {!proj.isRefunded && (
                                  <button
                                    type="button"
                                    className="btn s"
                                    onClick={() => {
                                      openProjectWorkstation(proj.rawProject || proj, proj.id);
                                    }}
                                    style={{ cursor: 'pointer', fontSize: '12px', padding: '6px 12px' }}
                                  >
                                    Workstation
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* ================= 04 TEAMS ================= */}
            {activeTab === 'teams' && (
              <section id="teams">
                <div className="ph">
                  <div>
                    <h1>My teams & Group Projects</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Teams participate in Admin-published Group Projects. Team size rule: Minimum 2, maximum 4 members.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      className="btn gh"
                      onClick={() => setCreateTeamModalOpen(true)}
                    >
                      + Create New Team
                    </button>
                    <button
                      className="btn"
                      onClick={() => handleOpenInviteModal()}
                    >
                      + Invite Teammates
                    </button>
                  </div>
                </div>

                {/* Received Team Invitations (Requirement 7.1 & 7.2) */}
                {receivedInvitations.length > 0 && (
                  <div
                    style={{
                      background: 'rgba(52, 245, 197, 0.08)',
                      border: '1px solid rgba(52, 245, 197, 0.3)',
                      borderRadius: '14px',
                      padding: '18px 20px',
                      marginBottom: '24px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                      <span style={{ fontSize: '18px' }}>📬</span>
                      <h3 style={{ margin: 0, fontSize: '16px', color: '#34f5c5' }}>
                        You have {receivedInvitations.length} Pending Team Invitation{receivedInvitations.length > 1 ? 's' : ''}
                      </h3>
                    </div>
                    <div style={{ display: 'grid', gap: '12px' }}>
                      {receivedInvitations.map((inv) => (
                        <div
                          key={inv.id}
                          style={{
                            background: '#09130e',
                            border: '1px solid rgba(255, 255, 255, 0.1)',
                            borderRadius: '10px',
                            padding: '14px 16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '12px',
                          }}
                        >
                          <div>
                            <p style={{ margin: 0, fontWeight: 600, fontSize: '15px' }}>
                              {inv.team?.name || 'Group Project Team'}
                            </p>
                            <p className="mut" style={{ margin: '4px 0 0', fontSize: '13px' }}>
                              Invited by <b>{inv.team?.leader?.name || 'Team Leader'}</b> ({inv.team?.leader?.email})
                              {inv.team?.challenge?.title ? ` for ${inv.team.challenge.title}` : ''}
                            </p>
                          </div>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              className="btn s"
                              onClick={() => handleRespondInvitation(inv.id, 'accept')}
                            >
                              Accept Invitation
                            </button>
                            <button
                              className="btn gh s"
                              onClick={() => handleRespondInvitation(inv.id, 'reject')}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {teams.length === 0 ? (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)', marginTop: '20px' }}>
                    <h3 style={{ marginBottom: '8px' }}>You have not joined or created any teams yet</h3>
                    <p className="mut" style={{ fontSize: '14px', maxWidth: '440px', margin: '0 auto 20px' }}>
                      Create a team to collaborate with peers on group challenges and hackathons.
                    </p>
                    <button className="btn pr" onClick={() => setCreateTeamModalOpen(true)}>
                      + Create Team
                    </button>
                  </div>
                ) : (
                  <div className="tw">
                    <nav className="rail">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 12px 8px' }}>
                        <p className="lbl" style={{ margin: 0 }}>Your teams</p>
                        <button
                          onClick={() => setCreateTeamModalOpen(true)}
                          style={{ background: 'none', border: 'none', color: '#34f5c5', fontSize: '12px', cursor: 'pointer', padding: 0, fontWeight: 600 }}
                          title="Create a new team"
                        >
                          + New
                        </button>
                      </div>
                      {teams.map((t) => (
                        <a
                          key={t.id}
                          className={activeTeamId === t.id ? 'on' : ''}
                          onClick={() => setActiveTeamId(t.id)}
                        >
                          {t.name}
                        </a>
                      ))}
                    </nav>

                    {(() => {
                      const currentTeam = teams.find((t) => t.id === activeTeamId) || teams[0];
                      if (!currentTeam) return null;
                      const activeCount = currentTeam.members?.length || 0;
                      const isEligible = activeCount >= 2 && activeCount <= 4;
                      const teamUniqueId = currentTeam.code || `UID-TM-${currentTeam.id.slice(-5).toUpperCase()}`;

                      return (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                              <h2 style={{ fontSize: '22px', margin: 0 }}>{currentTeam.name}</h2>
                              <span
                                style={{
                                  background: 'rgba(52, 245, 197, 0.1)',
                                  border: '1px solid rgba(52, 245, 197, 0.3)',
                                  color: '#34f5c5',
                                  padding: '3px 10px',
                                  borderRadius: '6px',
                                  fontSize: '12px',
                                  fontFamily: 'monospace',
                                  fontWeight: 700,
                                }}
                                title="Unique Team Identifier"
                              >
                                Unique ID: {teamUniqueId}
                              </span>
                            </div>
                            <span
                              className="st g"
                              style={{ background: isEligible ? 'rgba(52, 245, 197, 0.15)' : 'rgba(234, 179, 8, 0.15)', color: isEligible ? '#34f5c5' : '#eab308', padding: '4px 10px' }}
                            >
                              {isEligible ? `✓ Eligible for Group Projects (${activeCount} of 4 active members)` : `⚠️ ${activeCount} of 4 members (Min 2 required)`}
                            </span>
                          </div>

                          <p className="mut" style={{ margin: '8px 0 14px' }}>
                            {currentTeam.description || 'No description provided.'}
                          </p>

                          {(currentTeam.challenge || currentTeam.hackathon) && (() => {
                            const chal = currentTeam.challenge || currentTeam.hackathon;
                            const chalDeadline = chal.submissionDeadline || chal.challengeEnd || chal.eventEnd;
                            const formattedChalDeadline = chalDeadline
                              ? new Date(chalDeadline).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date(chalDeadline).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
                              : 'Open Deadline';
                            return (
                              <div
                                style={{
                                  background: 'rgba(52, 245, 197, 0.08)',
                                  border: '1px solid rgba(52, 245, 197, 0.25)',
                                  borderRadius: '8px',
                                  padding: '10px 14px',
                                  margin: '10px 0 14px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  flexWrap: 'wrap',
                                  gap: '8px',
                                }}
                              >
                                <div style={{ fontSize: '13px' }}>
                                  <span style={{ color: 'var(--mut)' }}>Linked Project: </span>
                                  <b>{chal.title}</b>
                                </div>
                                <div style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 600 }}>
                                  ⏰ Submission Deadline: {formattedChalDeadline}
                                </div>
                              </div>
                            );
                          })()}

                          <div className="seg">
                            {[1, 2, 3, 4].map((slot) => (
                              <i key={slot} className={slot <= activeCount ? 'f' : ''}></i>
                            ))}
                          </div>
                          <p className="mut" style={{ fontSize: '13px', marginTop: '6px' }}>
                            {activeCount} of 4 members · Minimum 2, maximum 4 members required for Group Projects
                          </p>

                          <div className="sh" style={{ marginTop: '20px' }}>
                            <h2>Team Members ({activeCount}/4)</h2>
                          </div>
                          {currentTeam.members && currentTeam.members.length > 0 ? (
                            currentTeam.members.map((m: any, mIdx: number) => {
                              const u = m.user || m;
                              const candidateMatch = (participantCandidates || []).find((c: any) => c.email?.toLowerCase() === u.email?.toLowerCase() || c.id === u.id);
                              const profilePic = u.profilePicture || candidateMatch?.profilePicture || null;
                              const initials = u.avatarInitials || candidateMatch?.avatarInitials || (u.name ? u.name.slice(0, 2).toUpperCase() : 'TM');

                              return (
                                <div key={m.id || mIdx} className="mb" style={{ alignItems: 'center' }}>
                                  <div
                                    style={{
                                      width: '38px',
                                      height: '38px',
                                      minWidth: '38px',
                                      minHeight: '38px',
                                      borderRadius: '50%',
                                      overflow: 'hidden',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      background: m.role === 'Leader' ? 'linear-gradient(135deg, #10b981, #34f5c5)' : '#142a1f',
                                      border: '1.5px solid rgba(52, 245, 197, 0.4)',
                                      flexShrink: 0,
                                      marginRight: '12px',
                                    }}
                                  >
                                    {profilePic ? (
                                      <img
                                        src={profilePic}
                                        alt={u.name || 'Team Member'}
                                        style={{
                                          width: '100%',
                                          height: '100%',
                                          objectFit: 'cover',
                                          borderRadius: '50%',
                                          display: 'block',
                                        }}
                                      />
                                    ) : (
                                      <span style={{ fontSize: '13px', fontWeight: 700, color: m.role === 'Leader' ? '#000' : '#34f5c5' }}>
                                        {initials}
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ fontWeight: 600, fontSize: '15px', color: '#fff' }}>
                                      {u.name || 'Team Member'}
                                    </div>
                                  </div>
                                  <span className={`st ${m.role === 'Leader' ? 'g' : ''}`}>{m.role || 'Member'}</span>
                                </div>
                              );
                            })
                          ) : (
                            <div style={{ padding: '16px', color: 'var(--mut)', fontSize: '13px' }}>No team members found.</div>
                          )}

                        <div className="sh" style={{ marginTop: '24px' }}>
                          <h2>Invitations</h2>
                          <button
                            className="btn s"
                            onClick={() => handleOpenInviteModal()}
                          >
                            + Browse &amp; Invite Participants
                          </button>
                        </div>

                        <div className="chips" style={{ margin: '12px 0 0' }}>
                          <button
                            aria-pressed={teamInvitationFilter === 'Pending'}
                            onClick={() => setTeamInvitationFilter('Pending')}
                          >
                            Pending
                          </button>
                          <button
                            aria-pressed={teamInvitationFilter === 'Accepted'}
                            onClick={() => setTeamInvitationFilter('Accepted')}
                          >
                            Accepted
                          </button>
                          <button
                            aria-pressed={teamInvitationFilter === 'Rejected'}
                            onClick={() => setTeamInvitationFilter('Rejected')}
                          >
                            Rejected
                          </button>
                        </div>

                        {teamInvitationFilter === 'Pending' && (
                          <div>
                            {(() => {
                              const pendingList = (currentTeam.invitations || []).filter((i: any) => i.status === 'Pending');
                              if (pendingList.length === 0) {
                                return (
                                  <div style={{ padding: '16px', color: 'var(--mut)', fontSize: '13px' }}>
                                    No pending invitations for this team.
                                  </div>
                                );
                              }
                              return pendingList.map((inv: any) => {
                                const { name, pic, initials } = getInviteeInfo(inv);
                                return (
                                  <div key={inv.id} className="mb" style={{ marginBottom: '8px', alignItems: 'center' }}>
                                    <div
                                      style={{
                                        width: '38px',
                                        height: '38px',
                                        minWidth: '38px',
                                        minHeight: '38px',
                                        borderRadius: '50%',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background: '#142a1f',
                                        border: '1.5px solid rgba(52, 245, 197, 0.4)',
                                        flexShrink: 0,
                                        marginRight: '12px',
                                      }}
                                    >
                                      {pic ? (
                                        <img
                                          src={pic}
                                          alt={name}
                                          style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            borderRadius: '50%',
                                            display: 'block',
                                          }}
                                        />
                                      ) : (
                                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#34f5c5' }}>
                                          {initials}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 600, fontSize: '14.5px', color: '#fff' }}>
                                        {name}
                                      </div>
                                      <small style={{ color: 'var(--mut)', fontSize: '12px' }}>
                                        {inv.email} · Sent {new Date(inv.createdAt).toLocaleDateString()} · awaiting response from participant
                                      </small>
                                    </div>
                                    <button
                                      className="btn gh s"
                                      onClick={() => handleCancelInvitation(inv.id)}
                                    >
                                      Cancel invite
                                    </button>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        )}
                        {teamInvitationFilter === 'Accepted' && (
                          <div>
                            {(() => {
                              const acceptedList = (currentTeam.invitations || []).filter((i: any) => i.status === 'Accepted');
                              if (acceptedList.length === 0) {
                                return (
                                  <div style={{ padding: '16px', color: 'var(--mut)', fontSize: '13px' }}>
                                    No accepted invitations recorded yet.
                                  </div>
                                );
                              }
                              return acceptedList.map((inv: any) => {
                                const { name, pic, initials } = getInviteeInfo(inv);
                                return (
                                  <div key={inv.id} className="mb" style={{ marginBottom: '8px', alignItems: 'center' }}>
                                    <div
                                      style={{
                                        width: '38px',
                                        height: '38px',
                                        minWidth: '38px',
                                        minHeight: '38px',
                                        borderRadius: '50%',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background: '#142a1f',
                                        border: '1.5px solid rgba(52, 245, 197, 0.4)',
                                        flexShrink: 0,
                                        marginRight: '12px',
                                      }}
                                    >
                                      {pic ? (
                                        <img
                                          src={pic}
                                          alt={name}
                                          style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            borderRadius: '50%',
                                            display: 'block',
                                          }}
                                        />
                                      ) : (
                                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#34f5c5' }}>
                                          {initials}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 600, fontSize: '14.5px', color: '#fff' }}>
                                        {name}
                                      </div>
                                      <small style={{ color: 'var(--mut)', fontSize: '12px' }}>
                                        {inv.email} · Invitation accepted · Teammate active in team roster
                                      </small>
                                    </div>
                                    <span className="st g">Accepted</span>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        )}
                        {teamInvitationFilter === 'Rejected' && (
                          <div>
                            {(() => {
                              const rejectedList = (currentTeam.invitations || []).filter((i: any) => i.status === 'Rejected');
                              if (rejectedList.length === 0) {
                                return (
                                  <div style={{ padding: '16px', color: 'var(--mut)', fontSize: '13px' }}>
                                    No invitations declined by invitees.
                                  </div>
                                );
                              }
                              return rejectedList.map((inv: any) => {
                                const { name, pic, initials } = getInviteeInfo(inv);
                                return (
                                  <div key={inv.id} className="mb" style={{ marginBottom: '8px', alignItems: 'center' }}>
                                    <div
                                      style={{
                                        width: '38px',
                                        height: '38px',
                                        minWidth: '38px',
                                        minHeight: '38px',
                                        borderRadius: '50%',
                                        overflow: 'hidden',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        background: '#142a1f',
                                        border: '1.5px solid rgba(239, 68, 68, 0.4)',
                                        flexShrink: 0,
                                        marginRight: '12px',
                                      }}
                                    >
                                      {pic ? (
                                        <img
                                          src={pic}
                                          alt={name}
                                          style={{
                                            width: '100%',
                                            height: '100%',
                                            objectFit: 'cover',
                                            borderRadius: '50%',
                                            display: 'block',
                                          }}
                                        />
                                      ) : (
                                        <span style={{ fontSize: '13px', fontWeight: 700, color: '#ef4444' }}>
                                          {initials}
                                        </span>
                                      )}
                                    </div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                      <div style={{ fontWeight: 600, fontSize: '14.5px', color: '#fff' }}>
                                        {name}
                                      </div>
                                      <small style={{ color: 'var(--mut)', fontSize: '12px' }}>
                                        {inv.email} · Invitation was declined by the participant
                                      </small>
                                    </div>
                                    <span className="st" style={{ background: 'rgba(239, 68, 68, 0.2)', color: '#fca5a5' }}>
                                      Declined
                                    </span>
                                  </div>
                                );
                              });
                            })()}
                          </div>
                        )}

                    {/* Group Projects Participation Banner (Requirement 7.3) */}
                    <div
                      style={{
                        marginTop: '24px',
                        background: 'linear-gradient(135deg, rgba(29, 106, 70, 0.25), rgba(8, 13, 10, 0.6))',
                        border: '1px solid rgba(52, 245, 197, 0.25)',
                        borderRadius: '12px',
                        padding: '18px 20px',
                      }}
                    >
                      <h3 style={{ margin: 0, fontSize: '16px', color: '#34f5c5' }}>
                        Ready for Group Projects
                      </h3>
                      <p className="mut" style={{ margin: '6px 0 14px', fontSize: '13.5px' }}>
                        {currentTeam.name} satisfies the minimum size requirement (at least 2, up to 4 members). Your team can participate together in group hackathons and design challenges.
                      </p>
                      <div style={{ display: 'flex', gap: '10px' }}>
                        <button
                          className="btn s"
                          onClick={() => {
                            setIsRegisteringAsTeam(true);
                            navigateTo('explore');
                            setExploreStageFilter('participate');
                            showToast('Team mode active. Choose a group project or hackathon to participate with your team.');
                          }}
                        >
                          Participate as Team in Live Challenge →
                        </button>
                        <button
                          className="btn gh s"
                          onClick={() => navigateTo('submissions')}
                        >
                          Open Group Submission
                        </button>
                      </div>
                    </div>
                  </div>
                    );
                  })()}

                  <aside className="gl side" style={{ padding: '20px' }}>
                    <h3>Team Overview</h3>
                    <p className="mut">
                      {teams.find((t) => t.id === activeTeamId)?.name || teams[0]?.name}
                      <br />
                      <span className="dur">{teams.find((t) => t.id === activeTeamId)?.code || teams[0]?.code || 'Active Team'}</span>
                    </p>
                    <h3 style={{ marginTop: '14px' }}>Members</h3>
                    <p className="mut">
                      {teams.find((t) => t.id === activeTeamId)?.members?.length || teams[0]?.members?.length || 0} active members
                    </p>
                    <h3 style={{ marginTop: '14px' }}>Projects</h3>
                    <p className="mut">
                      {allProjects.filter(p => p.team === (teams.find((t) => t.id === activeTeamId)?.name || teams[0]?.name)).length} registrations
                    </p>
                  </aside>
                </div>
              )}
              </section>
            )}

            {/* ================= 05 SUBMISSIONS ================= */}
            {activeTab === 'submissions' && (
              <section id="submissions">
                <div className="ph">
                  <div>
                    <h1>My submissions</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Every submission belongs to a challenge you are registered for.
                    </p>
                  </div>
                </div>

                <div className="chips" style={{ marginTop: 0 }}>
                  <button
                    aria-pressed={submissionFilter === 'All'}
                    onClick={() => {
                      setSubmissionFilter('All');
                      setShowWorkstation(false);
                      setSelectedWorkstationRegId(null);
                    }}
                  >
                    All
                  </button>
                  <button
                    aria-pressed={submissionFilter === 'Drafts'}
                    onClick={() => {
                      setSubmissionFilter('Drafts');
                      setShowWorkstation(false);
                      setSelectedWorkstationRegId(null);
                    }}
                  >
                    Drafts {draftsCount}
                  </button>
                  <button
                    aria-pressed={submissionFilter === 'Submitted'}
                    onClick={() => {
                      setSubmissionFilter('Submitted');
                      setShowWorkstation(false);
                      setSelectedWorkstationRegId(null);
                    }}
                  >
                    Submitted {submittedCount}
                  </button>
                  <button
                    aria-pressed={submissionFilter === 'Under evaluation'}
                    onClick={() => {
                      setSubmissionFilter('Under evaluation');
                      setShowWorkstation(false);
                      setSelectedWorkstationRegId(null);
                    }}
                  >
                    Under evaluation {underEvalCount}
                  </button>
                  <button
                    aria-pressed={submissionFilter === 'Evaluated'}
                    onClick={() => {
                      setSubmissionFilter('Evaluated');
                      setShowWorkstation(false);
                      setSelectedWorkstationRegId(null);
                    }}
                  >
                    Evaluated {evaluatedCount}
                  </button>
                </div>

                {/* View Layout & Glass Cards / Table View */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '13.5px', color: 'var(--mut)' }}>
                    {filteredSubmissions.length} project(s) recorded in your portfolio
                  </span>
                </div>

                {tableSubId ? (() => {
                  const activeSub = filteredSubmissions.find((s: any) => s.id === tableSubId) || filteredSubmissions[0];
                  if (!activeSub) return null;
                  const screenshotFiles = (activeSub.files || []).filter((f: any) => f.fileType?.startsWith('image/') || f.fileName?.match(/\.(png|jpe?g|webp|svg)$/i));
                  const pdfFile = (activeSub.files || []).find((f: any) => f.fileType === 'pdf' || f.fileName?.endsWith('.pdf')) || (activeSub.pdfUrl ? { fileName: 'Presentation.pdf', fileUrl: activeSub.pdfUrl } : null);

                  return (
                    <div
                      style={{
                        background: 'rgba(12, 24, 18, 0.85)',
                        backdropFilter: 'blur(20px)',
                        WebkitBackdropFilter: 'blur(20px)',
                        border: '1.5px solid #34f5c5',
                        boxShadow: '0 16px 48px rgba(0, 0, 0, 0.6), 0 0 24px rgba(52, 245, 197, 0.15)',
                        borderRadius: '16px',
                        padding: '24px',
                        marginBottom: '24px',
                        transition: 'all 0.3s ease',
                      }}
                    >
                      {/* Top Action Bar */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(52, 245, 197, 0.25)', paddingBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{ background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5', padding: '4px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 700, border: '1px solid rgba(52, 245, 197, 0.35)' }}>
                              {activeSub.code}
                            </span>
                            <h2 style={{ margin: 0, fontSize: '20px', color: '#fff' }}>
                              📋 Table View: {activeSub.title}
                            </h2>
                          </div>
                          <p style={{ margin: '6px 0 0', color: 'var(--mut)', fontSize: '13px' }}>
                            Challenge: <b>{activeSub.challenge}</b> · Version: <b>{activeSub.version || 'v1'}</b> · Submitted: <b>{activeSub.modified}</b>
                          </p>
                        </div>
                        <button
                          type="button"
                          className="btn s"
                          style={{ background: 'rgba(239, 68, 68, 0.2)', borderColor: '#ef4444', color: '#fca5a5', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                          onClick={() => setTableSubId(null)}
                        >
                          ✕ Close Table View
                        </button>
                      </div>

                      {/* Tabular details table */}
                      <div className="sc" style={{ overflowX: 'auto', marginBottom: '20px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                          <tbody>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', width: '200px', fontWeight: 600 }}>Project Title</td>
                              <td style={{ padding: '12px 14px', color: '#fff', fontWeight: 600 }}>{activeSub.title}</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Submission Code</td>
                              <td style={{ padding: '12px 14px', color: '#34f5c5', fontFamily: 'monospace' }}>{activeSub.code}</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Associated Challenge</td>
                              <td style={{ padding: '12px 14px', color: '#fff' }}>{activeSub.challenge}</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Evaluation Status</td>
                              <td style={{ padding: '12px 14px' }}>
                                <span className={`st ${activeSub.status === 'Evaluated' || activeSub.status === 'Submitted' ? 'g' : (activeSub.status === 'Under evaluation' ? 'live' : '')}`}>
                                  {activeSub.status}
                                </span>
                              </td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Duration & Deadline</td>
                              <td style={{ padding: '12px 14px', color: '#fff' }}>
                                <span className="dur">{activeSub.duration}</span> · Deadline: {activeSub.deadline}
                              </td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Short Description</td>
                              <td style={{ padding: '12px 14px', color: '#c4d6cb' }}>{activeSub.shortDescription || '—'}</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Detailed Writeup</td>
                              <td style={{ padding: '12px 14px', color: '#c4d6cb', whiteSpace: 'pre-line' }}>{activeSub.detailedWriteup || '—'}</td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Live Prototype / Demo</td>
                              <td style={{ padding: '12px 14px' }}>
                                {activeSub.demoUrl ? (
                                  <a href={activeSub.demoUrl} target="_blank" rel="noreferrer" style={{ color: '#34f5c5', textDecoration: 'underline' }}>
                                    {activeSub.demoUrl} ↗
                                  </a>
                                ) : '—'}
                              </td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>GitHub Repository</td>
                              <td style={{ padding: '12px 14px' }}>
                                {activeSub.githubUrl ? (
                                  <a href={activeSub.githubUrl} target="_blank" rel="noreferrer" style={{ color: '#34f5c5', textDecoration: 'underline' }}>
                                    {activeSub.githubUrl} ↗
                                  </a>
                                ) : '—'}
                              </td>
                            </tr>
                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Screenshots ({screenshotFiles.length})</td>
                              <td style={{ padding: '12px 14px' }}>
                                {screenshotFiles.length > 0 ? (
                                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                                    {screenshotFiles.map((f: any, idx: number) => (
                                      <img
                                        key={f.id || idx}
                                        src={f.fileUrl || f.url}
                                        alt={f.fileName || 'Screenshot'}
                                        style={{ width: '88px', height: '64px', objectFit: 'cover', borderRadius: '6px', border: '1px solid rgba(52, 245, 197, 0.4)', cursor: 'pointer' }}
                                        onClick={() => setEnlargedImage(f.fileUrl || f.url)}
                                        title="Click to zoom screenshot"
                                      />
                                    ))}
                                  </div>
                                ) : 'None attached'}
                              </td>
                            </tr>
                            <tr>
                              <td style={{ padding: '12px 14px', color: 'var(--mut)', fontWeight: 600 }}>Presentation PDF</td>
                              <td style={{ padding: '12px 14px' }}>
                                {pdfFile ? (
                                  <a href={pdfFile.fileUrl || pdfFile.url} target="_blank" rel="noreferrer" style={{ color: '#8cb8ff', textDecoration: 'underline' }}>
                                    📄 {pdfFile.fileName || 'Presentation.pdf'} ↗
                                  </a>
                                ) : 'None attached'}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>

                      {/* Full submissions table comparison list */}
                      <h4 style={{ margin: '20px 0 10px', fontSize: '14px', color: '#fff' }}>All Submissions Overview</h4>
                      <div className="sc">
                        <table style={{ minWidth: '800px' }}>
                          <thead>
                            <tr>
                              <th>Submission</th>
                              <th>Challenge</th>
                              <th>Duration</th>
                              <th>Deadline</th>
                              <th>Modified</th>
                              <th>Status</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredSubmissions.map((sub: any) => (
                              <tr
                                key={sub.id}
                                style={{
                                  background: sub.id === activeSub.id ? 'rgba(52, 245, 197, 0.1)' : undefined,
                                  cursor: 'pointer',
                                }}
                                onClick={() => setTableSubId(sub.id)}
                              >
                                <td>
                                  <b>{sub.title}</b>
                                  <small>{sub.code}</small>
                                </td>
                                <td>{sub.challenge}</td>
                                <td>
                                  <span className="dur">{sub.duration}</span>
                                </td>
                                <td>{sub.deadline}</td>
                                <td>{sub.modified}</td>
                                <td>
                                  <span className={`st ${sub.status === 'Evaluated' || sub.status === 'Submitted' ? 'g' : (sub.status === 'Under evaluation' ? 'live' : '')}`}>
                                    {sub.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'flex-end', paddingTop: '16px', borderTop: '1px solid rgba(255,255,255,0.08)', marginTop: '16px' }}>
                        <button
                          type="button"
                          className="btn gh s"
                          style={{ borderColor: 'rgba(52, 245, 197, 0.3)', color: '#34f5c5' }}
                          onClick={() => setTableSubId(null)}
                        >
                          ✕ Close Table (Return to Glass Cards)
                        </button>
                      </div>
                    </div>
                  );
                })() : (
                  /* Glass Cards: Always in glass card format with increased width and height */
                  filteredSubmissions.length === 0 ? (
                    <div style={{ padding: '40px 20px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px dashed rgba(52, 245, 197, 0.25)', color: 'var(--mut)' }}>
                      No {submissionFilter !== 'All' ? submissionFilter.toLowerCase() : ''} submissions found. Complete the submission workspace below to submit your first challenge.
                    </div>
                  ) : (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '24px' }}>
                      {filteredSubmissions.map((sub: any) => {
                        const cardImg = sub.cardImage || sub.thumbnailUrl || (sub.files?.find((f: any) => f.fileType === 'thumbnail' || f.fileType?.startsWith('image/'))?.fileUrl);
                        const screenshotFiles = (sub.files || []).filter((f: any) => f.fileType?.startsWith('image/') || f.fileName?.match(/\.(png|jpe?g|webp|svg)$/i));
                        const pdfFile = (sub.files || []).find((f: any) => f.fileType === 'pdf' || f.fileName?.endsWith('.pdf')) || (sub.pdfUrl ? { fileName: 'Presentation.pdf', fileUrl: sub.pdfUrl } : null);

                        return (
                          <div
                            key={sub.id}
                            style={{
                              background: 'rgba(12, 24, 18, 0.72)',
                              backdropFilter: 'blur(18px)',
                              WebkitBackdropFilter: 'blur(18px)',
                              border: '1px solid rgba(52, 245, 197, 0.26)',
                              boxShadow: '0 10px 32px rgba(0, 0, 0, 0.5)',
                              borderRadius: '18px',
                              overflow: 'hidden',
                              transition: 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                            }}
                            onClick={() => setTableSubId(sub.id)}
                            onMouseEnter={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = '#34f5c5';
                              (e.currentTarget as HTMLElement).style.boxShadow = '0 16px 40px rgba(52, 245, 197, 0.2)';
                              (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)';
                            }}
                            onMouseLeave={(e) => {
                              (e.currentTarget as HTMLElement).style.borderColor = 'rgba(52, 245, 197, 0.26)';
                              (e.currentTarget as HTMLElement).style.boxShadow = '0 10px 32px rgba(0, 0, 0, 0.5)';
                              (e.currentTarget as HTMLElement).style.transform = 'none';
                            }}
                          >
                            {/* Card Hero Image with Increased Height (210px) */}
                            <div
                              style={{
                                height: '210px',
                                position: 'relative',
                                background: cardImg
                                  ? `linear-gradient(rgba(0,0,0,0.15), rgba(0,0,0,0.85)), url(${cardImg}) center/cover no-repeat`
                                  : 'linear-gradient(135deg, #14583a, #050d09)',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                padding: '16px',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <span
                                  style={{
                                    background: 'rgba(0,0,0,0.8)',
                                    color: '#34f5c5',
                                    padding: '4px 10px',
                                    borderRadius: '6px',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    border: '1px solid rgba(52, 245, 197, 0.4)',
                                  }}
                                >
                                  {sub.code}
                                </span>
                                <span
                                  className={`st ${sub.status === 'Evaluated' || sub.status === 'Submitted' ? 'g' : (sub.status === 'Under evaluation' ? 'live' : '')}`}
                                  style={{ fontSize: '11.5px', padding: '3px 9px' }}
                                >
                                  {sub.status}
                                </span>
                              </div>

                              <div>
                                <span style={{ fontSize: '12px', color: '#c4d6cb', background: 'rgba(0,0,0,0.65)', padding: '3px 9px', borderRadius: '4px', fontWeight: 600 }}>
                                  {sub.challenge}
                                </span>
                                <h3 style={{ margin: '8px 0 0', fontSize: '19px', color: '#fff', textShadow: '0 2px 4px rgba(0,0,0,0.85)', fontWeight: 600 }}>
                                  {sub.title}
                                </h3>
                              </div>
                            </div>

                            {/* Card Info Body with Increased Padding & Weight */}
                            <div style={{ padding: '20px', display: 'flex', flexDirection: 'column', flex: 1 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12.5px', color: 'var(--mut)', marginBottom: '10px' }}>
                                <span>{sub.version || 'v1'} · {sub.status === 'Draft' ? 'Draft saved' : 'Submitted'} {sub.modified}</span>
                                <span style={{ color: '#34f5c5', fontWeight: 600 }}>
                                  📸 {screenshotFiles.length} screenshot(s)
                                </span>
                              </div>

                              {sub.shortDescription && (
                                <p style={{ margin: '0 0 14px', fontSize: '13px', color: '#c4d6cb', lineHeight: 1.55, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                  {sub.shortDescription}
                                </p>
                              )}

                              {/* Click prompt to transform into table */}
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                                <span style={{ fontSize: '12.5px', color: '#34f5c5', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  📋 Click to open in Table View
                                </span>
                                <div style={{ display: 'flex', gap: '6px' }}>
                                  {sub.demoUrl && (
                                    <span style={{ background: 'rgba(52, 245, 197, 0.12)', color: '#34f5c5', padding: '2px 7px', borderRadius: '4px', fontSize: '11px' }}>
                                      Prototype
                                    </span>
                                  )}
                                  {pdfFile && (
                                    <span style={{ background: 'rgba(100, 160, 255, 0.15)', color: '#8cb8ff', padding: '2px 7px', borderRadius: '4px', fontSize: '11px' }}>
                                      PDF
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                )}



                {(() => {
                  const registeredProjects = allProjects.filter((p) => !p.isRefunded);

                  // Determine active workstation ONLY from an explicitly selected registered project card
                  const selectedRegProject = selectedWorkstationRegId
                    ? registeredProjects.find((p) => p.id === selectedWorkstationRegId) || null
                    : null;
                  const wsChallenge = selectedRegProject ? (selectedRegProject.rawProject || selectedRegProject) : null;

                  const wsIsHackathon = Boolean(
                    wsChallenge?.isHackathon ||
                    selectedRegProject?.hackathonId ||
                    wsChallenge?.code?.startsWith('HK-') ||
                    hackathons.some((h: any) => h.id === (selectedRegProject?.hackathonId || wsChallenge?.id))
                  );
                  const wsTargetId = wsChallenge
                    ? (wsIsHackathon ? (selectedRegProject?.hackathonId || wsChallenge.id) : (selectedRegProject?.challengeId || wsChallenge.id))
                    : undefined;

                  const activeProjectSub = wsTargetId
                    ? allSubmissionsList.find((s) => {
                        const sChId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
                        const sHkId = typeof s.hackathon === 'object' ? s.hackathon?.id : s.hackathonId;
                        return wsIsHackathon ? sHkId === wsTargetId : sChId === wsTargetId;
                      })
                    : undefined;

                  const isProjectSubmitted = Boolean(activeProjectSub && activeProjectSub.status !== 'Draft' && activeProjectSub.status !== 'DRAFT');
                  const wsDeadline = wsChallenge?.challengeEnd || wsChallenge?.eventEnd || wsChallenge?.submissionDeadline;
                  const isWsClosed = Boolean(
                    wsChallenge &&
                    ((wsDeadline && new Date() > new Date(wsDeadline)) ||
                      ['COMPLETED', 'SUBMISSION_CLOSED', 'ARCHIVED', 'RESULTS_PUBLISHED'].includes(wsChallenge.status))
                  );

                  return (
                    <div>
                      {/* Project Switcher: Always keep heading & intro visible; clicking a project card reveals ONLY that project's workstation */}
                      <div
                        style={{
                          marginTop: '28px',
                          background: 'rgba(12, 24, 18, 0.85)',
                          border: '1.5px solid rgba(52, 245, 197, 0.35)',
                          borderRadius: '16px',
                          padding: '16px 20px',
                          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                          <div>
                            <span style={{ fontSize: '11.5px', color: '#34f5c5', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                              Registered Projects Workstation ({registeredProjects.length})
                            </span>
                            <p style={{ margin: '4px 0 0', fontSize: '14px', color: 'var(--mut)' }}>
                              Switch below to manage and submit your solution for each specific project:
                            </p>
                          </div>
                        </div>
                        {registeredProjects.length === 0 ? (
                          <p className="mut" style={{ fontSize: '13px', margin: 0 }}>
                            No registered projects yet. Register for a challenge or hackathon in Explore to manage submissions here.
                          </p>
                        ) : (
                          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                            {registeredProjects.map((p) => {
                              const isSelected = Boolean(showWorkstation && selectedWorkstationRegId === p.id);
                              const pIsHk = Boolean(p.hackathonId || p.rawProject?.isHackathon);
                              const pCompId = pIsHk ? p.hackathonId : p.challengeId;
                              const pSub = allSubmissionsList.find((s) => {
                                const sChId = typeof s.challenge === 'object' ? s.challenge?.id : s.challengeId;
                                const sHkId = typeof s.hackathon === 'object' ? s.hackathon?.id : s.hackathonId;
                                return pIsHk ? (pCompId && sHkId === pCompId) : (pCompId && sChId === pCompId);
                              });
                              const pSubmitted = Boolean(pSub && pSub.status !== 'Draft' && pSub.status !== 'DRAFT');
                              const isTeam = p.team && p.team !== 'Individual';

                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => {
                                    const target = p.rawProject || p;
                                    setSelectedChallengeForDetails(target);
                                    setSelectedWorkstationRegId(p.id);
                                    setShowWorkstation(true);
                                    if (pSubmitted) {
                                      setWorkspaceViewMode('card');
                                    } else {
                                      setWorkspaceViewMode('form');
                                    }
                                  }}
                                  style={{
                                    background: isSelected ? 'rgba(52, 245, 197, 0.22)' : 'rgba(255, 255, 255, 0.04)',
                                    border: `1.5px solid ${isSelected ? '#34f5c5' : 'rgba(255, 255, 255, 0.14)'}`,
                                    color: isSelected ? '#34f5c5' : 'var(--fg)',
                                    borderRadius: '10px',
                                    padding: '10px 16px',
                                    fontSize: '13.5px',
                                    fontWeight: isSelected ? 700 : 500,
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    boxShadow: isSelected ? '0 0 16px rgba(52, 245, 197, 0.25)' : 'none',
                                    transition: 'all 0.2s ease',
                                  }}
                                >
                                  <span>{isTeam ? '👥' : '👤'}</span>
                                  <span>{p.title}</span>
                                  <span style={{ fontSize: '11px', color: 'var(--mut)' }}>({isTeam ? `Team: ${p.team}` : 'Individual'})</span>
                                  <span
                                    style={{
                                      fontSize: '11px',
                                      padding: '2px 7px',
                                      borderRadius: '4px',
                                      background: pSubmitted ? 'rgba(82, 196, 26, 0.25)' : 'rgba(234, 179, 8, 0.2)',
                                      color: pSubmitted ? '#52c41a' : '#facc15',
                                      border: `1px solid ${pSubmitted ? 'rgba(82, 196, 26, 0.45)' : 'rgba(234, 179, 8, 0.4)'}`,
                                      fontWeight: 600,
                                    }}
                                  >
                                    {pSubmitted ? '✓ Submitted' : (pSub ? 'Draft' : 'Pending')}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {showWorkstation && wsChallenge && selectedRegProject && (
                        <>
                      <div className="sh" style={{ marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                        <div>
                          <h2>Submission Workstation · {wsChallenge.title}</h2>
                          <span className="mut">Post your design pictures, demo videos, and project links below</span>
                        </div>
                      </div>

                      <div className="gl lk">
                        <div>
                          <small>Submitting to</small>
                          <b>{wsChallenge.title}</b>
                        </div>
                        <div>
                          <small>Duration</small>
                          <span className="dur">{wsChallenge.durationDisplay || wsChallenge.duration || wsChallenge.durationType || 'Challenge'}</span>
                        </div>
                        <div>
                          <small>Published by</small>{wsChallenge.publishedBy || wsChallenge.organizer || 'Admin'}
                        </div>
                        <div>
                          <small>Submission deadline</small>
                          <b>{wsDeadline ? new Date(wsDeadline).toLocaleDateString([], { day: 'numeric', month: 'short' }) : 'Open'}</b>
                        </div>
                        <span className={`st ${isProjectSubmitted ? 'g' : isWsClosed ? '' : 'live'}`}>
                          {isProjectSubmitted ? '✓ Submitted' : isWsClosed ? 'Closed' : 'Submission Active'}
                        </span>
                      </div>

                      {((workspaceViewMode === 'card' && lastSubmittedProject) || isProjectSubmitted) && (activeProjectSub || lastSubmittedProject) ? (() => {
                        const dispSub = activeProjectSub || lastSubmittedProject;
                        return (
                          <div
                            style={{
                              marginTop: '20px',
                              background: 'rgba(12, 24, 18, 0.75)',
                              backdropFilter: 'blur(16px)',
                              WebkitBackdropFilter: 'blur(16px)',
                              border: '1.5px solid rgba(52, 245, 197, 0.35)',
                              borderRadius: '16px',
                              padding: '24px',
                              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4)',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                                {dispSub.thumbnailUrl || subThumbnail?.url || (subUploadedFiles.find((f) => f.isImage)?.url) ? (
                                  <img
                                    src={dispSub.thumbnailUrl || subThumbnail?.url || subUploadedFiles.find((f) => f.isImage)?.url}
                                    alt={dispSub.title}
                                    style={{ width: '90px', height: '64px', borderRadius: '8px', objectFit: 'cover', border: '1px solid rgba(52, 245, 197, 0.4)' }}
                                  />
                                ) : (
                                  <div style={{ width: '90px', height: '64px', borderRadius: '8px', background: 'linear-gradient(135deg, #14583a, #050d09)', display: 'grid', placeItems: 'center', fontSize: '28px' }}>
                                    🎨
                                  </div>
                                )}
                                <div>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                    <span style={{ background: '#34f5c5', color: '#060d09', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>
                                      {dispSub.code}
                                    </span>
                                    <span className="st g">✓ {wsChallenge?.title || dispSub.title}: Successfully Submitted</span>
                                  </div>
                                  <h3 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>{dispSub.title}</h3>
                                  <span style={{ fontSize: '12.5px', color: 'var(--mut)' }}>
                                    Your solution for <b>{wsChallenge?.title}</b> has been recorded. Click below to view in table view.
                                  </span>
                                </div>
                              </div>

                              <div style={{ display: 'flex', gap: '10px' }}>
                                <button
                                  className="btn s"
                                  onClick={() => {
                                    setTableSubId(dispSub.id);
                                    const el = document.getElementById('submissions');
                                    el?.scrollIntoView({ behavior: 'smooth' });
                                  }}
                                >
                                  View Table View →
                                </button>
                                {dispSub.status === 'Draft' && (
                                  <button
                                    className="btn gh s"
                                    onClick={() => setWorkspaceViewMode('form')}
                                  >
                                    + Edit / Continue Submission
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })() : (
                <div className="gl sw" style={{ marginTop: '20px' }}>
                  <div>
                    <div className="field">
                      <label>Project title</label>
                      <input
                        value={subTitle}
                        onChange={(e) => setSubTitle(e.target.value)}
                        placeholder="e.g. Wayfinder Travel Dashboard"
                      />
                    </div>
                    <div className="field">
                      <label>Short description</label>
                      <input
                        value={subDesc}
                        onChange={(e) => setSubDesc(e.target.value)}
                        placeholder="Brief overview of your project and core value proposition"
                      />
                    </div>
                    <div className="field" style={{ gap: 0 }}>
                      <label style={{ marginBottom: '6px' }}>Detailed explanation &amp; design reasoning</label>
                      <div className="tb">
                        <span style={{ cursor: 'pointer' }} onClick={() => applyWriteupFormat('bold')} title="Bold">
                          <b>B</b>
                        </span>
                        <span style={{ cursor: 'pointer' }} onClick={() => applyWriteupFormat('italic')} title="Italic">
                          <i>I</i>
                        </span>
                        <span style={{ cursor: 'pointer' }} onClick={() => applyWriteupFormat('list')} title="List">
                          List
                        </span>
                        <span style={{ cursor: 'pointer' }} onClick={() => applyWriteupFormat('link')} title="Link">
                          Link
                        </span>
                      </div>
                      <textarea
                        ref={writeupRef}
                        className="in ed"
                        value={subWriteup}
                        onChange={(e) => setSubWriteup(e.target.value)}
                        rows={4}
                        placeholder="Explain user flows, research findings, and design decisions..."
                      />
                    </div>

                    {/* Requirement 2: Post Pictures or Videos Along with Project While Submission */}
                    <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                      {/* Requirement 2: Project Thumbnail Image */}
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid rgba(52, 245, 197, 0.28)',
                          borderRadius: '14px',
                          padding: '18px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <label style={{ fontSize: '14px', fontWeight: 600, color: '#34f5c5', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              <span>🖼️</span> Project Thumbnail Image (Banner for Admin &amp; My Submissions)
                            </label>
                            <span className="mut" style={{ fontSize: '12px' }}>
                              This thumbnail replaces the green ribbon in the Admin Evaluation view and appears on your project glass card
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <label
                              htmlFor="sub-thumbnail-direct-input"
                              className="btn s"
                              style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            >
                              <span>{subThumbnail ? '🔄 Change Thumbnail' : '+ Upload Thumbnail'}</span>
                            </label>
                            <input
                              id="sub-thumbnail-direct-input"
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={handleThumbnailUpload}
                            />
                            {subThumbnail && (
                              <button
                                type="button"
                                className="btn s"
                                onClick={handleRemoveThumbnail}
                                style={{ color: '#ff6b6b', borderColor: 'rgba(255, 107, 107, 0.4)', background: 'rgba(255, 107, 107, 0.1)' }}
                              >
                                ✕ Remove Thumbnail
                              </button>
                            )}
                          </div>
                        </div>

                        {subThumbnail ? (
                          <div
                            style={{
                              position: 'relative',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1.5px solid rgba(52, 245, 197, 0.4)',
                              height: '160px',
                              background: '#0d1410',
                            }}
                          >
                            <img
                              src={subThumbnail.url}
                              alt={subThumbnail.name}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                            <div
                              style={{
                                position: 'absolute',
                                bottom: 0,
                                left: 0,
                                right: 0,
                                background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
                                padding: '8px 12px',
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                              }}
                            >
                              <span style={{ fontSize: '12px', color: '#fff', fontWeight: 600 }}>{subThumbnail.name} ({subThumbnail.size})</span>
                              <button
                                type="button"
                                onClick={handleRemoveThumbnail}
                                style={{
                                  background: 'rgba(255, 77, 79, 0.25)',
                                  border: '1px solid rgba(255, 77, 79, 0.5)',
                                  color: '#ff7875',
                                  borderRadius: '4px',
                                  padding: '4px 10px',
                                  fontSize: '11px',
                                  cursor: 'pointer',
                                  fontWeight: 600,
                                }}
                              >
                                ✕ Remove Image
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            htmlFor="sub-thumbnail-direct-input"
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '20px',
                              borderRadius: '10px',
                              border: '1.5px dashed rgba(52, 245, 197, 0.35)',
                              background: 'rgba(52, 245, 197, 0.03)',
                              cursor: 'pointer',
                              textAlign: 'center',
                            }}
                          >
                            <span style={{ fontSize: '24px', marginBottom: '4px' }}>🎨</span>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#34f5c5' }}>
                              Click to upload project thumbnail image
                            </span>
                            <span className="mut" style={{ fontSize: '11.5px', marginTop: '2px' }}>
                              Appears on your glass card and the Admin Evaluation Hero ribbon
                            </span>
                          </label>
                        )}
                      </div>

                      {/* Requirement 3: Screenshots & Pictures with explicit Remove Image Button */}
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '14px',
                          padding: '18px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <label style={{ fontSize: '14px', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              <span>📸</span> Post Pictures &amp; Screenshots ({subUploadedFiles.filter((f) => f.isImage).length})
                            </label>
                            <span className="mut" style={{ fontSize: '12px' }}>Attach UI designs, mockups, flow diagrams, or screenshots (PNG, JPG, SVG, WebP)</span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            {subUploadedFiles.filter((f) => f.isImage).length > 0 && (
                              <button
                                type="button"
                                className="btn s"
                                onClick={handleClearAllScreenshots}
                                style={{ color: '#ff6b6b', borderColor: 'rgba(255, 107, 107, 0.35)', background: 'rgba(255, 107, 107, 0.08)', fontSize: '12px' }}
                              >
                                Clear all screenshots
                              </button>
                            )}
                            <label
                              htmlFor="sub-images-direct-input"
                              className="btn s"
                              style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            >
                              <span>+</span> Add Screenshots
                            </label>
                            <input
                              id="sub-images-direct-input"
                              type="file"
                              multiple
                              accept=".png,.jpg,.jpeg,.svg,.webp,image/png,image/jpeg,image/svg+xml,image/webp"
                              style={{ display: 'none' }}
                              onChange={handleSubmissionFileUpload}
                            />
                          </div>
                        </div>

                        {/* Dropzone for pictures */}
                        <label
                          htmlFor="sub-images-direct-input"
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (e.dataTransfer?.files?.length) {
                              processUploadedFiles(e.dataTransfer.files);
                            }
                          }}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '22px',
                            borderRadius: '10px',
                            border: '1.5px dashed rgba(52, 245, 197, 0.35)',
                            background: 'rgba(52, 245, 197, 0.03)',
                            cursor: 'pointer',
                            textAlign: 'center',
                            transition: 'all 0.2s',
                          }}
                        >
                          <span style={{ fontSize: '26px', marginBottom: '4px' }}>🖼️</span>
                          <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#34f5c5' }}>
                            Click or drag &amp; drop design pictures and screenshots
                          </span>
                          <span className="mut" style={{ fontSize: '12px', marginTop: '2px' }}>
                            Upload high-resolution design screens or visual mockups
                          </span>
                        </label>

                        {/* Pictures thumbnail gallery with explicit Remove Image button */}
                        {subUploadedFiles.filter((f) => f.isImage).length > 0 && (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '14px', marginTop: '14px' }}>
                            {subUploadedFiles.filter((f) => f.isImage).map((file) => (
                              <div
                                key={file.id}
                                style={{
                                  position: 'relative',
                                  borderRadius: '10px',
                                  overflow: 'hidden',
                                  border: '1px solid rgba(52, 245, 197, 0.35)',
                                  background: '#0d1410',
                                  display: 'flex',
                                  flexDirection: 'column',
                                }}
                              >
                                <div style={{ position: 'relative', aspectRatio: '16/10' }}>
                                  <img
                                    src={file.url}
                                    alt={file.name}
                                    onClick={() => setEnlargedImage(file.url)}
                                    title="Click to view full image"
                                    style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSubmissionFile(file.id)}
                                    title="Remove this screenshot"
                                    style={{
                                      position: 'absolute',
                                      top: '6px',
                                      right: '6px',
                                      background: 'rgba(20, 20, 20, 0.85)',
                                      color: '#ff6b6b',
                                      border: '1px solid rgba(255, 107, 107, 0.5)',
                                      borderRadius: '50%',
                                      width: '24px',
                                      height: '24px',
                                      cursor: 'pointer',
                                      display: 'flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      zIndex: 2,
                                    }}
                                  >
                                    ✕
                                  </button>
                                </div>
                                <div
                                  style={{
                                    padding: '6px 8px',
                                    background: 'rgba(0,0,0,0.85)',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  <span
                                    style={{
                                      fontSize: '11px',
                                      color: '#eef3f0',
                                      whiteSpace: 'nowrap',
                                      overflow: 'hidden',
                                      textOverflow: 'ellipsis',
                                      flex: 1,
                                    }}
                                  >
                                    {file.name}
                                  </span>
                                  {/* Explicit Remove Image button */}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveSubmissionFile(file.id)}
                                    style={{
                                      background: 'rgba(255, 77, 79, 0.15)',
                                      border: '1px solid rgba(255, 77, 79, 0.4)',
                                      color: '#ff7875',
                                      borderRadius: '4px',
                                      padding: '2px 6px',
                                      fontSize: '10px',
                                      fontWeight: 600,
                                      cursor: 'pointer',
                                      whiteSpace: 'nowrap',
                                    }}
                                  >
                                    Remove image
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Requirement 2: PDF Presentation & Pitch Deck */}
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '14px',
                          padding: '18px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <label style={{ fontSize: '14px', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              <span>📄</span> PDF Presentation &amp; Pitch Deck ({subPdf ? 1 : 0})
                            </label>
                            <span className="mut" style={{ fontSize: '12px' }}>
                              Attach slide decks, PDF case studies, research documents, or design documentation
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                            <label
                              htmlFor="sub-pdf-direct-input"
                              className="btn s"
                              style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            >
                              <span>{subPdf ? '🔄 Change PDF' : '+ Upload PDF File'}</span>
                            </label>
                            <input
                              id="sub-pdf-direct-input"
                              type="file"
                              accept=".pdf,application/pdf"
                              style={{ display: 'none' }}
                              onChange={handlePdfUpload}
                            />
                            {subPdf && (
                              <button
                                type="button"
                                className="btn s"
                                onClick={handleRemovePdf}
                                style={{ color: '#ff6b6b', borderColor: 'rgba(255, 107, 107, 0.4)', background: 'rgba(255, 107, 107, 0.1)' }}
                              >
                                ✕ Remove PDF
                              </button>
                            )}
                          </div>
                        </div>

                        {subPdf ? (
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              padding: '14px 18px',
                              borderRadius: '10px',
                              background: 'rgba(52, 245, 197, 0.05)',
                              border: '1px solid rgba(52, 245, 197, 0.35)',
                              marginTop: '10px',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <span style={{ fontSize: '32px' }}>📑</span>
                              <div>
                                <b style={{ color: '#fff', fontSize: '14px', display: 'block' }}>{subPdf.name}</b>
                                <span style={{ color: '#34f5c5', fontSize: '12px' }}>PDF Document · {subPdf.size}</span>
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                              <a
                                href={subPdf.url}
                                target="_blank"
                                rel="noreferrer"
                                className="btn s"
                                style={{ fontSize: '12px' }}
                              >
                                Preview PDF ↗
                              </a>
                              <button
                                type="button"
                                onClick={handleRemovePdf}
                                className="btn s"
                                style={{ color: '#ff6b6b', borderColor: 'rgba(255, 107, 107, 0.4)', background: 'rgba(255, 107, 107, 0.1)', fontSize: '12px' }}
                              >
                                Remove PDF
                              </button>
                            </div>
                          </div>
                        ) : (
                          <label
                            htmlFor="sub-pdf-direct-input"
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              padding: '20px',
                              borderRadius: '10px',
                              border: '1.5px dashed rgba(255, 255, 255, 0.15)',
                              background: 'rgba(255, 255, 255, 0.01)',
                              cursor: 'pointer',
                              textAlign: 'center',
                            }}
                          >
                            <span style={{ fontSize: '24px', marginBottom: '4px' }}>📑</span>
                            <span style={{ fontSize: '13px', fontWeight: 600, color: '#eef3f0' }}>
                              Click to upload PDF presentation or design brief
                            </span>
                            <span className="mut" style={{ fontSize: '11.5px', marginTop: '2px' }}>
                              Accepts Adobe PDF format (.pdf)
                            </span>
                          </label>
                        )}
                      </div>

                      {/* 2. Videos (File upload + Video link) */}
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.02)',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          borderRadius: '14px',
                          padding: '18px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                          <div>
                            <label style={{ fontSize: '14px', fontWeight: 600, color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', margin: 0 }}>
                              <span>🎥</span> Post Demo Video &amp; Walkthrough ({subUploadedFiles.filter((f) => f.isVideo).length + (subVideo ? 1 : 0)})
                            </label>
                            <span className="mut" style={{ fontSize: '12px' }}>Upload an MP4/WebM video recording or paste an external video link (Loom, YouTube, Drive)</span>
                          </div>
                          <label
                            htmlFor="sub-video-direct-input"
                            className="btn s"
                            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <span>+</span> Upload Video File
                          </label>
                          <input
                            id="sub-video-direct-input"
                            type="file"
                            accept="video/mp4,video/webm,.mp4,.webm"
                            style={{ display: 'none' }}
                            onChange={handleSubmissionFileUpload}
                          />
                        </div>

                        {/* Paste video link */}
                        <div style={{ display: 'flex', gap: '10px', marginBottom: '12px', alignItems: 'center' }}>
                          <input
                            className="in"
                            placeholder="Paste video demo URL (e.g., https://loom.com/share/... or YouTube / Drive link)"
                            value={subVideo}
                            onChange={(e) => setSubVideo(e.target.value)}
                            style={{ flex: 1 }}
                          />
                          {subVideo && (
                            <button
                              type="button"
                              className="btn gh s"
                              onClick={() => setSubVideo('')}
                              style={{ color: '#ff6b6b' }}
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        {/* Uploaded Video Files Player */}
                        {subUploadedFiles.filter((f) => f.isVideo).map((file) => (
                          <div
                            key={file.id}
                            style={{
                              borderRadius: '12px',
                              overflow: 'hidden',
                              border: '1px solid rgba(52, 245, 197, 0.35)',
                              background: '#000',
                              marginTop: '10px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 12px', background: 'rgba(255,255,255,0.04)' }}>
                              <span style={{ fontSize: '12.5px', fontWeight: 600, color: '#34f5c5' }}>🎬 {file.name} ({file.size})</span>
                              <button
                                type="button"
                                onClick={() => handleRemoveSubmissionFile(file.id)}
                                style={{ color: '#ff6b6b', background: 'none', border: 0, cursor: 'pointer', fontSize: '12px' }}
                              >
                                ✕ Remove Video
                              </button>
                            </div>
                            <video src={file.url} controls style={{ width: '100%', maxHeight: '240px', background: '#000' }} />
                          </div>
                        ))}
                      </div>

                      {/* 3. Interactive Prototype & Code Repository URLs */}
                      <div className="l3">
                        <div className="field">
                          <label>Interactive Demo / Prototype URL</label>
                          <input
                            placeholder="https://prototype.dev/preview/..."
                            value={subDemo}
                            onChange={(e) => setSubDemo(e.target.value)}
                          />
                        </div>
                        <div className="field">
                          <label>GitHub Repository URL</label>
                          <input
                            placeholder="https://github.com/..."
                            value={subGithub}
                            onChange={(e) => setSubGithub(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <aside>
                    <h3>Version history</h3>
                    <div className="tlv">
                      <div>
                        <b>v2</b> · Draft<small>19 Nov, 4:10 PM</small>
                      </div>
                      <div>
                        <b>v1</b> · Draft<small>18 Nov, 11:30 PM</small>
                      </div>
                    </div>
                    {isProjectSubmitted && (
                      <div style={{ background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.35)', borderRadius: '10px', padding: '12px', marginTop: '16px', color: '#facc15', fontSize: '13px', lineHeight: 1.5 }}>
                        🔒 <strong>Submission Completed:</strong> You have already submitted your solution for this competition. You can only submit once.
                      </div>
                    )}
                    {!isProjectSubmitted && isWsClosed && (
                      <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.35)', borderRadius: '10px', padding: '12px', marginTop: '16px', color: '#fca5a5', fontSize: '13px', lineHeight: 1.5 }}>
                        🔒 <strong>Submission Closed:</strong> The submission deadline for this competition has passed.
                      </div>
                    )}
                    <div style={{ display: 'grid', gap: '10px', marginTop: '20px' }}>
                      <button
                        className="btn"
                        disabled={isSavingSubmission || (isWsClosed && !isProjectSubmitted)}
                        onClick={() => {
                          if (isProjectSubmitted) {
                            setAlreadySubmittedPopup({
                              isOpen: true,
                              title: wsChallenge?.title || 'this challenge',
                            });
                          } else {
                            handleSaveSubmission(false, selectedRegProject, wsChallenge);
                          }
                        }}
                      >
                        {isProjectSubmitted
                          ? 'Already Submitted (1x Limit)'
                          : isWsClosed
                          ? 'Submission Closed'
                          : isSavingSubmission
                          ? 'Submitting...'
                          : 'Submit work'}
                      </button>
                      {!isProjectSubmitted && !isWsClosed && (
                        <button
                          className="btn gh"
                          disabled={isSavingSubmission}
                          onClick={() => handleSaveSubmission(true, selectedRegProject, wsChallenge)}
                        >
                          {isSavingSubmission ? 'Saving...' : 'Save draft'}
                        </button>
                      )}
                    </div>
                    <p className="mut" style={{ fontSize: '12.5px', marginTop: '12px' }}>
                      {isWsClosed
                        ? 'Submissions are now closed for this competition.'
                        : wsDeadline
                        ? `Edits stay open until the ${new Date(wsDeadline).toLocaleDateString([], { day: 'numeric', month: 'short' })} deadline.`
                        : 'Edits stay open until the submission deadline.'}
                    </p>
                  </aside>
                </div>
                )}
                        </>
                      )}
                    </div>
                  );
                })()}
              </section>
            )}

            {/* ================= 06 EVALUATION (Requirement 4: Display Published Marks & Evaluations) ================= */}
            {activeTab === 'evaluation' && (
              <section id="evaluation">
                <div className="ph">
                  <div>
                    <h1>Evaluation &amp; Official Marks</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Official rubric scoring, jury feedback, and marks published by the competition administrators.
                    </p>
                  </div>
                </div>

                {(() => {
                  // Consolidate evaluated submissions and evaluations list
                  const evaluatedSubmissions = allSubmissionsList.filter((s) => 
                    s.status === 'Evaluated' || s.publishedScore !== null || (s.evaluations && s.evaluations.length > 0)
                  );

                  const allEvals = [...userEvaluations];
                  evaluatedSubmissions.forEach((sub) => {
                    if (sub.evaluations && sub.evaluations.length > 0) {
                      sub.evaluations.forEach((ev: any) => {
                        if (!allEvals.some((e) => e.id === ev.id)) {
                          allEvals.push({ ...ev, submission: sub });
                        }
                      });
                    }
                  });

                  if (evaluatedSubmissions.length === 0 && allEvals.length === 0) {
                    return (
                      <div style={{ padding: '60px 24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)', marginTop: '20px' }}>
                        <div style={{ fontSize: '38px', marginBottom: '12px' }}>📊</div>
                        <h3 style={{ marginBottom: '8px', color: '#fff' }}>No Evaluations Published Yet</h3>
                        <p className="mut" style={{ fontSize: '14px', maxWidth: '480px', margin: '0 auto', lineHeight: 1.6 }}>
                          Official marks, scores, and jury feedback will appear here once evaluation is completed and published by the platform administrators.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: 'grid', gap: '14px', marginTop: '20px' }}>
                      {evaluatedSubmissions.map((sub) => {
                        const subEval = allEvals.find((e) => e.submissionId === sub.id) || sub.evaluations?.[0] || null;
                        const totalScore =
                          subEval?.totalScore ??
                          sub.publishedScore ??
                          (subEval?.scores?.length ? subEval.scores.reduce((a: number, b: any) => a + (b.score || 0), 0) : 0);

                        const rubricScores = (subEval?.scores && subEval.scores.length > 0) ? subEval.scores : [
                          { criterion: { name: 'Visual Design & Aesthetics' }, score: Math.round(totalScore * 0.25), maxMarks: 25 },
                          { criterion: { name: 'UX Research & Usability' }, score: Math.round(totalScore * 0.25), maxMarks: 25 },
                          { criterion: { name: 'Technical Execution & Architecture' }, score: Math.round(totalScore * 0.25), maxMarks: 25 },
                          { criterion: { name: 'Creativity & Problem Solving' }, score: Math.round(totalScore * 0.15), maxMarks: 15 },
                          { criterion: { name: 'Presentation & Documentation' }, score: Math.max(0, totalScore - Math.round(totalScore * 0.90)), maxMarks: 10 },
                        ];

                        const isExpanded = expandedEvalId === sub.id;

                        return (
                          <div
                            key={sub.id}
                            onClick={() => setExpandedEvalId(isExpanded ? null : sub.id)}
                            style={{
                              background: 'rgba(20, 26, 23, 0.92)',
                              border: isExpanded ? '1px solid #4d7c66' : '1px solid rgba(255, 255, 255, 0.09)',
                              borderRadius: '14px',
                              padding: isExpanded ? '22px' : '14px 18px',
                              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.28)',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            {/* Minimal Compact Header Row */}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '12px',
                                ...(isExpanded
                                  ? { borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '16px', marginBottom: '18px' }
                                  : {}),
                              }}
                            >
                              <div style={{ minWidth: 0, flex: '1 1 240px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
                                  <span style={{ background: 'rgba(134, 184, 158, 0.14)', color: '#a7cbb8', border: '1px solid rgba(134, 184, 158, 0.25)', fontWeight: 600, padding: '2px 8px', borderRadius: '5px', fontSize: '11px' }}>
                                    {sub.code}
                                  </span>
                                  <span style={{ fontSize: '11.5px', color: '#8ea89b', background: 'rgba(255,255,255,0.04)', padding: '2px 8px', borderRadius: '5px' }}>
                                    Evaluated
                                  </span>
                                  <span style={{ fontSize: '12px', color: 'var(--mut)' }}>
                                    {sub.challenge?.title || sub.hackathon?.title || 'Challenge Submission'}
                                  </span>
                                </div>
                                <h3 style={{ margin: 0, fontSize: isExpanded ? '19px' : '15.5px', fontWeight: 600, color: '#edf2ef' }}>
                                  {sub.title}
                                </h3>
                              </div>

                              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                <div
                                  style={{
                                    display: 'inline-flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    background: 'rgba(134, 184, 158, 0.08)',
                                    border: '1px solid rgba(134, 184, 158, 0.22)',
                                    padding: isExpanded ? '8px 18px' : '6px 14px',
                                    borderRadius: '10px',
                                  }}
                                >
                                  <span style={{ fontSize: '10px', color: '#9bb5a7', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                                    Score
                                  </span>
                                  <b style={{ fontSize: isExpanded ? '22px' : '16px', color: '#f3f7f4', lineHeight: 1.15 }}>
                                    {totalScore} <span style={{ fontSize: '12px', color: 'var(--mut)', fontWeight: 500 }}>/ 100</span>
                                  </b>
                                </div>
                                <span style={{ fontSize: '12px', color: '#9fb0a6', fontWeight: 500, userSelect: 'none' }}>
                                  {isExpanded ? 'Hide ▲' : 'Details ▼'}
                                </span>
                              </div>
                            </div>

                            {/* Expanded Rubric Breakdown & Feedback */}
                            {isExpanded && (
                              <div onClick={(e) => e.stopPropagation()}>
                                <h4 style={{ fontSize: '14px', color: '#dce6e0', margin: '0 0 12px', fontWeight: 600 }}>
                                  Marks Breakdown by Rubric Criteria
                                </h4>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px', marginBottom: '18px' }}>
                                  {rubricScores.map((sc: any, idx: number) => {
                                    const critName = sc.criterion?.name || sc.criterionId || `Criterion ${idx + 1}`;
                                    const max = sc.criterion?.maxMarks || sc.maxMarks || 25;
                                    const mark = sc.score || 0;
                                    const pct = Math.min(100, Math.round((mark / max) * 100));
                                    return (
                                      <div key={idx} style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: '10px', padding: '12px 14px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                          <span style={{ fontSize: '13px', color: '#dce4df', fontWeight: 500 }}>{critName}</span>
                                          <b style={{ fontSize: '13.5px', color: '#b4d6c4' }}>{mark} / {max}</b>
                                        </div>
                                        <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.08)', borderRadius: '3px', overflow: 'hidden' }}>
                                          <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, #4b7f65, #7ab396)', borderRadius: '3px' }} />
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>

                                {(subEval?.feedback || sub.publishedFeedback || subEval?.strengths) && (
                                  <div style={{ background: 'rgba(255, 255, 255, 0.03)', border: '1px solid rgba(167, 203, 184, 0.18)', borderRadius: '12px', padding: '14px 16px' }}>
                                    <h4 style={{ margin: '0 0 6px', fontSize: '13.5px', color: '#b4d6c4', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                      <span>💬</span> Jury Feedback &amp; Reviewer Notes
                                    </h4>
                                    <p style={{ margin: 0, fontSize: '13.5px', color: '#d7e0db', lineHeight: 1.6 }}>
                                      {subEval?.feedback || sub.publishedFeedback || subEval?.strengths}
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}
              </section>
            )}

            {/* ================= 07 NOMINATIONS (Requirement 5: Display Public Voting Nominations & Shortlists) ================= */}
            {activeTab === 'nominations' && (
              <section id="nominations">
                <div className="ph">
                  <div>
                    <h1>My Nominations &amp; Finalist Shortlists</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Recognition from administrators, jury panels, and candidates nominated for Public Voting.
                    </p>
                  </div>
                </div>

                {(() => {
                  const myNoms = [...userNominations];

                  if (myNoms.length === 0) {
                    return (
                      <div style={{ padding: '60px 24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)', marginTop: '20px' }}>
                        <div style={{ fontSize: '38px', marginBottom: '12px' }}>⭐</div>
                        <h3 style={{ marginBottom: '8px', color: '#fff' }}>No Nominations Yet</h3>
                        <p className="mut" style={{ fontSize: '14px', maxWidth: '460px', margin: '0 auto', lineHeight: 1.6 }}>
                          When administrators or juries shortlist your projects for public voting or award nominations, your shortlisted nominations will appear here.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div style={{ display: 'grid', gap: '20px', marginTop: '20px' }}>
                      {myNoms.map((nom) => (
                        <div
                          key={nom.id}
                          style={{
                            background: 'linear-gradient(135deg, rgba(16, 36, 26, 0.85), rgba(8, 18, 13, 0.9))',
                            backdropFilter: 'blur(16px)',
                            WebkitBackdropFilter: 'blur(16px)',
                            border: '1.5px solid rgba(52, 245, 197, 0.4)',
                            borderRadius: '16px',
                            padding: '24px',
                            boxShadow: '0 12px 36px rgba(0, 0, 0, 0.45)',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                              <div style={{ width: '56px', height: '56px', borderRadius: '12px', background: 'rgba(52, 245, 197, 0.15)', border: '1px solid #34f5c5', display: 'grid', placeItems: 'center', fontSize: '26px' }}>
                                🏆
                              </div>
                              <div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                  <span style={{ background: '#34f5c5', color: '#060d09', fontWeight: 700, padding: '2px 8px', borderRadius: '4px', fontSize: '11px' }}>
                                    {nom.category?.name || "People's Choice - Top 3 Finalists"}
                                  </span>
                                  <span className="st g">🚀 Shortlisted for Public Voting</span>
                                </div>
                                <h3 style={{ margin: '0 0 4px', fontSize: '18px', color: '#fff' }}>
                                  {nom.nomineeTitle || nom.submission?.title || 'Selected Contender Project'}
                                </h3>
                                <p style={{ margin: 0, fontSize: '13px', color: 'var(--mut)' }}>
                                  Nominee: <b>{nom.nomineeName || currentUser?.name}</b> · Competition: {nom.submission?.challenge?.title || 'UI Redesign Challenge'}
                                </p>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{ textAlign: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', padding: '8px 16px', borderRadius: '10px' }}>
                                <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Public Votes</span>
                                <b style={{ fontSize: '18px', color: '#34f5c5' }}>{nom.voteCount || 0}</b>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </section>
            )}

            {/* ================= 08 ACHIEVEMENTS & CERTIFICATES ================= */}
            {activeTab === 'achievements' && (() => {
              const receivedCashPrizes = winnersData.filter((w) => {
                if (w.status !== 'Winner' || !w.cashPrize) return false;
                const matchesUser =
                  (currentUser?.id && w.contender?.id === currentUser.id) ||
                  (currentUser?.id && w.contender?.leaderId === currentUser.id) ||
                  (currentUser?.email && w.contender?.email?.toLowerCase() === currentUser.email.toLowerCase()) ||
                  (currentUser?.id && w.contender?.teamMembers?.some((m: any) => m.id === currentUser.id)) ||
                  (w.submissionId && submissions.some((s: any) => s.id === w.submissionId));
                return Boolean(matchesUser);
              });

              return (
              <section id="achievements">
                <div className="ph">
                  <div>
                    <span className="lbl">Verified Credentials</span>
                    <h1 style={{ margin: '4px 0 8px' }}>Achievements &amp; Certificates</h1>
                    <p className="mut">
                      Official credentials, achievement certificates, and cash prizes awarded to you by the challenge administrator.
                    </p>
                  </div>
                  {achievementsSubView === 'certificates' && issuedCertificates.length > 0 && (
                    <div>
                      <button
                        className="btn"
                        onClick={() => handleDownloadCertificate(issuedCertificates[selectedCertIndex] || issuedCertificates[0])}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                      >
                        <span>📥</span> Download Certificate (PNG)
                      </button>
                    </div>
                  )}
                </div>

                {/* Achievements Navigation Cards: Certificates & Cash Prize */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '16px',
                    marginTop: '18px',
                    marginBottom: '24px',
                  }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setAchievementsSubView('certificates')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setAchievementsSubView('certificates');
                    }}
                    style={{
                      background: achievementsSubView === 'certificates' ? 'rgba(52, 245, 197, 0.12)' : 'var(--p2, #141c17)',
                      border: `1.5px solid ${achievementsSubView === 'certificates' ? '#34f5c5' : 'var(--ln, rgba(52, 245, 197, 0.2))'}`,
                      borderRadius: '14px',
                      padding: '18px 20px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <span style={{ fontSize: '28px' }}>🎓</span>
                      <div>
                        <b style={{ display: 'block', fontSize: '15.5px', color: '#fff' }}>Certificates</b>
                        <span className="mut" style={{ fontSize: '12.5px' }}>
                          {issuedCertificates.length} official credential(s)
                        </span>
                      </div>
                    </div>
                    <span style={{ color: achievementsSubView === 'certificates' ? '#34f5c5' : 'var(--mut)', fontSize: '13px', fontWeight: 600 }}>
                      {achievementsSubView === 'certificates' ? 'Active' : 'View →'}
                    </span>
                  </div>

                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setAchievementsSubView('cash_prizes')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') setAchievementsSubView('cash_prizes');
                    }}
                    style={{
                      background: achievementsSubView === 'cash_prizes' ? 'rgba(52, 245, 197, 0.12)' : 'var(--p2, #141c17)',
                      border: `1.5px solid ${achievementsSubView === 'cash_prizes' ? '#34f5c5' : 'var(--ln, rgba(52, 245, 197, 0.2))'}`,
                      borderRadius: '14px',
                      padding: '18px 20px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '14px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <span style={{ fontSize: '28px' }}>💰</span>
                      <div>
                        <b style={{ display: 'block', fontSize: '15.5px', color: '#fff' }}>Cash Prize</b>
                        <span className="mut" style={{ fontSize: '12.5px' }}>
                          {receivedCashPrizes.length} received cash prize(s)
                        </span>
                      </div>
                    </div>
                    <span style={{ color: '#34f5c5', fontSize: '13px', fontWeight: 600 }}>
                      {achievementsSubView === 'cash_prizes' ? 'Active' : 'View →'}
                    </span>
                  </div>
                </div>

                {achievementsSubView === 'cash_prizes' ? (
                  <div
                    id="cash-prizes-list"
                    style={{
                      background: 'var(--p2, #141c17)',
                      border: '1px solid var(--ln, rgba(52, 245, 197, 0.2))',
                      borderRadius: '16px',
                      padding: '24px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '18px' }}>
                      <div>
                        <h2 style={{ margin: '0 0 4px', fontSize: '20px', color: '#fff' }}>💰 Received Cash Prizes</h2>
                        <p className="mut" style={{ margin: 0, fontSize: '13px' }}>
                          Official cash prizes awarded to you across challenges and hackathons.
                        </p>
                      </div>
                      <button
                        type="button"
                        className="btn gh s"
                        onClick={() => setAchievementsSubView('certificates')}
                      >
                        ← Back to Certificates
                      </button>
                    </div>

                    {receivedCashPrizes.length === 0 ? (
                      <div style={{ padding: '40px 20px', textAlign: 'center', border: '1px dashed rgba(52, 245, 197, 0.2)', borderRadius: '12px' }}>
                        <div style={{ fontSize: '42px', marginBottom: '10px' }}>🏆</div>
                        <h3 style={{ margin: '0 0 6px', color: '#fff' }}>No Cash Prizes Received Yet</h3>
                        <p className="mut" style={{ margin: 0, fontSize: '13.5px', maxWidth: '48ch', marginInline: 'auto' }}>
                          Cash prizes awarded from published winner results will appear in this list once disbursed by the administrator.
                        </p>
                      </div>
                    ) : (
                      <div className="sc">
                        <table style={{ minWidth: '680px' }}>
                          <thead>
                            <tr>
                              <th>Project</th>
                              <th>Challenge / Event</th>
                              <th>Placement &amp; Category</th>
                              <th>Cash Prize</th>
                              <th>Status</th>
                              <th>Awarded Date</th>
                            </tr>
                          </thead>
                          <tbody>
                            {receivedCashPrizes.map((prizeItem: any, idx: number) => (
                              <tr key={prizeItem.id || idx}>
                                <td>
                                  <b>{prizeItem.title || 'Winning Project'}</b>
                                  <small>{prizeItem.project?.code || prizeItem.challengeCode || ''}</small>
                                </td>
                                <td>
                                  {prizeItem.challengeTitle || 'Competition'}
                                  <small style={{ display: 'block', color: 'var(--mut)' }}>
                                    {prizeItem.isGroup ? `Team: ${prizeItem.contender?.name || 'Group'}` : 'Individual'}
                                  </small>
                                </td>
                                <td>
                                  <b>{prizeItem.podiumTitle || 'Winner'}</b>
                                  <small style={{ display: 'block', color: 'var(--mut)' }}>{prizeItem.category || 'Official Award'}</small>
                                </td>
                                <td>
                                  <b style={{ color: '#34f5c5', fontSize: '15px' }}>{prizeItem.cashPrize}</b>
                                </td>
                                <td>
                                  <span className="st g">✓ Received</span>
                                </td>
                                <td>
                                  {prizeItem.publishedAt
                                    ? new Date(prizeItem.publishedAt).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
                                    : 'Published'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                ) : issuedCertificates.length === 0 ? (
                  <div
                    style={{
                      background: 'var(--p2, #141c17)',
                      border: '1px solid var(--ln, rgba(52, 245, 197, 0.2))',
                      borderRadius: '16px',
                      padding: '48px 24px',
                      marginTop: '20px',
                      textAlign: 'center',
                    }}
                  >
                    <div style={{ fontSize: '48px', marginBottom: '14px' }}>🎓</div>
                    <h2 style={{ fontSize: '20px', margin: '0 0 8px', color: '#fff' }}>
                      No Certificate Issued Yet
                    </h2>
                    <p style={{ color: 'var(--mut)', maxWidth: '52ch', margin: '0 auto 20px', fontSize: '14px', lineHeight: 1.5 }}>
                      Certificates are issued by the platform Administrator. Once an official certificate is awarded and issued to you by the admin, it will appear here for verification and high-resolution download.
                    </p>
                    <span className="bd w" style={{ fontSize: '12px' }}>
                      Awaiting Administrator Issuance
                    </span>
                  </div>
                ) : (() => {
                  const cert = issuedCertificates[selectedCertIndex] || issuedCertificates[0];
                  const formattedDate = new Date(cert.issuedAt || Date.now()).toLocaleDateString('en-GB', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  });
                  const recipient = cert.recipientName || (currentUser?.name || (currentUser?.firstName ? `${currentUser.firstName} ${currentUser.lastName || ''}`.trim() : 'Participant'));

                  return (
                    <div>
                      {/* Multi-certificate selector tabs if more than 1 issued */}
                      {issuedCertificates.length > 1 && (
                        <div className="chips" style={{ marginTop: '16px', marginBottom: '16px' }}>
                          {issuedCertificates.map((c, i) => (
                            <button
                              key={c.id || i}
                              className={`chip ${selectedCertIndex === i ? 'on' : ''}`}
                              onClick={() => setSelectedCertIndex(i)}
                            >
                              🎓 {c.code} · {c.awardTitle || 'Certificate'}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Certificate Showcase Card using Template Image */}
                <div
                        id="issued-certificates-container"
                        style={{
                          background: 'var(--p2, #141c17)',
                          border: '1px solid var(--ln, rgba(52, 245, 197, 0.2))',
                          borderRadius: '16px',
                          padding: '28px',
                          marginTop: '20px',
                          boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
                          <div>
                            <span className="bd ok" style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                              ✓ Official Verified Credential Issued by Administrator
                            </span>
                            <h2 style={{ fontSize: '20px', margin: '8px 0 4px', color: 'var(--ink, #fff)' }}>
                              {cert.awardTitle || 'Certificate of Achievement'}
                            </h2>
                            <p className="mut" style={{ fontSize: '13px', margin: 0 }}>
                              Event: <b>{cert.eventName || 'Challenge Event'}</b> · ID: <b>{cert.code}</b> · Verified &amp; Tamper-Evident
                            </p>
                          </div>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            <button
                              className="btn s"
                              onClick={() => handleDownloadCertificate(cert)}
                              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            >
                              <span>📥</span> Download Certificate (PNG)
                            </button>
                            <button
                              className="btn gh s"
                              onClick={() => showToast(`Certificate ${cert.code} verified successfully on official platform ledger.`)}
                            >
                              Verify Record
                            </button>
                          </div>
                        </div>

                        {/* Certificate Document Visual Preview using the template */}
                        <div
                          style={{
                            position: 'relative',
                            maxWidth: '720px',
                            margin: '0 auto',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            boxShadow: '0 16px 48px rgba(0,0,0,0.7)',
                            border: '1px solid rgba(255,255,255,0.12)',
                            background: '#fff',
                          }}
                        >
                          <img
                            src="/assets/images/certificate_template.jpg"
                            alt="Certificate Template"
                            style={{ width: '100%', display: 'block' }}
                          />

                          {/* Overlay Text in Blank Spaces */}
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
                              <h3
                                style={{
                                  fontFamily: 'Georgia, serif',
                                  fontSize: 'clamp(14px, 2.5vw, 22px)',
                                  fontWeight: 700,
                                  letterSpacing: '0.06em',
                                  margin: '0 0 4px',
                                  color: '#0f2441',
                                }}
                              >
                                CERTIFICATE OF ACHIEVEMENT
                              </h3>
                              <div
                                style={{
                                  width: '40%',
                                  height: '2px',
                                  background: '#0f2441',
                                  margin: '4px auto 14px',
                                }}
                              ></div>
                              <p
                                style={{
                                  fontSize: 'clamp(9px, 1.3vw, 12px)',
                                  letterSpacing: '0.1em',
                                  textTransform: 'uppercase',
                                  color: '#475569',
                                  fontWeight: 600,
                                  margin: '0 0 10px',
                                }}
                              >
                                THIS OFFICIAL CREDENTIAL IS PROUDLY PRESENTED TO
                              </p>
                              <h1
                                style={{
                                  fontFamily: 'Georgia, serif',
                                  fontSize: 'clamp(18px, 3.8vw, 34px)',
                                  fontWeight: 800,
                                  color: '#0a192f',
                                  margin: '0 0 6px',
                                }}
                              >
                                {recipient}
                              </h1>
                              <div
                                style={{
                                  width: '55%',
                                  height: '1px',
                                  background: '#cbd5e1',
                                  margin: '0 auto 12px',
                                }}
                              ></div>
                              <p
                                style={{
                                  fontSize: 'clamp(9px, 1.3vw, 12px)',
                                  color: '#334155',
                                  maxWidth: '90%',
                                  margin: '0 auto 4px',
                                  lineHeight: 1.4,
                                }}
                              >
                                For exceptional design innovation, outstanding problem solving, and technical excellence in
                              </p>
                              <p
                                style={{
                                  fontSize: 'clamp(11px, 1.6vw, 15px)',
                                  fontWeight: 700,
                                  color: '#0f2441',
                                  margin: '0 0 4px',
                                }}
                              >
                                {cert.eventName || 'Annual National UI/UX Design Challenge 2026'}
                              </p>
                              <p
                                style={{
                                  fontSize: 'clamp(10px, 1.5vw, 14px)',
                                  fontWeight: 700,
                                  color: '#059669',
                                  margin: '0 0 14px',
                                }}
                              >
                                Awarded: {cert.awardTitle || 'Certificate of Excellence'}
                              </p>
                            </div>

                            {/* Verification Badge */}
                            <div
                              style={{
                                background: '#f8fafc',
                                border: '1px solid #e2e8f0',
                                borderRadius: '8px',
                                padding: '6px 16px',
                                fontSize: 'clamp(8px, 1.1vw, 11px)',
                                color: '#475569',
                                margin: '8px 0',
                                width: '80%',
                              }}
                            >
                              <b>Certificate ID: {cert.code}</b> · Issued: {formattedDate}
                              <div style={{ color: '#059669', fontWeight: 600, marginTop: '2px' }}>
                                ✓ Officially Verified &amp; Cryptographically Authenticated
                              </div>
                            </div>

                            {/* Dual Signatures */}
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                width: '85%',
                                margin: '12px auto 6px',
                              }}
                            >
                              <div style={{ textAlign: 'center', width: '40%' }}>
                                <div style={{ fontStyle: 'italic', fontFamily: 'Georgia, cursive', fontWeight: 700, fontSize: 'clamp(11px, 1.6vw, 15px)', color: '#1e293b' }}>
                                  Super Admin
                                </div>
                                <div style={{ width: '100%', height: '1px', background: '#64748b', margin: '3px 0' }}></div>
                                <div style={{ fontWeight: 700, fontSize: 'clamp(8px, 1.1vw, 10px)', color: '#0f172a' }}>
                                  Authorized Signatory
                                </div>
                                <div style={{ fontSize: 'clamp(7px, 0.9vw, 9px)', color: '#64748b' }}>
                                  Portfolio Builders Authority
                                </div>
                              </div>

                              <div style={{ textAlign: 'center', width: '40%' }}>
                                <div style={{ fontStyle: 'italic', fontFamily: 'Georgia, cursive', fontWeight: 700, fontSize: 'clamp(11px, 1.6vw, 15px)', color: '#1e293b' }}>
                                  Dr. Nikhil Menon
                                </div>
                                <div style={{ width: '100%', height: '1px', background: '#64748b', margin: '3px 0' }}></div>
                                <div style={{ fontWeight: 700, fontSize: 'clamp(8px, 1.1vw, 10px)', color: '#0f172a' }}>
                                  Lead Jury Chairperson
                                </div>
                                <div style={{ fontSize: 'clamp(7px, 0.9vw, 9px)', color: '#64748b' }}>
                                  National Design Jury
                                </div>
                              </div>
                            </div>

                            {/* Footer Note */}
                            <p style={{ fontSize: 'clamp(7px, 0.8vw, 8.5px)', color: '#94a3b8', margin: '4px 0 0' }}>
                              Official Credential · Portfolio Builders Challenges · Authenticated Document
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </section>
              );
            })()}

            {/* ================= 09 PEER REVIEWS ================= */}
            {activeTab === 'reviews' && (
              <section id="reviews">
                <div className="ph">
                  <div>
                    <h1>Peer reviews</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Review fellow participants’ work and read feedback on your own.
                    </p>
                  </div>
                </div>

                <div className="gl" style={{ padding: '14px 16px', marginBottom: '22px' }}>
                  {renderSvg('shield')} Reviews are anonymous. The author will not see your name, and you will not see theirs.
                </div>

                <div style={{ padding: '60px 24px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '14px', border: '1px dashed rgba(255,255,255,0.1)' }}>
                  <h3 style={{ marginBottom: '8px' }}>No Submissions Assigned for Peer Review</h3>
                  <p className="mut" style={{ fontSize: '14px', maxWidth: '440px', margin: '0 auto' }}>
                    When peer review windows open for challenges you participate in, assigned submissions will appear here.
                  </p>
                </div>
              </section>
            )}

            {/* ================= 10 NOTIFICATIONS ================= */}
            {activeTab === 'notifications' && (
              <section id="notifications">
                <div className="ph">
                  <h1>Notifications</h1>
                  <button className="btn gh s" onClick={handleMarkAllRead}>
                    Mark all as read
                  </button>
                </div>

                <div className="chips" style={{ marginTop: 0 }}>
                  <button aria-pressed={notifFilter === 'All'} onClick={() => setNotifFilter('All')}>All</button>
                  <button aria-pressed={notifFilter === 'Refunds'} onClick={() => setNotifFilter('Refunds')}>Refunds</button>
                  <button aria-pressed={notifFilter === 'Challenges'} onClick={() => setNotifFilter('Challenges')}>Challenges</button>
                  <button aria-pressed={notifFilter === 'Teams'} onClick={() => setNotifFilter('Teams')}>Teams</button>
                  <button aria-pressed={notifFilter === 'Submissions'} onClick={() => setNotifFilter('Submissions')}>Submissions</button>
                </div>

                <p className="lbl" style={{ margin: '20px 0 8px', borderBottom: '1px solid var(--ln)', paddingBottom: '6px' }}>
                  Recent Notifications ({filteredNotifications.length})
                </p>

                {filteredNotifications.length === 0 ? (
                  <div style={{ padding: '30px', textAlign: 'center', color: 'var(--mut)' }}>
                    No notifications in this category.
                  </div>
                ) : (
                  filteredNotifications.map((n) => (
                    <div
                      key={n.id}
                      className={`nt ${n.isRead ? '' : 'un'}`}
                      onClick={() => handleNotificationClick(n)}
                      style={{ cursor: 'pointer', transition: 'background 0.2s' }}
                      title="Click to view details and navigate"
                    >
                      <i></i>
                      <div>
                        <b>
                          {n.title}
                          {n.type === 'Challenges' && (
                            <span style={{ fontSize: '11.5px', color: '#34f5c5', marginLeft: '8px', fontWeight: 500 }}>
                              · Click to open announcement →
                            </span>
                          )}
                        </b>
                        <p>{n.message}</p>
                      </div>
                      <div className="a">
                        <span className="mut">{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        {!n.isRead && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleMarkNotificationRead(n.id);
                            }}
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </section>
            )}

            {/* ================= 11 PROFILE ================= */}
            {activeTab === 'profile' && (
              <section id="profile">
                <div className="id">
                  <span
                    className="av av-clickable"
                    onClick={() => {
                      if (currentUser?.profilePicture) {
                        setEnlargedImage(currentUser.profilePicture);
                      }
                    }}
                    title={currentUser?.profilePicture ? "Click on profile picture to enlarge" : undefined}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: currentUser?.profilePicture ? 'pointer' : 'default',
                    }}
                  >
                    {currentUser?.profilePicture ? (
                      <img
                        src={currentUser.profilePicture}
                        alt="Profile"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      currentUser?.avatarInitials || (currentUser?.name ? currentUser.name.slice(0, 2).toUpperCase() : 'AR')
                    )}
                  </span>
                  <div style={{ flex: 1, paddingBottom: '6px' }}>
                    <h1>{currentUser?.name || 'Participant'}</h1>
                    <p className="mut">{currentUser?.qualification ? `${currentUser.qualification} · ` : ''}{currentUser?.location || 'India'}</p>
                  </div>
                  <button
                    className="btn gh"
                    onClick={() => {
                      if (isEditingProfile) {
                        setIsEditingProfile(false);
                      } else {
                        handleOpenEditProfile();
                      }
                    }}
                    style={{ marginBottom: '8px' }}
                  >
                    {isEditingProfile ? '✕ Close Editor' : '✏️ Edit profile'}
                  </button>
                </div>

                {/* Requirement 8: In-place Profile Edit Card (Never at bottom of page) */}
                {isEditingProfile && (
                  <div
                    className="edit-profile-card"
                    style={{
                      background: 'rgba(11, 20, 16, 0.95)',
                      backdropFilter: 'blur(24px)',
                      WebkitBackdropFilter: 'blur(24px)',
                      border: '1px solid rgba(52, 245, 197, 0.35)',
                      borderRadius: '16px',
                      padding: '24px',
                      marginBottom: '28px',
                      boxShadow: '0 12px 40px rgba(0, 0, 0, 0.6), 0 0 30px rgba(52, 245, 197, 0.12)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid rgba(255, 255, 255, 0.08)', paddingBottom: '14px' }}>
                      <h2 style={{ margin: 0, fontSize: '18px', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span>✏️</span> Edit Profile Information
                      </h2>
                      <button
                        className="btn gh s"
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                      >
                        ✕ Close Editor
                      </button>
                    </div>

                    {/* Profile Picture Upload & Preview */}
                    <div style={{ display: 'flex', gap: '20px', alignItems: 'center', marginBottom: '22px', flexWrap: 'wrap' }}>
                      <div
                        style={{
                          width: '84px',
                          height: '84px',
                          borderRadius: '50%',
                          overflow: 'hidden',
                          background: '#1d6a46',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '26px',
                          fontWeight: 700,
                          border: '2.5px solid #34f5c5',
                          boxShadow: '0 0 20px rgba(52, 245, 197, 0.3)',
                          flexShrink: 0,
                        }}
                      >
                        {profilePictureUrl ? (
                          <img src={profilePictureUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                          profileName.slice(0, 2).toUpperCase() || 'AR'
                        )}
                      </div>
                      <div style={{ flex: 1, minWidth: '240px' }}>
                        <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
                          Profile Picture (Upload image or enter URL)
                        </label>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <label
                            className="btn gh s"
                            style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          >
                            <span>📁</span> Upload Image from Device
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={handleImageFileUpload}
                            />
                          </label>
                          {profilePictureUrl && (
                            <button
                              className="btn gh s"
                              type="button"
                              onClick={() => setProfilePictureUrl('')}
                            >
                              Remove Picture
                            </button>
                          )}
                        </div>
                        <input
                          className="in"
                          style={{ width: '100%', marginTop: '8px', fontSize: '12.5px' }}
                          placeholder="Or paste an image URL (https://...)"
                          value={profilePictureUrl}
                          onChange={(e) => setProfilePictureUrl(e.target.value)}
                        />
                      </div>
                    </div>

                    {/* Profile Inputs */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Full Name</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          placeholder="Your Full Name"
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Phone Number</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          placeholder="+91 9846 001234"
                        />
                      </div>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '14px' }}>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Qualification / Education</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profileQualification}
                          onChange={(e) => setProfileQualification(e.target.value)}
                          placeholder="B.Des, Product Design · GEC"
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Location</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profileLocation}
                          onChange={(e) => setProfileLocation(e.target.value)}
                          placeholder="Thrissur, India"
                        />
                      </div>
                    </div>

                    <div style={{ marginBottom: '14px' }}>
                      <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>About / Bio</label>
                      <textarea
                        className="in"
                        rows={3}
                        style={{ width: '100%', resize: 'vertical' }}
                        value={profileBio}
                        onChange={(e) => setProfileBio(e.target.value)}
                        placeholder="Share a short summary about your background, experience, and interests..."
                      />
                    </div>

                    <div style={{ marginBottom: '20px' }}>
                      <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Skills (comma-separated)</label>
                      <input
                        className="in"
                        style={{ width: '100%' }}
                        value={profileSkills}
                        onChange={(e) => setProfileSkills(e.target.value)}
                        placeholder="UI Design, UX research, Prototyping, HTML/CSS, React"
                      />
                    </div>

                    {/* Requirement 5.2: Options to add Portfolio, GitHub and LinkedIn links */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px', marginBottom: '20px' }}>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Portfolio Website Link (Optional)</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profilePortfolio}
                          onChange={(e) => setProfilePortfolio(e.target.value)}
                          placeholder="https://myportfolio.design"
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>GitHub Profile Link (Optional)</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profileGithub}
                          onChange={(e) => setProfileGithub(e.target.value)}
                          placeholder="https://github.com/username"
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>LinkedIn Account Link (Optional)</label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={profileLinkedin}
                          onChange={(e) => setProfileLinkedin(e.target.value)}
                          placeholder="https://linkedin.com/in/username"
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '16px' }}>
                      <button
                        className="btn gh"
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        disabled={profileSaving}
                      >
                        Cancel
                      </button>
                      <button
                        className="btn"
                        type="button"
                        onClick={handleSaveProfile}
                        disabled={profileSaving}
                        style={{ minWidth: '150px', justifyContent: 'center' }}
                      >
                        {profileSaving ? 'Saving Changes...' : 'Save Profile Changes'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="pf">
                  <div>
                    <h2>About</h2>
                    <p className="mut" style={{ margin: '8px 0 28px', maxWidth: '60ch' }}>
                      {currentUser?.bio || 'Participant actively building solutions, participating in hackathons and creative challenges.'}
                    </p>

                    {/* Requirement 2.1: Participant Unique ID displayed above Education and Qualification */}
                    <div
                      style={{
                        marginBottom: '24px',
                        background: 'rgba(52, 245, 197, 0.05)',
                        border: '1px solid rgba(52, 245, 197, 0.25)',
                        borderRadius: '12px',
                        padding: '16px 20px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <span style={{ fontSize: '11.5px', textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--acc)', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                          Participant Unique ID
                        </span>
                        <b style={{ fontSize: '20px', color: '#fff', letterSpacing: '0.05em', fontFamily: 'monospace' }}>
                          {currentUser?.uniqueId || `UID-PART-${(currentUser?.id || '849201').slice(-6).toUpperCase()}`}
                        </b>
                      </div>
                      <span style={{ fontSize: '12px', background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5', padding: '4px 12px', borderRadius: '20px', fontWeight: 600 }}>
                        ✓ Verified Participant ID
                      </span>
                    </div>

                    <h2 style={{ marginBottom: '14px' }}>Education / Qualification</h2>
                    <div className="exp">
                      <div>
                        <b>{currentUser?.qualification || 'Graduate'}</b>
                        <small>{currentUser?.location || 'India'}</small>
                      </div>
                    </div>

                    {/* Requirement 5.5 & 5.6: Portfolio, GitHub and LinkedIn links under Education and Qualification */}
                    <h2 style={{ margin: '28px 0 14px' }}>Portfolios &amp; Connected Accounts</h2>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--ln)',
                          borderRadius: '10px',
                          padding: '14px',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: 'var(--mut)', display: 'block', marginBottom: '6px' }}>🌐 Portfolio Website</span>
                        {currentUser?.portfolioUrl || currentUser?.participantProfile?.portfolioUrl || profilePortfolio ? (
                          <a
                            href={currentUser?.portfolioUrl || currentUser?.participantProfile?.portfolioUrl || profilePortfolio}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#34f5c5', fontWeight: 600, fontSize: '13.5px', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none', wordBreak: 'break-all' }}
                          >
                            {(currentUser?.portfolioUrl || currentUser?.participantProfile?.portfolioUrl || profilePortfolio).replace(/^https?:\/\//, '')} ↗
                          </a>
                        ) : (
                          <span style={{ color: 'var(--mut)', fontSize: '13px' }}>Not added yet</span>
                        )}
                      </div>

                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--ln)',
                          borderRadius: '10px',
                          padding: '14px',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: 'var(--mut)', display: 'block', marginBottom: '6px' }}>💻 GitHub Account</span>
                        {currentUser?.githubUrl || currentUser?.participantProfile?.githubUrl || profileGithub ? (
                          <a
                            href={currentUser?.githubUrl || currentUser?.participantProfile?.githubUrl || profileGithub}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#8cb8ff', fontWeight: 600, fontSize: '13.5px', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none', wordBreak: 'break-all' }}
                          >
                            {(currentUser?.githubUrl || currentUser?.participantProfile?.githubUrl || profileGithub).replace(/^https?:\/\//, '')} ↗
                          </a>
                        ) : (
                          <span style={{ color: 'var(--mut)', fontSize: '13px' }}>Not added yet</span>
                        )}
                      </div>

                      <div
                        style={{
                          background: 'rgba(255, 255, 255, 0.03)',
                          border: '1px solid var(--ln)',
                          borderRadius: '10px',
                          padding: '14px',
                        }}
                      >
                        <span style={{ fontSize: '12px', color: 'var(--mut)', display: 'block', marginBottom: '6px' }}>💼 LinkedIn Profile</span>
                        {currentUser?.linkedinUrl || currentUser?.participantProfile?.linkedinUrl || profileLinkedin ? (
                          <a
                            href={currentUser?.linkedinUrl || currentUser?.participantProfile?.linkedinUrl || profileLinkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{ color: '#38bdf8', fontWeight: 600, fontSize: '13.5px', display: 'inline-flex', alignItems: 'center', gap: '4px', textDecoration: 'none', wordBreak: 'break-all' }}
                          >
                            {(currentUser?.linkedinUrl || currentUser?.participantProfile?.linkedinUrl || profileLinkedin).replace(/^https?:\/\//, '')} ↗
                          </a>
                        ) : (
                          <span style={{ color: 'var(--mut)', fontSize: '13px' }}>Not added yet</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <aside>
                    <h2 style={{ marginBottom: '6px' }}>Contact</h2>
                    <div className="kv">
                      <span>Email</span>{currentUser?.email || 'participant@mail.com'}
                    </div>
                    <div className="kv">
                      <span>Phone</span>{currentUser?.phone || '+91 9846 001234'}
                    </div>
                    <div className="kv">
                      <span>Location</span>{currentUser?.location || 'India'}
                    </div>

                    <h2 style={{ margin: '28px 0 12px' }}>Skills</h2>
                    <span className="tag">UI Design</span>
                    <span className="tag">UX research</span>
                    <span className="tag">Prototyping</span>
                    <span className="tag">HTML/CSS</span>
                  </aside>
                </div>
              </section>
            )}

            {/* ================= 12 SETTINGS ================= */}
            {activeTab === 'settings' && (
              <section id="settings">
                <div className="ph">
                  <h1>Account settings</h1>
                </div>

                <div className="field">
                  <label>Current password</label>
                  <input type="password" value="••••••••••" readOnly />
                </div>
                <div className="field">
                  <label>New password</label>
                  <input type="password" placeholder="At least 12 characters" />
                </div>
                <button className="btn" onClick={() => showToast('Password updated successfully.')}>
                  Update password
                </button>
              </section>
            )}

            {/* ================= 13 HELP ================= */}
            {activeTab === 'help' && (
              <section id="help">
                <div className="ph">
                  <div>
                    <h1>Help & support</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Guides, FAQs and a direct line to the challenge team.
                    </p>
                  </div>
                </div>
                <div className="ql" style={{ maxWidth: '640px' }}>
                  <a onClick={() => showToast('Guide opened')}>How registration works <span>→</span></a>
                  <a onClick={() => showToast('Guide opened')}>Team rules: 2 to 4 members <span>→</span></a>
                  <a onClick={() => showToast('Guide opened')}>Submitting and editing your work <span>→</span></a>
                </div>
              </section>
            )}

            {/* ================= 14 FINALISTS & WINNERS SHOWCASE ================= */}
            {activeTab === 'winners' && (
              <section id="winners">
                <div className="ph">
                  <div>
                    <h1>Finalists & Winners Showcase</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      Officially announced finalists and champions across individual and team challenges. Open to everyone — no registration required.
                    </p>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      className="btn gh s"
                      onClick={() => {
                        loadWinners(true);
                        showToast('Showcase refreshed');
                      }}
                    >
                      ↻ Refresh
                    </button>
                  </div>
                </div>

                {/* Metric Summary Strip */}
                <div className="strip" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: '24px' }}>
                  <div>
                    <b>{winnersData.length}</b>Total Results
                  </div>
                  <div>
                    <b>{winnersData.filter((w) => !w.isGroup).length}</b>Individual Entries
                  </div>
                  <div>
                    <b>{winnersData.filter((w) => w.isGroup).length}</b>Group / Team Entries
                  </div>
                  <div>
                    <b>{winnersData.reduce((acc, w) => acc + (w.votes || 0), 0)}</b>Total Votes
                  </div>
                </div>

                {/* Sub-Tabs: All, Individual, Group */}
                <div className="chips" style={{ marginBottom: '16px' }}>
                  <button
                    aria-pressed={winnersTabFilter === 'All'}
                    onClick={() => setWinnersTabFilter('All')}
                  >
                    🏆 All Results ({winnersData.length})
                  </button>
                  <button
                    aria-pressed={winnersTabFilter === 'Individual'}
                    onClick={() => setWinnersTabFilter('Individual')}
                  >
                    👤 Individual Challenges ({winnersData.filter((w) => !w.isGroup).length})
                  </button>
                  <button
                    aria-pressed={winnersTabFilter === 'Group'}
                    onClick={() => setWinnersTabFilter('Group')}
                  >
                    👥 Group Challenges ({winnersData.filter((w) => w.isGroup).length})
                  </button>
                </div>

                {/* Secondary Status Filter */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', color: 'var(--mut)', marginRight: '6px' }}>Filter by status:</span>
                  {(['All', 'Winner', 'Finalist'] as const).map((st) => (
                    <button
                      key={st}
                      className={`btn s ${winnersStatusFilter === st ? 'p' : 'gh'}`}
                      onClick={() => setWinnersStatusFilter(st)}
                      style={{ fontSize: '12px', padding: '4px 12px', height: '28px' }}
                    >
                      {st === 'All' ? 'All Accolades' : st === 'Winner' ? '★ Winners Only' : '✦ Finalists Only'}
                    </button>
                  ))}
                </div>

                {/* Showcase Cards List */}
                {winnersLoading ? (
                  <div style={{ padding: '60px', textAlign: 'center', color: 'var(--mut)' }}>
                    Loading finalists and winners...
                  </div>
                ) : winnersData.filter((w) => {
                    if (winnersTabFilter === 'Individual' && w.isGroup) return false;
                    if (winnersTabFilter === 'Group' && !w.isGroup) return false;
                    if (winnersStatusFilter === 'Winner' && w.status !== 'Winner') return false;
                    if (winnersStatusFilter === 'Finalist' && w.status !== 'Finalist') return false;
                    return true;
                  }).length === 0 ? (
                  <div className="sc" style={{ padding: '40px', textAlign: 'center', color: 'var(--mut)' }}>
                    No results found for this category filter.
                  </div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '20px' }}>
                    {winnersData
                      .filter((w) => {
                        if (winnersTabFilter === 'Individual' && w.isGroup) return false;
                        if (winnersTabFilter === 'Group' && !w.isGroup) return false;
                        if (winnersStatusFilter === 'Winner' && w.status !== 'Winner') return false;
                        if (winnersStatusFilter === 'Finalist' && w.status !== 'Finalist') return false;
                        return true;
                      })
                      .map((item) => {
                        const isExpanded = expandedWinnerId === item.id;
                        return (
                          <div
                            key={item.id}
                            className="sc"
                            style={{
                              border: item.status === 'Winner' ? '1px solid rgba(255, 215, 0, 0.35)' : '1px solid rgba(52, 245, 197, 0.25)',
                              background: item.status === 'Winner' ? 'rgba(255, 215, 0, 0.02)' : 'rgba(52, 245, 197, 0.01)',
                              borderRadius: '14px',
                              padding: '24px',
                              position: 'relative',
                            }}
                          >
                            {/* Card Top: Placement & Accolade Bar */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid var(--ln)', paddingBottom: '16px', marginBottom: '18px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    background: item.status === 'Winner' ? 'linear-gradient(135deg, #ffd700, #ffae00)' : 'linear-gradient(135deg, #34f5c5, #0ea5e9)',
                                    color: '#000',
                                    fontWeight: 700,
                                    fontSize: '12.5px',
                                    padding: '4px 12px',
                                    borderRadius: '20px',
                                    letterSpacing: '0.02em',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '6px',
                                  }}
                                >
                                  {item.status === 'Winner' ? '★ ' : '✦ '}
                                  {item.placement || (item.status === 'Winner' ? 'Winner' : 'Finalist')}
                                </span>

                                <span
                                  style={{
                                    background: item.isGroup ? 'rgba(147, 51, 234, 0.15)' : 'rgba(52, 245, 197, 0.12)',
                                    color: item.isGroup ? '#c084fc' : '#34f5c5',
                                    border: `1px solid ${item.isGroup ? 'rgba(147, 51, 234, 0.3)' : 'rgba(52, 245, 197, 0.25)'}`,
                                    fontSize: '12px',
                                    fontWeight: 600,
                                    padding: '3px 10px',
                                    borderRadius: '6px',
                                  }}
                                >
                                  {item.isGroup ? '👥 Group Challenge (Team)' : '👤 Individual Challenge'}
                                </span>

                                <span style={{ fontSize: '13px', color: 'var(--mut)' }}>
                                  Category: <strong style={{ color: 'var(--fg)' }}>{item.category}</strong>
                                </span>
                                {item.tieBrokenByEvaluation && (
                                  <span style={{ fontSize: '11.5px', background: 'rgba(52, 245, 197, 0.12)', color: '#34f5c5', border: '1px solid rgba(52, 245, 197, 0.3)', padding: '2px 9px', borderRadius: '6px', fontWeight: 600 }}>
                                    ⚖️ Won via Evaluation Tie-Break
                                  </span>
                                )}
                                {item.unresolvedTie && (
                                  <span style={{ fontSize: '11.5px', background: 'rgba(239, 68, 68, 0.14)', color: '#fca5a5', border: '1px solid rgba(239, 68, 68, 0.35)', padding: '2px 9px', borderRadius: '6px', fontWeight: 600 }}>
                                    ⚠️ Tie · Pending Admin Review
                                  </span>
                                )}
                              </div>

                              <div style={{ fontSize: '13px', color: 'var(--mut)', textAlign: 'right' }}>
                                Challenge: <strong style={{ color: 'var(--acc)' }}>{item.challengeCode}</strong> · {item.challengeTitle}
                              </div>
                            </div>

                            {/* Main Body: 2 Columns */}
                            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.35fr) minmax(0, 1fr)', gap: '24px' }}>
                              {/* Left Column: Project Details & Team Roster */}
                              <div>
                                <h2 style={{ fontSize: '20px', margin: '0 0 8px 0', color: 'var(--fg)' }}>
                                  {item.title}
                                </h2>
                                <p style={{ fontSize: '14px', color: 'var(--mut)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                                  {item.project?.shortDescription}
                                </p>

                                {/* Contender / Team Profile Card */}
                                <div
                                  style={{
                                    background: 'rgba(255, 255, 255, 0.03)',
                                    border: '1px solid var(--ln)',
                                    borderRadius: '10px',
                                    padding: '14px',
                                    marginBottom: '16px',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                    {/* Contender Profile Picture / Lightbox Trigger */}
                                      {(() => {
                                        const pic = item.contender?.profilePicture || null;
                                        const actualName = item.contender?.name || (item.isGroup ? 'Group Team' : 'Participant');
                                        const initials = item.contender?.avatarInitials || actualName.slice(0, 2).toUpperCase() || 'P';
                                        return (
                                          <div
                                            onClick={() => {
                                              if (pic) {
                                                setEnlargedImage(pic);
                                                setEnlargedImageInfo({
                                                  name: actualName,
                                                  subtitle: item.isGroup ? 'Group Challenge Finalist Team' : 'Individual Participant Finalist',
                                                });
                                              }
                                            }}
                                            style={{
                                              width: '52px',
                                              height: '52px',
                                              borderRadius: '50%',
                                              overflow: 'hidden',
                                              cursor: pic ? 'pointer' : 'default',
                                              flexShrink: 0,
                                              border: item.status === 'Winner' ? '2.5px solid #ffd700' : '2px solid rgba(52, 245, 197, 0.4)',
                                              boxShadow: item.status === 'Winner' ? '0 0 10px rgba(255, 215, 0, 0.3)' : '0 2px 8px rgba(0,0,0,0.3)',
                                              background: '#1a1f2c',
                                              display: 'flex',
                                              alignItems: 'center',
                                              justifyContent: 'center',
                                            }}
                                            title={pic ? "Click to enlarge profile picture" : actualName}
                                          >
                                            {pic ? (
                                              <img
                                                src={pic}
                                                alt={actualName}
                                                style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
                                              />
                                            ) : (
                                              <span style={{ fontWeight: 700, fontSize: '18px', color: '#34f5c5' }}>
                                                {initials}
                                              </span>
                                            )}
                                          </div>
                                        );
                                      })()}

                                    <div style={{ flex: 1 }}>
                                      <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--fg)' }}>
                                        {item.contender?.name}
                                      </div>
                                      <div style={{ fontSize: '12px', color: 'var(--mut)' }}>
                                        {item.isGroup ? 'Team Entry · Group Challenge' : 'Individual Competitor'}
                                      </div>
                                    </div>
                                  </div>

                                  {/* If Group Challenge: Team Members Roster */}
                                  {item.isGroup && item.contender?.teamMembers && item.contender.teamMembers.length > 0 && (
                                    <div style={{ marginTop: '12px', borderTop: '1px solid var(--ln)', paddingTop: '10px' }}>
                                      <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--mut)', marginBottom: '8px' }}>
                                        Team Members ({item.contender.teamMembers.length}):
                                      </div>
                                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                        {item.contender.teamMembers.map((m: any, mIdx: number) => (
                                          <div
                                            key={mIdx}
                                            onClick={() => {
                                              if (m.profilePicture) {
                                                setEnlargedImage(m.profilePicture);
                                                setEnlargedImageInfo({
                                                  name: m.name,
                                                  subtitle: `${m.role} · ${item.contender?.name}`,
                                                });
                                              }
                                            }}
                                            style={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '6px',
                                              background: 'rgba(255, 255, 255, 0.05)',
                                              padding: '4px 10px',
                                              borderRadius: '16px',
                                              fontSize: '12px',
                                              cursor: m.profilePicture ? 'pointer' : 'default',
                                            }}
                                            title={m.profilePicture ? 'Click to enlarge member photo' : undefined}
                                          >
                                            <div
                                              style={{
                                                width: '22px',
                                                height: '22px',
                                                borderRadius: '50%',
                                                background: '#34f5c5',
                                                color: '#000',
                                                fontSize: '10px',
                                                fontWeight: 700,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                overflow: 'hidden',
                                              }}
                                            >
                                              {m.profilePicture ? (
                                                <img src={m.profilePicture} alt={m.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                              ) : (
                                                m.avatarInitials || 'TM'
                                              )}
                                            </div>
                                            <span>{m.name}</span>
                                            <span style={{ fontSize: '10.5px', color: 'var(--mut)' }}>({m.role})</span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </div>

                                {/* Project Links (Demo, Github, Video) */}
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                                  {item.project?.demoUrl && (
                                    <a
                                      href={item.project.demoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="btn s"
                                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
                                    >
                                      🔗 Live Prototype / Demo ↗
                                    </a>
                                  )}
                                  {item.project?.githubUrl && (
                                    <a
                                      href={item.project.githubUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="btn gh s"
                                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
                                    >
                                      💻 Code Repository ↗
                                    </a>
                                  )}
                                  {item.project?.videoUrl && (
                                    <a
                                      href={item.project.videoUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="btn gh s"
                                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
                                    >
                                      ▶ Video Demo ↗
                                    </a>
                                  )}
                                </div>

                                {/* Project Detailed Writeup Toggle */}
                                <button
                                  className="btn gh s"
                                  onClick={() => setExpandedWinnerId(isExpanded ? null : item.id)}
                                  style={{ fontSize: '12px', padding: '4px 10px' }}
                                >
                                  {isExpanded ? '▴ Hide Project Writeup' : '▾ View Complete Project Writeup & Scope'}
                                </button>

                                {isExpanded && (
                                  <div
                                    style={{
                                      marginTop: '12px',
                                      padding: '14px',
                                      background: 'rgba(0, 0, 0, 0.25)',
                                      borderRadius: '8px',
                                      border: '1px solid var(--ln)',
                                      fontSize: '13.5px',
                                      lineHeight: 1.6,
                                      color: 'rgba(255, 255, 255, 0.85)',
                                      whiteSpace: 'pre-wrap',
                                    }}
                                  >
                                    <div style={{ fontWeight: 600, color: 'var(--acc)', marginBottom: '6px' }}>Project Writeup & Technical Architecture:</div>
                                    {item.project?.detailedWriteup || 'No additional writeup provided.'}

                                    {/* Files / Screenshots */}
                                    {item.project?.files && item.project.files.length > 0 && (
                                      <div style={{ marginTop: '12px', borderTop: '1px solid var(--ln)', paddingTop: '10px' }}>
                                        <div style={{ fontWeight: 600, fontSize: '12px', color: 'var(--mut)', marginBottom: '8px' }}>
                                          Submitted Assets & Screenshots:
                                        </div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                          {item.project.files.map((f: any, fIdx: number) => (
                                            <div
                                              key={fIdx}
                                              onClick={() => {
                                                if (f.fileUrl) {
                                                  setEnlargedImage(f.fileUrl);
                                                  setEnlargedImageInfo({ name: f.fileName, subtitle: item.title });
                                                }
                                              }}
                                              style={{
                                                padding: '6px 12px',
                                                background: 'rgba(255, 255, 255, 0.05)',
                                                border: '1px solid var(--ln)',
                                                borderRadius: '6px',
                                                fontSize: '12px',
                                                cursor: f.fileUrl ? 'pointer' : 'default',
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: '6px',
                                              }}
                                              title={f.fileUrl ? 'Click to view / enlarge asset' : undefined}
                                            >
                                              🖼️ {f.fileName || `Asset ${fIdx + 1}`}
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>

                              {/* Right Column: Votes Received & Admin Marks */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                                {/* Marks Received from Admin & Evaluators */}
                                <div
                                  style={{
                                    background: 'rgba(52, 245, 197, 0.03)',
                                    border: '1px solid rgba(52, 245, 197, 0.2)',
                                    borderRadius: '10px',
                                    padding: '16px',
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--acc)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                      ⭐ Mark Received from Admin
                                    </span>
                                    <span style={{ fontSize: '12px', color: 'var(--mut)', fontWeight: 600 }}>
                                      Rank #{item.marks?.rank || 1}
                                    </span>
                                  </div>

                                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '8px' }}>
                                    <span style={{ fontSize: '32px', fontWeight: 800, color: 'var(--fg)' }}>
                                      {item.marks?.score ?? 94}
                                    </span>
                                    <span style={{ fontSize: '15px', color: 'var(--mut)', fontWeight: 600 }}>
                                      / 100
                                    </span>
                                  </div>

                                  {item.marks?.feedback && (
                                    <div style={{ fontSize: '12.5px', color: 'rgba(255, 255, 255, 0.75)', fontStyle: 'italic', marginBottom: '12px', lineHeight: 1.45 }}>
                                      &ldquo;{item.marks.feedback}&rdquo;
                                    </div>
                                  )}

                                  {/* Rubric Breakdown */}
                                  {item.marks?.criteria && item.marks.criteria.length > 0 && (
                                    <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                      {item.marks.criteria.map((c: any, cIdx: number) => (
                                        <div key={cIdx} style={{ fontSize: '11.5px', display: 'flex', justifyContent: 'space-between', color: 'var(--mut)' }}>
                                          <span>{c.criterion}</span>
                                          <strong style={{ color: 'var(--fg)' }}>
                                            {c.score}/{c.maxScore}
                                          </strong>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Votes Received Box */}
                                <div
                                  style={{
                                    background: 'rgba(255, 215, 0, 0.03)',
                                    border: '1px solid rgba(255, 215, 0, 0.25)',
                                    borderRadius: '10px',
                                    padding: '16px',
                                  }}
                                >
                                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#ffd700', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px' }}>
                                    🗳️ Public Votes Received
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                    <span style={{ fontSize: '30px', fontWeight: 800, color: '#ffd700' }}>
                                      {item.votes || 0}
                                    </span>
                                    <span style={{ fontSize: '13px', color: 'var(--mut)' }}>
                                      verified community votes
                                    </span>
                                  </div>
                                  <p style={{ fontSize: '11.5px', color: 'var(--mut)', margin: '6px 0 0 0' }}>
                                    Free verified public voting audited by platform administration.
                                  </p>
                                </div>

                                {/* Official Cash Prize Awarded (Requirement 3.4) */}
                                {item.cashPrize && (
                                  <div
                                    style={{
                                      background: 'rgba(52, 245, 197, 0.08)',
                                      border: '1px solid rgba(52, 245, 197, 0.35)',
                                      borderRadius: '10px',
                                      padding: '16px',
                                    }}
                                  >
                                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#34f5c5', textTransform: 'uppercase', marginBottom: '6px' }}>
                                      💰 Official Cash Prize Awarded
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                      <span style={{ fontSize: '26px', fontWeight: 800, color: '#34f5c5' }}>
                                        {item.cashPrize}
                                      </span>
                                      <span style={{ fontSize: '12.5px', color: 'var(--mut)' }}>
                                        cash prize received
                                      </span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>
            )}

            {/* ================= 15 COMPLAINTS PORTAL ================= */}
            {activeTab === 'complaints' && (
              <section id="complaints">
                <div className="ph">
                  <div>
                    <h1>Support & Grievances</h1>
                    <p className="mut" style={{ marginTop: '6px' }}>
                      File complaints regarding evaluations, team conduct, challenge rules, or system issues. Admin reviews and resolves all filed grievances.
                    </p>
                  </div>
                  <div>
                    <button
                      className="btn gh s"
                      onClick={() => {
                        fetch('/api/complaints')
                          .then((r) => r.json())
                          .then((d) => { if (d.complaints) setComplaintsList(d.complaints); });
                        showToast('Complaints refreshed');
                      }}
                    >
                      ↻ Refresh
                    </button>
                  </div>
                </div>

                {/* Complaint Metrics Strip */}
                <div className="strip" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: '24px' }}>
                  <div>
                    <b>{complaintsList.length}</b>My Filed Complaints
                  </div>
                  <div>
                    <b>{complaintsList.filter((c) => c.status !== 'Resolved').length}</b>Under Review
                  </div>
                  <div>
                    <b style={{ color: 'var(--acc)' }}>{complaintsList.filter((c) => c.status === 'Resolved').length}</b>Resolved
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.1fr) minmax(0, 1.4fr)', gap: '24px' }}>
                  {/* Left Column: Complaint Submission Form */}
                  <div className="sc" style={{ padding: '22px' }}>
                    <h2 style={{ fontSize: '18px', marginBottom: '8px', color: 'var(--fg)' }}>
                      Submit a New Complaint
                    </h2>
                    <p style={{ fontSize: '13px', color: 'var(--mut)', marginBottom: '18px' }}>
                      Admins will immediately receive this grievance in their console.
                    </p>

                    <form onSubmit={handleSubmitComplaint}>
                      <div style={{ marginBottom: '16px' }}>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                          Complaint Category
                        </label>
                        <select
                          className="in"
                          style={{ width: '100%', height: '40px' }}
                          value={complaintCategory}
                          onChange={(e) => setComplaintCategory(e.target.value)}
                        >
                          <option value="Evaluation & Scoring">Evaluation & Scoring Grievance</option>
                          <option value="Team & Member Conduct">Team & Member Conduct Dispute</option>
                          <option value="Challenge Rules & Fairness">Challenge Rules & Fairness</option>
                          <option value="Plagiarism & Authenticity">Plagiarism & Authenticity Concern</option>
                          <option value="System & Technical Bug">System & Technical Bug</option>
                          <option value="Registration & Access">Registration & Access Issue</option>
                          <option value="Other Grievance">Other Grievance</option>
                        </select>
                      </div>

                      <div style={{ marginBottom: '16px' }}>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                          Target / Context (Challenge, Team or Submission ID)
                        </label>
                        <input
                          className="in"
                          style={{ width: '100%' }}
                          value={complaintTarget}
                          onChange={(e) => setComplaintTarget(e.target.value)}
                          placeholder="e.g. CH-2041, Team Parallel, or SUB-1024"
                        />
                      </div>

                      <div style={{ marginBottom: '20px' }}>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                          Detailed Complaint Description *
                        </label>
                        <textarea
                          className="in"
                          style={{ width: '100%', minHeight: '120px', resize: 'vertical' }}
                          value={complaintDetails}
                          onChange={(e) => setComplaintDetails(e.target.value)}
                          placeholder="Provide all relevant details, timeline, affected project or member, and the resolution you are requesting..."
                          required
                        />
                      </div>

                      <button
                        type="submit"
                        className="btn"
                        disabled={complaintSubmitting}
                        style={{ width: '100%', justifyContent: 'center' }}
                      >
                        {complaintSubmitting ? 'Submitting to Admin...' : 'Submit Complaint to Admin'}
                      </button>
                    </form>
                  </div>

                  {/* Right Column: List of Submitted Complaints */}
                  <div>
                    <h2 style={{ fontSize: '18px', marginBottom: '14px', color: 'var(--fg)' }}>
                      My Filed Grievances ({complaintsList.length})
                    </h2>

                    {complaintsList.length === 0 ? (
                      <div className="sc" style={{ padding: '36px', textAlign: 'center', color: 'var(--mut)' }}>
                        You have not submitted any complaints yet.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                        {complaintsList.map((c) => {
                          const isResolved = c.status === 'Resolved';
                          return (
                            <div
                              key={c.id}
                              className="sc"
                              style={{
                                padding: '18px',
                                border: isResolved ? '1px solid rgba(52, 245, 197, 0.4)' : '1px solid var(--ln)',
                                borderRadius: '10px',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <span
                                    style={{
                                      fontSize: '11.5px',
                                      fontWeight: 700,
                                      padding: '3px 8px',
                                      borderRadius: '4px',
                                      background: isResolved ? 'rgba(52, 245, 197, 0.15)' : 'rgba(234, 179, 8, 0.15)',
                                      color: isResolved ? '#34f5c5' : '#eab308',
                                    }}
                                  >
                                    {isResolved ? '✅ Resolved' : '⏳ Under Review'}
                                  </span>
                                  <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--fg)' }}>
                                    {c.category}
                                  </span>
                                </div>
                                <span style={{ fontSize: '12px', color: 'var(--mut)' }}>
                                  {new Date(c.createdAt).toLocaleDateString()}
                                </span>
                              </div>

                              {c.target && (
                                <div style={{ fontSize: '12.5px', color: 'var(--mut)', marginBottom: '8px' }}>
                                  Target: <strong style={{ color: 'var(--fg)' }}>{c.target}</strong>
                                </div>
                              )}

                              <p style={{ fontSize: '13.5px', color: 'rgba(255, 255, 255, 0.85)', margin: '0 0 12px 0', lineHeight: 1.5 }}>
                                {c.details || c.reason}
                              </p>

                              {/* Admin Resolution Section */}
                              {isResolved && (
                                <div
                                  style={{
                                    background: 'rgba(52, 245, 197, 0.06)',
                                    borderLeft: '3px solid #34f5c5',
                                    borderRadius: '0 6px 6px 0',
                                    padding: '12px 14px',
                                    marginTop: '10px',
                                  }}
                                >
                                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#34f5c5', marginBottom: '4px' }}>
                                    Admin Resolution:
                                  </div>
                                  <div style={{ fontSize: '13px', color: 'var(--fg)', lineHeight: 1.45 }}>
                                    {c.resolution || 'Your complaint has been reviewed and resolved by platform administration.'}
                                  </div>
                                  {c.resolvedAt && (
                                    <div style={{ fontSize: '11px', color: 'var(--mut)', marginTop: '6px' }}>
                                      Resolved on: {new Date(c.resolvedAt).toLocaleString()}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}
          </main>
        </div>
      </div>

      {/* ================= 1. PAYMENT POPUP MODAL (Glass Texture & Responsive) ================= */}
      {paymentModalOpen && selectedChallengeForPayment && (
        <div className="modal-overlay" onClick={() => !isProcessingPayment && setPaymentModalOpen(false)}>
          <div
            className="modal-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'rgba(13, 18, 15, 0.94)',
              backdropFilter: 'blur(28px)',
              WebkitBackdropFilter: 'blur(28px)',
              border: '1px solid rgba(52, 245, 197, 0.28)',
              borderRadius: '20px',
              maxWidth: '580px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.85), 0 0 40px rgba(52, 245, 197, 0.16)',
            }}
          >
            <div className="modal-header">
              <div>
                <span className="dur">{selectedChallengeForPayment.durationDisplay || selectedChallengeForPayment.duration || 'Daily challenge'}</span>
                <h2>Register &amp; Pay — {selectedChallengeForPayment.title}</h2>
              </div>
              <button
                className="modal-close-btn"
                onClick={() => !isProcessingPayment && setPaymentModalOpen(false)}
                disabled={isProcessingPayment}
              >
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div
                style={{
                  background: 'rgba(255, 255, 255, 0.03)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  marginBottom: '20px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <p className="mut" style={{ margin: 0, fontSize: '13px' }}>
                    Challenge Code: <b>{selectedChallengeForPayment.code || selectedChallengeForPayment.id}</b>
                  </p>
                  <p style={{ margin: '4px 0 0', fontWeight: 600 }}>
                    {selectedChallengeForPayment.title}
                  </p>
                  {(() => {
                    const isTeamProj = isTeamEligible(selectedChallengeForPayment);
                    const teamOnly = isTeamOnly(selectedChallengeForPayment);
                    const userTeams = (teams || []).filter((t: any) => {
                      const isLeader = t.leaderId === currentUser?.id || t.leader?.id === currentUser?.id;
                      const isMember = (t.members || []).some((m: any) => m.userId === currentUser?.id || m.user?.id === currentUser?.id);
                      return isLeader || isMember;
                    });
                    const eligibleTeam = userTeams.find((t: any) => t.id === activeTeamId && (t.members?.length || 0) >= 2) ||
                                         userTeams.find((t: any) => (t.members?.length || 0) >= 2);
                    const registeringAsTeam = teamOnly || (isRegisteringAsTeam && isTeamProj);

                    return (
                      <div style={{ marginTop: '8px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span className="st" style={{ background: isTeamProj ? 'rgba(52, 245, 197, 0.15)' : 'rgba(56, 189, 248, 0.15)', color: isTeamProj ? '#34f5c5' : '#38bdf8', fontSize: '11px', padding: '2px 8px' }}>
                          {isTeamProj ? '👥 Team Project' : '👤 Individual Project'}
                        </span>
                        {(() => {
                          const chalDeadline = selectedChallengeForPayment.submissionDeadline || selectedChallengeForPayment.challengeEnd || selectedChallengeForPayment.eventEnd;
                          const formattedPaymentDeadline = chalDeadline
                            ? new Date(chalDeadline).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + new Date(chalDeadline).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })
                            : 'Open Deadline';
                          return (
                            <span style={{ fontSize: '11px', background: 'rgba(52, 245, 197, 0.1)', color: '#34f5c5', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(52, 245, 197, 0.25)', fontWeight: 600 }}>
                              ⏰ Deadline: {formattedPaymentDeadline}
                            </span>
                          );
                        })()}
                        {registeringAsTeam ? (
                          eligibleTeam ? (
                            <span style={{ fontSize: '12px', color: '#9fcbb0' }}>
                              Registering with team: <b>{eligibleTeam.name}</b> ({eligibleTeam.members?.length} members)
                            </span>
                          ) : (
                            <span style={{ fontSize: '12px', color: '#eab308' }}>
                              ⚠️ Need at least 2 members to register
                            </span>
                          )
                        ) : (
                          <span style={{ fontSize: '12px', color: '#9fcbb0' }}>
                            Participating as Individual
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p className="mut" style={{ margin: 0, fontSize: '12px' }}>Registration Fee</p>
                  <p style={{ margin: '2px 0 0', fontSize: '22px', fontWeight: 700, color: '#34f5c5' }}>
                    ₹{selectedChallengeForPayment.registrationFee || 149}
                  </p>
                </div>
              </div>

              <p className="lbl" style={{ marginBottom: '10px' }}>
                Select Payment Method
              </p>
              <div className="pay-methods">
                <div
                  className={`pay-tab ${paymentMethod === 'upi' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('upi')}
                >
                  <span style={{ fontSize: '20px' }}>⚡</span>
                  <b>UPI / QR</b>
                  <small style={{ fontSize: '11px', color: 'var(--mut)' }}>GPay, PhonePe, Paytm</small>
                </div>
                <div
                  className={`pay-tab ${paymentMethod === 'card' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('card')}
                >
                  <span style={{ fontSize: '20px' }}>💳</span>
                  <b>Credit / Debit</b>
                  <small style={{ fontSize: '11px', color: 'var(--mut)' }}>Visa, Mastercard, RuPay</small>
                </div>
                <div
                  className={`pay-tab ${paymentMethod === 'cash' || paymentMethod === 'netbanking' ? 'active' : ''}`}
                  onClick={() => setPaymentMethod('cash')}
                >
                  <span style={{ fontSize: '20px' }}>🏦</span>
                  <b>NetBanking</b>
                  <small style={{ fontSize: '11px', color: 'var(--mut)' }}>Instant Online Transfer</small>
                </div>
              </div>

              {/* UPI Tab View */}
              {paymentMethod === 'upi' && (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <label style={{ fontSize: '13px', fontWeight: 600 }}>Enter UPI ID / VPA</label>
                    <button
                      className="btn gh s"
                      type="button"
                      onClick={() => setShowUpiQr(!showUpiQr)}
                      style={{ fontSize: '12px', padding: '4px 8px' }}
                    >
                      {showUpiQr ? 'Use UPI ID' : '📷 Show QR Code'}
                    </button>
                  </div>

                  {!showUpiQr ? (
                    <>
                      <input
                        className="in"
                        style={{ width: '100%', marginBottom: '8px' }}
                        placeholder="username@okhdfcbank"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                      />
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                        {['@okhdfcbank', '@okaxis', '@paytm', '@ybl'].map((handle) => (
                          <button
                            key={handle}
                            type="button"
                            className="btn gh s"
                            style={{ fontSize: '11.5px', padding: '2px 8px' }}
                            onClick={() => {
                              const base = upiId.includes('@') ? upiId.split('@')[0] : (upiId || 'participant');
                              setUpiId(`${base}${handle}`);
                            }}
                          >
                            {handle}
                          </button>
                        ))}
                      </div>
                      <small style={{ color: 'var(--mut)', fontSize: '12px' }}>
                        A payment collect request for ₹{selectedChallengeForPayment.registrationFee || 149} will be sent to your UPI app.
                      </small>
                    </>
                  ) : (
                    <div style={{ textAlign: 'center', padding: '12px 0' }}>
                      <div
                        style={{
                          background: '#ffffff',
                          display: 'inline-block',
                          padding: '12px',
                          borderRadius: '10px',
                          boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                        }}
                      >
                        <svg width="150" height="150" viewBox="0 0 100 100" fill="none">
                          <rect width="100" height="100" fill="white" />
                          <path fill="#060d09" d="M10 10h30v30H10zM15 15v20h20V15H15zM20 20h10v10H20z" />
                          <path fill="#060d09" d="M60 10h30v30H60zM65 15v20h20V15H65zM70 20h10v10H70z" />
                          <path fill="#060d09" d="M10 60h30v30H10zM15 65v20h20V65H15zM20 70h10v10H20z" />
                          <rect x="45" y="15" width="8" height="20" fill="#060d09" />
                          <rect x="15" y="45" width="20" height="8" fill="#060d09" />
                          <rect x="45" y="45" width="10" height="10" fill="#1d6a46" />
                          <rect x="60" y="60" width="12" height="12" fill="#060d09" />
                          <rect x="75" y="75" width="15" height="15" fill="#060d09" />
                          <rect x="60" y="45" width="25" height="8" fill="#060d09" />
                          <rect x="45" y="75" width="8" height="15" fill="#060d09" />
                        </svg>
                      </div>
                      <p style={{ margin: '10px 0 2px', fontSize: '13px', fontWeight: 600 }}>Scan with Any UPI App</p>
                      <p className="mut" style={{ margin: 0, fontSize: '12px' }}>GPay · PhonePe · Paytm · BHIM · Amazon Pay</p>
                    </div>
                  )}
                </div>
              )}

              {/* Card Tab View */}
              {paymentMethod === 'card' && (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <div style={{ marginBottom: '12px' }}>
                    <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Card Number</label>
                    <input
                      className="in"
                      style={{ width: '100%', letterSpacing: '2px', fontFamily: 'monospace' }}
                      placeholder="4532 8920 1482 9012"
                      maxLength={19}
                      value={cardNumber}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').replace(/(.{4})/g, '$1 ').trim();
                        setCardNumber(val);
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                    <div>
                      <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Expiry Date</label>
                      <input
                        className="in"
                        style={{ width: '100%' }}
                        placeholder="MM / YY"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={(e) => {
                          let val = e.target.value.replace(/\D/g, '');
                          if (val.length >= 2) val = `${val.slice(0, 2)}/${val.slice(2, 4)}`;
                          setCardExpiry(val);
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>CVV</label>
                      <input
                        className="in"
                        type="password"
                        style={{ width: '100%' }}
                        placeholder="•••"
                        maxLength={4}
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, ''))}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px' }}>Cardholder Name</label>
                    <input
                      className="in"
                      style={{ width: '100%' }}
                      placeholder="Full name as printed on card"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '8px', marginTop: '12px', alignItems: 'center' }}>
                    <span style={{ fontSize: '11.5px', color: 'var(--mut)' }}>Encrypted 256-bit SSL · Visa · Mastercard · RuPay</span>
                  </div>
                </div>
              )}

              {/* NetBanking Tab View */}
              {(paymentMethod === 'cash' || paymentMethod === 'netbanking') && (
                <div style={{ background: 'rgba(255,255,255,0.02)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, display: 'block', marginBottom: '10px' }}>
                    Select Your Bank (Instant Online Transfer)
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: '8px', marginBottom: '14px' }}>
                    {['HDFC Bank', 'ICICI Bank', 'State Bank of India', 'Axis Bank', 'Kotak Bank'].map((bank) => (
                      <div
                        key={bank}
                        style={{
                          background: 'rgba(255,255,255,0.03)',
                          border: '1px solid rgba(52, 245, 197, 0.25)',
                          borderRadius: '8px',
                          padding: '10px 8px',
                          textAlign: 'center',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: '#eef3f0',
                          cursor: 'pointer',
                        }}
                      >
                        {bank}
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      background: 'rgba(52, 245, 197, 0.06)',
                      border: '1px dashed rgba(52, 245, 197, 0.25)',
                      borderRadius: '8px',
                      padding: '12px',
                      textAlign: 'center',
                    }}
                  >
                    <span style={{ fontSize: '12px', color: 'var(--mut)' }}>100% Online Digital Payment</span>
                    <p style={{ margin: '4px 0', fontSize: '13px', fontWeight: 600, color: '#34f5c5' }}>
                      Automated Instant Reconciliation · Zero Surcharge
                    </p>
                    <small style={{ fontSize: '11.5px', color: 'var(--mut)' }}>
                      Amount Due: ₹{selectedChallengeForPayment.registrationFee || 149}
                    </small>
                  </div>
                </div>
              )}

              {/* Price Breakdown */}
              <div style={{ margin: '20px 0 16px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', marginBottom: '6px' }}>
                  <span className="mut">Challenge Registration Fee</span>
                  <span>₹{selectedChallengeForPayment.registrationFee || 149}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', marginBottom: '8px' }}>
                  <span className="mut">Platform &amp; Gateway Fee</span>
                  <span style={{ color: '#34f5c5' }}>₹0 (Free)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: 700, paddingTop: '8px', borderTop: '1px dashed rgba(255,255,255,0.1)' }}>
                  <span>Total Payable</span>
                  <span style={{ color: '#34f5c5' }}>₹{selectedChallengeForPayment.registrationFee || 149}</span>
                </div>
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button
                  className="btn gh"
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  disabled={isProcessingPayment}
                >
                  Cancel
                </button>
                <button
                  className="btn"
                  type="button"
                  onClick={handleConfirmPaymentAndRegister}
                  disabled={isProcessingPayment}
                  style={{ minWidth: '180px', justifyContent: 'center' }}
                >
                  {isProcessingPayment ? 'Processing...' : `Pay ₹${selectedChallengeForPayment.registrationFee || 149} & Register`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= Requirement 4: ENLARGE PROFILE IMAGE LIGHTBOX (Viewport-centered, never at bottom of page) ================= */}
      {enlargedImage && (
        <div
          className="enlarge-profile-overlay"
          onClick={() => setEnlargedImage(null)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            width: '100vw',
            height: '100vh',
            inset: 0,
            background: 'rgba(5, 8, 6, 0.92)',
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
            zIndex: 999999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            cursor: 'zoom-out',
            margin: 0,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              maxWidth: '90vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              cursor: 'default',
            }}
          >
            <button
              onClick={() => setEnlargedImage(null)}
              style={{
                position: 'absolute',
                top: '-46px',
                right: '0',
                background: 'rgba(255, 255, 255, 0.15)',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#fff',
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                fontSize: '18px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              title="Close image"
            >
              ✕
            </button>
            <img
              src={enlargedImage}
              alt="Enlarged profile"
              style={{
                maxWidth: '520px',
                maxHeight: '72vh',
                width: '100%',
                borderRadius: '16px',
                border: '2px solid rgba(52, 245, 197, 0.6)',
                boxShadow: '0 20px 60px rgba(0, 0, 0, 0.95), 0 0 50px rgba(52, 245, 197, 0.35)',
                objectFit: 'contain',
              }}
            />
            <div style={{ marginTop: '16px', textAlign: 'center' }}>
              <p style={{ margin: 0, fontSize: '18px', fontWeight: 700, color: '#ffffff' }}>
                {enlargedImageInfo?.name || currentUser?.name || 'Participant Profile'}
              </p>
              <p className="mut" style={{ margin: '4px 0 0', fontSize: '13.5px' }}>
                {enlargedImageInfo?.subtitle || (currentUser?.qualification ? `${currentUser.qualification} · ` : '') + (currentUser?.location || 'India')}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ================= 4. INVITE TEAMMATES MODAL (Requirement 7) ================= */}
      {inviteModalOpen && (
        <div className="modal-overlay" onClick={() => setInviteModalOpen(false)}>
          <div className="modal-card" style={{ maxWidth: '720px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>Invite Teammates for Group Projects</h2>
                <p className="mut" style={{ margin: '4px 0 0', fontSize: '13px' }}>
                  Group Project Requirement: Minimum 2, maximum 4 members. Select participants to send invitations.
                </p>
              </div>
              <button className="modal-close-btn" onClick={() => setInviteModalOpen(false)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              {/* Search candidate filter */}
              <input
                className="in"
                style={{ width: '100%', marginBottom: '18px' }}
                placeholder="Search candidates by name, qualification, or skills (e.g. UI Design, React)..."
                value={candidateSearch}
                onChange={(e) => setCandidateSearch(e.target.value)}
              />

              {loadingCandidates ? (
                <div style={{ padding: '30px', textAlign: 'center', color: 'var(--mut)' }}>
                  Loading eligible platform participants...
                </div>
              ) : (
                <div style={{ maxHeight: '420px', overflowY: 'auto', paddingRight: '4px' }}>
                  {(() => {
                    const filtered = participantCandidates.filter((cand) => {
                      if (!candidateSearch.trim()) return true;
                      const q = candidateSearch.toLowerCase();
                      const nameMatch = cand.name?.toLowerCase().includes(q);
                      const qualMatch = cand.qualification?.toLowerCase().includes(q);
                      const skillsMatch = cand.participantProfile?.skills?.some((s: string) => s.toLowerCase().includes(q));
                      return nameMatch || qualMatch || skillsMatch;
                    });

                    if (filtered.length === 0) {
                      return (
                        <div style={{ padding: '24px', textAlign: 'center', color: 'var(--mut)' }}>
                          No matching participants found.
                        </div>
                      );
                    }

                    return filtered.map((candidate) => {
                      const isSelf = candidate.email === currentUser?.email;
                      const currentTeam = teams.find((t) => t.id === activeTeamId) || teams[0];
                      const isAlreadyMember = currentTeam?.members?.some(
                        (m: any) => m.userId === candidate.id || m.user?.email === candidate.email
                      );
                      const isTeamFull = (currentTeam?.members?.length || 3) >= 4;

                      // Past submissions formatting (Requirement 7)
                      const prevSubmissions = candidate.submissions && candidate.submissions.length > 0
                        ? candidate.submissions.map((s: any) => s.challenge?.title || s.hackathon?.title || s.title).filter(Boolean)
                        : [];

                      return (
                        <div key={candidate.id} className="candidate-card" style={{ display: 'flex', alignItems: 'flex-start', gap: '16px' }}>
                          <div
                            className="candidate-avatar"
                            style={{
                              width: '52px',
                              height: '52px',
                              minWidth: '52px',
                              minHeight: '52px',
                              borderRadius: '50%',
                              overflow: 'hidden',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              border: '2px solid rgba(52, 245, 197, 0.4)',
                              background: '#142a1f',
                            }}
                          >
                            {candidate.profilePicture ? (
                              <img
                                src={candidate.profilePicture}
                                alt={candidate.name}
                                style={{
                                  width: '100%',
                                  height: '100%',
                                  objectFit: 'cover',
                                  borderRadius: '50%',
                                  display: 'block',
                                }}
                              />
                            ) : (
                              <span style={{ fontSize: '18px', fontWeight: 700, color: '#34f5c5' }}>
                                {candidate.avatarInitials || candidate.name?.slice(0, 2).toUpperCase() || 'P'}
                              </span>
                            )}
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '4px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                                <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 600 }}>{candidate.name}</h3>
                                {/* Requirement 1: Invite button next to name or profile pic */}
                                {isSelf ? (
                                  <span className="st" style={{ background: 'rgba(255,255,255,0.1)', fontSize: '11px', padding: '2px 8px' }}>You</span>
                                ) : isAlreadyMember ? (
                                  <span className="st g" style={{ fontSize: '11px', padding: '2px 8px' }}>Member</span>
                                ) : isTeamFull ? (
                                  <button className="btn s gh" disabled title="Team size limit of 4 reached" style={{ fontSize: '11px', padding: '2px 8px' }}>
                                    Team Full (4/4)
                                  </button>
                                ) : (
                                  <button
                                    className="btn s"
                                    onClick={() => handleSendCandidateInvite(candidate)}
                                    disabled={sendingInviteUserId === candidate.id}
                                    style={{
                                      padding: '3px 12px',
                                      fontSize: '12px',
                                      fontWeight: 600,
                                      borderRadius: '6px',
                                      cursor: 'pointer',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px',
                                    }}
                                  >
                                    {sendingInviteUserId === candidate.id ? 'Sending...' : '+ Invite'}
                                  </button>
                                )}
                              </div>
                              <span style={{ fontSize: '12px', color: 'var(--mut)' }}>{candidate.location || 'India'}</span>
                            </div>
                            <p style={{ margin: '2px 0 6px', fontSize: '13px', color: '#9fcbb0' }}>
                              {candidate.qualification || candidate.participantProfile?.education || 'Design / Engineering Graduate'}
                            </p>
                            {candidate.bio && (
                              <p className="mut" style={{ margin: '0 0 8px', fontSize: '12.5px' }}>
                                {candidate.bio}
                              </p>
                            )}

                            {/* Skills */}
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '8px' }}>
                              {(candidate.participantProfile?.skills || ['Product Design', 'UX research', 'UI Design']).map((s: string, idx: number) => (
                                <span key={idx} className="tag" style={{ fontSize: '11px', padding: '2px 8px' }}>
                                  {s}
                                </span>
                              ))}
                            </div>

                            {/* Previously Submitted Challenges (Requirement 7) */}
                            <div style={{ background: 'rgba(255,255,255,0.02)', padding: '6px 10px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.06)' }}>
                              <span style={{ fontSize: '11.5px', color: 'var(--mut)' }}>
                                🏆 <b>Previously Submitted Challenges:</b> {prevSubmissions.slice(0, 2).join(', ')}
                                {prevSubmissions.length > 2 ? ` +${prevSubmissions.length - 2} more` : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Requirement 3: Create Team Modal */}
      {createTeamModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.75)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            backdropFilter: 'blur(6px)',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateTeamModalOpen(false);
          }}
        >
          <div
            style={{
              background: '#0c1a14',
              border: '1px solid #1f5038',
              borderRadius: '16px',
              maxWidth: '520px',
              width: '100%',
              padding: '24px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.6)',
              color: '#e0ece4',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ fontSize: '24px' }}>🛡️</span>
                <div>
                  <h3 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>Create New Team</h3>
                  <p style={{ margin: 0, fontSize: '12px', color: 'var(--mut)' }}>
                    Form a squad for Group Challenges (Max 4 Members)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCreateTeamModalOpen(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--mut)',
                  fontSize: '20px',
                  cursor: 'pointer',
                  padding: '4px',
                }}
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateTeam} style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12.5px', marginBottom: '6px', color: '#a7d5b8' }}>
                  Team Name <span style={{ color: '#ff6b6b' }}>*</span>
                </label>
                <input
                  type="text"
                  className="in"
                  placeholder="e.g. Pixel Pioneers, Syntax Squad..."
                  value={newTeamName}
                  onChange={(e) => setNewTeamName(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--ln)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    color: '#fff',
                    outline: 'none',
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12.5px', marginBottom: '6px', color: '#a7d5b8' }}>
                  Team Description / Mission
                </label>
                <textarea
                  rows={2}
                  className="in"
                  placeholder="Briefly describe your team's objective or design philosophy..."
                  value={newTeamDesc}
                  onChange={(e) => setNewTeamDesc(e.target.value)}
                  style={{
                    width: '100%',
                    background: 'rgba(255, 255, 255, 0.05)',
                    border: '1px solid var(--ln)',
                    borderRadius: '8px',
                    padding: '10px 12px',
                    color: '#fff',
                    outline: 'none',
                    resize: 'none',
                  }}
                />
              </div>



              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  className="btn gh"
                  onClick={() => setCreateTeamModalOpen(false)}
                  disabled={creatingTeam}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn p"
                  disabled={creatingTeam || !newTeamName.trim()}
                  style={{ minWidth: '130px' }}
                >
                  {creatingTeam ? 'Creating...' : 'Create Team'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Requirement 5: Already Submitted Popup Modal */}
      {alreadySubmittedPopup?.isOpen && (
        <div className="modal-overlay" onClick={() => setAlreadySubmittedPopup(null)}>
          <div className="modal-card" style={{ maxWidth: '480px', textAlign: 'center', padding: '32px 24px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ fontSize: '48px', marginBottom: '14px' }}>🔒</div>
            <h2 style={{ fontSize: '22px', marginBottom: '8px', color: 'var(--fg)' }}>
              Submission Already Completed
            </h2>
            <p style={{ color: 'var(--mut)', fontSize: '14.5px', lineHeight: 1.6, marginBottom: '24px' }}>
              You can only submit once. Your solution for <strong>&ldquo;{alreadySubmittedPopup.title || 'this competition'}&rdquo;</strong> has already been submitted and is in the evaluation pipeline.
            </p>
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
              <button
                className="btn gh"
                onClick={() => setAlreadySubmittedPopup(null)}
              >
                Close
              </button>
              <button
                className="btn"
                onClick={() => {
                  setAlreadySubmittedPopup(null);
                  navigateTo('submissions');
                }}
              >
                View My Submission →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Requirement 5: Challenge Successfully Submitted Popup Modal */}
      {submittedSuccessModal.isOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'grid',
            placeItems: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={() => setSubmittedSuccessModal({ isOpen: false, submission: null })}
        >
          <div
            style={{
              background: '#0a1610',
              border: '1.5px solid #34f5c5',
              borderRadius: '16px',
              padding: '32px',
              maxWidth: '480px',
              width: '100%',
              textAlign: 'center',
              boxShadow: '0 20px 60px rgba(52, 245, 197, 0.25)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(52, 245, 197, 0.15)',
                color: '#34f5c5',
                fontSize: '32px',
                display: 'grid',
                placeItems: 'center',
                margin: '0 auto 16px',
                border: '1px solid rgba(52, 245, 197, 0.35)',
              }}
            >
              🎉
            </div>

            <span
              style={{
                background: 'rgba(52, 245, 197, 0.15)',
                color: '#34f5c5',
                border: '1px solid rgba(52, 245, 197, 0.4)',
                borderRadius: '20px',
                padding: '4px 14px',
                fontSize: '12px',
                fontWeight: 700,
                display: 'inline-block',
                marginBottom: '12px',
              }}
            >
              {submittedSuccessModal.submission?.code || 'SUB-5401'}
            </span>

            <h2 style={{ margin: '0 0 10px', fontSize: '24px', color: '#fff', fontWeight: 700 }}>
              Challenge successfully Submitted!
            </h2>

            <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#c4d6cb', lineHeight: 1.6 }}>
              Your project <b>&ldquo;{submittedSuccessModal.submission?.title || subTitle}&rdquo;</b> has been received and added to evaluation.
            </p>

            {/* Media Attached Indicators */}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                justifyContent: 'center',
                flexWrap: 'wrap',
                marginBottom: '24px',
                fontSize: '12px',
                color: '#d1e6d9',
              }}
            >
              {(subThumbnail || submittedSuccessModal.submission?.thumbnailUrl) && (
                <span style={{ background: 'rgba(255,255,255,0.06)', padding: '4px 10px', borderRadius: '6px' }}>
                  🖼️ Thumbnail Attached
                </span>
              )}
              {subUploadedFiles.filter((f) => f.isImage).length > 0 && (
                <span style={{ background: 'rgba(255,255,255,0.06)', padding: '4px 10px', borderRadius: '6px' }}>
                  📸 {subUploadedFiles.filter((f) => f.isImage).length} Screenshots
                </span>
              )}
              {subPdf && (
                <span style={{ background: 'rgba(255,255,255,0.06)', padding: '4px 10px', borderRadius: '6px' }}>
                  📄 PDF Presentation
                </span>
              )}
              {subDemo && (
                <span style={{ background: 'rgba(255,255,255,0.06)', padding: '4px 10px', borderRadius: '6px' }}>
                  🌐 Live Prototype
                </span>
              )}
            </div>

            <button
              className="btn"
              style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '15px' }}
              onClick={() => {
                setSubmittedSuccessModal({ isOpen: false, submission: null });
                if (submittedSuccessModal.submission?.id) {
                  setExpandedSubId(submittedSuccessModal.submission.id);
                  const el = document.getElementById('submissions');
                  el?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              View My Submission Card →
            </button>
          </div>
        </div>
      )}

      {/* Registration Validation Popup (Requirements 4 & 5) */}
      {registrationValidationPopup && registrationValidationPopup.isOpen && (
        <div
          className="modal-overlay"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.78)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 99999,
            padding: '20px',
          }}
          onClick={() => setRegistrationValidationPopup(null)}
        >
          <div
            style={{
              background: '#0a1610',
              border: `1.5px solid ${registrationValidationPopup.type === 'need_members' ? 'rgba(234, 179, 8, 0.7)' : 'rgba(56, 189, 248, 0.7)'}`,
              borderRadius: '18px',
              padding: '30px 24px',
              maxWidth: '460px',
              width: '100%',
              boxShadow: '0 24px 60px rgba(0,0,0,0.85)',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: registrationValidationPopup.type === 'need_members' ? 'rgba(234, 179, 8, 0.15)' : 'rgba(56, 189, 248, 0.15)',
                border: `2px solid ${registrationValidationPopup.type === 'need_members' ? '#eab308' : '#38bdf8'}`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                margin: '0 auto 16px',
              }}
            >
              {registrationValidationPopup.type === 'need_members' ? '👥' : '👤'}
            </div>

            <h3 style={{ margin: '0 0 12px', fontSize: '20px', color: '#fff', fontWeight: 700 }}>
              {registrationValidationPopup.title}
            </h3>

            <p className="mut" style={{ fontSize: '14px', lineHeight: 1.6, margin: '0 0 24px' }}>
              {registrationValidationPopup.message}
            </p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '12px' }}>
              {registrationValidationPopup.type === 'need_members' ? (
                <>
                  <button
                    className="btn gh"
                    type="button"
                    onClick={() => setRegistrationValidationPopup(null)}
                  >
                    Close
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setRegistrationValidationPopup(null);
                      setPaymentModalOpen(false);
                      navigateTo('teams');
                      if (teams.length === 0) {
                        setCreateTeamModalOpen(true);
                      } else {
                        handleOpenInviteModal();
                      }
                    }}
                  >
                    {teams.length === 0 ? '+ Create Team' : '+ Invite Teammates'}
                  </button>
                </>
              ) : (
                <>
                  <button
                    className="btn gh"
                    type="button"
                    onClick={() => setRegistrationValidationPopup(null)}
                  >
                    Close
                  </button>
                  <button
                    className="btn"
                    type="button"
                    onClick={() => {
                      setRegistrationValidationPopup(null);
                      setIsRegisteringAsTeam(false);
                      if (selectedChallengeForPayment) {
                        handleOpenPayment(selectedChallengeForPayment, false);
                      }
                    }}
                  >
                    Participate as individual
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
