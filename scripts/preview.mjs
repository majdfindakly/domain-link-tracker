import { copyFileSync } from 'node:fs';
import { spawn } from 'node:child_process';

// Wrangler resolves .dev.vars beside the generated configuration.
copyFileSync('.dev.vars', 'dist/server/.dev.vars');
const child = spawn(process.execPath, ['node_modules/wrangler/bin/wrangler.js', 'dev', '--config', 'dist/server/wrangler.json', '--local', '--persist-to', '.wrangler/state', '--ip', '127.0.0.1', '--inspector-port', '0'], {stdio:'inherit'});
child.on('exit', code => process.exit(code ?? 1));
