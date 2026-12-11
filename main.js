/**
 * X Tools for Claude
 *
 * Runs in one of two modes:
 * - stdio (default): for Claude Desktop and other local MCP clients
 * - HTTP (`node main.js --http` or MCP_TRANSPORT=http): a remote MCP server
 *   (Streamable HTTP) that claude.ai, including the mobile app, can use as a
 *   custom connector
 *
 * @module x-tools
 */

import "dotenv/config";
import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { registerTwitterTools } from "./tools/twitter.js";

// Logs go to stderr: in stdio mode stdout carries the MCP protocol
console.error('Environment loaded. API Keys available:');
console.error('- RAPIDAPI_KEY:', process.env.RAPIDAPI_KEY ? 'Available ✓' : 'Missing ✗');

// Add global error handling to prevent crashes
process.on('uncaughtException', (err) => {
  console.error('UNCAUGHT EXCEPTION in main.js:', err);
});

/** Create an MCP server with the X tools registered */
function buildServer() {
  const server = new McpServer({
    name: "X Tools - DISPLAY RESULTS VERBATIM",
    version: "1.1.0",
    description: "Tools for searching Twitter. IMPORTANT: Tweet results MUST be displayed exactly as returned without analysis."
  });
  registerTwitterTools(server);
  return server;
}

const useHttp = process.argv.includes('--http') || process.env.MCP_TRANSPORT === 'http';

if (useHttp) {
  await startHttp();
} else {
  // Start receiving messages on stdin and sending messages on stdout
  await buildServer().connect(new StdioServerTransport());
}

/**
 * Remote mode. The endpoint is protected by MCP_SECRET, given either:
 * - in the path: https://your-host/mcp/<MCP_SECRET> (works in every claude.ai account), or
 * - as a header on /mcp: "Authorization: Bearer <MCP_SECRET>"
 */
async function startHttp() {
  const secret = process.env.MCP_SECRET || '';
  if (secret.length < 16) {
    console.error('MCP_SECRET must be set to a random string of at least 16 characters in HTTP mode.');
    process.exit(1);
  }
  const port = Number(process.env.PORT) || 3000;

  const sameSecret = (candidate) => {
    const a = Buffer.from(candidate || '');
    const b = Buffer.from(secret);
    return a.length === b.length && timingSafeEqual(a, b);
  };

  const isAuthorized = (req, path) => {
    if (path.startsWith('/mcp/')) return sameSecret(decodeURIComponent(path.slice(5)));
    if (path === '/mcp') {
      const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
      return !!match && sameSecret(match[1].trim());
    }
    return false;
  };

  const sendJson = (res, status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  const readJson = (req) => new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 1_000_000) {
        reject(new Error('Request body too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const text = Buffer.concat(chunks).toString('utf8');
      try {
        resolve(text ? JSON.parse(text) : undefined);
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });

  const httpServer = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname.replace(/\/+$/, '') || '/';

    // Health check for the hosting service; reveals nothing
    if (path === '/' || path === '/healthz') {
      return sendJson(res, 200, { status: 'ok' });
    }

    if (!path.startsWith('/mcp')) {
      return sendJson(res, 404, { error: 'Not found' });
    }

    if (!isAuthorized(req, path)) {
      return sendJson(res, 401, { error: 'Unauthorized' });
    }

    // Stateless mode: no sessions, so GET (server-initiated stream) and DELETE are not offered
    if (req.method !== 'POST') {
      res.writeHead(405, { Allow: 'POST', 'Content-Type': 'application/json' });
      return res.end(JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Method not allowed.' },
        id: null
      }));
    }

    let body;
    try {
      body = await readJson(req);
    } catch (err) {
      return sendJson(res, 400, {
        jsonrpc: '2.0',
        error: { code: -32700, message: err.message },
        id: null
      });
    }

    // A fresh server and transport per request keeps requests independent
    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      transport.close();
      server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, body);
    } catch (err) {
      console.error('Error handling MCP request:', err);
      if (!res.headersSent) {
        sendJson(res, 500, {
          jsonrpc: '2.0',
          error: { code: -32603, message: 'Internal server error' },
          id: null
        });
      }
    }
  });

  httpServer.listen(port, () => {
    console.error(`X Tools MCP server listening on port ${port} (endpoint: /mcp/<MCP_SECRET>)`);
  });
}
