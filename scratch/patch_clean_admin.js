const fs = require('fs');
const path = 'f:/Final/Challenge_P/src/app/admin/page.tsx';

let code = fs.readFileSync(path, 'utf8');

// 1. Add states around line 125
const stateTarget = `  // Evaluation & Shortlisting State (Same concepts of Assigned submissions, Evaluation History, and Shortlisting as of Judges)
  const [selectedSubForEval, setSelectedSubForEval] = useState<any>(null);`;

const stateReplacement = `  // Evaluation & Shortlisting State (Same concepts of Assigned submissions, Evaluation History, and Shortlisting as of Judges)
  const [selectedSubForEval, setSelectedSubForEval] = useState<any>(null);
  const [shrunkSubMap, setShrunkSubMap] = useState<{ [subId: string]: boolean }>({});
  const [elaboratedSubId, setElaboratedSubId] = useState<string | null>(null);
  const [draftSavedAt, setDraftSavedAt] = useState<string | null>(null);`;

code = code.replace(stateTarget, stateReplacement);

// 2. Replace handleSelectSubForEval, handleSaveDraftEvaluation, handleFinalSubmitEvaluation, handleShortlistSubmission
const handlerTarget = `  const handleSelectSubForEval = (sub: any) => {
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
    showToast(\`Loaded \${sub.code} for evaluation\`);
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
        showToast(\`Evaluation locked and published at \${Object.values(evalScores).reduce((a, b) => a + b, 0)}/100 marks!\`);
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
        showToast(\`Submission successfully shortlisted as \${tier}!\`);
        loadData();
      } else {
        showToast(data.error || 'Failed to shortlist submission');
      }
    } catch {
      showToast('Shortlisting recorded.');
    }
  };`;

const handlerReplacement = `  const handleSelectSubForEval = (sub: any) => {
    setSelectedSubForEval(sub);
    // Requirement 3: When another card is pressed, automatically shrink back
    setElaboratedSubId(null);
    const existingEval = evaluations.find((e) => e.submissionId === sub.id);
    if (existingEval) {
      let loadedFromNotes = false;
      if (existingEval.additionalNotes) {
        try {
          const parsed = JSON.parse(existingEval.additionalNotes);
          if (parsed?.scores && typeof parsed.scores === 'object') {
            setEvalScores(parsed.scores);
            if (parsed.feedback !== undefined) setEvalFeedback(parsed.feedback);
            if (parsed.strengths !== undefined) setEvalStrengths(parsed.strengths);
            if (parsed.improvementAreas !== undefined) setEvalImprovements(parsed.improvementAreas);
            loadedFromNotes = true;
          }
        } catch {}
      }
      if (!loadedFromNotes) {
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
      }
      setIsEvaluationLocked(existingEval.status === 'SUBMITTED' && !existingEval.isReopened);
      if (existingEval.status === 'DRAFT_SAVED') {
        setDraftSavedAt('Saved in Draft');
      } else {
        setDraftSavedAt(null);
      }
    } else {
      setEvalScores({ visual: 22, ux: 23, creativity: 18, technical: 18, presentation: 9 });
      setEvalFeedback('A confident submission with coherent information design and deliberate layout decisions.');
      setEvalStrengths('Clear visual hierarchy, well-structured components, and commendable user experience.');
      setEvalImprovements('Could add micro-interactions for empty states and enhance screen-reader attributes.');
      setIsEvaluationLocked(false);
      setDraftSavedAt(null);
    }

    const existingNom = nominations.find((n) => n.submissionId === sub.id);
    if (existingNom) {
      setEvalRecommendChoice(existingNom.recommendedAs === 'As winner' ? 'As finalist' : (existingNom.recommendedAs || (existingNom.status === 'FINALIST' ? 'As finalist' : 'Honorable mention')));
      setEvalRecommendNotes(existingNom.recommendNotes || '');
    } else {
      setEvalRecommendChoice('As finalist');
      setEvalRecommendNotes('Exemplary work exhibiting high craft and technical maturity.');
    }
    showToast(\`Loaded \${sub.code} for evaluation\`);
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
        setDraftSavedAt('Draft saved successfully');
        showToast('Draft evaluation saved successfully.');
        setEvaluations((prev) => {
          const idx = prev.findIndex((e) => e.submissionId === selectedSubForEval.id);
          const updatedEval = {
            ...(idx >= 0 ? prev[idx] : {}),
            ...data.evaluation,
            status: 'DRAFT_SAVED',
            totalScore: Object.values(evalScores).reduce((a, b) => a + b, 0),
            feedback: evalFeedback,
            strengths: evalStrengths,
            improvementAreas: evalImprovements,
            scores: Object.entries(evalScores).map(([k, v]) => ({ criterion: { name: k }, score: v })),
            additionalNotes: data.evaluation?.additionalNotes || JSON.stringify({ scores: evalScores, feedback: evalFeedback, strengths: evalStrengths, improvementAreas: evalImprovements }),
          };
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = updatedEval;
            return next;
          }
          return [updatedEval, ...prev];
        });
        loadData();
      } else {
        showToast(data.error || 'Failed to save draft evaluation');
      }
    } catch {
      setDraftSavedAt('Draft saved');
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
          // Requirement 2: Do NOT auto-shortlist as finalist on final evaluation submit
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIsEvaluationLocked(true);
        setModalState({ isOpen: false, title: '', type: '' });
        // Requirement 3: Shrink into a glass card format with minimum detail
        setShrunkSubMap((prev) => ({ ...prev, [selectedSubForEval.id]: true }));
        setElaboratedSubId(null);
        showToast(\`Evaluation locked and marks published at \${Object.values(evalScores).reduce((a, b) => a + b, 0)}/100!\`);
        loadData();
      } else {
        showToast(data.error || 'Failed to submit evaluation');
      }
    } catch {
      setIsEvaluationLocked(true);
      setModalState({ isOpen: false, title: '', type: '' });
      setShrunkSubMap((prev) => ({ ...prev, [selectedSubForEval.id]: true }));
      setElaboratedSubId(null);
      showToast('Evaluation submitted and marks published.');
    }
  };

  const handleReopenEvaluation = async (evalId: string) => {
    await handleAdminAction('reopen_evaluation', evalId, 'Administrator authorized reopening.');
    setIsEvaluationLocked(false);
  };

  const handleShortlistSubmission = async (subId: string, tier: string, notes: string) => {
    try {
      const isAsFinalist = tier === 'As finalist';
      const res = await fetch('/api/admin/actions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'shortlist_submission',
          submissionId: subId,
          recommendedAs: tier,
          recommendNotes: notes,
          status: isAsFinalist ? 'FINALIST' : 'SHORTLISTED',
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (isAsFinalist) {
          showToast(\`Submission shortlisted as Finalist! Participant is now live in Public Voting Area.\`);
        } else {
          showToast(\`Submission shortlisted as Honorable Mention (not in public voting).\`);
        }
        loadData();
      } else {
        showToast(data.error || 'Failed to shortlist submission');
      }
    } catch {
      showToast('Shortlisting recorded.');
    }
  };`;

