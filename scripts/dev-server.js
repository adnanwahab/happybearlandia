// Accept the standard preview --port flag while preserving production's PORT contract.
const index = process.argv.indexOf('--port');
if (index >= 0) {
  const value = process.argv[index + 1];
  const port = Number(value);
  if (!/^\d+$/.test(value || '') || !Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('--port must be an integer from 1 to 65535.');
  }
  process.env.PORT = String(port);
}
await import('../server.js');
