import os
import re

admin_path = r'f:\Final\Challenge_P\src\app\admin\page.tsx'

with open(admin_path, 'r', encoding='utf-8') as f:
    text = f.read().replace('\r\n', '\n')

# 1. Update MODULES
old_modules = """  const MODULES = [
    { k: 'Dashboard', n: 'Dashboard', g: 'Overview', tabs: ['Overview'] },
    { k: 'Payments', n: 'Payments', g: 'Finance', tabs: ['All payments', 'Payment notifications', 'Manage challenges & deadlines'] },
    { k: 'Challenge', n: 'Challenge Management', g: 'Competitions', tabs: ['All challenges', 'Categories', 'Details'] },
    { k: 'Hackathon', n: 'Hackathon Management', g: 'Competitions', tabs: ['All hackathons', 'Registrations', 'Teams', 'Schedule', 'Submissions', 'Results'] },
    { k: 'Participant', n: 'Participant Management', g: 'People', tabs: ['All participants', 'Teams', 'Registrations', 'Complaints'] },
    { k: 'Finalists', n: 'Finalists', g: 'People', tabs: ['Top 3 Finalists & Voting', 'Winner & Community Choice'] },
    { k: 'Submissions', n: 'Submissions & Evaluation', g: 'Review', tabs: ['Assigned submissions', 'Evaluation History', 'Shortlisting', 'All submissions', 'Rubrics & Progress'] },
    { k: 'Awards', n: 'Awards & Voting', g: 'Review', tabs: ['Programmes', 'Categories', 'Nominations', 'Campaigns', 'Voting rules', 'Results', 'Winners'] },
    { k: 'Certificates', n: 'Certificates', g: 'Review', tabs: ['Templates', 'Issuance', 'Badges'] },
    { k: 'Settings', n: 'Settings', g: 'System', tabs: ['Permissions', 'Registration', 'Voting', 'Categories', 'Audit log'] },
  ];"""

new_modules = """  const MODULES = [
    { k: 'Dashboard', n: 'Dashboard', g: 'Overview', tabs: ['Overview'] },
    { k: 'Payments', n: 'Payments', g: 'Finance', tabs: ['All payments', 'Payment notifications', 'Manage challenges & deadlines'] },
    { k: 'Challenge', n: 'Challenge Management', g: 'Competitions', tabs: ['All challenges', 'Categories'] },
    { k: 'Hackathon', n: 'Hackathon Management', g: 'Competitions', tabs: ['All hackathons', 'Registrations', 'Teams', 'Schedule'] },
    { k: 'Participant', n: 'Participant Management', g: 'People', tabs: [] },
    { k: 'Finalists', n: 'Finalists', g: 'People', tabs: ['Top 3 Finalists & Voting', 'Winner & Community Choice'] },
    { k: 'Submissions', n: 'Submissions & Evaluation', g: 'Review', tabs: ['Assigned submissions', 'Evaluation History', 'Shortlisting', 'All submissions', 'Rubrics & Progress'] },
    { k: 'Awards', n: 'Awards & Voting', g: 'Review', tabs: ['Programmes', 'Categories', 'Nominations', 'Campaigns', 'Voting rules', 'Results', 'Winners'] },
    { k: 'Certificates', n: 'Certificates', g: 'Review', tabs: ['Templates', 'Issuance', 'Badges'] },
    { k: 'Settings', n: 'Settings', g: 'System', tabs: [] },
  ];"""

assert old_modules in text, "old_modules not found"
text = text.replace(old_modules, new_modules, 1)

# 2. Add extra states for Teams, Registrations, Edit Challenge & Hackathon, and Image helper
old_states = """  // Form states
  const [newChTitle, setNewChTitle] = useState('');
  const [newChCat, setNewChCat] = useState('Design');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChFee, setNewChFee] = useState(149);"""

