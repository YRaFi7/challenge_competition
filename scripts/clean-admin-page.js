const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/app/admin/page.tsx');
let content = fs.readFileSync(filePath, 'utf8');

// 1. Hackathon Submissions
const oldSubmissions = `                      {[
                        { code: 'HK-SUB-01', title: 'PulseEngine Real-Time Sync', team: 'CodeCrafters', hackathon: 'Winter Sprint 2026', demo: 'https://pulseengine.dev', time: '23 Nov, 08:30 AM', status: 'EVALUATED' },
                        { code: 'HK-SUB-02', title: 'FlowState Collaborative Canvas', team: 'Nexus Studio', hackathon: 'Winter Sprint 2026', demo: 'https://flowstate.app', time: '23 Nov, 09:15 AM', status: 'EVALUATED' },
                        { code: 'HK-SUB-03', title: 'VitalSync Early Care AI', team: 'VitalLoop', hackathon: 'Global Innovation Hack', demo: 'https://vitalsync.health', time: '23 Nov, 10:00 AM', status: 'PENDING JURY' },
                      ].map((s) => (
                        <tr key={s.code}>
                          <td>{s.code}</td>
                          <td><b>{s.title}</b></td>
                          <td>{s.team}</td>
                          <td>{s.hackathon}</td>
                          <td>
                            <a href={s.demo} target="_blank" rel="noreferrer" style={{ color: '#34f5c5', textDecoration: 'underline' }}>
                              {s.demo}
                            </a>
                          </td>
                          <td>{s.time}</td>
                          <td><span className="bd ok">{s.status}</span></td>
                        </tr>
                      ))}`;

const newSubmissions = `                      {submissions.filter((s) => s.type === 'Hackathon' || s.hackathonId).length > 0 ? (
                        submissions.filter((s) => s.type === 'Hackathon' || s.hackathonId).map((s) => (
                          <tr key={s.id || s.code}>
                            <td>{s.code || s.id}</td>
                            <td><b>{s.title}</b></td>
                            <td>{s.team?.name || 'Team'}</td>
                            <td>{s.hackathon?.title || 'Hackathon'}</td>
                            <td>
                              {s.demoUrl ? (
                                <a href={s.demoUrl} target="_blank" rel="noreferrer" style={{ color: '#34f5c5', textDecoration: 'underline' }}>
                                  {s.demoUrl}
                                </a>
                              ) : 'N/A'}
                            </td>
                            <td>{new Date(s.createdAt || Date.now()).toLocaleDateString()}</td>
                            <td><span className="bd ok">{s.status || 'SUBMITTED'}</span></td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--mu)' }}>
                            No hackathon submissions recorded yet.
                          </td>
                        </tr>
                      )}`;

if (content.includes(oldSubmissions)) {
  content = content.replace(oldSubmissions, newSubmissions);
  console.log('1. Replaced hackathon submissions');
} else {
  console.log('1. Hackathon submissions target not found');
}

// 2. Hackathon Results Podium (Subtab 5)
const startPodium = '                  <div style={{ display: \'grid\', gridTemplateColumns: \'repeat(auto-fit, minmax(280px, 1fr))\', gap: \'16px\', marginBottom: \'20px\' }}>\n                    {/* Gold Medal Podium Card (Requirement 7) */}';
const endPodium = '                    </div>\n                  </div>\n\n                  <div style={{ background: \'var(--bg)\'';

const idxStartPodium = content.indexOf(startPodium);
const idxEndPodium = content.indexOf(endPodium);

if (idxStartPodium !== -1 && idxEndPodium !== -1 && idxEndPodium > idxStartPodium) {
  const oldPodiumBlock = content.substring(idxStartPodium, idxEndPodium + '                    </div>\n                  </div>'.length);
  const newPodiumBlock = `                  <div style={{ padding: '60px 24px', textAlign: 'center', background: 'var(--p2)', borderRadius: '12px', border: '1px solid var(--ln)', marginBottom: '20px' }}>
                    <h3 style={{ marginBottom: '8px' }}>No Hackathon Results Published Yet</h3>
                    <p style={{ color: 'var(--mu)', fontSize: '14px', maxWidth: '440px', margin: '0 auto' }}>
                      Winners and finalists will appear on the podium once hackathon project evaluations and public voting are finalized.
                    </p>
                  </div>`;
  content = content.replace(oldPodiumBlock, newPodiumBlock);
  console.log('2. Replaced hackathon podium cards');
} else {
  console.log('2. Hackathon podium target not found: ', idxStartPodium, idxEndPodium);
}

