#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import { getChangedFiles } from './diff.js';
import { findTestGap } from './mapper.js';
const program = new Command();
program
    .name('test-gap-finder')
    .description('Finds changed files in a git diff that lack corresponding unit tests.')
    .version('1.0.0')
    .argument('[repo-path]', 'Path to the git repository to scan', '.')
    .option('-c, --compare <branch>', 'Branch/commit to run git diff against (defaults to unstaged HEAD)')
    .action((repoPath, options) => {
    const absolutePath = path.resolve(repoPath);
    if (!fs.existsSync(absolutePath)) {
        console.error(chalk.red(`Error: Path does not exist: ${absolutePath}`));
        process.exit(1);
    }
    // Check git repo
    if (!fs.existsSync(path.join(absolutePath, '.git'))) {
        console.error(chalk.red('Error: Path is not a Git repository root.'));
        process.exit(1);
    }
    try {
        const changedFiles = getChangedFiles(absolutePath, options.compare);
        if (changedFiles.length === 0) {
            console.log(chalk.green('No modified files detected in git diff.'));
            process.exit(0);
        }
        const report = findTestGap(absolutePath, changedFiles);
        console.log('\n' + chalk.bold.cyan('========================================='));
        console.log(chalk.bold.cyan('           TEST GAP FINDER REPORT        '));
        console.log(chalk.bold.cyan('=========================================\n'));
        console.log(`- Total Files Changed: ${changedFiles.length}`);
        console.log(`- Code Source Files Checked: ${report.files.length}`);
        let gapColor = chalk.green;
        if (report.gapScore >= 50)
            gapColor = chalk.red;
        else if (report.gapScore >= 20)
            gapColor = chalk.yellow;
        console.log(`- Test Gap Score: ${gapColor(report.gapScore + '% untested')}\n`);
        if (report.files.length === 0) {
            console.log(chalk.green('No source files require testing in this diff.'));
            process.exit(0);
        }
        console.log(chalk.bold.cyan('Test Coverage Status:'));
        report.files.forEach(f => {
            if (f.hasTest) {
                console.log(`  ${chalk.green('✓')} ${f.sourceFile}`);
                console.log(`     ${chalk.gray('↳ Test:')} ${chalk.green(f.testFileFound)}`);
            }
            else {
                console.log(`  ${chalk.red('✗')} ${f.sourceFile}`);
                console.log(`     ${chalk.gray('↳ Test:')} ${chalk.red('MISSING TEST FILE')}`);
            }
        });
        console.log();
        if (report.gapScore > 0) {
            console.log(chalk.yellow(`⚠️ Warning: You have test gaps! We recommend writing tests for the flagged files before merging.`));
        }
        else {
            console.log(chalk.green(`🎉 Perfect! All modified source files have corresponding tests.`));
        }
    }
    catch (err) {
        console.error(chalk.red(`Failed to analyze test gaps: ${err.message}`));
        process.exit(1);
    }
});
program.parse(process.argv);