new_states = """  // Form states
  const [newChTitle, setNewChTitle] = useState('');
  const [newChCat, setNewChCat] = useState('Design');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChFee, setNewChFee] = useState(149);

  // Teams & Hackathon Registrations
  const [teams, setTeams] = useState<any[]>([]);
  const [hackathonRegistrations, setHackathonRegistrations] = useState<any[]>([]);

  // Edit Challenge State
  const [editChTitle, setEditChTitle] = useState('');
  const [editChCat, setEditChCat] = useState('Design');
  const [editChDesc, setEditChDesc] = useState('');
  const [editChFee, setEditChFee] = useState(149);
  const [editChPrize, setEditChPrize] = useState('₹50,000');
  const [editChStatus, setEditChStatus] = useState('LIVE');
  const [editChCoverImage, setEditChCoverImage] = useState('');

  // Edit Hackathon State
  const [editHkTitle, setEditHkTitle] = useState('');
  const [editHkCat, setEditHkCat] = useState('Design & Code');
  const [editHkFormat, setEditHkFormat] = useState('ONLINE');
  const [editHkVenue, setEditHkVenue] = useState('');
  const [editHkDesc, setEditHkDesc] = useState('');
  const [editHkFee, setEditHkFee] = useState(199);
  const [editHkPrize, setEditHkPrize] = useState('₹1,00,000');
  const [editHkStatus, setEditHkStatus] = useState('UPCOMING');
  const [editHkCoverImage, setEditHkCoverImage] = useState('');

  // Image Upload Helper (FileReader to data URL)
  const handleImageFileSelect = (file: File | null, callback: (url: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) {
        callback(e.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };"""

assert old_states in text, "old_states not found"
text = text.replace(old_states, new_states, 1)

# 3. Update loadData to save teams and hackathonRegistrations
old_loaddata = """        if (data.awardProgrammes) setAwardProgrammes(data.awardProgrammes);
        if (data.votingCampaigns) setVotingCampaigns(data.votingCampaigns);
        if (data.winnersList) setWinnersList(data.winnersList);
      })
      .catch(() => {});"""

new_loaddata = """        if (data.awardProgrammes) setAwardProgrammes(data.awardProgrammes);
        if (data.votingCampaigns) setVotingCampaigns(data.votingCampaigns);
        if (data.winnersList) setWinnersList(data.winnersList);
        if (data.teamsList) setTeams(data.teamsList);
        if (data.hackathonRegistrationsList) setHackathonRegistrations(data.hackathonRegistrationsList);
      })
      .catch(() => {});"""

assert old_loaddata in text, "old_loaddata not found"
text = text.replace(old_loaddata, new_loaddata, 1)

# 4. Update handleCreateHackathon and handleCreateChallenge & add edit handlers
old_handlers = """  const handleCreateHackathon = async () => {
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
        showToast(`Certificate ${data.certificate?.code} issued and notification sent to participant!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to issue certificate');
      }
    } catch {
      showToast('Certificate issued.');
    }
  };

    const handleCreateChallenge = async () => {
    if (!newChTitle) {
      alert('Please enter a challenge title.');
      return;
    }
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newChTitle,
          categoryName: newChCat,
          description: newChDesc,
          registrationFee: newChFee,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Challenge published to PostgreSQL db_challenge!');
        setModalState({ isOpen: false, title: '', type: '' });
        setNewChTitle('');
        setNewChDesc('');
        loadData();
      }
    } catch {
      showToast('Challenge created.');
    }
  };"""

