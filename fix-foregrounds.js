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
  
  // Hardcoded UI text-white paired with bg-primary becomes invisible when bg-primary inverts in dark mode
  newContent = newContent.replace(/bg-primary text-white/g, 'bg-primary text-primary-foreground');
  newContent = newContent.replace(/bg-primary text-zinc-50/g, 'bg-primary text-primary-foreground'); // In case previous scripts changed it
  newContent = newContent.replace(/text-white px-/g, 'text-primary-foreground px-'); 
  newContent = newContent.replace(/text-white dark:text-zinc-900/g, 'text-primary-foreground');
  
  // Tweak specific components inside page.tsx and layout
  newContent = newContent.replace(/bg-white dark:bg-zinc-900 border/g, 'bg-white dark:bg-zinc-950 border');
  newContent = newContent.replace(/bg-zinc-50 dark:bg-zinc-950/g, 'bg-zinc-50 dark:bg-zinc-900/40');
  
  if (content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
    updatedCount++;
  }
});

console.log(`Updated ${updatedCount} files to fix primary foreground visibility.`);
