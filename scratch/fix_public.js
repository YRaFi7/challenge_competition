const fs = require('fs');

const path = 'src/app/public/page.tsx';
let code = fs.readFileSync(path, 'utf8');

// 1. Add state for selectedHackathonForDetails if not present
if (!code.includes('selectedHackathonForDetails')) {
  code = code.replace(
    'const [activeChallenge, setActiveChallenge] = useState<any>(null);',
    'const [activeChallenge, setActiveChallenge] = useState<any>(null);\n  const [selectedHackathonForDetails, setSelectedHackathonForDetails] = useState<any>(null);'
  );
}

// 2. Fix the syntax error in voting section
const lines = code.split('\n');
// Find line 3262: {nomineesForCat.length > 0 ? (
let ternaryStartLine = -1;
for (let i = 0; i < lines.length; i++) {
  if (lines[i].includes('{nomineesForCat.length > 0 ? (')) {
    ternaryStartLine = i;
    break;
  }
}

let modalStartLine = -1;
let modalEndLine = -1;
let elseLine = -1;
let ternaryEndLine = -1;

for (let i = ternaryStartLine; i < lines.length; i++) {
  if (lines[i].includes('Requirement 6: Elaborated Full Details Modal')) {
    modalStartLine = i - 1; // including the comment line
  }
  if (lines[i].includes(') : (') && elseLine === -1) {
    elseLine = i;
  }
  if (elseLine !== -1 && lines[i].trim() === ')}' && ternaryEndLine === -1) {
    ternaryEndLine = i;
    break;
  }
}

console.log({ ternaryStartLine: ternaryStartLine + 1, modalStartLine: modalStartLine + 1, elseLine: elseLine + 1, ternaryEndLine: ternaryEndLine + 1 });

if (ternaryStartLine !== -1 && modalStartLine !== -1 && elseLine !== -1 && ternaryEndLine !== -1) {
  // modal lines: from modalStartLine to elseLine - 2
  // lines[elseLine - 1] was the stray </div>
  const modalLines = lines.slice(modalStartLine, elseLine - 1); // exclude stray </div>
  
  // New lines structure:
  // Before modalStartLine:
  const beforeModal = lines.slice(0, modalStartLine);
  // Else block:
  const elseBlock = lines.slice(elseLine, ternaryEndLine + 1);
  // After ternaryEndLine:
  const afterTernary = lines.slice(ternaryEndLine + 1);

  // Combine: beforeModal + elseBlock + modalLines + afterTernary
  const newLines = [
    ...beforeModal,
    ...elseBlock,
    '',
    ...modalLines,
    ...afterTernary
  ];

  code = newLines.join('\n');
  console.log('Successfully restructured voting section and removed syntax error!');
}

// 3. Issue 1: Remove Register option from publics portal Hackathon, give Details option
// In filteredHackathons.map, find the Register button
const oldRegisterSnippet = `<div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
                            <a
                              className="btn"
                              href={\`/participant?hackathonId=\${h.id}&tab=explore\`}
                              style={{ padding: '6px 14px', fontSize: '13px' }}
                            >
                              Register (₹{h.registrationFee || 199})
                            </a>
                            <span className="st" style={{ background: 'rgba(255, 255, 255, 0.05)', color: 'var(--sg)', border: '1px solid var(--ln)', textAlign: 'center', display: 'inline-block', padding: '4px 10px', borderRadius: '6px', fontSize: '12px' }}>
                              Public Schedule
                            </span>
                          </div>`;

const newDetailsSnippet = `<div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' }}>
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
                          </div>`;

if (code.includes(oldRegisterSnippet)) {
  code = code.replace(oldRegisterSnippet, newDetailsSnippet);
  console.log('Replaced Register with View Details in Hackathons!');
} else {
  // Regex replacement
  const regRegister = /<div style=\{\{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '10px' \}\}>\s*<a\s*className="btn"\s*href=\{`\/participant\?hackathonId=\$\{h\.id\}&tab=explore`\}[\s\S]*?<\/a>\s*<span className="st"[\s\S]*?<\/div>/;
  if (regRegister.test(code)) {
    code = code.replace(regRegister, newDetailsSnippet);
    console.log('Regex replaced Register with View Details in Hackathons!');
  }
}

// 4. Add Hackathon Detail view when activeHash === 'hackathon-detail'
if (!code.includes("activeHash === 'hackathon-detail'")) {
  const hackathonSectionMarker = "{activeHash === 'hackathons' && (() => {";
  const hackathonDetailSection = `{/* ================= SECTION: HACKATHON FULL DETAILS ================= */}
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
                  className={\`cov ban \${rawActive.coverImage ? 'has-custom-img' : 'c4'}\`}
                  style={{
                    marginTop: '18px',
                    ...(rawActive.coverImage
                      ? {
                          backgroundImage: \`linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.85)), url(\${rawActive.coverImage})\`,
                          backgroundSize: 'cover',
                          backgroundPosition: 'center',
                        }
                      : {}),
                  }}
                >
                  <div>
                    <span className="dur">{rawActive.format || 'Online'} {rawActive.venue ? \`· \${rawActive.venue}\` : ''}</span>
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

        `;

  code = code.replace(hackathonSectionMarker, hackathonDetailSection + hackathonSectionMarker);
  console.log('Added Hackathon Detail section!');
}

fs.writeFileSync(path, code, 'utf8');
console.log('Finished updating public/page.tsx!');
