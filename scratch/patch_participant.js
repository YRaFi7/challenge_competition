const fs = require('fs');

const path = 'src/app/participant/page.tsx';
let code = fs.readFileSync(path, 'utf8');

// 1. Add tableSubId state near expandedSubId
if (!code.includes('const [tableSubId, setTableSubId]')) {
  code = code.replace(
    "const [expandedSubId, setExpandedSubId] = useState<string | null>(null);",
    "const [expandedSubId, setExpandedSubId] = useState<string | null>(null);\n  const [tableSubId, setTableSubId] = useState<string | null>(null);"
  );
}

// 2. Add coverImage to allProjects
const targetAllProjects = `duration: r.challenge?.durationDisplay || r.challenge?.duration || r.hackathon?.durationDisplay || 'Daily challenge',
        period: isCancelled ? 'Cancelled' : 'Active',`;

if (code.includes(targetAllProjects) && !code.includes('coverImage: r.challenge?.coverImage')) {
  code = code.replace(
    targetAllProjects,
    `duration: r.challenge?.durationDisplay || r.challenge?.duration || r.hackathon?.durationDisplay || 'Daily challenge',
        period: isCancelled ? 'Cancelled' : 'Active',
        coverImage: r.challenge?.coverImage || r.hackathon?.coverImage || null,`
  );
}

// 3. In Overview active challenges, apply coverImage background
const targetOverviewCover = `<div className="gl feat" style={{ marginBottom: '16px' }}>
                            <div className="cov"></div>`;

if (code.includes(targetOverviewCover)) {
  code = code.replace(
    targetOverviewCover,
    `<div key={proj.id} className="gl feat" style={{ marginBottom: '16px' }}>
                            <div
                              className="cov"
                              style={{
                                backgroundImage: \`url(\${proj.coverImage || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80'})\`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                              }}
                            ></div>`
  );
} else {
  // Try matching slightly different whitespace
  const regOverviewCover = /<div key=\{proj\.id\} className="gl feat" style=\{\{ marginBottom: '16px' \}\}>\s*<div className="cov"><\/div>/;
  if (regOverviewCover.test(code)) {
    code = code.replace(
      regOverviewCover,
      `<div key={proj.id} className="gl feat" style={{ marginBottom: '16px' }}>
                            <div
                              className="cov"
                              style={{
                                backgroundImage: \`url(\${proj.coverImage || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80'})\`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                              }}
                            ></div>`
    );
  }
}

// 4. In Overview "Recently published by Admin", show thumbnail
const targetRecentlyPublished = `{challenges.slice(0, 3).map((ch: any) => (
                          <li key={ch.id}>
                            <div>
                              <b style={{ fontWeight: 500 }}>{ch.title}</b>`;

if (code.includes(targetRecentlyPublished)) {
  code = code.replace(
    targetRecentlyPublished,
    `{challenges.slice(0, 3).map((ch: any) => (
                          <li key={ch.id} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                            <div
                              style={{
                                width: '44px',
                                height: '44px',
                                minWidth: '44px',
                                borderRadius: '8px',
                                backgroundImage: \`url(\${ch.coverImage || 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80'})\`,
                                backgroundSize: 'cover',
                                backgroundPosition: 'center',
                                border: '1px solid var(--ln)',
                              }}
                            />
                            <div style={{ flex: 1 }}>
                              <b style={{ fontWeight: 500 }}>{ch.title}</b>`
  );
}

// 5. In activeTab === 'details', style banner with coverImage
const targetDetailsBanner = `<div className="cov ban">
                    <div style={{ position: 'relative', zIndex: 1 }}>`;

if (code.includes(targetDetailsBanner)) {
  code = code.replace(
    targetDetailsBanner,
    `<div
                    className="cov ban"
                    style={activeChallenge.coverImage ? {
                      backgroundImage: \`linear-gradient(180deg, rgba(15,20,28,0.25) 0%, rgba(15,20,28,0.88) 100%), url(\${activeChallenge.coverImage})\`,
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                    } : undefined}
                  >
                    <div style={{ position: 'relative', zIndex: 1 }}>`
  );
}

