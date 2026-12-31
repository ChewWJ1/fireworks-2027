import fs from 'node:fs';
const rd = (f) => fs.readFileSync(new URL('src/' + f, import.meta.url), 'utf8');
const score = new URL('out/score.m4a', import.meta.url),
  snd = fs.existsSync(score)
    ? `<script type="text/plain" id="score">${fs.readFileSync(score).toString('base64')}</script>\n`
    : '';
const js = ['wishes.js', 'show.js', 'shaders.js', 'dragon.js', 'world.js', 'engine.js', 'main.js'].map(rd).join('\n');
const html = rd('index.html').replace('<!--SCRIPT-->', () => snd + '<script>\n(()=>{\n' + js + '\n})();\n</script>');
fs.mkdirSync(new URL('dist/', import.meta.url), { recursive: true });
fs.writeFileSync(new URL('dist/index.html', import.meta.url), html);
console.log('dist/index.html', (html.length / 1024).toFixed(0) + ' KB');
