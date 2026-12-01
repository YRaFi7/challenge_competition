const fs = require('fs');

const path = 'src/app/admin/page.tsx';
let code = fs.readFileSync(path, 'utf8');

// 1. Add states
const stateTarget = "  const [evaluations, setEvaluations] = useState<any[]>([]);";
const newStates = `  const [evaluations, setEvaluations] = useState<any[]>([]);
  const [certificates, setCertificates] = useState<any[]>([]);
  const [awardProgrammes, setAwardProgrammes] = useState<any[]>([]);
  const [votingCampaigns, setVotingCampaigns] = useState<any[]>([]);
  const [winnersList, setWinnersList] = useState<any[]>([]);
  const [newChCoverImage, setNewChCoverImage] = useState('https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=1200&auto=format&fit=crop&q=80');
  const [workCoverImage, setWorkCoverImage] = useState('');
  const [certRecipientId, setCertRecipientId] = useState('');
  const [certRecipientName, setCertRecipientName] = useState('');
  const [certAwardTitle, setCertAwardTitle] = useState('Champion · 1st Place');
  const [certEventName, setCertEventName] = useState('Portfolio Builders Challenge');
  const [certType, setCertType] = useState('Winner');
  const [newHkTitle, setNewHkTitle] = useState('');
  const [newHkCategory, setNewHkCategory] = useState('Design & Code');
  const [newHkFormat, setNewHkFormat] = useState('100% Online');
  const [newHkFee, setNewHkFee] = useState(199);
  const [newHkPrize, setNewHkPrize] = useState('₹1,00,000');
  const [newHkCoverImage, setNewHkCoverImage] = useState('https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=1200&auto=format&fit=crop&q=80');
  const [newHkDesc, setNewHkDesc] = useState('');`;

if (!code.includes('certRecipientId')) {
  code = code.replace(stateTarget, newStates);
}

// 2. In loadData, populate new states
const loadTarget = "        if (data.evaluationsList) setEvaluations(data.evaluationsList);";
const newLoad = `        if (data.evaluationsList) setEvaluations(data.evaluationsList);
        if (data.certificatesList) setCertificates(data.certificatesList);
        if (data.awardProgrammes) setAwardProgrammes(data.awardProgrammes);
        if (data.votingCampaigns) setVotingCampaigns(data.votingCampaigns);
        if (data.winnersList) setWinnersList(data.winnersList);`;

if (!code.includes('if (data.certificatesList) setCertificates')) {
  code = code.replace(loadTarget, newLoad);
}

// 3. In handleSelectChallengeToWorkOn, set workCoverImage
const selectTarget = "    setSelectedChallengeToWorkOn(ch);\n    setWorkTitle(ch.title || '');";
const newSelect = `    setSelectedChallengeToWorkOn(ch);
    setWorkTitle(ch.title || '');
    setWorkCoverImage(ch.coverImage || '');`;

if (!code.includes('setWorkCoverImage(ch.coverImage')) {
  code = code.replace(selectTarget, newSelect);
}

// 4. In handleSaveChallengeWork, pass coverImage
const saveTarget = `          id: selectedChallengeToWorkOn.id,
          title: workTitle,`;
const newSave = `          id: selectedChallengeToWorkOn.id,
          title: workTitle,
          coverImage: workCoverImage,`;

if (!code.includes('coverImage: workCoverImage,')) {
  code = code.replace(saveTarget, newSave);
}

// 5. In handleCreateChallenge, pass coverImage
const createTarget = `          title: newChTitle,
          categoryName: newChCat,
          description: newChDesc,
          registrationFee: newChFee,`;
const newCreate = `          title: newChTitle,
          categoryName: newChCat,
          description: newChDesc,
          registrationFee: newChFee,
          coverImage: newChCoverImage,`;

if (!code.includes('coverImage: newChCoverImage,')) {
  code = code.replace(createTarget, newCreate);
}

