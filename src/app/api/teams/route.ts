import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';

const defaultParticipantAvatars: Record<string, string> = {
  'meera@mail.com': 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&auto=format&fit=crop&q=80',
  'rahul@mail.com': 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=500&auto=format&fit=crop&q=80',
  'sana@mail.com': 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&auto=format&fit=crop&q=80',
  'maya@mail.com': 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&auto=format&fit=crop&q=80',
  'dkim@mail.com': 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=500&auto=format&fit=crop&q=80',
  'lena.f@mail.com': 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=500&auto=format&fit=crop&q=80',
  'omar@mail.com': 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=500&auto=format&fit=crop&q=80',
  'ivy@mail.com': 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&auto=format&fit=crop&q=80',
};

export async function GET(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action');

    // Return participants list for teammate invitation
    if (action === 'participants') {
      const participants = await prisma.user.findMany({
        where: {
          role: 'PARTICIPANT',
          id: { not: user.id },
          accountStatus: 'ACTIVE',
        },
        select: {
          id: true,
          name: true,
          email: true,
          location: true,
          qualification: true,
          profilePicture: true,
          avatarInitials: true,
          bio: true,
          participantProfile: {
            select: {
              education: true,
              experience: true,
              skills: true,
            },
          },
          submissions: {
            where: { status: { not: 'DRAFT' } },
            select: {
              id: true,
              code: true,
              title: true,
              status: true,
              challenge: {
                select: {
                  id: true,
                  title: true,
                  code: true,
                },
              },
              hackathon: {
                select: {
                  id: true,
                  title: true,
                  code: true,
                },
              },
            },
          },
        },
        orderBy: { name: 'asc' },
      });

      const enhancedParticipants = participants.map((p, idx) => {
        const fallbackAv =
          defaultParticipantAvatars[p.email.toLowerCase()] ||
          `https://images.unsplash.com/photo-${1530000000000 + (idx % 10) * 1000000}?w=500&auto=format&fit=crop&q=80`;
        return {
          ...p,
          profilePicture: p.profilePicture || fallbackAv,
        };
      });

      return NextResponse.json({ participants: enhancedParticipants });
    }

    const isAdmin = user.role === 'SUPER_ADMIN' || user.role === 'ADMIN';

    const teams = await prisma.team.findMany({
      where: isAdmin
        ? {}
        : {
            OR: [
              { leaderId: user.id },
              { members: { some: { userId: user.id } } },
            ],
          },
      include: {
        leader: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true, qualification: true } },
          },
        },
        invitations: true,
        challenge: true,
        hackathon: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    // Also fetch pending invitations received by the current user
    const receivedInvitations = await prisma.teamInvitation.findMany({
      where: {
        email: { equals: user.email, mode: 'insensitive' },
        status: 'Pending',
      },
      include: {
        team: {
          include: {
            leader: { select: { id: true, name: true, email: true, avatarInitials: true, profilePicture: true } },
            challenge: { select: { id: true, title: true, code: true } },
            hackathon: { select: { id: true, title: true, code: true } },
            members: {
              include: {
                user: { select: { id: true, name: true, avatarInitials: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Collect all invite emails to batch fetch invited user profiles
    const inviteEmails = Array.from(
      new Set(teams.flatMap((t) => t.invitations.map((i) => i.email.toLowerCase())))
    );
    const invitedUsers = inviteEmails.length > 0 ? await prisma.user.findMany({
      where: {
        email: { in: inviteEmails, mode: 'insensitive' },
      },
      select: {
        id: true,
        name: true,
        email: true,
        avatarInitials: true,
        profilePicture: true,
      },
    }) : [];

    const userMap = new Map(invitedUsers.map((u) => [u.email.toLowerCase(), u]));

    const enhancedTeams = teams.map((t) => ({
      ...t,
      invitations: t.invitations.map((inv) => {
        const u = userMap.get(inv.email.toLowerCase());
        const pic = u?.profilePicture || defaultParticipantAvatars[inv.email.toLowerCase()] || null;
        return {
          ...inv,
          inviteeName: u?.name || inv.email.split('@')[0],
          inviteeProfilePicture: pic,
          inviteeAvatarInitials: u?.avatarInitials || (u?.name ? u.name.slice(0, 2).toUpperCase() : inv.email.slice(0, 2).toUpperCase()),
          user: u || null,
        };
      }),
    }));

    return NextResponse.json({ teams: enhancedTeams, receivedInvitations });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const { action, name, description, teamId, inviteEmail, inviteUserId, invitationId, decision, challengeId } = body;

    // Create team
    if (action === 'create') {
      const count = await prisma.team.count();
      const code = `T-${320 + count + 1}`;

      const team = await prisma.team.create({
        data: {
          code,
          name: name || `Team ${user.name.split(' ')[0]}`,
          description: description || 'Group project team formed for platform challenges.',
          leaderId: user.id,
          challengeId: challengeId || null,
          members: {
            create: [
              { userId: user.id, role: 'Leader' },
            ],
          },
        },
        include: {
          members: true,
        },
      });

      return NextResponse.json({ success: true, team });
    }

    // Invite member
    if (action === 'invite') {
      let targetEmail = inviteEmail?.trim().toLowerCase();

      if (!targetEmail && inviteUserId) {
        const targetUser = await prisma.user.findUnique({ where: { id: inviteUserId } });
        if (targetUser) targetEmail = targetUser.email.toLowerCase();
      }

      if (!teamId || !targetEmail) {
        return NextResponse.json({ error: 'teamId and inviteEmail/inviteUserId are required.' }, { status: 400 });
      }

      const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: { members: true },
      });
      if (!team) return NextResponse.json({ error: 'Team not found' }, { status: 404 });
      if (team.leaderId !== user.id) {
        return NextResponse.json({ error: 'Only team leader can invite members' }, { status: 403 });
      }
      if (team.members.length >= 4) {
        return NextResponse.json({ error: 'Teammates limit reached. Maximum 4 members allowed in a team.', limitReached: true }, { status: 400 });
      }

      // Check if user is already a member
      const existingUser = await prisma.user.findUnique({ where: { email: targetEmail } });
      if (existingUser && team.members.some((m) => m.userId === existingUser.id)) {
        return NextResponse.json({ error: 'This participant is already an active member of the team.' }, { status: 400 });
      }

      // Check if invitation is already pending
      const existingInvite = await prisma.teamInvitation.findFirst({
        where: {
          teamId,
          email: { equals: targetEmail, mode: 'insensitive' },
          status: 'Pending',
        },
      });
      if (existingInvite) {
        return NextResponse.json({ error: 'An invitation is already pending for this participant.' }, { status: 400 });
      }

      const invitation = await prisma.teamInvitation.create({
        data: {
          teamId,
          email: targetEmail,
          status: 'Pending',
        },
      });

      // Send notification to invited user if registered on platform
      if (existingUser) {
        await prisma.notification.create({
          data: {
            userId: existingUser.id,
            title: `Team invitation: ${team.name}`,
            message: `${user.name} invited you to join ${team.name} for Group Projects.`,
            type: 'Teams',
            link: `invitation:${invitation.id}`,
          },
        });
      }

      const enhancedInvitation = {
        ...invitation,
        inviteeName: existingUser?.name || targetEmail.split('@')[0],
        inviteeProfilePicture: existingUser?.profilePicture || defaultParticipantAvatars[targetEmail] || null,
        inviteeAvatarInitials: existingUser?.avatarInitials || (existingUser?.name ? existingUser.name.slice(0, 2).toUpperCase() : targetEmail.slice(0, 2).toUpperCase()),
        user: existingUser || null,
      };

      return NextResponse.json({ success: true, invitation: enhancedInvitation, message: `Invitation sent to ${targetEmail}` });
    }

    // Check invitation status
    if (action === 'check_invite') {
      if (!invitationId) return NextResponse.json({ error: 'invitationId required' }, { status: 400 });
      const invitation = await prisma.teamInvitation.findUnique({
        where: { id: invitationId },
        include: {
          team: {
            include: {
              members: true,
              leader: { select: { id: true, name: true, email: true } },
            },
          },
        },
      });
      if (!invitation || invitation.status === 'Cancelled' || (invitation.status === 'Pending' && invitation.team.members.length >= 4)) {
        return NextResponse.json({ valid: false, expired: true, message: 'Invitation expired' });
      }
      return NextResponse.json({ valid: true, invitation });
    }

    // Respond to invitation (Accept or Reject)
    if (action === 'respond_invite') {
      if (!invitationId || !decision || !['accept', 'reject'].includes(decision)) {
        return NextResponse.json({ error: 'invitationId and valid decision (accept/reject) required.' }, { status: 400 });
      }

      const invitation = await prisma.teamInvitation.findUnique({
        where: { id: invitationId },
        include: {
          team: {
            include: {
              members: true,
              leader: true,
            },
          },
        },
      });

      if (!invitation || invitation.status === 'Cancelled') {
        return NextResponse.json({ error: 'Invitation expired', expired: true }, { status: 400 });
      }

      // Verify that the logged-in user is the recipient of the invitation
      if (invitation.email.toLowerCase() !== user.email.toLowerCase()) {
        return NextResponse.json({ error: 'This invitation was addressed to another email account.' }, { status: 403 });
      }

      if (decision === 'accept') {
        if (invitation.team.members.length >= 4) {
          return NextResponse.json({ error: 'Invitation expired', expired: true, teamFull: true }, { status: 400 });
        }

        // Add member if not already added
        const isAlreadyMember = invitation.team.members.some((m) => m.userId === user.id);
        if (!isAlreadyMember) {
          await prisma.teamMember.create({
            data: {
              teamId: invitation.teamId,
              userId: user.id,
              role: 'Member',
            },
          });
        }

        // Update invitation status
        await prisma.teamInvitation.update({
          where: { id: invitationId },
          data: { status: 'Accepted' },
        });

        // Notify team leader (Requirement 1.1: request accepted)
        await prisma.notification.create({
          data: {
            userId: invitation.team.leaderId,
            title: 'Request accepted',
            message: `${user.name} accepted your team invitation to join ${invitation.team.name}!`,
            type: 'Teams',
            link: '#teams',
          },
        });

        // Notify accepting user
        await prisma.notification.create({
          data: {
            userId: user.id,
            title: 'Joined Team',
            message: `You are now a member of ${invitation.team.name}. You can participate in Group Projects together!`,
            type: 'Teams',
            link: '#teams',
          },
        });

        return NextResponse.json({
          success: true,
          decision: 'accept',
          message: `You have successfully joined ${invitation.team.name}! You can now collaborate on Group Projects.`,
        });
      }

      if (decision === 'reject') {
        // Update invitation status
        await prisma.teamInvitation.update({
          where: { id: invitationId },
          data: { status: 'Rejected' },
        });

        // Notify team leader (Requirement 1.2: request rejected)
        await prisma.notification.create({
          data: {
            userId: invitation.team.leaderId,
            title: 'Request rejected',
            message: `${user.name} rejected your team invitation to join ${invitation.team.name}.`,
            type: 'Teams',
            link: '#teams',
          },
        });

        return NextResponse.json({
          success: true,
          decision: 'reject',
          message: `Invitation to join ${invitation.team.name} has been declined.`,
        });
      }
    }

    // Cancel invite (Requirement 5)
    if (action === 'cancel_invite') {
      if (!invitationId) return NextResponse.json({ error: 'invitationId required' }, { status: 400 });
      await prisma.teamInvitation.update({
        where: { id: invitationId },
        data: { status: 'Cancelled' },
      });
      return NextResponse.json({ success: true, message: 'Invitation cancelled.' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