// 6. Submissions layout: Remove "🎴 Glass Cards, 📋 Table View" buttons and implement glass cards by default with increased height & width, turning into table format on click with close button.
// Find the section starting at {/* View Layout Controls & Glass Cards (Requirement 5) */}
const startIdx = code.indexOf('{/* View Layout Controls & Glass Cards (Requirement 5) */}');
const endIdx = code.indexOf('{/* Submission Workspace (Requirement 6) */}', startIdx) !== -1 
  ? code.indexOf('{/* Submission Workspace (Requirement 6) */}', startIdx)
  : code.indexOf('<div className="sh" style={{ marginTop: \'30px\', display: \'flex\', justifyContent: \'space-between\'', startIdx);

if (startIdx !== -1 && endIdx !== -1) {
  const currentBlock = code.slice(startIdx, endIdx);
  console.log('Found submissions layout block, length:', currentBlock.length);

  const newSubmissionsBlock = `{/* View Layout & Glass Cards / Table View */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{ fontSize: '13.5px', color: 'var(--mut)' }}>
                    {filteredSubmissions.length} project(s) recorded in your portfolio
                  </span>
                  {tableSubId && (
                    <button
                      className="btn s"
                      style={{ background: 'rgba(239, 68, 68, 0.2)', borderColor: '#ef4444', color: '#fca5a5', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}
                      onClick={() => setTableSubId(null)}
                    >
                      ✕ Close Table View (Return to Glass Cards)
                    </button>
                  )}
                </div>

                {tableSubId ? (() => {
                  const activeSub = filteredSubmissions.find((s: any) => s.id === tableSubId) || filteredSubmissions[0];
                  if (!activeSub) return null;
                  const screenshotFiles = (activeSub.files || []).filter((f: any) => f.fileType?.startsWith('image/') || f.fileName?.match(/\\.(png|jpe?g|webp|svg)$/i));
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
                                <span className={\`st \${activeSub.status === 'Evaluated' || activeSub.status === 'Submitted' ? 'g' : (activeSub.status === 'Under evaluation' ? 'live' : '')}\`}>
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
                              <th>Version</th>
                              <th>Status</th>
                              <th>Action</th>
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
                                <td>{sub.version}</td>
                                <td>
                                  <span className={\`st \${sub.status === 'Evaluated' || sub.status === 'Submitted' ? 'g' : (sub.status === 'Under evaluation' ? 'live' : '')}\`}>
                                    {sub.status}
                                  </span>
                                </td>
                                <td>
                                  {sub.id === activeSub.id ? (
                                    <span style={{ color: '#34f5c5', fontSize: '12px', fontWeight: 600 }}>Selected</span>
                                  ) : (
                                    <button
                                      type="button"
                                      className="btn gh s xs"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setTableSubId(sub.id);
                                      }}
                                    >
                                      Inspect
                                    </button>
                                  )}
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
                        const screenshotFiles = (sub.files || []).filter((f: any) => f.fileType?.startsWith('image/') || f.fileName?.match(/\\.(png|jpe?g|webp|svg)$/i));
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
                                  ? \`linear-gradient(rgba(0,0,0,0.15), rgba(0,0,0,0.85)), url(\${cardImg}) center/cover no-repeat\`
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
                                  className={\`st \${sub.status === 'Evaluated' || sub.status === 'Submitted' ? 'g' : (sub.status === 'Under evaluation' ? 'live' : '')}\`}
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
                                <span>{sub.version || 'v1'} · Submitted {sub.modified}</span>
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

                `;

  code = code.slice(0, startIdx) + newSubmissionsBlock + code.slice(endIdx);
  fs.writeFileSync(path, code, 'utf8');
  console.log('Successfully updated participant/page.tsx!');
} else {
  console.error('Could not find start or end index for submissions layout block.');
}
