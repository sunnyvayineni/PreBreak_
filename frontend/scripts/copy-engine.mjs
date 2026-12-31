// Vercel builds only this folder, so the engine is copied in before the build.
import { cpSync, rmSync } from 'node:fs';

rmSync('engine', { recursive: true, force: true });
rmSync('api/__pycache__', { recursive: true, force: true }); // a build on Vercel's tool leaves outdated files here
const skip = /(^|\/)(tests|__pycache__|\.pytest_cache|\.venv|venv|Dockerfile|\.dockerignore)$/;
cpSync('../analysis-service', 'engine', { recursive: true, filter: (path) => !skip.test(path) });
cpSync('../demo-project', 'engine/demo-project', { recursive: true });