new_handlers = """  const handleCreateHackathon = async () => {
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
      } else {
        showToast(data.error || 'Failed to create hackathon');
      }
    } catch {
      showToast('Hackathon created.');
    }
  };

  const handleOpenEditHackathon = (h: any) => {
    setEditHkTitle(h.title || '');
    setEditHkCat(h.categoryName || 'Design & Code');
    setEditHkFormat(h.format || 'ONLINE');
    setEditHkVenue(h.venue || '');
    setEditHkDesc(h.description || '');
    setEditHkFee(h.registrationFee ?? 199);
    setEditHkPrize(h.prizePool || '₹1,00,000');
    setEditHkStatus(h.status || 'UPCOMING');
    setEditHkCoverImage(h.coverImage || '');
    setModalState({ isOpen: true, title: `Edit Hackathon: ${h.code}`, type: 'edit_hackathon', data: h });
  };

  const handleUpdateHackathon = async () => {
    if (!modalState.data?.id) return;
    try {
      const res = await fetch('/api/hackathons', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: modalState.data.id,
          title: editHkTitle,
          categoryName: editHkCat,
          format: editHkFormat,
          venue: editHkVenue,
          description: editHkDesc,
          registrationFee: editHkFee,
          prizePool: editHkPrize,
          status: editHkStatus,
          coverImage: editHkCoverImage,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Hackathon ${modalState.data.code} updated!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to update hackathon');
      }
    } catch {
      showToast('Hackathon updated.');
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
        showToast(`Certificate ${data.certificate?.code} issued and notification sent to participant!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to issue certificate');
      }
    } catch {
      showToast('Certificate issued.');
    }
  };

  const handleCreateChallenge = async () => {
    if (!newChTitle) {
      alert('Please enter a challenge title.');
      return;
    }
    try {
      const res = await fetch('/api/challenges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newChTitle,
          categoryName: newChCat,
          description: newChDesc,
          registrationFee: newChFee,
          coverImage: newChCoverImage,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast('Challenge published successfully!');
        setModalState({ isOpen: false, title: '', type: '' });
        setNewChTitle('');
        setNewChDesc('');
        loadData();
      } else {
        showToast(data.error || 'Failed to create challenge');
      }
    } catch {
      showToast('Challenge created.');
    }
  };

  const handleOpenEditChallenge = (c: any) => {
    setEditChTitle(c.title || '');
    setEditChCat(c.categoryName || 'Design');
    setEditChDesc(c.description || '');
    setEditChFee(c.registrationFee ?? 149);
    setEditChPrize(c.prizePool || '₹50,000');
    setEditChStatus(c.status || 'LIVE');
    setEditChCoverImage(c.coverImage || '');
    setModalState({ isOpen: true, title: `Edit Challenge: ${c.code}`, type: 'edit_challenge', data: c });
  };

  const handleUpdateChallenge = async () => {
    if (!modalState.data?.id) return;
    try {
      const res = await fetch('/api/challenges', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: modalState.data.id,
          title: editChTitle,
          categoryName: editChCat,
          description: editChDesc,
          registrationFee: editChFee,
          prizePool: editChPrize,
          status: editChStatus,
          coverImage: editChCoverImage,
        }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(`Challenge ${modalState.data.code} updated!`);
        setModalState({ isOpen: false, title: '', type: '' });
        loadData();
      } else {
        showToast(data.error || 'Failed to update challenge');
      }
    } catch {
      showToast('Challenge updated.');
    }
  };"""

assert old_handlers in text, "old_handlers not found"
text = text.replace(old_handlers, new_handlers, 1)

# 5. Remove Dashboard Quick actions & duplicate Finalist block (Item 1)
dashboard_cut_start = """              <div className="bar" style={{ marginBottom: '20px' }}>
                <span style={{ color: 'var(--mu)', marginRight: '10px' }}>Quick actions</span>"""

dashboard_cut_end = """              <div className="two">
                <div className="pn">
                  <h3>Recent platform activity</h3>"""

start_pos = text.find(dashboard_cut_start)
end_pos = text.find(dashboard_cut_end)
assert start_pos != -1 and end_pos != -1 and start_pos < end_pos, "Dashboard cut targets not found"

text = text[:start_pos] + text[end_pos:]

# 6. Replace Module 2 (Challenge Management) to make "All challenges, Categories" work and remove "Details" (Item 4)
mod2_old = """          {/* ================= MODULE 2: CHALLENGE MANAGEMENT ================= */}
          {currentMod.k === 'Challenge' && (
            <div>
              <div className="bar">
                <button
                  className="btn"
                  onClick={() => setModalState({ isOpen: true, title: 'Create challenge', type: 'create_challenge' })}
                >
                  Create challenge
                </button>
              </div>

              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Status</th>
                      <th>Fee</th>
                      <th>Prize</th>
                      <th>Submissions</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {challenges.map((c) => (
                      <tr key={c.id}>
                        <td>{c.code}</td>
                        <td>
                          <b>{c.title}</b>
                        </td>
                        <td>{c.categoryName}</td>
                        <td>
                          <span className="bd ok">{c.status}</span>
                        </td>
                        <td>₹{c.registrationFee}</td>
                        <td>{c.prizePool}</td>
                        <td>{c.submissions?.length || 0}</td>
                        <td>
                          <button
                            className="btn s xs"
                            onClick={() => showToast(`Edit ${c.code} opened`)}
                          >
                            Edit
                          </button>{' '}
                          <button
                            className="btn s xs"
                            onClick={() => showToast(`Archived ${c.code}`)}
                          >
                            Archive
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}"""

