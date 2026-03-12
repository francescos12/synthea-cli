#!/usr/bin/env node

/**
 * Real Clinical Data Integration System
 * Integrates real anonymous clinical datasets with Synthea-generated populations
 * for realistic simulation and expansion
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const { parse } = require('csv-parse');
const { stringify } = require('csv-stringify');

class RealDataIntegrator {
  constructor() {
    this.supportedFormats = ['csv', 'json', 'fhir'];
    this.datasetSources = {
      mimic: {
        name: 'MIMIC-III/IV',
        description: 'ICU patients from Beth Israel Deaconess Medical Center',
        url: 'https://mimic.mit.edu/',
        sampleSize: 60000,
        accessMethod: 'credentialed'
      },
      eicu: {
        name: 'eICU Collaborative Research Database',
        description: 'Multi-center ICU database',
        url: 'https://eicu-crd.mit.edu/',
        sampleSize: 200000,
        accessMethod: 'credentialed'
      },
      cprd: {
        name: 'Clinical Practice Research Datalink',
        description: 'UK primary care longitudinal data',
        url: 'https://cprd.com/',
        sampleSize: 60000000,
        accessMethod: 'approved_research'
      },
      synthea_realistic: {
        name: 'Synthea Realistic Sample',
        description: 'Pre-validated realistic synthetic patients',
        url: 'https://synthetichealth.github.io/synthea-sample-data/',
        sampleSize: 1000,
        accessMethod: 'public'
      }
    };
  }

  /**
   * Download and prepare dataset for integration
   */
  async setupDataset(datasetType, targetCount = 100, options = {}) {
    console.log(chalk.blue.bold('\n🏥 Real Clinical Data Integration System'));
    console.log(chalk.blue('─'.repeat(50)));
    
    const dataset = this.datasetSources[datasetType];
    if (!dataset) {
      throw new Error(`Unknown dataset: ${datasetType}. Available: ${Object.keys(this.datasetSources).join(', ')}`);
    }

    console.log(chalk.green(`📋 Dataset: ${dataset.name}`));
    console.log(chalk.gray(`   Description: ${dataset.description}`));
    console.log(chalk.gray(`   Sample Size: ${dataset.sampleSize.toLocaleString()} patients`));
    console.log(chalk.gray(`   Access: ${dataset.accessMethod}`));
    console.log(chalk.gray(`   URL: ${dataset.url}`));

    // Create output directory structure
    const outputDir = options.outputDir || './clinical-data-integration';
    await fs.ensureDir(outputDir);
    await fs.ensureDir(path.join(outputDir, 'raw-data'));
    await fs.ensureDir(path.join(outputDir, 'processed-data'));
    await fs.ensureDir(path.join(outputDir, 'expanded-population'));

    switch (dataset.accessMethod) {
      case 'public':
        await this.downloadPublicDataset(datasetType, outputDir, targetCount);
        break;
      case 'credentialed':
        await this.setupCredentialedAccess(datasetType, outputDir);
        break;
      case 'approved_research':
        await this.setupResearchAccess(datasetType, outputDir);
        break;
    }

    return outputDir;
  }

  /**
   * Download publicly available datasets
   */
  async downloadPublicDataset(datasetType, outputDir, targetCount) {
    if (datasetType === 'synthea_realistic') {
      console.log(chalk.yellow('\n📥 Downloading Synthea Realistic Sample...'));
      
      // Sample URLs for Synthea realistic data
      const sampleUrls = [
        'https://synthetichealth.github.io/synthea-sample-data/downloads/synthea_sample_data_csv_apr2020.zip',
        'https://synthetichealth.github.io/synthea-sample-data/downloads/synthea_sample_data_fhir_dstu2_apr2020.zip',
        'https://synthetichealth.github.io/synthea-sample-data/downloads/synthea_sample_data_fhir_r4_apr2020.zip'
      ];

      const downloadDir = path.join(outputDir, 'raw-data', 'synthea-realistic');
      await fs.ensureDir(downloadDir);

      console.log(chalk.blue(`📁 Download directory: ${downloadDir}`));
      console.log(chalk.yellow('⚠️  Manual download required:'));
      
      sampleUrls.forEach((url, idx) => {
        console.log(chalk.cyan(`   ${idx + 1}. ${url}`));
      });
      
      console.log(chalk.yellow('\n📋 Instructions:'));
      console.log('   1. Download the ZIP files from the URLs above');
      console.log(`   2. Extract them to: ${downloadDir}`);
      console.log('   3. Run: node clinical-data-integrator.js process synthea_realistic');
    }
  }

  /**
   * Setup credentialed access (MIMIC, eICU)
   */
  async setupCredentialedAccess(datasetType, outputDir) {
    console.log(chalk.yellow('\n🔐 Credentialed Access Required'));
    console.log(chalk.yellow('─'.repeat(40)));
    
    const dataset = this.datasetSources[datasetType];
    
    console.log(chalk.blue('📋 Steps to get access:'));
    console.log('   1. Complete CITI training for human subjects research');
    console.log('   2. Sign Data Use Agreement (DUA)');
    console.log(`   3. Apply at: ${dataset.url}`);
    console.log('   4. Wait for approval (typically 1-2 weeks)');
    
    // Create placeholder files with instructions
    const instructionsFile = path.join(outputDir, `${datasetType}-access-instructions.md`);
    const instructions = `# ${dataset.name} Access Instructions

## Overview
${dataset.description}

## Access Requirements
- CITI training completion certificate
- Institutional Data Use Agreement
- Research protocol approval
- PhysioNet credentialed access

## Download Instructions
1. Visit: ${dataset.url}
2. Complete credentialed access application
3. Download files to: ${path.join(outputDir, 'raw-data', datasetType)}
4. Run processing: node clinical-data-integrator.js process ${datasetType}

## Sample Query (PostgreSQL)
\`\`\`sql
-- Get first 100 patients with demographics
SELECT 
  p.subject_id,
  p.gender,
  p.dob,
  p.dod,
  a.hadm_id,
  a.admittime,
  a.dischtime
FROM patients p
JOIN admissions a ON p.subject_id = a.subject_id
LIMIT 100;
\`\`\`
`;
    
    await fs.writeFile(instructionsFile, instructions);
    console.log(chalk.green(`📄 Instructions saved to: ${instructionsFile}`));
  }

  /**
   * Process downloaded clinical data
   */
  async processRealData(datasetType, sourceDir, targetCount = 100) {
    console.log(chalk.blue.bold('\n🔄 Processing Real Clinical Data'));
    console.log(chalk.blue('─'.repeat(50)));

    const outputDir = path.join(sourceDir, 'processed-data');
    await fs.ensureDir(outputDir);

    switch (datasetType) {
      case 'synthea_realistic':
        return await this.processSyntheaRealistic(sourceDir, outputDir, targetCount);
      case 'mimic':
        return await this.processMimicData(sourceDir, outputDir, targetCount);
      default:
        throw new Error(`Processing not implemented for ${datasetType}`);
    }
  }

  /**
   * Process Synthea realistic data as base
   */
  async processSyntheaRealistic(sourceDir, outputDir, targetCount) {
    console.log(chalk.yellow('📊 Processing Synthea realistic sample...'));
    
    const rawDataDir = path.join(sourceDir, 'raw-data', 'synthea-realistic');
    const patientsFile = path.join(rawDataDir, 'patients.csv');
    
    if (!await fs.pathExists(patientsFile)) {
      console.log(chalk.red(`❌ Patients file not found: ${patientsFile}`));
      console.log(chalk.yellow('💡 Please download and extract Synthea sample data first'));
      return null;
    }

    const patients = [];
    const parser = fs.createReadStream(patientsFile)
      .pipe(parse({ 
        columns: true, 
        skip_empty_lines: true 
      }));

    for await (const record of parser) {
      patients.push(record);
      if (patients.length >= targetCount) break;
    }

    console.log(chalk.green(`✅ Processed ${patients.length} patients`));
    
    // Save processed subset
    const processedFile = path.join(outputDir, 'base-patients.csv');
    const stringifier = stringify({ header: true });
    const output = fs.createWriteStream(processedFile);
    stringifier.pipe(output);
    
    patients.forEach(patient => stringifier.write(patient));
    stringifier.end();

    console.log(chalk.green(`💾 Saved to: ${processedFile}`));
    
    return {
      patients: patients.length,
      file: processedFile,
      format: 'csv'
    };
  }

  /**
   * Expand population using Synthea with real patient profiles
   */
  async expandPopulation(processedDataPath, targetPopulation = 1000, options = {}) {
    console.log(chalk.blue.bold('\n🚀 Population Expansion'));
    console.log(chalk.blue('─'.repeat(50)));
    
    // Read base patients
    const basePatients = await this.loadPatients(processedDataPath);
    console.log(chalk.green(`📋 Base patients: ${basePatients.length}`));
    
    // Calculate expansion ratio
    const expansionRatio = Math.ceil(targetPopulation / basePatients.length);
    console.log(chalk.yellow(`📈 Expansion ratio: ${expansionRatio}x`));
    
    // Generate expanded population using patterns from real data
    const expandedDir = path.join(path.dirname(processedDataPath), '..', 'expanded-population');
    await fs.ensureDir(expandedDir);
    
    console.log(chalk.blue('\n🔬 Analyzing patient patterns...'));
    const patterns = await this.analyzePatientPatterns(basePatients);
    
    console.log(chalk.blue('🎯 Generating expanded population...'));
    const syntheaConfig = this.buildSyntheaConfig(patterns, targetPopulation, expandedDir);
    
    // Save configuration for Synthea CLI
    const configFile = path.join(expandedDir, 'synthea-expansion-config.json');
    await fs.writeJson(configFile, syntheaConfig, { spaces: 2 });
    
    console.log(chalk.green(`⚙️  Configuration saved: ${configFile}`));
    console.log(chalk.yellow('\n🎯 Next steps:'));
    console.log(`   1. Review config: ${configFile}`);
    console.log(`   2. Run: synthea-cli generate ${targetPopulation} --output-dir "${expandedDir}"`);
    console.log(`   3. Merge with real data using: node clinical-data-integrator.js merge`);
    
    return {
      basePatients: basePatients.length,
      targetPopulation,
      expansionRatio,
      configFile,
      outputDir: expandedDir
    };
  }

  /**
   * Analyze patterns from real patients for realistic generation
   */
  async analyzePatientPatterns(patients) {
    console.log(chalk.yellow('📊 Pattern analysis in progress...'));
    
    const patterns = {
      demographics: {
        genderDistribution: {},
        ageGroups: {},
        ethnicities: {}
      },
      geography: {
        states: {},
        cities: {}
      },
      clinical: {
        commonConditions: {},
        medicationPatterns: {},
        procedureFrequencies: {}
      }
    };

    // Analyze demographics
    patients.forEach(patient => {
      // Gender distribution
      const gender = patient.GENDER || patient.gender;
      patterns.demographics.genderDistribution[gender] = 
        (patterns.demographics.genderDistribution[gender] || 0) + 1;
      
      // Age groups
      const birthYear = new Date(patient.BIRTHDATE || patient.birthdate).getFullYear();
      const age = new Date().getFullYear() - birthYear;
      const ageGroup = Math.floor(age / 10) * 10;
      patterns.demographics.ageGroups[`${ageGroup}-${ageGroup + 9}`] = 
        (patterns.demographics.ageGroups[`${ageGroup}-${ageGroup + 9}`] || 0) + 1;
      
      // Geography
      const state = patient.STATE || patient.state;
      if (state) {
        patterns.geography.states[state] = (patterns.geography.states[state] || 0) + 1;
      }
    });

    console.log(chalk.green('✅ Pattern analysis complete'));
    return patterns;
  }

  /**
   * Build Synthea configuration based on real patient patterns
   */
  buildSyntheaConfig(patterns, population, outputDir) {
    return {
      population: population,
      outputDirectory: outputDir,
      
      // Demographics based on real data patterns
      demographics: {
        genderDistribution: patterns.demographics.genderDistribution,
        ageGroups: patterns.demographics.ageGroups
      },
      
      // Geography matching real distribution
      geography: {
        state: Object.keys(patterns.geography.states)[0] || 'Massachusetts',
        stateDistribution: patterns.geography.states
      },
      
      // Export configuration for integration
      exports: {
        csv: true,
        fhir: true,
        hospitalInfo: true,
        practitionerInfo: true
      },
      
      // Quality and realism settings
      qualitySettings: {
        enablePhysiology: true,
        enableLifecycle: true,
        keepPatients: true
      }
    };
  }

  /**
   * Load patients from various formats
   */
  async loadPatients(filePath) {
    const ext = path.extname(filePath).toLowerCase();
    
    switch (ext) {
      case '.csv':
        return await this.loadPatientsFromCSV(filePath);
      case '.json':
        return await this.loadPatientsFromJSON(filePath);
      default:
        throw new Error(`Unsupported file format: ${ext}`);
    }
  }

  /**
   * Load patients from CSV
   */
  async loadPatientsFromCSV(filePath) {
    const patients = [];
    const parser = fs.createReadStream(filePath)
      .pipe(parse({ 
        columns: true, 
        skip_empty_lines: true 
      }));

    for await (const record of parser) {
      patients.push(record);
    }

    return patients;
  }

  /**
   * Show available datasets and instructions
   */
  showAvailableDatasets() {
    console.log(chalk.blue.bold('\n🏥 Available Clinical Datasets'));
    console.log(chalk.blue('═'.repeat(60)));
    
    Object.entries(this.datasetSources).forEach(([key, dataset]) => {
      console.log(chalk.green.bold(`\n📋 ${dataset.name}`));
      console.log(chalk.gray(`   Key: ${key}`));
      console.log(chalk.gray(`   Description: ${dataset.description}`));
      console.log(chalk.gray(`   Sample Size: ${dataset.sampleSize.toLocaleString()} patients`));
      console.log(chalk.gray(`   Access Method: ${dataset.accessMethod}`));
      console.log(chalk.gray(`   URL: ${dataset.url}`));
      
      // Show appropriate next steps
      switch (dataset.accessMethod) {
        case 'public':
          console.log(chalk.cyan(`   🚀 Quick Start: node clinical-data-integrator.js setup ${key}`));
          break;
        case 'credentialed':
          console.log(chalk.yellow(`   🔐 Requires PhysioNet credentialed access`));
          break;
        case 'approved_research':
          console.log(chalk.yellow(`   📋 Requires research approval`));
          break;
      }
    });
    
    console.log(chalk.blue.bold('\n🎯 Recommended Workflow'));
    console.log(chalk.blue('─'.repeat(30)));
    console.log('1. Start with: ' + chalk.cyan('synthea_realistic') + ' (public, immediate access)');
    console.log('2. Apply for: ' + chalk.cyan('mimic') + ' or ' + chalk.cyan('eicu') + ' (more comprehensive)');
    console.log('3. For UK data: ' + chalk.cyan('cprd') + ' (requires research approval)');
  }
}

