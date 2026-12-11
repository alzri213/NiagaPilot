/**
 * CommonJS bootstrap entry point for cPanel Node.js Selector / Phusion Passenger.
 * Build TypeScript first (`npm run build`), then point cPanel Application Startup File to `app.cjs`.
 */
import('./dist/server.js').catch((err) => {
  console.error('[NiagaPilot] Failed to boot cPanel server entry:', err);
  process.exit(1);
});
