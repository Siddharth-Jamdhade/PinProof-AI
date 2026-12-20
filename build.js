const fs = require('node:fs');
const photo = 'data:image/jpeg;base64,' + fs.readFileSync('workshop.jpeg').toString('base64');
const code = ['model.js','engine.js','ui.js','showcase.js','validation.js'].map(file => fs.readFileSync(file, 'utf8')).join('\n');
const js = 'const WORKSHOP=' + JSON.stringify(photo) + ';\n' + code + '\nresetBench();\n';
new Function(js);
fs.writeFileSync('index.html', fs.readFileSync('page.html', 'utf8') + '\n' + js + '</script></body></html>\n');
console.log('Built standalone index.html');
