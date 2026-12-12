import { createServer } from 'node:http';
import process from 'node:process';
import { httpServerHandler } from 'cloudflare:node';
import { createApiApp } from '../src/server/app';

// Cloudflare injects this secret at runtime; do not place it in repository files.
const server = createServer(createApiApp(process.env.GEMINI_API_KEY));

export default httpServerHandler(server);