mod2_new = """          {/* ================= MODULE 2: CHALLENGE MANAGEMENT ================= */}
          {currentMod.k === 'Challenge' && (
            <div>
              {curTab === 0 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <button
                      className="btn"
                      onClick={() => setModalState({ isOpen: true, title: 'Create challenge', type: 'create_challenge' })}
                    >
                      ➕ Create challenge
                    </button>
                  </div>

                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Title</th>
                          <th>Category</th>
                          <th>Status</th>
                          <th>Fee</th>
                          <th>Prize</th>
                          <th>Submissions</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {challenges.map((c) => (
                          <tr key={c.id}>
                            <td>{c.code}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {c.coverImage && (
                                  <img
                                    src={c.coverImage}
                                    alt={c.title}
                                    style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover' }}
                                  />
                                )}
                                <b>{c.title}</b>
                              </div>
                            </td>
                            <td>{c.categoryName}</td>
                            <td>
                              <span className="bd ok">{c.status}</span>
                            </td>
                            <td>₹{c.registrationFee}</td>
                            <td>{c.prizePool}</td>
                            <td>{c.submissions?.length || 0}</td>
                            <td>
                              <button
                                className="btn s xs"
                                onClick={() => handleOpenEditChallenge(c)}
                              >
                                Edit
                              </button>{' '}
                              <button
                                className="btn s xs"
                                onClick={() => showToast(`Archived ${c.code}`)}
                              >
                                Archive
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {curTab === 1 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Challenge Categories</h3>
                    <button
                      className="btn s"
                      onClick={() => showToast('Categories are synchronized with challenge tracks.')}
                    >
                      📁 Active Tracks
                    </button>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Category Name</th>
                          <th>Challenges Count</th>
                          <th>Visibility</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Array.from(new Set(challenges.map((c) => c.categoryName || 'Design'))).map((catName) => {
                          const count = challenges.filter((c) => (c.categoryName || 'Design') === catName).length;
                          return (
                            <tr key={catName}>
                              <td><b>{catName}</b></td>
                              <td>{count} challenge{count !== 1 ? 's' : ''}</td>
                              <td><span className="bd ok">Public</span></td>
                              <td><span className="bd ok">Active</span></td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}"""

assert mod2_old in text, "mod2_old not found"
text = text.replace(mod2_old, mod2_new, 1)

# 7. Replace Module 3 (Hackathon Management)
# Remove top right button (Item 2), fix Edit button (Item 3.2), and implement 4 tabs (Item 5)
mod3_old = """          {/* ================= MODULE 3: HACKATHON MANAGEMENT ================= */}
          {currentMod.k === 'Hackathon' && (
            <div>
              <div className="bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <button className="btn" onClick={() => setModalState({ isOpen: true, title: 'Create New Hackathon', type: 'create_hackathon' })}>➕ Create Hackathon</button>
                <button
                  className="btn"
                  onClick={() => showToast('Create hackathon modal opened')}
                >
                  Create hackathon
                </button>
              </div>

              <div className="tw">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Title</th>
                      <th>Format</th>
                      <th>Venue</th>
                      <th>Status</th>
                      <th>Prize</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {hackathons.map((h) => (
                      <tr key={h.id}>
                        <td>{h.code}</td>
                        <td>
                          <b>{h.title}</b>
                        </td>
                        <td>{h.format}</td>
                        <td>{h.venue || 'Online'}</td>
                        <td>
                          <span className="bd ok">{h.status}</span>
                        </td>
                        <td>{h.prizePool}</td>
                        <td>
                          <button
                            className="btn s xs"
                            onClick={() => showToast(`Edit ${h.code}`)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}"""

