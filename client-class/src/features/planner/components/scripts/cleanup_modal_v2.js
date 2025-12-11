const fs = require('fs');
const path = 'e:/WORKSPACE/Reactjs/learnReact/api facebook/client-class/src/features/planner/components/PostDetailModal.jsx';

try {
    const content = fs.readFileSync(path, 'utf8');
    const lines = content.split('\n');

    // Find precise start line (0-indexed)
    // Looking for: "    // Skeleton cho Feed Preview section"
    const startIndex = lines.findIndex(line => line.includes('// Skeleton cho Feed Preview section'));

    // Find precise end line (0-indexed)
    // Looking for "render() {" which is usually around 730
    const renderIndex = lines.findIndex(line => line.includes('render() {'));

    if (startIndex === -1 || renderIndex === -1) {
        console.error('Could not find start or end markers.');
        console.log('Start found:', startIndex);
        console.log('Render found:', renderIndex);
        process.exit(1);
    }

    // We want to delete from startIndex up to (but not including) renderIndex
    // The line BEFORE renderIndex is the closing brace "    };" of the legacy code.
    // So we delete from startIndex to renderIndex - 1.

    console.log(`Removing from line ${startIndex + 1} to ${renderIndex}`);
    console.log(`Start content: "${lines[startIndex]}"`);
    console.log(`End content (preserved): "${lines[renderIndex]}"`);

    const linesToRemove = renderIndex - startIndex;
    lines.splice(startIndex, linesToRemove);

    const newContent = lines.join('\n');
    fs.writeFileSync(path, newContent);
    console.log('File updated successfully.');

} catch (error) {
    console.error('Error:', error);
}
