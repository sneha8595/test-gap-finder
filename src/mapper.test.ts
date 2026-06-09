import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'fs';
import path from 'path';
import { findTestGap } from './mapper.js';

const tempTestDir = path.resolve('./temp-testgap-test-repo');

beforeAll(() => {
  if (!fs.existsSync(tempTestDir)) {
    fs.mkdirSync(tempTestDir);
  }
  fs.mkdirSync(path.join(tempTestDir, 'src'));
  fs.mkdirSync(path.join(tempTestDir, 'src', 'components'));
  fs.mkdirSync(path.join(tempTestDir, 'src', 'utils'));

  // Source files
  fs.writeFileSync(path.join(tempTestDir, 'src', 'components', 'Button.tsx'), 'export const Button = () => {};');
  fs.writeFileSync(path.join(tempTestDir, 'src', 'utils', 'math.ts'), 'export const add = () => {};');

  // Test files
  fs.writeFileSync(path.join(tempTestDir, 'src', 'components', 'Button.test.tsx'), 'describe(...)');
});

afterAll(() => {
  if (fs.existsSync(tempTestDir)) {
    fs.rmSync(tempTestDir, { recursive: true, force: true });
  }
});

describe('Test Gap Finder mapper', () => {
  it('should map source files to test files and compute gap score', () => {
    const changedFiles = [
      'src/components/Button.tsx',
      'src/utils/math.ts'
    ];

    const report = findTestGap(tempTestDir, changedFiles);

    expect(report.files.length).toBe(2);

    const buttonStatus = report.files.find(f => f.sourceFile === 'src/components/Button.tsx');
    expect(buttonStatus?.hasTest).toBe(true);
    expect(buttonStatus?.testFileFound).toBe('src/components/Button.test.tsx');

    const mathStatus = report.files.find(f => f.sourceFile === 'src/utils/math.ts');
    expect(mathStatus?.hasTest).toBe(false);
    expect(mathStatus?.testFileFound).toBeNull();

    // 1 file tested, 1 file missing test = 50% gap score
    expect(report.gapScore).toBe(50);
  });
});