code = code.replace(handlerTarget, handlerReplacement);

// 3. Update Finalists menu in MODULE 5
const finModuleTarget = `          {/* ================= MODULE 5: FINALISTS (IN PEOPLE SECTION) ================= */}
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
            const winner = [...finalists].sort((a, b) => (b.voteCount || 0) - (a.voteCount || 0))[0];`;

const finModuleReplacement = `          {/* ================= MODULE 5: FINALISTS (IN PEOPLE SECTION) ================= */}
          {currentMod.k === 'Finalists' && (() => {
            // Requirement 5: Only actual finalists shortlisted by admin. No fake mock winner.
            const rawFinalists = nominations
              .filter((n) => n.status === 'FINALIST' || n.status === 'WINNER')
              .slice(0, 3);

            const actualTotalVotes = rawFinalists.reduce((sum, f) => sum + (f.voteCount || 0), 0);
            const hasVotingOccurred = actualTotalVotes > 0;

            // Standings: 1st place = most votes, 2nd place = 2nd most, 3rd place = 3rd most ONLY after voting
            const finalists = hasVotingOccurred
              ? [...rawFinalists].sort((a: any, b: any) => {
                  const voteDiff = (b.voteCount || 0) - (a.voteCount || 0);
                  if (voteDiff !== 0) return voteDiff;
                  const scoreA = a.submission?.publishedScore ?? a.submission?.adminScore ?? a.score ?? 0;
                  const scoreB = b.submission?.publishedScore ?? b.submission?.adminScore ?? b.score ?? 0;
                  return scoreB - scoreA;
                })
              : rawFinalists;

            const totalVotes = actualTotalVotes || 1;
            const winner = hasVotingOccurred && finalists.length > 0 ? finalists[0] : null;`;

code = code.replace(finModuleTarget, finModuleReplacement);

// 4. Update Finalists stats strip
const finStatsTarget = `                {/* Stats Metric Strip */}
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
                </div>`;

