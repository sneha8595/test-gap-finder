import { execSync } from 'child_process';
export function getChangedFiles(repoPath, compareBranch = '') {
    try {
        const cmd = compareBranch
            ? `git diff --name-only ${compareBranch}`
            : 'git diff --name-only HEAD';
        const output = execSync(cmd, { cwd: repoPath, encoding: 'utf8' }).trim();
        if (!output)
            return [];
        return output.split('\n').map(f => f.trim()).filter(Boolean);
    }
    catch {
        // Fallback: Check status for untracked/unstaged files if diff fails
        try {
            const statusOutput = execSync('git status --porcelain', { cwd: repoPath, encoding: 'utf8' }).trim();
            if (!statusOutput)
                return [];
            return statusOutput.split('\n').map(line => {
                // Line starts with e.g. " M filename" or "?? filename"
                return line.slice(3).trim();
            }).filter(Boolean);
        }
        catch {
            return [];
        }
    }
}
