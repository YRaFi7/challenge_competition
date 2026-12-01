'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import './welcome.css';

export default function WelcomePage() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<'time' | 'design'>('time');
  const [statusFilter, setStatusFilter] = useState('all');
  const [hackathonMode, setHackathonMode] = useState<'on' | 'off'>('on');
  const [votedItems, setVotedItems] = useState<{ [key: string]: boolean }>({});
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Registration Required popup & auth state
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; role: string } | null>(null);
  const [regRequiredModalOpen, setRegRequiredModalOpen] = useState(false);
  const [intendedDestination, setIntendedDestination] = useState<string>('/participant');
  const [intendedRole, setIntendedRole] = useState<'participant' | 'judge' | 'public' | 'admin'>('participant');

  // Hackathon card animation (Speechlogix slideInLeft effect triggered on focus / scroll into view / mouse hover)
  const hackathonSectionRef = useRef<HTMLElement | null>(null);
  const hackathonCardRef = useRef<HTMLDivElement | null>(null);
  const [hackathonInView, setHackathonInView] = useState(false);
  const isHoveringHackathonRef = useRef(false);
  const isButtonHoveredRef = useRef(false);
  const lastHackathonAnimTimeRef = useRef(0);

  const triggerHackathonAnim = useCallback(() => {
    const card = hackathonCardRef.current;
    if (!card) return;

    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setHackathonInView(true);
      return;
    }

    if (isButtonHoveredRef.current) return;

    const now = Date.now();
    if (now - lastHackathonAnimTimeRef.current < 450) return;
    lastHackathonAnimTimeRef.current = now;

    card.classList.remove('hack-slide-in');
    card.classList.add('hack-pre-anim');
    void card.offsetWidth; // Force layout reflow to restart CSS animation cleanly
    card.classList.remove('hack-pre-anim');
    card.classList.add('hack-slide-in');
    setHackathonInView(true);
  }, []);

  // IntersectionObserver: repeat whenever focus / scroll comes to the Hackathon section (both scrolling down and up)
  useEffect(() => {
    const section = hackathonSectionRef.current;
    if (!section) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            triggerHackathonAnim();
          } else {
            // When user scrolls away in either direction, reset so it repeats whenever focus returns
            setHackathonInView(false);
            const card = hackathonCardRef.current;
            if (card) {
              card.classList.remove('hack-slide-in');
              card.classList.add('hack-pre-anim');
            }
          }
        });
      },
      {
        threshold: 0.15,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [triggerHackathonAnim]);

  // Mouse hover repeating animation: whenever mouse pointer is on that section / card, repeat animation
  useEffect(() => {
    const section = hackathonSectionRef.current;
    if (!section) return;

    let hoverInterval: NodeJS.Timeout | null = null;

    const startHoverRepeat = () => {
      isHoveringHackathonRef.current = true;
      triggerHackathonAnim();

      if (hoverInterval) clearInterval(hoverInterval);
      // Repeats periodically while the mouse pointer remains on this section (1.25s animation + 2.5s view time)
      hoverInterval = setInterval(() => {
        if (isHoveringHackathonRef.current && !isButtonHoveredRef.current) {
          triggerHackathonAnim();
        }
      }, 3800);
    };

    const stopHoverRepeat = () => {
      isHoveringHackathonRef.current = false;
      if (hoverInterval) {
        clearInterval(hoverInterval);
        hoverInterval = null;
      }
    };

    const handleMouseMove = () => {
      if (!isHoveringHackathonRef.current) {
        startHoverRepeat();
      } else {
        const now = Date.now();
        // If mouse moves and previous animation has completed (after 2.5s), repeat animation
        if (now - lastHackathonAnimTimeRef.current > 2500 && !isButtonHoveredRef.current) {
          triggerHackathonAnim();
        }
      }
    };

    section.addEventListener('mouseenter', startHoverRepeat);
    section.addEventListener('mouseleave', stopHoverRepeat);
    section.addEventListener('mousemove', handleMouseMove, { passive: true });

    return () => {
      section.removeEventListener('mouseenter', startHoverRepeat);
      section.removeEventListener('mouseleave', stopHoverRepeat);
      section.removeEventListener('mousemove', handleMouseMove);
      if (hoverInterval) clearInterval(hoverInterval);
    };
  }, [triggerHackathonAnim]);

  // Trigger whenever hash changes to #hackathons
  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#hackathons') {
        setTimeout(triggerHackathonAnim, 100);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [triggerHackathonAnim]);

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
    requestAnimationFrame(relayout);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', relayout);
    };
  }, []);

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

  useEffect(() => {
    fetch('/api/auth')
      .then((res) => res.json())
      .then((data) => {
        if (data?.user) setCurrentUser(data.user);
      })
      .catch(() => {});
  }, []);

  const handleRestrictedClick = (
    e: React.MouseEvent,
    dest: string,
    role: 'participant' | 'judge' | 'public' | 'admin' = 'participant'
  ) => {
    e.preventDefault();
    if (currentUser) {
      // Authenticated users proceed directly with smooth client routing
      router.push(dest);
      return;
    }
    setIntendedDestination(dest);
    setIntendedRole(role);
    setRegRequiredModalOpen(true);
  };

  // WebGL crystal ribbons shader animation
  useEffect(() => {
    const cv = canvasRef.current;
    const hero = heroRef.current;
    if (!cv || !hero) return;

    const gl = cv.getContext('webgl', { antialias: false });
    if (!gl) return;

    const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
    const fs = `precision highp float;uniform vec2 r;uniform vec2 m;uniform float t;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
    float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.02+vec2(1.7,9.2);a*=.5;}return s;}
    void main(){
      vec2 uv=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;vec2 mp=(m*r-.5*r)/r.y;
      p+=(mp-p)*.4*exp(-length(p-mp)*2.4);
      float T=t*.07;
      vec2 q=vec2(fbm(p*1.6+T),fbm(p*1.6+vec2(5.2,1.3)-T));
      float v=fbm(p*1.4+2.2*q+T*.5);
      float l=abs(v-.52);
      float glow=.018/(l+.012);
      float core=smoothstep(.016,.0,l);
      vec3 base=mix(vec3(0.,.02,.015),vec3(0.,.17,.12),smoothstep(.2,.8,v)*(.4+.6*uv.y));
      vec3 col=base+vec3(.05,.95,.75)*glow*.5*(.3+.7*uv.y)+vec3(.9,1.,.97)*core*.55;
      col*=mix(.12,1.,smoothstep(0.,.55,uv.y));
      gl_FragColor=vec4(col,1.);}`;

    function compileShader(type: number, src: string) {
      const shader = gl!.createShader(type);
      if (!shader) return null;
      gl!.shaderSource(shader, src);
      gl!.compileShader(shader);
      return shader;
    }

    const pr = gl.createProgram();
    if (!pr) return;
    const vertexShader = compileShader(gl.VERTEX_SHADER, vs);
    const fragmentShader = compileShader(gl.FRAGMENT_SHADER, fs);
    if (!vertexShader || !fragmentShader) return;

    gl.attachShader(pr, vertexShader);
    gl.attachShader(pr, fragmentShader);
    gl.linkProgram(pr);

    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
    gl.useProgram(pr);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

    const loc = gl.getAttribLocation(pr, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uR = gl.getUniformLocation(pr, 'r');
    const uM = gl.getUniformLocation(pr, 'm');
    const uT = gl.getUniformLocation(pr, 't');

    let tx = 0.7,
      ty = 0.65,
      mx = 0.7,
      my = 0.65;
    let animId = 0;

    function handleResize() {
      if (!cv || !hero || !gl) return;
      const s = Math.min(window.devicePixelRatio || 1, 1.5) * 0.6;
      cv.width = Math.max(2, hero.clientWidth * s);
      cv.height = Math.max(2, hero.clientHeight * s);
      gl.viewport(0, 0, cv.width, cv.height);
    }

    handleResize();
    window.addEventListener('resize', handleResize);

    const handlePointerMove = (e: PointerEvent) => {
      const r = hero.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width;
      ty = 1 - (e.clientY - r.top) / r.height;
    };
    hero.addEventListener('pointermove', handlePointerMove);

    function loop(ms: number) {
      mx += (tx - mx) * 0.06;
      my += (ty - my) * 0.06;
      if (gl) {
        gl.uniform2f(uR, cv!.width, cv!.height);
        gl.uniform2f(uM, mx, my);
        gl.uniform1f(uT, ms / 1000 + 20);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      animId = requestAnimationFrame(loop);
    }

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', handleResize);
      hero.removeEventListener('pointermove', handlePointerMove);
    };
  }, []);


  const toggleVote = (id: string) => {
    setVotedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="landing-wrap">

      {/* Portfolio Builders Navbar */}
      <header className="pb-hdr">
        <div className="pb-hdr-grad"></div>
        <div className="pb-pill">
          {/* Desktop Navigation */}
          <div className="pb-desk">
            <div className="pb-hdr-logo-wrap">
              <a className="pb-hdr-logo-link" aria-label="Portfolio Builders Challenges" href="#top">
                <img
                  alt="Portfolio Builders"
                  width={180}
                  height={40}
                  className="pb-hdr-logo"
                  src="/assets/images/logo.png"
                />
                <span
                  style={{
                    fontFamily: "'Lufga', sans-serif",
                    fontWeight: 600,
                    fontSize: '13px',
                    color: '#34f5c5',
                    marginLeft: '10px',
                    letterSpacing: '0.04em',
                    background: 'rgba(52, 245, 197, 0.12)',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    border: '1px solid rgba(52, 245, 197, 0.28)',
                  }}
                >
                  Challenges
                </span>
              </a>
            </div>

            <nav aria-label="Main" className="pb-navlinks">
              <a className="pb-ni" href="#hackathons" onClick={() => setTimeout(triggerHackathonAnim, 120)}>
                Hackathons
              </a>
              <a className="pb-ni" href="#how">
                How it works
              </a>
              <a className="pb-ni" href="#awards">
                Awards
              </a>
              <a className="pb-ni" href="#upcoming">
                Upcoming Challenges
              </a>
              <a className="pb-ni" href="#challenges">
                Challenges
              </a>
              <a className="pb-ni" href="#what-you-earn">
                Certificates
              </a>
            </nav>

            <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
              <Link className="pb-btn-b" href="/login">
                Sign in
              </Link>
              <Link className="pb-btn-l" href="/register">
                Register
              </Link>
            </div>
          </div>

          {/* Mobile Navigation */}
          <div className="pb-mob">
            <a className="pb-hdr-logo-link" aria-label="Portfolio Builders Challenges" href="#top">
              <img
                alt="Portfolio Builders"
                width={140}
                height={32}
                className="pb-hdr-logo"
                src="/assets/images/logo.png"
              />
              <span
                style={{
                  fontFamily: "'Lufga', sans-serif",
                  fontWeight: 600,
                  fontSize: '11px',
                  color: '#34f5c5',
                  marginLeft: '8px',
                  letterSpacing: '0.04em',
                  background: 'rgba(52, 245, 197, 0.12)',
                  padding: '2px 8px',
                  borderRadius: '999px',
                  border: '1px solid rgba(52, 245, 197, 0.28)',
                }}
              >
                Challenges
              </span>
            </a>
            <button
              type="button"
              className="pb-ham"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="3" y1="12" x2="21" y2="12"></line>
                  <line x1="3" y1="6" x2="21" y2="6"></line>
                  <line x1="3" y1="18" x2="21" y2="18"></line>
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Panel */}
        {mobileMenuOpen && (
          <div className="pb-mmenu">
            <a className="pb-mni" href="#hackathons" onClick={() => { setMobileMenuOpen(false); setTimeout(triggerHackathonAnim, 150); }}>
              Hackathons
            </a>
            <a className="pb-mni" href="#how" onClick={() => setMobileMenuOpen(false)}>
              How it works
            </a>
            <a className="pb-mni" href="#awards" onClick={() => setMobileMenuOpen(false)}>
              Awards
            </a>
            <a className="pb-mni" href="#upcoming" onClick={() => setMobileMenuOpen(false)}>
              Upcoming Challenges
            </a>
            <a className="pb-mni" href="#challenges" onClick={() => setMobileMenuOpen(false)}>
              Challenges
            </a>
            <a className="pb-mni" href="#what-you-earn" onClick={() => setMobileMenuOpen(false)}>
              Certificates
            </a>
            <div className="pb-mcta-wrap">
              <Link className="pb-mcta" href="/login" onClick={() => setMobileMenuOpen(false)}>
                Sign in
              </Link>
              <Link className="pb-mcta pb-mcta-primary" href="/register" onClick={() => setMobileMenuOpen(false)}>
                Register
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main id="top">
        {/* Hero Section */}
        <section className="hero" ref={heroRef}>
          <canvas id="fx" ref={canvasRef} aria-hidden="true"></canvas>
          <div className="w hc">
            <h1>
              Empowering Tech &amp; Design Careers.
            </h1>
            <p className="lead">Daily sprints, design battles, hackathons and yearly awards.</p>
            <p className="lead2">
              We&apos;re more than a community. We&apos;re your launchpad to success.Invest in your future with us and turn your ambition into consistent action.
            </p>
            <div className="cta">
              <Link className="btn hv" href="/register">
                Start Competing
              </Link>
              <a className="btn o hv" href="#challenges">
                Browse Challenges
              </a>
            </div>
            <div className="facts">
              <div>
                <b>₹99–₹199</b>registration fee
              </div>
              <div>
                <b>2–4</b>members per team
              </div>
              <div>
                <b>Up to ₹1 lakh</b>hackathon prizes
              </div>
            </div>


          </div>
        </section>

        {/* Section: Hackathons */}
        <section
          id="hackathons"
          ref={hackathonSectionRef}
          tabIndex={-1}
          style={{ outline: 'none' }}
          onFocus={triggerHackathonAnim}
        >
          <div className="w">
            <div
              ref={hackathonCardRef}
              className={`hack ${hackathonInView ? 'hack-slide-in' : 'hack-pre-anim'}`}
              onMouseEnter={triggerHackathonAnim}
              onClick={(e) => {
                if ((e.target as HTMLElement).tagName !== 'A' && (e.target as HTMLElement).tagName !== 'BUTTON') {
                  triggerHackathonAnim();
                }
              }}
            >
              <div>
                <h2>Hackathons, 100% Online</h2>
                <p className="sub" style={{ color: '#b8dcc4' }}>
                  Build with a team, present your work and compete for cash prizes. All challenges and hackathons are conducted completely online.
                </p>
                <div style={{ margin: '14px 0 16px' }}>
                  <span className="tag" style={{ background: 'rgba(52,245,197,0.18)', color: '#34f5c5', border: '1px solid rgba(52,245,197,0.3)', padding: '6px 14px', borderRadius: '999px', fontWeight: 600 }}>
                    🌐 Completely Online Event Format
                  </span>
                </div>
                <div className="prize">
                  up to 1 lakh
                  <small>Standard prize pool per hackathon event.</small>
                </div>
                <p style={{ color: '#b8dcc4', margin: '14px 0 24px' }}>
                  Join from anywhere. Live streaming, team collaboration channels, and mentor check-ins are conducted completely online.
                </p>
                <a
                  className="btn hv"
                  href="/public#hackathons"
                  onMouseEnter={() => { isButtonHoveredRef.current = true; }}
                  onMouseLeave={() => { isButtonHoveredRef.current = false; }}
                  onClick={(e) => handleRestrictedClick(e, '/public#hackathons', 'participant')}
                  style={{ background: '#fff', color: 'var(--gd)', borderColor: '#fff' }}
                >
                  Explore hackathons
                </a>
              </div>
              <ul>
                <li className="hv">
                  <b>Team size</b>
                  <span style={{ color: '#b8dcc4' }}>2 to 4 members</span>
                </li>
                <li className="hv">
                  <b>Registration fee</b>
                  <span style={{ color: '#b8dcc4' }}>₹99–₹199</span>
                </li>
                <li className="hv">
                  <b>Judging</b>
                  <span style={{ color: '#b8dcc4' }}>Marks on a published rubric</span>
                </li>
                <li className="hv">
                  <b>Results</b>
                  <span style={{ color: '#b8dcc4' }}>Winners and nominees</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* Section: How it works (Exact Tutedude Animation & Stacking Mechanics) */}
        <section id="how" className="process-section">
          <div className="w">
            <div className="process__inner">
              {/* Sticky Intro Column with Connected Progress Indicator */}
              <div className="process__intro" ref={processIntroRef}>
                <span className="pill" style={{ background: 'rgba(52, 245, 197, 0.1)', color: '#34f5c5', borderColor: 'rgba(52, 245, 197, 0.25)', marginBottom: '12px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#34f5c5' }}></span>
                  How it works
                </span>
                <h2>From sign-up to winning, in five simple steps</h2>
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

                <a
                  className="btn process__cta"
                  href="/auth/participant/register"
                  onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}
                >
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
                    <span className="tute-step__note-text">Results are announced in the community first.</span>
                  </div>
                </div>

                {/* Stack spacer ensuring sticky landing completes before leaving section */}
                <div className="stack__spacer" aria-hidden="true"></div>
              </div>
            </div>
          </div>
        </section>

        {/* Section: Annual Awards & Public Choice */}
        <section id="awards">
          <div className="w">
            <h2>Annual awards</h2>
            <p className="sub">One awards season each year. Categories can change, so check the programme page for this year’s list.</p>
            <div className="aw">
              <div className="award hv">
                <span className="pill">Best Case Study</span>
                <h3>Three groups, one trophy each</h3>
                <span>Evaluated by case-study quality.</span>
                <div className="tags" style={{ marginTop: '12px' }}>
                  <span className="tag">Students</span>
                  <span className="tag">Agencies</span>
                  <span className="tag">Freelancers</span>
                </div>
              </div>
              <div className="award hv">
                <span className="pill">Design</span>
                <h3>Best Website Design</h3>
                <span>Layout, craft and usability.</span>
              </div>
              <div className="award hv">
                <span className="pill">Design</span>
                <h3>Best App Design</h3>
                <span>Mobile-first product design.</span>
              </div>
              <div className="award hv">
                <span className="pill">Special</span>
                <h3>Best Presentation</h3>
                <span>The clearest story behind the work.</span>
              </div>
              <div className="award hv">
                <span className="pill">Special</span>
                <h3>Most Innovative</h3>
                <span>The out-of-the-box idea.</span>
              </div>
              <div className="award hv">
                <span className="pill">Special</span>
                <h3>Best Emerging Tech</h3>
                <span>Smart use of new technology.</span>
              </div>
            </div>

            {/* Voting Component */}
            <div className="vote" id="results">
              <div>
                <span className="pill dot">Public Choice</span>
                <h2 style={{ marginTop: '12px', fontSize: '32px' }}>Vote for your favourite</h2>
                <p className="sub" style={{ margin: 0 }}>
                  Free public voting with verified email. One vote per category.
                </p>
                <a
                  className="btn hv"
                  href="/public#voting"
                  onClick={(e) => handleRestrictedClick(e, '/public#voting', 'public')}
                  style={{ marginTop: '20px' }}
                >
                  Full voting portal →
                </a>
              </div>
              <div className="entries">
                <div className="entry">
                  <span className="th"></span>
                  <div>
                    <b>Kochi Metro redesign</b>
                    <small>Team Parallel · Best App Design</small>
                  </div>
                  <button
                    className="btn o hv"
                    aria-pressed={votedItems['1'] || false}
                    onClick={(e) => {
                      if (!currentUser) {
                        handleRestrictedClick(e, '/public#voting', 'public');
                      } else {
                        toggleVote('1');
                      }
                    }}
                  >
                    {votedItems['1'] ? 'Voted' : 'Vote'}
                  </button>
                </div>
                <div className="entry">
                  <span className="th" style={{ filter: 'hue-rotate(40deg)' }}></span>
                  <div>
                    <b>Munnar stays website</b>
                    <small>Anjali R. · Best Website Design</small>
                  </div>
                  <button
                    className="btn o hv"
                    aria-pressed={votedItems['2'] || false}
                    onClick={(e) => {
                      if (!currentUser) {
                        handleRestrictedClick(e, '/public#voting', 'public');
                      } else {
                        toggleVote('2');
                      }
                    }}
                  >
                    {votedItems['2'] ? 'Voted' : 'Vote'}
                  </button>
                </div>
                <div className="entry">
                  <span className="th" style={{ filter: 'hue-rotate(-30deg)' }}></span>
                  <div>
                    <b>Farm-to-table case study</b>
                    <small>Studio Nila · Best Case Study</small>
                  </div>
                  <button
                    className="btn o hv"
                    aria-pressed={votedItems['3'] || false}
                    onClick={(e) => {
                      if (!currentUser) {
                        handleRestrictedClick(e, '/public#voting', 'public');
                      } else {
                        toggleVote('3');
                      }
                    }}
                  >
                    {votedItems['3'] ? 'Voted' : 'Vote'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================= UPCOMING CHALLENGES & SPOTLIGHT ================= */}
        <section id="upcoming" style={{ background: 'linear-gradient(180deg, rgba(8, 25, 18, 0.7), #010806)', borderBottom: '1px solid rgba(52, 245, 197, 0.2)', padding: '60px 0' }}>
          <div className="w">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
              <div>
                <span className="pill" style={{ background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5', borderColor: 'rgba(52, 245, 197, 0.35)', marginBottom: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  Upcoming Spotlight
                </span>
                <h2 style={{ fontSize: '32px', margin: '6px 0 4px', fontWeight: 800 }}>Upcoming Challenges</h2>
                <p className="sub" style={{ margin: 0, color: 'var(--mut)', fontSize: '15px' }}>
                  Exclusive high-stakes design battles with accelerated timelines, verified jury reviews, and direct talent contracts.
                </p>
              </div>
              <a
                className="btn hv"
                href="/participant"
                onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}
                style={{ background: 'linear-gradient(135deg, #1d6a46, #26835a)', borderColor: '#34f5c5', color: '#fff' }}
              >
                Explore Upcoming Challenges →
              </a>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
              <div
                style={{
                  background: 'rgba(11, 20, 16, 0.75)',
                  backdropFilter: 'blur(16px)',
                  border: '1px solid rgba(52, 245, 197, 0.28)',
                  borderRadius: '16px',
                  padding: '24px',
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <span className="pill dot" style={{ background: 'rgba(47, 158, 99, 0.2)', color: '#34f5c5' }}>Registration Open</span>
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, letterSpacing: '0.05em' }}>UP-01 · 24H BLITZ</span>
                </div>
                <h3 style={{ fontSize: '20px', margin: '0 0 8px', fontWeight: 700 }}>AI Design Copilot Interface</h3>
                <p style={{ color: 'var(--mut)', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                  Architect the generative workspace of tomorrow. Craft seamless multi-modal prompt controls, real-time canvas manipulations, and friction-free asset export.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Prize Pool</span>
                    <b style={{ color: '#34f5c5', fontSize: '14px' }}>₹50,000</b>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Format</span>
                    <b style={{ fontSize: '13px' }}>Solo / Team 2-4</b>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Fee</span>
                    <b style={{ fontSize: '13px' }}>₹149</b>
                  </div>
                </div>
                <a
                  className="btn hv"
                  href="/participant"
                  onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Register Now (₹149)
                </a>
              </div>

              <div
                style={{
                  background: 'rgba(11, 20, 16, 0.75)',
                  backdropFilter: 'blur(16px)',
                  border: '1px solid rgba(52, 245, 197, 0.28)',
                  borderRadius: '16px',
                  padding: '24px',
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <span className="pill dot" style={{ background: 'rgba(47, 158, 99, 0.2)', color: '#34f5c5' }}>Registration Open</span>
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, letterSpacing: '0.05em' }}>UP-02 · 48H SPRINT</span>
                </div>
                <h3 style={{ fontSize: '20px', margin: '0 0 8px', fontWeight: 700 }}>Fintech Onboarding & Biometrics</h3>
                <p style={{ color: 'var(--mut)', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                  Eliminate onboarding drop-offs for digital banks. Modernize identity verification, fraud-prevention UX, and zero-click authorization loops.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Prize Pool</span>
                    <b style={{ color: '#34f5c5', fontSize: '14px' }}>₹40,000</b>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Format</span>
                    <b style={{ fontSize: '13px' }}>Solo / Team 2-4</b>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Fee</span>
                    <b style={{ fontSize: '13px' }}>₹149</b>
                  </div>
                </div>
                <a
                  className="btn hv"
                  href="/participant"
                  onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Register Now (₹149)
                </a>
              </div>

              <div
                style={{
                  background: 'rgba(11, 20, 16, 0.75)',
                  backdropFilter: 'blur(16px)',
                  border: '1px solid rgba(52, 245, 197, 0.28)',
                  borderRadius: '16px',
                  padding: '24px',
                  position: 'relative',
                  overflow: 'hidden',
                  boxShadow: '0 16px 40px rgba(0,0,0,0.5)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <span className="pill dot" style={{ background: 'rgba(47, 158, 99, 0.2)', color: '#34f5c5' }}>Registration Open</span>
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, letterSpacing: '0.05em' }}>UP-03 · UPCOMING EDITION</span>
                </div>
                <h3 style={{ fontSize: '20px', margin: '0 0 8px', fontWeight: 700 }}>Spatial Audio & UI Redesign</h3>
                <p style={{ color: 'var(--mut)', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                  Create next-generation audio player immersion. Integrate 3D soundstage controls, gesture-based scrubbing, and contextual lyrics visualizers.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Prize Pool</span>
                    <b style={{ color: '#34f5c5', fontSize: '14px' }}>₹60,000</b>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Format</span>
                    <b style={{ fontSize: '13px' }}>Solo / Team 2-4</b>
                  </div>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Fee</span>
                    <b style={{ fontSize: '13px' }}>₹199</b>
                  </div>
                </div>
                <a
                  className="btn hv"
                  href="/participant"
                  onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  Register Now (₹199)
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Section: Challenge Formats */}
        <section id="types">
          <div className="w">
            <h2>Pick a challenge format</h2>
            <p className="sub">
              Choose by time or by discipline. Each challenge shows its fee, schedule and team rules before you register.
            </p>
            <div className="tabs" role="group" aria-label="Challenge format">
              <button
                aria-pressed={activeTab === 'time'}
                onClick={() => setActiveTab('time')}
              >
                By time
              </button>
              <button
                aria-pressed={activeTab === 'design'}
                onClick={() => setActiveTab('design')}
              >
                By discipline
              </button>
            </div>

            {activeTab === 'time' && (
              <div className="grid">
                <a href="#challenges" className="type hv">
                  <div className="ic">☀</div>
                  <b>Daily</b>
                  <span>A new task every day.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">📅</div>
                  <b>Weekly</b>
                  <span>One brief on a weekly cycle.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">🗓</div>
                  <b>Monthly</b>
                  <span>A deeper monthly project.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">🏔</div>
                  <b>Yearly</b>
                  <span>Our biggest annual challenge.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">⏱</div>
                  <b>8-Hour</b>
                  <span>One focused working day.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">🌗</div>
                  <b>24-Hour</b>
                  <span>Build and ship overnight.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">⚡</div>
                  <b>48-Hour</b>
                  <span>A full weekend sprint.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">🖐</div>
                  <b>5-Day</b>
                  <span>Runs once every month.</span>
                </a>
              </div>
            )}

            {activeTab === 'design' && (
              <div className="grid">
                <a href="#challenges" className="type hv">
                  <div className="ic">🎨</div>
                  <b>UI Challenge</b>
                  <span>Visual design, components and polish.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">🧭</div>
                  <b>UX Challenge</b>
                  <span>Research, flows and problem solving.</span>
                </a>
                <a href="#challenges" className="type hv">
                  <div className="ic">🔁</div>
                  <b>Redesign Challenge</b>
                  <span>Improve a real product people use.</span>
                </a>
              </div>
            )}
          </div>
        </section>

        {/* Section: Challenges List */}
        <section id="challenges" style={{ background: 'var(--gl)' }}>
          <div className="w">
            <h2>Challenges</h2>
            <p className="sub">Registered counts are shown for people and teams separately.</p>
            <div className="tabs" role="group" aria-label="Filter by status">
              {['all', 'open', 'sched', 'done'].map((st) => (
                <button
                  key={st}
                  aria-pressed={statusFilter === st}
                  onClick={() => setStatusFilter(st)}
                >
                  {st === 'all'
                    ? 'All'
                    : st === 'open'
                    ? 'Registration open'
                    : st === 'sched'
                    ? 'Scheduled'
                    : 'Completed'}
                </button>
              ))}
            </div>

            <div className="list">
              {(statusFilter === 'all' || statusFilter === 'open') && (
                <>
                  <article className="ch hv">
                    <div className="row">
                      <span className="pill">Registration open</span>
                      <span className="tag">48-Hour</span>
                    </div>
                    <h3>Fintech onboarding UX</h3>
                    <p>Design a first-time user flow for a savings app. Submit a prototype link and a short write-up.</p>
                    <div className="tags">
                      <span className="tag">Team 2–4</span>
                      <span className="tag">Solo allowed</span>
                      <span className="tag">Online</span>
                    </div>
                    <div className="cnt">
                      <div>
                        <b>212</b>
                        <br />
                        people
                      </div>
                      <div>
                        <b>64</b>
                        <br />
                        teams
                      </div>
                      <div>
                        <b>Closes</b>
                        <br />
                        21 Nov
                      </div>
                    </div>
                    <div className="row">
                      <span className="fee">₹149</span>
                      <a
                        className="btn o hv"
                        href="/public#challenge"
                        onClick={(e) => handleRestrictedClick(e, '/public#challenge', 'participant')}
                      >
                        View details
                      </a>
                    </div>
                  </article>

                  <article className="ch hv">
                    <div className="row">
                      <span className="pill">Registration open</span>
                      <span className="tag">UI Challenge</span>
                    </div>
                    <h3>Weekly UI: travel dashboard</h3>
                    <p>Design a trip-planning dashboard for desktop and mobile with a clear visual system.</p>
                    <div className="tags">
                      <span className="tag">Solo only</span>
                      <span className="tag">Online</span>
                    </div>
                    <div className="cnt">
                      <div>
                        <b>340</b>
                        <br />
                        people
                      </div>
                      <div>
                        <b>—</b>
                        <br />
                        teams
                      </div>
                      <div>
                        <b>Closes</b>
                        <br />
                        22 Nov
                      </div>
                    </div>
                    <div className="row">
                      <span className="fee">₹99</span>
                      <a
                        className="btn o hv"
                        href="/public#explore"
                        onClick={(e) => handleRestrictedClick(e, '/public#explore', 'participant')}
                      >
                        View details
                      </a>
                    </div>
                  </article>
                </>
              )}

              {(statusFilter === 'all' || statusFilter === 'sched') && (
                <>
                  <article className="ch hv">
                    <div className="row">
                      <span className="pill">Scheduled</span>
                      <span className="tag">5-Day</span>
                    </div>
                    <h3>Monthly 5-Day Case Study</h3>
                    <p>Take one problem from research to final screens in five days.</p>
                    <div className="tags">
                      <span className="tag">Team 2–4</span>
                      <span className="tag">Solo allowed</span>
                    </div>
                    <div className="cnt">
                      <div>
                        <b>Starts</b>
                        <br />1 Dec
                      </div>
                      <div>
                        <b>Ends</b>
                        <br />5 Dec
                      </div>
                      <div>
                        <b>Opens</b>
                        <br />25 Nov
                      </div>
                    </div>
                    <div className="row">
                      <span className="fee">₹149</span>
                      <a
                        className="btn o hv"
                        href="/public#explore"
                        onClick={(e) => handleRestrictedClick(e, '/public#explore', 'participant')}
                      >
                        Get notified
                      </a>
                    </div>
                  </article>

                  <article className="ch hv">
                    <div className="row">
                      <span className="pill">Scheduled</span>
                      <span className="tag">Hackathon</span>
                    </div>
                    <h3>Kerala Product Hackathon</h3>
                    <p>Build a working product with a team. 100% Online tracks.</p>
                    <div className="tags">
                      <span className="tag">Team 2–4</span>
                      <span className="tag">100% Online</span>
                    </div>
                    <div className="cnt">
                      <div>
                        <b>Starts</b>
                        <br />14 Dec
                      </div>
                      <div>
                        <b>Ends</b>
                        <br />16 Dec
                      </div>
                      <div>
                        <b>Prizes</b>
                        <br />₹1,00,000
                      </div>
                    </div>
                    <div className="row">
                      <span className="fee">₹199</span>
                      <a
                        className="btn o hv"
                        href="/public#hackathons"
                        onClick={(e) => handleRestrictedClick(e, '/public#hackathons', 'participant')}
                      >
                        Get notified
                      </a>
                    </div>
                  </article>
                </>
              )}

              {(statusFilter === 'all' || statusFilter === 'done') && (
                <>
                  <article className="ch hv">
                    <div className="row">
                      <span className="pill">Results published</span>
                      <span className="tag">24-Hour</span>
                    </div>
                    <h3>E-commerce checkout redesign</h3>
                    <p>Winners and nominees are published. See the top entries and evaluation notes.</p>
                    <div className="tags">
                      <span className="tag">Completed 9 Nov</span>
                    </div>
                    <div className="cnt">
                      <div>
                        <b>186</b>
                        <br />
                        people
                      </div>
                      <div>
                        <b>51</b>
                        <br />
                        teams
                      </div>
                      <div>
                        <b>Winners</b>
                        <br />3
                      </div>
                    </div>
                    <div className="row">
                      <span className="fee">₹149</span>
                      <a
                        className="btn o hv"
                        href="/public#winners"
                        onClick={(e) => handleRestrictedClick(e, '/public#winners', 'participant')}
                      >
                        View results
                      </a>
                    </div>
                  </article>
                </>
              )}
            </div>
          </div>
        </section>

        {/* Section: What you earn */}
        <section id="what-you-earn">
          <div className="w">
            <h2>What you earn</h2>
            <p className="sub">Every entry builds a public record you can share.</p>
            <div className="grid">
              <div className="type hv">
                <div className="ic">📜</div>
                <b>Certificates</b>
                <span>Verifiable and shareable.</span>
              </div>
              <div className="type hv">
                <div className="ic">⭐</div>
                <b>Social proof</b>
                <span>Wins and nominations on your profile.</span>
              </div>
              <div className="type hv">
                <div className="ic">💬</div>
                <b>Peer reviews</b>
                <span>Feedback from fellow participants.</span>
              </div>
              <div className="type hv">
                <div className="ic">🏆</div>
                <b>Awards and titles</b>
                <span>Recognition from the jury and the public.</span>
              </div>
              <div className="type hv">
                <div className="ic">💰</div>
                <b>Cash prizes</b>
                <span>Set per event and published up front.</span>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer>
        <div className="w">
          <div className="fg">
            <div>
              <h4>Portfolio Builders</h4>
              <p style={{ fontSize: '14px', maxWidth: '34ch' }}>
                Challenges, hackathons and awards for designers and developers across Kerala and beyond.
              </p>
            </div>
            <div>
              <h4>Portals</h4>
              <a href="/public" onClick={(e) => handleRestrictedClick(e, '/public', 'public')}>Public Website</a>
              <a href="/participant" onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}>Participant Portal</a>
              <a href="/admin" onClick={(e) => handleRestrictedClick(e, '/admin', 'admin')}>Admin Portal</a>
            </div>
            <div>
              <h4>Compete</h4>
              <a href="#hackathons" onClick={() => setTimeout(triggerHackathonAnim, 120)}>Hackathons</a>
              <a href="#how">How it works</a>
              <a href="#awards">Awards</a>
              <a href="#upcoming">Upcoming Challenges</a>
              <a href="#challenges">Challenges</a>
              <a href="#what-you-earn">Certificates</a>
            </div>
            <div>
              <h4>Legal & Contact</h4>
              <Link href="/public#about">About us</Link>
              <Link href="/public#about">Rules & Guidelines</Link>
              <Link href="/public#about">FAQs</Link>
              <a href="mailto:hello@portfoliobuilders.in">hello@portfoliobuilders.in</a>
            </div>
          </div>
          <div className="c">© 2026 Portfolio Builders. All rights reserved.</div>
        </div>
      </footer>

      {/* ================= REGISTRATION REQUIRED POPUP (Section 1 Requirement) ================= */}
      <div
        className="reg-modal-backdrop"
        onClick={() => setRegRequiredModalOpen(false)}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9999,
          background: 'rgba(0, 0, 0, 0.78)',
          backdropFilter: 'blur(10px)',
          display: regRequiredModalOpen ? 'grid' : 'none',
          placeItems: 'center',
          padding: '20px',
        }}
      >
        <div
          className="reg-modal-card"
          onClick={(e) => e.stopPropagation()}
          style={{
            width: 'min(460px, 100%)',
            background: 'rgba(14, 22, 18, 0.96)',
            border: '1px solid rgba(52, 245, 197, 0.35)',
            borderRadius: '24px',
            padding: '36px 30px',
            boxShadow: '0 30px 60px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
            position: 'relative',
            color: '#eaf6ee',
            textAlign: 'center',
          }}
        >
          <button
            onClick={() => setRegRequiredModalOpen(false)}
            style={{
              position: 'absolute',
              right: '16px',
              top: '16px',
              background: 'none',
              border: 'none',
              color: '#8b9890',
              fontSize: '26px',
              cursor: 'pointer',
              lineHeight: 1,
            }}
            aria-label="Close"
          >
            ×
          </button>

          <span
            style={{
              display: 'inline-block',
              fontSize: '11px',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: '#34f5c5',
              padding: '4px 14px',
              borderRadius: '99px',
              background: 'rgba(52, 245, 197, 0.12)',
              border: '1px solid rgba(52, 245, 197, 0.3)',
              marginBottom: '14px',
              fontWeight: 700,
            }}
          >
            Authentication Gate
          </span>

          <h3
            style={{
              fontSize: '24px',
              fontWeight: 800,
              margin: '0 0 10px',
              fontFamily: "'Bricolage Grotesque', sans-serif",
              color: '#fff',
            }}
          >
            Registration Required
          </h3>

          <p
            style={{
              color: 'rgba(255, 255, 255, 0.78)',
              fontSize: '15px',
              margin: '0 0 24px',
              lineHeight: 1.5,
            }}
          >
            Please register first to access this feature. Already have an account? You can sign in.
          </p>

          <div
            style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            {intendedRole !== 'admin' && (
              <Link
                className="btn"
                href={`/auth/${intendedRole}/register?redirect=${encodeURIComponent(intendedDestination)}`}
                style={{
                  padding: '12px 24px',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
                onClick={() => setRegRequiredModalOpen(false)}
              >
                Register Now
              </Link>
            )}
            <Link
              className="btn o"
              href={`/auth/${intendedRole}/login?redirect=${encodeURIComponent(intendedDestination)}`}
              style={{
                padding: '12px 24px',
                fontSize: '14.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
              onClick={() => setRegRequiredModalOpen(false)}
            >
              Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
