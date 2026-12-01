const fs = require('fs');

const path = 'src/app/public/page.tsx';
let code = fs.readFileSync(path, 'utf8');

const markerA = "{/* Requirement 6: Elaborated Full Details Modal */}";
const markerB = "                  <p className=\"mut\" style={{ fontSize: '13px', marginTop: '24px' }}>";

const startIdx = code.indexOf(markerA);
const endIdx = code.indexOf(markerB);

if (startIdx !== -1 && endIdx !== -1) {
  const block = code.slice(startIdx, endIdx);
  // block contains:
  // {/* Requirement 6: Elaborated Full Details Modal */}
  // {elaboratedNomineeModal && ( ... )}
  // </div>
  // ) : (
  // ...
  // )}
  console.log('Found block of length:', block.length);

  // Let's find ') : (' inside block
  const elseIdx = block.indexOf(') : (');
  const modalText = block.slice(0, elseIdx).trim(); // includes modal and trailing </div>
  // remove trailing </div> from modalText if any
  const cleanedModal = modalText.replace(/<\/div>\s*$/, '').trim();

  const elseToEnd = block.slice(elseIdx);
  // elseToEnd starts with ') : (\n <div ...\n </div>\n )}'
  // find where ')}' ends
  const ternaryEndIdx = elseToEnd.indexOf(')}') + 2;
  const elseText = elseToEnd.slice(0, ternaryEndIdx);
  const remainingText = elseToEnd.slice(ternaryEndIdx);

  const newBlock = elseText + '\n\n' + cleanedModal + '\n' + remainingText;
  code = code.slice(0, startIdx) + newBlock + code.slice(endIdx);

  fs.writeFileSync(path, code, 'utf8');
  console.log('Reordered modal and ternary successfully!');
} else {
  console.error('Markers not found!');
}
