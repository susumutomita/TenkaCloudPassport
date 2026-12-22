import { expect, it } from 'bun:test';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const projectRoot = join(import.meta.dir, '..');
const macAccessPurpose =
  'Connect to your own Mac for Screen Sharing on trusted Wi-Fi.';

async function readLocalNetworkPurpose(
  cwd: string,
  preview: boolean
): Promise<unknown> {
  const node = Bun.which('node');
  if (!node) throw new Error('Node is required by Expo config');
  const child = Bun.spawn(
    [
      node,
      join(projectRoot, 'node_modules/expo/bin/cli'),
      'config',
      '--type',
      'introspect',
      '--json',
    ],
    {
      cwd,
      env: {
        ...process.env,
        PASSPORT_MAC_ACCESS_PREVIEW: preview ? '1' : '0',
        EXPO_NO_TELEMETRY: '1',
        EXPO_NO_DOTENV: '1',
        EXPO_OFFLINE: '1',
      },
      stdout: 'pipe',
      stderr: 'pipe',
    }
  );
  const [stdout, stderr, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code !== 0) throw new Error(`Expo config failed (${code}): ${stderr}`);
  const parsed = JSON.parse(stdout) as {
    _internal: {
      modResults: {
        ios: {
          infoPlist: { readonly NSLocalNetworkUsageDescription?: unknown };
        };
      };
    };
  };
  return parsed._internal.modResults.ios.infoPlist
    .NSLocalNetworkUsageDescription;
}

it('changes the iOS local network purpose only for the Mac Access preview', async () => {
  const cleanProject = await mkdtemp(join(tmpdir(), 'passport-mac-config-'));
  try {
    // Read the committed configuration rather than a developer's generated
    // ios/ directory, which may contain the preview's Info.plist.
    for (const name of ['app.json', 'package.json', 'plugins']) {
      await cp(join(projectRoot, name), join(cleanProject, name), {
        recursive: true,
      });
    }
    for (const name of ['assets', 'node_modules']) {
      await symlink(join(projectRoot, name), join(cleanProject, name), 'dir');
    }
    const normal = await readLocalNetworkPurpose(cleanProject, false);
    expect(normal).not.toBe(macAccessPurpose);
    const preview = await readLocalNetworkPurpose(cleanProject, true);
    expect(preview).toBe(macAccessPurpose);
  } finally {
    await rm(cleanProject, { recursive: true, force: true });
  }
}, 20_000);
