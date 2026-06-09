import fs from 'fs';
import path from 'path';

export interface FileTestStatus {
  sourceFile: string;
  testFileFound: string | null;
  hasTest: boolean;
}

export interface GapReport {
  files: FileTestStatus[];
  gapScore: number; // Percentage of changed source files without tests (0 to 100)
}

export function findTestGap(repoPath: string, files: string[]): GapReport {
  const sourceExtensions = ['.js', '.jsx', '.ts', '.tsx', '.py', '.go', '.rs'];
  const testExtensions = ['.test', '.spec', '_test', '_spec'];

  const sourceFiles = files.filter(file => {
    const ext = path.extname(file).toLowerCase();
    // Exclude existing test files from being marked as "missing tests"
    const isTest = testExtensions.some(t => file.includes(t)) || file.includes('__tests__') || file.includes('tests/');
    return sourceExtensions.includes(ext) && !isTest;
  });

  const results: FileTestStatus[] = sourceFiles.map(source => {
    const resolvedSource = path.resolve(repoPath, source);
    const dir = path.dirname(resolvedSource);
    const ext = path.extname(resolvedSource);
    const baseName = path.basename(resolvedSource, ext);

    const testFileFound = checkTestPaths(dir, baseName, ext, repoPath);

    return {
      sourceFile: source,
      testFileFound: testFileFound ? path.relative(repoPath, testFileFound) : null,
      hasTest: !!testFileFound
    };
  });

  const untestedCount = results.filter(r => !r.hasTest).length;
  const gapScore = results.length > 0 ? Math.round((untestedCount / results.length) * 100) : 0;

  return {
    files: results,
    gapScore
  };
}

function checkTestPaths(dir: string, baseName: string, ext: string, repoPath: string): string | null {
  // Common test extensions to check
  const testExtensions = [
    `.test${ext}`,
    `.spec${ext}`,
    `_test${ext}`
  ];

  // 1. Check same directory: e.g. src/components/Button.test.tsx
  for (const tExt of testExtensions) {
    const p = path.join(dir, baseName + tExt);
    if (fs.existsSync(p) && fs.statSync(p).isFile()) {
      return p;
    }
  }

  // 2. Check sibling __tests__ folder: e.g. src/components/__tests__/Button.tsx or Button.test.tsx
  const subtestDirs = ['__tests__', 'tests'];
  for (const subDir of subtestDirs) {
    const testDir = path.join(dir, subDir);
    if (fs.existsSync(testDir) && fs.statSync(testDir).isDirectory()) {
      // Check exact name inside test folder
      const exactPath = path.join(testDir, baseName + ext);
      if (fs.existsSync(exactPath) && fs.statSync(exactPath).isFile()) {
        return exactPath;
      }
      // Check test extensions inside test folder
      for (const tExt of testExtensions) {
        const testPath = path.join(testDir, baseName + tExt);
        if (fs.existsSync(testPath) && fs.statSync(testPath).isFile()) {
          return testPath;
        }
      }
    }
  }

  // 3. Check project root tests directory: e.g. tests/components/Button.test.tsx
  const relativeDir = path.relative(repoPath, dir);
  const rootTestsDir = path.join(repoPath, 'tests', relativeDir);
  if (fs.existsSync(rootTestsDir) && fs.statSync(rootTestsDir).isDirectory()) {
    for (const tExt of testExtensions) {
      const p = path.join(rootTestsDir, baseName + tExt);
      if (fs.existsSync(p) && fs.statSync(p).isFile()) {
        return p;
      }
    }
  }

  return null;
}