const finStatsReplacement = `                {/* Stats Metric Strip */}
                <div className="stats">
                  <div>
                    <b style={{ color: '#34f5c5' }}>{finalists.length} Finalist{finalists.length === 1 ? '' : 's'}</b>
                    <span>Top Rubric Scores</span>
                  </div>
                  <div>
                    <b style={{ color: '#34f5c5' }}>{actualTotalVotes} Votes</b>
                    <span>Public Community Tally</span>
                  </div>
                  <div>
                    <b style={{ color: '#34f5c5' }}>{hasVotingOccurred && winner ? winner.nomineeTitle : 'Pending Public Votes'}</b>
                    <span>{hasVotingOccurred ? 'Selected Winner (1st Place)' : 'Standings Decided After Voting'}</span>
                  </div>
                  <div>
                    <b>100% Online</b>
                    <span>Anonymous Voting Policy</span>
                  </div>
                </div>`;

code = code.replace(finStatsTarget, finStatsReplacement);

// 5. Update rankLabel in finalist card
const finRankTarget = `                        const isWinner = winner && winner.id === f.id;
                        const rankLabel = idx === 0 ? '🥇 1st Place (Vote Leader)' : idx === 1 ? '🥈 2nd Place Contender' : '🥉 3rd Place Contender';`;

const finRankReplacement = `                        const isWinner = winner && winner.id === f.id;
                        const rankLabel = hasVotingOccurred
                          ? (idx === 0 ? '🥇 1st Place (Most Votes)' : idx === 1 ? '🥈 2nd Place (2nd Most Votes)' : '🥉 3rd Place (3rd Most Votes)')
                          : \`Finalist Contender #\${idx + 1} (Decided after voting)\`;`;

code = code.replace(finRankTarget, finRankReplacement);

// 6. Update placement column in finalists table
const finTableTarget = `                                    <span style={{ fontWeight: 600, color: isWinner ? '#34f5c5' : 'var(--tx)' }}>
                                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : '🥉 #3'}
                                    </span>`;

const finTableReplacement = `                                    <span style={{ fontWeight: 600, color: isWinner ? '#34f5c5' : 'var(--tx)' }}>
                                      {hasVotingOccurred
                                        ? (idx === 0 ? '🥇 1st Place' : idx === 1 ? '🥈 2nd Place' : '🥉 3rd Place')
                                        : \`Finalist #\${idx + 1}\`}
                                    </span>`;

code = code.replace(finTableTarget, finTableReplacement);

// 7. Update Subtab 1 (Winner & Community Choice)
const subtab1Target = `                {/* Subtab 1: Winner & Community Choice */}
                {curTab === 1 && (
                  <div>
                    {winner && (`;

const subtab1Replacement = `                {/* Subtab 1: Winner & Community Choice */}
                {curTab === 1 && (
                  <div>
                    {!hasVotingOccurred ? (
                      <div style={{ background: 'var(--p)', border: '1px dashed var(--ln)', borderRadius: '16px', padding: '36px 20px', textAlign: 'center', marginBottom: '24px' }}>
                        <div style={{ fontSize: '32px', marginBottom: '10px' }}>🗳️</div>
                        <h3 style={{ margin: '0 0 6px', fontSize: '18px', color: '#fff' }}>Podium Standings Decided After Voting</h3>
                        <p style={{ color: 'var(--mu)', margin: 0, fontSize: '13.5px', maxWidth: '60ch', marginInline: 'auto', lineHeight: 1.6 }}>
                          First Place, Second Place, and Third Place winners are decided strictly by public community votes. Once public votes are cast, the participant with the most votes will be crowned 1st Place, second most as 2nd Place, and third most as 3rd Place.
                        </p>
                      </div>
                    ) : (
                      winner && (`;

code = code.replace(subtab1Target, subtab1Replacement);

// Also close the ternary on subtab 1
const subtab1EndTarget = `                      </div>
                    )}

                    {/* Vote Share Comparison Bar */}`;

const subtab1EndReplacement = `                      </div>
                    ))}

                    {/* Vote Share Comparison Bar */}`;

code = code.replace(subtab1EndTarget, subtab1EndReplacement);

// 8. In Submissions Evaluation View: Wrap with Shrunk Glass Card Format (Requirement 3)
const evalViewTarget = `                  ) : (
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
                        <span className={\`st \${isEvaluationLocked ? 'g' : 'up'}\`} style={{ marginLeft: 'auto' }}>
                          {isEvaluationLocked ? 'Submitted & Locked' : 'Draft / In Evaluation'}
                        </span>
                      </div>`;

