#!/usr/bin/env node

/**
 * Test Runner for Enhanced Synthea CLI
 * 
 * This script runs comprehensive tests for the enhanced Synthea CLI features
 * including parameter display, preset management, and Gradle integration.
 */

const { TestScenarios } = require('./test-scenarios');
const chalk = require('chalk');
const path = require('path');

async function runTests() {
  console.log(chalk.blue('🚀 Starting Enhanced Synthea CLI Test Suite\n'));
  
  const testRunner = new TestScenarios();
  
  try {
    const report = await testRunner.runAllTests();
    
    // Save detailed report
    const reportPath = path.join(__dirname, `test-report-${Date.now()}.json`);
    await testRunner.saveTestReport(reportPath);
    
    console.log(chalk.blue('\n📋 Test Summary:'));
    console.log(`  Total: ${report.summary.total}`);
    console.log(`  Passed: ${chalk.green(report.summary.passed)}`);
    console.log(`  Failed: ${chalk.red(report.summary.failed)}`);
    console.log(`  Pass Rate: ${chalk.cyan(report.summary.passRate)}`);
    
    if (report.summary.failed > 0) {
      console.log(chalk.yellow('\n⚠️  Some tests failed. Check the detailed report for more information.'));
      console.log(chalk.gray(`Report saved to: ${reportPath}`));
      process.exit(1);
    } else {
      console.log(chalk.green('\n✅ All tests passed!'));
      console.log(chalk.gray(`Report saved to: ${reportPath}`));
    }
    
  } catch (error) {
    console.error(chalk.red('\n💥 Test suite execution failed:'));
    console.error(chalk.red(error.message));
    
    if (error.stack) {
      console.error(chalk.gray('\nStack trace:'));
      console.error(chalk.gray(error.stack));
    }
    
    process.exit(1);
  }
}

// Handle script arguments
const args = process.argv.slice(2);

if (args.includes('--help') || args.includes('-h')) {
  console.log(chalk.blue('Enhanced Synthea CLI Test Runner\n'));
  console.log('Usage: node run-tests.js [options]\n');
  console.log('Options:');
  console.log('  --help, -h     Show this help message');
  console.log('  --verbose, -v  Enable verbose output');
  console.log('\nThis script runs comprehensive tests for:');
  console.log('  • Rich parameter display functionality');
  console.log('  • Preset management operations');
  console.log('  • Gradle command generation');
  console.log('  • Parameter validation and conflict detection');
  console.log('  • End-to-end CLI workflows\n');
  process.exit(0);
}

// Set verbose mode if requested
if (args.includes('--verbose') || args.includes('-v')) {
  process.env.TEST_VERBOSE = 'true';
}

// Run the tests
runTests();