// 3. People -> Subtab 1: Teams
const startTeams = '              {/* Subtab 1: Teams */}\n              {curTab === 1 && (\n                <div style={{ display: \'grid\', gap: \'16px\' }}>\n                  <div style={{ display: \'grid\', gridTemplateColumns: \'repeat(auto-fill, minmax(320px, 1fr))\', gap: \'16px\' }}>\n                    {[';
const endTeams = '                    ].map((team) => (\n                      <div key={team.name} className="pn"';

const idxStartTeams = content.indexOf('              {/* Subtab 1: Teams */}');
if (idxStartTeams !== -1) {
  const mapEnd = '                    ))}';
  const subContent = content.substring(idxStartTeams);
  const idxMapEnd = subContent.indexOf('                    ))}');
  if (idxMapEnd !== -1) {
    const oldTeamsBlock = subContent.substring(0, idxMapEnd + mapEnd.length);
    const newTeamsBlock = `              {/* Subtab 1: Teams */}
              {curTab === 1 && (
                <div style={{ display: 'grid', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '16px' }}>
                    {teamsList.length > 0 ? (
                      teamsList.map((team) => (
                        <div key={team.id || team.name} className="pn" style={{ padding: '18px', background: 'var(--p2)', borderRadius: '12px', border: '1px solid var(--ln)' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                            <h4 style={{ margin: 0, fontSize: '16px', color: '#fff' }}>{team.name}</h4>
                            <span className="bd ok">{team.members?.length || 0}/4 Members</span>
                          </div>
                          <div style={{ fontSize: '12.5px', color: 'var(--mu)', marginBottom: '12px' }}>
                            Event: <span style={{ color: '#fff' }}>{team.challenge?.title || 'Challenge'}</span> · Lead: <span style={{ color: '#34f5c5' }}>{team.leader?.name || 'Leader'}</span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div style={{ gridColumn: '1 / -1', padding: '36px', textAlign: 'center', color: 'var(--mu)' }}>
                        No teams registered yet.
                      </div>
                    )}`;
    content = content.replace(oldTeamsBlock, newTeamsBlock);
    console.log('3. Replaced People -> Subtab 1: Teams');
  } else {
    console.log('3. Teams mapEnd not found');
  }
} else {
  console.log('3. Teams start not found');
}

// 4. People -> Subtab 2: Registrations
const oldPeopleRegs = `                    <tbody>
                      {[
                        { id: 'REG-8801', name: 'Meera Nambiar', email: 'meera@mail.com', event: 'E-Commerce UX Redesign', type: 'Challenge', fee: '₹149', status: 'PAID', date: '20 Nov 2026' },
                        { id: 'REG-8802', name: 'Aarav Sharma', email: 'aarav@mail.com', event: 'Winter Sprint 2026', type: 'Hackathon', fee: '₹199', status: 'PAID', date: '21 Nov 2026' },
                        { id: 'REG-8803', name: 'Anjali Rao', email: 'anjali@mail.com', event: 'Healthcare Patient Portal', type: 'Challenge', fee: '₹149', status: 'PAID', date: '21 Nov 2026' },
                        { id: 'REG-8804', name: 'Rohan Varma', email: 'rohan@mail.com', event: 'Winter Sprint 2026', type: 'Hackathon', fee: '₹199', status: 'PAID', date: '22 Nov 2026' },
                        { id: 'REG-8805', name: 'Sana Khan', email: 'sana@mail.com', event: 'Fintech Dashboard Challenge', type: 'Challenge', fee: '₹149', status: 'PAID', date: '22 Nov 2026' },
                      ].map((reg) => (
                        <tr key={reg.id}>
                          <td>{reg.id}</td>
                          <td>
                            <b
                              style={{ cursor: 'pointer', textDecoration: 'underline' }}
                              onClick={() => {
                                const matched = participants.find((pt) => pt.email?.toLowerCase() === reg.email.toLowerCase() || pt.name?.toLowerCase() === reg.name.toLowerCase());
                                setSelectedParticipantDetail(matched || {
                                  name: reg.name,
                                  email: reg.email,
                                  phone: '+91 9846 554433',
                                  location: 'India',
                                  qualification: 'Design & Engineering Graduate',
                                  portfolioUrl: \`https://\${reg.name.toLowerCase().replace(/\\s+/g, '')}.portfolio.me\`,
                                  githubUrl: \`https://github.com/\${reg.name.toLowerCase().replace(/\\s+/g, '')}\`,
                                  linkedinUrl: \`https://linkedin.com/in/\${reg.name.toLowerCase().replace(/\\s+/g, '')}\`,
                                });
                              }}
                              title="Click to view participant profile"
                            >
                              {reg.name}
                            </b>
                            <div style={{ fontSize: '11.5px', color: 'var(--mu)' }}>{reg.email}</div>
                          </td>
                          <td>{reg.event}</td>
                          <td><span className="bd">{reg.type}</span></td>
                          <td>{reg.fee}</td>
                          <td><span className="bd ok">{reg.status}</span></td>
                          <td>{reg.date}</td>
                        </tr>
                      ))}
                    </tbody>`;