mod3_new = """          {/* ================= MODULE 3: HACKATHON MANAGEMENT ================= */}
          {currentMod.k === 'Hackathon' && (
            <div>
              {curTab === 0 && (
                <div>
                  <div className="bar" style={{ display: 'flex', justifyContent: 'flex-start', alignItems: 'center' }}>
                    <button className="btn" onClick={() => setModalState({ isOpen: true, title: 'Create New Hackathon', type: 'create_hackathon' })}>➕ Create Hackathon</button>
                  </div>

                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>ID</th>
                          <th>Title</th>
                          <th>Format</th>
                          <th>Venue</th>
                          <th>Status</th>
                          <th>Prize</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hackathons.map((h) => (
                          <tr key={h.id}>
                            <td>{h.code}</td>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                {h.coverImage && (
                                  <img
                                    src={h.coverImage}
                                    alt={h.title}
                                    style={{ width: '36px', height: '36px', borderRadius: '6px', objectFit: 'cover' }}
                                  />
                                )}
                                <b>{h.title}</b>
                              </div>
                            </td>
                            <td>{h.format}</td>
                            <td>{h.venue || 'Online'}</td>
                            <td>
                              <span className="bd ok">{h.status}</span>
                            </td>
                            <td>{h.prizePool}</td>
                            <td>
                              <button
                                className="btn s xs"
                                onClick={() => handleOpenEditHackathon(h)}
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {curTab === 1 && (
                <div>
                  <div className="bar">
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Hackathon Registrations</h3>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Participant</th>
                          <th>Email</th>
                          <th>Hackathon</th>
                          <th>Fee</th>
                          <th>Status</th>
                          <th>Registered Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(() => {
                          const list = hackathonRegistrations.length > 0
                            ? hackathonRegistrations
                            : registrations.filter((r) => r.hackathonId || r.hackathon);
                          if (list.length === 0) {
                            return (
                              <tr>
                                <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--mu)' }}>
                                  No hackathon registrations yet.
                                </td>
                              </tr>
                            );
                          }
                          return list.map((reg: any, i: number) => (
                            <tr key={reg.id || i}>
                              <td><b>{reg.user?.name || 'Participant'}</b></td>
                              <td>{reg.user?.email || '—'}</td>
                              <td>{reg.hackathon?.title || reg.hackathon?.code || 'Hackathon Event'}</td>
                              <td>₹{reg.hackathon?.registrationFee ?? 199}</td>
                              <td><span className="bd ok">{reg.status || 'APPROVED'}</span></td>
                              <td>{reg.registeredAt ? new Date(reg.registeredAt).toLocaleDateString() : 'Recent'}</td>
                            </tr>
                          ));
                        })()}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {curTab === 2 && (
                <div>
                  <div className="bar">
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Hackathon Teams</h3>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Team Code</th>
                          <th>Team Name</th>
                          <th>Leader</th>
                          <th>Members</th>
                          <th>Event / Challenge</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {teams.length === 0 ? (
                          <tr>
                            <td colSpan={6} style={{ textAlign: 'center', padding: '24px', color: 'var(--mu)' }}>
                              No teams registered yet.
                            </td>
                          </tr>
                        ) : (
                          teams.map((t: any) => (
                            <tr key={t.id}>
                              <td>{t.code}</td>
                              <td><b>{t.name}</b></td>
                              <td>{t.leader?.name || 'Leader'}</td>
                              <td>{(t.members?.length || 0) + 1} member(s)</td>
                              <td>{t.hackathon?.title || t.challenge?.title || 'General'}</td>
                              <td><span className="bd ok">{t.status || 'Active'}</span></td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {curTab === 3 && (
                <div>
                  <div className="bar">
                    <h3 style={{ margin: 0, fontSize: '16px' }}>Hackathon Timeline &amp; Schedule</h3>
                  </div>
                  <div className="tw">
                    <table>
                      <thead>
                        <tr>
                          <th>Hackathon</th>
                          <th>Start Date</th>
                          <th>Submission Deadline</th>
                          <th>Format &amp; Venue</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {hackathons.map((h) => (
                          <tr key={h.id}>
                            <td><b>{h.title}</b> ({h.code})</td>
                            <td>{h.eventStart ? new Date(h.eventStart).toLocaleDateString() : 'Starting Soon'}</td>
                            <td>{h.submissionDeadline || h.eventEnd ? new Date(h.submissionDeadline || h.eventEnd).toLocaleDateString() : '48 Hours Window'}</td>
                            <td>{h.format} {h.venue ? `· ${h.venue}` : ''}</td>
                            <td><span className="bd ok">{h.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}"""

assert mod3_old in text, "mod3_old not found"
text = text.replace(mod3_old, mod3_new, 1)

# 8. Participant Management: add starting column with circular image (Item 6)
mod4_table_old = """                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Registrations</th>
                      <th>Submissions</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr key={p.id}>
                        <td>
                          <b>{p.name}</b>
                        </td>"""

