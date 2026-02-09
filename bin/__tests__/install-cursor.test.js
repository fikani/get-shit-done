/**
 * Integration tests for Cursor install and uninstall flows
 *
 * Tests validate end-to-end Cursor installation by running install.js
 * as a child process and inspecting the resulting directory structure.
 *
 * Uses execFileSync (NOT execSync) to prevent shell injection.
 * Each test creates a temporary directory for isolation.
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

// Path to install.js script
const installScript = path.join(__dirname, '..', 'install.js');

// Helper to create unique temp directory
function createTempDir() {
  const tmpBase = os.tmpdir();
  const uniqueName = `gsd-test-${crypto.randomBytes(8).toString('hex')}`;
  const tempDir = path.join(tmpBase, uniqueName);
  fs.mkdirSync(tempDir, { recursive: true });
  return tempDir;
}

// Helper to run install command
function runInstall(tempDir, args) {
  try {
    execFileSync('node', [installScript, ...args], {
      cwd: tempDir,
      stdio: 'pipe',
      timeout: 30000
    });
  } catch (error) {
    // Capture stderr for debugging
    if (error.stderr) {
      throw new Error(`Install failed: ${error.stderr.toString()}`);
    }
    throw error;
  }
}

// Cleanup temp dirs after each test
afterEach(() => {
  // Note: Temp dirs are left for manual inspection on failure
  // Could add cleanup here if needed
});

describe('Cursor local install creates correct directory structure', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('creates .cursor directory with all expected subdirectories', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const cursorDir = path.join(tempDir, '.cursor');
    expect(fs.existsSync(cursorDir)).toBe(true);

    // Check hooks.json exists and is valid JSON
    const hooksPath = path.join(cursorDir, 'hooks.json');
    expect(fs.existsSync(hooksPath)).toBe(true);
    const hooksContent = fs.readFileSync(hooksPath, 'utf8');
    const hooks = JSON.parse(hooksContent);
    expect(hooks).toBeDefined();
  });

  test('creates commands/gsd/ directory with .md files', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const commandsDir = path.join(tempDir, '.cursor', 'commands', 'gsd');
    expect(fs.existsSync(commandsDir)).toBe(true);

    // Check for .md files
    const files = fs.readdirSync(commandsDir, { recursive: true });
    const mdFiles = files.filter(f => f.endsWith && f.endsWith('.md'));
    expect(mdFiles.length).toBeGreaterThan(0);
  });

  test('creates agents/ directory with gsd-*.md files', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const agentsDir = path.join(tempDir, '.cursor', 'agents');
    expect(fs.existsSync(agentsDir)).toBe(true);

    // Check for gsd-*.md agent files
    const files = fs.readdirSync(agentsDir);
    const agentFiles = files.filter(f => f.startsWith('gsd-') && f.endsWith('.md'));
    expect(agentFiles.length).toBeGreaterThan(0);
  });

  test('creates extensions/gsd/ directory with VERSION file', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const extensionsDir = path.join(tempDir, '.cursor', 'extensions', 'gsd');
    expect(fs.existsSync(extensionsDir)).toBe(true);

    // Check VERSION file
    const versionPath = path.join(extensionsDir, 'VERSION');
    expect(fs.existsSync(versionPath)).toBe(true);
    const version = fs.readFileSync(versionPath, 'utf8').trim();
    expect(version).toMatch(/^\d+\.\d+\.\d+/);
  });

  test('creates hooks/ directory with gsd-check-update.js', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const hooksDir = path.join(tempDir, '.cursor', 'hooks');
    expect(fs.existsSync(hooksDir)).toBe(true);

    // Check gsd-check-update.js exists
    const updateHook = path.join(hooksDir, 'gsd-check-update.js');
    expect(fs.existsSync(updateHook)).toBe(true);
  });

  test('does NOT install gsd-statusline.js for Cursor', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const hooksDir = path.join(tempDir, '.cursor', 'hooks');
    const statuslineHook = path.join(hooksDir, 'gsd-statusline.js');
    expect(fs.existsSync(statuslineHook)).toBe(false);
  });
});

describe('Cursor install places commands as .md files', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('commands keep .md extension', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const commandsDir = path.join(tempDir, '.cursor', 'commands', 'gsd');

    // Find all files recursively
    function getAllFiles(dir, fileList = []) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const filePath = path.join(dir, file);
        if (fs.statSync(filePath).isDirectory()) {
          getAllFiles(filePath, fileList);
        } else {
          fileList.push(filePath);
        }
      }
      return fileList;
    }

    const allFiles = getAllFiles(commandsDir);
    const mdFiles = allFiles.filter(f => f.endsWith('.md'));
    const mdcFiles = allFiles.filter(f => f.endsWith('.mdc'));

    expect(mdFiles.length).toBeGreaterThan(0);
    expect(mdcFiles.length).toBe(0); // No .mdc files should exist
  });

  test('command files have .cursor/ paths', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const commandsDir = path.join(tempDir, '.cursor', 'commands', 'gsd');

    // Find a .md file and check its content
    function findFirstMdFile(dir) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const filePath = path.join(dir, file);
        if (fs.statSync(filePath).isDirectory()) {
          const found = findFirstMdFile(filePath);
          if (found) return found;
        } else if (file.endsWith('.md')) {
          return filePath;
        }
      }
      return null;
    }

    const mdFile = findFirstMdFile(commandsDir);
    expect(mdFile).not.toBeNull();

    const content = fs.readFileSync(mdFile, 'utf8');
    expect(content).toContain('.cursor/');
    expect(content).not.toContain('.claude/');
  });

  test('command files have proper content format', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const commandsDir = path.join(tempDir, '.cursor', 'commands', 'gsd');

    // Find a .md file and check its content
    function findFirstMdFile(dir) {
      const files = fs.readdirSync(dir);
      for (const file of files) {
        const filePath = path.join(dir, file);
        if (fs.statSync(filePath).isDirectory()) {
          const found = findFirstMdFile(filePath);
          if (found) return found;
        } else if (file.endsWith('.md')) {
          return filePath;
        }
      }
      return null;
    }

    const mdFile = findFirstMdFile(commandsDir);
    expect(mdFile).not.toBeNull();

    const content = fs.readFileSync(mdFile, 'utf8');

    // Commands should have content and not contain .claude/ paths
    expect(content.length).toBeGreaterThan(0);
    expect(content).not.toContain('~/.claude/');
  });
});

describe('Cursor install merges with existing hooks.json', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('preserves existing user hooks during install', () => {
    // Create .cursor directory with existing hooks.json
    const cursorDir = path.join(tempDir, '.cursor');
    fs.mkdirSync(cursorDir, { recursive: true });

    const existingHooks = {
      version: 1,
      hooks: {
        sessionStart: [
          {
            type: 'command',
            command: 'echo user-hook'
          }
        ]
      }
    };

    fs.writeFileSync(
      path.join(cursorDir, 'hooks.json'),
      JSON.stringify(existingHooks, null, 2)
    );

    // Run install
    runInstall(tempDir, ['--cursor', '--local']);

    // Check that hooks.json still contains user hook
    const hooksPath = path.join(cursorDir, 'hooks.json');
    const hooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));

    expect(hooks.version).toBe(1);
    expect(hooks.hooks.sessionStart).toBeDefined();
    expect(hooks.hooks.sessionStart.length).toBeGreaterThan(0);

    // Check for both user hook and GSD hook
    const commands = hooks.hooks.sessionStart.map(h => h.command);
    const hasUserHook = commands.some(c => c.includes('user-hook'));
    const hasGsdHook = commands.some(c => c.includes('gsd-check-update'));

    expect(hasUserHook).toBe(true);
    expect(hasGsdHook).toBe(true);
  });
});

describe('Cursor install produces valid hooks.json format', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('hooks.json has correct structure and camelCase events', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const hooksPath = path.join(tempDir, '.cursor', 'hooks.json');
    const hooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));

    // Check structure
    expect(hooks.version).toBe(1);
    expect(hooks.hooks).toBeDefined();
    expect(typeof hooks.hooks).toBe('object');

    // Check event names are camelCase (not PascalCase)
    const eventNames = Object.keys(hooks.hooks);
    for (const eventName of eventNames) {
      // camelCase starts with lowercase
      expect(eventName[0]).toBe(eventName[0].toLowerCase());
      // Should not have PascalCase events like SessionStart
      expect(eventName).not.toMatch(/^[A-Z]/);
    }

    // Check hook entries have command field
    for (const eventName of eventNames) {
      const entries = hooks.hooks[eventName];
      expect(Array.isArray(entries)).toBe(true);
      for (const entry of entries) {
        expect(entry.command).toBeDefined();
        expect(typeof entry.command).toBe('string');
      }
    }
  });
});

describe('Cursor agents are kept as .md files', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('agent files have .md extension', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const agentsDir = path.join(tempDir, '.cursor', 'agents');
    const files = fs.readdirSync(agentsDir);
    const gsdAgents = files.filter(f => f.startsWith('gsd-'));

    expect(gsdAgents.length).toBeGreaterThan(0);

    // All GSD agents should be .md files
    for (const agent of gsdAgents) {
      expect(agent).toMatch(/\.md$/);
    }
  });

  test('agent content has been processed (paths updated)', () => {
    runInstall(tempDir, ['--cursor', '--local']);

    const agentsDir = path.join(tempDir, '.cursor', 'agents');
    const files = fs.readdirSync(agentsDir);
    const gsdAgents = files.filter(f => f.startsWith('gsd-') && f.endsWith('.md'));

    expect(gsdAgents.length).toBeGreaterThan(0);

    // Check first agent has been processed (attribution removed, format converted)
    const agentPath = path.join(agentsDir, gsdAgents[0]);
    const content = fs.readFileSync(agentPath, 'utf8');

    // Agents reference .planning/ not runtime directories - this is correct
    // Just verify the file was written and is valid
    expect(content.length).toBeGreaterThan(0);

    // Should not have .claude/ paths (would be converted if present)
    expect(content).not.toContain('~/.claude/');
  });
});

describe('Cursor uninstall removes GSD files', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('removes commands/gsd/ directory', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    const commandsGsdDir = path.join(tempDir, '.cursor', 'commands', 'gsd');
    expect(fs.existsSync(commandsGsdDir)).toBe(true);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    expect(fs.existsSync(commandsGsdDir)).toBe(false);
  });

  test('removes extensions/gsd/ directory', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    const extensionsGsdDir = path.join(tempDir, '.cursor', 'extensions', 'gsd');
    expect(fs.existsSync(extensionsGsdDir)).toBe(true);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    expect(fs.existsSync(extensionsGsdDir)).toBe(false);
  });

  test('removes gsd-*.md agents', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    const agentsDir = path.join(tempDir, '.cursor', 'agents');
    const beforeFiles = fs.readdirSync(agentsDir);
    const beforeGsdAgents = beforeFiles.filter(f => f.startsWith('gsd-') && f.endsWith('.md'));
    expect(beforeGsdAgents.length).toBeGreaterThan(0);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    const afterFiles = fs.readdirSync(agentsDir);
    const afterGsdAgents = afterFiles.filter(f => f.startsWith('gsd-') && f.endsWith('.md'));
    expect(afterGsdAgents.length).toBe(0);
  });

  test('removes gsd-*.js hooks', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    const hooksDir = path.join(tempDir, '.cursor', 'hooks');
    const updateHook = path.join(hooksDir, 'gsd-check-update.js');
    expect(fs.existsSync(updateHook)).toBe(true);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    expect(fs.existsSync(updateHook)).toBe(false);
  });

  test('keeps .cursor/ directory after uninstall', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    const cursorDir = path.join(tempDir, '.cursor');
    expect(fs.existsSync(cursorDir)).toBe(true);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    // Directory should still exist (not deleted entirely)
    expect(fs.existsSync(cursorDir)).toBe(true);
  });
});

describe('Cursor uninstall preserves user content', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('preserves user rules', () => {
    // Create user rule BEFORE install
    const rulesDir = path.join(tempDir, '.cursor', 'rules');
    fs.mkdirSync(rulesDir, { recursive: true });
    fs.writeFileSync(path.join(rulesDir, 'my-rule.mdc'), 'User rule content');

    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    // User rule should still exist after install (GSD uses commands/ not rules/)
    expect(fs.existsSync(path.join(rulesDir, 'my-rule.mdc'))).toBe(true);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    // User rule should still exist after uninstall
    expect(fs.existsSync(path.join(rulesDir, 'my-rule.mdc'))).toBe(true);
  });

  test('preserves user agents', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    // Create user agent
    const agentsDir = path.join(tempDir, '.cursor', 'agents');
    fs.mkdirSync(agentsDir, { recursive: true });
    fs.writeFileSync(path.join(agentsDir, 'my-agent.md'), 'User agent content');

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    // User agent should still exist
    expect(fs.existsSync(path.join(agentsDir, 'my-agent.md'))).toBe(true);
  });

  test('preserves .cursor/ directory', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    const cursorDir = path.join(tempDir, '.cursor');

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    // Directory should still exist
    expect(fs.existsSync(cursorDir)).toBe(true);
  });
});

describe('Cursor uninstall cleans hooks.json', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('removes GSD hooks from hooks.json', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    // Add a user hook
    const hooksPath = path.join(tempDir, '.cursor', 'hooks.json');
    const hooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    hooks.hooks.sessionStart.push({
      type: 'command',
      command: 'echo my-custom-hook'
    });
    fs.writeFileSync(hooksPath, JSON.stringify(hooks, null, 2));

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    // Check hooks.json
    const afterHooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));

    // User hook should remain
    const hasUserHook = afterHooks.hooks.sessionStart?.some(h =>
      h.command.includes('my-custom-hook')
    );
    expect(hasUserHook).toBe(true);

    // GSD hook should be removed
    const hasGsdHook = afterHooks.hooks.sessionStart?.some(h =>
      h.command && h.command.includes('gsd-check-update')
    );
    expect(hasGsdHook).toBe(false);
  });

  test('hooks.json remains valid JSON after uninstall', () => {
    // Install
    runInstall(tempDir, ['--cursor', '--local']);

    // Uninstall
    runInstall(tempDir, ['--cursor', '--local', '--uninstall']);

    // Should be able to parse hooks.json
    const hooksPath = path.join(tempDir, '.cursor', 'hooks.json');
    expect(fs.existsSync(hooksPath)).toBe(true);

    const hooks = JSON.parse(fs.readFileSync(hooksPath, 'utf8'));
    expect(hooks).toBeDefined();
    expect(hooks.version).toBe(1);
  });
});

describe('--all flag includes Cursor runtime', () => {
  let tempDir;

  beforeEach(() => {
    tempDir = createTempDir();
  });

  afterEach(() => {
    if (tempDir && fs.existsSync(tempDir)) {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  test('creates all 4 runtime directories', () => {
    runInstall(tempDir, ['--all', '--local']);

    // Check all runtime directories were created
    expect(fs.existsSync(path.join(tempDir, '.cursor'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.claude'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.opencode'))).toBe(true);
    expect(fs.existsSync(path.join(tempDir, '.gemini'))).toBe(true);
  });

  test('Cursor directory has correct structure', () => {
    runInstall(tempDir, ['--all', '--local']);

    const cursorDir = path.join(tempDir, '.cursor');

    // Verify Cursor-specific structure
    expect(fs.existsSync(path.join(cursorDir, 'hooks.json'))).toBe(true);
    expect(fs.existsSync(path.join(cursorDir, 'commands', 'gsd'))).toBe(true);
    expect(fs.existsSync(path.join(cursorDir, 'extensions', 'gsd'))).toBe(true);
    expect(fs.existsSync(path.join(cursorDir, 'agents'))).toBe(true);
  });
});
