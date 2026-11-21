'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/navigation';

export default function WelcomePage() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<'time' | 'design'>('time');
  const [statusFilter, setStatusFilter] = useState('all');
  const [hackathonMode, setHackathonMode] = useState<'on' | 'off'>('on');
  const [votedItems, setVotedItems] = useState<{ [key: string]: boolean }>({});
  const [countdown, setCountdown] = useState({ days: '00', hours: '00', mins: '00', secs: '00' });

  // Registration Required popup & auth state
  const [currentUser, setCurrentUser] = useState<{ id: string; email: string; role: string } | null>(null);
  const [regRequiredModalOpen, setRegRequiredModalOpen] = useState(false);
  const [intendedDestination, setIntendedDestination] = useState<string>('/participant');
  const [intendedRole, setIntendedRole] = useState<'participant' | 'judge' | 'public' | 'admin'>('participant');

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
    if (currentUser) {
      // Authenticated users proceed directly
      window.location.href = dest;
      return;
    }
    e.preventDefault();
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

  // Countdown timer
  useEffect(() => {
    const end = Date.now() + 36 * 3600 * 1000;
    const interval = setInterval(() => {
      const s = Math.max(0, Math.floor((end - Date.now()) / 1000));
      const days = String(Math.floor(s / 86400)).padStart(2, '0');
      const hours = String(Math.floor((s % 86400) / 3600)).padStart(2, '0');
      const mins = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const secs = String(s % 60).padStart(2, '0');
      setCountdown({ days, hours, mins, secs });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleVote = (id: string) => {
    setVotedItems((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="landing-wrap">
      <style jsx global>{`
        .landing-wrap {
          --g: #12b886;
          --gd: #0a5c40;
          --gl: rgba(255, 255, 255, 0.06);
          --bg: #000;
          --card: rgba(255, 255, 255, 0.05);
          --ink: #eaf6ee;
          --mut: #9db3a8;
          --line: rgba(255, 255, 255, 0.12);
          --t: #34f5c5;
          --r: 18px;
          background: #000;
          color: var(--ink);
          font-family: 'DM Sans', system-ui, sans-serif;
          min-height: 100vh;
        }

        .landing-wrap h1,
        .landing-wrap h2,
        .landing-wrap h3 {
          font-family: 'Bricolage Grotesque', 'DM Sans', sans-serif;
          line-height: 1.1;
          letter-spacing: -0.02em;
        }

        .landing-wrap .w {
          max-width: 1160px;
          margin: 0 auto;
          padding: 0 22px;
        }

        .landing-wrap section {
          padding: 72px 0;
        }

        .landing-wrap h2 {
          font-size: clamp(28px, 4vw, 44px);
          font-weight: 800;
          margin-bottom: 10px;
        }

        .landing-wrap .sub {
          color: var(--mut);
          max-width: 60ch;
          margin-bottom: 30px;
        }

        .landing-wrap .hv {
          position: relative;
          transition: color 0.3s, border-color 0.3s, transform 0.3s, box-shadow 0.3s, background 0.3s;
        }
        .landing-wrap .hv:hover {
          transform: translateY(-3px);
          box-shadow: 0 16px 32px -20px rgba(12, 31, 20, 0.45);
        }

        .landing-wrap header {
          position: fixed;
          left: 0;
          right: 0;
          top: 0;
          z-index: 50;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.03));
          backdrop-filter: blur(18px) saturate(150%);
          border-bottom: 1px solid rgba(255, 255, 255, 0.1);
          box-shadow: inset 0 -1px 0 rgba(52, 245, 197, 0.08);
        }

        .landing-wrap .nav {
          display: flex;
          align-items: center;
          gap: 26px;
          height: 68px;
        }

        .landing-wrap .logo {
          font: 800 20px 'Bricolage Grotesque', sans-serif;
          display: flex;
          align-items: center;
          gap: 9px;
        }

        .landing-wrap .logo i {
          width: 30px;
          height: 30px;
          border-radius: 9px;
          background: linear-gradient(135deg, #34f5c5, #0a6b4d);
          display: grid;
          place-items: center;
          color: #00140d;
          font-style: normal;
          font-size: 16px;
          font-weight: 800;
        }

        .landing-wrap .nav nav {
          display: flex;
          gap: 4px;
          margin-left: auto;
        }

        .landing-wrap .nav nav a {
          padding: 8px 14px;
          border-radius: 999px;
          font-weight: 500;
          font-size: 15px;
          color: var(--ink);
        }

        .landing-wrap .nav nav a:hover {
          background: rgba(255, 255, 255, 0.08);
          color: var(--t);
        }

        .landing-wrap .btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 12px 22px;
          border-radius: 999px;
          font-weight: 700;
          border: 2px solid #0fa97d;
          cursor: pointer;
          font-family: inherit;
          font-size: 15px;
          background: #0fa97d;
          color: #00140d;
        }

        .landing-wrap .btn:hover {
          background: #34f5c5;
          border-color: #34f5c5;
        }

        .landing-wrap .btn.o {
          background: transparent;
          color: var(--t);
          border-color: rgba(52, 245, 197, 0.45);
        }

        .landing-wrap .btn.o:hover {
          background: rgba(52, 245, 197, 0.12);
          color: var(--t);
          border-color: var(--t);
        }

        .landing-wrap .hero {
          position: relative;
          overflow: hidden;
          min-height: 100vh;
          display: grid;
          align-items: center;
          padding: 148px 0 64px;
          background: #010806;
          color: #fff;
        }

        .landing-wrap #fx {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          display: block;
        }

        .landing-wrap .hero::after {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: radial-gradient(ellipse at 50% 50%, rgba(0, 0, 0, 0.4), transparent 62%),
            linear-gradient(transparent 72%, #010806);
        }

        .landing-wrap .hc {
          text-align: center;
          display: flex;
          flex-direction: column;
          align-items: center;
          z-index: 1;
          position: relative;
        }

        .landing-wrap .hero h1 {
          font-size: clamp(44px, 7.4vw, 96px);
          font-weight: 800;
          background: linear-gradient(180deg, #fff, #a3b9af);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }

        .landing-wrap .hero .lead {
          font-size: clamp(18px, 2.2vw, 26px);
          font-weight: 700;
          color: #eaf3ef;
          margin: 22px 0 8px;
        }

        .landing-wrap .hero .lead2 {
          color: rgba(255, 255, 255, 0.72);
          max-width: 58ch;
          margin: 0 0 30px;
          font-size: 17px;
        }

        .landing-wrap .cta {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          justify-content: center;
        }

        .landing-wrap .facts {
          display: flex;
          gap: 28px;
          margin: 34px 0 28px;
          flex-wrap: wrap;
          justify-content: center;
          color: rgba(255, 255, 255, 0.72);
          font-size: 14px;
        }

        .landing-wrap .facts b {
          display: block;
          color: #fff;
          font: 700 22px 'Bricolage Grotesque', sans-serif;
        }

        .landing-wrap .live {
          width: min(520px, 100%);
          text-align: left;
          backdrop-filter: blur(14px);
          background: rgba(4, 26, 19, 0.55);
          border: 1px solid rgba(255, 255, 255, 0.16);
          border-radius: 26px;
          padding: 26px;
          margin-top: 10px;
        }

        .landing-wrap .live .top {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 14px;
        }

        .landing-wrap .pill {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          padding: 4px 12px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 700;
          background: rgba(52, 245, 197, 0.1);
          color: var(--t);
          border: 1px solid rgba(52, 245, 197, 0.22);
        }

        .landing-wrap .pill.dot::before {
          content: '';
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: var(--t);
          animation: p 1.6s infinite;
        }

        @keyframes p {
          50% {
            opacity: 0.3;
          }
        }

        .landing-wrap .cd {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 8px;
          margin: 18px 0;
        }

        .landing-wrap .cd div {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          padding: 10px 0;
          text-align: center;
          font: 800 26px 'Bricolage Grotesque', sans-serif;
        }

        .landing-wrap .cd small {
          display: block;
          font: 500 11px 'DM Sans', sans-serif;
          color: rgba(255, 255, 255, 0.7);
        }

        .landing-wrap .meta {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px 16px;
          font-size: 14px;
          color: rgba(255, 255, 255, 0.72);
          margin-bottom: 20px;
        }

        .landing-wrap .meta b {
          color: #fff;
          display: block;
          font-size: 16px;
        }

        .landing-wrap .tabs {
          display: inline-flex;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          backdrop-filter: blur(12px);
          border-radius: 999px;
          padding: 5px;
          gap: 4px;
          margin-bottom: 26px;
          flex-wrap: wrap;
        }

        .landing-wrap .tabs button {
          border: 0;
          background: none;
          padding: 9px 18px;
          border-radius: 999px;
          font: 700 14px 'DM Sans', sans-serif;
          color: var(--mut);
          cursor: pointer;
        }

        .landing-wrap .tabs button:hover {
          color: var(--t);
        }

        .landing-wrap .tabs button[aria-pressed='true'] {
          background: rgba(52, 245, 197, 0.9);
          color: #00140d;
        }

        .landing-wrap .grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(210px, 1fr));
          gap: 16px;
        }

        .landing-wrap .type,
        .landing-wrap .ch,
        .landing-wrap .award,
        .landing-wrap .step,
        .landing-wrap .entry,
        .landing-wrap .vote,
        .landing-wrap .team,
        .landing-wrap .hack {
          background: linear-gradient(145deg, rgba(255, 255, 255, 0.09), rgba(255, 255, 255, 0.025));
          border: 1px solid rgba(255, 255, 255, 0.13);
          backdrop-filter: blur(16px) saturate(140%);
          border-radius: var(--r);
          box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.14), 0 24px 44px -28px #000;
        }

        .landing-wrap .type {
          padding: 22px;
          display: block;
          min-height: 150px;
        }

        .landing-wrap .type b {
          display: block;
          font: 700 20px 'Bricolage Grotesque', sans-serif;
          margin: 14px 0 4px;
        }

        .landing-wrap .type span {
          font-size: 14px;
          color: var(--mut);
        }

        .landing-wrap .type .ic {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: rgba(52, 245, 197, 0.1);
          border: 1px solid rgba(52, 245, 197, 0.2);
          display: grid;
          place-items: center;
          font-size: 20px;
        }

        .landing-wrap .list {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
          gap: 18px;
        }

        .landing-wrap .ch {
          border-radius: 22px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .landing-wrap .ch h3 {
          font-size: 22px;
        }

        .landing-wrap .ch p {
          font-size: 14px;
          color: var(--mut);
        }

        .landing-wrap .ch .row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .landing-wrap .tags {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
        }

        .landing-wrap .tag {
          font-size: 12px;
          font-weight: 700;
          padding: 4px 10px;
          border-radius: 8px;
          border: 1.5px solid rgba(255, 255, 255, 0.16);
          color: var(--mut);
        }

        .landing-wrap .cnt {
          display: flex;
          gap: 18px;
          font-size: 13px;
          color: var(--mut);
          border-top: 1px dashed rgba(255, 255, 255, 0.14);
          padding-top: 12px;
        }

        .landing-wrap .cnt b {
          color: var(--ink);
          font-size: 17px;
        }

        .landing-wrap .fee {
          font: 800 24px 'Bricolage Grotesque', sans-serif;
        }

        .landing-wrap .hack {
          background: linear-gradient(135deg, rgba(15, 185, 138, 0.2), rgba(255, 255, 255, 0.035) 60%);
          border-radius: 34px;
          padding: 54px;
          display: grid;
          grid-template-columns: 1.1fr 0.9fr;
          gap: 40px;
        }

        .landing-wrap .hack .prize {
          font: 800 clamp(44px, 7vw, 84px) 'Bricolage Grotesque', sans-serif;
          line-height: 1;
          margin: 6px 0;
        }

        .landing-wrap .hack .prize small {
          font-size: 0.3em;
          display: block;
          font-weight: 500;
          color: #b8dcc4;
          margin-top: 8px;
        }

        .landing-wrap .hack ul {
          list-style: none;
          padding: 0;
          display: grid;
          gap: 10px;
          align-content: start;
        }

        .landing-wrap .hack li {
          padding: 16px 20px;
          background: rgba(255, 255, 255, 0.04);
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 16px;
          display: flex;
          justify-content: space-between;
          gap: 12px;
        }

        .landing-wrap .aw {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
          gap: 16px;
        }

        .landing-wrap .award {
          padding: 24px;
        }

        .landing-wrap .award h3 {
          font-size: 20px;
          margin: 10px 0 8px;
        }

        .landing-wrap .award span {
          font-size: 14px;
          color: var(--mut);
        }

        .landing-wrap .vote {
          margin-top: 24px;
          background: linear-gradient(145deg, rgba(15, 185, 138, 0.14), rgba(255, 255, 255, 0.03));
          border-radius: 26px;
          padding: 30px;
          display: grid;
          grid-template-columns: 0.8fr 1.2fr;
          gap: 30px;
          align-items: center;
        }

        .landing-wrap .entries {
          display: grid;
          gap: 10px;
        }

        .landing-wrap .entry {
          display: flex;
          align-items: center;
          gap: 14px;
          border-radius: 16px;
          padding: 12px 16px;
        }

        .landing-wrap .entry .th {
          width: 46px;
          height: 46px;
          border-radius: 12px;
          background: linear-gradient(135deg, #34f5c5, #073b2a);
          flex: none;
        }

        .landing-wrap .entry div {
          flex: 1;
        }

        .landing-wrap .entry b {
          display: block;
        }

        .landing-wrap .entry small {
          color: var(--mut);
        }

        /* Process Section & Scroll-Stacking Cards Animation (Exact physics from Tutedude) */
        .landing-wrap .process-section {
          padding: 100px 0 60px;
          position: relative;
          background:
            radial-gradient(800px 500px at 100% 10%, rgba(52, 245, 197, 0.05), transparent 70%),
            var(--gl);
        }

        .landing-wrap .process__inner {
          display: grid;
          grid-template-columns: 0.82fr 1.35fr;
          gap: 64px;
          align-items: start;
        }

        .landing-wrap .process__intro {
          position: sticky;
          top: max(80px, calc(50vh - 275px));
        }

        .landing-wrap .process__intro h2 {
          font-size: clamp(28px, 3.4vw, 38px);
          font-weight: 700;
          line-height: 1.2;
          margin-bottom: 12px;
          color: #ffffff;
        }

        .landing-wrap .process__lead {
          font-size: 15px;
          color: var(--mut);
          max-width: 400px;
          margin-bottom: 28px;
        }

        .landing-wrap .progress {
          display: grid;
          gap: 4px;
          margin-bottom: 30px;
          position: relative;
          list-style: none;
          padding: 0;
        }

        .landing-wrap .progress::before {
          content: "";
          position: absolute;
          left: 9px;
          top: 14px;
          bottom: 14px;
          width: 2px;
          background: rgba(255, 255, 255, 0.1);
        }

        .landing-wrap .progress li {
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

        .landing-wrap .progress li:hover {
          color: #ffffff;
        }

        .landing-wrap .progress__dot {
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

        .landing-wrap .progress li.is-done {
          color: #eef3f0;
        }

        .landing-wrap .progress li.is-done .progress__dot {
          border-color: #34f5c5;
          background: #34f5c5;
          box-shadow: inset 0 0 0 3px #0d120f;
        }

        .landing-wrap .progress li.is-active {
          color: #ffffff;
          font-weight: 600;
        }

        .landing-wrap .progress li.is-active .progress__dot {
          border-color: #34f5c5;
          background: #34f5c5;
          transform: scale(1.18);
          box-shadow: 0 0 0 5px rgba(52, 245, 197, 0.22);
        }

        .landing-wrap .process__cta {
          margin-top: 8px;
          display: inline-flex;
        }

        .landing-wrap .tute-steps-stack {
          display: flex;
          flex-direction: column;
          gap: 18vh;
          --stack-top: calc(50vh - 96px);
          --stack-gap: 16px;
        }

        .landing-wrap .stack__spacer {
          height: 44vh;
          flex-shrink: 0;
          pointer-events: none;
        }

        .landing-wrap .tute-step-card {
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

        .landing-wrap .tute-step-card:hover {
          border-color: rgba(52, 245, 197, 0.5);
          box-shadow: 0 -4px 14px rgba(0,0,0,.4), 0 20px 45px rgba(0,0,0,.85), 0 0 30px rgba(52, 245, 197, 0.16);
        }

        .landing-wrap .tute-step-card > * {
          opacity: var(--co, 1);
          transition: opacity .15s linear;
        }

        .landing-wrap .tute-step__icon {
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

        .landing-wrap .tute-step__icon svg {
          width: 20px;
          height: 20px;
        }

        .landing-wrap .tute-step__title {
          grid-area: title;
          min-width: 0;
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .landing-wrap .tute-step__num {
          display: inline-block;
          flex-shrink: 0;
          font-size: 11.5px;
          font-weight: 700;
          letter-spacing: .06em;
          text-transform: uppercase;
          color: #34f5c5;
          vertical-align: middle;
        }

        .landing-wrap .tute-step-card h3 {
          display: inline;
          font-size: 18px;
          font-weight: 700;
          color: #ffffff;
          letter-spacing: -.01em;
          vertical-align: middle;
          margin: 0;
        }

        .landing-wrap .tute-step-card p {
          grid-area: desc;
          margin: 0;
          font-size: 14px;
          color: var(--mut);
          line-height: 1.5;
        }

        .landing-wrap .tute-step__pill {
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

        .landing-wrap .tute-step__note {
          grid-area: note;
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 6px;
          padding-top: 8px;
          border-top: 1px dashed rgba(255, 255, 255, 0.09);
        }

        .landing-wrap .tute-step__note-arrow {
          flex-shrink: 0;
          width: 22px;
          height: 30px;
          color: #34f5c5;
          transform: scaleX(-1) rotate(10deg);
          display: inline-block;
        }

        .landing-wrap .tute-step__note-arrow svg {
          width: 100%;
          height: 100%;
        }

        .landing-wrap .tute-step__note-text {
          font-size: 13px;
          font-style: italic;
          font-weight: 500;
          color: #a0b2a8;
          line-height: 1.4;
        }

        @media (max-width: 960px) {
          .landing-wrap .process__inner {
            grid-template-columns: 1fr;
            gap: 28px;
          }
          .landing-wrap .process__intro {
            position: static;
            margin-bottom: 8px;
          }
          .landing-wrap .progress,
          .landing-wrap .process__cta {
            display: none;
          }
          .landing-wrap .tute-steps-stack {
            gap: 16px;
          }
          .landing-wrap .tute-step-card {
            position: static;
            transform: none !important;
            grid-template-areas:
              "icon title"
              "icon desc"
              "icon pill"
              "icon note";
          }
          .landing-wrap .tute-step-card > * {
            opacity: 1 !important;
          }
          .landing-wrap .stack__spacer {
            display: none;
          }
        }

        .landing-wrap .team {
          margin-top: 18px;
          display: flex;
          align-items: center;
          gap: 14px;
          flex-wrap: wrap;
          padding: 16px 22px;
          border-radius: 16px;
          font-size: 14px;
        }

        .landing-wrap .team b {
          color: var(--t);
        }

        .landing-wrap .av {
          display: flex;
        }

        .landing-wrap .av i {
          width: 32px;
          height: 32px;
          border-radius: 50%;
          background: var(--g);
          border: 3px solid #06140f;
          margin-left: -8px;
          display: block;
        }

        .landing-wrap .av i:nth-child(2) {
          background: var(--gd);
        }
        .landing-wrap .av i:nth-child(3) {
          opacity: 0.6;
        }
        .landing-wrap .av i:nth-child(4) {
          opacity: 0.3;
        }

        .landing-wrap footer {
          background: linear-gradient(180deg, transparent, rgba(10, 107, 77, 0.22));
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          color: var(--mut);
          padding: 54px 0 36px;
          margin-top: 40px;
        }

        .landing-wrap footer .fg {
          display: grid;
          grid-template-columns: 2fr 1fr 1fr 1fr;
          gap: 30px;
        }

        .landing-wrap footer h4 {
          color: #fff;
          margin-bottom: 10px;
          font-family: 'Bricolage Grotesque', sans-serif;
        }

        .landing-wrap footer a {
          display: block;
          padding: 3px 0;
          font-size: 14px;
        }

        .landing-wrap footer a:hover {
          color: var(--t);
        }

        .landing-wrap footer .c {
          margin-top: 32px;
          font-size: 13px;
          opacity: 0.7;
          border-top: 1px solid rgba(255, 255, 255, 0.15);
          padding-top: 18px;
        }

        @media (max-width: 900px) {
          .landing-wrap .nav nav {
            display: none;
          }
          .landing-wrap .hack {
            grid-template-columns: 1fr;
            padding: 30px;
          }
          .landing-wrap .vote {
            grid-template-columns: 1fr;
          }
          .landing-wrap .steps {
            grid-template-columns: 1fr 1fr;
          }
          .landing-wrap footer .fg {
            grid-template-columns: 1fr 1fr;
          }
        }
      `}</style>

      {/* Header */}
      <header>
        <div className="w nav" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', height: '74px' }}>
          <a className="logo" href="#top" style={{ textDecoration: 'none' }}>
            <i>P</i>Portfolio Builders <span style={{ fontWeight: 500, color: 'var(--mut)', marginLeft: '4px' }}>Challenges</span>
          </a>
          <nav aria-label="Main" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginLeft: 'auto', marginRight: '24px' }}>
            <a href="#special" style={{ color: '#34f5c5', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'rgba(52,245,197,0.08)', borderRadius: '999px', border: '1px solid rgba(52,245,197,0.25)' }}>
              <span>✨</span> Special Challenges
              <span style={{ fontSize: '10px', background: 'rgba(52,245,197,0.2)', color: '#34f5c5', padding: '1px 7px', borderRadius: '999px', fontWeight: 700, letterSpacing: '0.04em' }}>Special</span>
            </a>
            <a href="#types" style={{ padding: '8px 16px', borderRadius: '999px' }}>Challenges</a>
            <a href="#hackathons" style={{ padding: '8px 16px', borderRadius: '999px' }}>Hackathons</a>
            <a href="#awards" style={{ padding: '8px 16px', borderRadius: '999px' }}>Awards</a>
            <a href="#how" style={{ padding: '8px 16px', borderRadius: '999px' }}>How it works</a>
          </nav>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <a
              className="btn o hv"
              href="/login"
              style={{ padding: '9px 20px', fontSize: '14px', borderRadius: '999px' }}
            >
              Sign in
            </a>
            <a className="btn hv" href="/register" style={{ padding: '9px 22px', fontSize: '14px', borderRadius: '999px' }}>
              Register
            </a>
          </div>
        </div>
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
              <a className="btn hv" href="/register">
                Start Competing
              </a>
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
                <b>Up to ₹10 lakh</b>hackathon prizes
              </div>
            </div>

            {/* Featured Live Challenge */}
            <aside className="live hv" aria-label="Featured challenge">
              <div className="top">
                <span className="pill dot">Registration open</span>
                <span className="tag">24-Hour Challenge</span>
              </div>
              <h3>Redesign a ticket-booking app</h3>
              <p style={{ color: 'var(--mut)', fontSize: '15px' }}>Fix the checkout flow and present your before and after.</p>
              <div className="cd">
                <div>
                  {countdown.days}
                  <small>days</small>
                </div>
                <div>
                  {countdown.hours}
                  <small>hours</small>
                </div>
                <div>
                  {countdown.mins}
                  <small>mins</small>
                </div>
                <div>
                  {countdown.secs}
                  <small>secs</small>
                </div>
              </div>
              <div className="meta">
                <div>
                  <b>₹149</b>Registration fee
                </div>
                <div>
                  <b>Solo or team of 2–4</b>Participation
                </div>
                <div>
                  <b>128 people</b>Registered
                </div>
                <div>
                  <b>42 teams</b>Registered
                </div>
              </div>
              <a
                className="btn hv"
                href="/auth/participant/register"
                onClick={(e) => handleRestrictedClick(e, '/participant', 'participant')}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                Register as Participant
              </a>
            </aside>
          </div>
        </section>

        {/* ================= SPECIAL CHALLENGES & SPOTLIGHT ================= */}
        <section id="special" style={{ background: 'linear-gradient(180deg, rgba(8, 25, 18, 0.7), #010806)', borderBottom: '1px solid rgba(52, 245, 197, 0.2)', padding: '60px 0' }}>
          <div className="w">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px', marginBottom: '24px' }}>
              <div>
                <span className="pill" style={{ background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5', borderColor: 'rgba(52, 245, 197, 0.35)', marginBottom: '8px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span>✨</span> Special Spotlight
                </span>
                <h2 style={{ fontSize: '32px', margin: '6px 0 4px', fontWeight: 800 }}>Special Challenges & Live Sprints</h2>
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
                <span>✨</span> Explore Special Challenges →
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
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, letterSpacing: '0.05em' }}>SP-01 · 24H BLITZ</span>
                </div>
                <h3 style={{ fontSize: '20px', margin: '0 0 8px', fontWeight: 700 }}>AI Design Copilot Interface</h3>
                <p style={{ color: 'var(--mut)', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                  Architect the generative workspace of tomorrow. Craft seamless multi-modal prompt controls, real-time canvas manipulations, and friction-free asset export.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Prize Pool</span>
                    <b style={{ color: '#34f5c5', fontSize: '14px' }}>₹1,50,000</b>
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
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, letterSpacing: '0.05em' }}>SP-02 · 48H SPRINT</span>
                </div>
                <h3 style={{ fontSize: '20px', margin: '0 0 8px', fontWeight: 700 }}>Fintech Onboarding & Biometrics</h3>
                <p style={{ color: 'var(--mut)', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                  Eliminate onboarding drop-offs for digital banks. Modernize identity verification, fraud-prevention UX, and zero-click authorization loops.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Prize Pool</span>
                    <b style={{ color: '#34f5c5', fontSize: '14px' }}>₹1,00,000</b>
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
                  <span style={{ fontSize: '12px', color: '#34f5c5', fontWeight: 700, letterSpacing: '0.05em' }}>SP-03 · SPECIAL EDITION</span>
                </div>
                <h3 style={{ fontSize: '20px', margin: '0 0 8px', fontWeight: 700 }}>Spatial Audio & UI Redesign</h3>
                <p style={{ color: 'var(--mut)', fontSize: '14px', lineHeight: 1.5, marginBottom: '16px' }}>
                  Create next-generation audio player immersion. Integrate 3D soundstage controls, gesture-based scrubbing, and contextual lyrics visualizers.
                </p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px', background: 'rgba(255,255,255,0.03)', padding: '12px', borderRadius: '10px', marginBottom: '16px' }}>
                  <div>
                    <span style={{ fontSize: '11px', color: 'var(--mut)', display: 'block' }}>Prize Pool</span>
                    <b style={{ color: '#34f5c5', fontSize: '14px' }}>₹2,00,000</b>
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
                        <br />Up to ₹10L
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

        {/* Section: Hackathons */}
        <section id="hackathons">
          <div className="w">
            <div className="hack">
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
                  Up to ₹10 lakh
                  <small>Maximum pool. The actual amount varies by event.</small>
                </div>
                <p style={{ color: '#b8dcc4', margin: '14px 0 24px' }}>
                  Join from anywhere. Live streaming, team collaboration channels, and mentor check-ins are conducted completely online.
                </p>
                <a
                  className="btn hv"
                  href="/public#hackathons"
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

        {/* Section: What you earn */}
        <section>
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
              <a href="#types">Challenges</a>
              <a href="#hackathons">Hackathons</a>
              <a href="#awards">Awards</a>
              <a href="#results">Results</a>
            </div>
            <div>
              <h4>Legal & Contact</h4>
              <a href="/public#about">About us</a>
              <a href="/public#about">Rules & Guidelines</a>
              <a href="/public#about">FAQs</a>
              <a href="mailto:hello@portfoliobuilders.in">hello@portfoliobuilders.in</a>
            </div>
          </div>
          <div className="c">© 2026 Portfolio Builders. Connected to PostgreSQL (db_challenge).</div>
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
              <a
                className="btn"
                href={`/auth/${intendedRole}/register?redirect=${encodeURIComponent(intendedDestination)}`}
                style={{
                  padding: '12px 24px',
                  fontSize: '14.5px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                Register Now
              </a>
            )}
            <a
              className="btn o"
              href={`/auth/${intendedRole}/login?redirect=${encodeURIComponent(intendedDestination)}`}
              style={{
                padding: '12px 24px',
                fontSize: '14.5px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Login
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