// CLI interface
if (require.main === module) {
  const integrator = new RealDataIntegrator();
  const command = process.argv[2];
  const datasetType = process.argv[3];
  const targetCount = parseInt(process.argv[4]) || 100;

  async function main() {
    try {
      switch (command) {
        case 'list':
          integrator.showAvailableDatasets();
          break;
          
        case 'setup':
          if (!datasetType) {
            console.log(chalk.red('❌ Usage: node clinical-data-integrator.js setup <dataset-type> [count]'));
            console.log(chalk.yellow('💡 Available datasets: synthea_realistic, mimic, eicu, cprd'));
            process.exit(1);
          }
          const outputDir = await integrator.setupDataset(datasetType, targetCount);
          console.log(chalk.green.bold(`\n✅ Setup complete! Output directory: ${outputDir}`));
          break;
          
        case 'process':
          if (!datasetType) {
            console.log(chalk.red('❌ Usage: node clinical-data-integrator.js process <dataset-type> [count]'));
            process.exit(1);
          }
          const result = await integrator.processRealData(datasetType, './', targetCount);
          if (result) {
            console.log(chalk.green.bold(`\n✅ Processing complete! ${result.patients} patients processed`));
          }
          break;
          
        case 'expand':
          const dataPath = datasetType || './processed-data/base-patients.csv';
          const expansion = await integrator.expandPopulation(dataPath, targetCount);
          console.log(chalk.green.bold(`\n✅ Expansion plan created! ${expansion.basePatients} → ${expansion.targetPopulation} patients`));
          break;
          
        default:
          console.log(chalk.blue.bold('🏥 Real Clinical Data Integration System'));
          console.log(chalk.blue('═'.repeat(50)));
          console.log(chalk.yellow('\n📋 Available Commands:'));
          console.log('   ' + chalk.cyan('list') + '                          - Show available datasets');
          console.log('   ' + chalk.cyan('setup <dataset> [count]') + '       - Setup dataset access');
          console.log('   ' + chalk.cyan('process <dataset> [count]') + '     - Process downloaded data');
          console.log('   ' + chalk.cyan('expand [data-path] [target]') + '    - Expand population');
          console.log(chalk.yellow('\n🎯 Quick Start:'));
          console.log('   ' + chalk.green('node clinical-data-integrator.js list'));
          console.log('   ' + chalk.green('node clinical-data-integrator.js setup synthea_realistic 100'));
          break;
      }
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Error:'), error.message);
      process.exit(1);
    }
  }

  main();
}

module.exports = { RealDataIntegrator };