const newPeopleRegs = `                    <tbody>
                      {registrations.length > 0 ? (
                        registrations.map((reg) => {
                          const participantUser = reg.user;
                          return (
                            <tr key={reg.id}>
                              <td>{reg.code || reg.id.slice(-8).toUpperCase()}</td>
                              <td>
                                <b
                                  style={{ cursor: 'pointer', textDecoration: 'underline' }}
                                  onClick={() => {
                                    const matched = participants.find((pt) => pt.id === reg.userId || pt.email === participantUser?.email);
                                    setSelectedParticipantDetail(matched || participantUser);
                                  }}
                                  title="Click to view participant profile"
                                >
                                  {participantUser?.name || 'Participant'}
                                </b>
                                <div style={{ fontSize: '11.5px', color: 'var(--mu)' }}>{participantUser?.email}</div>
                              </td>
                              <td>{reg.challenge?.title || 'Challenge'}</td>
                              <td><span className="bd">{reg.team ? 'Team' : 'Individual'}</span></td>
                              <td>₹{reg.challenge?.registrationFee ?? 0}</td>
                              <td><span className={\`bd \${reg.status === 'APPROVED' ? 'ok' : ''}\`}>{reg.status}</span></td>
                              <td>{new Date(reg.registeredAt || reg.createdAt || Date.now()).toLocaleDateString()}</td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--mu)' }}>
                            No registrations recorded yet.
                          </td>
                        </tr>
                      )}
                    </tbody>`;

if (content.includes(oldPeopleRegs)) {
  content = content.replace(oldPeopleRegs, newPeopleRegs);
  console.log('4. Replaced People -> Subtab 2: Registrations');
} else {
  console.log('4. People registrations target not found');
}

// 5. Module 5 Finalists in People section
const oldFinalistsBlock = `            const rawFinalists = nominations
              .filter((n) => n.status === 'FINALIST' || n.status === 'WINNER')
              .slice(0, 3);

            const finalists = rawFinalists.length >= 3 ? rawFinalists : [
              {
                id: 'f1',
                nomineeTitle: 'Checkout, simplified',
                nomineeName: 'Meera N.',
                voteCount: 149,
                submission: { publishedScore: 96, code: 'SUB-1024', demoUrl: 'https://prototype.dev/preview/checkout-simplified' },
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
                submission: { publishedScore: 93, code: 'SUB-5390', demoUrl: 'https://prototype.dev/preview/wayfinder-dashboard' },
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
                submission: { publishedScore: 89, code: 'SUB-1031', demoUrl: 'https://prototype.dev/preview/vitalsync-preview' },
                rank: 3,
                status: 'FINALIST',
                challenge: { title: 'Fintech & Health Experience' },
                recommendNotes: 'Clean telemetry visualization, accessible high contrast, and smooth tele-health scheduling.',
              },
            ];`;

