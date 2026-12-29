// Filebox as an MCP server (stdio) for AI assistants: three tools over the same headless app as the CLI.
// Files are read from and written to this computer only. stdout carries the protocol: logs go to stderr.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { readFileSync } from 'node:fs';
import { dirname, extname, resolve, isAbsolute } from 'node:path';
import { Filebox } from './core.mjs';

const TEXT = new Set(['.txt', '.md', '.csv', '.json', '.srt', '.smi', '.vtt', '.html', '.xml', '.tsv']);
const INLINE_MAX = 20000; // characters of one text result shown in the answer as well
const INLINE_TOTAL = 60000; // and of all of them together (an unpacked archive may hold hundreds)

export async function serve(options = {}) {
  const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
  const fb = new Filebox({ ...options, log: m => process.stderr.write(`filebox: ${m}\n`) });
  const server = new McpServer({ name: 'filebox', version: pkg.version });
  const ok = data => ({ content: [{ type: 'text', text: typeof data === 'string' ? data : JSON.stringify(data, null, 2) }] });
  const fail = e => ({ isError: true, content: [{ type: 'text', text: String(e?.message || e) }] });
  const absolute = files => files.map(f => (isAbsolute(f) ? f : resolve(f)));

  server.registerTool('filebox_tools', {
    title: 'List Filebox tools',
    description: 'Lists the file tools of Filebox (archives incl. Korean ALZ/EGG, HWP/HWPX documents, Office ↔ PDF, PDF tools, '
      + 'images incl. HEIC, Korean+English OCR, redaction of personal data, video/audio, subtitles). With files: only the tools '
      + 'that take those files together. Each tool lists its settings (key, type, options, default) for filebox_run.',
    inputSchema: { files: z.array(z.string()).optional().describe('absolute paths of local files (optional)') },
  }, async ({ files = [] }) => { try { return ok(await fb.tools(absolute(files))); } catch (e) { return fail(e); } });

  server.registerTool('filebox_inspect', {
    title: 'Inspect files',
    description: 'What each local file really is by its content (not its name): type, extension, pages or entries when known, '
      + 'and flags the app shows: warnings such as a wrong extension, a hidden executable, GPS location in a photo, a broken '
      + 'or old-format file, and facts such as the page count.',
    inputSchema: { files: z.array(z.string()).min(1).describe('absolute paths of local files') },
  }, async ({ files }) => { try { return ok(await fb.inspect(absolute(files))); } catch (e) { return fail(e); } });

  server.registerTool('filebox_run', {
    title: 'Run a Filebox tool',
    description: 'Runs one Filebox tool on local files, in a browser on this computer (nothing is uploaded), and saves the '
      + 'results to out_dir. Returns the saved paths; small text results are included in the answer too. Get tool ids and '
      + 'their settings from filebox_tools. Examples: hwp-to-pdf, unpack, office-to-pdf, pdf-merge, ocr, redact, img-convert.',
    inputSchema: {
      tool: z.string().describe('tool id from filebox_tools'),
      files: z.array(z.string()).min(1).describe('absolute paths of the input files'),
      settings: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional().describe('tool settings by key'),
      out_dir: z.string().optional().describe('folder for the results (default: the folder of the first file)'),
      password: z.string().optional().describe('password, if the archive or PDF has one'),
    },
  }, async ({ tool, files, settings = {}, out_dir, password }) => {
    try {
      const abs = absolute(files);
      const saved = await fb.run(tool, abs, { settings, out: out_dir ? resolve(out_dir) : dirname(abs[0]), password: password ?? null });
      const content = [{ type: 'text', text: JSON.stringify(saved, null, 2) }];
      let budget = INLINE_TOTAL, skipped = 0;
      for (const s of saved) {
        if (!TEXT.has(extname(s.path).toLowerCase()) || s.size > INLINE_MAX * 4) continue;
        if (budget <= 0) { skipped++; continue; }
        const text = readFileSync(s.path, 'utf8');
        const cap = Math.min(INLINE_MAX, budget);
        budget -= Math.min(text.length, cap);
        content.push({ type: 'text', text: `--- ${s.name} ---\n${text.length > cap ? `${text.slice(0, cap)}\n… (cut; the whole text is in the file)` : text}` });
      }
      if (skipped) content.push({ type: 'text', text: `(${skipped} more text results are not shown here; read them from their paths)` });
      return { content };
    } catch (e) { return fail(e); }
  });

  const transport = new StdioServerTransport();
  const stop = async () => { await fb.close(); process.exit(0); };
  process.stdin.on('close', stop);
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  await server.connect(transport);
  process.stderr.write('filebox: MCP server ready (stdio)\n');
}