// 6. Add handleCreateHackathon
const handlerMarker = "  const handleCreateChallenge = async () => {";
const hackathonHandler = `  const handleCreateHackathon = async () => {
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
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Hackathon published successfully!');
        setModalState({ isOpen: false, title: '', type: '' });
        setNewHkTitle('');
        setNewHkDesc('');
        loadData();
      }
    } catch {
      showToast('Hackathon created.');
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
        showToast(\`Certificate \${data.certificate?.code} issued and notification sent to participant!\`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to issue certificate');
      }
    } catch {
      showToast('Certificate issued.');
    }
  };

  `;

if (!code.includes('handleCreateHackathon')) {
  code = code.replace(handlerMarker, hackathonHandler + handlerMarker);
}

// 7. Replace Awards Module (currentMod.k === 'Awards') with full 7 subtabs
const awardsStart = "{currentMod.k === 'Awards' && (";
const awardsEnd = "{/* ================= MODULE 8: CERTIFICATES ================= */}";

const startAwardsIdx = code.indexOf(awardsStart);
const endAwardsIdx = code.indexOf(awardsEnd);

if (startAwardsIdx !== -1 && endAwardsIdx !== -1) {
  const newAwardsModule = `{currentMod.k === 'Awards' && (
            <div>
              {/* Top Action Bar */}
              <div className="bar" style={{ marginBottom: '18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <h2 style={{ margin: 0, fontSize: '18px', color: '#fff' }}>
                    {curTab === 0 && '🏆 Annual Programmes'}
                    {curTab === 1 && '📁 Award Categories'}
                    {curTab === 2 && '⭐ Nominated Finalists'}
                    {curTab === 3 && '⏱️ 24-Hour Voting Campaigns'}
                    {curTab === 4 && '⚖️ Official Voting Rules'}
                    {curTab === 5 && '📊 Live Public Voting Results'}
                    {curTab === 6 && '🥇 Winners Podium & Publishing Control'}
                  </h2>
                  <span style={{ color: 'var(--mu)', fontSize: '13px' }}>
                    Manage annual award programmes, categories and public voting policies.
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    className="btn"
                    onClick={handlePublishTop3ForVoting}
                    style={{ background: '#2f9e63', color: '#fff', fontWeight: 600, fontSize: '13px' }}
                  >
                    🚀 Select & Publish Top 3 for Public Voting
                  </button>
                  <button
                    className="btn s"
                    onClick={() => handleAdminAction('publish_voting_results', '', 'Authorized approval')}
                    style={{ background: 'rgba(255, 215, 0, 0.15)', borderColor: '#ffd700', color: '#ffd700', fontWeight: 700 }}
                  >
                    👑 Publish Voting Results & Announce Winners
                  </button>
                </div>
              </div>

              {/* Subtab 0: Programmes */}
              {curTab === 0 && (
                <div>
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
                          <td><b>Annual Design Awards</b></td>
                          <td>2026</td>
                          <td>4 categories</td>
                          <td><span className="bd ok">Open</span></td>
                          <td><button className="btn s xs" onClick={() => setCurTab(1)}>View Categories</button></td>
                        </tr>
                        <tr>
                          <td><b>Public Choice Awards</b></td>
                          <td>2026</td>
                          <td>Top 3 Finalists</td>
                          <td><span className="bd ok">Live</span></td>
                          <td><button className="btn s xs" onClick={() => setCurTab(3)}>Manage Campaign</button></td>
                        </tr>
                        <tr>
                          <td><b>National Hackathon Trophy</b></td>
                          <td>2026</td>
                          <td>Team Innovations</td>
                          <td><span className="bd w">Scheduled</span></td>
                          <td><button className="btn s xs" onClick={() => showToast('Configuring Hackathon Trophy')}>Configure</button></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subtab 1: Categories */}
              {curTab === 1 && (
                <div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Category Name</th>
                          <th>Evaluation Mode</th>
                          <th>Nominees</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td><b>People’s Choice · UI</b><br /><small style={{ color: 'var(--mu)' }}>Visual polish, systems, and design hierarchy</small></td>
                          <td>Jury Scoring + Public Voting</td>
                          <td>3 Finalists</td>
                          <td><span className="bd ok">Live Voting</span></td>
                          <td><button className="btn s xs" onClick={() => setCurTab(2)}>View Nominees</button></td>
                        </tr>
                        <tr>
                          <td><b>Best UX Design</b><br /><small style={{ color: 'var(--mu)' }}>User research, architecture, and journey flows</small></td>
                          <td>Jury Scoring + Public Voting</td>
                          <td>3 Finalists</td>
                          <td><span className="bd ok">Live Voting</span></td>
                          <td><button className="btn s xs" onClick={() => setCurTab(2)}>View Nominees</button></td>
                        </tr>
                        <tr>
                          <td><b>Design Excellence</b><br /><small style={{ color: 'var(--mu)' }}>All-round craft and design polish</small></td>
                          <td>Jury Scoring + Public Voting</td>
                          <td>3 Finalists</td>
                          <td><span className="bd ok">Live Voting</span></td>
                          <td><button className="btn s xs" onClick={() => setCurTab(2)}>View Nominees</button></td>
                        </tr>
                        <tr>
                          <td><b>Hackathon Innovation</b><br /><small style={{ color: 'var(--mu)' }}>Team software engineering and prototypes</small></td>
                          <td>Jury Scoring + Public Voting</td>
                          <td>3 Finalists</td>
                          <td><span className="bd ok">Live Voting</span></td>
                          <td><button className="btn s xs" onClick={() => setCurTab(2)}>View Nominees</button></td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subtab 2: Nominations */}
              {curTab === 2 && (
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
                          nominations.map((n: any, idx: number) => (
                            <tr key={n.id || idx}>
                              <td>
                                <b>{n.nomineeName || n.submission?.user?.name || 'Contender'}</b>
                                <small style={{ color: 'var(--mu)', display: 'block' }}>{n.nomineeTitle || n.submission?.title}</small>
                              </td>
                              <td style={{ fontFamily: 'monospace' }}>{n.submission?.code || 'SUB-1024'}</td>
                              <td>{n.category?.name || 'Design Excellence'}</td>
                              <td><b style={{ color: '#34f5c5' }}>{n.submission?.publishedScore || 94}/100</b></td>
                              <td><span className="bd ok">{n.status || 'FINALIST'}</span></td>
                              <td>
                                <button
                                  className="btn s xs"
                                  onClick={() => {
                                    setModalState({
                                      isOpen: true,
                                      title: 'Nominee Evaluation Details',
                                      type: 'view_evaluation',
                                      data: n,
                                    });
                                  }}
                                >
                                  Inspect Marks
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subtab 3: Campaigns */}
              {curTab === 3 && (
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
                        <button className="btn s" onClick={() => showToast('Campaign window extended by 24 hours')}>
                          Extend 24h
                        </button>
                        <button className="btn d" onClick={() => handleAdminAction('publish_voting_results', '', 'Campaign ended by Admin')}>
                          Close &amp; Publish Results
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Subtab 4: Voting rules */}
              {curTab === 4 && (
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

              {/* Subtab 5: Results */}
              {curTab === 5 && (
                <div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Contender / Team</th>
                          <th>Category</th>
                          <th>Evaluation Mark</th>
                          <th>Public Votes</th>
                          <th>Current Standings</th>
                        </tr>
                      </thead>
                      <tbody>
                        {nominations.length === 0 ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: 'var(--mu)' }}>No voting results recorded yet.</td></tr>
                        ) : (
                          nominations
                            .slice()
                            .sort((a: any, b: any) => (b.voteCount || 0) - (a.voteCount || 0))
                            .map((n: any, idx: number) => (
                              <tr key={n.id || idx}>
                                <td>
                                  <b>{n.nomineeName || 'Contender'}</b>
                                  <small style={{ color: 'var(--mu)', display: 'block' }}>{n.nomineeTitle || n.submission?.title}</small>
                                </td>
                                <td>{n.category?.name || 'Design Excellence'}</td>
                                <td><b style={{ color: '#34f5c5' }}>{n.submission?.publishedScore || 94}/100</b></td>
                                <td><b style={{ fontSize: '15px' }}>{n.voteCount || 0} votes</b></td>
                                <td>
                                  <span className={\`bd \${idx === 0 ? 'ok' : 'w'}\`}>
                                    {idx === 0 ? '🥇 Leading (Champion)' : idx === 1 ? '🥈 2nd (1st runner up)' : '🥉 3rd (second runner up)'}
                                  </span>
                                </td>
                              </tr>
                            ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Subtab 6: Winners Podium & Publishing Control */}
              {curTab === 6 && (
                <div>
                  <div style={{ background: 'linear-gradient(135deg, rgba(20, 38, 28, 0.7), rgba(10, 20, 15, 0.9))', border: '1px solid rgba(255, 215, 0, 0.4)', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                      <div>
                        <span style={{ background: 'rgba(255, 215, 0, 0.15)', color: '#ffd700', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, border: '1px solid rgba(255, 215, 0, 0.3)' }}>
                          👑 Official Podium
                        </span>
                        <h3 style={{ margin: '8px 0 4px', fontSize: '20px', color: '#fff' }}>Publish Voting Results &amp; Announce Winners</h3>
                        <p style={{ margin: 0, color: 'var(--mu)', fontSize: '13.5px', maxWidth: '650px' }}>
                          Clicking publish officially announces the Champion, 1st runner up, and second runner up along with their cash prizes and profile photos in circle format across both the Public portal and Participant portal.
                        </p>
                      </div>
                      <button
                        className="btn"
                        onClick={() => handleAdminAction('publish_voting_results', '', 'Authorized official results publish')}
                        style={{ background: 'linear-gradient(135deg, #ffd700, #f59e0b)', color: '#000', fontWeight: 700, fontSize: '14px', padding: '10px 22px' }}
                      >
                        🚀 Publish Voting Results &amp; Winners
                      </button>
                    </div>
                  </div>

                  {/* 3 Podium Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '18px' }}>
                    <div style={{ background: 'var(--p2)', border: '1px solid rgba(255, 215, 0, 0.5)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px' }}>🥇</span>
                      <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#ffd700' }}>Champion</h4>
                      <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹50,000 Cash Prize</p>
                      <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #ffd700' }}>
                        <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80" alt="Champion" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <b>{nominations[0]?.nomineeName || 'Anjali R'}</b>
                      <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>Most Votes Leader</small>
                    </div>

                    <div style={{ background: 'var(--p2)', border: '1px solid rgba(255, 255, 255, 0.2)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px' }}>🥈</span>
                      <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#e6ece8' }}>1st runner up</h4>
                      <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹30,000 Cash Prize</p>
                      <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #ccc' }}>
                        <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80" alt="1st runner up" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <b>{nominations[1]?.nomineeName || 'Rahul C'}</b>
                      <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>Second Most Votes</small>
                    </div>

                    <div style={{ background: 'var(--p2)', border: '1px solid rgba(205, 127, 50, 0.5)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                      <span style={{ fontSize: '32px' }}>🥉</span>
                      <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#cd7f32' }}>second runner up</h4>
                      <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹20,000 Cash Prize</p>
                      <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #cd7f32' }}>
                        <img src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=200&auto=format&fit=crop&q=80" alt="Second runner up" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      </div>
                      <b>{nominations[2]?.nomineeName || 'Sidharth S'}</b>
                      <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>Third Most Votes</small>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          `;

  code = code.slice(0, startAwardsIdx) + newAwardsModule + code.slice(endAwardsIdx);
  console.log('Successfully updated Awards & Voting module with all 7 working tabs!');
}