const newFinalistsBlock = `            const rawFinalists = nominations
              .filter((n) => n.status === 'FINALIST' || n.status === 'WINNER')
              .slice(0, 3);

            const finalists = rawFinalists;`;

if (content.includes(oldFinalistsBlock)) {
  content = content.replace(oldFinalistsBlock, newFinalistsBlock);
  console.log('5. Replaced Module 5 Finalists');
} else {
  console.log('5. Module 5 Finalists target not found');
}

// 6. Awards Module Subtab 6 Winners table and 3 static cards
const oldAwardsWinners = `                      <tbody>
                        {[
                          { rank: '🥇 1st Place', title: 'Checkout, simplified', author: 'Meera N.', votes: 149, score: 96, standing: 'Grand Winner', status: 'WINNER' },
                          { rank: '🥈 2nd Place', title: 'Wayfinder Travel Dashboard', author: 'Meera N.', votes: 98, score: 93, standing: '1st Runner-Up', status: 'FINALIST' },
                          { rank: '🥉 3rd Place', title: 'VitalSync Health Tracker', author: 'Anjali R.', votes: 65, score: 89, standing: '2nd Runner-Up', status: 'FINALIST' },
                        ].map((row) => (
                          <tr key={row.title}>
                            <td><b>{row.rank}</b></td>
                            <td><b>{row.title}</b></td>
                            <td>{row.author}</td>
                            <td><b>{row.votes}</b> votes</td>
                            <td><b style={{ color: '#34f5c5' }}>{row.score}/100</b></td>
                            <td><span className="bd ok">{row.standing}</span></td>
                            <td>
                              <span className={\`bd \${row.status === 'WINNER' ? 'ok' : 'wn'}\`}>
                                {row.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>`;

const newAwardsWinners = `                      <tbody>
                        {winnersList.length > 0 ? (
                          winnersList.map((row, idx) => (
                            <tr key={row.id || idx}>
                              <td><b>{idx === 0 ? '🥇 1st Place' : idx === 1 ? '🥈 2nd Place' : '🥉 3rd Place'}</b></td>
                              <td><b>{row.title}</b></td>
                              <td>{row.contender?.name || row.author || 'Participant'}</td>
                              <td><b>{row.votes || 0}</b> votes</td>
                              <td><b style={{ color: '#34f5c5' }}>{row.score || 0}/100</b></td>
                              <td><span className="bd ok">{row.placement || 'Winner'}</span></td>
                              <td>
                                <span className={\`bd \${row.status === 'WINNER' ? 'ok' : 'wn'}\`}>
                                  {row.status || 'WINNER'}
                                </span>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} style={{ textAlign: 'center', padding: '36px', color: 'var(--mu)' }}>
                              No published rankings yet.
                            </td>
                          </tr>
                        )}
                      </tbody>`;

if (content.includes(oldAwardsWinners)) {
  content = content.replace(oldAwardsWinners, newAwardsWinners);
  console.log('6. Replaced Awards Winners table');
} else {
  console.log('6. Awards Winners table target not found');
}

