const fs = require('fs');
const path = 'e:/WORKSPACE/Reactjs/learnReact/api facebook/client-class/src/features/planner/components/PostDetailModal.jsx';

const content = fs.readFileSync(path, 'utf8');
const lines = content.split('\n');

// We want to remove from line 385 (index 384) to line 729 (index 728) inclusive.
// Line 385 starts with "    // Skeleton cho Feed Preview section"
// Line 729 is "    };"

const startLine = 385;
const endLine = 729;

// Verification
const startContent = lines[startLine - 1];
const endContent = lines[endLine - 1];

console.log('Start Line Content:', startContent);
console.log('End Line Content:', endContent);

if (startContent.includes('Skeleton cho Feed Preview section') && endContent.includes('};')) {
    console.log('Boundaries match. Removing lines...');
    // Splice removes elements. 
    // We want to remove (729 - 385 + 1) lines starting at index 384.
    const linesToRemove = endLine - startLine + 1;
    lines.splice(startLine - 1, linesToRemove);

    const newContent = lines.join('\n');
    fs.writeFileSync(path, newContent);
    console.log('File updated successfully.');
} else {
    console.error('Boundaries do not match expected content. Aborting.');
    console.log('Expected "Skeleton..." at', startLine, 'but got:', startContent);
    console.log('Expected "};" at', endLine, 'but got:', endContent);
}
