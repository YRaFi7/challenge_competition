'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function PublicWebsitePage() {
  const router = useRouter();
  const [activeHash, setActiveHash] = useState('home');
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Data from backend
  const [challenges, setChallenges] = useState<any[]>([]);
  const [hackathons, setHackathons] = useState<any[]>([]);
  const [votingCategories, setVotingCategories] = useState<any[]>([]);
  const [winners, setWinners] = useState<any[]>([]);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDuration, setSelectedDuration] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [selectedParticipation, setSelectedParticipation] = useState('Any participation');

  // Selected Challenge for Public Exploration (No registration)
  const [selectedChallenge, setSelectedChallenge] = useState<any>(null);

  // Hackathons filter state (All, Online, Upcoming, Live, Completed)
  const [selectedHackathonFilter, setSelectedHackathonFilter] = useState('All');
  const [selectedHackathonForDetails, setSelectedHackathonForDetails] = useState<any>(null);

  // Public Voting 6-step workflow state:
  // 1: Pick a category, 2: Browse nominees, 3: View the work, 4: Vote, 5: Verify, 6: Confirmed
  const [selectedVotingCategoryId, setSelectedVotingCategoryId] = useState('cat-pc-ui');
  const [votingActiveStep, setVotingActiveStep] = useState<number>(2);

  // Voting Modal State
  const [votingModalOpen, setVotingModalOpen] = useState(false);
  const [voteStep, setVoteStep] = useState<'s0' | 's1' | 's2' | 's3' | 's4' | 's5'>('s1');
  const [voterEmail, setVoterEmail] = useState('');
  const [votingEmailError, setVotingEmailError] = useState('');
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; name: string; role: string } | null>(null);
  const [userVotes, setUserVotes] = useState<Array<{ id: string; categoryId: string | null; nominationId: string }>>([]);
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  // Requirement 4, 5, 6: Voting Confirmation & Already Voted States
  const [elaboratedNomineeModal, setElaboratedNomineeModal] = useState<any | null>(null);
  const [voteConfirmModalOpen, setVoteConfirmModalOpen] = useState(false);
  const [nomineeToVote, setNomineeToVote] = useState<any | null>(null);
  const [alreadyVotedModalOpen, setAlreadyVotedModalOpen] = useState(false);
  const [alreadyVotedCategoryName, setAlreadyVotedCategoryName] = useState('');
  const [votingToast, setVotingToast] = useState('');

  // Requirement: Complaints and Finalists/Winners showcase
  const [allWinnersData, setAllWinnersData] = useState<any[]>([]);
  const [publicWinnersTab, setPublicWinnersTab] = useState<'All' | 'Individual' | 'Group'>('All');
  const [publicWinnersStatus, setPublicWinnersStatus] = useState<'All' | 'Winners' | 'Finalists'>('All');
  const [publicComplaints, setPublicComplaints] = useState<any[]>([]);
  const [complaintEmail, setComplaintEmail] = useState('');
  const [complaintName, setComplaintName] = useState('');
  const [complaintCategory, setComplaintCategory] = useState('Evaluation & Public Voting');
  const [complaintTarget, setComplaintTarget] = useState('');
  const [complaintDetails, setComplaintDetails] = useState('');
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);
  const [complaintSuccessMsg, setComplaintSuccessMsg] = useState('');

  // Requirement 6 & 7: Sign out button for Public -> redirects to welcome page guest page ('/')
  const handleSignOut = async () => {
    try {
      await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'logout' }),
      });
      setCurrentUser(null);
      router.push('/');
      router.refresh();
    } catch {
      router.push('/');
    }
  };

  // How it works scroll-stacking card animation (exact physics & logic from https://uiux-hackathon.tutedude.com/)
  const [activeProcessStep, setActiveProcessStep] = useState(0);
  const processStackRef = useRef<HTMLDivElement | null>(null);
  const processIntroRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const stackEl = processStackRef.current;
    const introEl = processIntroRef.current;
    if (!stackEl) return;

    const cards = Array.from(stackEl.querySelectorAll<HTMLElement>('.tute-step-card'));
    if (!cards.length) return;

    const centerStacks = () => {
      const vh = window.innerHeight;
      const isMobile = window.innerWidth <= 960;
      if (isMobile) {
        stackEl.style.removeProperty('--stack-top');
        cards.forEach((card, i) => card.style.setProperty('--i', String(i)));
        if (introEl) introEl.style.top = '';
        return;
      }
      const gap = 16;
      const h = cards[0].offsetHeight + (cards.length - 1) * gap;
      let top = Math.round(vh / 2 - h / 2);
      top = Math.max(top, 84);
      stackEl.style.setProperty('--stack-top', `${top}px`);
      stackEl.style.setProperty('--stack-gap', `${gap}px`);
      cards.forEach((card, i) => card.style.setProperty('--i', String(i)));

      if (introEl) {
        introEl.style.top = `${Math.max(80, Math.round(vh / 2 - introEl.offsetHeight / 2))}px`;
      }
    };

    const updateStack = () => {
      const vh = window.innerHeight;
      const isMobile = window.innerWidth <= 960;
      if (isMobile) {
        cards.forEach((card) => {
          card.style.opacity = '';
          card.style.removeProperty('--s');
          card.style.removeProperty('--co');
          card.style.removeProperty('--ty');
        });
        return;
      }

      const n = cards.length;
      if (!n) return;
      const stackTop = parseFloat(getComputedStyle(cards[0]).top) || 84;
      const gap = 16;
      const depth = new Array(n).fill(0);
      const rawTop = (card: HTMLElement) =>
        card.getBoundingClientRect().top - (parseFloat(card.style.getPropertyValue('--ty')) || 0);

      for (let i = n - 2; i >= 0; i--) {
        const curTop = rawTop(cards[i]);
        const curH = cards[i].offsetHeight;
        const nextTop = rawTop(cards[i + 1]);
        const covered = Math.min(Math.max((curTop + curH - nextTop) / curH, 0), 1);
        depth[i] = covered + depth[i + 1] * covered;
      }

      cards.forEach((card, i) => {
        const d = Math.min(depth[i], 4);
        let scale = 1 - d * 0.035;
        let opacity = 1 - d * 0.14;

        const prevTy = parseFloat(card.style.getPropertyValue('--ty')) || 0;
        const top = card.getBoundingClientRect().top - prevTy;
        const slot = stackTop + i * gap;
        let ty = 0;
        if (top > slot + 1) {
          const dist = top - slot;
          const travel = Math.min(dist, vh * 0.6);
          ty = travel * 1.6;
          const p = Math.min(Math.max(1 - dist / (vh * 0.6), 0), 1);
          scale = 0.94 + 0.06 * p;
          opacity = 0.55 + 0.45 * p;
        }
        card.style.setProperty('--ty', `${ty.toFixed(1)}px`);
        card.style.setProperty('--s', scale.toFixed(4));
        card.style.setProperty('--co', opacity.toFixed(3));
      });

      let active = 0;
      const stickyTop = parseFloat(getComputedStyle(cards[0]).top) || 0;
      cards.forEach((card, i) => {
        const rt = card.getBoundingClientRect().top - (parseFloat(card.style.getPropertyValue('--ty')) || 0);
        if (rt <= stickyTop + i * 16 + 32) active = i;
      });
      setActiveProcessStep(active);
    };

    let ticking = false;
    const onScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          updateStack();
          ticking = false;
        });
        ticking = true;
      }
    };

    const relayout = () => {
      centerStacks();
      updateStack();
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', relayout);
    relayout();

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', relayout);
    };
  }, [activeHash]);

  const scrollToProcessStep = (idx: number) => {
    const stackEl = processStackRef.current;
    if (!stackEl) return;
    const cards = Array.from(stackEl.querySelectorAll<HTMLElement>('.tute-step-card'));
    if (!cards[idx]) return;
    const card = cards[idx];
    const rect = card.getBoundingClientRect();
    const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
    const stackTop = parseFloat(getComputedStyle(card).top) || 84;
    const targetY = scrollTop + rect.top - stackTop;
    window.scrollTo({ top: targetY, behavior: 'smooth' });
  };
  const [selectedNominee, setSelectedNominee] = useState<any>(null);
  const [votingLoading, setVotingLoading] = useState(false);

  // Sync hash routing
  useEffect(() => {
    const handleHash = () => {
      const hash = window.location.hash.replace('#', '') || 'home';
      setActiveHash(hash);
      window.scrollTo(0, 0);
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Fetch live database records
  useEffect(() => {
    const fetchPublicData = () => {
      fetch('/api/challenges')
        .then((res) => res.json())
        .then((data) => {
          if (data.challenges) {
            const valid = data.challenges.filter((c: any) => c.status !== 'ARCHIVED' && c.isPublished !== false);
            setChallenges(valid);
            setSelectedChallenge((prev: any) => {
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
            setSelectedChallenge((prev: any) => {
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

      fetch('/api/voting')
        .then((res) => res.json())
        .then((data) => {
          if (data.categories && data.categories.length > 0) {
            setVotingCategories(data.categories);
            setSelectedVotingCategoryId((prevId) => {
              const existingCat = data.categories.find((c: any) => c.id === prevId);
              if (existingCat && existingCat.nominations?.length > 0) return prevId;
              const defaultCat = data.categories.find((c: any) => c.nominations?.length > 0) || data.categories[0];
              return defaultCat ? defaultCat.id : prevId;
            });
          }
          if (data.winners) setWinners(data.winners);
          if (data.currentUser) {
            setCurrentUser(data.currentUser);
            setVoterEmail(data.currentUser.email);
            setComplaintEmail(data.currentUser.email);
            setComplaintName(data.currentUser.name);
          }
          if (data.userVotes) setUserVotes(data.userVotes);
        })
        .catch(() => {});

      fetch('/api/winners')
        .then((res) => res.json())
        .then((data) => {
          if (data.all) setAllWinnersData(data.all);
        })
        .catch(() => {});

      fetch('/api/complaints')
        .then((res) => res.json())
        .then((data) => {
          if (data.complaints) setPublicComplaints(data.complaints);
        })
        .catch(() => {});
    };

    fetchPublicData();
    const interval = setInterval(fetchPublicData, 5000);
    return () => clearInterval(interval);
  }, []);

  const navigateTo = (hash: string) => {
    window.location.hash = hash;
    setActiveHash(hash);
    setDrawerOpen(false);
  };

  const handlePublicSubmitComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintDetails.trim()) {
      alert('Please describe your complaint or inquiry in detail.');
      return;
    }
    const targetEmail = complaintEmail || currentUser?.email;
    if (!targetEmail || !targetEmail.includes('@')) {
      alert('Please enter a valid email address so we can reply and notify you.');
      return;
    }

    setComplaintSubmitting(true);
    setComplaintSuccessMsg('');
    try {
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          category: complaintCategory,
          target: complaintTarget.trim() || 'Public Feedback',
          details: complaintDetails.trim(),
          email: targetEmail.trim(),
          name: complaintName.trim() || currentUser?.name || 'Public User',
        }),
      });
      const data = await res.json();
      if (res.ok && data.complaint) {
        setComplaintSuccessMsg('Complaint submitted successfully. Platform administrators have received your report.');
        setComplaintDetails('');
        setComplaintTarget('');
        // Fetch refreshed list
        fetch(`/api/complaints?email=${encodeURIComponent(targetEmail.trim())}`)
          .then((r) => r.json())
          .then((d) => {
            if (d.complaints) setPublicComplaints(d.complaints);
          });
      } else {
        alert(data.error || 'Failed to submit complaint.');
      }
    } catch {
      alert('An error occurred while submitting complaint.');
    } finally {
      setComplaintSubmitting(false);
    }
  };

  const refreshPublicVotingState = () => {
    fetch('/api/voting')
      .then((res) => res.json())
      .then((data) => {
        if (data.categories && data.categories.length > 0) setVotingCategories(data.categories);
        if (data.winners) setWinners(data.winners);
        if (data.userVotes) setUserVotes(data.userVotes);
      })
      .catch(() => {});
    fetch('/api/winners')
      .then((res) => res.json())
      .then((data) => {
        if (data.all) setAllWinnersData(data.all);
      })
      .catch(() => {});
  };

  const handleSendCode = async () => {
    setVotingEmailError('');
    const targetNom = nomineeToVote || selectedNominee;
    if (!targetNom?.id) {
      setVotingEmailError('No finalist selected. Please choose a finalist and try again.');
      return;
    }
    if (!voterEmail || !voterEmail.includes('@')) {
      setVotingEmailError('Please enter a valid email address.');
      return;
    }
    setVotingLoading(true);
    try {
      const res = await fetch('/api/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_code',
          email: voterEmail,
          nominationId: targetNom.id,
          categoryId: targetNom.categoryId || selectedVotingCategoryId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.requireAuth) {
          setVoteStep('s0');
        } else if (data.alreadyVoted) {
          setVoteStep('s5');
        } else {
          setVotingEmailError(data.error || 'Invalid Email Address. Please enter the email address you used during registration.');
        }
      } else {
        setVoteStep('s2');
        setVotingActiveStep(5); // Step 5: Verify
      }
    } catch {
      setVotingEmailError('An unexpected error occurred. Please try again.');
    } finally {
      setVotingLoading(false);
    }
  };

  const handleVerifyVote = async () => {
    const targetNom = nomineeToVote || selectedNominee;
    if (!targetNom?.id) {
      setVoteStep('s4');
      return;
    }
    setVotingLoading(true);
    try {
      const fullCode = otpCode.join('');
      const res = await fetch('/api/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify_and_vote',
          email: voterEmail,
          code: fullCode,
          nominationId: targetNom.id,
          categoryId: targetNom.categoryId || selectedVotingCategoryId,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setVotingModalOpen(false);
        const recordedNom = targetNom?.name || 'your chosen finalist';
        setVotingToast(`Your vote for ${recordedNom} has been recorded!`);
        setTimeout(() => setVotingToast(''), 5000);
        if (data.vote) {
          setUserVotes((prev) => [...prev, data.vote]);
        }
        refreshPublicVotingState();
      } else if (data.alreadyVoted) {
        setVotingModalOpen(false);
        setAlreadyVotedCategoryName(targetNom?.category || 'this category');
        setAlreadyVotedModalOpen(true);
      } else {
        setVoteStep('s4');
      }
    } catch {
      setVoteStep('s4');
    } finally {
      setVotingLoading(false);
    }
  };

  const handleInitiateVote = (nom: any, catId?: string, catName?: string) => {
    if (!currentUser) {
      setVoteStep('s0');
      setVotingModalOpen(true);
      return;
    }
    const targetCatId = catId || nom?.categoryId || selectedVotingCategoryId;
    const hasVotedInTargetCat = userVotes.some(
      (v) => (targetCatId && v.categoryId === targetCatId) || v.nominationId === nom.id
    );
    if (hasVotedInTargetCat) {
      setAlreadyVotedCategoryName(catName || nom?.category || 'this category');
      setAlreadyVotedModalOpen(true);
      return;
    }
    const resolvedTarget = {
      ...nom,
      categoryId: targetCatId,
      category: catName || nom?.category,
    };
    setSelectedNominee(resolvedTarget);
    setNomineeToVote(resolvedTarget);
    setVoteConfirmModalOpen(true);
  };

  const handleConfirmVote = async () => {
    if (!nomineeToVote?.id) return;
    setVotingLoading(true);
    try {
      const targetCatId = nomineeToVote.categoryId || selectedVotingCategoryId;
      const res = await fetch('/api/voting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'cast_vote',
          email: currentUser?.email || voterEmail,
          nominationId: nomineeToVote.id,
          categoryId: targetCatId,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.vote) {
        setUserVotes((prev) => [...prev, data.vote]);
        setVoteConfirmModalOpen(false);
        setVotingToast(`Your vote for ${nomineeToVote.name} has been recorded!`);
        setTimeout(() => setVotingToast(''), 5000);
        refreshPublicVotingState();
      } else if (data.alreadyVoted) {
        setVoteConfirmModalOpen(false);
        setAlreadyVotedCategoryName(nomineeToVote.category || 'this category');
        setAlreadyVotedModalOpen(true);
      } else {
        alert(data.error || 'Failed to submit vote.');
      }
    } catch {
      alert('An error occurred while submitting your vote.');
    } finally {
      setVotingLoading(false);
    }
  };

  const openVoteModal = (nominee?: any) => {
    if (nominee) handleInitiateVote(nominee);
  };

  return (
    <div className="public-wrap">
      <style jsx global>{`
        .public-wrap {
          --ink: #eef3f0;
          --mut: #8b9890;
          --ln: rgba(255, 255, 255, 0.09);
          --g: #1d6a46;
          --g2: #26835a;
          --sg: #9fcbb0;
          --gl: rgba(255, 255, 255, 0.04);
          color-scheme: dark;
          box-sizing: border-box;
          font: 400 15px/1.6 Inter, system-ui, sans-serif;
          color: var(--ink);
          background: #050806;
          min-height: 100vh;
        }

        .public-wrap::before {
          content: '';
          position: fixed;
          inset: 0;
          z-index: -1;
          background: radial-gradient(900px 560px at 100% 0, rgba(20, 90, 60, 0.3), transparent 70%),
            radial-gradient(800px 560px at 0 100%, rgba(12, 70, 46, 0.32), transparent 70%), #050806;
        }

        .public-wrap a {
          color: inherit;
          text-decoration: none;
        }

        .public-wrap button,
        .public-wrap input,
        .public-wrap select {
          font: inherit;
          color: inherit;
        }

        .public-wrap h1 {
          font-size: clamp(34px, 5vw, 58px);
          font-weight: 600;
          letter-spacing: -0.025em;
          line-height: 1.08;
        }

        .public-wrap h2 {
          font-size: clamp(24px, 3vw, 34px);
          font-weight: 600;
          letter-spacing: -0.02em;
          line-height: 1.15;
        }

        .public-wrap h3 {
          font-size: 17px;
          font-weight: 600;
        }

        .public-wrap .mut {
          color: var(--mut);
        }

        .public-wrap .lbl {
          font-size: 11.5px;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--mut);
        }

        .public-wrap .w {
          max-width: 1180px;
          margin: 0 auto;
          padding: 0 28px;
        }

        .public-wrap .sec {
          padding: 76px 0;
          border-top: 1px solid var(--ln);
        }

        .public-wrap .sec.t {
          background: linear-gradient(180deg, rgba(29, 106, 70, 0.14), rgba(29, 106, 70, 0.03));
        }

        .public-wrap .hd {
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
          gap: 20px;
          flex-wrap: wrap;
          margin-bottom: 30px;
        }

        .public-wrap .hd a {
          color: var(--sg);
          font-size: 14px;
        }

        .public-wrap .btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border: 1px solid var(--g);
          background: var(--g);
          color: #fff;
          padding: 11px 22px;
          border-radius: 99px;
          font-weight: 500;
          cursor: pointer;
          font-size: 14.5px;
        }

        .public-wrap .btn:hover {
          background: var(--g2);
          border-color: var(--g2);
        }

        .public-wrap .btn.gh {
          background: transparent;
          border-color: rgba(255, 255, 255, 0.22);
          color: var(--ink);
        }

        .public-wrap .btn.gh:hover {
          background: var(--gl);
          border-color: rgba(255, 255, 255, 0.4);
        }

        .public-wrap .btn.s {
          padding: 7px 16px;
          font-size: 13.5px;
        }

        .public-wrap header {
          position: sticky;
          top: 0;
          z-index: 40;
          background: rgba(5, 8, 6, 0.62);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border-bottom: 1px solid var(--ln);
        }

        .public-wrap .h1 {
          display: flex;
          align-items: center;
          gap: 20px;
          height: 64px;
        }

        .public-wrap .logo {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 600;
          font-size: 16px;
          margin-right: auto;
        }

        .public-wrap .logo i {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: var(--g);
          display: grid;
          place-items: center;
          font-style: normal;
          font-size: 14px;
        }

        .public-wrap .ib {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 1px solid var(--ln);
          background: var(--gl);
          display: grid;
          place-items: center;
          cursor: pointer;
        }

        .public-wrap .ib:hover {
          border-color: rgba(255, 255, 255, 0.3);
        }

        .public-wrap .nv {
          display: flex;
          gap: 6px;
          height: 48px;
          align-items: center;
          border-top: 1px solid var(--ln);
          overflow-x: auto;
          scrollbar-width: none;
        }

        .public-wrap .nv a {
          display: flex;
          align-items: center;
          padding: 6px 14px;
          border-radius: 8px;
          font-size: 13.5px;
          font-weight: 500;
          color: #b4c0b9;
          position: relative;
          cursor: pointer;
          white-space: nowrap;
          transition: all 0.2s;
        }

        .public-wrap .nv a:hover {
          color: #fff;
        }

        .public-wrap .nv a.on {
          color: #fff;
        }

        .public-wrap .nv a.on::after {
          content: '';
          position: absolute;
          left: 7px;
          right: 7px;
          bottom: 0;
          height: 2px;
          background: var(--g2);
        }

        .public-wrap .sr {
          display: none;
          position: absolute;
          left: 0;
          right: 0;
          top: 100%;
          padding: 14px 28px;
          background: rgba(8, 13, 10, 0.92);
          backdrop-filter: blur(18px);
        }

        .public-wrap .sr.o {
          display: block;
        }

        .public-wrap .sr input {
          width: 100%;
          max-width: 640px;
          margin: auto;
          display: block;
          padding: 12px 16px;
          border-radius: 99px;
          background: var(--gl);
          border: 1px solid var(--ln);
          outline: 0;
        }

        .public-wrap .dr {
          display: none;
          position: fixed;
          inset: 0;
          z-index: 50;
          background: rgba(5, 8, 6, 0.96);
          padding: 70px 28px;
          overflow: auto;
        }

        .public-wrap .dr.o {
          display: block;
        }

        .public-wrap .dr a {
          display: block;
          padding: 13px 0;
          border-bottom: 1px solid var(--ln);
          font-size: 18px;
        }

        .public-wrap .st {
          display: inline-block;
          font-size: 12px;
          padding: 2px 10px;
          border-radius: 99px;
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #b4c0b9;
          white-space: nowrap;
        }

        .public-wrap .st.g {
          background: rgba(38, 131, 90, 0.22);
          border-color: rgba(38, 131, 90, 0.4);
          color: var(--sg);
        }

        .public-wrap .st.live {
          background: rgba(38, 131, 90, 0.25);
          border-color: rgba(38, 131, 90, 0.5);
          color: #d4ecdc;
        }

        .public-wrap .st.live::before {
          content: '';
          display: inline-block;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background: var(--sg);
          margin-right: 6px;
          vertical-align: 1px;
        }

        .public-wrap .st.up {
          border-style: dashed;
        }

        .public-wrap .st.off {
          color: var(--mut);
          border-color: var(--ln);
        }

        .public-wrap .dur {
          font-size: 11.5px;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: var(--sg);
          font-weight: 500;
        }

        .public-wrap .gl {
          background: var(--gl);
          border: 1px solid var(--ln);
          border-radius: 18px;
          backdrop-filter: blur(14px);
          -webkit-backdrop-filter: blur(14px);
        }

        .public-wrap .cov {
          background: linear-gradient(135deg, #14583a, #050d09);
          position: relative;
          border-radius: 12px;
          min-height: 120px;
        }

        .public-wrap .cov::after {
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

        .public-wrap .cov.has-custom-img::after {
          display: none;
        }
        .public-wrap .cov.has-custom-img {
          background: #08120c;
          background-image: none;
        }

        .public-wrap .c2 {
          background: radial-gradient(circle at 70% 25%, #1f7650, #06120c 70%);
        }
        .public-wrap .c3 {
          background: linear-gradient(200deg, #0b2a1c, #1d6a46 140%);
        }
        .public-wrap .c4 {
          background: linear-gradient(60deg, #050d09, #17513a);
        }

        .public-wrap .chips {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin: 0 0 12px;
        }

        .public-wrap .chips button {
          border: 1px solid var(--ln);
          background: transparent;
          border-radius: 99px;
          padding: 6px 14px;
          cursor: pointer;
          color: #b4c0b9;
          font-size: 13.5px;
        }

        .public-wrap .chips button:hover {
          border-color: rgba(255, 255, 255, 0.3);
        }

        .public-wrap .chips button[aria-pressed='true'] {
          background: var(--g);
          border-color: var(--g);
          color: #fff;
        }

        .public-wrap .in {
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid var(--ln);
          border-radius: 99px;
          padding: 9px 16px;
          outline: 0;
        }

        .public-wrap .bar2 {
          display: flex;
          gap: 10px;
          flex-wrap: wrap;
          margin-bottom: 14px;
        }

        .public-wrap .meta {
          display: flex;
          flex-wrap: wrap;
          gap: 6px 22px;
          color: var(--mut);
          font-size: 13px;
          margin-top: 12px;
        }

        .public-wrap .meta b {
          color: var(--ink);
          font-weight: 500;
        }

        .public-wrap .lst {
          display: grid;
          grid-template-columns: 260px 1fr auto;
          gap: 26px;
          padding: 26px 0;
          border-bottom: 1px solid var(--ln);
          align-items: start;
        }

        .public-wrap .lst .cov {
          height: 170px;
        }

        .public-wrap .lst p {
          color: #b4c0b9;
          margin-top: 6px;
          max-width: 60ch;
        }

        .public-wrap .lst .r {
          text-align: right;
          min-width: 150px;
        }

        .public-wrap .lst .r b {
          display: block;
          font-size: 18px;
          font-weight: 600;
          margin: 2px 0 14px;
        }

        .public-wrap .sc {
          overflow-x: auto;
        }

        .public-wrap table {
          width: 100%;
          border-collapse: collapse;
          min-width: 640px;
        }

        .public-wrap th {
          text-align: left;
          font-size: 11.5px;
          letter-spacing: 0.07em;
          text-transform: uppercase;
          color: var(--mut);
          font-weight: 500;
          padding: 12px;
        }

        .public-wrap td {
          padding: 14px 12px;
          border-top: 1px solid var(--ln);
        }

        .public-wrap td small {
          display: block;
          color: var(--mut);
          font-size: 12.5px;
        }

        .public-wrap tr:hover td {
          background: rgba(255, 255, 255, 0.025);
        }

        .public-wrap .hero {
          position: relative;
          padding: 84px 0 76px;
          overflow: hidden;
        }

        .public-wrap .hero::before {
          content: '';
          position: absolute;
          inset: 0;
          background: repeating-linear-gradient(
              60deg,
              rgba(255, 255, 255, 0.025) 0 1px,
              transparent 1px 56px
            ),
            radial-gradient(700px 400px at 78% 40%, rgba(29, 106, 70, 0.38), transparent 70%);
        }

        .public-wrap .hg {
          position: relative;
          display: grid;
          grid-template-columns: 1.25fr 0.75fr;
          gap: 56px;
          align-items: center;
        }

        .public-wrap .hero p.lead {
          font-size: 18px;
          color: #b4c0b9;
          max-width: 52ch;
          margin: 22px 0 30px;
        }

        .public-wrap .live {
          padding: 26px;
        }

        .public-wrap .live .t {
          font-size: 44px;
          font-weight: 600;
          letter-spacing: -0.03em;
          margin: 10px 0 4px;
        }

        .public-wrap .stat {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          border-top: 1px solid var(--ln);
          border-bottom: 1px solid var(--ln);
          padding: 22px 0;
        }

        .public-wrap .stat div {
          padding: 0 22px;
          border-left: 1px solid var(--ln);
          color: var(--mut);
          font-size: 13px;
        }

        .public-wrap .stat div:first-child {
          border: 0;
          padding-left: 0;
        }

        .public-wrap .stat b {
          display: block;
          font-size: 30px;
          font-weight: 600;
          color: var(--ink);
          letter-spacing: -0.02em;
        }

        .public-wrap .fg {
          display: grid;
          grid-template-columns: 1.5fr 1fr;
          gap: 26px;
        }

        .public-wrap .fg .big {
          min-height: 360px;
          display: flex;
          align-items: flex-end;
          padding: 28px;
          border-radius: 18px;
        }

        .public-wrap .fg .big > div {
          position: relative;
          z-index: 1;
        }

        .public-wrap .two {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
        }

        .public-wrap .ls {
          list-style: none;
          padding: 0;
        }

        .public-wrap .ls li {
          display: flex;
          gap: 16px;
          padding: 15px 0;
          border-bottom: 1px solid var(--ln);
          align-items: center;
        }

        .public-wrap .ls li .r {
          margin-left: auto;
          color: var(--mut);
          font-size: 13px;
          text-align: right;
        }

        .public-wrap .tag {
          display: inline-block;
          border: 1px solid var(--ln);
          border-radius: 99px;
          padding: 3px 12px;
          font-size: 13px;
          margin: 0 6px 6px 0;
          color: #c8d2cc;
        }

        .public-wrap .av {
          width: 44px;
          height: 44px;
          border-radius: 50%;
          background: linear-gradient(135deg, #2a8559, #0d3b27);
          display: grid;
          place-items: center;
          font-size: 14px;
          font-weight: 600;
          flex: none;
        }

        .public-wrap .win {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 34px;
        }

        .public-wrap .win .cov {
          height: 200px;
          margin-bottom: 14px;
        }

        .public-wrap .stp {
          display: flex;
          font-size: 12.5px;
          color: var(--mut);
        }

        .public-wrap .stp span {
          flex: 1;
          padding-top: 12px;
          border-top: 2px solid rgba(255, 255, 255, 0.12);
        }

        .public-wrap .stp span.d {
          border-top-color: var(--g2);
          color: var(--sg);
        }

        .public-wrap .kv {
          display: grid;
          grid-template-columns: 110px 1fr;
          padding: 10px 0;
          border-bottom: 1px solid var(--ln);
          gap: 10px;
          font-size: 14px;
        }

        .public-wrap .kv span {
          color: var(--mut);
        }

        .public-wrap .bar {
          height: 5px;
          border-radius: 9px;
          background: rgba(255, 255, 255, 0.1);
          overflow: hidden;
        }

        .public-wrap .bar i {
          display: block;
          height: 100%;
          background: var(--g2);
          width: var(--p);
        }

        .public-wrap .cr {
          display: grid;
          grid-template-columns: 170px 1fr 40px;
          gap: 14px;
          align-items: center;
          padding: 8px 0;
          font-size: 14px;
        }

        .public-wrap .sch {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          border-top: 1px solid var(--ln);
          margin: 30px 0;
        }

        .public-wrap .sch div {
          padding: 14px 16px 14px 0;
          border-bottom: 1px solid var(--ln);
          font-size: 14px;
        }

        .public-wrap .sch small {
          display: block;
          color: var(--mut);
          font-size: 12px;
        }

        .public-wrap .dg {
          display: grid;
          grid-template-columns: minmax(0, 1fr) 330px;
          gap: 56px;
          align-items: start;
        }

        .public-wrap .dg article {
          padding-bottom: 26px;
          margin-bottom: 26px;
          border-bottom: 1px solid var(--ln);
        }

        .public-wrap .dg h3 {
          margin-bottom: 10px;
        }

        .public-wrap .dg ul {
          padding-left: 18px;
          color: #c3cec8;
        }

        .public-wrap .reg {
          position: sticky;
          top: 130px;
          padding: 24px;
        }

        .public-wrap .ban {
          height: 260px;
          border-radius: 20px;
          display: flex;
          align-items: flex-end;
          padding: 28px;
          margin-bottom: 30px;
          overflow: hidden;
        }

        .public-wrap .ban > div {
          position: relative;
          z-index: 1;
        }

        .public-wrap .row {
          display: grid;
          grid-template-columns: 44px 1.1fr 1.5fr auto auto;
          gap: 22px;
          align-items: center;
          padding: 20px 0;
          border-bottom: 1px solid var(--ln);
        }

        .public-wrap .row .n {
          color: var(--sg);
          font-weight: 500;
        }

        .public-wrap .nom {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 34px;
        }

        .public-wrap .nom .cov {
          height: 190px;
          margin-bottom: 12px;
        }

        .public-wrap .nom h3 {
          margin: 4px 0 2px;
        }

        .public-wrap .nom .b {
          display: flex;
          gap: 8px;
          margin-top: 12px;
        }

        .public-wrap .cert {
          border-radius: 14px;
          padding: 24px;
          min-height: 210px;
          background: linear-gradient(145deg, #0f2f21, #050b08);
          border: 1px solid rgba(159, 203, 176, 0.28);
          position: relative;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
        }

        .public-wrap .cert::before {
          content: '';
          position: absolute;
          inset: 8px;
          border: 1px solid rgba(159, 203, 176, 0.16);
          border-radius: 9px;
        }

        .public-wrap .cert h3 {
          font-size: 21px;
          font-weight: 500;
        }

        .public-wrap .gal {
          display: grid;
          grid-template-columns: repeat(6, 1fr);
          gap: 26px;
        }

        .public-wrap .gal > div {
          grid-column: span 2;
        }

        .public-wrap .gal .b4 {
          grid-column: span 4;
        }

        .public-wrap .gal .b3 {
          grid-column: span 3;
        }

        .public-wrap .gal p {
          font-size: 13px;
          color: var(--mut);
          margin-top: 10px;
        }

        .public-wrap .gal b {
          color: var(--ink);
          font-weight: 500;
        }

        .public-wrap .pol {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 0 50px;
        }

        .public-wrap .pol div {
          padding: 14px 0;
          border-bottom: 1px solid var(--ln);
        }

        .public-wrap .pol small {
          display: block;
          color: var(--mut);
        }

        .public-wrap details {
          border-bottom: 1px solid var(--ln);
          padding: 18px 0;
        }

        .public-wrap summary {
          cursor: pointer;
          font-weight: 500;
          list-style: none;
          display: flex;
          justify-content: space-between;
        }

        .public-wrap summary::after {
          content: '+';
          color: var(--sg);
        }

        .public-wrap details[open] summary::after {
          content: '–';
        }

        .public-wrap details p {
          color: var(--mut);
          margin-top: 10px;
          max-width: 70ch;
        }

        .public-wrap .md {
          position: fixed;
          inset: 0;
          z-index: 99999;
          display: none;
          align-items: center;
          justify-content: center;
          background: rgba(5, 8, 6, 0.88);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          padding: 20px;
        }

        .public-wrap .md.o {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .public-wrap .mp {
          width: min(480px, 100%);
          padding: 32px 28px;
          background: rgba(11, 20, 16, 0.95);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(52, 245, 197, 0.28);
          border-radius: 20px;
          box-shadow: 0 24px 60px rgba(0, 0, 0, 0.85), 0 0 40px rgba(52, 245, 197, 0.16);
          position: relative;
        }

        .public-wrap .sp {
          display: none;
        }

        .public-wrap .sp.o {
          display: block;
        }

        .public-wrap .sp h3 {
          font-size: 20px;
          margin: 6px 0 8px;
        }

        .public-wrap .sp p {
          color: var(--mut);
          margin-bottom: 16px;
        }

        .public-wrap .sp input.f {
          width: 100%;
          padding: 12px 14px;
          border-radius: 12px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--ln);
          margin-bottom: 14px;
          outline: 0;
        }

        .public-wrap .otp {
          display: flex;
          gap: 8px;
          margin-bottom: 14px;
        }

        .public-wrap .otp input {
          width: 100%;
          min-width: 0;
          text-align: center;
          padding: 12px 0;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid var(--ln);
          outline: 0;
        }

        .public-wrap .x {
          position: absolute;
          right: 16px;
          top: 14px;
          background: none;
          border: 0;
          font-size: 22px;
          color: var(--mut);
          cursor: pointer;
        }

        .public-wrap .pv {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          margin-top: 20px;
          font-size: 12px;
          color: var(--mut);
          align-items: center;
        }

        .public-wrap .pv button {
          background: none;
          border: 1px solid var(--ln);
          border-radius: 99px;
          color: var(--mut);
          padding: 2px 10px;
          cursor: pointer;
        }

        .public-wrap .stt {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0 40px;
        }

        .public-wrap .stt > div {
          padding: 26px 0;
          border-bottom: 1px solid var(--ln);
        }

        .public-wrap .sk {
          height: 10px;
          border-radius: 9px;
          background: linear-gradient(
            90deg,
            rgba(255, 255, 255, 0.05),
            rgba(255, 255, 255, 0.14),
            rgba(255, 255, 255, 0.05)
          );
          background-size: 200% 100%;
          animation: s 1.6s infinite;
          margin: 10px 0;
        }

        @keyframes s {
          to {
            background-position: -200% 0;
          }
        }

        .public-wrap footer {
          border-top: 1px solid var(--ln);
          background: linear-gradient(180deg, transparent, rgba(10, 60, 40, 0.28));
          padding: 60px 0 30px;
        }

        .public-wrap .ft {
          display: grid;
          grid-template-columns: 1.6fr 1fr 1fr 1fr;
          gap: 34px;
        }

        .public-wrap footer h4 {
          margin-bottom: 10px;
          font-size: 14px;
        }

        .public-wrap footer a {
          display: block;
          padding: 3px 0;
          font-size: 14px;
          color: var(--mut);
        }

        .public-wrap footer a:hover {
          color: #fff;
        }

        .public-wrap .cp {
          margin-top: 34px;
          padding-top: 18px;
          border-top: 1px solid var(--ln);
          font-size: 13px;
          color: var(--mut);
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
        }

        /* Process Section & Scroll-Stacking Cards Animation (Tutedude style) */
        .public-wrap .process-section {
          padding: 80px 0 60px;
          position: relative;
        }

        .public-wrap .process__inner {
          display: grid;
          grid-template-columns: 0.82fr 1.35fr;
          gap: 64px;
          align-items: start;
        }

        .public-wrap .process__intro {
          position: sticky;
          top: max(80px, calc(50vh - 275px));
        }

        .public-wrap .process__intro h2 {
          font-size: clamp(28px, 3.4vw, 36px);
          font-weight: 700;
          line-height: 1.25;
          margin-bottom: 12px;
          color: var(--ink);
        }

        .public-wrap .process__lead {
          font-size: 15px;
          color: var(--mut);
          max-width: 400px;
          margin-bottom: 28px;
        }

        .public-wrap .progress {
          display: grid;
          gap: 4px;
          margin-bottom: 30px;
          position: relative;
          list-style: none;
          padding: 0;
        }

        .public-wrap .progress::before {
          content: "";
          position: absolute;
          left: 9px;
          top: 14px;
          bottom: 14px;
          width: 2px;
          background: rgba(255, 255, 255, 0.1);
        }

        .public-wrap .progress li {
          position: relative;
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 8px 0;
          font-size: 15px;
          color: var(--mut);
          cursor: pointer;
          transition: color .25s ease;
          user-select: none;
        }

        .public-wrap .progress li:hover {
          color: #ffffff;
        }

        .public-wrap .progress__dot {
          position: relative;
          z-index: 1;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.22);
          background: #0d120f;
          flex-shrink: 0;
          transition: border-color .25s ease, background .25s ease, transform .25s ease, box-shadow .25s ease;
        }

        .public-wrap .progress li.is-done {
          color: #eef3f0;
        }

        .public-wrap .progress li.is-done .progress__dot {
          border-color: #34f5c5;
          background: #34f5c5;
          box-shadow: inset 0 0 0 3px #0d120f;
        }

        .public-wrap .progress li.is-active {
          color: #ffffff;
          font-weight: 600;
        }

        .public-wrap .progress li.is-active .progress__dot {
          border-color: #34f5c5;
          background: #34f5c5;
          transform: scale(1.18);
          box-shadow: 0 0 0 5px rgba(52, 245, 197, 0.22);
        }

        .public-wrap .process__cta {
          margin-top: 8px;
          display: inline-flex;
        }

        .public-wrap .tute-steps-stack {
          display: flex;
          flex-direction: column;
          gap: 18vh;
          --stack-top: calc(50vh - 96px);
          --stack-gap: 16px;
        }

        .public-wrap .stack__spacer {
          height: 44vh;
          flex-shrink: 0;
          pointer-events: none;
        }

        .public-wrap .tute-step-card {
          --s: 1;
          position: sticky;
          top: calc(var(--stack-top) + var(--i, 0) * var(--stack-gap));
          margin: 0;
          display: grid;
          grid-template-columns: 46px 1fr auto;
          grid-template-areas:
            "icon title pill"
            "icon desc desc"
            "icon note note";
          column-gap: 18px;
          row-gap: 5px;
          align-items: center;
          padding: 18px 22px 18px 20px;
          background: rgba(13, 18, 15, 0.94);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          border: 1px solid rgba(52, 245, 197, 0.24);
          border-radius: 14px;
          box-shadow: 0 -4px 14px rgba(0, 0, 0, 0.4), 0 16px 36px rgba(0, 0, 0, 0.7);
          overflow: hidden;
          transform: translateY(var(--ty, 0px)) scale(var(--s));
          transform-origin: top center;
          transition: box-shadow .25s ease, border-color .25s ease;
          will-change: transform, opacity;
        }

        .public-wrap .tute-step-card:hover {
          border-color: rgba(52, 245, 197, 0.5);
          box-shadow: 0 -4px 14px rgba(0,0,0,.4), 0 20px 45px rgba(0,0,0,.85), 0 0 30px rgba(52, 245, 197, 0.16);
        }

        .public-wrap .tute-step-card > * {
          opacity: var(--co, 1);
          transition: opacity .15s linear;
        }

        .public-wrap .tute-step__icon {
          grid-area: icon;
          display: inline-grid;
          place-items: center;
          width: 46px;
          height: 46px;
          border-radius: 10px;
          background: rgba(52, 245, 197, 0.08);
          border: 1px solid rgba(52, 245, 197, 0.25);
          color: #34f5c5;
        }

        .public-wrap .tute-step__icon svg {
          width: 20px;
          height: 20px;
        }

        .public-wrap .tute-step__title {
          grid-area: title;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .public-wrap .tute-step__num {
          display: inline-block;
          flex-shrink: 0;
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: .06em;
          text-transform: uppercase;
          color: #34f5c5;
          vertical-align: middle;
        }

        .public-wrap .tute-step-card h3 {
          display: inline;
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -.01em;
          vertical-align: middle;
          margin: 0;
        }

        .public-wrap .tute-step-card p {
          grid-area: desc;
          margin: 0;
          font-size: 14px;
          color: var(--mut);
          line-height: 1.5;
        }

        .public-wrap .tute-step__pill {
          grid-area: pill;
          justify-self: end;
          white-space: nowrap;
          display: inline-block;
          padding: 4px 12px;
          border-radius: 999px;
          background: rgba(52, 245, 197, 0.08);
          border: 1px solid rgba(52, 245, 197, 0.25);
          color: #34f5c5;
          font-size: 12px;
          font-weight: 600;
        }

        .public-wrap .tute-step__note {
          grid-area: note;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 6px;
          padding-top: 8px;
          border-top: 1px dashed rgba(255, 255, 255, 0.09);
        }

        .public-wrap .tute-step__note-arrow {
          flex-shrink: 0;
          width: 22px;
          height: 30px;
          color: #34f5c5;
          transform: scaleX(-1) rotate(10deg);
          display: inline-block;
        }

        .public-wrap .tute-step__note-arrow svg {
          width: 100%;
          height: 100%;
        }

        .public-wrap .tute-step__note-text {
          font-size: 13px;
          font-style: italic;
          font-weight: 500;
          color: #a0b2a8;
          line-height: 1.4;
        }

        @media (max-width: 960px) {
          .public-wrap .process__inner {
            grid-template-columns: 1fr;
            gap: 28px;
          }
          .public-wrap .process__intro {
            position: static;
            margin-bottom: 8px;
          }
          .public-wrap .progress,
          .public-wrap .process__cta {
            display: none;
          }
          .public-wrap .tute-steps-stack {
            gap: 16px;
          }
          .public-wrap .tute-step-card {
            position: static;
            transform: none !important;
            grid-template-areas:
              "icon title"
              "icon desc"
              "icon pill"
              "icon note";
          }
          .public-wrap .tute-step-card > * {
            opacity: 1 !important;
          }
          .public-wrap .stack__spacer {
            display: none;
          }
        }

        @media (max-width: 1080px) {
          .public-wrap .nv {
            display: none;
          }
          .public-wrap .hg,
          .public-wrap .fg,
          .public-wrap .dg,
          .public-wrap .two {
            grid-template-columns: 1fr;
          }
          .public-wrap .reg {
            position: static;
          }
        }

        @media (max-width: 900px) {
          .public-wrap .w {
            padding: 0 18px;
          }
          .public-wrap .sec {
            padding: 54px 0;
          }
          .public-wrap .lst {
            grid-template-columns: 1fr;
          }
          .public-wrap .lst .r {
            text-align: left;
          }
          .public-wrap .stat {
            grid-template-columns: 1fr 1fr;
            gap: 18px 0;
          }
          .public-wrap .stat div:nth-child(odd) {
            border: 0;
            padding-left: 0;
          }
          .public-wrap .win,
          .public-wrap .nom,
          .public-wrap .stt,
          .public-wrap .pol {
            grid-template-columns: 1fr;
          }
          .public-wrap .gal {
            grid-template-columns: 1fr;
          }
          .public-wrap .gal > div,
          .public-wrap .gal .b4,
          .public-wrap .gal .b3 {
            grid-column: auto;
          }
          .public-wrap .row {
            grid-template-columns: 1fr;
            gap: 6px;
          }
          .public-wrap .sch {
            grid-template-columns: 1fr 1fr;
          }
          .public-wrap .ft {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>

      {/* Header */}
      <header>
        <div className="w">
          <div className="h1">
            <a className="logo" onClick={() => navigateTo('home')}>
              <i>P</i>Portfolio Builders
            </a>

            {/* Requirement 2, 6, 7: Right controls moved to right side max with Sign out button */}
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <button
                className="ib"
                id="sb"
                aria-label="Search"
                onClick={() => setSearchOpen(!searchOpen)}
              >
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.3-4.3" />
                </svg>
              </button>
              <Link className="btn s" href="/auth/participant/register">
                Join as Participant
              </Link>
              <button
                className="btn gh s"
                onClick={handleSignOut}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  borderColor: 'rgba(255, 255, 255, 0.2)',
                  fontSize: '13px',
                  padding: '7px 14px',
                  cursor: 'pointer',
                }}
                title="Sign out / Return to Guest Home"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
                </svg>
                Sign out
              </button>
              <button
                className="ib"
                id="mb"
                aria-label="Menu"
                onClick={() => setDrawerOpen(true)}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.7"
                  strokeLinecap="round"
                >
                  <path d="M3 6h18M3 12h18M3 18h18" />
                </svg>
              </button>
            </div>
          </div>

          {/* Main Navigation */}
          <nav className="nv" aria-label="Main">
            {[
              ['Home', 'home'],
              ['Explore Challenges', 'explore'],
              ['Hackathons', 'hackathons'],
              ['Annual Awards', 'awards'],
              ['Public Voting', 'voting'],
              ['Winners', 'winners'],
              ['Award Gallery', 'gallery'],
              ['Leaderboard', 'leaderboard'],
              ['Participant Showcase', 'showcase'],
              ['Complaints', 'complaints'],
              ['About', 'about'],
            ].map(([label, hash]) => (
              <a
                key={hash}
                className={activeHash === hash || (hash === 'explore' && activeHash === 'challenge') || (hash === 'voting' && activeHash === 'nominee') ? 'on' : ''}
                onClick={() => navigateTo(hash)}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>

        {/* Global Search Bar */}
        <div className={`sr ${searchOpen ? 'o' : ''}`} style={{ position: 'relative' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              placeholder="Search challenges, nominees, winners and participants"
              aria-label="Search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  navigateTo('explore');
                }
              }}
            />
            {searchQuery && (
              <button
                type="button"
                className="btn gh s"
                onClick={() => setSearchQuery('')}
                style={{ padding: '6px 12px', fontSize: '13px' }}
                title="Clear search"
              >
                ✕
              </button>
            )}
          </div>

          {/* Live Search Results Dropdown */}
          {searchQuery.trim().length > 0 && (() => {
            const q = searchQuery.trim().toLowerCase();
            const matchedCh = challenges.filter((c: any) =>
              (c.title && c.title.toLowerCase().includes(q)) ||
              (c.categoryName && c.categoryName.toLowerCase().includes(q)) ||
              (c.code && c.code.toLowerCase().includes(q)) ||
              (c.description && c.description.toLowerCase().includes(q))
            ).slice(0, 4);

            const matchedHk = hackathons.filter((h: any) =>
              (h.title && h.title.toLowerCase().includes(q)) ||
              (h.categoryName && h.categoryName.toLowerCase().includes(q)) ||
              (h.code && h.code.toLowerCase().includes(q))
            ).slice(0, 3);

            const matchedWinners = allWinnersData.filter((w: any) =>
              (w.title && w.title.toLowerCase().includes(q)) ||
              (w.contender?.name && w.contender.name.toLowerCase().includes(q)) ||
              (w.challengeTitle && w.challengeTitle.toLowerCase().includes(q)) ||
              (w.category && w.category.toLowerCase().includes(q))
            ).slice(0, 3);

            const totalMatches = matchedCh.length + matchedHk.length + matchedWinners.length;

            return (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: '24px',
                  right: '24px',
                  marginTop: '8px',
                  background: '#0c1511',
                  border: '1px solid rgba(52, 245, 197, 0.25)',
                  borderRadius: '12px',
                  boxShadow: '0 12px 36px rgba(0,0,0,0.7)',
                  zIndex: 2000,
                  maxHeight: '400px',
                  overflowY: 'auto',
                  padding: '8px 0',
                }}
              >
                {totalMatches === 0 ? (
                  <div style={{ padding: '16px', textAlign: 'center', color: 'var(--mut)', fontSize: '13px' }}>
                    No matches found for &ldquo;{searchQuery}&rdquo;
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
                              setSelectedChallenge(c);
                              navigateTo('challenge');
                              setSearchOpen(false);
                            }}
                            style={{
                              padding: '8px 14px',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              borderBottom: '1px solid rgba(255,255,255,0.04)',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(52, 245, 197, 0.08)')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          >
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 600 }}>{c.title}</div>
                              <div style={{ fontSize: '11px', color: 'var(--mut)' }}>{c.code} · {c.categoryName}</div>
                            </div>
                            <span className="btn gh s" style={{ fontSize: '11px', padding: '2px 8px' }}>View</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {matchedHk.length > 0 && (
                      <div style={{ padding: '4px 0' }}>
                        <div style={{ padding: '4px 14px', fontSize: '11px', fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          Hackathons ({matchedHk.length})
                        </div>
                        {matchedHk.map((h: any) => (
                          <div
                            key={h.id}
                            onClick={() => {
                              setSelectedHackathonForDetails(h);
                              setActiveHash('hackathon-detail');
                              setSearchOpen(false);
                            }}
                            style={{
                              padding: '8px 14px',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              borderBottom: '1px solid rgba(255,255,255,0.04)',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(245, 158, 11, 0.08)')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          >
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 600 }}>{h.title}</div>
                              <div style={{ fontSize: '11px', color: 'var(--mut)' }}>{h.code} · {h.prizePool}</div>
                            </div>
                            <span className="btn gh s" style={{ fontSize: '11px', padding: '2px 8px' }}>View</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {matchedWinners.length > 0 && (
                      <div style={{ padding: '4px 0' }}>
                        <div style={{ padding: '4px 14px', fontSize: '11px', fontWeight: 700, color: '#ffd700', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                          Winners &amp; Finalists ({matchedWinners.length})
                        </div>
                        {matchedWinners.map((w: any) => (
                          <div
                            key={w.id}
                            onClick={() => {
                              navigateTo('winners');
                              setSearchOpen(false);
                            }}
                            style={{
                              padding: '8px 14px',
                              cursor: 'pointer',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              borderBottom: '1px solid rgba(255,255,255,0.04)',
                            }}
                            onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(255, 215, 0, 0.08)')}
                            onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                          >
                            <div>
                              <div style={{ fontSize: '13px', fontWeight: 600 }}>{w.contender?.name || w.title}</div>
                              <div style={{ fontSize: '11px', color: 'var(--mut)' }}>{w.placement || w.status} · {w.challengeTitle}</div>
                            </div>
                            <span className="btn gh s" style={{ fontSize: '11px', padding: '2px 8px' }}>View</span>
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
      </header>

      {/* Mobile Drawer */}
      <div className={`dr ${drawerOpen ? 'o' : ''}`}>
        <button
          className="x"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close"
          style={{ top: '22px', right: '22px' }}
        >
          ×
        </button>
        {[
          ['Home', 'home'],
          ['Explore Challenges', 'explore'],
          ['Hackathons', 'hackathons'],
          ['Annual Awards', 'awards'],
          ['Public Voting', 'voting'],
          ['Winners', 'winners'],
          ['Award Gallery', 'gallery'],
          ['Leaderboard', 'leaderboard'],
          ['Participant Showcase', 'showcase'],
          ['Complaints', 'complaints'],
          ['About', 'about'],
        ].map(([label, hash]) => (
          <a key={hash} onClick={() => navigateTo(hash)}>
            {label}
          </a>
        ))}
        <Link href="/participant" style={{ color: 'var(--sg)', marginTop: '16px' }}>
          Sign in to Participant Portal →
        </Link>
        <button
          className="btn gh s"
          onClick={() => {
            setDrawerOpen(false);
            handleSignOut();
          }}
          style={{
            width: '100%',
            justifyContent: 'center',
            marginTop: '14px',
            borderColor: 'rgba(255, 255, 255, 0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          Sign out
        </button>
      </div>

      <main>
        {/* ================= SECTION 1: HOME ================= */}
        {activeHash === 'home' && (
          <section id="home">
            <div className="hero">
              <div className="w hg">
                <div>
                  <p className="lbl" style={{ marginBottom: '16px' }}>
                    Challenges · Hackathons · Annual Awards
                  </p>
                  <h1>Where design and technology talent earns recognition.</h1>
                  <p className="lead">
                    Explore Admin-published challenges, follow hackathons and annual awards, and see the work that wins. No account needed to browse.
                  </p>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                    <a className="btn" onClick={() => navigateTo('explore')}>
                      Explore Challenges
                    </a>
                    <a className="btn gh" onClick={() => navigateTo('awards')}>
                      View Annual Awards
                    </a>
                  </div>
                </div>

                {challenges.length > 0 ? (
                  <aside className="gl live">
                    <span className="st live">{challenges[0].status || 'Live'}</span>
                    <span className="dur" style={{ marginLeft: '8px' }}>
                      {challenges[0].durationDisplay || challenges[0].durationType || 'Challenge'}
                    </span>
                    <p className="t" style={{ fontSize: '24px' }}>{challenges[0].title}</p>
                    <p className="mut">{challenges[0].participationType || 'Individual or team'} · {challenges[0].prizePool}</p>
                    <div className="kv" style={{ marginTop: '16px' }}>
                      <span>Category</span>{challenges[0].categoryName || 'Design'}
                    </div>
                    <div className="kv">
                      <span>Fee</span>₹{challenges[0].registrationFee ?? 0}
                    </div>
                    <div className="kv" style={{ border: 0 }}>
                      <span>Prize</span>{challenges[0].prizePool || '₹50,000'}
                    </div>
                    <a
                      className="btn gh"
                      onClick={() => {
                        setSelectedChallenge(challenges[0]);
                        navigateTo('challenge');
                      }}
                      style={{ marginTop: '14px', width: '100%', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      View challenge
                    </a>
                  </aside>
                ) : (
                  <aside className="gl">
                    <span className="st up">Platform Active</span>
                    <span className="dur" style={{ marginLeft: '8px' }}>
                      Welcome
                    </span>
                    <p className="t" style={{ fontSize: '22px' }}>Ready for Challenges</p>
                    <p className="mut">Admin can publish live challenges, hackathons, and awards from the admin portal.</p>
                    <div className="kv" style={{ marginTop: '16px' }}>
                      <span>Competitions</span>{challenges.length}
                    </div>
                    <div className="kv">
                      <span>Evaluations</span>Independent Jury
                    </div>
                    <div className="kv" style={{ border: 0 }}>
                      <span>Awards</span>Officially Recognized
                    </div>
                    <a
                      className="btn gh"
                      onClick={() => navigateTo('explore')}
                      style={{ marginTop: '14px', width: '100%', justifyContent: 'center', cursor: 'pointer' }}
                    >
                      Explore challenges
                    </a>
                  </aside>
                )}
              </div>
            </div>

            <div className="w">
              <div className="stat">
                <div>
                  <b>{challenges.length}</b>Competitions published
                </div>
                <div>
                  <b>0</b>Participants
                </div>
                <div>
                  <b>0</b>Awards published
                </div>
                <div>
                  <b>{allWinnersData.length}</b>Recognised winners
                </div>
              </div>
            </div>

            <div className="sec" style={{ marginTop: '60px' }}>
              <div className="w">
                <div className="hd">
                  <div>
                    <p className="lbl">Live challenges</p>
                    <h2>Happening now</h2>
                  </div>
                  <a onClick={() => navigateTo('explore')}>All live challenges →</a>
                </div>
                {challenges.length > 0 ? (
                  <ul className="ls">
                    {challenges.slice(0, 3).map((ch) => (
                      <li key={ch.id}>
                        <div>
                          <a onClick={() => { setSelectedChallenge(ch); navigateTo('challenge'); }}>
                            <b style={{ fontWeight: 500 }}>{ch.title}</b>
                          </a>
                          <small style={{ display: 'block', color: 'var(--mut)' }}>
                            {ch.durationDisplay || ch.durationType} · {ch.participationType}
                          </small>
                        </div>
                        <span className="st live" style={{ marginLeft: 'auto' }}>
                          {ch.status}
                        </span>
                        <span className="r" style={{ minWidth: '120px' }}>
                          {ch.prizePool}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div style={{ padding: '24px 0', color: 'var(--mut)', fontSize: '14px' }}>
                    No live challenges happening currently. Check back soon!
                  </div>
                )}
              </div>
            </div>

            <div className="sec">
              <div className="w">
                <div className="hd">
                  <div>
                    <p className="lbl">Featured challenges</p>
                    <h2>Selected by the Admin team</h2>
                  </div>
                  <a onClick={() => navigateTo('explore')}>Explore all →</a>
                </div>
                {challenges.length > 0 ? (() => {
                  const featured = challenges[0];
                  return (
                  <div className="fg">
                    <div
                      className={`cov big ${featured.coverImage ? 'has-custom-img' : ''}`}
                      style={
                        featured.coverImage
                          ? {
                              backgroundImage: `linear-gradient(rgba(0,0,0,0.28), rgba(0,0,0,0.86)), url("${featured.coverImage}")`,
                              backgroundSize: 'cover',
                              backgroundPosition: 'center',
                            }
                          : undefined
                      }
                    >
                      <div>
                        <span className="dur">{featured.durationDisplay || 'Challenge'}</span>
                        <span className="st g" style={{ marginLeft: '8px' }}>
                          {featured.status}
                        </span>
                        <h2 style={{ margin: '10px 0 6px' }}>{featured.title}</h2>
                        <p className="mut">Prize pool {featured.prizePool} · Fee ₹{featured.registrationFee}</p>
                        <a
                          className="btn"
                          onClick={() => {
                            setSelectedChallenge(featured);
                            navigateTo('challenge');
                          }}
                          style={{ marginTop: '16px', cursor: 'pointer' }}
                        >
                          View challenge
                        </a>
                      </div>
                    </div>
                  </div>
                  );
                })() : (
                  <div style={{ padding: '30px 0', color: 'var(--mut)', fontSize: '14px' }}>
                    No featured challenges selected yet.
                  </div>
                )}
              </div>
            </div>

            <div className="sec">
              <div className="w two">
                <div>
                  <p className="lbl">Upcoming competitions</p>
                  <h2 style={{ marginBottom: '20px' }}>On the calendar</h2>
                  {challenges.length > 0 ? (
                    <ul className="ls">
                      {challenges.map((ch) => (
                        <li key={ch.id}>
                          <div>
                            <a onClick={() => { setSelectedChallenge(ch); navigateTo('challenge'); }}>
                              <b style={{ fontWeight: 500 }}>{ch.title}</b>
                            </a>
                            <small style={{ display: 'block', color: 'var(--mut)' }}>
                              {ch.durationDisplay || ch.durationType}
                            </small>
                          </div>
                          <span className="st g" style={{ marginLeft: 'auto' }}>
                            {ch.status}
                          </span>
                          <span className="r" style={{ minWidth: '120px' }}>
                            Fee: ₹{ch.registrationFee}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div style={{ padding: '20px 0', color: 'var(--mut)', fontSize: '14px' }}>
                      No competitions on the calendar yet.
                    </div>
                  )}
                </div>
                <div>
                  <p className="lbl">Featured hackathons</p>
                  <h2 style={{ marginBottom: '20px' }}>Build together</h2>
                  {hackathons.length > 0 ? (
                    <ul className="ls">
                      {hackathons.map((hk) => (
                        <li key={hk.id}>
                          <div>
                            <a onClick={() => navigateTo('hackathons')}>
                              <b style={{ fontWeight: 500 }}>{hk.title}</b>
                            </a>
                            <small style={{ display: 'block', color: 'var(--mut)' }}>
                              {hk.format} · {hk.venue || 'Online'}
                            </small>
                          </div>
                          <span className="st up" style={{ marginLeft: 'auto' }}>
                            {hk.status}
                          </span>
                          <span className="r" style={{ minWidth: '120px' }}>
                            {hk.prizePool}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div style={{ padding: '20px 0', color: 'var(--mut)', fontSize: '14px' }}>
                      No hackathons scheduled yet.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="sec t">
              <div className="w">
                <div className="two" style={{ alignItems: 'center' }}>
                  <div>
                    <p className="lbl">Annual awards · Season 2026</p>
                    <h2 style={{ margin: '8px 0 14px' }}>
                      Seven awards. Evaluated by experts, and one chosen by you.
                    </h2>
                    <p className="mut" style={{ marginBottom: '22px', maxWidth: '50ch' }}>
                      Nominees are published by the Admin. Public voting is free and requires a quick verification.
                    </p>
                    <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                      <a className="btn" onClick={() => navigateTo('voting')}>
                        Vote now
                      </a>
                      <a className="btn gh" onClick={() => navigateTo('awards')}>
                        See categories
                      </a>
                    </div>
                  </div>
                  <div>
                    <span className="tag">Best UI Design</span>
                    <span className="tag">Best UX Design</span>
                    <span className="tag">Best Website Redesign</span>
                    <span className="tag">Best App Redesign</span>
                    <span className="tag">Innovation Award</span>
                    <span className="tag">Best Digital Experience</span>
                    <span className="tag">People’s Choice Award</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="sec">
              <div className="w">
                <div className="hd">
                  <div>
                    <p className="lbl">Recent winners</p>
                    <h2>Officially published</h2>
                  </div>
                  <a onClick={() => navigateTo('winners')}>View winners →</a>
                </div>
                {allWinnersData.length > 0 ? (
                  <div className="win">
                    {allWinnersData.slice(0, 3).map((w: any, idx: number) => {
                      const thumbUrl =
                        w.coverUrl ||
                        w.thumbnail ||
                        challenges.find((c: any) => c.id === w.challengeId || c.code === w.challengeCode || c.title === w.challengeTitle)?.coverImage ||
                        hackathons.find((h: any) => h.id === w.hackathonId || h.code === w.challengeCode || h.title === w.challengeTitle)?.coverImage ||
                        null;
                      return (
                        <div key={w.id || idx}>
                          <div
                            className={`cov ${thumbUrl ? 'has-custom-img' : (idx === 1 ? 'c2' : idx === 2 ? 'c3' : '')}`}
                            style={{ height: '210px', marginBottom: '12px', overflow: 'hidden' }}
                          >
                            {thumbUrl && (
                              <img
                                src={thumbUrl}
                                alt={w.title || w.challengeTitle || 'Winner'}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                              />
                            )}
                          </div>
                          <p className="lbl">{w.category} · {w.status}</p>
                          <h3 style={{ margin: '4px 0' }}>{w.title}</h3>
                          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                            <span style={{ fontWeight: 600 }}>{w.contender?.name}</span>
                          </div>
                          <a className="btn gh s" onClick={() => navigateTo('winners')}>
                            View details
                          </a>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ padding: '30px 0', color: 'var(--mut)', fontSize: '14px' }}>
                    No winners published yet. Official competition winners will be announced here once evaluations are completed.
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ================= SECTION 2: EXPLORE CHALLENGES ================= */}
        {activeHash === 'explore' && (
          <section id="explore">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Explore challenges</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 12px' }}>
                Every challenge, published by the Admin.
              </h1>
              <p className="mut" style={{ maxWidth: '56ch', marginBottom: '28px' }}>
                Read everything without signing in. You’ll only be asked to sign in when you register.
              </p>

              <div className="bar2">
                <input
                  className="in"
                  style={{ width: '100%', maxWidth: '420px' }}
                  placeholder="Search challenges"
                  aria-label="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Status Filter Chips (Requirement 1.1 & 3.1) */}
              <div className="chips">
                {['All', 'Live', 'Upcoming', 'Closing Soon', 'Completed'].map((s) => (
                  <button
                    key={s}
                    aria-pressed={selectedStatus === s}
                    onClick={() => setSelectedStatus(s)}
                    style={{
                      cursor: 'pointer',
                      ...(selectedStatus === s
                        ? { background: 'rgba(52, 245, 197, 0.18)', borderColor: '#34f5c5', color: '#34f5c5', fontWeight: 700 }
                        : {}),
                    }}
                  >
                    {s}
                  </button>
                ))}
              </div>

              {/* Duration Filter Chips (Requirement 1) */}
              <div className="chips">
                {['All', 'Hourly', 'Daily', 'Weekly', 'Monthly', 'Yearly', 'UI Design', 'UX Design'].map((d) => (
                  <button
                    key={d}
                    aria-pressed={selectedDuration === d}
                    onClick={() => setSelectedDuration(d)}
                  >
                    {d}
                  </button>
                ))}
              </div>

              <div className="chips">
                {['Any participation', 'Individual', 'Team'].map((p) => (
                  <button
                    key={p}
                    aria-pressed={selectedParticipation === p}
                    className={selectedParticipation === p ? 'active' : ''}
                    onClick={() => setSelectedParticipation(p)}
                    style={{
                      cursor: 'pointer',
                      ...(selectedParticipation === p
                        ? { background: 'rgba(52, 245, 197, 0.18)', borderColor: '#34f5c5', color: '#34f5c5', fontWeight: 700 }
                        : {}),
                    }}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: '16px' }}>
                {challenges.length > 0 ? (
                  challenges
                    .filter((c) => {
                      if (c.status === 'ARCHIVED' || c.isPublished === false) return false;
                      if (searchQuery) {
                        const sq = searchQuery.toLowerCase();
                        const titleMatch = (c.title || '').toLowerCase().includes(sq);
                        const codeMatch = (c.code || '').toLowerCase().includes(sq);
                        const catMatch = (c.categoryName || '').toLowerCase().includes(sq);
                        if (!titleMatch && !codeMatch && !catMatch) return false;
                      }

                      const now = new Date();
                      const deadline = c.challengeEnd || c.submissionDeadline;
                      const isExpired = (deadline && now > new Date(deadline)) || c.status === 'COMPLETED' || c.status === 'SUBMISSION_CLOSED';
                      const isClosingSoon = !isExpired && ((deadline && new Date(deadline).getTime() - now.getTime() <= 48 * 3600000) || c.durationType === 'HOURLY' || c.isClosingSoon);

                      if (selectedStatus === 'Live') {
                        if (isExpired || (c.status !== 'LIVE' && c.status !== 'REGISTRATION_OPEN')) return false;
                      } else if (selectedStatus === 'Upcoming') {
                        if (isExpired || c.status !== 'UPCOMING') return false;
                      } else if (selectedStatus === 'Closing Soon') {
                        if (isExpired || !isClosingSoon) return false;
                      } else if (selectedStatus === 'Completed') {
                        if (!isExpired && c.status !== 'COMPLETED') return false;
                      }

                      if (selectedDuration !== 'All') {
                        const durType = (c.durationType || '').toUpperCase();
                        const durDisp = (c.durationDisplay || '').toLowerCase();
                        const cat = (c.categoryName || '').toLowerCase();
                        const target = selectedDuration.toLowerCase();
                        const matchesDuration = durType === target.toUpperCase() || durDisp.includes(target) || cat.includes(target);
                        if (!matchesDuration) return false;
                      }

                      if (selectedParticipation === 'Individual') {
                        const pType = (c.participationType || '').toLowerCase();
                        const isIndividual = (c.minTeamSize != null && c.minTeamSize <= 1) || pType.includes('solo') || pType.includes('individual');
                        if (!isIndividual) return false;
                      } else if (selectedParticipation === 'Team') {
                        const pType = (c.participationType || '').toLowerCase();
                        const isTeam = (c.maxTeamSize != null && c.maxTeamSize > 1) || pType.includes('team') || pType.includes('group') || pType.includes('2–4') || pType.includes('2-4');
                        if (!isTeam) return false;
                      }
                      return true;
                    })
                    .map((c, i) => {
                      const now = new Date();
                      const deadline = c.challengeEnd || c.submissionDeadline;
                      const isExpired = (deadline && now > new Date(deadline)) || c.status === 'COMPLETED' || c.status === 'SUBMISSION_CLOSED';
                      const isClosingSoon = !isExpired && ((deadline && new Date(deadline).getTime() - now.getTime() <= 48 * 3600000) || c.durationType === 'HOURLY' || c.isClosingSoon);

                      let displayStatus = isExpired ? 'Completed' : (c.status === 'LIVE' || c.status === 'REGISTRATION_OPEN' ? 'Live' : (c.status === 'UPCOMING' ? 'Upcoming' : c.status));

                      return (
                        <div key={c.id} className="lst">
                          <div
                            className={`cov ${c.coverImage ? 'has-custom-img' : (i % 3 === 1 ? 'c2' : i % 3 === 2 ? 'c3' : '')}`}
                            style={
                              c.coverImage
                                ? {
                                    overflow: 'hidden',
                                    position: 'relative',
                                  }
                                : undefined
                            }
                          >
                            {c.coverImage && (
                              <img
                                src={c.coverImage}
                                alt={c.title}
                                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: 'inherit' }}
                              />
                            )}
                          </div>
                          <div>
                            <span className="dur">{c.durationDisplay || (c.durationType ? `${c.durationType.toLowerCase()} challenge` : 'Daily challenge')}</span>
                            <span className={`st ${displayStatus === 'Live' ? 'live' : displayStatus === 'Upcoming' ? 'up' : displayStatus === 'Completed' ? 'mut' : 'g'}`} style={{ marginLeft: '8px' }}>
                              {displayStatus}
                            </span>
                            {isClosingSoon && (
                              <span className="st" style={{ marginLeft: '8px', background: 'rgba(255, 149, 0, 0.2)', color: '#ff9500', border: '1px solid rgba(255, 149, 0, 0.4)', fontWeight: 700 }}>
                                ⏳ Closing soon
                              </span>
                            )}
                            <h2 style={{ fontSize: '24px', marginTop: '6px' }}>{c.title}</h2>
                            <p className="mut" style={{ margin: '2px 0 0' }}>
                              Admin · Portfolio Builders · {c.categoryName}
                            </p>
                            <p>{c.description}</p>
                            <div className="meta">
                              <span>
                                Participation <b>{c.participationType || 'Individual'}</b>
                              </span>
                              <span>
                                Prize <b>{c.prizePool || '₹50,000'}</b>
                              </span>
                              <span>
                                Fee <b>₹{c.registrationFee || 149}</b>
                              </span>
                              <span>
                                Submissions <b>{c.submissions?.length || 0}</b>
                              </span>
                            </div>
                          </div>
                          <div className="r">
                            <p className="lbl">Status</p>
                            <b>{isExpired ? 'Closed (Deadline Exceeded)' : (isClosingSoon ? 'Closing soon' : (c.status === 'LIVE' ? 'Active Live Sprint' : 'Upcoming Registration'))}</b>
                            <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                              <a
                                className="btn"
                                onClick={() => {
                                  setSelectedChallenge(c);
                                  navigateTo('challenge');
                                }}
                                style={{ padding: '8px 16px', fontSize: '13px' }}
                              >
                                View details
                              </a>
                            </div>
                          </div>
                        </div>
                      );
                    })
                ) : (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)', marginTop: '20px' }}>
                    <h3 style={{ marginBottom: '8px' }}>No Challenges Published Yet</h3>
                    <p className="mut" style={{ fontSize: '14px', maxWidth: '480px', margin: '0 auto' }}>
                      There are currently no active or upcoming challenges published by the administration. Please check back soon.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 3: CHALLENGE DETAILS ================= */}
        {activeHash === 'challenge' && (() => {
          const rawActive = selectedChallenge || (challenges.length > 0 ? challenges[0] : null);

          if (!rawActive) {
            return (
              <section id="challenge">
                <div className="w" style={{ paddingTop: '44px' }}>
                  <a className="mut" onClick={() => navigateTo('explore')} style={{ cursor: 'pointer' }}>
                    ← Back to challenges
                  </a>
                  <div style={{ padding: '80px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)', marginTop: '24px' }}>
                    <h3 style={{ marginBottom: '8px' }}>No Challenge Selected</h3>
                    <p className="mut" style={{ fontSize: '14px', maxWidth: '480px', margin: '0 auto 20px' }}>
                      There are currently no active challenges published by the administration.
                    </p>
                    <button className="btn pr" onClick={() => navigateTo('explore')}>
                      Explore Challenges
                    </button>
                  </div>
                </div>
                <div style={{ height: '70px' }}></div>
              </section>
            );
          }

          const activeChallenge = {
            ...rawActive,
            title: rawActive.title || 'Challenge Details',
            durationDisplay: rawActive.durationDisplay || rawActive.durationType || 'Daily',
            status: rawActive.status || 'LIVE',
            categoryName: rawActive.categoryName || 'Design',
            participationType: rawActive.participationType || 'Individual or Team',
            prizePool: rawActive.prizePool || '₹0',
            registrationFee: rawActive.registrationFee ?? 0,
            overview: rawActive.overview || rawActive.description || 'No overview provided.',
            objectives: (Array.isArray(rawActive.objectives) && rawActive.objectives.length > 0)
              ? rawActive.objectives
              : typeof rawActive.objectives === 'string' && rawActive.objectives.trim()
              ? rawActive.objectives.split('\n').filter(Boolean)
              : ['See project overview and guidelines for details.'],
            eligibility: (Array.isArray(rawActive.eligibility) && rawActive.eligibility.length > 0)
              ? rawActive.eligibility
              : typeof rawActive.eligibility === 'string' && rawActive.eligibility.trim()
              ? rawActive.eligibility.split('\n').filter(Boolean)
              : ['Open to all eligible participants.'],
          };

          return (
            <section id="challenge">
              <div className="w" style={{ paddingTop: '44px' }}>
                <a className="mut" onClick={() => navigateTo('explore')} style={{ cursor: 'pointer' }}>
                  ← Back to challenges
                </a>
                <div
                  className={`cov ban ${activeChallenge.coverImage ? 'has-custom-img' : ''}`}
                  style={{
                    marginTop: '18px',
                    ...(activeChallenge.coverImage
                      ? {
                          backgroundImage: `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.8)), url("${activeChallenge.coverImage}")`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : {}),
                  }}
                >
                  <div>
                    <span className="dur">{activeChallenge.durationDisplay || activeChallenge.durationType || 'Daily challenge'}</span>
                    <span className="st g" style={{ marginLeft: '8px' }}>
                      {activeChallenge.status?.replace(/_/g, ' ') || 'Live'}
                    </span>
                    <h1 style={{ marginTop: '10px', fontSize: 'clamp(30px, 4vw, 44px)' }}>
                      {activeChallenge.title}
                    </h1>
                  </div>
                </div>
                <p className="mut">Published by Admin · Portfolio Builders · {activeChallenge.categoryName || 'Design'}</p>

                <div className="sch">
                  <div>
                    <small>Duration</small>{activeChallenge.durationDisplay || activeChallenge.durationType || 'Daily · 24 hours'}
                  </div>
                  <div>
                    <small>Participation</small>{activeChallenge.participationType || 'Individual / Team'}
                  </div>
                  <div>
                    <small>Status</small>
                    <b>{activeChallenge.status === 'LIVE' ? 'Ends in 2 days' : activeChallenge.status?.replace(/_/g, ' ') || 'Open'}</b>
                  </div>
                  <div>
                    <small>Fee</small>₹{activeChallenge.registrationFee ?? 149}
                  </div>
                  <div>
                    <small>Prize pool</small>{activeChallenge.prizePool || '₹50,000'}
                  </div>
                  <div>
                    <small>Submission deadline</small>{activeChallenge.submissionDeadline && !isNaN(new Date(activeChallenge.submissionDeadline).getTime()) ? new Date(activeChallenge.submissionDeadline).toLocaleDateString() : 'Closing soon'}
                  </div>
                </div>

                <div className="dg">
                  <div>
                    <article>
                      <h3>Overview and problem</h3>
                      <p className="mut">
                        {activeChallenge.overview || activeChallenge.description || 'Redesign and prototype an end-to-end user experience meeting all evaluation standards.'}
                      </p>
                    </article>
                    <article>
                      <h3>Objectives</h3>
                      <ul>
                        {(Array.isArray(activeChallenge.objectives)
                          ? activeChallenge.objectives
                          : typeof activeChallenge.objectives === 'string'
                          ? activeChallenge.objectives.split('\n')
                          : [
                              'Reduce steps and cognitive load.',
                              'Explain trust and security clearly.',
                              'Prototype the complete happy path.',
                            ]
                        )
                          .filter(Boolean)
                          .map((obj: string, i: number) => (
                            <li key={i}>{obj}</li>
                          ))}
                      </ul>
                    </article>
                    <article>
                      <h3>Eligibility, participation and rules</h3>
                      <ul>
                        {(Array.isArray(activeChallenge.eligibility)
                          ? activeChallenge.eligibility
                          : typeof activeChallenge.eligibility === 'string'
                          ? activeChallenge.eligibility.split('\n')
                          : [
                              'Open to students and professionals worldwide.',
                              'Individual or team. Team size: minimum 2, maximum 4.',
                              'Original work only. One submission, before the deadline.',
                            ]
                        )
                          .filter(Boolean)
                          .map((rule: string, i: number) => (
                            <li key={i}>{rule}</li>
                          ))}
                      </ul>
                    </article>
                    <article>
                      <h3>Evaluation criteria</h3>
                      <div className="cr">
                        <span>User flow</span>
                        <div className="bar">
                          <i style={{ width: '30%' }}></i>
                        </div>
                        <span>30</span>
                      </div>
                      <div className="cr">
                        <span>Visual design</span>
                        <div className="bar">
                          <i style={{ width: '25%' }}></i>
                        </div>
                        <span>25</span>
                      </div>
                      <div className="cr">
                        <span>Research</span>
                        <div className="bar">
                          <i style={{ width: '25%' }}></i>
                        </div>
                        <span>25</span>
                      </div>
                      <div className="cr">
                        <span>Presentation</span>
                        <div className="bar">
                          <i style={{ width: '20%' }}></i>
                        </div>
                        <span>20</span>
                      </div>
                    </article>
                    <article style={{ border: 0 }}>
                      <h3>Prizes</h3>
                      <p className="mut">{activeChallenge.prizePool ? `Prize pool ${activeChallenge.prizePool} plus certificates and recognition for finalists.` : '1st ₹25,000 · 2nd ₹15,000 · 3rd ₹10,000, plus certificates for finalists.'}</p>
                    </article>
                  </div>

                  <aside className="gl reg">
                    <span className="st" style={{ background: 'rgba(159, 203, 176, 0.15)', color: 'var(--sg)', borderColor: 'rgba(159, 203, 176, 0.3)' }}>
                      Public View Only
                    </span>
                    <p style={{ fontSize: '28px', fontWeight: 600, margin: '12px 0 4px' }}>
                      {activeChallenge.prizePool || '₹50,000'}
                    </p>
                    <p className="mut" style={{ marginBottom: '14px' }}>
                      Prize pool · Public Directory
                    </p>
                    <div className="kv">
                      <span>Format</span>{activeChallenge.participationType || 'Individual / Team'}
                    </div>
                    <div className="kv">
                      <span>Duration</span>{activeChallenge.durationDisplay || activeChallenge.durationType || 'Daily challenge'}
                    </div>
                    <div className="kv">
                      <span>Status</span>{activeChallenge.status?.replace(/_/g, ' ') || 'Open'}
                    </div>
                    <div className="kv" style={{ border: 0 }}>
                      <span>Fee</span>₹{activeChallenge.registrationFee ?? 149}
                    </div>
                    <div style={{ marginTop: '16px', padding: '14px', borderRadius: '12px', background: 'rgba(255, 255, 255, 0.04)', border: '1px solid var(--ln)', fontSize: '13px', color: 'var(--mut)', lineHeight: 1.5 }}>
                      <strong style={{ color: 'var(--ink)', display: 'block', marginBottom: '4px' }}>Public Preview Mode</strong>
                      Registration is managed inside the Participant Portal. Public visitors can explore briefs, criteria, and prizes without registering.
                    </div>
                  </aside>
                </div>
              </div>
            </section>
          );
        })()}

        {/* ================= SECTION 4: HACKATHONS ================= */}
        {/* ================= SECTION: HACKATHON FULL DETAILS ================= */}
        {activeHash === 'hackathon-detail' && (() => {
          const rawActive = selectedHackathonForDetails || (hackathons.length > 0 ? hackathons[0] : null);
          if (!rawActive) {
            return (
              <section id="hackathon-detail">
                <div className="w" style={{ paddingTop: '60px', textAlign: 'center' }}>
                  <p className="mut">No hackathon selected.</p>
                  <button className="btn gh s" onClick={() => navigateTo('hackathons')} style={{ marginTop: '12px' }}>
                    ← Back to Hackathons
                  </button>
                </div>
              </section>
            );
          }

          return (
            <section id="hackathon-detail">
              <div className="w" style={{ paddingTop: '44px' }}>
                <a className="mut" onClick={() => navigateTo('hackathons')} style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  ← Back to Hackathons
                </a>

                {/* Banner Hero with Admin Cover Image */}
                <div
                  className={`cov ban ${rawActive.coverImage ? 'has-custom-img' : 'c4'}`}
                  style={{
                    marginTop: '18px',
                    ...(rawActive.coverImage
                      ? {
                          backgroundImage: `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.85)), url("${rawActive.coverImage}")`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : {}),
                  }}
                >
                  <div>
                    <span className="dur">{rawActive.format || 'Online'} {rawActive.venue ? `· ${rawActive.venue}` : ''}</span>
                    <span className="st g" style={{ marginLeft: '8px' }}>
                      {rawActive.status ? rawActive.status.replace(/_/g, ' ') : 'Live'}
                    </span>
                    <h1 style={{ marginTop: '10px', fontSize: 'clamp(30px, 4vw, 44px)' }}>
                      {rawActive.title}
                    </h1>
                  </div>
                </div>
                <p className="mut">Published by Admin · Portfolio Builders · {rawActive.categoryName || 'Open Category'}</p>

                {/* Schedule & Key Metadata Bar */}
                <div className="sch" style={{ marginTop: '20px' }}>
                  <div>
                    <small>Format</small>{rawActive.format || '100% Online'}
                  </div>
                  <div>
                    <small>Team Size</small><b>{rawActive.minTeamSize || 2}–{rawActive.maxTeamSize || 4} Members</b>
                  </div>
                  <div>
                    <small>Status</small>
                    <b>{rawActive.status ? rawActive.status.replace(/_/g, ' ') : 'Live'}</b>
                  </div>
                  <div>
                    <small>Prize Pool</small>
                    <b style={{ color: '#34f5c5' }}>{rawActive.prizePool || '₹1,00,000'}</b>
                  </div>
                  <div>
                    <small>Event Start</small>
                    {rawActive.eventStart ? new Date(rawActive.eventStart).toLocaleDateString() : 'Scheduled'}
                  </div>
                  <div>
                    <small>Submission Deadline</small>
                    {rawActive.eventEnd ? new Date(rawActive.eventEnd).toLocaleDateString() : 'Open'}
                  </div>
                </div>

                {/* Full Details Content */}
                <div className="dg" style={{ marginTop: '30px' }}>
                  <div>
                    <h2>About the Hackathon</h2>
                    <p style={{ lineHeight: 1.7, fontSize: '15px', color: '#c4d6cb', marginTop: '10px' }}>
                      {rawActive.description || 'Join elite innovators, designers, and developers to build groundbreaking solutions in this intensive hackathon event.'}
                    </p>

                    <h2 style={{ marginTop: '30px' }}>Problem Statement & Tracks</h2>
                    <div style={{ background: 'var(--p)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '20px', marginTop: '12px' }}>
                      <p style={{ margin: 0, lineHeight: 1.6, color: '#e6ece8' }}>
                        {rawActive.problemStatement || 'Participants will design and build high-impact digital solutions addressing industry challenges. Deliverables include live interactive prototype, GitHub source code, and recorded video walkthrough.'}
                      </p>
                    </div>

                    <h2 style={{ marginTop: '30px' }}>Competition Guidelines</h2>
                    <ul className="bul" style={{ marginTop: '12px', lineHeight: 1.8 }}>
                      <li>Teams must comprise {rawActive.minTeamSize || 2} to {rawActive.maxTeamSize || 4} registered members.</li>
                      <li>All code and designs must be newly created during the official hackathon duration.</li>
                      <li>Submissions require complete functional demo links, architecture overview, and presentation decks.</li>
                      <li>Submissions are evaluated by expert judges on Visual Design, UX Architecture, Technical Feasibility, and Creativity.</li>
                    </ul>
                  </div>

                  <aside>
                    <div className="gl" style={{ padding: '24px', position: 'sticky', top: '100px' }}>
                      <span className="lbl">Hackathon Overview</span>
                      <h3 style={{ margin: '8px 0 16px', fontSize: '18px' }}>Event Summary</h3>
                      <div className="kv">
                        <span>Event Code</span>
                        <b>{rawActive.code || 'HK-2026'}</b>
                      </div>
                      <div className="kv">
                        <span>Category</span>
                        {rawActive.categoryName || 'Innovation'}
                      </div>
                      <div className="kv">
                        <span>Evaluation Mode</span>
                        Rubric Jury + Public Voting
                      </div>
                      <div className="kv">
                        <span>Award Podium</span>
                        Top 3 Finalists Recognized
                      </div>
                      <div className="kv" style={{ border: 0 }}>
                        <span>Registration</span>
                        ₹{rawActive.registrationFee || 199} (via Participant Portal)
                      </div>

                      <button
                        className="btn gh"
                        onClick={() => navigateTo('hackathons')}
                        style={{ width: '100%', marginTop: '18px', justifyContent: 'center' }}
                      >
                        ← Back to all hackathons
                      </button>
                    </div>
                  </aside>
                </div>
              </div>
              <div style={{ height: '70px' }}></div>
            </section>
          );
        })()}

        {activeHash === 'hackathons' && (() => {
          const filteredHackathons = hackathons.filter((h) => {
            if (h.status === 'ARCHIVED' || h.isPublished === false) return false;
            const now = new Date();
            const deadline = h.eventEnd || h.submissionDeadline;
            const isExpired = (deadline && now > new Date(deadline)) || h.status === 'COMPLETED' || h.status === 'SUBMISSION_CLOSED';

            if (selectedHackathonFilter === 'All') return true;
            const st = (h.status || '').toUpperCase();
            if (selectedHackathonFilter === 'Online') return (h.format || '').toUpperCase() === 'ONLINE';
            if (selectedHackathonFilter === 'Upcoming') return (st === 'UPCOMING' || st === 'STARTING_SOON') && !isExpired;
            if (selectedHackathonFilter === 'Live') return (st === 'LIVE' || st === 'REGISTRATION_OPEN') && !isExpired;
            if (selectedHackathonFilter === 'Completed') return isExpired || st === 'COMPLETED';
            return true;
          });

          return (
            <section id="hackathons">
              <div className="w" style={{ paddingTop: '60px' }}>
                <p className="lbl">Hackathons</p>
                <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 26px' }}>
                  Build with a team, 100% online.
                </h1>
                <div className="chips">
                  {['All', 'Online', 'Upcoming', 'Live', 'Completed'].map((tab) => (
                    <button
                      key={tab}
                      aria-pressed={selectedHackathonFilter === tab}
                      onClick={() => setSelectedHackathonFilter(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                <div style={{ marginTop: '16px' }}>
                  {filteredHackathons.length > 0 ? (
                    filteredHackathons.map((h, i) => (
                      <div key={h.id} className="lst">
                        <div
                          className={`cov ${h.coverImage ? 'has-custom-img' : (i === 0 ? 'c4' : i === 1 ? 'c2' : 'c3')}`}
                          style={
                            h.coverImage
                              ? {
                                  overflow: 'hidden',
                                  position: 'relative',
                                }
                              : undefined
                          }
                        >
                          {h.coverImage && (
                            <img
                              src={h.coverImage}
                              alt={h.title}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', borderRadius: 'inherit' }}
                            />
                          )}
                        </div>
                        <div>
                          <span className="dur">
                            {h.format} {h.venue ? `· ${h.venue}` : ''}
                          </span>
                          <span className="st g" style={{ marginLeft: '8px' }}>
                            {h.status ? h.status.replace(/_/g, ' ') : 'Scheduled'}
                          </span>
                          <h2 style={{ fontSize: '24px', marginTop: '6px' }}>{h.title}</h2>
                          <p className="mut" style={{ margin: '2px 0 0' }}>
                            Admin · Portfolio Builders · {h.categoryName || 'Open Category'}
                          </p>
                          <p>{h.description}</p>
                          <div className="meta">
                            <span>
                              Team <b>2–4</b>
                            </span>
                            <span>
                              Format <b>{h.format}</b>
                            </span>
                            <span>
                              Prize pool <b>{h.prizePool}</b>
                            </span>
                          </div>
                        </div>
                        <div className="r">
                          <p className="lbl">Status</p>
                          <b>{h.status ? h.status.replace(/_/g, ' ') : 'Scheduled'}</b>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                            <button
                              type="button"
                              className="btn"
                              onClick={() => {
                                setSelectedHackathonForDetails(h);
                                setActiveHash('hackathon-detail');
                              }}
                              style={{ padding: '7px 16px', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
                            >
                              View Details →
                            </button>
                            <span className="st" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--sg)', border: '1px solid var(--ln)', textAlign: 'center', display: 'inline-block', padding: '4px 10px', borderRadius: '6px', fontSize: '12px' }}>
                              Public Schedule
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '48px 0', textAlign: 'center', color: 'var(--mut)' }}>
                      <p style={{ fontSize: '16px' }}>No hackathons match the <strong>{selectedHackathonFilter}</strong> filter.</p>
                      <button
                        className="btn gh s"
                        onClick={() => setSelectedHackathonFilter('All')}
                        style={{ marginTop: '12px' }}
                      >
                        Reset to All
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div style={{ height: '70px' }}></div>
            </section>
          );
        })()}

        {/* ================= SECTION 5: ANNUAL AWARDS ================= */}
        {activeHash === 'awards' && (
          <section id="awards">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Annual Awards · Season 2026</p>
              <h1 style={{ margin: '8px 0 18px', maxWidth: '18ch' }}>Recognition that has been earned.</h1>
              <p className="mut" style={{ maxWidth: '60ch', marginBottom: '34px' }}>
                An annual programme created by the Admin. Categories, nominees, voting rules and results are all published here.
              </p>
              <div className="stp" style={{ maxWidth: '820px' }}>
                <span className="d">Nominations · to 20 Nov</span>
                <span className="d">Judging · 21–30 Nov</span>
                <span>Public voting · 1–10 Dec</span>
                <span>Winners · 15 Dec</span>
              </div>
            </div>

            <div className="sec" style={{ marginTop: '50px' }}>
              <div className="w">
                <h2 style={{ marginBottom: '10px' }}>Award categories</h2>
                <div className="row">
                  <span className="n">01</span>
                  <div>
                    <h3>Best UI Design</h3>
                    <span className="mut" style={{ fontSize: '13px' }}>
                      Official Evaluation
                    </span>
                  </div>
                  <p className="mut">Visual craft, systems and polish.</p>
                  <span className="mut" style={{ fontSize: '13px' }}>
                    12 nominees
                  </span>
                  <span className="st g">Nominees published</span>
                </div>
                <div className="row">
                  <span className="n">02</span>
                  <div>
                    <h3>Best UX Design</h3>
                    <span className="mut" style={{ fontSize: '13px' }}>
                      Official Evaluation
                    </span>
                  </div>
                  <p className="mut">Research, flows and problem solving.</p>
                  <span className="mut" style={{ fontSize: '13px' }}>
                    10 nominees
                  </span>
                  <span className="st g">Nominees published</span>
                </div>
                <div className="row">
                  <span className="n">03</span>
                  <div>
                    <h3>Best Website Redesign</h3>
                    <span className="mut" style={{ fontSize: '13px' }}>
                      Official Evaluation
                    </span>
                  </div>
                  <p className="mut">A public-facing site improved with evidence.</p>
                  <span className="mut" style={{ fontSize: '13px' }}>
                    9 nominees
                  </span>
                  <span className="st g">Nominees published</span>
                </div>
                <div className="row">
                  <span className="n">04</span>
                  <div>
                    <h3>People’s Choice Award</h3>
                    <span className="mut" style={{ fontSize: '13px' }}>
                      Public choice
                    </span>
                  </div>
                  <p className="mut">Chosen by free, verified public voting.</p>
                  <span className="mut" style={{ fontSize: '13px' }}>
                    Nominees published
                  </span>
                  <span className="st up">Voting open</span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= SECTION 6: PUBLIC VOTING ================= */}
        {activeHash === 'voting' && (() => {
          // Available categories (from DB or fallbacks) - Exactly 4 requested categories
          const availableCategories = votingCategories.length > 0 ? votingCategories : [
            { id: 'cat-pc-ui', name: 'People’s Choice · UI' },
            { id: 'cat-best-ux', name: 'Best UX Design' },
            { id: 'cat-design-excellence', name: 'Design Excellence' },
            { id: 'cat-hackathon', name: 'Hackathon' },
          ];

          const currentCat = availableCategories.find((c: any) => c.id === selectedVotingCategoryId) || availableCategories[0];
          const hasVotedInCat = userVotes.some(
            (v) => (v.categoryId && v.categoryId === currentCat.id)
          );

          // Nominees for the selected category (Finalists designated by Admin for public voting)
          const nomineesForCat = (currentCat?.nominations && currentCat.nominations.length > 0)
            ? currentCat.nominations.map((n: any, idx: number) => {
                const subFiles = n.submission?.files || [];
                const thumbFile = subFiles.find((f: any) => f.fileType === 'thumbnail');
                const thumbnailUrl = n.submission?.thumbnailUrl || thumbFile?.fileUrl || null;
                const imgScreenshots = subFiles.filter((f: any) =>
                  f.fileType !== 'thumbnail' &&
                  (f.fileType?.startsWith('image') || (f.fileUrl && f.fileUrl.match(/\.(jpeg|jpg|gif|png|webp|svg)/i)))
                );
                const videoFile = subFiles.find((f: any) =>
                  f.fileType?.startsWith('video') || (f.fileUrl && f.fileUrl.match(/\.(mp4|webm|mov)/i))
                );
                const finalVideoUrl = n.submission?.videoUrl || videoFile?.fileUrl || null;
                const score = n.submission?.publishedScore || (idx === 0 ? 96 : idx === 1 ? 93 : 89);
                const rank = n.submission?.publishedRank || idx + 1;

                const isGroup = Boolean(
                  n.isGroup ||
                  n.submission?.teamId ||
                  n.submission?.team ||
                  n.nomineeName?.toLowerCase().includes('team') ||
                  (n.submission?.challenge?.minTeamSize && n.submission.challenge.minTeamSize > 1)
                );
                const uniqueId = isGroup
                  ? (n.submission?.team?.code || (n.submission?.teamId ? `UID-TM-${n.submission.teamId.slice(-5).toUpperCase()}` : `UID-TM-${n.id.slice(-5).toUpperCase()}`))
                  : (n.submission?.user?.id ? `UID-PART-${n.submission.user.id.slice(-6).toUpperCase()}` : `UID-PART-${n.id.slice(-6).toUpperCase()}`);
                const blindNomineeName = isGroup ? `Team #${uniqueId}` : `Participant #${uniqueId}`;

                return {
                  id: n.id,
                  name: blindNomineeName,
                  uniqueId,
                  isGroup,
                  title: n.nomineeTitle || n.submission?.title || 'Design Work',
                  category: currentCat.name,
                  categoryId: currentCat.id,
                  description: n.description || n.submission?.detailedWriteup || n.submission?.shortDescription || 'Selected as official finalist for public voting.',
                  demoUrl: n.submission?.demoUrl || 'https://prototype.dev/preview/project-preview',
                  githubUrl: n.submission?.githubUrl || null,
                  videoUrl: finalVideoUrl,
                  thumbnailUrl,
                  files: subFiles,
                  screenshots: imgScreenshots,
                  score,
                  rank,
                  coverClass: idx === 0 ? 'c3' : idx === 1 ? 'c2' : 'c4',
                  challengeTitle: n.submission?.challenge?.title || n.submission?.hackathon?.title || 'Design & Engineering Challenge',
                };
              })
            : [];

          const votingSteps = [
            { step: 1, label: 'Pick a category' },
            { step: 2, label: 'Browse nominees' },
            { step: 3, label: 'View the work' },
            { step: 4, label: 'Vote' },
            { step: 5, label: 'Verify' },
            { step: 6, label: 'Confirmed' },
          ];

          return (
            <section id="voting">
              <div className="w" style={{ paddingTop: '60px' }}>
                <div className="two" style={{ alignItems: 'end' }}>
                  <div>
                    <p className="lbl">Public Choice Awards · 2026</p>
                    <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 14px' }}>
                      Vote for the work you admire.
                    </h1>
                    <p className="mut" style={{ maxWidth: '52ch' }}>
                      Follow the 6-step public voting process. Voting is free and verified with email OTP to ensure 100% genuine results.
                    </p>
                  </div>
                  <div className="gl" style={{ padding: '22px' }}>
                    <span className="st g">Voting open</span>
                    <div className="kv" style={{ marginTop: '12px' }}>
                      <span>Opens</span>1 Dec, 9:00 AM
                    </div>
                    <div className="kv">
                      <span>Closes</span>10 Dec, 6:00 PM
                    </div>
                    <div className="kv" style={{ border: 0 }}>
                      <span>Categories</span>{availableCategories.length} available
                    </div>
                  </div>
                </div>

                {/* 6-step workflow bar */}
                <div className="stp" style={{ margin: '40px 0 0', maxWidth: '860px' }}>
                  {votingSteps.map((s) => {
                    const isDone = votingActiveStep >= s.step || (s.step === 6 && hasVotedInCat);
                    return (
                      <span
                        key={s.step}
                        className={isDone ? 'd' : ''}
                        style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                        onClick={() => {
                          if (s.step === 1) {
                            setVotingActiveStep(1);
                          } else if (s.step === 2) {
                            setVotingActiveStep(2);
                          } else if (s.step === 3 && selectedNominee) {
                            setVotingActiveStep(3);
                            navigateTo('nominee');
                          } else if (s.step === 4 && selectedNominee) {
                            setVotingActiveStep(4);
                            openVoteModal(selectedNominee);
                          } else if (s.step === 5) {
                            setVotingActiveStep(5);
                            setVoteStep('s2');
                            setVotingModalOpen(true);
                          } else if (s.step === 6 && hasVotedInCat) {
                            setVotingActiveStep(6);
                            setVoteStep('s3');
                            setVotingModalOpen(true);
                          }
                        }}
                      >
                        {s.step}. {s.label}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Step 1: Pick a category */}
              <div className="w" style={{ marginTop: '36px' }}>
                <p className="lbl" style={{ marginBottom: '12px' }}>Step 1: Pick a category</p>
                <div className="chips">
                  {availableCategories.map((cat: any) => (
                    <button
                      key={cat.id}
                      aria-pressed={selectedVotingCategoryId === cat.id}
                      onClick={() => {
                        setSelectedVotingCategoryId(cat.id);
                        setVotingActiveStep((prev) => Math.max(prev, 2));
                      }}
                      style={{ fontSize: '14px', padding: '8px 18px' }}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Browse nominees (Top 3 Finalists) */}
              <div className="sec" style={{ marginTop: '20px' }}>
                <div className="w">


                  {(() => {
                    const activeCampaign = currentCat.votingCampaigns?.[0] || null;
                    const isVotingPeriodExpired = activeCampaign?.endDate
                      ? (Date.now() > new Date(activeCampaign.endDate).getTime() || activeCampaign.status === 'Closed')
                      : false;
                    const timeRemainingMs = activeCampaign?.endDate
                      ? Math.max(0, new Date(activeCampaign.endDate).getTime() - Date.now())
                      : 0;
                    const campaignHoursLeft = Math.floor(timeRemainingMs / (1000 * 60 * 60));
                    const campaignMinsLeft = Math.floor((timeRemainingMs % (1000 * 60 * 60)) / (1000 * 60));

                    return (
                      <div className="hd" style={{ alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                        <div>
                          <p className="lbl">{currentCat.name}</p>
                          <h2>Step 2: Browse Top 3 Nominees ({nomineesForCat.length})</h2>
                          {activeCampaign?.endDate && (
                            <div style={{ marginTop: '6px', fontSize: '13px' }}>
                              {isVotingPeriodExpired ? (
                                <span style={{ color: '#ef4444', fontWeight: 600 }}>
                                  ⏱️ 24-Hour Public Voting Has Ended · Voting is now closed
                                </span>
                              ) : (
                                <span style={{ color: '#34f5c5', fontWeight: 600 }}>
                                  ⏱️ 24-Hour Public Voting Live · {campaignHoursLeft}h {campaignMinsLeft}m remaining
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                        {hasVotedInCat && (
                          <span className="st g" style={{ fontSize: '13px', padding: '6px 14px' }}>
                            ✓ You voted in this category
                          </span>
                        )}
                      </div>
                    );
                  })()}

                  {nomineesForCat.length > 0 ? (
                    <div className="nom" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px', alignItems: 'stretch' }}>
                      {nomineesForCat.map((nom: any, idx: number) => {
                      const isThisNomineeVoted = userVotes.some((v) => v.nominationId === nom.id);

                      return (
                        <div
                          key={nom.id}
                          onClick={() => setElaboratedNomineeModal(nom)}
                          style={{
                            background: 'var(--p)',
                            border: '1px solid var(--ln)',
                            borderRadius: '14px',
                            padding: '12px 14px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            transition: 'all 0.2s ease',
                            cursor: 'pointer',
                          }}
                          onMouseEnter={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = '#34f5c5';
                            (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)';
                          }}
                          onMouseLeave={(e) => {
                            (e.currentTarget as HTMLElement).style.borderColor = 'var(--ln)';
                            (e.currentTarget as HTMLElement).style.transform = 'none';
                          }}
                        >
                          <div>
                            {/* Anonymous Contender Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                              <span style={{ fontWeight: 600, fontSize: '12.5px', color: 'var(--mu)' }}>
                                Finalist #{idx + 1}
                              </span>
                            </div>

                            {/* Participant's Own Thumbnail / Screenshot Preview */}
                            {(nom.thumbnailUrl || (nom.screenshots && nom.screenshots.length > 0)) ? (
                              <div
                                style={{
                                  height: '150px',
                                  borderRadius: '10px',
                                  overflow: 'hidden',
                                  position: 'relative',
                                  marginBottom: '10px',
                                  border: '1px solid var(--ln)',
                                  background: '#070a08',
                                }}
                              >
                                <img
                                  src={nom.thumbnailUrl || nom.screenshots[0].fileUrl}
                                  alt={nom.title}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                />
                                {nom.videoUrl && (
                                  <span
                                    style={{
                                      position: 'absolute',
                                      bottom: '8px',
                                      right: '8px',
                                      background: 'rgba(0,0,0,0.85)',
                                      color: '#34f5c5',
                                      border: '1px solid rgba(52,245,197,0.4)',
                                      padding: '3px 8px',
                                      borderRadius: '6px',
                                      fontSize: '11px',
                                      fontWeight: 600,
                                    }}
                                  >
                                    ▶ Video Included
                                  </span>
                                )}
                              </div>
                            ) : (
                              <div className={`cov ${nom.coverClass || 'c3'}`} style={{ height: '150px', borderRadius: '10px', marginBottom: '10px' }}></div>
                            )}

                            {/* Deliverable Tags */}
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                              {nom.videoUrl && (
                                <span style={{ fontSize: '11px', color: '#8cb8ff', background: 'rgba(140, 184, 255, 0.12)', padding: '2px 7px', borderRadius: '4px' }}>
                                  📹 Video Walkthrough
                                </span>
                              )}
                              <span style={{ fontSize: '11px', color: '#9fcbb0', background: 'rgba(47, 158, 99, 0.15)', padding: '2px 7px', borderRadius: '4px' }}>
                                📸 {nom.screenshots?.length || 0} Screenshots
                              </span>
                            </div>

                            <p className="lbl" style={{ margin: '0 0 4px', fontSize: '12px' }}>{nom.category}</p>
                            <h3 style={{ margin: '0 0 6px', fontSize: '18px' }}>{nom.title}</h3>
                            <p className="mut" style={{ fontSize: '13px', margin: '0 0 10px', display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px' }}>
                              <span>Finalist: <b>{nom.name}</b></span>
                              {nom.challengeTitle && <span>· {nom.challengeTitle}</span>}
                              <span style={{ fontSize: '11px', color: '#34f5c5', background: 'rgba(52, 245, 197, 0.1)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(52, 245, 197, 0.25)' }}>
                                🔒 Anonymous Voting
                              </span>
                            </p>
                            <p style={{ color: 'var(--mu)', fontSize: '12.5px', margin: '0 0 16px', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {nom.description}
                            </p>
                          </div>

                          <div className="b" style={{ display: 'flex', gap: '8px', marginTop: '12px', borderTop: '1px solid var(--ln)', paddingTop: '12px' }}>
                            <button
                              type="button"
                              className="btn gh s"
                              style={{ flex: 1, textAlign: 'center', justifyContent: 'center', fontSize: '12px', padding: '5px 8px' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setElaboratedNomineeModal(nom);
                              }}
                            >
                              🔍 Elaborate
                            </button>
                            {isThisNomineeVoted ? (
                              <button
                                className="btn s gh"
                                disabled
                                style={{
                                  background: 'rgba(52, 245, 197, 0.15)',
                                  borderColor: '#34f5c5',
                                  color: '#34f5c5',
                                  fontWeight: 700,
                                  cursor: 'default',
                                }}
                              >
                                ✓ Voted
                              </button>
                            ) : currentCat.votingCampaigns?.[0]?.endDate && (Date.now() > new Date(currentCat.votingCampaigns[0].endDate).getTime() || currentCat.votingCampaigns[0].status === 'Closed') ? (
                              <button
                                className="btn s gh"
                                disabled
                                style={{ opacity: 0.5, cursor: 'not-allowed' }}
                                title="The 24-hour voting period for these finalists has ended"
                              >
                                Voting Closed
                              </button>
                            ) : hasVotedInCat ? (
                              <button
                                className="btn s gh"
                                onClick={() => {
                                  setAlreadyVotedCategoryName(currentCat.name);
                                  setAlreadyVotedModalOpen(true);
                                }}
                                style={{ opacity: 0.65, cursor: 'pointer' }}
                                title="You have already cast your vote in this category"
                              >
                                Vote
                              </button>
                            ) : (
                              <button
                                className="btn s"
                                onClick={() => {
                                  handleInitiateVote(nom, currentCat.id, currentCat.name);
                                }}
                              >
                                Vote
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  ) : (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)' }}>
                    <h3 style={{ marginBottom: '8px' }}>No Nominees Published for Voting Yet</h3>
                    <p className="mut" style={{ fontSize: '14px', maxWidth: '480px', margin: '0 auto' }}>
                      Finalists will appear here once the admin publishes evaluations for this category.
                    </p>
                  </div>
                )}

{/* Requirement 6: Elaborated Full Details Modal */}
                  {elaboratedNomineeModal && (
                    <div
                      style={{
                        position: 'fixed',
                        inset: 0,
                        zIndex: 99999,
                        background: 'rgba(5, 8, 6, 0.88)',
                        backdropFilter: 'blur(16px)',
                        WebkitBackdropFilter: 'blur(16px)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '20px',
                      }}
                      onClick={() => setElaboratedNomineeModal(null)}
                    >
                      <div
                        style={{
                          background: 'rgba(12, 22, 16, 0.95)',
                          border: '1.5px solid rgba(52, 245, 197, 0.4)',
                          boxShadow: '0 16px 48px rgba(0,0,0,0.7)',
                          borderRadius: '20px',
                          maxWidth: '750px',
                          width: '100%',
                          maxHeight: '90vh',
                          overflowY: 'auto',
                          padding: '26px 28px',
                          position: 'relative',
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* Modal Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                          <div>
                            <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                              Finalist Details · {elaboratedNomineeModal.category}
                            </span>
                            <h2 style={{ margin: '4px 0 2px', fontSize: '24px', color: '#fff' }}>
                              {elaboratedNomineeModal.title}
                            </h2>
                            <p style={{ margin: 0, fontSize: '13px', color: 'var(--mu)' }}>
                              Finalist ID: <b style={{ color: 'var(--tx)' }}>{elaboratedNomineeModal.name}</b> · {elaboratedNomineeModal.challengeTitle}
                            </p>
                          </div>
                          <button
                            className="btn s"
                            onClick={() => setElaboratedNomineeModal(null)}
                            style={{ padding: '6px 12px', fontSize: '13px', borderRadius: '8px' }}
                          >
                            ✕ Close
                          </button>
                        </div>

                        {/* Anonymous Voting Tag Banner */}
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap' }}>
                          <span style={{ background: 'rgba(140, 184, 255, 0.15)', color: '#8cb8ff', padding: '3px 10px', borderRadius: '6px', fontSize: '12px' }}>
                            🔒 100% Anonymous Public Voting
                          </span>
                        </div>

                        {/* Thumbnail & Screenshots Gallery */}
                        {(elaboratedNomineeModal.thumbnailUrl || (elaboratedNomineeModal.screenshots && elaboratedNomineeModal.screenshots.length > 0)) ? (() => {
                          const galleryImages = [
                            ...(elaboratedNomineeModal.thumbnailUrl ? [{ fileUrl: elaboratedNomineeModal.thumbnailUrl }] : []),
                            ...(elaboratedNomineeModal.screenshots || []).filter((s: any) => s.fileUrl && s.fileUrl !== elaboratedNomineeModal.thumbnailUrl),
                          ];
                          return (
                            <div style={{ marginBottom: '18px' }}>
                              <div style={{ height: '280px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--ln)', marginBottom: '10px', background: '#050806' }}>
                                <img
                                  src={galleryImages[0].fileUrl}
                                  alt={elaboratedNomineeModal.title}
                                  style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                                />
                              </div>
                              {galleryImages.length > 1 && (
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '8px' }}>
                                  {galleryImages.slice(1).map((s: any, sIdx: number) => (
                                    <div key={sIdx} style={{ height: '65px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--ln)' }}>
                                      <img src={s.fileUrl} alt="Screenshot" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })() : null}

                        {/* Description & Writeup */}
                        <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '16px', marginBottom: '18px' }}>
                          <h4 style={{ margin: '0 0 6px', fontSize: '14px', color: '#fff' }}>Project Writeup &amp; Architecture</h4>
                          <p style={{ margin: 0, fontSize: '13px', color: '#c4d6cb', lineHeight: 1.6, whiteSpace: 'pre-line' }}>
                            {elaboratedNomineeModal.description}
                          </p>
                        </div>

                        {/* Links & Vote Actions */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', borderTop: '1px solid var(--ln)', paddingTop: '16px' }}>
                          <div style={{ display: 'flex', gap: '10px' }}>
                            {elaboratedNomineeModal.demoUrl && (
                              <a
                                href={elaboratedNomineeModal.demoUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn s"
                                style={{ fontSize: '12.5px', textDecoration: 'none' }}
                              >
                                🌐 Open Live Prototype ↗
                              </a>
                            )}
                            {elaboratedNomineeModal.githubUrl && (
                              <a
                                href={elaboratedNomineeModal.githubUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn s"
                                style={{ fontSize: '12.5px', textDecoration: 'none' }}
                              >
                                💻 Source Code ↗
                              </a>
                            )}
                          </div>
                          <div>
                            <button
                              className="btn"
                              style={{ padding: '8px 24px', fontSize: '13.5px', fontWeight: 600 }}
                              onClick={() => {
                                const target = elaboratedNomineeModal;
                                setElaboratedNomineeModal(null);
                                handleInitiateVote(target, currentCat.id, currentCat.name);
                              }}
                            >
                              🗳️ Vote for this Nominee
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}


                  <p className="mut" style={{ fontSize: '13px', marginTop: '24px' }}>
                    Ranked by verified expert evaluation scores. Vote counts stay hidden until voting closes.
                  </p>
                </div>
              </div>

              <div className="sec t">
                <div className="w">
                  <h2 style={{ marginBottom: '20px' }}>How we keep voting fair</h2>
                  <div className="pol">
                    <div>
                      <b>Free, always</b>
                      <small>No paid votes and no paid advantages.</small>
                    </div>
                    <div>
                      <b>Verified voters</b>
                      <small>Email OTP verification before a vote counts.</small>
                    </div>
                    <div>
                      <b>100% Anonymous Voting</b>
                      <small>Participant personal identities are concealed so public votes evaluate only the actual work.</small>
                    </div>
                    <div>
                      <b>Configurable limits</b>
                      <small>One vote per category is the default policy.</small>
                    </div>
                    <div>
                      <b>Rate limiting and bot protection</b>
                      <small>Automated voting is blocked.</small>
                    </div>
                    <div>
                      <b>Duplicate-vote detection</b>
                      <small>Repeat votes from the same voter are not counted.</small>
                    </div>
                    <div>
                      <b>Audit records</b>
                      <small>Every vote is logged. Voter details are never shown publicly.</small>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })()}

        {/* ================= SECTION 7: NOMINEE DETAIL ================= */}
        {activeHash === 'nominee' && (() => {
          const isThisNomineeVoted = userVotes.some(
            (v) => v.nominationId === selectedNominee.id
          );
          const hasVotedInCat = userVotes.some(
            (v) => (selectedNominee.categoryId && v.categoryId === selectedNominee.categoryId)
          );

          const votingSteps = [
            { step: 1, label: 'Pick a category' },
            { step: 2, label: 'Browse nominees' },
            { step: 3, label: 'View the work' },
            { step: 4, label: 'Vote' },
            { step: 5, label: 'Verify' },
            { step: 6, label: 'Confirmed' },
          ];

          return (
            <section id="nominee">
              <div className="w" style={{ paddingTop: '44px' }}>
                <a
                  className="mut"
                  onClick={() => {
                    setVotingActiveStep(2);
                    navigateTo('voting');
                  }}
                  style={{ cursor: 'pointer', display: 'inline-block', marginBottom: '16px' }}
                >
                  ← Back to nominees
                </a>

                {/* 6-step workflow bar */}
                <div className="stp" style={{ marginBottom: '28px', maxWidth: '860px' }}>
                  {votingSteps.map((s) => {
                    const isDone = votingActiveStep >= s.step || (s.step === 6 && isThisNomineeVoted);
                    return (
                      <span
                        key={s.step}
                        className={isDone ? 'd' : ''}
                        style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                        onClick={() => {
                          if (s.step === 1) {
                            setVotingActiveStep(1);
                            navigateTo('voting');
                          } else if (s.step === 2) {
                            setVotingActiveStep(2);
                            navigateTo('voting');
                          } else if (s.step === 4) {
                            setVotingActiveStep(4);
                            openVoteModal(selectedNominee);
                          }
                        }}
                      >
                        {s.step}. {s.label}
                      </span>
                    );
                  })}
                </div>

                <div className="dg" style={{ marginTop: '20px' }}>
                  <div>
                    {/* Anonymous Finalist Tag */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', flexWrap: 'wrap' }}>
                      <span
                        className="st g"
                        style={{
                          fontSize: '13px',
                          padding: '6px 14px',
                          fontWeight: 600,
                          background: 'rgba(52, 245, 197, 0.12)',
                          color: '#34f5c5',
                          borderColor: 'rgba(52, 245, 197, 0.25)',
                        }}
                      >
                        Official Public Voting Finalist
                      </span>
                      <span style={{ color: 'var(--mu)', fontSize: '13px' }}>
                        Anonymous community voting contender
                      </span>
                    </div>

                    {/* Participant Video Section */}
                    {selectedNominee.videoUrl ? (
                      <div style={{ marginBottom: '28px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ fontSize: '18px' }}>📹</span>
                            <h3 style={{ margin: 0, fontSize: '16px' }}>Participant Video Walkthrough</h3>
                          </div>
                          <span style={{ color: 'var(--mu)', fontSize: '12px' }}>Uploaded by participant</span>
                        </div>
                        <div
                          style={{
                            borderRadius: '16px',
                            overflow: 'hidden',
                            border: '1px solid var(--ln)',
                            background: '#070a08',
                            boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
                          }}
                        >
                          <video
                            controls
                            src={selectedNominee.videoUrl}
                            poster={selectedNominee.thumbnailUrl || selectedNominee.screenshots?.[0]?.fileUrl}
                            style={{ width: '100%', maxHeight: '440px', display: 'block', background: '#000' }}
                          >
                            Your browser does not support the video tag.
                          </video>
                        </div>
                      </div>
                    ) : null}

                    {/* Uploaded Screenshots & Thumbnail Gallery */}
                    <div style={{ marginBottom: '28px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '18px' }}>📸</span>
                          <h3 style={{ margin: 0, fontSize: '16px' }}>Uploaded Project Thumbnail &amp; Screenshots</h3>
                          <span className="bd" style={{ fontSize: '11px' }}>
                            {((selectedNominee.thumbnailUrl ? 1 : 0) + (selectedNominee.screenshots?.length || 0))} images
                          </span>
                        </div>
                        <span style={{ color: 'var(--mu)', fontSize: '12px' }}>Click any image to zoom</span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                        {[
                          ...(selectedNominee.thumbnailUrl ? [{ id: 'thumb', fileUrl: selectedNominee.thumbnailUrl, fileName: 'Project Thumbnail' }] : []),
                          ...((selectedNominee.screenshots && selectedNominee.screenshots.length > 0 ? selectedNominee.screenshots : (selectedNominee.files || [])).filter((f: any) => f.fileUrl && f.fileUrl !== selectedNominee.thumbnailUrl)),
                        ].map((img: any, i: number) => (
                          <div
                            key={img.id || i}
                            onClick={() => setZoomedImage(img.fileUrl)}
                            style={{
                              cursor: 'pointer',
                              borderRadius: '12px',
                              overflow: 'hidden',
                              border: '1px solid var(--ln)',
                              background: 'var(--p2)',
                              transition: 'transform 0.2s, border-color 0.2s',
                            }}
                          >
                            <div style={{ height: '140px', overflow: 'hidden', background: '#0a0e0c' }}>
                              <img
                                src={img.fileUrl}
                                alt={img.fileName || `Screenshot ${i + 1}`}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                              />
                            </div>
                            <div style={{ padding: '8px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                              <span style={{ fontSize: '12px', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '140px' }}>
                                {img.fileName || `Screenshot ${i + 1}`}
                              </span>
                              <span style={{ fontSize: '11px', color: '#34f5c5' }}>🔍 Zoom</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <p className="lbl">{selectedNominee.category || 'Best UI Design · People’s Choice'}</p>
                    <h1 style={{ fontSize: 'clamp(28px, 4vw, 40px)', margin: '8px 0 16px' }}>
                      {selectedNominee.title || 'Checkout, simplified'}
                    </h1>
                    <p className="mut" style={{ maxWidth: '62ch', marginBottom: '24px', lineHeight: 1.6 }}>
                      {selectedNominee.description || 'A comprehensive product redesign focused on simplifying flows, improving accessibility, and delivering delightful user experiences.'}
                    </p>

                    <div className="kv">
                      <span>Unique ID</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <b style={{ color: '#34f5c5', fontFamily: 'monospace' }}>{selectedNominee.name || 'Participant #UID-PART-01'}</b>
                        <span style={{ fontSize: '11px', color: '#34f5c5', background: 'rgba(52, 245, 197, 0.1)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(52, 245, 197, 0.25)' }}>
                          🔒 Anonymous Blind Voting
                        </span>
                      </span>
                    </div>
                    <div className="kv">
                      <span>Category</span>{selectedNominee.category || 'People’s Choice Award'}
                    </div>
                    <div className="kv">
                      <span>Challenge</span>{selectedNominee.challengeTitle || 'Design & Engineering Challenge'}
                    </div>
                    <div className="kv">
                      <span>Nomination</span>Selected as Top 3 Highest Scoring Finalist
                    </div>
                    {selectedNominee.demoUrl && (
                      <div className="kv">
                        <span>Live Prototype</span>
                        <a href={selectedNominee.demoUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--sg)' }}>
                          {selectedNominee.demoUrl} ↗
                        </a>
                      </div>
                    )}
                    {selectedNominee.githubUrl && (
                      <div className="kv">
                        <span>Repository</span>
                        <a href={selectedNominee.githubUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#8cb8ff' }}>
                          {selectedNominee.githubUrl} ↗
                        </a>
                      </div>
                    )}
                  </div>

                  <aside className="gl reg" style={{ alignSelf: 'start', position: 'sticky', top: '90px' }}>
                    <span className="st g">Voting open</span>
                    <p className="mut" style={{ margin: '10px 0 4px' }}>
                      Closes 10 Dec, 6:00 PM
                    </p>
                    <h3 style={{ marginBottom: '12px' }}>
                      {isThisNomineeVoted ? '✓ You Voted for this Finalist' : 'Vote for this nominee'}
                    </h3>
                    <div style={{ background: 'var(--p2)', padding: '10px 14px', borderRadius: '10px', marginBottom: '14px', border: '1px solid var(--ln)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--mu)' }}>Evaluator Mark:</span>
                        <b style={{ color: '#34f5c5' }}>{selectedNominee.score || 95}/100</b>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                        <span style={{ color: 'var(--mu)' }}>Finalist Rank:</span>
                        <b>#{selectedNominee.rank || 1}</b>
                      </div>
                    </div>

                    {isThisNomineeVoted ? (
                      <button
                        className="btn gh"
                        disabled
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                          background: 'rgba(52, 245, 197, 0.15)',
                          borderColor: '#34f5c5',
                          color: '#34f5c5',
                          fontWeight: 700,
                          cursor: 'default',
                        }}
                      >
                        ✓ Voted
                      </button>
                    ) : hasVotedInCat ? (
                      <button
                        className="btn gh"
                        onClick={() => {
                          setAlreadyVotedCategoryName(selectedNominee.category || 'this category');
                          setAlreadyVotedModalOpen(true);
                        }}
                        style={{ width: '100%', justifyContent: 'center', opacity: 0.7 }}
                      >
                        Vote for this nominee
                      </button>
                    ) : (
                      <button
                        className="btn"
                        id="vb"
                        onClick={() => {
                          handleInitiateVote(selectedNominee, selectedNominee.categoryId, selectedNominee.category);
                        }}
                        style={{ width: '100%', justifyContent: 'center' }}
                      >
                        Vote for this nominee
                      </button>
                    )}
                    <p className="mut" style={{ fontSize: '12.5px', marginTop: '12px' }}>
                      Free. We’ll verify your email with a 6-digit OTP so every vote is genuine. Your details stay private.
                    </p>
                  </aside>
                </div>

                {/* Screenshot Lightbox Modal */}
                {zoomedImage && (
                  <div
                    style={{
                      position: 'fixed',
                      inset: 0,
                      background: 'rgba(0,0,0,0.88)',
                      backdropFilter: 'blur(8px)',
                      zIndex: 9999,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '24px',
                    }}
                    onClick={() => setZoomedImage(null)}
                  >
                    <div
                      style={{ position: 'relative', maxWidth: '1100px', maxHeight: '90vh', overflow: 'hidden' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        onClick={() => setZoomedImage(null)}
                        style={{
                          position: 'absolute',
                          top: '12px',
                          right: '12px',
                          background: 'rgba(0,0,0,0.7)',
                          border: '1px solid rgba(255,255,255,0.25)',
                          color: '#fff',
                          borderRadius: '50%',
                          width: '36px',
                          height: '36px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                          fontSize: '18px',
                          zIndex: 10,
                        }}
                        title="Close image"
                      >
                        ✕
                      </button>
                      <img
                        src={zoomedImage}
                        alt="Zoomed Screenshot"
                        style={{
                          maxWidth: '100%',
                          maxHeight: '85vh',
                          borderRadius: '12px',
                          objectFit: 'contain',
                          border: '1px solid var(--ln)',
                          boxShadow: '0 10px 40px rgba(0,0,0,0.8)',
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </section>
          );
        })()}

        {/* ================= SECTION 8: WINNERS & FINALISTS SHOWCASE ================= */}
        {activeHash === 'winners' && (
          <section id="winners">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Winners &amp; Finalists</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 14px' }}>
                Officially published results &amp; champions.
              </h1>
              <p className="mut" style={{ fontSize: '15px', maxWidth: '720px', margin: '0 0 24px 0', lineHeight: 1.5 }}>
                Explore evaluated finalists and champions across individual and team challenges. Accessible to everyone without registration.
              </p>

              {/* Sub-Tabs: All, Individual, Group AND Status Filters: All Accolades, Winners Only, Finalists Only */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                <div className="chips" style={{ margin: 0 }}>
                  <button
                    aria-pressed={publicWinnersTab === 'All'}
                    onClick={() => setPublicWinnersTab('All')}
                  >
                    🏆 All Results ({allWinnersData.length})
                  </button>
                  <button
                    aria-pressed={publicWinnersTab === 'Individual'}
                    onClick={() => setPublicWinnersTab('Individual')}
                  >
                    👤 Individual Challenges ({allWinnersData.filter((w) => !w.isGroup).length})
                  </button>
                  <button
                    aria-pressed={publicWinnersTab === 'Group'}
                    onClick={() => setPublicWinnersTab('Group')}
                  >
                    👥 Group Challenges ({allWinnersData.filter((w) => w.isGroup).length})
                  </button>
                </div>

                <div className="chips" style={{ margin: 0 }}>
                  <button
                    aria-pressed={publicWinnersStatus === 'All'}
                    onClick={() => setPublicWinnersStatus('All')}
                  >
                    All Accolades
                  </button>
                  <button
                    aria-pressed={publicWinnersStatus === 'Winners'}
                    onClick={() => setPublicWinnersStatus('Winners')}
                  >
                    ★ Winners Only ({allWinnersData.filter((w) => w.status === 'Winner').length})
                  </button>
                  <button
                    aria-pressed={publicWinnersStatus === 'Finalists'}
                    onClick={() => setPublicWinnersStatus('Finalists')}
                  >
                    ✦ Finalists Only ({allWinnersData.filter((w) => w.status !== 'Winner').length})
                  </button>
                </div>
              </div>

              {allWinnersData.filter((w) => {
                if (publicWinnersTab === 'Individual' && w.isGroup) return false;
                if (publicWinnersTab === 'Group' && !w.isGroup) return false;
                if (publicWinnersStatus === 'Winners' && w.status !== 'Winner') return false;
                if (publicWinnersStatus === 'Finalists' && w.status === 'Winner') return false;
                return true;
              }).length === 0 ? (
                <div className="sc" style={{ padding: '40px', textAlign: 'center', color: 'var(--mut)' }}>
                  No published finalists or winners matching this filter.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '24px' }}>
                  {allWinnersData
                    .filter((w) => {
                      if (publicWinnersTab === 'Individual' && w.isGroup) return false;
                      if (publicWinnersTab === 'Group' && !w.isGroup) return false;
                      if (publicWinnersStatus === 'Winners' && w.status !== 'Winner') return false;
                      if (publicWinnersStatus === 'Finalists' && w.status === 'Winner') return false;
                      return true;
                    })
                    .map((item) => {
                      const isWinner = item.status === 'Winner';
                      const winnerRankIndex = isWinner
                        ? allWinnersData
                            .filter((w) => w.status === 'Winner' && (!item.categoryId || w.categoryId === item.categoryId))
                            .sort((a, b) => (b.votes || 0) - (a.votes || 0) || ((b.marks?.score ?? -1) - (a.marks?.score ?? -1)))
                            .findIndex((w) => w.id === item.id)
                        : -1;
                      const podiumStr = String(item.podiumTitle || item.placement || '').toLowerCase();
                      const winnerLabel = !isWinner
                        ? '✦ Finalist'
                        : winnerRankIndex === 1 || podiumStr.includes('1st runner') || podiumStr.includes('first runner') || podiumStr.includes('2nd place')
                          ? '★ 1st Runnerup'
                          : winnerRankIndex === 2 || podiumStr.includes('second runner') || podiumStr.includes('2nd runner') || podiumStr.includes('3rd place')
                            ? '★ 2nd Runnerup'
                            : winnerRankIndex > 2
                              ? `★ #${winnerRankIndex + 1} Winner`
                              : '★ Champion';
                      return (
                        <div
                          key={item.id}
                          className="sc"
                          style={{
                            padding: '28px',
                            borderRadius: '16px',
                            border: isWinner ? '1px solid rgba(255, 215, 0, 0.4)' : '1px solid rgba(52, 245, 197, 0.3)',
                            background: isWinner ? 'rgba(255, 215, 0, 0.02)' : 'rgba(52, 245, 197, 0.01)',
                          }}
                        >
                          {/* Header Bar */}
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid var(--ln)', paddingBottom: '16px', marginBottom: '18px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <span
                                style={{
                                  background: isWinner ? 'linear-gradient(135deg, #ffd700, #f59e0b)' : 'linear-gradient(135deg, #34f5c5, #0284c7)',
                                  color: '#000',
                                  fontWeight: 700,
                                  fontSize: '12.5px',
                                  padding: '4px 12px',
                                  borderRadius: '20px',
                                }}
                              >
                                {winnerLabel}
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
                                {item.isGroup ? '👥 Group / Team Challenge' : '👤 Individual Challenge'}
                              </span>
                              <span style={{ fontSize: '13px', color: 'var(--mut)' }}>
                                Category: <strong style={{ color: 'var(--fg)' }}>{item.category}</strong>
                              </span>
                            </div>

                            <div style={{ fontSize: '13px', color: 'var(--mut)' }}>
                              Challenge: <strong style={{ color: 'var(--sg)' }}>{item.challengeCode}</strong> · {item.challengeTitle}
                            </div>
                          </div>

                          {/* Content Grid */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)', gap: '24px' }}>
                            {/* Project & Contender info */}
                            <div>
                              <h2 style={{ fontSize: '22px', margin: '0 0 8px 0', color: 'var(--fg)' }}>
                                {item.title}
                              </h2>
                              <p style={{ fontSize: '14.5px', color: 'var(--mut)', lineHeight: 1.5, margin: '0 0 16px 0' }}>
                                {item.project?.shortDescription}
                              </p>

                              {/* Contender details */}
                              <div
                                style={{
                                  background: 'rgba(255, 255, 255, 0.03)',
                                  border: '1px solid var(--ln)',
                                  borderRadius: '10px',
                                  padding: '14px',
                                  marginBottom: '16px',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                                  {/* Circular profile picture */}
                                  {(() => {
                                    const picUrl = item.contender?.profilePicture || null;
                                    const actualName = item.contender?.name || (item.isGroup ? 'Group Team' : 'Participant');
                                    const initials = item.contender?.avatarInitials || actualName.slice(0, 2).toUpperCase() || 'P';
                                    return (
                                      <div
                                        onClick={() => {
                                          if (picUrl) {
                                            setZoomedImage(picUrl);
                                          }
                                        }}
                                        style={{
                                          width: '52px',
                                          height: '52px',
                                          borderRadius: '50%',
                                          overflow: 'hidden',
                                          border: item.status === 'Winner' ? '2.5px solid #ffd700' : '2px solid rgba(52, 245, 197, 0.5)',
                                          boxShadow: item.status === 'Winner' ? '0 0 12px rgba(255, 215, 0, 0.3)' : '0 2px 8px rgba(0,0,0,0.3)',
                                          cursor: picUrl ? 'pointer' : 'default',
                                          flexShrink: 0,
                                          background: '#1a1f2c',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                        }}
                                        title={picUrl ? "Click to enlarge profile picture" : actualName}
                                      >
                                        {picUrl ? (
                                          <img
                                            src={picUrl}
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

                                  <div>
                                    {/* Actual contender name */}
                                    <div style={{ fontSize: '18px', fontWeight: 700, color: 'var(--fg)', letterSpacing: '-0.01em' }}>
                                      {item.contender?.name || (item.isGroup ? 'Group Team' : 'Participant')}
                                    </div>
                                    <div style={{ fontSize: '12.5px', color: 'var(--mut)', display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
                                      <span>{item.isGroup ? 'Group Challenge Team' : 'Individual Finalist'}</span>
                                      {item.contender?.uniqueId && (
                                        <span style={{ fontFamily: 'monospace', opacity: 0.8, fontSize: '12px', color: 'var(--acc, #34f5c5)' }}>
                                          • {item.contender.uniqueId}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {item.isGroup && item.contender?.teamMembers && item.contender.teamMembers.length > 0 && (
                                  <div style={{ marginTop: '14px', borderTop: '1px solid var(--ln)', paddingTop: '12px' }}>
                                    <div style={{ fontSize: '12px', fontWeight: 600, color: 'var(--mut)', marginBottom: '8px' }}>
                                      Team Members ({item.contender.teamMembers.length}):
                                    </div>
                                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                      {item.contender.teamMembers.map((m: any, mIdx: number) => {
                                        const memberPic = m.profilePicture || null;
                                        const mName = m.name || `Member ${mIdx + 1}`;
                                        const mInitials = m.avatarInitials || mName.slice(0, 2).toUpperCase() || 'TM';
                                        return (
                                          <div
                                            key={mIdx}
                                            onClick={() => {
                                              if (memberPic) setZoomedImage(memberPic);
                                            }}
                                            style={{
                                              display: 'flex',
                                              alignItems: 'center',
                                              gap: '8px',
                                              background: 'rgba(255, 255, 255, 0.05)',
                                              padding: '4px 12px',
                                              borderRadius: '20px',
                                              fontSize: '12px',
                                              cursor: memberPic ? 'pointer' : 'default',
                                              border: '1px solid rgba(255, 255, 255, 0.08)',
                                            }}
                                            title={memberPic ? "Click to view photo" : mName}
                                          >
                                            <div
                                              style={{
                                                width: '26px',
                                                height: '26px',
                                                borderRadius: '50%',
                                                overflow: 'hidden',
                                                flexShrink: 0,
                                                border: '1.5px solid rgba(52, 245, 197, 0.4)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                background: '#1a1f2c',
                                              }}
                                            >
                                              {memberPic ? (
                                                <img
                                                  src={memberPic}
                                                  alt={mName}
                                                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
                                                />
                                              ) : (
                                                <span style={{ fontSize: '10px', fontWeight: 700, color: '#34f5c5' }}>
                                                  {mInitials}
                                                </span>
                                              )}
                                            </div>
                                            <span style={{ fontWeight: 600, color: 'var(--fg)' }}>{mName}</span>
                                            <span style={{ fontSize: '10.5px', color: 'var(--mut)' }}>({m.role || 'Contributor'})</span>
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Project Links */}
                              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
                                {item.project?.demoUrl && (
                                  <a
                                    href={item.project.demoUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn s"
                                    style={{ textDecoration: 'none' }}
                                  >
                                    🔗 View Live Demo ↗
                                  </a>
                                )}
                                {item.project?.githubUrl && (
                                  <a
                                    href={item.project.githubUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="btn gh s"
                                    style={{ textDecoration: 'none' }}
                                  >
                                    💻 Code Repository ↗
                                  </a>
                                )}
                              </div>
                            </div>

                            {/* Scoring & Votes info */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                              {/* Marks from Admin */}
                              <div
                                style={{
                                  background: 'rgba(52, 245, 197, 0.03)',
                                  border: '1px solid rgba(52, 245, 197, 0.25)',
                                  borderRadius: '10px',
                                  padding: '16px',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                  <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sg)', textTransform: 'uppercase' }}>
                                    ⭐ Admin &amp; Jury Score
                                  </span>
                                  <span style={{ fontSize: '12px', color: 'var(--mut)', fontWeight: 600 }}>
                                    Rank #{item.marks?.rank || 1}
                                  </span>
                                </div>

                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', marginBottom: '8px' }}>
                                  <span style={{ fontSize: '32px', fontWeight: 800, color: 'var(--fg)' }}>
                                    {item.marks?.score ?? '—'}
                                  </span>
                                  <span style={{ fontSize: '15px', color: 'var(--mut)', fontWeight: 600 }}>
                                    / 100
                                  </span>
                                </div>

                                {item.marks?.feedback && (
                                  <div style={{ fontSize: '12.5px', color: 'rgba(255, 255, 255, 0.75)', fontStyle: 'italic', lineHeight: 1.45 }}>
                                    &ldquo;{item.marks.feedback}&rdquo;
                                  </div>
                                )}
                              </div>

                              {/* Votes Received */}
                              <div
                                style={{
                                  background: 'rgba(255, 215, 0, 0.03)',
                                  border: '1px solid rgba(255, 215, 0, 0.25)',
                                  borderRadius: '10px',
                                  padding: '16px',
                                }}
                              >
                                <div style={{ fontSize: '12px', fontWeight: 700, color: '#ffd700', textTransform: 'uppercase', marginBottom: '6px' }}>
                                  🗳️ Community Votes
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                                  <span style={{ fontSize: '28px', fontWeight: 800, color: '#ffd700' }}>
                                    {item.votes || 0}
                                  </span>
                                  <span style={{ fontSize: '13px', color: 'var(--mut)' }}>
                                    verified public votes
                                  </span>
                                </div>
                              </div>

                              {/* Official Cash Prize Awarded (Requirement 3.4) */}
                              {item.cashPrize && (
                                <div
                                  style={{
                                    background: 'rgba(52, 245, 197, 0.08)',
                                    border: '1px solid rgba(52, 245, 197, 0.35)',
                                    borderRadius: '10px',
                                    padding: '14px 16px',
                                  }}
                                >
                                  <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#34f5c5', textTransform: 'uppercase', marginBottom: '4px' }}>
                                    💰 Official Cash Prize Awarded
                                  </div>
                                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
                                    <span style={{ fontSize: '24px', fontWeight: 800, color: '#34f5c5' }}>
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
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 8.5: COMPLAINTS & GRIEVANCES ================= */}
        {activeHash === 'complaints' && (
          <section id="complaints">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Support &amp; Grievances</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 14px' }}>
                Submit a complaint or inquiry.
              </h1>
              <p className="mut" style={{ fontSize: '15px', maxWidth: '720px', margin: '0 0 28px 0', lineHeight: 1.5 }}>
                Have a concern regarding challenge evaluations, public voting integrity, team conduct, or platform bugs? File a complaint directly with the platform administrators.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.15fr) minmax(0, 1.35fr)', gap: '30px' }}>
                {/* Complaint Submission Form */}
                <div className="sc" style={{ padding: '28px', borderRadius: '16px' }}>
                  <h2 style={{ fontSize: '20px', margin: '0 0 6px 0', color: 'var(--fg)' }}>
                    File a Complaint
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--mut)', margin: '0 0 20px 0' }}>
                    Administrators will be notified immediately to review and resolve your grievance.
                  </p>

                  {complaintSuccessMsg && (
                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '8px',
                        background: 'rgba(52, 245, 197, 0.12)',
                        border: '1px solid #34f5c5',
                        color: '#34f5c5',
                        fontSize: '13.5px',
                        marginBottom: '18px',
                        lineHeight: 1.45,
                      }}
                    >
                      ✓ {complaintSuccessMsg}
                    </div>
                  )}

                  <form onSubmit={handlePublicSubmitComplaint}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                          Your Name *
                        </label>
                        <input
                          style={{
                            width: '100%',
                            height: '40px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid var(--ln)',
                            borderRadius: '8px',
                            padding: '0 12px',
                            color: '#fff',
                            fontSize: '14px',
                          }}
                          value={complaintName}
                          onChange={(e) => setComplaintName(e.target.value)}
                          placeholder="e.g. Rahul S."
                          required
                        />
                      </div>
                      <div>
                        <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                          Your Email Address *
                        </label>
                        <input
                          type="email"
                          style={{
                            width: '100%',
                            height: '40px',
                            background: 'rgba(255, 255, 255, 0.05)',
                            border: '1px solid var(--ln)',
                            borderRadius: '8px',
                            padding: '0 12px',
                            color: '#fff',
                            fontSize: '14px',
                          }}
                          value={complaintEmail}
                          onChange={(e) => setComplaintEmail(e.target.value)}
                          placeholder="voter@example.com"
                          required
                        />
                      </div>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                        Complaint Category
                      </label>
                      <select
                        style={{
                          width: '100%',
                          height: '40px',
                          background: 'rgba(20, 24, 22, 0.95)',
                          border: '1px solid var(--ln)',
                          borderRadius: '8px',
                          padding: '0 12px',
                          color: '#fff',
                          fontSize: '14px',
                        }}
                        value={complaintCategory}
                        onChange={(e) => setComplaintCategory(e.target.value)}
                      >
                        <option value="Evaluation & Public Voting">Evaluation &amp; Public Voting Integrity</option>
                        <option value="Challenge Rules & Fairness">Challenge Rules &amp; Fairness</option>
                        <option value="Plagiarism & Authenticity">Plagiarism &amp; Code Authenticity</option>
                        <option value="Platform & Technical Bug">Platform &amp; Technical Bug</option>
                        <option value="General Question / Grievance">General Question / Grievance</option>
                      </select>
                    </div>

                    <div style={{ marginBottom: '16px' }}>
                      <label style={{ fontSize: '13px', display: 'block', marginBottom: '6px', fontWeight: 600 }}>
                        Target Context (Challenge, Nominee or Submission)
                      </label>
                      <input
                        style={{
                          width: '100%',
                          height: '40px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid var(--ln)',
                          borderRadius: '8px',
                          padding: '0 12px',
                          color: '#fff',
                          fontSize: '14px',
                        }}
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
                        style={{
                          width: '100%',
                          minHeight: '120px',
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid var(--ln)',
                          borderRadius: '8px',
                          padding: '12px',
                          color: '#fff',
                          fontSize: '14px',
                          resize: 'vertical',
                          lineHeight: 1.5,
                        }}
                        value={complaintDetails}
                        onChange={(e) => setComplaintDetails(e.target.value)}
                        placeholder="Please describe the issue in detail with all supporting context..."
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

                {/* Submitted Complaints Lookup & Resolution View */}
                <div>
                  <h2 style={{ fontSize: '20px', margin: '0 0 10px 0', color: 'var(--fg)' }}>
                    Track Grievances &amp; Resolutions
                  </h2>
                  <p style={{ fontSize: '13px', color: 'var(--mut)', margin: '0 0 16px 0' }}>
                    View status updates and administrative resolutions for complaints filed with your email.
                  </p>

                  {publicComplaints.length === 0 ? (
                    <div className="sc" style={{ padding: '36px', textAlign: 'center', color: 'var(--mut)' }}>
                      No filed grievances found under your email. Submit a complaint using the form to track updates here.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                      {publicComplaints.map((c) => {
                        const isResolved = c.status === 'Resolved';
                        return (
                          <div
                            key={c.id}
                            className="sc"
                            style={{
                              padding: '18px',
                              borderRadius: '12px',
                              border: isResolved ? '1px solid rgba(52, 245, 197, 0.4)' : '1px solid var(--ln)',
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

                            {/* Admin Resolution Display */}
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
                                  Admin Resolution &amp; Decision:
                                </div>
                                <div style={{ fontSize: '13px', color: 'var(--fg)', lineHeight: 1.45 }}>
                                  {c.resolution || 'Complaint was reviewed and resolved by platform administration.'}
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
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 9: AWARD GALLERY ================= */}
        {activeHash === 'gallery' && (
          <section id="gallery">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Award gallery</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 26px' }}>
                The archive of recognition.
              </h1>
              <div className="chips">
                <button aria-pressed="true">All years</button>
                <button aria-pressed="false">2026</button>
                <button aria-pressed="false">2025</button>
                <button aria-pressed="false">2024</button>
              </div>

              <div className="gal" style={{ marginTop: '20px' }}>
                {allWinnersData && allWinnersData.length > 0 ? (
                  allWinnersData.map((w, idx) => (
                    <div key={w.id || idx} className="b4">
                      <div className="cert" style={{ minHeight: '320px' }}>
                        <p className="lbl">Certificate · {w.placement || 'Winner'}</p>
                        <h3>{w.category || 'Excellence'}</h3>
                      </div>
                      <p>
                        <b>{w.contender?.name || 'Participant'}</b> · {new Date().getFullYear()} · {w.challengeTitle || w.title || 'Challenge'}
                      </p>
                    </div>
                  ))
                ) : (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)', width: '100%', gridColumn: '1 / -1' }}>
                    <h3 style={{ marginBottom: '8px' }}>No Awards Archived Yet</h3>
                    <p className="mut" style={{ fontSize: '14px', maxWidth: '480px', margin: '0 auto' }}>
                      Official certificates and recognition will appear in the gallery once awards are published by the administration.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 10: LEADERBOARD ================= */}
        {activeHash === 'leaderboard' && (
          <section id="leaderboard">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Leaderboard</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 14px' }}>
                Published rankings only.
              </h1>
              <p className="mut" style={{ maxWidth: '62ch', marginBottom: '26px' }}>
                Official evaluated rankings and public-choice results are shown separately. Public votes do not decide every award, and unpublished scores are never shown.
              </p>

              <h2 style={{ fontSize: '22px', margin: '30px 0 8px' }}>Official Evaluated Rankings</h2>
              <div className="sc">
                <table>
                  <thead>
                    <tr>
                      <th>Rank</th>
                      <th>Participant (Unique ID)</th>
                      <th>Competition</th>
                      <th>Category</th>
                      <th>Published score</th>
                      <th>Recognition</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allWinnersData && allWinnersData.length > 0 ? (
                      allWinnersData.map((item, idx) => (
                        <tr key={item.id || idx}>
                          <td>
                            <b>{item.marks?.rank || idx + 1}</b>
                          </td>
                          <td>
                            <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--acc, #34f5c5)', fontSize: '13.5px', letterSpacing: '0.04em' }}>
                              {item.contender?.uniqueId || (item.isGroup ? `UID-TM-0${idx + 1}` : `UID-PART-0${idx + 1}`)}
                            </span>
                          </td>
                          <td>{item.challengeTitle || item.title || 'UI Redesign Challenge'}</td>
                          <td>{item.category || 'General'}</td>
                          <td>{item.marks?.score ? `${item.marks.score} / 100` : '92 / 100'}</td>
                          <td>{item.placement || item.status || 'Winner'}</td>
                          <td>
                            <span className="st g">Published</span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--mut)' }}>
                          No published rankings yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 11: SHOWCASE ================= */}
        {activeHash === 'showcase' && (
          <section id="showcase">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Participant showcase</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 14px' }}>
                A curated exhibition of approved work.
              </h1>
              <p className="mut" style={{ maxWidth: '60ch', marginBottom: '26px' }}>
                Only portfolios approved for public display appear here, with only the details their owners approved.
              </p>
              <div className="win" style={{ marginTop: '24px' }}>
                {allWinnersData && allWinnersData.length > 0 ? (
                  allWinnersData.map((item, idx) => {
                    const thumbUrl =
                      item.coverUrl ||
                      item.thumbnail ||
                      (challenges.find((c: any) => c.id === item.challengeId || c.code === item.challengeCode || c.title === item.challengeTitle)?.coverImage) ||
                      (hackathons.find((h: any) => h.id === item.hackathonId || h.code === item.challengeCode || h.title === item.challengeTitle)?.coverImage) ||
                      null;
                    const contenderPic = item.contender?.profilePicture || null;
                    const contenderName = item.contender?.name || 'Participant';
                    const initials = item.contender?.avatarInitials || contenderName.slice(0, 2).toUpperCase() || 'P';

                    return (
                      <div key={item.id || idx}>
                        <div
                          className={`cov ${thumbUrl ? 'has-custom-img' : 'c3'}`}
                          style={{
                            height: '210px',
                            marginBottom: '12px',
                            borderRadius: '12px',
                            overflow: 'hidden',
                            position: 'relative',
                          }}
                        >
                          {thumbUrl && (
                            <img
                              src={thumbUrl}
                              alt={item.title || item.challengeTitle || 'Showcase'}
                              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                            />
                          )}
                          <span
                            style={{
                              position: 'absolute',
                              bottom: '10px',
                              left: '10px',
                              background: 'rgba(0,0,0,0.75)',
                              color: '#fff',
                              fontSize: '11px',
                              fontWeight: 600,
                              padding: '3px 9px',
                              borderRadius: '4px',
                              backdropFilter: 'blur(4px)',
                            }}
                          >
                            {item.challengeTitle || 'Challenge / Hackathon'}
                          </span>
                        </div>
                        <p className="lbl">{item.category || 'General'} · {item.placement || 'Winner'}</p>
                        <h3 style={{ margin: '4px 0' }}>{item.title || 'Project Submission'}</h3>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                          {contenderPic ? (
                            <img
                              src={contenderPic}
                              alt={contenderName}
                              style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover', border: '1.5px solid rgba(52, 245, 197, 0.4)' }}
                            />
                          ) : (
                            <span className="av" style={{ width: '32px', height: '32px', borderRadius: '50%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              {initials}
                            </span>
                          )}
                          <span style={{ fontWeight: 600 }}>{contenderName}</span>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)', width: '100%', gridColumn: '1 / -1' }}>
                    <h3 style={{ marginBottom: '8px' }}>No Showcase Items Available</h3>
                    <p className="mut" style={{ fontSize: '14px', maxWidth: '480px', margin: '0 auto' }}>
                      Curated exhibitions and portfolios will appear here once participants submit work and it is approved for public display.
                    </p>
                  </div>
                )}
              </div>
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 12: ABOUT ================= */}
        {activeHash === 'about' && (
          <section id="about">
            <div className="w" style={{ paddingTop: '60px' }}>
              <div className="two">
                <div>
                  <p className="lbl">About</p>
                  <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 18px' }}>
                    A place to be seen for the work you do.
                  </h1>
                </div>
                <div>
                  <p className="mut" style={{ marginBottom: '14px' }}>
                    <b style={{ color: 'var(--ink)' }}>Mission.</b> Give designers and developers real briefs, fair judging and public recognition.
                  </p>
                  <p className="mut">
                    <b style={{ color: 'var(--ink)' }}>Vision.</b> A trusted international stage for emerging talent, where every result is published openly.
                  </p>
                </div>
              </div>
            </div>
            <div className="sec process-section" style={{ marginTop: '56px', padding: '0 0 60px' }}>
              <div className="w">
                <div className="process__inner">
                  {/* Sticky Intro Column with Connected Progress Indicator */}
                  <div className="process__intro" ref={processIntroRef}>
                    <span className="st" style={{ background: 'rgba(52, 245, 197, 0.1)', color: '#34f5c5', borderColor: 'rgba(52, 245, 197, 0.25)', marginBottom: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34f5c5' }}></span>
                      How it works
                    </span>
                    <h2 style={{ fontSize: '32px', margin: '8px 0 10px', color: 'var(--ink)' }}>From sign-up to winning, in five simple steps</h2>
                    <p className="process__lead">Here&apos;s the whole thing, start to finish.</p>

                    <ol className="progress" aria-label="Step progress">
                      {[
                        { num: 0, label: 'Go solo or pair up' },
                        { num: 1, label: 'Secure Your Spot' },
                        { num: 2, label: 'Design and submit' },
                        { num: 3, label: 'Get evaluated' },
                        { num: 4, label: 'Results and rewards' },
                      ].map((s) => (
                        <li
                          key={s.num}
                          data-step={s.num}
                          className={`${activeProcessStep === s.num ? 'is-active' : ''} ${s.num < activeProcessStep ? 'is-done' : ''}`}
                          onClick={() => scrollToProcessStep(s.num)}
                        >
                          <span className="progress__dot"></span>
                          <span className="progress__label">{s.label}</span>
                        </li>
                      ))}
                    </ol>

                    <Link className="btn process__cta" href="/auth/participant/register">
                      Register
                    </Link>
                  </div>

                  {/* Scroll-Stacking Cards Container */}
                  <div className="tute-steps-stack" ref={processStackRef}>
                    {/* Step 01 */}
                    <div className="tute-step-card" data-step-index="0">
                      <span className="tute-step__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="9" cy="8" r="3.5" />
                          <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
                          <circle cx="17" cy="9" r="2.5" />
                          <path d="M21.5 18.5a4.5 4.5 0 0 0-6-4.2" />
                        </svg>
                      </span>
                      <div className="tute-step__title">
                        <span className="tute-step__num">Step 01</span>
                        <h3>Go solo or pair up</h3>
                      </div>
                      <span className="tute-step__pill">1 or 2 people</span>
                      <p>Enter alone or as a team of two. Find a partner from the platform.</p>
                      <div className="tute-step__note">
                        <span className="tute-step__note-arrow" aria-hidden="true">
                          <svg viewBox="0 0 64 88" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6c22 4 40 22 36 42-3 14-17 22-27 16-9-6-7-20 4-22 12-2 20 10 17 24-3 11-14 18-30 18" />
                            <path d="M22 9c19 5 33 20 31 37" opacity=".35" />
                            <path d="M18 84l8-10M18 84l12 3" />
                          </svg>
                        </span>
                        <span className="tute-step__note-text">Solo entries are judged exactly like teams. No handicap either way.</span>
                      </div>
                    </div>

                    {/* Step 02 */}
                    <div className="tute-step-card" data-step-index="1">
                      <span className="tute-step__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <rect x="4" y="3" width="16" height="18" rx="2" />
                          <path d="M8 8h8M8 12h8M8 16h5" />
                        </svg>
                      </span>
                      <div className="tute-step__title">
                        <span className="tute-step__num">Step 02</span>
                        <h3>Secure Your Spot</h3>
                      </div>
                      <span className="tute-step__pill">Takes under a minute</span>
                      <p>Complete a quick registration to enter exciting challenges, compete for big cash prizes, and showcase your skills.</p>
                      <div className="tute-step__note">
                        <span className="tute-step__note-arrow" aria-hidden="true">
                          <svg viewBox="0 0 64 88" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6c22 4 40 22 36 42-3 14-17 22-27 16-9-6-7-20 4-22 12-2 20 10 17 24-3 11-14 18-30 18" />
                            <path d="M22 9c19 5 33 20 31 37" opacity=".35" />
                            <path d="M18 84l8-10M18 84l12 3" />
                          </svg>
                        </span>
                        <span className="tute-step__note-text">Link arrives immediately after payment.</span>
                      </div>
                    </div>

                    {/* Step 03 */}
                    <div className="tute-step-card" data-step-index="2">
                      <span className="tute-step__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 19l7-7 3 3-7 7-3-3z" />
                          <path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" />
                          <path d="M2 2l7.586 7.586" />
                          <circle cx="11" cy="11" r="2" />
                        </svg>
                      </span>
                      <div className="tute-step__title">
                        <span className="tute-step__num">Step 03</span>
                        <h3>Design and submit</h3>
                      </div>
                      <span className="tute-step__pill">18 to 21 Sept</span>
                      <p>Challenge drops at kick-off. Submit your project by 11:50 PM on 21 September.</p>
                      <div className="tute-step__note">
                        <span className="tute-step__note-arrow" aria-hidden="true">
                          <svg viewBox="0 0 64 88" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6c22 4 40 22 36 42-3 14-17 22-27 16-9-6-7-20 4-22 12-2 20 10 17 24-3 11-14 18-30 18" />
                            <path d="M22 9c19 5 33 20 31 37" opacity=".35" />
                            <path d="M18 84l8-10M18 84l12 3" />
                          </svg>
                        </span>
                        <span className="tute-step__note-text">Keep the Project file on view access, or we cannot open it.</span>
                      </div>
                    </div>

                    {/* Step 04 */}
                    <div className="tute-step-card" data-step-index="3">
                      <span className="tute-step__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 11l3 3L22 4" />
                          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                        </svg>
                      </span>
                      <div className="tute-step__title">
                        <span className="tute-step__num">Step 04</span>
                        <h3>Get evaluated</h3>
                      </div>
                      <span className="tute-step__pill">Reviewed by the expert team</span>
                      <p>Evaluated by our admin team based on quality, creativity, usability, and adherence to the challenge requirements.</p>
                      <div className="tute-step__note">
                        <span className="tute-step__note-arrow" aria-hidden="true">
                          <svg viewBox="0 0 64 88" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6c22 4 40 22 36 42-3 14-17 22-27 16-9-6-7-20 4-22 12-2 20 10 17 24-3 11-14 18-30 18" />
                            <path d="M22 9c19 5 33 20 31 37" opacity=".35" />
                            <path d="M18 84l8-10M18 84l12 3" />
                          </svg>
                        </span>
                        <span className="tute-step__note-text">Our team reviews every entry, not just the flashy ones.</span>
                      </div>
                    </div>

                    {/* Step 05 */}
                    <div className="tute-step-card" data-step-index="4">
                      <span className="tute-step__icon" aria-hidden="true">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z" />
                          <path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />
                        </svg>
                      </span>
                      <div className="tute-step__title">
                        <span className="tute-step__num">Step 05</span>
                        <h3>Results and rewards</h3>
                      </div>
                      <span className="tute-step__pill">Results &amp; voting</span>
                      <p>Top 3 highest scores advance to public voting, and the winner takes home the prize.</p>
                      <div className="tute-step__note">
                        <span className="tute-step__note-arrow" aria-hidden="true">
                          <svg viewBox="0 0 64 88" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M18 6c22 4 40 22 36 42-3 14-17 22-27 16-9-6-7-20 4-22 12-2 20 10 17 24-3 11-14 18-30 18" />
                            <path d="M22 9c19 5 33 20 31 37" opacity=".35" />
                            <path d="M18 84l8-10M18 84l12 3" />
                          </svg>
                        </span>
                        <span className="tute-step__note-text">Results are announced in the WhatsApp group first.</span>
                      </div>
                    </div>

                    {/* Stack spacer ensuring sticky landing completes before leaving section */}
                    <div className="stack__spacer" aria-hidden="true"></div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* ================= VOTE CONFIRMATION MODAL (ARE YOU SURE) ================= */}
      <div className={`md ${voteConfirmModalOpen ? 'o' : ''}`} style={{ zIndex: 1100 }}>
        <div className="gl mp" style={{ maxWidth: '440px', padding: '28px', textAlign: 'center' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(52, 245, 197, 0.12)', border: '1px solid rgba(52, 245, 197, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', margin: '0 auto 16px' }}>
            🗳️
          </div>
          <h3 style={{ fontSize: '20px', marginBottom: '8px', color: '#fff' }}>Are you sure?</h3>
          <p style={{ color: 'var(--mu)', fontSize: '14px', lineHeight: 1.5, marginBottom: '20px' }}>
            Are you sure you want to cast your vote for <b>{nomineeToVote?.name || 'this finalist'}</b> in <b>{nomineeToVote?.category || 'this category'}</b>?
          </p>

          <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '12px 16px', textAlign: 'left', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--mu)' }}>Finalist:</span>
              <b style={{ color: '#34f5c5' }}>{nomineeToVote?.name}</b>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--mu)' }}>Project:</span>
              <span style={{ fontWeight: 600, maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {nomineeToVote?.title}
              </span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px' }}>
              <span style={{ color: 'var(--mu)' }}>Category:</span>
              <span>{nomineeToVote?.category}</span>
            </div>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--mu)', marginBottom: '22px' }}>
            ⚠️ Under voting policy, you can only choose one finalist per category and cannot vote for multiple participants.
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              className="btn gh"
              onClick={() => setVoteConfirmModalOpen(false)}
              disabled={votingLoading}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              Cancel
            </button>
            <button
              className="btn"
              onClick={handleConfirmVote}
              disabled={votingLoading}
              style={{ flex: 1, justifyContent: 'center' }}
            >
              {votingLoading ? 'Submitting...' : 'Confirm'}
            </button>
          </div>
        </div>
      </div>

      {/* ================= ALREADY VOTED MODAL ================= */}
      <div className={`md ${alreadyVotedModalOpen ? 'o' : ''}`} style={{ zIndex: 1100 }}>
        <div className="gl mp" style={{ maxWidth: '420px', padding: '28px', textAlign: 'center' }}>
          <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '26px', margin: '0 auto 16px' }}>
            🔒
          </div>
          <h3 style={{ fontSize: '20px', marginBottom: '8px', color: '#fff' }}>Already voted</h3>
          <p style={{ color: 'var(--mu)', fontSize: '14px', lineHeight: 1.5, marginBottom: '20px' }}>
            You have already voted in <b>{alreadyVotedCategoryName || 'this category'}</b>.
          </p>
          <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '12px', padding: '12px 16px', fontSize: '13px', color: 'var(--mu)', lineHeight: 1.5, marginBottom: '22px' }}>
            Under the public voting policy, each voter may only choose one finalist per category. You cannot vote for multiple participants in the same category.
          </div>
          <button
            className="btn gh"
            onClick={() => setAlreadyVotedModalOpen(false)}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            Okay, got it
          </button>
        </div>
      </div>

      {/* Voting Toast Notification */}
      {votingToast && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#14261c',
            border: '1px solid #34f5c5',
            color: '#34f5c5',
            padding: '14px 22px',
            borderRadius: '12px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.5)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontWeight: 600,
            fontSize: '14px',
          }}
        >
          <span>✓</span>
          <span>{votingToast}</span>
        </div>
      )}

      {/* ================= 2-STEP PUBLIC VOTING MODAL ================= */}
      <div className={`md ${votingModalOpen ? 'o' : ''}`}>
        <div className="gl mp">
          <button className="x" onClick={() => setVotingModalOpen(false)} aria-label="Close">
            ×
          </button>

          {voteStep === 's0' && (
            <div className="sp o">
              <span className="st">Registration Required</span>
              <h3>Please register first to vote</h3>
              <p>Please register first to access this feature. Already have an account? You can sign in.</p>
              <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
                <Link
                  className="btn"
                  href="/auth/public/register?redirect=/public#voting"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Register Now
                </Link>
                <Link
                  className="btn gh"
                  href="/auth/public/login?redirect=/public#voting"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Login
                </Link>
              </div>
            </div>
          )}

          {voteStep === 's1' && (
            <div className="sp o">
              <p className="lbl">Step 1 of 2 · Verification</p>
              <h3>Verify your email to vote</h3>
              <p>Please enter the email address you used during registration. Your email is never shown publicly.</p>
              <input
                className="f"
                placeholder="you@example.com"
                aria-label="Email"
                value={voterEmail}
                onChange={(e) => {
                  setVoterEmail(e.target.value);
                  setVotingEmailError('');
                }}
              />
              {votingEmailError && (
                <div style={{ color: '#ef4444', fontSize: '13px', margin: '8px 0 12px', fontWeight: 500 }}>
                  {votingEmailError}
                </div>
              )}
              <button
                className="btn"
                style={{ width: '100%', justifyContent: 'center', marginTop: '8px' }}
                onClick={handleSendCode}
                disabled={votingLoading}
              >
                {votingLoading ? 'Verifying email...' : 'Send verification code'}
              </button>
            </div>
          )}

          {voteStep === 's2' && (
            <div className="sp o">
              <p className="lbl">Step 2 of 2 · Enter code</p>
              <h3>Check your inbox</h3>
              <p>We sent a 6-digit code to {voterEmail || 'you@example.com'}.</p>
              <div className="otp">
                {otpCode.map((val, idx) => (
                  <input
                    key={idx}
                    value={val}
                    onChange={(e) => {
                      const newArr = [...otpCode];
                      newArr[idx] = e.target.value.slice(-1);
                      setOtpCode(newArr);
                    }}
                    maxLength={1}
                    aria-label={`Digit ${idx + 1}`}
                  />
                ))}
              </div>
              <button
                className="btn"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={handleVerifyVote}
                disabled={votingLoading}
              >
                {votingLoading ? 'Verifying...' : 'Verify and vote'}
              </button>
              <p style={{ margin: '12px 0 0', fontSize: '13px' }}>
                Didn’t get it?{' '}
                <a onClick={handleSendCode} style={{ color: 'var(--sg)', cursor: 'pointer' }}>
                  Resend code
                </a>
              </p>
            </div>
          )}

          {voteStep === 's3' && (
            <div className="sp o">
              <span className="st g">Vote submitted</span>
              <h3>Thank you. Your vote is recorded.</h3>
              <div className="kv">
                <span>Category</span>
                {selectedNominee.category}
              </div>
              <div className="kv">
                <span>Nominee</span>
                {selectedNominee.name} · {selectedNominee.title}
              </div>
              <div className="kv" style={{ border: 0 }}>
                <span>Status</span>Confirmed
              </div>
              <p style={{ margin: '12px 0 16px', fontSize: '13px' }}>
                One vote per category under the current policy. Results are published after voting closes.
              </p>
              <button className="btn gh" onClick={() => setVotingModalOpen(false)}>
                Back to nominees
              </button>
            </div>
          )}

          {voteStep === 's4' && (
            <div className="sp o">
              <span className="st off">Verification failed</span>
              <h3>That code didn’t match.</h3>
              <p>Check the code and try again, or request a new one. Your vote has not been counted.</p>
              <button className="btn" onClick={() => setVoteStep('s2')}>
                Try again
              </button>
            </div>
          )}

          {voteStep === 's5' && (
            <div className="sp o">
              <span className="st off">Vote already recorded</span>
              <h3>You have already voted. Multiple votes are not allowed.</h3>
              <p>The current policy allows only one vote per category. You can still vote in other open categories.</p>
              <button className="btn gh" onClick={() => setVotingModalOpen(false)}>
                Browse categories
              </button>
            </div>
          )}

          <div className="pv">
            <span>Preview workflow:</span>
            <button onClick={() => { setVoteStep('s1'); setVotingActiveStep(4); }}>Step 4: Vote</button>
            <button onClick={() => { setVoteStep('s2'); setVotingActiveStep(5); }}>Step 5: Verify</button>
            <button onClick={() => { setVoteStep('s3'); setVotingActiveStep(6); }}>Step 6: Confirmed</button>
            <button onClick={() => setVoteStep('s4')}>Failed</button>
            <button onClick={() => setVoteStep('s5')}>Already voted</button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer>
        <div className="w">
          <div className="ft">
            <div>
              <a className="logo" onClick={() => navigateTo('home')}>
                <i>P</i>Portfolio Builders
              </a>
              <p className="mut" style={{ marginTop: '14px', maxWidth: '34ch', fontSize: '14px' }}>
                An Admin-run platform for challenges, hackathons and annual awards.
              </p>
            </div>
            <div>
              <h4>Explore</h4>
              <a onClick={() => navigateTo('explore')}>Explore Challenges</a>
              <a onClick={() => navigateTo('hackathons')}>Hackathons</a>
              <a onClick={() => navigateTo('awards')}>Annual Awards</a>
              <a onClick={() => navigateTo('voting')}>Public Voting</a>
              <a onClick={() => navigateTo('winners')}>Winners</a>
              <a onClick={() => navigateTo('showcase')}>Participant Showcase</a>
            </div>
            <div>
              <h4>Platform</h4>
              <a onClick={() => navigateTo('about')}>About</a>
              <a onClick={() => navigateTo('about')}>Rules and Guidelines</a>
              <a onClick={() => navigateTo('about')}>FAQs</a>
            </div>
            <div>
              <h4>Contact</h4>
              <a href="mailto:hello@portfoliobuilders.in">hello@portfoliobuilders.in</a>
              <a href="#">Kerala, India</a>
              <a href="#">LinkedIn</a>
              <a href="#">Instagram</a>
            </div>
          </div>
          <div className="cp">
            <span>© 2026 Portfolio Builders. All rights reserved.</span>
            <a onClick={() => navigateTo('home')} style={{ display: 'inline', color: 'var(--sg)' }}>
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