// 6b. Awards Subtab 6 static cards
const oldCards = '                  <div style={{ display: \'grid\', gridTemplateColumns: \'repeat(auto-fit, minmax(280px, 1fr))\', gap: \'16px\', marginBottom: \'20px\' }}>\n                    <div style={{ padding: \'20px\', background: \'linear-gradient(180deg, rgba(255,215,0,0.12), rgba(0,0,0,0.3))\', border: \'1px solid #ffd700\', borderRadius: \'12px\', textAlign: \'center\' }}>\n                      <div style={{ fontSize: \'32px\', marginBottom: \'6px\' }}>🥇</div>\n                      <span className="bd ok" style={{ background: \'#ffd700\', color: \'#000\', fontWeight: \'bold\' }}>Grand Champion Winner</span>\n                      <h3 style={{ margin: \'10px 0 4px\', fontSize: \'18px\' }}>Checkout, simplified</h3>\n                      <div style={{ fontSize: \'13px\', color: \'var(--mu)\', marginBottom: \'8px\' }}>Winner: <b>Meera N.</b></div>\n                      <div style={{ fontSize: \'14px\', fontWeight: 600, color: \'#ffd700\' }}>Evaluated Score: 96/100 · 149 Votes</div>\n                      <div style={{ marginTop: \'10px\' }}><span className="bd ok">Certificate Issued</span></div>\n                    </div>\n\n                    <div style={{ padding: \'20px\', background: \'linear-gradient(180deg, rgba(192,192,192,0.12), rgba(0,0,0,0.3))\', border: \'1px solid #c0c0c0\', borderRadius: \'12px\', textAlign: \'center\' }}>\n                      <div style={{ fontSize: \'32px\', marginBottom: \'6px\' }}>🥈</div>\n                      <span className="bd" style={{ background: \'#c0c0c0\', color: \'#000\', fontWeight: \'bold\' }}>1st Runner-Up Finalist</span>\n                      <h3 style={{ margin: \'10px 0 4px\', fontSize: \'18px\' }}>Wayfinder Travel Dashboard</h3>\n                      <div style={{ fontSize: \'13px\', color: \'var(--mu)\', marginBottom: \'8px\' }}>Finalist: <b>Meera N.</b></div>\n                      <div style={{ fontSize: \'14px\', fontWeight: 600, color: \'#c0c0c0\' }}>Evaluated Score: 93/100 · 98 Votes</div>\n                      <div style={{ marginTop: \'10px\' }}><span className="bd ok">Certificate Issued</span></div>\n                    </div>\n\n                    <div style={{ padding: \'20px\', background: \'linear-gradient(180deg, rgba(205,127,50,0.12), rgba(0,0,0,0.3))\', border: \'1px solid #cd7f32\', borderRadius: \'12px\', textAlign: \'center\' }}>\n                      <div style={{ fontSize: \'32px\', marginBottom: \'6px\' }}>🥉</div>\n                      <span className="bd" style={{ background: \'#cd7f32\', color: \'#000\', fontWeight: \'bold\' }}>2nd Runner-Up Finalist</span>\n                      <h3 style={{ margin: \'10px 0 4px\', fontSize: \'18px\' }}>VitalSync Health Tracker</h3>\n                      <div style={{ fontSize: \'13px\', color: \'var(--mu)\', marginBottom: \'8px\' }}>Finalist: <b>Anjali R.</b></div>\n                      <div style={{ fontSize: \'14px\', fontWeight: 600, color: \'#cd7f32\' }}>Evaluated Score: 89/100 · 65 Votes</div>\n                      <div style={{ marginTop: \'10px\' }}><span className="bd ok">Certificate Issued</span></div>\n                    </div>\n                  </div>';

const newCards = '                  {winnersList.length > 0 ? (\n                    <div style={{ display: \'grid\', gridTemplateColumns: \'repeat(auto-fit, minmax(280px, 1fr))\', gap: \'16px\', marginBottom: \'20px\' }}>\n                      {winnersList.map((w, idx) => (\n                        <div key={w.id || idx} style={{ padding: \'20px\', background: \'var(--p2)\', border: \'1px solid var(--ln)\', borderRadius: \'12px\', textAlign: \'center\' }}>\n                          <div style={{ fontSize: \'32px\', marginBottom: \'6px\' }}>{idx === 0 ? \'🥇\' : idx === 1 ? \'🥈\' : \'🥉\'}</div>\n                          <h3 style={{ margin: \'10px 0 4px\', fontSize: \'18px\' }}>{w.title}</h3>\n                          <div style={{ fontSize: \'13px\', color: \'var(--mu)\', marginBottom: \'8px\' }}>Candidate: <b>{w.contender?.name || w.author || \'Participant\'}</b></div>\n                          <div style={{ fontSize: \'14px\', fontWeight: 600, color: \'#34f5c5\' }}>Score: {w.score || 0}/100 · {w.votes || 0} Votes</div>\n                        </div>\n                      ))}\n                    </div>\n                  ) : (\n                    <div style={{ padding: \'60px 24px\', textAlign: \'center\', background: \'var(--p2)\', borderRadius: \'12px\', border: \'1px solid var(--ln)\', marginBottom: \'20px\' }}>\n                      <h3 style={{ marginBottom: \'8px\' }}>No Award Winners Published Yet</h3>\n                      <p style={{ color: \'var(--mu)\', fontSize: \'14px\', maxWidth: \'440px\', margin: \'0 auto\' }}>\n                        Winners will appear here once officially published and certified.\n                      </p>\n                    </div>\n                  )}';

