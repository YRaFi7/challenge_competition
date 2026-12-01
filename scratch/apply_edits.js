const fs = require('fs');
const path = 'f:/Final/Challenge_P/src/app/admin/page.tsx';

try {
  let content = fs.readFileSync(path, 'utf8');
  console.log('Read successfully, length:', content.length);
  const target = `                    <div className="kv">
                      <span>Evaluated Marks</span>
                      <b style={{ color: '#34f5c5', fontSize: '15px' }}>
                        {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                      </b>
                    </div>
                    <div className="kv">
                      <span>Shortlist Recommendation</span>
                      <b style={{ color: '#8cb8ff' }}>{evalRecommendChoice}</b>
                    </div>
                  </div>`;
  const replacement = `                    <div className="kv">
                      <span>Evaluated Marks</span>
                      <b style={{ color: '#34f5c5', fontSize: '15px' }}>
                        {Object.values(evalScores).reduce((a, b) => a + b, 0)} / 100
                      </b>
                    </div>
                  </div>`;

  if (content.includes(target)) {
    content = content.replace(target, replacement);
    fs.writeFileSync(path, content, 'utf8');
    console.log('Successfully replaced Shortlist Recommendation in popup!');
  } else {
    console.log('Target not found!');
  }
} catch (e) {
  console.error('Error:', e.message);
}
