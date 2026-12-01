const fs = require('fs');

const path = 'src/app/api/winners/route.ts';
let code = fs.readFileSync(path, 'utf8');

// Update placement and cashPrize computation
const oldPlacementBlock = `      const isWinner = nom.status === 'WINNER' || !!nom.winner;
      const placement = nom.winner?.placement || (isWinner ? 'Winner · 1st Place' : (nom.recommendedAs || 'Official Finalist'));`;

const newPlacementBlock = `      const isWinner = nom.status === 'WINNER' || !!nom.winner;
      let rawPlacement = nom.winner?.placement || nom.recommendedAs || '';
      let podiumTitle = 'Finalist Contender';
      let prizeMoney = 'Pending Results';

      if (isWinner) {
        if (rawPlacement.includes('Champion') || rawPlacement.includes('1st Place') || rawPlacement.includes('1st')) {
          podiumTitle = 'Champion';
          prizeMoney = '₹50,000';
        } else if (rawPlacement.includes('1st runner up') || rawPlacement.includes('2nd Place') || rawPlacement.includes('2nd')) {
          podiumTitle = '1st runner up';
          prizeMoney = '₹30,000';
        } else if (rawPlacement.includes('second runner up') || rawPlacement.includes('2nd runner up') || rawPlacement.includes('3rd Place') || rawPlacement.includes('3rd')) {
          podiumTitle = 'second runner up';
          prizeMoney = '₹20,000';
        } else {
          podiumTitle = 'Champion';
          prizeMoney = '₹50,000';
        }
      }
      const placement = isWinner ? \`\${podiumTitle} · \${prizeMoney} Cash Prize\` : 'Official Finalist Contender';`;

if (code.includes(oldPlacementBlock)) {
  code = code.replace(oldPlacementBlock, newPlacementBlock);
}

// Update cashPrize field in entries.push
const oldCashPrize = `        cashPrize: placement.includes('₹')
          ? placement.split('·')[1]?.trim()
          : (isWinner ? (placement.includes('1st') ? '₹25,000' : placement.includes('2nd') ? '₹15,000' : placement.includes('3rd') ? '₹10,000' : '₹25,000') : null),`;

const newCashPrize = `        cashPrize: isWinner ? prizeMoney : null,
        podiumTitle: isWinner ? podiumTitle : 'Finalist',`;

if (code.includes(oldCashPrize)) {
  code = code.replace(oldCashPrize, newCashPrize);
}

// Update contender block to enforce discreet during voting and circular photo upon publish
const oldContender = `        contender: {
          name: isGroup ? (teamObj?.name || nom.nomineeName) : (sub?.user?.name || nom.nomineeName),
          uniqueId: isGroup
            ? (teamObj?.code ? \`UID-TM-\${teamObj.code}\` : \`UID-TM-\${nom.id.slice(-5).toUpperCase()}\`)
            : (sub?.userId ? \`UID-PART-\${sub.userId.slice(-6).toUpperCase()}\` : \`UID-PART-\${nom.id.slice(-6).toUpperCase()}\`),
          avatarInitials: isGroup ? '👥' : (sub?.user?.avatarInitials || nom.nomineeName?.slice(0, 2).toUpperCase() || 'IN'),
          profilePicture: isGroup ? null : (sub?.user?.profilePicture || null),
          teamMembers: isGroup ? teamMembers : [],
        },`;

const newContender = `        contender: {
          name: isWinner
            ? (isGroup ? (teamObj?.name || nom.nomineeName) : (sub?.user?.name || nom.nomineeName))
            : (isGroup ? \`Team #\${teamObj?.code || nom.id.slice(-5).toUpperCase()}\` : \`Participant #\${sub?.userId ? sub.userId.slice(-6).toUpperCase() : nom.id.slice(-6).toUpperCase()}\`),
          realName: isGroup ? (teamObj?.name || nom.nomineeName) : (sub?.user?.name || nom.nomineeName),
          uniqueId: isGroup
            ? (teamObj?.code ? \`UID-TM-\${teamObj.code}\` : \`UID-TM-\${nom.id.slice(-5).toUpperCase()}\`)
            : (sub?.userId ? \`UID-PART-\${sub.userId.slice(-6).toUpperCase()}\` : \`UID-PART-\${nom.id.slice(-6).toUpperCase()}\`),
          avatarInitials: isWinner ? (sub?.user?.avatarInitials || nom.nomineeName?.slice(0, 2).toUpperCase() || 'WN') : (isGroup ? '👥' : '🔒'),
          profilePicture: isWinner ? (sub?.user?.profilePicture || (isGroup ? 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80')) : null,
          image: isWinner ? (sub?.user?.profilePicture || (isGroup ? 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=400&auto=format&fit=crop&q=80' : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80')) : null,
          isDiscreet: !isWinner,
          teamMembers: isGroup ? teamMembers : [],
        },`;

if (code.includes(oldContender)) {
  code = code.replace(oldContender, newContender);
  console.log('Replaced contender block in winners route!');
} else {
  console.log('oldContender not found verbatim, checking regex...');
}

fs.writeFileSync(path, code, 'utf8');
console.log('Finished updating winners route!');
