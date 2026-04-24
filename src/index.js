#!/usr/bin/env node
import 'dotenv/config';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { ListToolsRequestSchema, CallToolRequestSchema } from '@modelcontextprotocol/sdk/types.js';

import { TOOLS } from './schemas.js';
import * as handlers from './tools/index.js';

// Stdio MCP uses stdout for protocol frames. All logs MUST go to stderr.
const log = (msg) => process.stderr.write(`[meta-ads-mcp] ${msg}\n`);

if (!process.env.META_SYSTEM_TOKEN) {
  log('FATAL: META_SYSTEM_TOKEN is not set. Put it in .env or in MCP client config "env" block.');
  process.exit(1);
}

const tokenTail = process.env.META_SYSTEM_TOKEN.slice(-4);
log(`starting (token ...${tokenTail}, api ${process.env.META_API_VERSION || 'v21.0'})`);

const server = new Server(
  { name: 'meta-ads-mcp', version: '0.1.0' },
  { capabilities: { tools: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async ({ params }) => {
  const { name, arguments: args } = params;
  const fn = handlers[name];
  if (!fn) {
    return { content: [{ type: 'text', text: `Unknown tool: ${name}` }], isError: true };
  }
  try {
    const result = await fn(args ?? {});
    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
  } catch (e) {
    log(`tool ${name} failed: ${e.message}`);
    return { content: [{ type: 'text', text: `ERROR: ${e.message}` }], isError: true };
  }
});

await server.connect(new StdioServerTransport());
log('connected via stdio');
