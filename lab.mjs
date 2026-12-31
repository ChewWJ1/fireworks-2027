// Renders the show frame by frame in a hidden Chrome or Edge window.
//
//   node lab.mjs sheet out.jpg 540 960 4 10.8,25,40    stills, tiled: width height columns times
//   node lab.mjs film story.mp4 0 60                   1080x1920 video at 30 fps, with sound
//   node lab.mjs bench 390,844 25,42,65                frames per second at those moments
//
// Add --plain to leave the time labels off a sheet, or --to=Name to render someone's own card.
// Film needs ffmpeg, plus out/score.wav (run `node score.mjs` first) for the sound.
// Set CHROME to the browser's path if it isn't found.
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const flags = process.argv.slice(2).filter((a) => a.startsWith('--'));
const [mode, target, ...args] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const name = (flags.find((f) => f.startsWith('--to=')) || '').slice(5);

const BROWSERS = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
];
const browser = BROWSERS.find((f) => f && fs.existsSync(f));

// What the page is asked to do once it has loaded. window.NY is defined at the end of src/main.js.
const JOBS = {
  sheet: () => `
    const [w, h, cols] = [${args[0]}, ${args[1]}, ${args[2]}];
    NY.fix(w, h);
    const sheet = NY.sheet([${args[3]}], w, h, cols, ${!flags.includes('--plain')});
    const blob = await new Promise((done) => sheet.toBlob(done, 'image/jpeg', .9));
    await fetch('/sheet', { method: 'POST', body: blob });`,
  film: () => `await NY.film(${args[0]}, ${args[1]}, 30, '');`,
  bench: () => `
    const wait = (ms) => new Promise((done) => setTimeout(done, ms)), lines = [];
    document.getElementById('go').click();
    await wait(1500);
    for (const t of [${args[0]}]) {
      NY.at(t);
      await wait(200);
      let frames = 0, worst = 0, running = true;
      const start = performance.now(); let last = start;
      requestAnimationFrame(function tick() {
        const now = performance.now();
        frames++; worst = Math.max(worst, now - last); last = now;
        if (running) requestAnimationFrame(tick);
      });
      await wait(600);
      running = false;
      lines.push(t + 's  ' + Math.round(frames / (performance.now() - start) * 1000) + ' fps, slowest frame ' + Math.round(worst) + ' ms');
    }
    const c = document.getElementById('c');
    await fetch('/note', { method: 'POST', body: c.width + 'x' + c.height + '\\n' + lines.join('\\n') });`,
};
if (!JOBS[mode] || !browser) {
  console.log(browser ? fs.readFileSync(new URL(import.meta.url), 'utf8').split('\nimport')[0] : 'No Chrome or Edge found. Set CHROME to its path.');
  process.exit(1);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'fireworks-'));
const started = Date.now();
let frames = 0, page, ffmpeg;
const quit = (code) => {
  page?.kill();
  setTimeout(() => {
    try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
    process.exit(code);
  }, 600);
};

if (mode === 'film') {
  const [from, to] = args.map(Number), length = to - from, sound = fs.existsSync('out/score.wav');
  ffmpeg = spawn('ffmpeg', [
    '-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0',
    ...(sound ? ['-ss', String(from), '-t', String(length), '-i', 'out/score.wav', '-af', `afade=t=in:d=0.25,afade=t=out:st=${length - 1}:d=1`, '-c:a', 'aac', '-b:a', '256k'] : []),
    '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19',
    '-maxrate', '14M', '-bufsize', '28M', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-t', String(length), target,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  ffmpeg.on('exit', (code) => {
    console.log(`${target}: ${frames} frames in ${Math.round((Date.now() - started) / 1000)} s${sound ? '' : ' (silent: no out/score.wav)'}`);
    quit(code);
  });
}

const receive = {
  '/err': (body) => { console.log('PAGE ERROR', body.toString()); quit(1); },
  '/note': (body) => { console.log(body.toString()); quit(0); },
  '/sheet': (body) => { fs.writeFileSync(target, body); console.log(target, body.length >> 10, 'KB'); quit(0); },
  '/end': () => ffmpeg.stdin.end(),
};
const server = http.createServer((req, res) => {
  if (req.method === 'GET') {
    if (req.url !== '/') return res.writeHead(404).end();
    const report = `(e) => fetch('/err', { method: 'POST', body: String((e && (e.stack || e.message)) || e) })`;
    const job = `<script>addEventListener('error', ${report}); setTimeout(() => (async () => {${JOBS[mode]()}})().catch(${report}), 1500);</script></body>`;
    res.setHeader('content-type', 'text/html');
    return res.end(fs.readFileSync(new URL('dist/index.html', import.meta.url), 'utf8').replace('</body>', () => job));
  }
  const parts = [];
  req.on('data', (part) => parts.push(part));
  req.on('end', () => {
    const body = Buffer.concat(parts);
    if (receive[req.url]) { receive[req.url](body); return res.end(); }
    frames++;
    ffmpeg.stdin.write(body, () => res.end()); // a frame: answer once ffmpeg has taken it
  });
});
server.listen(0, '127.0.0.1', () => {
  page = spawn(browser, [
    '--headless=new', '--no-first-run', '--mute-audio', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required',
    ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
    '--window-size=' + (mode === 'bench' ? target : '900,900'), '--user-data-dir=' + profile,
    `http://127.0.0.1:${server.address().port}/${name ? '#to=' + encodeURIComponent(name) : ''}`,
  ], { stdio: 'ignore' });
});
setTimeout(() => { console.log('Timed out after', frames, 'frames'); quit(1); }, mode === 'film' ? 15 * 60e3 : 60e3);
