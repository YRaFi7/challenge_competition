with open(r'f:\Final\Challenge_P\src\app\admin\page.tsx', 'r', encoding='utf-8') as f:
    text = f.read().replace('\r\n', '\n')

def check_target(name, s):
    found = s in text
    print(f"[{'OK' if found else 'FAIL'}] {name}")
    if not found:
        print("Snippet preview:", repr(s[:60]))

# 1. State targets
s1 = """  // Form states
  const [newChTitle, setNewChTitle] = useState('');
  const [newChCat, setNewChCat] = useState('Design');
  const [newChDesc, setNewChDesc] = useState('');
  const [newChFee, setNewChFee] = useState(149);"""
check_target("Form states", s1)

# 2. loadData targets
s2 = """        if (data.awardProgrammes) setAwardProgrammes(data.awardProgrammes);
        if (data.votingCampaigns) setVotingCampaigns(data.votingCampaigns);
        if (data.winnersList) setWinnersList(data.winnersList);
      })
      .catch(() => {});"""
check_target("loadData", s2)

# 3. Create hackathon handler
s3 = """  const handleCreateHackathon = async () => {"""
check_target("handleCreateHackathon", s3)

# 4. Quick actions & Finalist on dashboard
s4_start = """              <div className="bar" style={{ marginBottom: '20px' }}>
                <span style={{ color: 'var(--mu)', marginRight: '10px' }}>Quick actions</span>"""
check_target("Quick actions start", s4_start)

s4_end = """              <div className="two">
                <div className="pn">
                  <h3>Recent platform activity</h3>"""
check_target("Recent platform activity", s4_end)

# 5. Challenge Management (Module 2)
s5_start = """          {/* ================= MODULE 2: CHALLENGE MANAGEMENT ================= */}
          {currentMod.k === 'Challenge' && ("""
check_target("Module 2 start", s5_start)

# 6. Hackathon Management (Module 3)
s6_start = """          {/* ================= MODULE 3: HACKATHON MANAGEMENT ================= */}
          {currentMod.k === 'Hackathon' && ("""
check_target("Module 3 start", s6_start)

# 7. Participant Management (Module 4)
s7_start = """          {/* ================= MODULE 4: PARTICIPANT MANAGEMENT ================= */}
          {currentMod.k === 'Participant' && ("""
check_target("Module 4 start", s7_start)

# 8. Awards & Voting yellow shades and text
s8_btn = """                  <button
                    className="btn s"
                    onClick={() => handleAdminAction('publish_voting_results', '', 'Authorized approval')}
                    style={{ background: 'rgba(255, 215, 0, 0.15)', borderColor: '#ffd700', color: '#ffd700', fontWeight: 700 }}
                  >
                    👑 Publish Voting Results & Announce Winners
                  </button>"""
check_target("Awards line 4209 button", s8_btn)

s8_text = """                          Clicking publish officially announces the Champion, 1st runner up, and second runner up along with their cash prizes and profile photos in circle format across both the Public portal and Participant portal."""
check_target("Winners text", s8_text)

# 9. Modals
s9_ch = """              {modalState.type === 'create_challenge' && ("""
check_target("Modal create_challenge", s9_ch)

s9_hk = """              {modalState.type === 'create_hackathon' && ("""
check_target("Modal create_hackathon", s9_hk)

s9_ft = """              {modalState.type === 'create_challenge' && (
                <button className="btn" onClick={handleCreateChallenge}>
                  Publish challenge
                </button>
              )}"""
check_target("Modal footer create_challenge", s9_ft)
