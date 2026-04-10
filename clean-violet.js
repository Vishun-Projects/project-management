const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = dir + '/' + file;
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if(file.endsWith('.tsx') || file.endsWith('.ts')) results.push(file);
    }
  });
  return results;
}

const dir = 'c:/Users/vishnu.vishwakarma/Downloads/aye aye sir/jira-lite/src/app';
const dirComponents = 'c:/Users/vishnu.vishwakarma/Downloads/aye aye sir/jira-lite/src/components';

let files = [];
if (fs.existsSync(dir)) files = files.concat(walk(dir));
if (fs.existsSync(dirComponents)) files = files.concat(walk(dirComponents));

console.log(`Found ${files.length} files to update.`);

let updatedCount = 0;
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let newContent = content;
  
  // Transform all rogue colors to zinc to ensure monolithic monochromatic aesthetic
  newContent = newContent.replace(/violet-/g, 'zinc-'); 
  newContent = newContent.replace(/indigo-/g, 'zinc-');
  newContent = newContent.replace(/fuchsia-/g, 'zinc-');
  
  if (content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
    updatedCount++;
  }
});

console.log(`Updated ${updatedCount} files: removed all violet/indigo dependencies.`);