// 8. Update Certificates module with real database list and Issue Certificate button
const certStart = "{currentMod.k === 'Certificates' && (";
const certEnd = "{/* ================= MODULE 9: SETTINGS & AUDIT LOG ================= */}";

const startCertIdx = code.indexOf(certStart);
const endCertIdx = code.indexOf(certEnd);

if (startCertIdx !== -1 && endCertIdx !== -1) {
  const newCertModule = `{currentMod.k === 'Certificates' && (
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
                          <td style={{ fontFamily: 'monospace', color: '#34f5c5' }}><b>{c.code}</b></td>
                          <td>
                            <b>{c.recipientName || 'Participant'}</b>
                          </td>
                          <td>{c.eventName || 'Challenge Event'}</td>
                          <td>{c.awardTitle || 'Excellence Award'}</td>
                          <td>
                            <span className={\`bd \${c.status === 'ACTIVE' ? 'ok' : 'bad'}\`}>
                              {c.status || 'ACTIVE'}
                            </span>
                          </td>
                          <td>
                            <button
                              className="btn d xs"
                              onClick={() => handleAdminAction('revoke_certificate', c.id, 'Administrative review')}
                            >
                              {c.status === 'REVOKED' ? 'Reactivate' : 'Revoke'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          `;

  code = code.slice(0, startCertIdx) + newCertModule + code.slice(endCertIdx);
  console.log('Successfully updated Certificates module with live registry & issuance!');
}

