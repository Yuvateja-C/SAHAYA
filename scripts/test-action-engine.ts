import { runActionEngineTests } from '../src/lib/action-engine/__tests__/generateActions.test';

console.log('\n========================================================');
console.log('  SAHAYA ACTION & SUPPORT NAVIGATOR ENGINE TESTS');
console.log('========================================================\n');

const testRun = runActionEngineTests();

testRun.results.forEach((r, idx) => {
  const status = r.pass ? '✓ PASS' : '✗ FAIL';
  console.log(`${idx + 1}. [${status}] ${r.name}`);
  if (r.details) {
    console.log(`   Details: ${r.details}`);
  }
});

console.log('\n--------------------------------------------------------');
console.log(`Total: ${testRun.total} | Passed: ${testRun.passed} | Failed: ${testRun.failed}`);
console.log('--------------------------------------------------------\n');

if (testRun.failed > 0) {
  process.exit(1);
} else {
  process.exit(0);
}