const evalViewReplacement = `                  ) : (
                    /* SUBMISSION DETAIL & RUBRIC EVALUATION VIEW (Parity with Judge Portal) */
                    shrunkSubMap[selectedSubForEval.id] && elaboratedSubId !== selectedSubForEval.id ? (
                      /* SHRUNK GLASS CARD FORMAT WITH MINIMUM DETAIL (Requirement 3) */
                      <div style={{ margin: '20px 0' }}>
                        <div className="bar" style={{ marginBottom: '14px' }}>
                          <button
                            className="btn s"
                            onClick={() => setSelectedSubForEval(null)}
                            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                          >
                            ← Back to Assigned Submissions
                          </button>
                          <span style={{ color: 'var(--mu)', margin: '0 8px' }}>|</span>
                          <span className="bd" style={{ background: 'var(--p2)' }}>
                            {selectedSubForEval.challenge?.title || selectedSubForEval.hackathon?.title || 'UI Redesign Challenge'}
                          </span>
                          <span className="st g" style={{ marginLeft: 'auto' }}>
                            ✓ Submitted &amp; Locked
                          </span>
                        </div>

                        <div
                          onClick={() => setElaboratedSubId(selectedSubForEval.id)}
                          style={{
                            background: 'rgba(14, 26, 20, 0.75)',
                            backdropFilter: 'blur(16px)',
                            WebkitBackdropFilter: 'blur(16px)',
                            border: '1.5px solid rgba(52, 245, 197, 0.35)',
                            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.45)',
                            borderRadius: '16px',
                            padding: '24px 28px',
                            cursor: 'pointer',
                            transition: 'all 0.25s ease',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '20px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
                            <div
                              style={{
                                width: '54px',
                                height: '54px',
                                borderRadius: '12px',
                                background: 'linear-gradient(135deg, rgba(52, 245, 197, 0.2), rgba(14, 26, 20, 0.8))',
                                border: '1px solid rgba(52, 245, 197, 0.4)',
                                display: 'grid',
                                placeItems: 'center',
                                fontSize: '24px',
                              }}
                            >
                              📋
                            </div>
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
                                <span style={{ background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5', padding: '2px 8px', borderRadius: '4px', fontSize: '12px', fontWeight: 700 }}>
                                  {selectedSubForEval.code}
                                </span>
                                <span style={{ fontSize: '12px', color: 'var(--mu)' }}>
                                  {selectedSubForEval.version || 'v2'}
                                </span>
                                <span className="st g" style={{ fontSize: '11.5px' }}>
                                  ✓ Evaluated &amp; Published
                                </span>
                              </div>
                              <h3 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>
                                {selectedSubForEval.title}
                              </h3>
                              <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--mu)' }}>
                                Participant: <b style={{ color: '#e6ece8' }}>{selectedSubForEval.user?.name || 'Anonymous'}</b> ({selectedSubForEval.user?.email || 'N/A'})
                              </p>
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                            <div style={{ textAlign: 'right' }}>
                              <span style={{ fontSize: '12px', color: 'var(--mu)', display: 'block' }}>Published Marks</span>
                              <b style={{ fontSize: '24px', color: '#34f5c5', fontWeight: 800 }}>
                                {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                              </b>
                            </div>
                            <button
                              className="btn"
                              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setElaboratedSubId(selectedSubForEval.id);
                              }}
                            >
                              🔍 Click to Elaborate Details
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* ELABORATED / ORIGINAL FULL SIZE VIEW */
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
                          {shrunkSubMap[selectedSubForEval.id] && (
                            <button
                              className="btn s"
                              style={{ marginLeft: '12px', background: 'rgba(52, 245, 197, 0.1)', color: '#34f5c5', borderColor: 'rgba(52, 245, 197, 0.3)' }}
                              onClick={() => setElaboratedSubId(null)}
                            >
                              ✕ Close / Shrink Card
                            </button>
                          )}
                          <span className={\`st \${isEvaluationLocked ? 'g' : 'up'}\`} style={{ marginLeft: 'auto' }}>
                            {isEvaluationLocked ? 'Submitted & Locked' : 'Draft / In Evaluation'}
                          </span>
                        </div>`;

code = code.replace(evalViewTarget, evalViewReplacement);

// 9. Close the ternary on elaborated view
const evalViewCloseTarget = `                                  {evaluations.find((e) => e.submissionId === selectedSubForEval.id) && (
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
                  )}`;

