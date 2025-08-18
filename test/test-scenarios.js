/**
 * Comprehensive Test Scenarios for Enhanced Synthea CLI
 * 
 * This module provides automated test scenarios for validating:
 * 1. Rich parameter display functionality
 * 2. Preset management operations
 * 3. Gradle command generation and execution
 * 4. Parameter validation and conflict detection
 * 5. End-to-end workflows
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs-extra');
const chalk = require('chalk');

class TestScenarios {
  constructor() {
    this.testResults = [];
    this.cliPath = path.join(__dirname, '..', 'bin', 'synthea-cli.js');
    this.testDataDir = path.join(__dirname, 'test-data');
    this.presetTestDir = path.join(__dirname, 'preset-tests');
    
    this.setupTestEnvironment();
  }

  /**
   * Setup test environment
   */
  async setupTestEnvironment() {
    await fs.ensureDir(this.testDataDir);
    await fs.ensureDir(this.presetTestDir);
  }

  /**
   * Run all test scenarios
   * @returns {Promise<object>} Test results summary
   */
  async runAllTests() {
    console.log(chalk.blue('🧪 Running Enhanced Synthea CLI Test Scenarios\n'));

    const testSuites = [
      () => this.testParameterDisplay(),
      () => this.testPresetManagement(),
      () => this.testGradleCommandGeneration(),
      () => this.testParameterValidation(),
      () => this.testParameterConflicts(),
      () => this.testPresetWithOverrides(),
      () => this.testDryRunMode(),
      () => this.testHelpCommands(),
      () => this.testConfigurationManagement(),
      () => this.testErrorHandling()
    ];

    for (const testSuite of testSuites) {
      try {
        await testSuite();
      } catch (error) {
        this.recordTestResult('ERROR', 'Test Suite Error', error.message, false);
      }
    }

    return this.generateTestReport();
  }

  /**
   * Test rich parameter display functionality
   */
  async testParameterDisplay() {
    console.log(chalk.yellow('Testing Parameter Display...'));

    // Test 1: Show all parameters
    this.runCliTest(
      'Show All Parameters',
      `node "${this.cliPath}" generate 10 --show-params --dry-run`,
      (output) => {
        return output.includes('Parameter Overview') &&
               output.includes('Execution Summary') &&
               output.includes('Gradle Command Preview');
      }
    );

    // Test 2: Show only changed parameters
    this.runCliTest(
      'Show Changed Parameters',
      `node "${this.cliPath}" generate 10 --population 50 --gender M --show-changed --dry-run`,
      (output) => {
        return output.includes('population') &&
               output.includes('gender') &&
               output.includes('USER_INPUT');
      }
    );

    // Test 3: Show defaults included
    this.runCliTest(
      'Show Parameters with Defaults',
      `node "${this.cliPath}" generate 10 --show-defaults --dry-run`,
      (output) => {
        return output.includes('DEFAULT') &&
               output.includes('parameters');
      }
    );
  }

  /**
   * Test preset management functionality
   */
  async testPresetManagement() {
    console.log(chalk.yellow('Testing Preset Management...'));

    const presetName = 'test-preset-' + Date.now();

    // Test 1: Create preset
    this.runCliTest(
      'Create Preset',
      `node "${this.cliPath}" preset create ${presetName} --description "Test preset" --tags "test,automation"`,
      (output) => {
        return output.includes('Created preset') && output.includes(presetName);
      }
    );

    // Test 2: List presets
    this.runCliTest(
      'List Presets',
      `node "${this.cliPath}" preset list`,
      (output) => {
        return output.includes('Available Presets') || output.includes('No presets found');
      }
    );

    // Test 3: Show preset details
    this.runCliTest(
      'Show Preset Details',
      `node "${this.cliPath}" preset show ${presetName}`,
      (output) => {
        return output.includes(`Preset: ${presetName}`) &&
               output.includes('Description:') &&
               output.includes('Parameters:');
      }
    );

    // Test 4: Export preset
    const exportPath = path.join(this.presetTestDir, `${presetName}.json`);
    this.runCliTest(
      'Export Preset',
      `node "${this.cliPath}" preset export ${presetName} "${exportPath}"`,
      (output) => {
        return output.includes('Exported preset') && fs.existsSync(exportPath);
      }
    );

    // Test 5: Import preset
    const importName = `imported-${presetName}`;
    this.runCliTest(
      'Import Preset',
      `node "${this.cliPath}" preset import "${exportPath}" --name ${importName}`,
      (output) => {
        return output.includes('Imported preset') && output.includes(importName);
      }
    );

    // Test 6: Delete preset
    this.runCliTest(
      'Delete Preset',
      `node "${this.cliPath}" preset delete ${presetName} --force`,
      (output) => {
        return output.includes('Deleted preset') && output.includes(presetName);
      }
    );

    // Cleanup
    try {
      if (fs.existsSync(exportPath)) {
        await fs.remove(exportPath);
      }
    } catch (error) {
      console.warn('Cleanup warning:', error.message);
    }
  }

  /**
   * Test Gradle command generation
   */
  async testGradleCommandGeneration() {
    console.log(chalk.yellow('Testing Gradle Command Generation...'));

    // Test 1: Basic command generation
    this.runCliTest(
      'Basic Gradle Command',
      `node "${this.cliPath}" generate 5 --state California --dry-run`,
      (output) => {
        return output.includes('gradlew') &&
               output.includes('-Params=') &&
               output.includes('California');
      }
    );

    // Test 2: Complex parameter command
    this.runCliTest(
      'Complex Parameter Command',
      `node "${this.cliPath}" generate 100 --gender F --age 25-65 --seed 12345 --dry-run`,
      (output) => {
        return output.includes('-g') &&
               output.includes('-a') &&
               output.includes('-s') &&
               output.includes('12345');
      }
    );

    // Test 3: Multiple exporters
    this.runCliTest(
      'Multiple Exporters Command',
      `node "${this.cliPath}" generate 10 --exporter fhir,csv,text --dry-run`,
      (output) => {
        return output.includes('exporter') &&
               (output.includes('fhir') || output.includes('csv'));
      }
    );
  }

  /**
   * Test parameter validation
   */
  async testParameterValidation() {
    console.log(chalk.yellow('Testing Parameter Validation...'));

    // Test 1: Invalid population (negative)
    this.runCliTest(
      'Invalid Population (Negative)',
      `node "${this.cliPath}" generate -5 --dry-run`,
      (output) => {
        return output.includes('validation') || output.includes('invalid') || output.includes('error');
      },
      true // Expect failure
    );

    // Test 2: Invalid gender
    this.runCliTest(
      'Invalid Gender',
      `node "${this.cliPath}" generate 10 --gender X --dry-run`,
      (output) => {
        return output.includes('validation') || output.includes('invalid') || output.includes('error');
      },
      true // Expect failure
    );

    // Test 3: Invalid age range format
    this.runCliTest(
      'Invalid Age Range',
      `node "${this.cliPath}" generate 10 --age "invalid-age" --dry-run`,
      (output) => {
        return output.includes('validation') || output.includes('invalid') || output.includes('error');
      },
      true // Expect failure
    );

    // Test 4: Valid parameters
    this.runCliTest(
      'Valid Parameters',
      `node "${this.cliPath}" generate 10 --gender M --age 30-50 --seed 12345 --dry-run`,
      (output) => {
        return output.includes('Dry run completed') || output.includes('Command Preview');
      }
    );
  }

  /**
   * Test parameter conflicts
   */
  async testParameterConflicts() {
    console.log(chalk.yellow('Testing Parameter Conflicts...'));

    // Test 1: Mutually exclusive parameters (would need actual conflicting params)
    // This is a conceptual test - actual conflicts depend on parameter definitions
    this.runCliTest(
      'Parameter Conflict Detection',
      `node "${this.cliPath}" generate 10 --dry-run`,
      (output) => {
        // Test passes if no errors occur (no conflicts in basic command)
        return !output.includes('error') || output.includes('Dry run completed');
      }
    );
  }

  /**
   * Test preset with parameter overrides
   */
  async testPresetWithOverrides() {
    console.log(chalk.yellow('Testing Preset with Overrides...'));

    // Create a test preset first
    const presetName = 'override-test-' + Date.now();
    
    this.runCliTest(
      'Create Override Test Preset',
      `node "${this.cliPath}" preset create ${presetName} --description "Override test preset"`,
      (output) => {
        return output.includes('Created preset');
      }
    );

    // Test using preset with overrides
    this.runCliTest(
      'Use Preset with Overrides',
      `node "${this.cliPath}" generate --preset ${presetName} --population 25 --gender F --dry-run`,
      (output) => {
        return output.includes('Applied preset') &&
               output.includes('population') &&
               output.includes('25');
      }
    );

    // Cleanup
    this.runCliTest(
      'Cleanup Override Test Preset',
      `node "${this.cliPath}" preset delete ${presetName} --force`,
      (output) => {
        return output.includes('Deleted preset');
      }
    );
  }

  /**
   * Test dry run mode
   */
  async testDryRunMode() {
    console.log(chalk.yellow('Testing Dry Run Mode...'));

    // Test 1: Basic dry run
    this.runCliTest(
      'Basic Dry Run',
      `node "${this.cliPath}" generate 10 --dry-run`,
      (output) => {
        return output.includes('Dry run completed') &&
               output.includes('Command Preview') &&
               !output.includes('Patient generation completed');
      }
    );

    // Test 2: Dry run with parameters
    this.runCliTest(
      'Dry Run with Parameters',
      `node "${this.cliPath}" generate 50 --state Texas --gender M --dry-run`,
      (output) => {
        return output.includes('Texas') &&
               output.includes('gender') &&
               output.includes('Dry run completed');
      }
    );
  }

  /**
   * Test help commands
   */
  async testHelpCommands() {
    console.log(chalk.yellow('Testing Help Commands...'));

    // Test 1: Basic help
    this.runCliTest(
      'Basic Help',
      `node "${this.cliPath}" --help`,
      (output) => {
        return output.includes('Usage:') &&
               output.includes('Commands:') &&
               output.includes('generate');
      }
    );

    // Test 2: Generate help
    this.runCliTest(
      'Generate Command Help',
      `node "${this.cliPath}" generate --help`,
      (output) => {
        return output.includes('Generate synthetic patient') &&
               output.includes('Options:') &&
               output.includes('population');
      }
    );

    // Test 3: Preset help
    this.runCliTest(
      'Preset Command Help',
      `node "${this.cliPath}" preset --help`,
      (output) => {
        return output.includes('Manage parameter presets') &&
               output.includes('Commands:') &&
               output.includes('create');
      }
    );
  }

  /**
   * Test configuration management
   */
  async testConfigurationManagement() {
    console.log(chalk.yellow('Testing Configuration Management...'));

    // Test 1: Show config
    this.runCliTest(
      'Show Configuration',
      `node "${this.cliPath}" config show`,
      (output) => {
        return output.includes('Configuration') &&
               output.includes('Synthea Path');
      }
    );

    // Test 2: Config validation
    this.runCliTest(
      'Configuration Validation',
      `node "${this.cliPath}" config validate`,
      (output) => {
        // Test passes if it doesn't crash (validation might fail if Synthea not installed)
        return output.includes('validation') || output.includes('valid') || output.includes('failed');
      }
    );
  }

  /**
   * Test error handling
   */
  async testErrorHandling() {
    console.log(chalk.yellow('Testing Error Handling...'));

    // Test 1: Invalid command
    this.runCliTest(
      'Invalid Command',
      `node "${this.cliPath}" invalid-command`,
      (output) => {
        return output.includes('error') || output.includes('Unknown command') || output.includes('help');
      },
      true // Expect failure
    );

    // Test 2: Missing preset
    this.runCliTest(
      'Missing Preset',
      `node "${this.cliPath}" preset show non-existent-preset`,
      (output) => {
        return output.includes('not found') || output.includes('error');
      },
      true // Expect failure
    );

    // Test 3: Invalid preset name
    this.runCliTest(
      'Invalid Preset Name',
      `node "${this.cliPath}" preset create "invalid/name*" --description "Invalid"`,
      (output) => {
        return output.includes('invalid') || output.includes('error');
      },
      true // Expect failure
    );
  }

  /**
   * Run a CLI test and record results
   * @param {string} testName - Name of the test
   * @param {string} command - CLI command to execute
   * @param {function} validator - Function to validate output
   * @param {boolean} expectFailure - Whether command is expected to fail
   */
  runCliTest(testName, command, validator, expectFailure = false) {
    try {
      const output = execSync(command, { 
        encoding: 'utf8',
        stdio: 'pipe',
        timeout: 30000 // 30 second timeout
      });
      
      const isValid = validator(output);
      const success = expectFailure ? !isValid : isValid;
      
      this.recordTestResult('PASS', testName, command, success, output);
      
      if (success) {
        console.log(chalk.green(`  ✅ ${testName}`));
      } else {
        console.log(chalk.red(`  ❌ ${testName}`));
        console.log(chalk.gray(`     Command: ${command}`));
        console.log(chalk.gray(`     Expected failure: ${expectFailure}`));
      }
      
    } catch (error) {
      const isExpectedFailure = expectFailure && error.status !== 0;
      const success = isExpectedFailure ? validator(error.stdout || error.stderr || '') : false;
      
      this.recordTestResult('FAIL', testName, command, success, error.message);
      
      if (success) {
        console.log(chalk.green(`  ✅ ${testName} (Expected failure)`));
      } else {
        console.log(chalk.red(`  ❌ ${testName}`));
        console.log(chalk.gray(`     Command: ${command}`));
        console.log(chalk.gray(`     Error: ${error.message}`));
      }
    }
  }

  /**
   * Record test result
   * @param {string} status - Test status
   * @param {string} testName - Test name
   * @param {string} command - Command executed
   * @param {boolean} success - Whether test succeeded
   * @param {string} output - Command output or error
   */
  recordTestResult(status, testName, command, success, output = '') {
    this.testResults.push({
      status,
      testName,
      command,
      success,
      output: output.substring(0, 500), // Limit output length
      timestamp: new Date().toISOString()
    });
  }

  /**
   * Generate comprehensive test report
   * @returns {object} Test report summary
   */
  generateTestReport() {
    const total = this.testResults.length;
    const passed = this.testResults.filter(result => result.success).length;
    const failed = total - passed;
    const passRate = total > 0 ? (passed / total * 100).toFixed(1) : 0;

    const report = {
      summary: {
        total,
        passed,
        failed,
        passRate: `${passRate}%`
      },
      results: this.testResults,
      timestamp: new Date().toISOString()
    };

    // Display summary
    console.log(chalk.blue('\n📊 Test Results Summary:'));
    console.log(chalk.yellow('Total Tests:'), total);
    console.log(chalk.green('Passed:'), passed);
    console.log(chalk.red('Failed:'), failed);
    console.log(chalk.cyan('Pass Rate:'), `${passRate}%`);

    if (failed > 0) {
      console.log(chalk.red('\n❌ Failed Tests:'));
      this.testResults
        .filter(result => !result.success)
        .forEach(result => {
          console.log(chalk.red(`  - ${result.testName}`));
          console.log(chalk.gray(`    Command: ${result.command}`));
        });
    }

    return report;
  }

  /**
   * Save test report to file
   * @param {string} outputPath - Output file path
   * @returns {Promise<void>}
   */
  async saveTestReport(outputPath) {
    const report = this.generateTestReport();
    await fs.writeJson(outputPath, report, { spaces: 2 });
    console.log(chalk.blue(`\n📁 Test report saved to: ${outputPath}`));
  }
}

// Export for use in other modules
module.exports = { TestScenarios };

// Run tests if called directly
if (require.main === module) {
  const testRunner = new TestScenarios();
  
  testRunner.runAllTests()
    .then(async (report) => {
      const reportPath = path.join(__dirname, `test-report-${Date.now()}.json`);
      await testRunner.saveTestReport(reportPath);
      
      console.log(chalk.green('\n🎉 Test execution completed!'));
      process.exit(report.summary.failed > 0 ? 1 : 0);
    })
    .catch((error) => {
      console.error(chalk.red('💥 Test execution failed:'), error.message);
      process.exit(1);
    });
}