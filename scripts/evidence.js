import { readFile, writeFile, mkdir } from 'node:fs/promises';
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const lint = await json('artifacts/eslint.json');
const unit = await json('artifacts/unit-results.json');
const integration = await json('artifacts/integration-results.json');
const coverage = (await json('coverage/unit/coverage-summary.json')).total;
const pkg = await json('package.json');
const summary = {
  date: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }),
  command: 'npm run build; npm run lint:report; npm run test:unit; npm run test:integration (PostgreSQL 16)',
  versions: { node: process.version, eslint: pkg.devDependencies.eslint, jest: pkg.devDependencies.jest },
  lint: { files: lint.length, errors: lint.reduce((n, x) => n + x.errorCount, 0), warnings: lint.reduce((n, x) => n + x.warningCount, 0) },
  unit: { total: unit.numTotalTests, passed: unit.numPassedTests, failed: unit.numFailedTests },
  integration: { total: integration.numTotalTests, passed: integration.numPassedTests, skipped: integration.numPendingTests, failed: integration.numFailedTests },
  businessCoverage: { statements: coverage.statements, branches: coverage.branches, functions: coverage.functions, lines: coverage.lines },
};
if (summary.lint.errors || summary.lint.warnings || summary.unit.failed || summary.integration.failed || summary.integration.skipped) throw new Error('Evidence requires all checks passing with real PostgreSQL');
await mkdir('docs/backend', { recursive: true });
await writeFile('docs/backend/verification.json', JSON.stringify(summary, null, 2) + '\n');
await writeFile('pa/PA5/src_latex/sections/backend-test-metrics.tex', [
  '\\begin{center}', '\\begin{tabular}{|l|r|}', '\\hline',
  'Business-layer unit tests passed & ' + summary.unit.passed + '/' + summary.unit.total + ' \\\\ \\hline',
  'Statement coverage & ' + coverage.statements.covered + '/' + coverage.statements.total + ' (' + coverage.statements.pct + '\\%) \\\\ \\hline',
  'Branch coverage & ' + coverage.branches.covered + '/' + coverage.branches.total + ' (' + coverage.branches.pct + '\\%) \\\\ \\hline',
  'PostgreSQL integration/concurrency tests & ' + summary.integration.passed + '/' + summary.integration.total + ' \\\\ \\hline',
  '\\end{tabular}', '\\end{center}', '',
].join('\n'));
await writeFile('artifacts/lint.html', `<!doctype html><html><head><meta charset="utf-8"><title>ESLint verification</title>
<style>body{font:22px system-ui;margin:60px;color:#152941;background:#f5f7fb}main{background:white;padding:44px;border:1px solid #dce1e8;border-radius:12px}h1{margin-top:0}strong{color:#08714a}pre{font:18px monospace;line-height:1.7}small{font-size:16px}</style></head>
<body><main><h1>LOSTANDFOUND · ESLint</h1><p>Actual local run · ${summary.date}</p><pre>npm run lint:report\nESLint ${summary.versions.eslint}\n\nSource / scripts / tests: ${summary.lint.files} files\nErrors: ${summary.lint.errors}\nWarnings: ${summary.lint.warnings}</pre><p><strong>PASS</strong> · Zero errors and warnings</p><small>Source: artifacts/eslint.json · CI publishes the complete JSON artifact.</small></main></body></html>`);
console.log(JSON.stringify(summary));
