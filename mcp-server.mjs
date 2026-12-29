#!/usr/bin/env node
// filebox-mcp: start the Filebox MCP server on stdio (same as "filebox mcp"). Options as for filebox:
//   filebox-mcp [--local <folder>] [--site <url>] [--browser <path>] [--lang en|ko]
process.argv.splice(2, 0, 'mcp');
await import('./filebox.mjs');
