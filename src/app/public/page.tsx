'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';

export default function PublicWebsitePage() {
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
  const [selectedStatus, setSelectedStatus] = useState('Any status');
  const [selectedParticipation, setSelectedParticipation] = useState('Any participation');

  // Selected Challenge for Public Exploration (No registration)
  const [selectedChallenge, setSelectedChallenge] = useState<any>(null);

  // Hackathons filter state (All, Online, Upcoming, Live, Completed)
  const [selectedHackathonFilter, setSelectedHackathonFilter] = useState('All');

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
  const [otpCode, setOtpCode] = useState(['4', '8', '2', '1', '0', '7']);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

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
  const [selectedNominee, setSelectedNominee] = useState<any>({
    id: 'nom-checkout',
    name: 'Meera N.',
    title: 'Checkout, simplified',
    category: 'People’s Choice · UI',
    categoryId: 'cat-pc-ui',
    description: 'A three-step checkout for a regional e-commerce brand. Redesign cut form fields by half and added clear error recovery.',
    demoUrl: 'https://figma.com/proto/checkout-simplified',
    githubUrl: 'https://github.com/example/checkout-redesign',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    files: [
      { id: 'f1', fileName: 'screenshot-01-checkout-flow.png', fileType: 'image/png', fileSize: '1.4 MB', fileUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80' },
      { id: 'f2', fileName: 'screenshot-02-payment-selection.png', fileType: 'image/png', fileSize: '1.1 MB', fileUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=1200&auto=format&fit=crop&q=80' },
      { id: 'f3', fileName: 'screenshot-03-order-confirmation.png', fileType: 'image/png', fileSize: '950 KB', fileUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80' },
    ],
    screenshots: [
      { id: 'f1', fileName: 'screenshot-01-checkout-flow.png', fileType: 'image/png', fileSize: '1.4 MB', fileUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80' },
      { id: 'f2', fileName: 'screenshot-02-payment-selection.png', fileType: 'image/png', fileSize: '1.1 MB', fileUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=1200&auto=format&fit=crop&q=80' },
      { id: 'f3', fileName: 'screenshot-03-order-confirmation.png', fileType: 'image/png', fileSize: '950 KB', fileUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80' },
    ],
    score: 96,
    rank: 1,
    coverClass: 'c3',
    challengeTitle: 'E-Commerce UX Redesign',
  });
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

    fetch('/api/voting')
      .then((res) => res.json())
      .then((data) => {
        if (data.categories && data.categories.length > 0) {
          setVotingCategories(data.categories);
          const defaultCat = data.categories.find((c: any) => c.nominations?.length > 0) || data.categories[0];
          if (defaultCat) {
            setSelectedVotingCategoryId(defaultCat.id);
          }
        }
        if (data.winners) setWinners(data.winners);
        if (data.currentUser) {
          setCurrentUser(data.currentUser);
          setVoterEmail(data.currentUser.email);
        }
        if (data.userVotes) setUserVotes(data.userVotes);
      })
      .catch(() => {});
  }, []);

  const navigateTo = (hash: string) => {
    window.location.hash = hash;
    setActiveHash(hash);
    setDrawerOpen(false);
  };

  const handleSendCode = async () => {
    setVotingEmailError('');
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
          nominationId: selectedNominee.id,
          categoryId: selectedNominee.categoryId || selectedVotingCategoryId || 'cat-pc-ui',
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
          nominationId: selectedNominee.id,
          categoryId: selectedNominee.categoryId || selectedVotingCategoryId || 'cat-pc-ui',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setVoteStep('s3');
        setVotingActiveStep(6); // Step 6: Confirmed
        if (data.vote) {
          setUserVotes((prev) => [...prev, data.vote]);
        }
      } else if (data.alreadyVoted) {
        setVoteStep('s5');
      } else {
        setVoteStep('s4');
      }
    } catch {
      setVoteStep('s4');
    } finally {
      setVotingLoading(false);
    }
  };

  const openVoteModal = (nominee?: any) => {
    if (nominee) setSelectedNominee(nominee);
    setVotingEmailError('');
    setVotingActiveStep((prev) => Math.max(prev, 4)); // Step 4: Vote
    if (!currentUser) {
      setVoteStep('s0');
    } else {
      const targetCatId = nominee?.categoryId || selectedVotingCategoryId || 'cat-pc-ui';
      const hasVoted = userVotes.some(
        (v) => (targetCatId && v.categoryId === targetCatId) || v.nominationId === nominee?.id
      );
      if (hasVoted) {
        setVoteStep('s5');
      } else {
        setVoteStep('s1');
      }
    }
    setVotingModalOpen(true);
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
            <a className="btn gh s" href="/auth/public/login">
              Voter Sign In
            </a>
            <a className="btn s" href="/auth/participant/register">
              Join as Participant
            </a>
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
        <div className={`sr ${searchOpen ? 'o' : ''}`}>
          <input
            placeholder="Search challenges, nominees, winners and participants"
            aria-label="Search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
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
          ['About', 'about'],
        ].map(([label, hash]) => (
          <a key={hash} onClick={() => navigateTo(hash)}>
            {label}
          </a>
        ))}
        <a href="/participant" style={{ color: 'var(--sg)', marginTop: '16px' }}>
          Sign in to Participant Portal →
        </a>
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

                <aside className="gl live">
                  <span className="st live">Live now</span>
                  <span className="dur" style={{ marginLeft: '8px' }}>
                    Hourly challenge
                  </span>
                  <p className="t">02h 35m</p>
                  <p className="mut">remaining · Speed UI: Mobile Checkout</p>
                  <div className="kv" style={{ marginTop: '16px' }}>
                    <span>Submission</span>Today, 5:00 PM
                  </div>
                  <div className="kv">
                    <span>Participation</span>Individual
                  </div>
                  <div className="kv" style={{ border: 0 }}>
                    <span>Prize</span>₹5,000
                  </div>
                  <a
                    className="btn gh"
                    onClick={() => navigateTo('challenge')}
                    style={{ marginTop: '14px', width: '100%', justifyContent: 'center' }}
                  >
                    View challenge
                  </a>
                </aside>
              </div>
            </div>

            <div className="w">
              <div className="stat">
                <div>
                  <b>128</b>Competitions published
                </div>
                <div>
                  <b>18,400</b>Participants
                </div>
                <div>
                  <b>64</b>Awards published
                </div>
                <div>
                  <b>310</b>Recognised winners
                </div>
              </div>
              <p className="mut" style={{ fontSize: '12px', marginTop: '8px' }}>
                Illustrative sample values backed by PostgreSQL.
              </p>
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
                <ul className="ls">
                  <li>
                    <div>
                      <a onClick={() => navigateTo('challenge')}>
                        <b style={{ fontWeight: 500 }}>Speed UI: Mobile Checkout</b>
                      </a>
                      <small style={{ display: 'block', color: 'var(--mut)' }}>
                        Hourly challenge · Individual
                      </small>
                    </div>
                    <span className="st live" style={{ marginLeft: 'auto' }}>
                      Live
                    </span>
                    <span className="r" style={{ minWidth: '120px' }}>
                      Ends in 02h 35m
                    </span>
                  </li>
                  <li>
                    <div>
                      <a onClick={() => navigateTo('challenge')}>
                        <b style={{ fontWeight: 500 }}>Daily Brief: Grocery App Onboarding</b>
                      </a>
                      <small style={{ display: 'block', color: 'var(--mut)' }}>
                        Daily challenge · Team of 2–4
                      </small>
                    </div>
                    <span className="st live" style={{ marginLeft: 'auto' }}>
                      Live
                    </span>
                    <span className="r" style={{ minWidth: '120px' }}>
                      Submission closes tonight
                    </span>
                  </li>
                  <li>
                    <div>
                      <a onClick={() => navigateTo('challenge')}>
                        <b style={{ fontWeight: 500 }}>Weekly UI: Travel Dashboard</b>
                      </a>
                      <small style={{ display: 'block', color: 'var(--mut)' }}>
                        Weekly challenge · Individual
                      </small>
                    </div>
                    <span className="st live" style={{ marginLeft: 'auto' }}>
                      Live
                    </span>
                    <span className="r" style={{ minWidth: '120px' }}>
                      Ends in 3 days
                    </span>
                  </li>
                </ul>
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
                <div className="fg">
                  <div className="cov big">
                    <div>
                      <span className="dur">Yearly challenge</span>
                      <span className="st g" style={{ marginLeft: '8px' }}>
                        Registration open
                      </span>
                      <h2 style={{ margin: '10px 0 6px' }}>The Redesign Prize 2026</h2>
                      <p className="mut">Registration closes in 12 days · Prize pool ₹2,00,000</p>
                      <a
                        className="btn"
                        onClick={() => navigateTo('challenge')}
                        style={{ marginTop: '16px' }}
                      >
                        View challenge
                      </a>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gap: '26px' }}>
                    <div>
                      <div className="cov c3" style={{ height: '150px' }}></div>
                      <p className="dur" style={{ marginTop: '12px' }}>
                        Monthly challenge
                      </p>
                      <h3>December Case Study</h3>
                      <p className="mut" style={{ fontSize: '14px' }}>
                        Registration opens 25 Nov · Team of 2–4
                      </p>
                    </div>
                    <div>
                      <div className="cov c2" style={{ height: '150px' }}></div>
                      <p className="dur" style={{ marginTop: '12px' }}>
                        Daily challenge
                      </p>
                      <h3>Fintech Onboarding UX</h3>
                      <p className="mut" style={{ fontSize: '14px' }}>
                        Registration closes in 2 days
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="sec">
              <div className="w two">
                <div>
                  <p className="lbl">Upcoming competitions</p>
                  <h2 style={{ marginBottom: '20px' }}>On the calendar</h2>
                  <ul className="ls">
                    <li>
                      <div>
                        <a onClick={() => navigateTo('challenge')}>
                          <b style={{ fontWeight: 500 }}>Fintech Onboarding UX</b>
                        </a>
                        <small style={{ display: 'block', color: 'var(--mut)' }}>
                          Starts 22 Nov · Daily
                        </small>
                      </div>
                      <span className="st g" style={{ marginLeft: 'auto' }}>
                        Registration open
                      </span>
                      <span className="r" style={{ minWidth: '120px' }}>
                        Closes in 2 days
                      </span>
                    </li>
                    <li>
                      <div>
                        <a onClick={() => navigateTo('challenge')}>
                          <b style={{ fontWeight: 500 }}>December Case Study</b>
                        </a>
                        <small style={{ display: 'block', color: 'var(--mut)' }}>
                          Starts 1 Dec · Monthly
                        </small>
                      </div>
                      <span className="st up" style={{ marginLeft: 'auto' }}>
                        Upcoming
                      </span>
                      <span className="r" style={{ minWidth: '120px' }}>
                        Opens 25 Nov
                      </span>
                    </li>
                    <li>
                      <div>
                        <a onClick={() => navigateTo('voting')}>
                          <b style={{ fontWeight: 500 }}>Annual Awards 2026 voting</b>
                        </a>
                        <small style={{ display: 'block', color: 'var(--mut)' }}>
                          Opens 1 Dec
                        </small>
                      </div>
                      <span className="st up" style={{ marginLeft: 'auto' }}>
                        Upcoming
                      </span>
                      <span className="r" style={{ minWidth: '120px' }}>
                        Public voting
                      </span>
                    </li>
                  </ul>
                </div>
                <div>
                  <p className="lbl">Featured hackathons</p>
                  <h2 style={{ marginBottom: '20px' }}>Build together</h2>
                  <ul className="ls">
                    <li>
                      <div>
                        <a onClick={() => navigateTo('hackathons')}>
                          <b style={{ fontWeight: 500 }}>Kerala Product Hackathon</b>
                        </a>
                        <small style={{ display: 'block', color: 'var(--mut)' }}>
                          14–16 Dec · Kochi
                        </small>
                      </div>
                      <span className="st up" style={{ marginLeft: 'auto' }}>
                        100% Online
                      </span>
                      <span className="r" style={{ minWidth: '120px' }}>
                        Registration open
                      </span>
                    </li>
                    <li>
                      <div>
                        <a onClick={() => navigateTo('hackathons')}>
                          <b style={{ fontWeight: 500 }}>Open Web Sprint</b>
                        </a>
                        <small style={{ display: 'block', color: 'var(--mut)' }}>
                          20–21 Dec · Online
                        </small>
                      </div>
                      <span className="st up" style={{ marginLeft: 'auto' }}>
                        Online
                      </span>
                      <span className="r" style={{ minWidth: '120px' }}>
                        Registration open
                      </span>
                    </li>
                  </ul>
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
                <div className="win">
                  <div>
                    <div className="cov" style={{ height: '210px', marginBottom: '12px' }}></div>
                    <p className="lbl">Best UX Design · Checkout Redesign</p>
                    <h3 style={{ margin: '4px 0' }}>Checkout, simplified</h3>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                      <span className="av" style={{ width: '30px', height: '30px', fontSize: '11px' }}>
                        MN
                      </span>
                      <span>Meera N.</span>
                    </div>
                    <a className="btn gh s" onClick={() => navigateTo('showcase')}>
                      View portfolio
                    </a>
                  </div>
                  <div>
                    <div className="cov c2" style={{ height: '210px', marginBottom: '12px' }}></div>
                    <p className="lbl">Best App Redesign · Weekly UI</p>
                    <h3 style={{ margin: '4px 0' }}>Wayfinder</h3>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                      <span className="av" style={{ width: '30px', height: '30px', fontSize: '11px' }}>
                        TP
                      </span>
                      <span>Team Parallel</span>
                    </div>
                    <a className="btn gh s" onClick={() => navigateTo('showcase')}>
                      View portfolio
                    </a>
                  </div>
                  <div>
                    <div className="cov c3" style={{ height: '210px', marginBottom: '12px' }}></div>
                    <p className="lbl">Best Website Redesign · Redesign Prize 2025</p>
                    <h3 style={{ margin: '4px 0' }}>Munnar Stays</h3>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                      <span className="av" style={{ width: '30px', height: '30px', fontSize: '11px' }}>
                        AK
                      </span>
                      <span>Arun K.</span>
                    </div>
                    <a className="btn gh s" onClick={() => navigateTo('showcase')}>
                      View portfolio
                    </a>
                  </div>
                </div>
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
                  style={{ width: '300px' }}
                  placeholder="Search challenges"
                  aria-label="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <select className="in" aria-label="Sort">
                  <option>Sort: Closing soon</option>
                  <option>Newest</option>
                  <option>Prize</option>
                </select>
              </div>

              <div className="chips">
                {['All', 'Daily', 'Weekly', 'Monthly', 'Yearly', 'UI Design', 'UX Design'].map((d) => (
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
                {['Any status', 'Upcoming', 'Registration open', 'Live', 'Closing soon', 'Completed'].map((s) => (
                  <button
                    key={s}
                    aria-pressed={selectedStatus === s}
                    onClick={() => setSelectedStatus(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>

              <div className="chips">
                {['Any participation', 'Individual', 'Team'].map((p) => (
                  <button
                    key={p}
                    aria-pressed={selectedParticipation === p}
                    onClick={() => setSelectedParticipation(p)}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div style={{ marginTop: '16px' }}>
                {challenges.length > 0 ? (
                  challenges
                    .filter((c) => {
                      if (searchQuery && !c.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                      if (selectedDuration !== 'All' && c.categoryName && !c.categoryName.toLowerCase().includes(selectedDuration.toLowerCase()) && c.durationType !== selectedDuration.toUpperCase()) return false;
                      return true;
                    })
                    .map((c, i) => (
                      <div key={c.id} className="lst">
                        <div className={`cov ${i % 3 === 1 ? 'c2' : i % 3 === 2 ? 'c3' : ''}`}></div>
                        <div>
                          <span className="dur">{c.durationDisplay || 'Daily challenge'}</span>
                          <span className="st live" style={{ marginLeft: '8px' }}>
                            {c.status.replace(/_/g, ' ')}
                          </span>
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
                          <b>{c.status === 'LIVE' ? 'Ends in 2 days' : 'Open'}</b>
                          <a
                            className="btn gh"
                            onClick={() => {
                              setSelectedChallenge(c);
                              navigateTo('challenge');
                            }}
                          >
                            View details
                          </a>
                        </div>
                      </div>
                    ))
                ) : (
                  <div className="stt" style={{ marginTop: '20px' }}>
                    <div>
                      <h3>Loading challenges...</h3>
                      <div className="sk"></div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div style={{ height: '70px' }}></div>
          </section>
        )}

        {/* ================= SECTION 3: CHALLENGE DETAILS ================= */}
        {activeHash === 'challenge' && (() => {
          const activeChallenge = selectedChallenge || (challenges.length > 0 ? challenges[0] : null) || {
            title: 'Fintech Onboarding UX',
            durationDisplay: 'Daily · 24 hours',
            durationType: 'Daily',
            status: 'LIVE',
            categoryName: 'UX Design',
            participationType: 'Individual or Team (2–4)',
            prizePool: '₹50,000',
            registrationFee: 149,
            overview: 'New users abandon savings apps during sign-up. Redesign the first-time flow so someone can open an account and set a first goal in under three minutes.',
            objectives: 'Reduce steps and cognitive load.\nExplain trust and security clearly.\nPrototype the complete happy path.',
            eligibility: 'Open to students and professionals in India.\nIndividual or team. Team size: minimum 2, maximum 4.\nOriginal work only. One submission, before the deadline.',
          };

          return (
            <section id="challenge">
              <div className="w" style={{ paddingTop: '44px' }}>
                <a className="mut" onClick={() => navigateTo('explore')} style={{ cursor: 'pointer' }}>
                  ← Back to challenges
                </a>
                <div className="cov ban" style={{ marginTop: '18px' }}>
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
                    <small>Submission deadline</small>{activeChallenge.submissionDeadline ? new Date(activeChallenge.submissionDeadline).toLocaleDateString() : 'Closing soon'}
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
                        {(activeChallenge.objectives ? activeChallenge.objectives.split('\n').filter(Boolean) : [
                          'Reduce steps and cognitive load.',
                          'Explain trust and security clearly.',
                          'Prototype the complete happy path.',
                        ]).map((obj: string, i: number) => (
                          <li key={i}>{obj}</li>
                        ))}
                      </ul>
                    </article>
                    <article>
                      <h3>Eligibility, participation and rules</h3>
                      <ul>
                        {(activeChallenge.eligibility ? activeChallenge.eligibility.split('\n').filter(Boolean) : [
                          'Open to students and professionals worldwide.',
                          'Individual or team. Team size: minimum 2, maximum 4.',
                          'Original work only. One submission, before the deadline.',
                        ]).map((rule: string, i: number) => (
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
        {activeHash === 'hackathons' && (() => {
          const filteredHackathons = hackathons.filter((h) => {
            if (selectedHackathonFilter === 'All') return true;
            const fmt = (h.format || '').toUpperCase();
            const st = (h.status || '').toUpperCase();
            if (selectedHackathonFilter === 'Online') return true; // All hackathons are online
            if (selectedHackathonFilter === 'Upcoming') return st === 'UPCOMING' || st === 'REGISTRATION_OPEN';
            if (selectedHackathonFilter === 'Live') return st === 'LIVE' || st === 'ACTIVE';
            if (selectedHackathonFilter === 'Completed') return st === 'COMPLETED' || st === 'CLOSED' || st === 'UNDER_EVALUATION';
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
                        <div className={`cov ${i === 0 ? 'c4' : i === 1 ? 'c2' : 'c3'}`}></div>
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
                          <span className="st" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--sg)', border: '1px solid var(--ln)', textAlign: 'center', display: 'inline-block', padding: '6px 14px', borderRadius: '8px', fontSize: '13px' }}>
                            Public Schedule
                          </span>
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
          // Available categories (from DB or fallbacks)
          const availableCategories = votingCategories.length > 0 ? votingCategories : [
            { id: 'cat-pc-ui', name: 'People’s Choice · UI' },
            { id: 'cat-best-ux', name: 'Best UX Design' },
            { id: 'cat-web-redesign', name: 'Best Website Redesign' },
            { id: 'cat-innovation', name: 'Innovation Award' },
          ];

          const currentCat = availableCategories.find((c: any) => c.id === selectedVotingCategoryId) || availableCategories[0];
          const hasVotedInCat = userVotes.some(
            (v) => (v.categoryId && v.categoryId === currentCat.id) || (selectedNominee && v.nominationId === selectedNominee.id)
          );

          // Nominees for the selected category (Filtered to Top 3 Highest Scoring Finalists)
          const nomineesForCat = (currentCat?.nominations && currentCat.nominations.length > 0)
            ? currentCat.nominations.slice(0, 3).map((n: any, idx: number) => {
                const subFiles = n.submission?.files || [];
                const imgScreenshots = subFiles.filter((f: any) =>
                  f.fileType?.startsWith('image') || (f.fileUrl && f.fileUrl.match(/\.(jpeg|jpg|gif|png|webp|svg)/i))
                );
                const videoFile = subFiles.find((f: any) =>
                  f.fileType?.startsWith('video') || (f.fileUrl && f.fileUrl.match(/\.(mp4|webm|mov)/i))
                );
                const finalVideoUrl = n.submission?.videoUrl || videoFile?.fileUrl || null;
                const score = n.submission?.publishedScore || (idx === 0 ? 96 : idx === 1 ? 93 : 89);
                const rank = n.submission?.publishedRank || idx + 1;

                return {
                  id: n.id,
                  name: `Contender #${idx + 1} (Anonymous Finalist)`,
                  title: n.nomineeTitle || n.submission?.title || 'Design Work',
                  category: currentCat.name,
                  categoryId: currentCat.id,
                  description: n.description || n.submission?.detailedWriteup || n.submission?.shortDescription || 'Selected as official Top 3 highest evaluation score finalist for public voting.',
                  demoUrl: n.submission?.demoUrl || 'https://figma.com/proto/project-preview',
                  githubUrl: n.submission?.githubUrl || null,
                  videoUrl: finalVideoUrl,
                  files: subFiles,
                  screenshots: imgScreenshots,
                  score,
                  rank,
                  coverClass: idx === 0 ? 'c3' : idx === 1 ? 'c2' : 'c4',
                  challengeTitle: n.submission?.challenge?.title || 'Design & Engineering Challenge',
                };
              })
            : [
                {
                  id: 'nom-checkout',
                  name: 'Contender #1 (Anonymous Finalist)',
                  title: 'Checkout, simplified',
                  category: currentCat?.name || 'People’s Choice · UI',
                  categoryId: currentCat?.id || 'cat-pc-ui',
                  description: 'A three-step checkout for a regional e-commerce brand. Redesign cut form fields by half and added clear error recovery.',
                  demoUrl: 'https://figma.com/proto/checkout-simplified',
                  githubUrl: 'https://github.com/example/checkout-redesign',
                  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
                  files: [
                    { id: 'f1', fileName: 'screenshot-01-checkout-flow.png', fileType: 'image/png', fileSize: '1.4 MB', fileUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f2', fileName: 'screenshot-02-payment-selection.png', fileType: 'image/png', fileSize: '1.1 MB', fileUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f3', fileName: 'screenshot-03-order-confirmation.png', fileType: 'image/png', fileSize: '950 KB', fileUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80' },
                  ],
                  screenshots: [
                    { id: 'f1', fileName: 'screenshot-01-checkout-flow.png', fileType: 'image/png', fileSize: '1.4 MB', fileUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f2', fileName: 'screenshot-02-payment-selection.png', fileType: 'image/png', fileSize: '1.1 MB', fileUrl: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f3', fileName: 'screenshot-03-order-confirmation.png', fileType: 'image/png', fileSize: '950 KB', fileUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=1200&auto=format&fit=crop&q=80' },
                  ],
                  score: 96,
                  rank: 1,
                  coverClass: 'c3',
                  challengeTitle: 'E-Commerce UX Redesign',
                },
                {
                  id: 'nom-wayfinder',
                  name: 'Contender #2 (Anonymous Finalist)',
                  title: 'Wayfinder Travel Dashboard',
                  category: currentCat?.name || 'People’s Choice · UI',
                  categoryId: currentCat?.id || 'cat-pc-ui',
                  description: 'A trip-planning dashboard with clear typography, intuitive itinerary navigation, and booking management.',
                  demoUrl: 'https://figma.com/proto/wayfinder-dashboard',
                  githubUrl: 'https://github.com/example/wayfinder-dashboard',
                  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
                  files: [
                    { id: 'f4', fileName: 'screenshot-01-travel-dash.png', fileType: 'image/png', fileSize: '1.8 MB', fileUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f5', fileName: 'screenshot-02-itinerary.png', fileType: 'image/png', fileSize: '1.2 MB', fileUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f6', fileName: 'screenshot-03-interactive-maps.png', fileType: 'image/png', fileSize: '1.5 MB', fileUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80' },
                  ],
                  screenshots: [
                    { id: 'f4', fileName: 'screenshot-01-travel-dash.png', fileType: 'image/png', fileSize: '1.8 MB', fileUrl: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f5', fileName: 'screenshot-02-itinerary.png', fileType: 'image/png', fileSize: '1.2 MB', fileUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f6', fileName: 'screenshot-03-interactive-maps.png', fileType: 'image/png', fileSize: '1.5 MB', fileUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1200&auto=format&fit=crop&q=80' },
                  ],
                  score: 93,
                  rank: 2,
                  coverClass: 'c2',
                  challengeTitle: 'Mobile App Redesign',
                },
                {
                  id: 'nom-vitalsync',
                  name: 'Contender #3 (Anonymous Finalist)',
                  title: 'VitalSync Health Tracker',
                  category: currentCat?.name || 'People’s Choice · UI',
                  categoryId: currentCat?.id || 'cat-pc-ui',
                  description: 'Streamlined health and tele-consultation platform with real-time biometric metrics and prescription delivery sync.',
                  demoUrl: 'https://figma.com/proto/vitalsync-preview',
                  githubUrl: 'https://github.com/example/vitalsync-health',
                  videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
                  files: [
                    { id: 'f7', fileName: 'screenshot-01-vitals-overview.png', fileType: 'image/png', fileSize: '1.3 MB', fileUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f8', fileName: 'screenshot-02-telehealth.png', fileType: 'image/png', fileSize: '1.6 MB', fileUrl: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f9', fileName: 'screenshot-03-prescription.png', fileType: 'image/png', fileSize: '890 KB', fileUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=80' },
                  ],
                  screenshots: [
                    { id: 'f7', fileName: 'screenshot-01-vitals-overview.png', fileType: 'image/png', fileSize: '1.3 MB', fileUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f8', fileName: 'screenshot-02-telehealth.png', fileType: 'image/png', fileSize: '1.6 MB', fileUrl: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=1200&auto=format&fit=crop&q=80' },
                    { id: 'f9', fileName: 'screenshot-03-prescription.png', fileType: 'image/png', fileSize: '890 KB', fileUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=1200&auto=format&fit=crop&q=80' },
                  ],
                  score: 89,
                  rank: 3,
                  coverClass: 'c4',
                  challengeTitle: 'Fintech & Health Experience',
                },
              ];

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
                  {/* Top 3 Selection Rule Banner */}
                  <div
                    style={{
                      background: 'linear-gradient(135deg, rgba(20, 38, 28, 0.6), rgba(10, 20, 15, 0.8))',
                      border: '1px solid rgba(52, 245, 197, 0.3)',
                      borderRadius: '16px',
                      padding: '18px 22px',
                      marginBottom: '26px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '20px' }}>🏆</span>
                        <h3 style={{ margin: 0, fontSize: '16px', color: '#34f5c5' }}>
                          Official Finalists: Top 3 Highest Evaluated Scores
                        </h3>
                      </div>
                      <p style={{ color: 'var(--mu)', margin: '6px 0 0', fontSize: '13px', maxWidth: '75ch' }}>
                        Prizes are strictly reserved for top contenders. Only the 3 top scores from rubric evaluations are nominated for public voting. Browse their uploaded walkthrough videos and design screenshots to select your winner.
                      </p>
                    </div>
                    <span className="st g" style={{ fontSize: '12px', padding: '6px 14px' }}>
                      Top 3 Only Policy Enforced
                    </span>
                  </div>

                  <div className="hd">
                    <div>
                      <p className="lbl">{currentCat.name}</p>
                      <h2>Step 2: Browse Top 3 Nominees ({nomineesForCat.length})</h2>
                    </div>
                    {hasVotedInCat && (
                      <span className="st g" style={{ fontSize: '13px', padding: '6px 14px' }}>
                        ✓ You voted in this category
                      </span>
                    )}
                  </div>

                  <div className="nom" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                    {nomineesForCat.map((nom: any, idx: number) => {
                      const isThisNomineeVoted = userVotes.some((v) => v.nominationId === nom.id);
                      const rankBadge = nom.rank === 1 ? '🥇 Top Score #1' : nom.rank === 2 ? '🥈 Top Score #2' : nom.rank === 3 ? '🥉 Top Score #3' : `Top Finalist #${idx + 1}`;
                      const rankColor = nom.rank === 1 ? '#34f5c5' : 'var(--tx)';

                      return (
                        <div
                          key={nom.id}
                          style={{
                            background: 'var(--p)',
                            border: '1px solid var(--ln)',
                            borderRadius: '16px',
                            padding: '16px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            transition: 'transform 0.2s, border-color 0.2s',
                          }}
                        >
                          <div>
                            {/* Rank and Score Header */}
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                              <span style={{ fontWeight: 700, fontSize: '13px', color: rankColor }}>
                                {rankBadge}
                              </span>
                              <span
                                style={{
                                  background: 'rgba(52, 245, 197, 0.12)',
                                  color: '#34f5c5',
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  fontSize: '12px',
                                  fontWeight: 600,
                                }}
                              >
                                {nom.score}/100 Marks
                              </span>
                            </div>

                            {/* Cover Screenshot or Gradient */}
                            {nom.screenshots && nom.screenshots.length > 0 ? (
                              <div
                                style={{
                                  height: '200px',
                                  borderRadius: '12px',
                                  overflow: 'hidden',
                                  position: 'relative',
                                  marginBottom: '12px',
                                  border: '1px solid var(--ln)',
                                  background: '#070a08',
                                }}
                              >
                                <img
                                  src={nom.screenshots[0].fileUrl}
                                  alt={nom.title}
                                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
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
                              <div className={`cov ${nom.coverClass || 'c3'}`} style={{ height: '200px', borderRadius: '12px', marginBottom: '12px' }}></div>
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
                            <a
                              className="btn gh s"
                              style={{ flex: 1, textAlign: 'center', justifyContent: 'center' }}
                              onClick={() => {
                                setSelectedNominee(nom);
                                setVotingActiveStep(3); // Step 3: View the work
                                navigateTo('nominee');
                              }}
                            >
                              View Media & Work
                            </a>
                            {isThisNomineeVoted || hasVotedInCat ? (
                              <button
                                className="btn s gh"
                                onClick={() => {
                                  setSelectedNominee(nom);
                                  setVoteStep('s3');
                                  setVotingActiveStep(6);
                                  setVotingModalOpen(true);
                                }}
                                style={{ opacity: 0.9, borderColor: '#26835a', color: '#9fcbb0' }}
                              >
                                ✓ {isThisNomineeVoted ? 'Confirmed' : 'Voted'}
                              </button>
                            ) : (
                              <button
                                className="btn s"
                                onClick={() => {
                                  setSelectedNominee(nom);
                                  setVotingActiveStep(4); // Step 4: Vote
                                  openVoteModal(nom);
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
            (v) => (selectedNominee.categoryId && v.categoryId === selectedNominee.categoryId) || v.nominationId === selectedNominee.id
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
                    {/* Top 3 Finalist Rank & Score Badge */}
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
                        {selectedNominee.rank === 1 ? '🥇 Top Score #1 Finalist' : selectedNominee.rank === 2 ? '🥈 Top Score #2 Finalist' : '🥉 Top Score #3 Finalist'}
                      </span>
                      <span
                        style={{
                          background: 'rgba(52, 245, 197, 0.15)',
                          color: '#34f5c5',
                          border: '1px solid rgba(52, 245, 197, 0.3)',
                          padding: '4px 12px',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                        }}
                      >
                        Official Score: {selectedNominee.score || 95}/100
                      </span>
                      <span style={{ color: 'var(--mu)', fontSize: '13px' }}>
                        Selected among top 3 highest scores for public voting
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
                            poster={selectedNominee.screenshots?.[0]?.fileUrl}
                            style={{ width: '100%', maxHeight: '440px', display: 'block', background: '#000' }}
                          >
                            Your browser does not support the video tag.
                          </video>
                        </div>
                      </div>
                    ) : null}

                    {/* Uploaded Screenshots Gallery */}
                    <div style={{ marginBottom: '28px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '18px' }}>📸</span>
                          <h3 style={{ margin: 0, fontSize: '16px' }}>Uploaded Project Screenshots</h3>
                          <span className="bd" style={{ fontSize: '11px' }}>
                            {(selectedNominee.screenshots?.length || 0)} images
                          </span>
                        </div>
                        <span style={{ color: 'var(--mu)', fontSize: '12px' }}>Click any image to zoom</span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '14px' }}>
                        {(selectedNominee.screenshots && selectedNominee.screenshots.length > 0 ? selectedNominee.screenshots : (selectedNominee.files || [])).map((img: any, i: number) => (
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
                      <span>Nominee</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                        <b>{selectedNominee.name || 'Contender (Anonymous Finalist)'}</b>
                        <span style={{ fontSize: '11px', color: '#34f5c5', background: 'rgba(52, 245, 197, 0.1)', padding: '1px 6px', borderRadius: '4px', border: '1px solid rgba(52, 245, 197, 0.25)' }}>
                          🔒 Anonymous Voting (Identity Protected)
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
                      {isThisNomineeVoted ? 'Vote Confirmed' : 'Vote for this nominee'}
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
                        onClick={() => {
                          setVoteStep('s3');
                          setVotingActiveStep(6);
                          setVotingModalOpen(true);
                        }}
                        style={{ width: '100%', justifyContent: 'center', borderColor: '#26835a', color: '#9fcbb0' }}
                      >
                        ✓ Vote Confirmed
                      </button>
                    ) : (
                      <button
                        className="btn"
                        id="vb"
                        onClick={() => {
                          setVotingActiveStep(4); // Step 4: Vote
                          openVoteModal(selectedNominee);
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

        {/* ================= SECTION 8: WINNERS ================= */}
        {activeHash === 'winners' && (
          <section id="winners">
            <div className="w" style={{ paddingTop: '60px' }}>
              <p className="lbl">Winners</p>
              <h1 style={{ fontSize: 'clamp(32px, 4.4vw, 48px)', margin: '8px 0 26px' }}>
                Officially published results.
              </h1>
              <div className="chips">
                <button aria-pressed="true">2026</button>
                <button aria-pressed="false">2025</button>
                <button aria-pressed="false">2024</button>
              </div>

              <div
                className="cov c3"
                style={{
                  padding: '34px',
                  minHeight: '260px',
                  borderRadius: '20px',
                  display: 'flex',
                  alignItems: 'flex-end',
                  margin: '20px 0 30px',
                }}
              >
                <div style={{ position: 'relative', zIndex: 1 }}>
                  <span className="dur">Winner · Best UX Design · 2026</span>
                  <h2 style={{ margin: '8px 0 4px' }}>Meera N.</h2>
                  <p className="mut">Checkout, simplified · E-commerce Checkout Redesign</p>
                </div>
              </div>

              <div className="sc">
                <table>
                  <thead>
                    <tr>
                      <th>Winner</th>
                      <th>Award</th>
                      <th>Competition</th>
                      <th>Year</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <span className="av">TP</span>
                          <div>
                            <b>Team Parallel</b>
                            <small>Wayfinder</small>
                          </div>
                        </div>
                      </td>
                      <td>Best App Redesign</td>
                      <td>Weekly UI</td>
                      <td>2026</td>
                      <td>
                        <a onClick={() => navigateTo('showcase')} style={{ color: 'var(--sg)', cursor: 'pointer' }}>
                          View project
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <span className="av">AK</span>
                          <div>
                            <b>Arun K.</b>
                            <small>Munnar Stays</small>
                          </div>
                        </div>
                      </td>
                      <td>Best Website Redesign</td>
                      <td>Redesign Prize 2025</td>
                      <td>2025</td>
                      <td>
                        <a onClick={() => navigateTo('showcase')} style={{ color: 'var(--sg)', cursor: 'pointer' }}>
                          View project
                        </a>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <span className="av">SK</span>
                          <div>
                            <b>Sana K.</b>
                            <small>Kerala Rail Companion</small>
                          </div>
                        </div>
                      </td>
                      <td>Innovation Award</td>
                      <td>Civic Tech Weekend</td>
                      <td>2025</td>
                      <td>
                        <a onClick={() => navigateTo('showcase')} style={{ color: 'var(--sg)', cursor: 'pointer' }}>
                          View project
                        </a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mut" style={{ fontSize: '13px', marginTop: '16px' }}>
                Only officially published winners are listed.
              </p>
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
                <div className="b4">
                  <div className="cert" style={{ minHeight: '320px' }}>
                    <p className="lbl">Certificate · Winner</p>
                    <h3>Best UX Design</h3>
                  </div>
                  <p>
                    <b>Meera N.</b> · 2026 · E-commerce Checkout Redesign
                  </p>
                </div>
                <div>
                  <div className="cert" style={{ minHeight: '320px' }}>
                    <p className="lbl">Trophy</p>
                    <h3>Innovation Award</h3>
                  </div>
                  <p>
                    <b>Sana K.</b> · 2025 · Civic Tech Weekend
                  </p>
                </div>
                <div className="b3">
                  <div className="cert" style={{ minHeight: '220px' }}>
                    <p className="lbl">Certificate · Finalist</p>
                    <h3>Best Website Design</h3>
                  </div>
                  <p>
                    <b>Anjali R.</b> · 2026 · Annual Awards
                  </p>
                </div>
                <div className="b3">
                  <div className="cert" style={{ minHeight: '220px' }}>
                    <p className="lbl">Special recognition</p>
                    <h3>Most Accessible Design</h3>
                  </div>
                  <p>
                    <b>Team Nila</b> · 2025 · Open Web Sprint
                  </p>
                </div>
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
                      <th>Participant</th>
                      <th>Competition</th>
                      <th>Category</th>
                      <th>Published score</th>
                      <th>Recognition</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>
                        <b>1</b>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <span className="av" style={{ width: '34px', height: '34px', fontSize: '12px' }}>
                            MN
                          </span>
                          Meera N.
                        </div>
                      </td>
                      <td>Checkout Redesign</td>
                      <td>UX</td>
                      <td>92 / 100</td>
                      <td>Winner</td>
                      <td>
                        <span className="st g">Published</span>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>2</b>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <span className="av" style={{ width: '34px', height: '34px', fontSize: '12px' }}>
                            TP
                          </span>
                          Team Parallel
                        </div>
                      </td>
                      <td>Weekly UI</td>
                      <td>App</td>
                      <td>89 / 100</td>
                      <td>Runner-up</td>
                      <td>
                        <span className="st g">Published</span>
                      </td>
                    </tr>
                    <tr>
                      <td>
                        <b>3</b>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                          <span className="av" style={{ width: '34px', height: '34px', fontSize: '12px' }}>
                            AK
                          </span>
                          Arun K.
                        </div>
                      </td>
                      <td>Redesign Prize</td>
                      <td>Website</td>
                      <td>86 / 100</td>
                      <td>Finalist</td>
                      <td>
                        <span className="st g">Published</span>
                      </td>
                    </tr>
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
                <div>
                  <div className="cov c3" style={{ height: '210px', marginBottom: '12px' }}></div>
                  <p className="lbl">UX · Winner · Checkout Redesign</p>
                  <h3 style={{ margin: '4px 0' }}>Checkout, simplified</h3>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                    <span className="av" style={{ width: '30px', height: '30px', fontSize: '11px' }}>
                      MN
                    </span>
                    <span>Meera N.</span>
                  </div>
                  <a className="btn gh s" href="/participant#profile">
                    View portfolio
                  </a>
                </div>
                <div>
                  <div className="cov c2" style={{ height: '210px', marginBottom: '12px' }}></div>
                  <p className="lbl">UI · Finalist · Weekly UI</p>
                  <h3 style={{ margin: '4px 0' }}>Wayfinder dashboard</h3>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                    <span className="av" style={{ width: '30px', height: '30px', fontSize: '11px' }}>
                      AR
                    </span>
                    <span>Anjali R.</span>
                  </div>
                  <a className="btn gh s" href="/participant#profile">
                    View portfolio
                  </a>
                </div>
                <div>
                  <div className="cov c4" style={{ height: '210px', marginBottom: '12px' }}></div>
                  <p className="lbl">Website · Winner · Redesign Prize</p>
                  <h3 style={{ margin: '4px 0' }}>Munnar Stays</h3>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center', margin: '8px 0' }}>
                    <span className="av" style={{ width: '30px', height: '30px', fontSize: '11px' }}>
                      AK
                    </span>
                    <span>Arun K.</span>
                  </div>
                  <a className="btn gh s" href="/participant#profile">
                    View portfolio
                  </a>
                </div>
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

                    <a className="btn process__cta" href="/auth/participant/register">
                      Register
                    </a>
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
                <a
                  className="btn"
                  href="/auth/public/register?redirect=/public#voting"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Register Now
                </a>
                <a
                  className="btn gh"
                  href="/auth/public/login?redirect=/public#voting"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Login
                </a>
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
            <span>© 2026 Portfolio Builders. Connected to PostgreSQL (db_challenge).</span>
            <a onClick={() => navigateTo('home')} style={{ display: 'inline', color: 'var(--sg)' }}>
              Back to top
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
