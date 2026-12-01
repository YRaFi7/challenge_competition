const fs = require('fs');
const path = 'f:/Final/Challenge_P/src/app/public/page.tsx';

let code = fs.readFileSync(path, 'utf8');

// 1. Add state for elaboratedNomineeModal
const stateTarget = `  // Requirement 4, 5, 6: Voting Confirmation & Already Voted States
  const [voteConfirmModalOpen, setVoteConfirmModalOpen] = useState(false);`;

const stateReplacement = `  // Requirement 4, 5, 6: Voting Confirmation & Already Voted States
  const [elaboratedNomineeModal, setElaboratedNomineeModal] = useState<any | null>(null);
  const [voteConfirmModalOpen, setVoteConfirmModalOpen] = useState(false);`;

code = code.replace(stateTarget, stateReplacement);

// 2. Reduce card size so all 3 finalists fit in a single row (Requirement 6)
const oldNomGridTarget = `                  {nomineesForCat.length > 0 ? (
                    <div className="nom" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                      {nomineesForCat.map((nom: any, idx: number) => {
                      const isThisNomineeVoted = userVotes.some((v) => v.nominationId === nom.id);
                      const rankBadge = nom.rank === 1 ? '🥇 Top Score #1' : nom.rank === 2 ? '🥈 Top Score #2' : nom.rank === 3 ? '🥉 Top Score #3' : \`Top Finalist #\${idx + 1}\`;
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
                        >`;

const newNomGridTarget = `                  {nomineesForCat.length > 0 ? (
                    <div className="nom" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '14px', alignItems: 'stretch' }}>
                      {nomineesForCat.map((nom: any, idx: number) => {
                      const isThisNomineeVoted = userVotes.some((v) => v.nominationId === nom.id);
                      const rankBadge = nom.rank === 1 ? '🥇 Top Score #1' : nom.rank === 2 ? '🥈 Top Score #2' : nom.rank === 3 ? '🥉 Top Score #3' : \`Top Finalist #\${idx + 1}\`;
                      const rankColor = nom.rank === 1 ? '#34f5c5' : 'var(--tx)';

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
                        >`;

code = code.replace(oldNomGridTarget, newNomGridTarget);

// Reduce image height from 200px to 110px
const oldImgHeight = `                              <div
                                style={{
                                  height: '200px',
                                  borderRadius: '12px',
                                  overflow: 'hidden',
                                  position: 'relative',
                                  marginBottom: '12px',
                                  border: '1px solid var(--ln)',
                                  background: '#070a08',
                                }}
                              >`;

const newImgHeight = `                              <div
                                style={{
                                  height: '110px',
                                  borderRadius: '10px',
                                  overflow: 'hidden',
                                  position: 'relative',
                                  marginBottom: '10px',
                                  border: '1px solid var(--ln)',
                                  background: '#070a08',
                                }}
                              >`;

code = code.replace(oldImgHeight, newImgHeight);

const oldCovHeight = `<div className={\`cov \${nom.coverClass || 'c3'}\`} style={{ height: '200px', borderRadius: '12px', marginBottom: '12px' }}></div>`;
const newCovHeight = `<div className={\`cov \${nom.coverClass || 'c3'}\`} style={{ height: '110px', borderRadius: '10px', marginBottom: '10px' }}></div>`;

code = code.replace(oldCovHeight, newCovHeight);

// Replace "View Media & Work" onclick to open elaborate modal
const oldViewMediaBtn = `                            <a
                              className="btn gh s"
                              style={{ flex: 1, textAlign: 'center', justifyContent: 'center' }}
                              onClick={() => {
                                setSelectedNominee(nom);
                                setVotingActiveStep(3); // Step 3: View the work
                                navigateTo('nominee');
                              }}
                            >
                              View Media & Work
                            </a>`;

const newViewMediaBtn = `                            <button
                              type="button"
                              className="btn gh s"
                              style={{ flex: 1, textAlign: 'center', justifyContent: 'center', fontSize: '12px', padding: '5px 8px' }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setElaboratedNomineeModal(nom);
                              }}
                            >
                              🔍 Elaborate
                            </button>`;

code = code.replace(oldViewMediaBtn, newViewMediaBtn);

// Add elaborate modal markup right after nominees grid
const oldNomEnd = `                  </div>
                ) : (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)' }}>`;

const newNomEnd = `                  </div>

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

                        {/* Top Qualifier Score & Tag Banner */}
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap' }}>
                          <span style={{ background: 'rgba(52, 245, 197, 0.15)', color: '#34f5c5', padding: '3px 10px', borderRadius: '6px', fontSize: '12.5px', fontWeight: 700, border: '1px solid rgba(52, 245, 197, 0.3)' }}>
                            Qualifier Score: {elaboratedNomineeModal.score}/100 Marks
                          </span>
                          <span style={{ background: 'rgba(140, 184, 255, 0.15)', color: '#8cb8ff', padding: '3px 10px', borderRadius: '6px', fontSize: '12px' }}>
                            🔒 100% Anonymous Public Voting
                          </span>
                        </div>

                        {/* Screenshots Gallery */}
                        {elaboratedNomineeModal.screenshots && elaboratedNomineeModal.screenshots.length > 0 ? (
                          <div style={{ marginBottom: '18px' }}>
                            <div style={{ height: '280px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--ln)', marginBottom: '10px', background: '#050806' }}>
                              <img
                                src={elaboratedNomineeModal.screenshots[0].fileUrl}
                                alt={elaboratedNomineeModal.title}
                                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                              />
                            </div>
                            {elaboratedNomineeModal.screenshots.length > 1 && (
                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(90px, 1fr))', gap: '8px' }}>
                                {elaboratedNomineeModal.screenshots.slice(1).map((s: any, sIdx: number) => (
                                  <div key={sIdx} style={{ height: '65px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--ln)' }}>
                                    <img src={s.fileUrl} alt="Screenshot" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : null}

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
                </div>
                ) : (
                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p)', borderRadius: '16px', border: '1px solid var(--ln)' }}>`;

code = code.replace(oldNomEnd, newNomEnd);

// 3. Challenge Detail Cover Image (Requirement 7)
const oldChalDetailCov = `<div className="cov ban" style={{ marginTop: '18px' }}>`;
const newChalDetailCov = `<div
                  className={\`cov ban \${activeChallenge.coverImage ? 'has-custom-img' : ''}\`}
                  style={{
                    marginTop: '18px',
                    ...(activeChallenge.coverImage
                      ? {
                          backgroundImage: \`linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.8)), url(\${activeChallenge.coverImage})\`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : {}),
                  }}
                >`;

code = code.replace(oldChalDetailCov, newChalDetailCov);

fs.writeFileSync(path, code, 'utf8');
console.log('Finished updating public/page.tsx!');
