/**
 * Pixel Magic Carpet expert page · zero-dependency server (Node >= 18 + Claude Code CLI)
 *
 * Configure config.json (models, modes) and prompt.md (system prompt) in the same directory,
 * then run `node server.js`. The static page gets the title and three mode names injected from config.
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');

const BASE = __dirname;
const CONFIG_FILE = process.env.CONFIG_FILE || path.join(BASE, 'config.json');
const STATIC = path.join(BASE, 'static');

function loadConfig() {
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')); } catch (e) {
    console.warn('Could not read config.json, using defaults: ' + e.message);
  }
  const modes = (Array.isArray(cfg.modes) && cfg.modes.length ? cfg.modes : [
    { id: 'm1', label: 'Mode 1', badge: '1', preamble: '' },
    { id: 'm2', label: 'Mode 2', badge: '2', preamble: '' },
    { id: 'm3', label: 'Mode 3', badge: '3', preamble: '' },
  ]).slice(0, 3).map((m, i) => {
    const id = /^[A-Za-z0-9_-]{1,40}$/.test(String(m && m.id)) ? m.id : 'm' + (i + 1);
    return {
      id,
      label: String((m && m.label) || id),
      badge: String((m && m.badge) || (m && m.label) || id),
      preamble: String((m && m.preamble) || ''),
    };
  });
  const models = (process.env.EXPERT_MODELS || (Array.isArray(cfg.models) ? cfg.models.join(',') : 'deepseek-v4.1-flash'))
    .split(',').map(s => s.trim()).filter(Boolean);
  let workspace = cfg.workspace || process.env.EXPERT_WORKSPACE || '.';
  workspace = path.resolve(BASE, workspace);
  try { if (!fs.statSync(workspace).isDirectory()) workspace = process.cwd(); } catch (e) { workspace = process.cwd(); }
  return {
    title: String(cfg.title || 'Expert'),
    placeholder: String(cfg.placeholder || ''),
    port: Number(process.env.PORT || cfg.port || 8019),
    models,
    defaultModel: process.env.ANTHROPIC_MODEL || cfg.defaultModel || models[0],
    workspace,
    agent: String(cfg.agent || ''),
    promptFile: String(cfg.promptFile || 'prompt.md'),
    modes,
    maxImages: Number(cfg.maxImages || 4),
  };
}

const CFG = loadConfig();
const PORT = CFG.port;
const WORKSPACE = CFG.workspace;
const MODES = Object.fromEntries(CFG.modes.map(m => [m.id, m]));
const MODE_IDS = CFG.modes.map(m => m.id);
const TIMEOUT_MS = 300 * 1000;

let PROMPT = '';
if (!CFG.agent) {
  const pf = path.isAbsolute(CFG.promptFile) ? CFG.promptFile : path.join(BASE, CFG.promptFile);
  try { PROMPT = fs.readFileSync(pf, 'utf8').trim(); } catch (e) {
    console.warn('Could not read prompt file: ' + pf + ' (running with an empty system prompt)');
  }
}

const jobs = new Map();
const DATA_DIR = path.join(BASE, 'data', 'sessions');
fs.mkdirSync(DATA_DIR, { recursive: true });
const SID_RE = /^[A-Za-z0-9_-]{1,128}$/;

function cleanUser(raw) {
  const s = String(raw || '').trim().slice(0, 64);
  return s || 'anonymous';
}

function userDir(user) {
  const digest = crypto.createHash('sha1').update(cleanUser(user)).digest('hex').slice(0, 16);
  const dir = path.join(DATA_DIR, digest);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function sessionFile(user, sid) {
  return path.join(userDir(user), sid + '.json');
}

function readSession(user, sid) {
  if (!SID_RE.test(String(sid || ''))) return null;
  try { return JSON.parse(fs.readFileSync(sessionFile(user, sid), 'utf8')); } catch (e) { return null; }
}

function writeSession(user, session) {
  const file = sessionFile(user, session.id);
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(session));
  fs.renameSync(tmp, file);
}

function recordTurn(user, sid, question, answer, mode, model, elapsed) {
  if (!sid || !SID_RE.test(sid) || !answer) return;
  const now = Date.now();
  const session = readSession(user, sid)
    || { id: sid, user: cleanUser(user), title: '', mode: mode || MODE_IDS[0], created: now, updated: now, turns: [] };
  if (!session.title) session.title = question.slice(0, 60);
  session.turns.push({ q: question, a: answer, mode: mode || session.mode, model: model || null, elapsed: elapsed || null, ts: now });
  session.updated = now;
  writeSession(user, session);
}

function listSessions(user, keyword) {
  const rows = [];
  const dir = userDir(user);
  for (const name of fs.readdirSync(dir)) {
    if (!name.endsWith('.json')) continue;
    try { rows.push(JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'))); } catch (e) {}
  }
  const needle = String(keyword || '').trim().toLowerCase();
  const matched = needle
    ? rows.filter(s => (s.title || '').toLowerCase().includes(needle)
        || (s.turns || []).some(t => ((t.q || '') + (t.a || '')).toLowerCase().includes(needle)))
    : rows;
  return matched.sort((a, b) => b.updated - a.updated).slice(0, 100);
}

function validModelName(m) {
  return /^[A-Za-z0-9._\-:\/]+$/.test(m) && m.length <= 100;
}

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);
const MAX_IMAGE_B64 = 3.6e6;

function runExpert(job) {
  const hasImages = Array.isArray(job.images) && job.images.length > 0;
  const args = [
    '-p',
    '--output-format', 'stream-json', '--verbose',
    '--max-turns', '30',
    '--disallowedTools', 'Read', 'Grep', 'Glob', 'Bash', 'Write', 'Edit', 'MultiEdit',
    'WebFetch', 'WebSearch', 'Task', 'NotebookEdit',
  ];
  if (CFG.agent) args.push('--agent', CFG.agent);
  else if (PROMPT) args.push('--append-system-prompt', PROMPT);
  if (hasImages) args.push('--input-format', 'stream-json');
  if (job.model) args.push('--model', job.model);
  if (job.sessionId) args.push('--resume', job.sessionId);

  // Args are fixed values or a validated model name; the user question goes via stdin to avoid escaping issues
  const child = spawn('claude', args, { cwd: WORKSPACE, shell: false, env: process.env });

  const transcript = [];
  let answer = '';
  let outSid = job.sessionId || null;
  let usage = null;
  let isError = false;
  const started = Date.now();
  const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch (e) {} }, TIMEOUT_MS);

  const mode = MODES[job.mode] || MODES[MODE_IDS[0]];
  const promptText = (mode.preamble || '') + (job.question || (hasImages ? 'Please process the information in the image.' : ''));
  let stdinTimer = null;
  if (hasImages) {
    const content = [{ type: 'text', text: promptText }];
    for (const im of job.images) {
      content.push({ type: 'image', source: { type: 'base64', media_type: im.media_type, data: im.data } });
    }
    child.stdin.write(JSON.stringify({ type: 'user', message: { role: 'user', content }, parent_tool_use_id: null }) + '\n');
    // In stream-json mode an immediately-closed stdin is ignored; wait a moment before EOF
    stdinTimer = setTimeout(() => { try { child.stdin.end(); } catch (e) {} }, 1200);
  } else {
    child.stdin.write(promptText, 'utf8');
    child.stdin.end();
  }

  let buf = '';
  child.stdout.on('data', (d) => {
    buf += d.toString('utf8');
    let idx;
    while ((idx = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, idx).trim();
      buf = buf.slice(idx + 1);
      if (!line) continue;
      let e;
      try { e = JSON.parse(line); } catch (err) { continue; }
      if (e.type === 'assistant') {
        const content = (e.message && e.message.content) || [];
        for (const c of content) {
          if (c.type === 'text' && c.text && c.text.trim()) transcript.push({ kind: 'text', text: c.text });
          else if (c.type === 'tool_use') transcript.push({ kind: 'tool', name: c.name, input: c.input });
        }
      } else if (e.type === 'user') {
        const content = e.message && e.message.content;
        if (!Array.isArray(content)) continue;
        for (const c of content) {
          if (c.type === 'tool_result') {
            let rc = c.content;
            if (Array.isArray(rc)) rc = rc.map(x => (x && x.text) || '').join(' ');
            transcript.push({ kind: 'tool_result', text: String(rc).slice(0, 800) });
          }
        }
      } else if (e.type === 'result') {
        if (e.result) answer = e.result;
        if (e.session_id) outSid = e.session_id;
        isError = !!e.is_error;
        usage = { num_turns: e.num_turns, duration_ms: e.duration_ms, total_cost_usd: e.total_cost_usd };
      }
    }
  });

  let stderrTail = '';
  child.stderr.on('data', (d) => { stderrTail = (stderrTail + d.toString('utf8')).slice(-500); });

  child.on('error', (err) => {
    clearTimeout(timer);
    clearTimeout(stdinTimer);
    job.status = 'error';
    job.answer = 'Call failed: ' + err.message;
    job.elapsed = Math.round((Date.now() - started) / 100) / 10;
  });

  child.on('close', () => {
    clearTimeout(timer);
    clearTimeout(stdinTimer);
    job.status = isError ? 'error' : 'done';
    job.answer = answer || (stderrTail ? 'CLI error: ' + stderrTail : '(no text output)');
    job.transcript = transcript;
    job.sessionId = outSid;
    job.usage = usage;
    job.elapsed = Math.round((Date.now() - started) / 100) / 10;
    const recordQ = hasImages
      ? (job.question || '(images)') + `\n(${job.images.length} image(s) attached)`
      : job.question;
    if (!isError) recordTurn(job.user, outSid, recordQ, answer, job.mode, job.model, job.elapsed);
  });
}

function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(obj));
}

function clientConfig() {
  return {
    title: CFG.title,
    placeholder: CFG.placeholder,
    modes: CFG.modes.map(m => ({ id: m.id, label: m.label, badge: m.badge })),
  };
}

const indexHtml = (() => {
  try { return fs.readFileSync(path.join(STATIC, 'index.html'), 'utf8'); } catch (e) { return ''; }
})();

function pageHtml() {
  if (!indexHtml) return '';
  const injected = '<script>window.__APP__ = '
    + JSON.stringify(clientConfig()).replace(/</g, '\\u003c')
    + ';</script>';
  return indexHtml.replace('<!--__APP_CONFIG__-->', injected);
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;

  if (req.method === 'GET' && p === '/health') {
    json(res, 200, { ok: true, service: 'pixel--ai-chat-page' });

  } else if (req.method === 'GET' && p === '/api/app') {
    json(res, 200, clientConfig());

  } else if (req.method === 'GET' && p === '/api/models') {
    json(res, 200, { models: CFG.models, default: CFG.defaultModel });

  } else if (req.method === 'GET' && p === '/api/modes') {
    json(res, 200, Object.fromEntries(CFG.modes.map(m => [m.id, m.label])));

  } else if (req.method === 'GET' && p.startsWith('/fonts/')) {
    try {
      const buf = fs.readFileSync(path.join(STATIC, 'fonts', path.basename(p)));
      res.writeHead(200, { 'Content-Type': 'font/woff2', 'Cache-Control': 'public, max-age=604800' });
      res.end(buf);
    } catch (e) {
      json(res, 404, { error: 'not found' });
    }

  } else if (req.method === 'GET' && (p === '/' || p.startsWith('/index'))) {
    const html = pageHtml();
    if (!html) return json(res, 500, { error: 'frontend missing' });
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(html);

  } else if (req.method === 'GET' && p.startsWith('/api/result/')) {
    const job = jobs.get(p.slice('/api/result/'.length));
    if (!job) return json(res, 404, { error: 'job not found' });
    json(res, 200, {
      id: job.id, status: job.status, answer: job.answer, mode: job.mode,
      transcript: job.transcript || [], sessionId: job.sessionId,
      usage: job.usage, elapsed: job.elapsed, question: job.question, model: job.model,
    });

  } else if (req.method === 'GET' && p === '/api/history') {
    const user = cleanUser(u.searchParams.get('user') || req.headers['x-user']);
    const sessions = listSessions(user, u.searchParams.get('q')).map(s => ({
      id: s.id, title: s.title, mode: s.mode, updated: s.updated, turns: (s.turns || []).length,
    }));
    json(res, 200, { sessions });

  } else if (req.method === 'GET' && p.startsWith('/api/history/')) {
    const user = cleanUser(u.searchParams.get('user') || req.headers['x-user']);
    const session = readSession(user, decodeURIComponent(p.slice('/api/history/'.length)));
    if (!session) return json(res, 404, { error: 'session not found' });
    json(res, 200, session);

  } else if (req.method === 'POST' && p === '/api/ask') {
    let body = '';
    req.on('data', (d) => { body += d; if (body.length > 14e6) req.destroy(); });
    req.on('end', () => {
      let payload = {};
      try { payload = JSON.parse(body || '{}'); } catch (e) {}
      const question = String(payload.question || '').trim();
      const mode = MODES[payload.mode] ? payload.mode : MODE_IDS[0];
      const sessionId = payload.session_id || null;
      const user = cleanUser(payload.user || req.headers['x-user']);
      const model = String(payload.model || '').trim();
      if (model && !validModelName(model)) return json(res, 400, { error: 'invalid model name' });

      const rawImages = Array.isArray(payload.images) ? payload.images : [];
      if (rawImages.length > CFG.maxImages) return json(res, 400, { error: 'too many images' });
      const images = [];
      for (const im of rawImages) {
        const mt = String((im && im.media_type) || '');
        const data = String((im && im.data) || '');
        if (!IMAGE_TYPES.has(mt)) return json(res, 400, { error: 'unsupported image type' });
        if (data.length > MAX_IMAGE_B64) return json(res, 400, { error: 'image too large' });
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(data)) return json(res, 400, { error: 'invalid image data' });
        images.push({ media_type: mt, data });
      }
      if (!question && !images.length) return json(res, 400, { error: 'question is empty' });

      const id = Math.random().toString(16).slice(2, 12);
      jobs.set(id, {
        id, status: 'running', question, mode, model: model || null, answer: '',
        transcript: [], sessionId, usage: null, elapsed: null, user, images,
      });
      runExpert(jobs.get(id));
      json(res, 200, { job_id: id, status: 'running' });
    });

  } else {
    json(res, 404, { error: 'not found' });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Pixel magic carpet expert page started: http://127.0.0.1:${PORT}`);
  console.log(`Title: ${CFG.title} · Models: ${CFG.models.join(', ')}`);
  console.log(`Modes: ${CFG.modes.map(m => m.label).join(' / ')} · ${CFG.agent ? 'agent ' + CFG.agent : 'prompt ' + CFG.promptFile}`);
  console.log(`Workspace: ${WORKSPACE}`);
});
