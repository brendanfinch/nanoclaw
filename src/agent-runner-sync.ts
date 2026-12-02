import fs from 'fs';
import path from 'path';

/**
 * Keep a group's private copy of the agent-runner source in step with the
 * project's copy.
 *
 * Each group gets its own writable copy of container/agent-runner/src so its
 * agent can customize it. That copy used to be made once and never refreshed,
 * so fixes to the runner (e.g. passing a group's .mcp.json servers to the SDK)
 * never reached groups that already existed.
 *
 * A file is copied when it is missing from the group's copy or when the
 * project's version is newer. A group's own edit survives until the project
 * changes that same file. Files that exist only in the group's copy are left
 * alone. Returns the relative paths that were copied.
 */
export function syncAgentRunnerSource(
  srcDir: string,
  dstDir: string,
): string[] {
  const copied: string[] = [];
  if (!fs.existsSync(srcDir)) return copied;

  const walk = (rel: string): void => {
    const srcPath = path.join(srcDir, rel);
    for (const entry of fs.readdirSync(srcPath, { withFileTypes: true })) {
      const childRel = path.join(rel, entry.name);
      if (entry.isDirectory()) {
        walk(childRel);
        continue;
      }
      if (!entry.isFile()) continue;
      const from = path.join(srcDir, childRel);
      const to = path.join(dstDir, childRel);
      const needsCopy =
        !fs.existsSync(to) ||
        fs.statSync(from).mtimeMs > fs.statSync(to).mtimeMs;
      if (needsCopy) {
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
        copied.push(childRel);
      }
    }
  };

  walk('');
  return copied;
}