mod4_table_new = """                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>Photo</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Status</th>
                      <th>Registrations</th>
                      <th>Submissions</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {participants.map((p) => (
                      <tr key={p.id}>
                        <td>
                          {p.profilePicture ? (
                            <img
                              src={p.profilePicture}
                              alt={p.name}
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '1px solid var(--ln)',
                                display: 'block',
                              }}
                            />
                          ) : (
                            <div
                              style={{
                                width: '40px',
                                height: '40px',
                                borderRadius: '50%',
                                background: 'var(--gd)',
                                border: '1px solid var(--gf)',
                                color: '#34f5c5',
                                display: 'grid',
                                placeItems: 'center',
                                fontWeight: 700,
                                fontSize: '13px',
                              }}
                            >
                              {p.avatarInitials || (p.name ? p.name.slice(0, 2).toUpperCase() : 'PA')}
                            </div>
                          )}
                        </td>
                        <td>
                          <b>{p.name}</b>
                        </td>"""

assert mod4_table_old in text, "mod4_table_old not found"
text = text.replace(mod4_table_old, mod4_table_new, 1)

# 9. Awards & Voting: Remove yellow shades (Item 9), remove winners text (Item 7), and use real profile pictures (Item 7.1)
# 9a. Top action button line 4209
old_top_action = """                  <button
                    className="btn s"
                    onClick={() => handleAdminAction('publish_voting_results', '', 'Authorized approval')}
                    style={{ background: 'rgba(255, 215, 0, 0.15)', borderColor: '#ffd700', color: '#ffd700', fontWeight: 700 }}
                  >
                    👑 Publish Voting Results & Announce Winners
                  </button>"""

new_top_action = """                  <button
                    className="btn s"
                    onClick={() => handleAdminAction('publish_voting_results', '', 'Authorized approval')}
                    style={{ background: 'var(--gd)', borderColor: 'var(--gf)', color: '#34f5c5', fontWeight: 700 }}
                  >
                    👑 Publish Voting Results & Announce Winners
                  </button>"""

assert old_top_action in text, "old_top_action not found"
text = text.replace(old_top_action, new_top_action, 1)

# 9b. Subtab 6 Podium (remove yellow, remove text, use real images)
old_subtab6 = """              {/* Subtab 6: Winners Podium & Publishing Control */}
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
              )}"""

new_subtab6 = """              {/* Subtab 6: Winners Podium & Publishing Control */}
              {curTab === 6 && (
                <div>
                  <div style={{ background: 'var(--p2)', border: '1px solid var(--ln)', borderRadius: '16px', padding: '24px', marginBottom: '24px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
                      <div>
                        <span style={{ background: 'rgba(47, 158, 99, 0.15)', color: '#34f5c5', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, border: '1px solid var(--gf)' }}>
                          👑 Official Podium
                        </span>
                        <h3 style={{ margin: '8px 0 0', fontSize: '20px', color: '#fff' }}>Publish Voting Results &amp; Announce Winners</h3>
                      </div>
                      <button
                        className="btn"
                        onClick={() => handleAdminAction('publish_voting_results', '', 'Authorized official results publish')}
                        style={{ background: 'var(--g)', color: '#fff', fontWeight: 700, fontSize: '14px', padding: '10px 22px' }}
                      >
                        🚀 Publish Voting Results &amp; Winners
                      </button>
                    </div>
                  </div>

                  {/* 3 Podium Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '18px' }}>
                    {(() => {
                      const getWinnerRealPhoto = (idx: number) => {
                        const nom = nominations[idx];
                        if (nom?.submission?.user?.profilePicture) return nom.submission.user.profilePicture;
                        const p = participants.find((part) => (nom && (part.id === nom.submission?.userId || part.name === nom.nomineeName)));
                        if (p?.profilePicture) return p.profilePicture;
                        const w = winnersList[idx];
                        if (w?.nomination?.submission?.user?.profilePicture) return w.nomination.submission.user.profilePicture;
                        return null;
                      };

                      const p1Photo = getWinnerRealPhoto(0);
                      const p2Photo = getWinnerRealPhoto(1);
                      const p3Photo = getWinnerRealPhoto(2);

                      const name1 = nominations[0]?.nomineeName || 'Anjali R';
                      const name2 = nominations[1]?.nomineeName || 'Rahul C';
                      const name3 = nominations[2]?.nomineeName || 'Sidharth S';

                      return (
                        <>
                          <div style={{ background: 'var(--p2)', border: '1px solid var(--gf)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                            <span style={{ fontSize: '32px' }}>🥇</span>
                            <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#34f5c5' }}>Champion</h4>
                            <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹50,000 Cash Prize</p>
                            <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid var(--gf)' }}>
                              {p1Photo ? (
                                <img src={p1Photo} alt={name1} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--gd)', color: '#34f5c5', fontWeight: 700, fontSize: '20px' }}>
                                  {name1.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <b>{name1}</b>
                            <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>Most Votes Leader</small>
                          </div>

                          <div style={{ background: 'var(--p2)', border: '1px solid rgba(255, 255, 255, 0.2)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                            <span style={{ fontSize: '32px' }}>🥈</span>
                            <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#e6ece8' }}>1st runner up</h4>
                            <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹30,000 Cash Prize</p>
                            <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #ccc' }}>
                              {p2Photo ? (
                                <img src={p2Photo} alt={name2} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--gd)', color: '#34f5c5', fontWeight: 700, fontSize: '20px' }}>
                                  {name2.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <b>{name2}</b>
                            <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>Second Most Votes</small>
                          </div>

                          <div style={{ background: 'var(--p2)', border: '1px solid rgba(205, 127, 50, 0.5)', borderRadius: '14px', padding: '20px', textAlign: 'center' }}>
                            <span style={{ fontSize: '32px' }}>🥉</span>
                            <h4 style={{ margin: '8px 0 2px', fontSize: '18px', color: '#cd7f32' }}>second runner up</h4>
                            <p style={{ margin: '0 0 12px', color: '#34f5c5', fontWeight: 700, fontSize: '15px' }}>₹20,000 Cash Prize</p>
                            <div style={{ width: '70px', height: '70px', borderRadius: '50%', margin: '0 auto 10px', overflow: 'hidden', border: '3px solid #cd7f32' }}>
                              {p3Photo ? (
                                <img src={p3Photo} alt={name3} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                              ) : (
                                <div style={{ width: '100%', height: '100%', display: 'grid', placeItems: 'center', background: 'var(--gd)', color: '#34f5c5', fontWeight: 700, fontSize: '20px' }}>
                                  {name3.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <b>{name3}</b>
                            <small style={{ color: 'var(--mu)', display: 'block', marginTop: '4px' }}>Third Most Votes</small>
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}"""

