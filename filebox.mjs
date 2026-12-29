#!/usr/bin/env node
// filebox: the Filebox tools from the command line (and, with "filebox mcp", for AI assistants).
// The work happens in a headless Chrome or Edge on this computer; files are never uploaded.
import { parseArgs } from 'node:util';
import { readFileSync } from 'node:fs';
import { Filebox, SITE } from './core.mjs';

const VERSION = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8')).version;
const HELP = `filebox ${VERSION}: Filebox (파일상자) from the command line. Files stay on this computer.

  filebox tools [files...]             tools; with files: only the ones that take them
  filebox info <files...>              what each file really is, and warnings
  filebox run <tool> <files...>        run a tool, save the results (-o folder)
  filebox <tool> <files...>            the same, shorter
  filebox mcp                          MCP server on stdio, for AI assistants

options
  -o, --out <folder>      where results go (default: here)
  -s, --set key=value     a tool setting (repeat it); see "filebox tools <files>"
  -p, --password <pw>     the answer when the file asks for a password
      --json              machine-readable output
      --lang ko|en        tool names and messages (default ko; mcp: en)
      --local <folder>    a checkout of the app (github.com/kraewon7422/filebox, after npm ci + npm run vendor), no internet
      --site <url>        another copy of the app (default ${SITE})
      --browser <path>    Chrome or Edge to use (default: the installed one; none → Chrome for Testing, downloaded once)
  -q, --quiet             no progress lines

examples
  filebox hwp-to-pdf 보고서.hwp -o out
  filebox unpack 자료.alz -p 1234
  filebox ocr scan.pdf -s engine=paddle -s output=txt
  filebox tools photo.heic`;

let opts, pos;
try {
  ({ values: opts, positionals: pos } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: 'string', short: 'o' }, set: { type: 'string', short: 's', multiple: true }, password: { type: 'string', short: 'p' },
      json: { type: 'boolean' }, lang: { type: 'string' }, local: { type: 'string' }, site: { type: 'string' }, browser: { type: 'string' },
      quiet: { type: 'boolean', short: 'q' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean', short: 'v' },
    },
  }));
} catch (e) { console.error(`${e.message}\n\n${HELP}`); process.exit(2); }

const [cmd, ...rest] = pos;
if (opts.version) { console.log(VERSION); process.exit(0); }
if (opts.help || !cmd || cmd === 'help') { console.log(HELP); process.exit(cmd || opts.help ? 0 : 2); }

const common = { local: opts.local, site: opts.site, browser: opts.browser };
if (cmd === 'mcp') {
  const { serve } = await import('./mcp.mjs');
  await serve({ ...common, lang: opts.lang || 'en' });
} else {
  const fb = new Filebox({ ...common, lang: opts.lang || 'ko', log: opts.quiet ? () => {} : m => console.error(`· ${m}`) });
  let code = 0;
  try { code = await main(fb); } catch (e) { console.error(`filebox: ${e.message}`); code = 1; } finally { await fb.close(); }
  // exit only once everything printed has been written (a large --json answer to a pipe)
  process.stdout.write('', () => process.exit(code));
}

async function main(fb) {
  const out = x => console.log(opts.json ? JSON.stringify(x, null, 2) : x);
  if (cmd === 'tools') {
    const list = await fb.tools(rest);
    if (opts.json) return out(list), 0;
    if (!list.length) { console.log(rest.length ? 'no tool takes these files together' : 'no tools'); return 1; }
    for (const t of list) {
      console.log(`${t.id.padEnd(16)} ${t.title}${t.description ? ` (${t.description})` : ''}`);
      for (const s of t.settings) {
        const vals = s.options ? ` = ${s.options.map(o => o.value).join(' | ')}` : s.type === 'checkbox' ? ' = true | false' : '';
        console.log(`${''.padEnd(18)}-s ${s.key}=…  ${s.label}${vals}${s.default != null && s.default !== '' ? `  [${s.default}]` : ''}`);
      }
    }
    return 0;
  }
  if (cmd === 'info') {
    if (!rest.length) throw new Error('info needs files');
    const list = await fb.inspect(rest);
    if (opts.json) return out(list), 0;
    for (const f of list) console.log(`${f.name}: ${f.type || f.kind} (.${f.ext || '?'}, ${f.size.toLocaleString()} B)${f.flags.length ? `  [${f.flags.join('; ')}]` : ''}`);
    return 0;
  }
  const [tool, files] = cmd === 'run' ? [rest[0], rest.slice(1)] : [cmd, rest];
  if (!tool || !files.length) throw new Error('give a tool and files: filebox run <tool> <files...>');
  const settings = {};
  for (const kv of opts.set || []) {
    const i = kv.indexOf('=');
    if (i < 1) throw new Error(`--set needs key=value, got "${kv}"`);
    settings[kv.slice(0, i)] = kv.slice(i + 1);
  }
  const t0 = Date.now();
  const saved = await fb.run(tool, files, { settings, out: opts.out || '.', password: opts.password ?? null });
  if (opts.json) return out(saved), 0;
  for (const s of saved) console.log(`${s.path}  (${s.size.toLocaleString()} B${s.note ? `, ${s.note}` : ''})`);
  if (!opts.quiet) console.error(`· ${saved.length} result${saved.length === 1 ? '' : 's'} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  return saved.length ? 0 : 1;
}
