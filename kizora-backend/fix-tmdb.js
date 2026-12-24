const fs = require('fs');
const content = fs.readFileSync('src/services/tmdb.service.js', 'utf8');
const lines = content.split('\n');
const newLines = [];
let modified = false;

for (let i = 0; i < lines.length; i++) {
  const line = lines[i];
  
  // Add try before the search line
  if (!modified && line.includes('const searchResults = await searchAnimeOnTmdb(title, year);')) {
    newLines.push('    try {');
    newLines.push(line);
    newLines.push('    } catch (searchErr) {');
    newLines.push('      console.warn(`[TMDB] Search failed for "${title}":`, searchErr.message);');
    newLines.push('    }');
    modified = true;
    continue;
  }
  
  newLines.push(line);
}

fs.writeFileSync('src/services/tmdb.service.js', newLines.join('\n'));
console.log('File updated successfully');