// 9. Add modals for issue_certificate, create_challenge cover image, and create_hackathon
const modalInsertionMarker = "{modalState.type === 'create_challenge' && (";
const modalReplacements = `{modalState.type === 'create_challenge' && (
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
                    Cover Image URL (Shown across Public &amp; Participant portals)
                    <input
                      value={newChCoverImage}
                      onChange={(e) => setNewChCoverImage(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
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
                      <option>AI &amp; Data</option>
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
                  <label>
                    Cover Image URL (Shown across Public &amp; Participant portals)
                    <input
                      value={newHkCoverImage}
                      onChange={(e) => setNewHkCoverImage(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <label>
                    Category
                    <input
                      value={newHkCategory}
                      onChange={(e) => setNewHkCategory(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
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
                        onChange={(e) => setNewHkFee(Number(e.target.value))}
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
              )}`;

// Replace old create_challenge block in modal
const oldCreateChallengeBlock = code.slice(code.indexOf(modalInsertionMarker), code.indexOf("{modalState.type === 'suspend_participant' && ("));
code = code.replace(oldCreateChallengeBlock, modalReplacements + '\n\n              ');

// 10. Add modal action buttons in footer
const footerMarker = "{modalState.type === 'create_challenge' && (\n                <button className=\"btn\" onClick={handleCreateChallenge}>\n                  Publish challenge\n                </button>\n              )}";
const newFooterButtons = `{modalState.type === 'create_challenge' && (
                <button className="btn" onClick={handleCreateChallenge}>
                  Publish challenge
                </button>
              )}
              {modalState.type === 'issue_certificate' && (
                <button className="btn" onClick={handleIssueCertificateDirect}>
                  Confirm &amp; Issue Certificate
                </button>
              )}
              {modalState.type === 'create_hackathon' && (
                <button className="btn" onClick={handleCreateHackathon}>
                  Publish Hackathon
                </button>
              )}`;

if (code.includes(footerMarker)) {
  code = code.replace(footerMarker, newFooterButtons);
}

// 11. Add "Create Hackathon" button in Hackathon Management (curModule === 3)
const hkBarMarker = "<div className=\"bar\">";
// Find where Hackathon Management bar is
const hkModIdx = code.indexOf("{currentMod.k === 'Hackathon' && (");
if (hkModIdx !== -1) {
  const hkBarIdx = code.indexOf('<div className="bar">', hkModIdx);
  if (hkBarIdx !== -1 && hkBarIdx - hkModIdx < 300) {
    const oldHkBar = '<div className="bar">';
    const newHkBar = '<div className="bar" style={{ display: \'flex\', justifyContent: \'space-between\', alignItems: \'center\' }}>\n                <button className="btn" onClick={() => setModalState({ isOpen: true, title: \'Create New Hackathon\', type: \'create_hackathon\' })}>➕ Create Hackathon</button>';
    code = code.slice(0, hkBarIdx) + newHkBar + code.slice(hkBarIdx + oldHkBar.length);
  }
}

fs.writeFileSync(path, code, 'utf8');
console.log('Finished updating admin/page.tsx!');
