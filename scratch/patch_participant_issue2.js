const fs = require('fs');

const path = 'src/app/participant/page.tsx';
let code = fs.readFileSync(path, 'utf8');

const oldDetailsBanner = `<section id="details">
                  <div className="cov ban">
                    <div style={{ position: 'relative', zIndex: 1 }}>
                      <span className="dur">{activeChallenge.durationDisplay || activeChallenge.durationType || 'Daily challenge'}</span>
                      <span className={\`st \${isRegisteredForActive ? 'g' : 'live'}\`} style={{ marginLeft: '8px' }}>
                        {isRegisteredForActive ? '✓ Registered & Paid' : 'Registration open'}
                      </span>
                      <h1 style={{ marginTop: '10px' }}>{activeChallenge.title}</h1>
                    </div>
                  </div>`;

const newDetailsBanner = `<section id="details">
                  {/* Banner: Green ribbon removed, showing official admin image */}
                  <div
                    className={\`ban \${activeChallenge.coverImage ? 'has-custom-img' : 'cov'}\`}
                    style={{
                      backgroundImage: activeChallenge.coverImage
                        ? \`linear-gradient(180deg, rgba(15,20,28,0.25) 0%, rgba(15,20,28,0.88) 100%), url(\${activeChallenge.coverImage})\`
                        : 'linear-gradient(135deg, #14583a, #050d09)',
                      backgroundSize: 'cover',
                      backgroundPosition: 'center',
                      position: 'relative',
                      minHeight: '260px',
                    }}
                  >
                    <div style={{ position: 'relative', zIndex: 1 }}>
                      <span className="dur">{activeChallenge.durationDisplay || activeChallenge.durationType || 'Daily challenge'}</span>
                      <span className={\`st \${isRegisteredForActive ? 'g' : 'live'}\`} style={{ marginLeft: '8px' }}>
                        {isRegisteredForActive ? '✓ Registered & Paid' : 'Registration open'}
                      </span>
                      <h1 style={{ marginTop: '10px' }}>{activeChallenge.title}</h1>
                    </div>
                  </div>`;

if (code.includes(oldDetailsBanner)) {
  code = code.replace(oldDetailsBanner, newDetailsBanner);
  console.log('Replaced details banner in participant/page.tsx!');
} else {
  // Try regex matching
  const regBanner = /<section id="details">\s*<div className="cov ban">\s*<div style=\{\{ position: 'relative', zIndex: 1 \}\}>/;
  if (regBanner.test(code)) {
    code = code.replace(
      regBanner,
      `<section id="details">\n                  <div\n                    className={\`ban \${activeChallenge.coverImage ? 'has-custom-img' : 'cov'}\`}\n                    style={{\n                      backgroundImage: activeChallenge.coverImage\n                        ? \`linear-gradient(180deg, rgba(15,20,28,0.25) 0%, rgba(15,20,28,0.88) 100%), url(\${activeChallenge.coverImage})\`\n                        : 'linear-gradient(135deg, #14583a, #050d09)',\n                      backgroundSize: 'cover',\n                      backgroundPosition: 'center',\n                      position: 'relative',\n                      minHeight: '260px',\n                    }}\n                  >\n                    <div style={{ position: 'relative', zIndex: 1 }}>`
    );
    console.log('Regex replaced details banner in participant/page.tsx!');
  }
}

fs.writeFileSync(path, code, 'utf8');
console.log('Finished updating participant/page.tsx!');