if (content.includes(oldCards)) {
  content = content.replace(oldCards, newCards);
  console.log('6b. Replaced Awards static cards');
} else {
  console.log('6b. Awards static cards target not found');
}

// 7. Badges Tab fallback
const oldBadges = `                    {(achievementBadges.length > 0
                      ? achievementBadges
                      : [
                          { id: 'b1', title: 'First submission', badgeType: 'Participation', icon: '★', awardedAt: new Date().toISOString(), user: { name: 'Anjali R.', email: 'anjali@mail.com' } },
                          { id: 'b2', title: 'Three in a row', badgeType: 'Participation', icon: '3', awardedAt: new Date().toISOString(), user: { name: 'Anjali R.', email: 'anjali@mail.com' } },
                          { id: 'b3', title: 'Top Finalist', badgeType: 'Finalist', icon: '◆', awardedAt: new Date().toISOString(), user: { name: 'Meera N.', email: 'meera@mail.com' } },
                          { id: 'b4', title: 'Grand Winner', badgeType: 'Excellence', icon: '🏆', awardedAt: new Date().toISOString(), user: { name: 'Meera N.', email: 'meera@mail.com' } },
                          { id: 'b5', title: 'Peer Reviewer', badgeType: 'Recognition', icon: '✓', awardedAt: new Date().toISOString(), user: { name: 'Rahul M.', email: 'rahul@mail.com' } },
                        ]
                    ).map((badge: any) => (`;

const newBadges = `                    {(achievementBadges.length > 0
                      ? achievementBadges
                      : []
                    ).map((badge: any) => (`;

if (content.includes(oldBadges)) {
  content = content.replace(oldBadges, newBadges);
  console.log('7. Replaced Badges fallback');
} else {
  console.log('7. Badges fallback target not found');
}

// 8. Notifications fallback
const oldNotifs = `            const fallbackNotifications = [
              { id: 'notif-1', type: 'Payments', title: 'Registration Fee Received · Green Loop', message: 'Green Loop team completed ₹500 registration for Build for Impact hackathon.', isRead: false, createdAt: '12m ago', link: 'payments' },
              { id: 'notif-2', type: 'Submissions', title: 'New Submission: S-0412 in AI Builders Weekend', message: 'Candidate submitted prototype and GitHub repo for evaluation.', isRead: false, createdAt: '35m ago', link: 'submissions' },
              { id: 'notif-3', type: 'Evaluations', title: 'Evaluation Completed: Dr. Priya Nair, S-0398', message: 'Rubric scoring completed with score 94/100.', isRead: true, createdAt: '2h ago', link: 'submissions' },
              { id: 'notif-4', type: 'Challenge', title: 'Challenge Published: Mobile Onboarding Redesign', message: 'Challenge is now live and accepting registrations.', isRead: true, createdAt: '5h ago', link: 'challenge' },
              { id: 'notif-5', type: 'Payments', title: 'Prize Ledger Allocation · ₹5,00,000 Allocation', message: 'Top 3 finalists prize allocations confirmed by Admin.', isRead: true, createdAt: '1d ago', link: 'payments' },
            ];

            const activeNotifs = adminNotifications.length > 0 ? adminNotifications : fallbackNotifications;`;

const newNotifs = `            const activeNotifs = adminNotifications;`;

if (content.includes(oldNotifs)) {
  content = content.replace(oldNotifs, newNotifs);
  console.log('8. Replaced Notifications fallback');
} else {
  console.log('8. Notifications fallback target not found');
}

// Safely write via temp file
const tmpPath = path.join(__dirname, '../src/app/admin/page.tmp');
fs.writeFileSync(tmpPath, content, 'utf8');
fs.copyFileSync(tmpPath, filePath);
fs.unlinkSync(tmpPath);
console.log('Successfully written clean admin/page.tsx');
