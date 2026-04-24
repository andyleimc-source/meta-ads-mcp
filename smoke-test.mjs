#!/usr/bin/env node
// Smoke test: spawn the MCP server via stdio, call 6 core tools, print results.
// Usage: node smoke-test.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const server = spawn('node', [path.join(__dirname, 'src/index.js')], {
  stdio: ['pipe', 'pipe', 'inherit'],
});

let buf = '';
const pending = new Map();
let nextId = 1;

server.stdout.on('data', (chunk) => {
  buf += chunk.toString('utf8');
  const lines = buf.split('\n');
  buf = lines.pop();
  for (const line of lines) {
    if (!line.trim()) continue;
    const msg = JSON.parse(line);
    if (msg.id != null && pending.has(msg.id)) {
      const { resolve } = pending.get(msg.id);
      pending.delete(msg.id);
      resolve(msg);
    }
  }
});

function call(method, params) {
  const id = nextId++;
  const frame = { jsonrpc: '2.0', id, method, params };
  server.stdin.write(JSON.stringify(frame) + '\n');
  return new Promise((resolve) => pending.set(id, { resolve }));
}

function callTool(name, args) {
  return call('tools/call', { name, arguments: args ?? {} });
}

async function main() {
  // Initialize handshake (MCP protocol)
  await call('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'smoke-test', version: '0.0.1' },
  });
  server.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

  const tools = await call('tools/list', {});
  console.log(`\n=== tools/list: ${tools.result.tools.length} tools ===`);
  console.log(tools.result.tools.map(t => `  - ${t.name}`).join('\n'));

  const smokeTests = [
    ['meta_whoami', {}],
    ['meta_list_ad_accounts', {}],
    ['meta_get_insights', { level: 'campaign', object_id: 'act_986707743397880', date_preset: 'last_7d' }],
    ['meta_list_leadgen_forms', {}],
    ['meta_get_leads', { form_id: '1420255463122885', limit: 3 }],
    ['meta_raw_call', { path: 'me', params: { fields: 'id,name' } }],
  ];

  for (const [name, args] of smokeTests) {
    const res = await callTool(name, args);
    const text = res.result?.content?.[0]?.text ?? JSON.stringify(res);
    const isError = res.result?.isError;
    const head = text.length > 500 ? text.slice(0, 500) + '\n... [truncated]' : text;
    console.log(`\n=== ${isError ? '✗' : '✓'} ${name} ===`);
    console.log(head);
  }

  server.kill();
}

main().catch((e) => { console.error(e); server.kill(); process.exit(1); });