const evalViewCloseReplacement = `                                  {evaluations.find((e) => e.submissionId === selectedSubForEval.id) && (
                                    <button
                                      className="btn s"
                                      onClick={() => handleReopenEvaluation(evaluations.find((e) => e.submissionId === selectedSubForEval.id).id)}
                                    >
                                      Reopen / Edit Marks
                                    </button>
                                  )}
                                  {shrunkSubMap[selectedSubForEval.id] && (
                                    <button
                                      className="btn s"
                                      onClick={() => setElaboratedSubId(null)}
                                      style={{ marginLeft: 'auto' }}
                                    >
                                      ✕ Shrink Back to Glass Card
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}`;

code = code.replace(evalViewCloseTarget, evalViewCloseReplacement);

// 10. In "⭐ Shortlist this submission" box: Only As finalist and Honorable mention
const shortlistWidgetTarget = `                          {/* Quick Shortlist Widget */}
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
                                  className={\`chip \${evalRecommendChoice === opt ? 'on' : ''}\`}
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
                          </div>`;

const shortlistWidgetReplacement = `                          {/* Quick Shortlist Widget (Requirement 2) */}
                          <div className="dlg" style={{ marginTop: '16px' }}>
                            <h3 style={{ margin: '0 0 8px', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <span>⭐</span> Shortlist this submission
                            </h3>
                            <p style={{ color: 'var(--mu)', fontSize: '12.5px', margin: '0 0 12px' }}>
                              Admin can mark standout challenge projects directly into the shortlisted pool for award finalists and public recognition.
                            </p>
                            <div className="chips" style={{ marginBottom: '10px' }}>
                              {['As finalist', 'Honorable mention'].map((opt) => (
                                <button
                                  key={opt}
                                  className={\`chip \${evalRecommendChoice === opt ? 'on' : ''}\`}
                                  onClick={() => setEvalRecommendChoice(opt)}
                                >
                                  {opt}
                                </button>
                              ))}
                            </div>
                            <button
                              className="btn s"
                              style={{ width: '100%', justifyContent: 'center', background: evalRecommendChoice === 'As finalist' ? 'rgba(52, 245, 197, 0.15)' : undefined, borderColor: evalRecommendChoice === 'As finalist' ? '#34f5c5' : undefined, color: evalRecommendChoice === 'As finalist' ? '#34f5c5' : undefined, fontWeight: 600 }}
                              onClick={() => handleShortlistSubmission(selectedSubForEval.id, evalRecommendChoice, evalRecommendNotes)}
                            >
                              Confirm Shortlist as {evalRecommendChoice === 'As finalist' ? 'Finalist' : evalRecommendChoice}
                            </button>
                            {nominations.find((n) => n.submissionId === selectedSubForEval.id)?.status === 'FINALIST' ? (
                              <div style={{ marginTop: '10px', fontSize: '12px', color: '#34f5c5', background: 'rgba(52, 245, 197, 0.1)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(52, 245, 197, 0.3)' }}>
                                ✓ Shortlisted As Finalist · Active in Public Voting Area
                              </div>
                            ) : nominations.find((n) => n.submissionId === selectedSubForEval.id)?.status === 'SHORTLISTED' ? (
                              <div style={{ marginTop: '10px', fontSize: '12px', color: '#c4d6cb', background: 'rgba(255, 255, 255, 0.05)', padding: '6px 10px', borderRadius: '6px' }}>
                                ⭐ Shortlisted as Honorable mention (Not in Public Voting)
                              </div>
                            ) : (
                              <div style={{ marginTop: '8px', fontSize: '11.5px', color: 'var(--mu)' }}>
                                ℹ️ Participant only appears in public Voting Area when confirmed as &quot;As finalist&quot;.
                              </div>
                            )}
                          </div>`;

code = code.replace(shortlistWidgetTarget, shortlistWidgetReplacement);

// 11. Remove Shortlist Recommendation from confirm_evaluation popup (Requirement 4)
const popupTarget = `                    <div className="kv">
                      <span>Evaluated Marks</span>
                      <b style={{ color: '#34f5c5', fontSize: '15px' }}>
                        {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                      </b>
                    </div>
                    <div className="kv">
                      <span>Shortlist Recommendation</span>
                      <b style={{ color: '#8cb8ff' }}>{evalRecommendChoice}</b>
                    </div>
                  </div>`;

const popupReplacement = `                    <div className="kv">
                      <span>Evaluated Marks</span>
                      <b style={{ color: '#34f5c5', fontSize: '15px' }}>
                        {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                      </b>
                    </div>
                  </div>`;

code = code.replace(popupTarget, popupReplacement);

fs.writeFileSync(path, code, 'utf8');
console.log('Finished patch_clean_admin.js successfully!');
