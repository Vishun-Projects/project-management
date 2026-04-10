import fs from 'fs';
import path from 'path';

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
  
  // Transform to Shadcn aesthetics
  newContent = newContent.replace(/slate-/g, 'zinc-'); // Use zinc instead of slate for a true monochromatic feel
  newContent = newContent.replace(/rounded-xl/g, 'rounded-md'); // Tighter radiuses
  newContent = newContent.replace(/rounded-2xl/g, 'rounded-lg');
  newContent = newContent.replace(/shadow-sm/g, ''); // Flatter appearance
  newContent = newContent.replace(/shadow-md/g, 'shadow-sm');
  newContent = newContent.replace(/shadow-lg/g, 'shadow-sm');
  newContent = newContent.replace(/shadow-xl/g, 'shadow-md');
  // Tone down the typography slightly for shadcn look
  newContent = newContent.replace(/font-black/g, 'font-semibold');
  newContent = newContent.replace(/tracking-widest/g, 'tracking-normal');
  
  if (content !== newContent) {
    fs.writeFileSync(file, newContent, 'utf8');
    updatedCount++;
  }
});

console.log(`Updated ${updatedCount} files.`);
