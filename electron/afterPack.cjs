const { execFileSync } = require('child_process');
const path = require('path');

/**
 * Applies ad-hoc self-signing with camera/microphone entitlements on macOS
 * when no Apple Developer ID certificate (CSC_LINK) is configured.
 * Ensures local/CI Mac builds carry valid internal signatures for permissions.
 */
exports.default = async function afterPack(context) {
  if (context.electronPlatformName !== 'darwin') return;
  if (process.env.CSC_LINK) return;

  const appName = `${context.packager.appInfo.productFilename}.app`;
  const appPath = path.join(context.appOutDir, appName);
  const entitlements = path.join(__dirname, '..', 'build', 'entitlements.mac.plist');

  try {
    execFileSync(
      'codesign',
      ['--force', '--deep', '--sign', '-', '--entitlements', entitlements, appPath],
      { stdio: 'inherit' },
    );
    console.log(`[afterPack] Ad-hoc self-signed ${appPath}`);
  } catch (err) {
    console.warn('[afterPack] Ad-hoc codesign skipped:', err.message);
  }
};
