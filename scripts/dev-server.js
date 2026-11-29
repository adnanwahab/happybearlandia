// Accept the standard development-server flags used by local preview runners.
// Production still starts server.js directly and reads its existing environment.
const args = process.argv.slice(2);
for (let index = 0; index < args.length; index++) {
  const flag = args[index];
  if (flag === '--strictPort') continue;
  if (!['--host', '--port'].includes(flag)) throw new Error(`Unknown dev-server option: ${flag}`);
  const value = args[++index];
  if (!value || value.startsWith('--')) throw new Error(`Missing value for ${flag}`);
  if (flag === '--port') {
    if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) throw new Error('Port must be 1–65535');
    process.env.PORT = value;
  } else {
    process.env.HBL_BIND_HOST = value;
  }
}
await import('../server.js');