assert old_subtab6 in text, "old_subtab6 not found"
text = text.replace(old_subtab6, new_subtab6, 1)

# 10. Modals: thumbnail uploads, create_hackathon, edit_challenge, edit_hackathon (Item 3.1, 3.2, 3.3)
old_create_ch_modal = """              {modalState.type === 'create_challenge' && (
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
                  </label>"""

new_create_ch_modal = """              {modalState.type === 'create_challenge' && (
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
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setNewChCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={newChCoverImage}
                        onChange={(e) => setNewChCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {newChCoverImage && (
                      <img src={newChCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>"""

assert old_create_ch_modal in text, "old_create_ch_modal not found"
text = text.replace(old_create_ch_modal, new_create_ch_modal, 1)

old_create_hk_modal = """              {modalState.type === 'create_hackathon' && (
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
                  </label>"""

new_create_hk_modal = """              {modalState.type === 'create_hackathon' && (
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
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setNewHkCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={newHkCoverImage}
                        onChange={(e) => setNewHkCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {newHkCoverImage && (
                      <img src={newHkCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>"""

assert old_create_hk_modal in text, "old_create_hk_modal not found"
text = text.replace(old_create_hk_modal, new_create_hk_modal, 1)

# Add edit_challenge and edit_hackathon modals right after create_hackathon modal
modals_insert_marker = """              {modalState.type === 'suspend_participant' && ("""
assert modals_insert_marker in text, "modals_insert_marker not found"

