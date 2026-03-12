#!/usr/bin/env node

/**
 * Quick Medical Analytics Demo
 * Runs 12 months of simulation to demonstrate comprehensive analytics
 */

const { RealTimeDiseaseSimulator } = require('./RealTimeDiseaseSimulator');
const chalk = require('chalk');
const fs = require('fs-extra');

async function demonstrateAnalytics() {
  console.log(chalk.blue.bold('🔬 Francesco\'s Medical Analytics Demonstration'));
  console.log(chalk.blue('═'.repeat(60)));
  console.log(chalk.green('⚡ Rapidly simulating 12+ months to show analytics'));
  console.log(chalk.yellow('📊 Watch comprehensive medical reports being generated!'));
  console.log(chalk.blue('═'.repeat(60)));
  
  const simulator = new RealTimeDiseaseSimulator();
  
  // Override time config for rapid demonstration
  simulator.timeConfig = {
    minutesPerMonth: 0.1,     // Very fast - 0.1 seconds per month
    monthsPerYear: 12,
    hoursPerYear: 1
  };
  
  try {
    // Start simulation
    const populationFile = 'uk-population-100-2026-03-11T20-54-05.json';
    const outputDir = './analytics_demo';
    
    await fs.ensureDir(outputDir);
    simulator.outputDir = outputDir;
    simulator.simulationStart = new Date();
    
    // Initialize tracking for comprehensive analytics
    simulator.yearlyIncidence = {};
    simulator.epidemiologicalHistory = [];
    
    simulator.population = await simulator.loadAndInitializePopulation(populationFile);
    simulator.assignLifestyleRiskFactors();
    
    console.log(chalk.cyan(`✅ Loaded ${simulator.population.length} UK patients`));
    console.log(chalk.cyan('🚀 Starting rapid 15-month simulation...'));
    
    // Run 15 months to generate at least 1 full year of analytics
    for (let month = 0; month < 15; month++) {
      simulator.currentCycle = month;
      
      await simulator.runMonthCycle();
      
      // Show progress every few months
      if (month % 3 === 0) {
        const living = simulator.population.filter(p => p.status === 'alive');
        const year = Math.floor(month / 12);
        const monthInYear = month % 12;
        
        console.log(chalk.cyan(`📅 Year ${year}, Month ${monthInYear + 1}: ${living.length} patients alive`));
      }
      
      // Generate yearly analytics when completing a year
      if (month > 0 && month % 12 === 0) {
        await simulator.saveYearlySnapshot();
      }
    }
    
    // Generate final report
    await simulator.generateFinalReport();
    
    console.log(chalk.green.bold('\n✅ Analytics Demonstration Complete!'));
    console.log(chalk.cyan('📁 Check the analytics_demo/ folder for:'));
    console.log(chalk.yellow('   📊 medical_report_year_X.json - Comprehensive medical analytics'));
    console.log(chalk.yellow('   📝 medical_summary_year_X.txt - Human-readable summaries'));
    console.log(chalk.yellow('   📸 snapshots/year_XX.json - Detailed population snapshots'));
    console.log(chalk.yellow('   📋 final_report.json - Complete simulation summary'));
    
    // Show a sample of what was generated
    await showSampleAnalytics(outputDir);
    
  } catch (error) {
    console.error(chalk.red.bold('❌ Demo failed:'), error.message);
    console.error(error.stack);
  }
}

async function showSampleAnalytics(outputDir) {
  console.log(chalk.blue.bold('\n📊 Sample Analytics Generated:'));
  
  try {
    // Show files generated
    const files = await fs.readdir(outputDir);
    console.log(chalk.cyan('\n📁 Generated files:'));
    files.forEach(file => {
      console.log(chalk.gray(`   ${file}`));
    });
    
    // Show sample from medical summary if it exists
    const summaryFiles = files.filter(f => f.startsWith('medical_summary_'));
    if (summaryFiles.length > 0) {
      const summaryPath = `${outputDir}/${summaryFiles[0]}`;
      const summary = await fs.readFile(summaryPath, 'utf8');
      console.log(chalk.blue.bold('\n📝 Sample Medical Summary:'));
      console.log(chalk.gray(summary.substring(0, 800) + '...'));
    }
    
    // Show sample analytics data
    const reportFiles = files.filter(f => f.startsWith('medical_report_'));
    if (reportFiles.length > 0) {
      const reportPath = `${outputDir}/${reportFiles[0]}`;
      const report = JSON.parse(await fs.readFile(reportPath, 'utf8'));
      
      console.log(chalk.blue.bold('\n📈 Sample Disease Analytics:'));
      if (report.detailedAnalytics?.diseaseAnalysis?.prevalence) {
        const diseases = Object.entries(report.detailedAnalytics.diseaseAnalysis.prevalence)
          .slice(0, 3);
        diseases.forEach(([disease, data]) => {
          console.log(chalk.yellow(`   ${disease}: ${data.cases} cases (${data.percentage})`));
        });
      }
      
      console.log(chalk.blue.bold('\n👥 Sample Demographics:'));
      if (report.detailedAnalytics?.demographics?.demographics?.total) {
        const demo = report.detailedAnalytics.demographics.demographics.total;
        console.log(chalk.yellow(`   Living: ${demo.living}, Mortality Rate: ${demo.mortalityRate}`));
      }
    }
    
  } catch (error) {
    console.log(chalk.red('   Could not read sample data'));
  }
}

// Run the demonstration
demonstrateAnalytics().catch(console.error);