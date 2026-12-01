import re

with open(r'f:\Final\Challenge_P\src\app\admin\page.tsx', 'r', encoding='utf-8') as f:
    text = f.read()

# Normalize line endings to \n for consistent matching
crlf = '\r\n' in text
text = text.replace('\r\n', '\n')

print("Loaded text, lines:", len(text.split('\n')))

# Check MODULES
modules_target = """  const MODULES = [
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

print("MODULES in text?", modules_target in text)