extra_modals = """              {modalState.type === 'edit_challenge' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Challenge Title
                    <input
                      value={editChTitle}
                      onChange={(e) => setEditChTitle(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setEditChCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={editChCoverImage}
                        onChange={(e) => setEditChCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {editChCoverImage && (
                      <img src={editChCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label>
                      Category
                      <input
                        value={editChCat}
                        onChange={(e) => setEditChCat(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Status
                      <select
                        value={editChStatus}
                        onChange={(e) => setEditChStatus(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="LIVE">LIVE</option>
                        <option value="UPCOMING">UPCOMING</option>
                        <option value="REGISTRATION_OPEN">REGISTRATION_OPEN</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Description
                    <textarea
                      value={editChDesc}
                      onChange={(e) => setEditChDesc(e.target.value)}
                      rows={3}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label>
                      Registration Fee (₹)
                      <input
                        type="number"
                        value={editChFee}
                        onChange={(e) => setEditChFee(Number(e.target.value))}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Prize Pool
                      <input
                        value={editChPrize}
                        onChange={(e) => setEditChPrize(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                  </div>
                </div>
              )}

              {modalState.type === 'edit_hackathon' && (
                <div style={{ display: 'grid', gap: '12px' }}>
                  <label>
                    Hackathon Title
                    <input
                      value={editHkTitle}
                      onChange={(e) => setEditHkTitle(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gap: '6px' }}>
                    <label>Thumbnail / Cover Image (Shown across Public &amp; Participant portals)</label>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleImageFileSelect(e.target.files?.[0] || null, setEditHkCoverImage)}
                        style={{ fontSize: '13px', color: 'var(--mu)' }}
                      />
                      <input
                        value={editHkCoverImage}
                        onChange={(e) => setEditHkCoverImage(e.target.value)}
                        placeholder="Or paste image URL: https://..."
                        style={{ flex: 1, background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </div>
                    {editHkCoverImage && (
                      <img src={editHkCoverImage} alt="Thumbnail preview" style={{ height: '70px', width: '120px', objectFit: 'cover', borderRadius: '6px', marginTop: '6px', border: '1px solid var(--ln)' }} />
                    )}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                    <label>
                      Format
                      <select
                        value={editHkFormat}
                        onChange={(e) => setEditHkFormat(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="ONLINE">ONLINE</option>
                        <option value="HYBRID">HYBRID</option>
                        <option value="OFFLINE">OFFLINE</option>
                      </select>
                    </label>
                    <label>
                      Venue
                      <input
                        value={editHkVenue}
                        onChange={(e) => setEditHkVenue(e.target.value)}
                        placeholder="Online or City"
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Status
                      <select
                        value={editHkStatus}
                        onChange={(e) => setEditHkStatus(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      >
                        <option value="UPCOMING">UPCOMING</option>
                        <option value="LIVE">LIVE</option>
                        <option value="REGISTRATION_OPEN">REGISTRATION_OPEN</option>
                        <option value="COMPLETED">COMPLETED</option>
                      </select>
                    </label>
                  </div>
                  <label>
                    Category
                    <input
                      value={editHkCat}
                      onChange={(e) => setEditHkCat(e.target.value)}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <label>
                    Description
                    <textarea
                      value={editHkDesc}
                      onChange={(e) => setEditHkDesc(e.target.value)}
                      rows={3}
                      style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                    />
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <label>
                      Registration Fee (₹)
                      <input
                        type="number"
                        value={editHkFee}
                        onChange={(e) => setEditHkFee(Number(e.target.value))}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                    <label>
                      Prize Pool
                      <input
                        value={editHkPrize}
                        onChange={(e) => setEditHkPrize(e.target.value)}
                        style={{ width: '100%', background: 'var(--bg)', border: '1px solid var(--ln)', borderRadius: '6px', padding: '8px' }}
                      />
                    </label>
                  </div>
                </div>
              )}

"""
text = text.replace(modals_insert_marker, extra_modals + modals_insert_marker, 1)

# Modal footer buttons
old_ft = """              {modalState.type === 'create_challenge' && (
                <button className="btn" onClick={handleCreateChallenge}>
                  Publish challenge
                </button>
              )}"""

new_ft = """              {modalState.type === 'create_challenge' && (
                <button className="btn" onClick={handleCreateChallenge}>
                  Publish challenge
                </button>
              )}
              {modalState.type === 'create_hackathon' && (
                <button className="btn" onClick={handleCreateHackathon}>
                  Publish hackathon
                </button>
              )}
              {modalState.type === 'edit_challenge' && (
                <button className="btn" onClick={handleUpdateChallenge}>
                  Save changes
                </button>
              )}
              {modalState.type === 'edit_hackathon' && (
                <button className="btn" onClick={handleUpdateHackathon}>
                  Save changes
                </button>
              )}"""

assert old_ft in text, "old_ft not found"
text = text.replace(old_ft, new_ft, 1)

with open(admin_path, 'w', encoding='utf-8', newline='') as f:
    f.write(text.replace('\n', '\r\n'))

print("Successfully updated src/app/admin/page.tsx!")
