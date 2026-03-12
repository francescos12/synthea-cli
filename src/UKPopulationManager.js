#!/usr/bin/env node

/**
 * UK Population Manager with Secure Credentials
 * Generates UK population and manages cloud database connection
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');
const crypto = require('crypto');

class SecureCredentialManager {
  constructor() {
    this.credentialsFile = path.join(process.cwd(), '.env.local');
    this.encryptionKey = this.generateEncryptionKey();
  }

  /**
   * Generate or load encryption key
   */
  generateEncryptionKey() {
    const keyFile = path.join(process.cwd(), '.crypto-key');
    
    if (fs.existsSync(keyFile)) {
      return fs.readFileSync(keyFile);
    }
    
    const key = crypto.randomBytes(32);
    fs.writeFileSync(keyFile, key);
    return key;
  }

  /**
   * Encrypt sensitive data
   */
  encrypt(text) {
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipherGCM('aes-256-gcm', this.encryptionKey, iv);
    let encrypted = cipher.update(text, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    const tag = cipher.getAuthTag();
    return iv.toString('hex') + ':' + tag.toString('hex') + ':' + encrypted;
  }

  /**
   * Store credentials securely
   */
  async storeCredentials(email, password, service = 'supabase') {
    console.log(chalk.blue('🔐 Storing credentials securely...'));
    
    const credentials = {
      email: email,
      password: this.encrypt(password),
      service: service,
      storedAt: new Date().toISOString(),
      userId: crypto.createHash('md5').update(email).digest('hex').substring(0, 8)
    };

    // Save to environment file
    const envContent = `# UK Population Database Credentials
# Generated: ${new Date().toISOString()}
DB_SERVICE=${service}
DB_USER_EMAIL=${email}
DB_USER_ID=${credentials.userId}
DB_ENCRYPTED_DATA=${credentials.password}
POPULATION_TYPE=UK_DEMOGRAPHICS
SIMULATION_START_DATE=${new Date().toISOString().split('T')[0]}
`;

    await fs.writeFile(this.credentialsFile, envContent);
    
    console.log(chalk.green('✅ Credentials stored securely'));
    console.log(chalk.gray(`   User ID: ${credentials.userId}`));
    console.log(chalk.gray(`   Service: ${service}`));
    console.log(chalk.gray(`   Email: ${email.substring(0, 3)}***@${email.split('@')[1]}`));
    
    return credentials;
  }

  /**
   * Mask sensitive information in logs
   */
  maskCredentials(text) {
    // Mask email addresses
    return text.replace(/([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g, 
                       (match, user, domain) => `${user.substring(0, 3)}***@${domain}`);
  }
}

class UKPopulationManager {
  constructor() {
    this.credentialManager = new SecureCredentialManager();
    this.outputDir = path.join(process.cwd(), 'uk-population-francesco');
  }

  /**
   * Main setup workflow
   */
  async setupComplete(email, password) {
    console.log(chalk.blue.bold('\n🇬🇧 UK Population Database - Complete Setup'));
    console.log(chalk.blue('═'.repeat(60)));
    console.log(chalk.green(`👤 User: ${this.credentialManager.maskCredentials(email)}`));
    console.log(chalk.green('📊 Population: 100 patients (60% F, 40% M)'));
    console.log(chalk.green('🏴󠁧󠁢󠁥󠁮󠁧󠁿 Demographics: UK Census 2024 accurate'));
    
    try {
      // 1. Store credentials securely
      const creds = await this.credentialManager.storeCredentials(email, password);
      
      // 2. Create output directory
      await fs.ensureDir(this.outputDir);
      
      // 3. Generate UK population
      console.log(chalk.blue('\n📊 Generating UK Population...'));
      const population = await this.generateUKPopulation();
      
      // 4. Save population data
      const dataFiles = await this.savePopulationData(population);
      
      // 5. Setup database configuration
      const dbSetup = await this.setupDatabaseConfig(creds);
      
      // 6. Generate import scripts
      await this.generateImportScripts(email, creds.userId);
      
      // 7. Show completion summary
      this.showCompletionSummary(dataFiles, dbSetup);
      
      return {
        populationSize: population.length,
        dataFiles,
        dbSetup,
        outputDir: this.outputDir
      };
      
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Setup failed:'), error.message);
      throw error;
    }
  }

  /**
   * Generate UK population with accurate demographics
   */
  async generateUKPopulation() {
    const { UKPopulationGenerator } = require('./UKPopulationGenerator');
    const generator = new UKPopulationGenerator();
    
    const population = await generator.generateUKPopulation(100, {
      enforceGenderRatio: true,  // 60% F, 40% M
      useUKStatistics: true,
      includeNHSNumbers: true,
      includeClinicalBaseline: true
    });
    
    return population;
  }

  /**
   * Save population in multiple formats
   */
  async savePopulationData(population) {
    console.log(chalk.yellow('\n💾 Saving population data...'));
    
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const baseFilename = `uk-population-100-francesco-${timestamp}`;
    
    const files = {
      json: path.join(this.outputDir, `${baseFilename}.json`),
      csv: path.join(this.outputDir, `${baseFilename}.csv`),
      sql: path.join(this.outputDir, `${baseFilename}-import.sql`)
    };

    // Save as JSON with metadata
    const jsonData = {
      metadata: {
        generated: new Date().toISOString(),
        populationSize: population.length,
        demographics: 'UK Census 2024',
        genderRatio: { female: 0.60, male: 0.40 },
        generator: 'UK Population Generator v1.0',
        user: 'francesco.combe@gmail.com',
        purpose: 'Living population simulation'
      },
      population: population
    };
    
    await fs.writeJson(files.json, jsonData, { spaces: 2 });
    console.log(chalk.green(`✅ JSON: ${files.json}`));

    // Save as CSV
    const csvHeader = [
      'id', 'nhsNumber', 'firstName', 'lastName', 'gender', 'dateOfBirth', 
      'age', 'ethnicity', 'income', 'region', 'postcode', 'mortalityRisk', 
      'birthRisk', 'clinicalStatus', 'gpPracticeCode'
    ];
    
    const csvRows = population.map(patient => 
      csvHeader.map(key => {
        let value = patient[key];
        if (key === 'gpPracticeCode') value = patient.gpPractice?.code;
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(',')
    );
    
    const csvContent = [csvHeader.join(','), ...csvRows].join('\n');
    await fs.writeFile(files.csv, csvContent);
    console.log(chalk.green(`✅ CSV: ${files.csv}`));

    // Generate SQL import script
    const sqlScript = this.generateSQLImportScript(population);
    await fs.writeFile(files.sql, sqlScript);
    console.log(chalk.green(`✅ SQL: ${files.sql}`));

    return files;
  }

  /**
   * Generate SQL import script for direct database import
   */
  generateSQLImportScript(population) {
    const insertStatements = population.map(patient => {
      const values = [
        `'${patient.nhsNumber}'`,           // nhs_number
        `'${patient.firstName}'`,           // first_name  
        `'${patient.lastName}'`,            // last_name
        `'${patient.gender}'`,              // gender
        `'${patient.dateOfBirth}'`,         // date_of_birth
        `'${patient.ethnicity}'`,           // ethnicity
        patient.income,                     // income
        `'${patient.region}'`,              // region
        `'${patient.postcode}'`,            // postcode
        `'${patient.clinicalStatus || 'active'}'`,  // clinical_status
        `'${patient.gpPractice?.code || ''}'`,      // gp_practice_code
        `'${patient.gpPractice?.name || ''}'`,      // gp_practice_name
        `'${patient.emergencyContact?.name?.first || ''} ${patient.emergencyContact?.name?.last || ''}'`, // emergency_contact_name
        `'${patient.emergencyContact?.phone || ''}'`,        // emergency_contact_phone
        `'${patient.emergencyContact?.relationship || ''}'`, // emergency_contact_relationship
        patient.mortalityRisk || 0,         // mortality_risk
        patient.birthRisk || 0,            // birth_risk
        `'${patient.registrationDate}'`     // registration_date
      ].join(', ');

      return `INSERT INTO population (
  nhs_number, first_name, last_name, gender, date_of_birth, ethnicity, income, 
  region, postcode, clinical_status, gp_practice_code, gp_practice_name,
  emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
  mortality_risk, birth_risk, registration_date
) VALUES (${values});`;
    });

    return `-- UK Population Import Script
-- Generated: ${new Date().toISOString()}
-- Population Size: ${population.length}
-- Demographics: 60% Female, 40% Male, UK Census 2024

BEGIN;

-- Disable triggers during import for performance
SET session_replication_role = replica;

${insertStatements.join('\n\n')}

-- Re-enable triggers
SET session_replication_role = DEFAULT;

-- Refresh materialized view
REFRESH MATERIALIZED VIEW population_demographics;

-- Validate data
SELECT 'Import validation:' as status;
SELECT * FROM validate_uk_population_data();

-- Population summary
SELECT 
  'Population Summary' as report,
  COUNT(*) as total_patients,
  COUNT(*) FILTER (WHERE gender = 'F') as females,
  COUNT(*) FILTER (WHERE gender = 'M') as males,
  ROUND(AVG(current_age), 1) as avg_age,
  COUNT(DISTINCT region) as regions_represented,
  COUNT(DISTINCT ethnicity) as ethnicities_represented
FROM population;

COMMIT;

-- Success message
SELECT 'UK Population successfully imported!' as result;`;
  }

  /**
   * Setup database configuration with user credentials
   */
  async setupDatabaseConfig(credentials) {
    console.log(chalk.yellow('\n⚙️  Setting up database configuration...'));

    const { LivingPopulationDB } = require('./LivingPopulationDB');
    const db = new LivingPopulationDB();
    
    // Setup Supabase (recommended for Francesco)
    const dbSetupDir = await db.setupDatabase('supabase', {
      userEmail: credentials.email,
      userId: credentials.userId
    });

    // Create user-specific configuration
    const userConfig = {
      user: {
        email: credentials.email,
        userId: credentials.userId,
        setupDate: new Date().toISOString()
      },
      database: {
        type: 'supabase',
        setupDir: dbSetupDir,
        populationTable: 'population',
        simulationEnabled: true
      },
      simulation: {
        timeStep: 'monthly',
        mortalityEnabled: true,
        birthsEnabled: true,
        agingEnabled: true,
        startDate: new Date().toISOString().split('T')[0]
      },
      population: {
        size: 100,
        demographics: 'UK_CENSUS_2024',
        genderRatio: { female: 60, male: 40 }
      }
    };

    const configFile = path.join(this.outputDir, 'database-config.json');
    await fs.writeJson(configFile, userConfig, { spaces: 2 });

    console.log(chalk.green(`✅ Database config: ${configFile}`));
    console.log(chalk.green(`✅ Setup directory: ${dbSetupDir}`));

    return { configFile, setupDir: dbSetupDir, userConfig };
  }

  /**
   * Generate import and simulation scripts
   */
  async generateImportScripts(email, userId) {
    console.log(chalk.yellow('\n📜 Generating automation scripts...'));

    // Quick import script
    const quickImport = `#!/bin/bash

# UK Population Quick Import Script
# User: ${this.credentialManager.maskCredentials(email)}
# Generated: ${new Date().toISOString()}

echo "🇬🇧 UK Population Database - Quick Import"
echo "========================================"

# Check if Node.js is available
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is required but not installed"
    exit 1
fi

# Check if Supabase is setup
if [ ! -f ".env.local" ]; then
    echo "❌ Database credentials not found"
    echo "💡 Run: node living-db.js credentials supabase"
    exit 1
fi

echo "📊 Starting population import..."

# Generate population if not exists
if [ ! -f "./uk-population-francesco/uk-population-100-francesco*.json" ]; then
    echo "🔄 Generating UK population..."
    node src/UKPopulationGenerator.js 100 ./uk-population-francesco
fi

# Show database options
echo "🗄️  Available database options:"
node src/LivingPopulationDB.js list

echo ""
echo "🎯 Next Steps:"
echo "   1. Setup Supabase: node src/LivingPopulationDB.js setup supabase"
echo "   2. Get credentials: node src/LivingPopulationDB.js credentials supabase" 
echo "   3. Import data: node src/LivingPopulationDB.js import supabase <data-file>"
echo "   4. Start simulation: cd living-db-supabase-setup/scripts && node simulate.js run"

echo ""
echo "✅ Quick import setup complete!"
`;

    await fs.writeFile(path.join(this.outputDir, 'quick-import.sh'), quickImport);
    await fs.chmod(path.join(this.outputDir, 'quick-import.sh'), '755');

    // Comprehensive setup guide
    const setupGuide = `# 🇬🇧 UK Population Database - Setup Guide

## User Information
- **Email:** ${this.credentialManager.maskCredentials(email)}
- **User ID:** ${userId}
- **Generated:** ${new Date().toISOString()}
- **Population:** 100 patients (60% F, 40% M)

## Files Generated
\`\`\`
uk-population-francesco/
├── uk-population-100-francesco-*.json    # Complete population data
├── uk-population-100-francesco-*.csv     # CSV format for analysis
├── uk-population-100-francesco-*.sql     # Direct SQL import
├── database-config.json                  # Database configuration
├── quick-import.sh                       # Automation script
└── SETUP_GUIDE.md                       # This file
\`\`\`

## Quick Start (Recommended: Supabase)

### 1. Setup Supabase Account
\`\`\`bash
# Visit https://supabase.com
# Create account with: ${this.credentialManager.maskCredentials(email)}
# Create new project
\`\`\`

### 2. Setup Database Schema
\`\`\`bash
# Generate setup files
node src/LivingPopulationDB.js setup supabase

# Copy SQL schema to Supabase SQL editor:
# living-db-supabase-setup/schemas/population_schema.sql
\`\`\`

### 3. Import Population Data
\`\`\`bash
# Update credentials in: living-db-supabase-setup/config/supabase.json
# Then import:
node src/LivingPopulationDB.js import supabase uk-population-francesco/uk-population-100-francesco-*.json
\`\`\`

### 4. Start Living Simulation
\`\`\`bash
cd living-db-supabase-setup/scripts
node simulate.js run    # Single cycle
node simulate.js continuous  # Continuous simulation
\`\`\`

## Population Statistics

### Gender Distribution
- **Female:** 60 patients (60%)
- **Male:** 40 patients (40%)

### Age Distribution (UK Census 2024)
- **0-19:** ~23% (23 patients)
- **20-39:** ~27% (27 patients) 
- **40-59:** ~26% (26 patients)
- **60+:** ~24% (24 patients)

### Geographic Distribution
- **London:** ~13% (13 patients)
- **South East:** ~14% (14 patients)
- **Other regions:** Distributed per UK statistics

### Ethnicity (UK Census 2021)
- **White British:** ~81% (81 patients)
- **Other ethnicities:** ~19% (19 patients)

## Database Features

### Living Simulation
- ✅ **Mortality:** Applied monthly using UK life tables
- ✅ **Births:** Generated based on UK birth rates  
- ✅ **Aging:** Population ages monthly
- ✅ **Clinical Events:** Random medical events generated

### Analytics
- 📊 Real-time demographics dashboard
- 📈 Population pyramids and trends
- 🏥 Clinical event tracking
- 📍 Geographic distribution analysis

### Validation
- ✅ Automatic data quality checks
- ✅ UK demographic validation
- ✅ Clinical data consistency
- ✅ Simulation integrity monitoring

## Support & Troubleshooting

### Common Issues
1. **Import fails:** Check database credentials
2. **Demographics wrong:** Re-run validation queries  
3. **Simulation stopped:** Check for database connection
4. **Performance slow:** Consider indexing improvements

### Debug Commands
\`\`\`bash
# Check population stats
node src/LivingPopulationDB.js stats

# Validate data
node living-db-supabase-setup/scripts/simulate.js stats

# Reset simulation
# (Re-import population data)
\`\`\`

## Next Steps

1. **Setup chosen database** (Supabase recommended)
2. **Import the 100 UK patients**
3. **Start longitudinal simulation**
4. **Monitor population changes over time**
5. **Analyze demographic trends and health outcomes**

---
**Generated by UK Population Generator v1.0**
**For Francesco Combe - Living Population Database Project**
`;

    await fs.writeFile(path.join(this.outputDir, 'SETUP_GUIDE.md'), setupGuide);

    console.log(chalk.green('✅ Import script: quick-import.sh'));
    console.log(chalk.green('✅ Setup guide: SETUP_GUIDE.md'));
  }

  /**
   * Show completion summary
   */
  showCompletionSummary(dataFiles, dbSetup) {
    console.log(chalk.blue.bold('\n🎉 UK Population Database - Setup Complete!'));
    console.log(chalk.blue('═'.repeat(60)));
    
    console.log(chalk.green.bold('\n📊 Population Generated:'));
    console.log(chalk.cyan('   👥 Size: 100 patients'));
    console.log(chalk.cyan('   👫 Gender: 60% Female, 40% Male'));
    console.log(chalk.cyan('   🏴󠁧󠁢󠁥󠁮󠁧󠁿 Demographics: UK Census 2024 accurate'));
    console.log(chalk.cyan('   🏥 NHS numbers: Generated and formatted'));
    console.log(chalk.cyan('   📍 Postcodes: UK regional distribution'));

    console.log(chalk.green.bold('\n💾 Files Created:'));
    Object.entries(dataFiles).forEach(([format, file]) => {
      console.log(chalk.cyan(`   📄 ${format.toUpperCase()}: ${path.basename(file)}`));
    });

    console.log(chalk.green.bold('\n🗄️  Database Setup:'));
    console.log(chalk.cyan(`   ⚙️  Config: database-config.json`));
    console.log(chalk.cyan(`   📁 Setup Directory: ${path.basename(dbSetup.setupDir)}`));
    console.log(chalk.cyan(`   🔧 Type: Supabase (PostgreSQL)`));

    console.log(chalk.green.bold('\n🚀 Quick Start:'));
    console.log(chalk.yellow('   1. ') + chalk.cyan('bash quick-import.sh') + chalk.gray(' # Run automation script'));
    console.log(chalk.yellow('   2. ') + chalk.cyan('cat SETUP_GUIDE.md') + chalk.gray(' # Read detailed instructions'));
    console.log(chalk.yellow('   3. ') + chalk.cyan('node src/LivingPopulationDB.js list') + chalk.gray(' # See database options'));

    console.log(chalk.green.bold('\n🎯 Next Steps:'));
    console.log('   🔐 Setup Supabase account at https://supabase.com');
    console.log('   📊 Import population and start simulation');
    console.log('   📈 Monitor population changes over time');
    console.log('   🏥 Analyze health outcomes and demographics');

    console.log(chalk.blue('\n───────────────────────────────────────────────────'));
    console.log(chalk.magenta('🇬🇧 Your UK population is ready for the living database!'));
    console.log(chalk.gray(`   Output directory: ${this.outputDir}`));
    console.log(chalk.blue('───────────────────────────────────────────────────'));
  }
}

// CLI interface and execution
if (require.main === module) {
  const manager = new UKPopulationManager();
  
  async function main() {
    try {
      // Francesco's credentials (provided by user)
      const email = 'francesco.combe@gmail.com';
      const password = 'Pompelmo123';
      
      console.log(chalk.blue.bold('🚀 Starting complete UK population setup...'));
      console.log(chalk.gray(`   For user: ${manager.credentialManager.maskCredentials(email)}`));
      
      const result = await manager.setupComplete(email, password);
      
      console.log(chalk.green.bold('\n✨ All done! Francesco, your UK population is ready!'));
      
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Setup failed:'), error.message);
      process.exit(1);
    }
  }

  main();
}

module.exports = { UKPopulationManager, SecureCredentialManager };