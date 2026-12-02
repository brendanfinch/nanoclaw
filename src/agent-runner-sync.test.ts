import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { syncAgentRunnerSource } from './agent-runner-sync.js';

let root: string;
let src: string;
let dst: string;

const write = (file: string, body: string, mtime?: Date) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, body);
  if (mtime) fs.utimesSync(file, mtime, mtime);
};

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'runner-sync-'));
  src = path.join(root, 'src');
  dst = path.join(root, 'dst');
});

afterEach(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

describe('syncAgentRunnerSource', () => {
  it('creates the group copy on first run', () => {
    write(path.join(src, 'index.ts'), 'v1');
    write(path.join(src, 'lib', 'util.ts'), 'util');

    const copied = syncAgentRunnerSource(src, dst);

    expect(copied.sort()).toEqual(['index.ts', path.join('lib', 'util.ts')]);
    expect(fs.readFileSync(path.join(dst, 'index.ts'), 'utf-8')).toBe('v1');
  });

  it('refreshes a stale group copy when the project file is newer', () => {
    write(path.join(dst, 'index.ts'), 'old', new Date('2026-08-01'));
    write(path.join(src, 'index.ts'), 'fixed', new Date('2026-09-12'));

    expect(syncAgentRunnerSource(src, dst)).toEqual(['index.ts']);
    expect(fs.readFileSync(path.join(dst, 'index.ts'), 'utf-8')).toBe('fixed');
  });

  it('keeps a group edit that is newer than the project file', () => {
    write(path.join(src, 'index.ts'), 'project', new Date('2026-09-12'));
    write(path.join(dst, 'index.ts'), 'group edit', new Date('2026-10-01'));
    write(path.join(dst, 'extra.ts'), 'group only');

    expect(syncAgentRunnerSource(src, dst)).toEqual([]);
    expect(fs.readFileSync(path.join(dst, 'index.ts'), 'utf-8')).toBe(
      'group edit',
    );
    expect(fs.existsSync(path.join(dst, 'extra.ts'))).toBe(true);
  });

  it('is a no-op on the second run', () => {
    write(path.join(src, 'index.ts'), 'v1');
    syncAgentRunnerSource(src, dst);
    expect(syncAgentRunnerSource(src, dst)).toEqual([]);
  });

  it('does nothing when the project source is missing', () => {
    expect(syncAgentRunnerSource(path.join(root, 'nope'), dst)).toEqual([]);
  });
});
