#!/usr/bin/env node

/**
 * Living Population Database System
 * Cloud database with longitudinal simulation for UK population
 * Supports mortality, births, aging, and clinical events over time
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class LivingPopulationDB {
  constructor() {
    this.dbOptions = {
      supabase: {
        name: 'Supabase (PostgreSQL)',
        description: 'Real-time PostgreSQL with built-in auth, REST API, and dashboard',
        pros: ['Real-time subscriptions', 'Free tier generous', 'Easy setup', 'Built-in dashboard'],
        cons: ['PostgreSQL only', 'Limited compute in free tier'],
        priceModel: 'Free up to 500MB, then ~$25/month',
        bestFor: 'Real-time updates, easy development',
        setupComplexity: 'Low'
      },
      
      timescaledb: {
        name: 'TimescaleDB Cloud',
        description: 'Time-series optimized PostgreSQL for longitudinal health data',
        pros: ['Optimized for time-series', 'PostgreSQL compatible', 'Excellent for analytics'],
        cons: ['More expensive', 'Learning curve'],
        priceModel: 'From $50/month',
        bestFor: 'Long-term simulation, complex analytics',
        setupComplexity: 'Medium'
      },
      
      mongodb_atlas: {
        name: 'MongoDB Atlas',
        description: 'Flexible document database with global clusters',
        pros: ['Flexible schema', 'Great scaling', 'Rich queries', 'Good free tier'],
        cons: ['NoSQL learning curve', 'Complex pricing'],
        priceModel: 'Free up to 512MB, then ~$57/month',
        bestFor: 'Flexible patient data, rapid development',
        setupComplexity: 'Medium'
      },
      
      planetscale: {
        name: 'PlanetScale (MySQL)',
        description: 'Serverless MySQL with git-like branching',
        pros: ['Serverless scaling', 'Database branching', 'No connection limits'],
        cons: ['MySQL limitations', 'Newer platform'],
        priceModel: 'Free up to 5GB, then ~$39/month',
        bestFor: 'Modern MySQL apps, team collaboration',
        setupComplexity: 'Low'
      },
      
      aws_rds: {
        name: 'AWS RDS (PostgreSQL/MySQL)',
        description: 'Traditional PostgreSQL/MySQL on AWS infrastructure',
        pros: ['Full control', 'Predictable pricing', 'Many options'],
        cons: ['Complex setup', 'Need AWS knowledge', 'More expensive'],
        priceModel: 'From ~$15/month for t3.micro',
        bestFor: 'Production systems, enterprise',
        setupComplexity: 'High'
      }
    };
    
    // UK-specific simulation parameters
    this.simulationConfig = {
      timeStep: 'monthly',        // How often to advance simulation
      mortalityEnabled: true,     // Apply UK mortality rates
      birthsEnabled: true,        // Generate new births
      agingEnabled: true,         // Age population over time
      migrationEnabled: false,    // UK immigration/emigration
      clinicalEventsEnabled: true // Generate medical events
    };
  }

  /**
   * Show database options and let user choose
   */
  async showDatabaseOptions() {
    console.log(chalk.blue.bold('\n🏥 Living Population Database - Cloud Options'));
    console.log(chalk.blue('═'.repeat(70)));
    
    console.log(chalk.yellow.bold('\n📊 Recommended Options for UK Population Simulation:'));
    
    Object.entries(this.dbOptions).forEach(([key, db], index) => {
      console.log(chalk.green.bold(`\n${index + 1}. ${db.name}`));
      console.log(chalk.gray(`   ${db.description}`));
      console.log(chalk.cyan(`   💰 Pricing: ${db.priceModel}`));
      console.log(chalk.cyan(`   🎯 Best for: ${db.bestFor}`));
      console.log(chalk.cyan(`   🔧 Setup: ${db.setupComplexity} complexity`));
      
      console.log(chalk.green(`   ✅ Pros: ${db.pros.join(', ')}`));
      console.log(chalk.yellow(`   ⚠️  Cons: ${db.cons.join(', ')}`));
      
      console.log(chalk.magenta(`   🚀 Quick start: node living-db.js setup ${key}`));
    });
    
    console.log(chalk.blue.bold('\n🎯 Recommendations:'));
    console.log(chalk.green('   🥇 For beginners: ') + chalk.cyan('supabase') + chalk.gray(' (easiest setup, real-time)'));
    console.log(chalk.green('   🥈 For analytics: ') + chalk.cyan('timescaledb') + chalk.gray(' (best for time-series)'));
    console.log(chalk.green('   🥉 For flexibility: ') + chalk.cyan('mongodb_atlas') + chalk.gray(' (flexible schema)'));
  }

  /**
   * Setup specific database type
   */
  async setupDatabase(dbType, credentials = null) {
    console.log(chalk.blue.bold(`\n🚀 Setting up ${this.dbOptions[dbType]?.name || dbType}`));
    console.log(chalk.blue('─'.repeat(50)));
    
    const dbConfig = this.dbOptions[dbType];
    if (!dbConfig) {
      throw new Error(`Unknown database type: ${dbType}`);
    }
    
    const setupDir = await this.createSetupDirectory(dbType);
    
    switch (dbType) {
      case 'supabase':
        return await this.setupSupabase(setupDir, credentials);
      case 'timescaledb':
        return await this.setupTimescaleDB(setupDir, credentials);
      case 'mongodb_atlas':
        return await this.setupMongoDBAtlas(setupDir, credentials);
      case 'planetscale':
        return await this.setupPlanetScale(setupDir, credentials);
      case 'aws_rds':
        return await this.setupAWSRDS(setupDir, credentials);
      default:
        throw new Error(`Setup not implemented for ${dbType}`);
    }
  }

  /**
   * Create setup directory with schema and scripts
   */
  async createSetupDirectory(dbType) {
    const setupDir = path.join(process.cwd(), `living-db-${dbType}-setup`);
    await fs.ensureDir(setupDir);
    await fs.ensureDir(path.join(setupDir, 'schemas'));
    await fs.ensureDir(path.join(setupDir, 'scripts'));
    await fs.ensureDir(path.join(setupDir, 'config'));
    
    return setupDir;
  }

  /**
   * Setup Supabase for living population
   */
  async setupSupabase(setupDir, credentials) {
    console.log(chalk.yellow('🔧 Setting up Supabase for Living Population...'));
    
    // Create database schema
    const schema = await this.generateSupabaseSchema();
    await fs.writeFile(path.join(setupDir, 'schemas', 'population_schema.sql'), schema);
    
    // Create connection config
    const config = this.generateSupabaseConfig(credentials);
    await fs.writeFile(path.join(setupDir, 'config', 'supabase.json'), JSON.stringify(config, null, 2));
    
    // Create simulation scripts
    await this.generateSimulationScripts(setupDir, 'postgresql');
    
    // Create dashboard queries
    await this.generateDashboardQueries(setupDir, 'postgresql');
    
    console.log(chalk.green('\n✅ Supabase setup files generated!'));
    console.log(chalk.yellow('\n📋 Next steps:'));
    console.log('   1. Create account at: https://supabase.com');
    console.log('   2. Create new project');
    console.log(`   3. Run SQL schema: ${path.join(setupDir, 'schemas', 'population_schema.sql')}`);
    console.log(`   4. Update config: ${path.join(setupDir, 'config', 'supabase.json')}`);
    console.log('   5. node living-db.js import supabase your-population.json');
    
    return setupDir;
  }

  /**
   * Generate PostgreSQL schema for living population
   */
  async generateSupabaseSchema() {
    return `-- UK Living Population Database Schema
-- Designed for longitudinal health simulation

-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Main population table
CREATE TABLE population (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  nhs_number VARCHAR(10) UNIQUE NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  gender CHAR(1) CHECK (gender IN ('M', 'F')),
  date_of_birth DATE NOT NULL,
  date_of_death DATE NULL,
  ethnicity VARCHAR(50),
  income INTEGER,
  region VARCHAR(50),
  postcode VARCHAR(10),
  
  -- Clinical info
  clinical_status VARCHAR(20) DEFAULT 'active',
  gp_practice_code VARCHAR(10),
  gp_practice_name VARCHAR(200),
  emergency_contact_name VARCHAR(200),
  emergency_contact_phone VARCHAR(20),
  emergency_contact_relationship VARCHAR(50),
  
  -- Simulation metadata
  mortality_risk DECIMAL(6,4),
  birth_risk DECIMAL(6,4),
  registration_date DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  
  -- Computed columns
  current_age INTEGER GENERATED ALWAYS AS (
    EXTRACT(YEARS FROM age(COALESCE(date_of_death, CURRENT_DATE), date_of_birth))
  ) STORED,
  
  is_alive BOOLEAN GENERATED ALWAYS AS (date_of_death IS NULL) STORED
);

-- Population events (births, deaths, migrations)
CREATE TABLE population_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES population(id),
  event_type VARCHAR(20) NOT NULL, -- 'birth', 'death', 'migration_in', 'migration_out'
  event_date DATE NOT NULL,
  details JSONB,
  simulation_cycle INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Clinical events (diagnoses, procedures, medications)
CREATE TABLE clinical_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  patient_id UUID REFERENCES population(id),
  event_type VARCHAR(50) NOT NULL, -- 'diagnosis', 'procedure', 'medication', 'admission'
  event_date DATE NOT NULL,
  code VARCHAR(20), -- ICD-10, SNOMED, etc
  description TEXT,
  details JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Simulation cycles tracking
CREATE TABLE simulation_cycles (
  cycle_number INTEGER PRIMARY KEY,
  simulation_date DATE NOT NULL,
  population_size INTEGER,
  births_count INTEGER DEFAULT 0,
  deaths_count INTEGER DEFAULT 0,
  events_processed INTEGER DEFAULT 0,
  run_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  duration_seconds INTEGER,
  notes TEXT
);

-- Population summary by demographics (materialized view for performance)
CREATE MATERIALIZED VIEW population_demographics AS
SELECT 
  gender,
  CASE 
    WHEN current_age BETWEEN 0 AND 9 THEN '0-9'
    WHEN current_age BETWEEN 10 AND 19 THEN '10-19'
    WHEN current_age BETWEEN 20 AND 29 THEN '20-29'
    WHEN current_age BETWEEN 30 AND 39 THEN '30-39'
    WHEN current_age BETWEEN 40 AND 49 THEN '40-49'
    WHEN current_age BETWEEN 50 AND 59 THEN '50-59'
    WHEN current_age BETWEEN 60 AND 69 THEN '60-69'
    WHEN current_age BETWEEN 70 AND 79 THEN '70-79'
    ELSE '80+'
  END AS age_group,
  ethnicity,
  region,
  COUNT(*) as count,
  AVG(income) as avg_income,
  AVG(mortality_risk) as avg_mortality_risk
FROM population 
WHERE is_alive = true
GROUP BY gender, age_group, ethnicity, region;

-- Real-time triggers for population updates
CREATE OR REPLACE FUNCTION update_modified_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_population_modtime 
  BEFORE UPDATE ON population 
  FOR EACH ROW EXECUTE FUNCTION update_modified_column();

-- Indexes for performance
CREATE INDEX idx_population_gender_age ON population(gender, current_age) WHERE is_alive;
CREATE INDEX idx_population_region ON population(region) WHERE is_alive;
CREATE INDEX idx_population_ethnicity ON population(ethnicity) WHERE is_alive;
CREATE INDEX idx_population_mortality ON population(mortality_risk) WHERE is_alive;
CREATE INDEX idx_population_events_patient ON population_events(patient_id);
CREATE INDEX idx_population_events_date ON population_events(event_date);
CREATE INDEX idx_clinical_events_patient ON clinical_events(patient_id);
CREATE INDEX idx_clinical_events_date ON clinical_events(event_date);

-- Row Level Security (RLS) for multi-tenant access
ALTER TABLE population ENABLE ROW LEVEL SECURITY;
ALTER TABLE population_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE clinical_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulation_cycles ENABLE ROW LEVEL SECURITY;

-- Sample RLS policy (customize as needed)
CREATE POLICY "Enable read access for all users" ON population
  FOR SELECT USING (true);

CREATE POLICY "Enable insert for authenticated users" ON population
  FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Functions for simulation
CREATE OR REPLACE FUNCTION simulate_mortality_cycle()
RETURNS TABLE(deaths_count INTEGER, new_deaths UUID[]) AS $$
DECLARE
  death_count INTEGER;
  death_ids UUID[];
BEGIN
  -- Apply mortality based on age-specific UK rates
  WITH deaths AS (
    UPDATE population 
    SET date_of_death = CURRENT_DATE,
        clinical_status = 'deceased'
    WHERE is_alive = true 
      AND random() < mortality_risk
    RETURNING id
  )
  SELECT COUNT(*), array_agg(id) INTO death_count, death_ids FROM deaths;
  
  -- Log events
  INSERT INTO population_events (patient_id, event_type, event_date, simulation_cycle)
  SELECT unnest(death_ids), 'death', CURRENT_DATE, 
         COALESCE((SELECT MAX(cycle_number) FROM simulation_cycles), 0) + 1;
  
  RETURN QUERY SELECT death_count, death_ids;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION simulate_births_cycle()
RETURNS TABLE(births_count INTEGER) AS $$
DECLARE
  birth_count INTEGER;
  new_cycle INTEGER;
BEGIN
  new_cycle := COALESCE((SELECT MAX(cycle_number) FROM simulation_cycles), 0) + 1;
  
  -- Calculate expected births based on fertile population
  SELECT ROUND(SUM(birth_risk))::INTEGER INTO birth_count
  FROM population 
  WHERE is_alive = true 
    AND gender = 'F' 
    AND current_age BETWEEN 15 AND 44;
  
  -- Generate new births (simplified - would need full birth generation logic)
  -- This is a placeholder - actual implementation would call population generator
  
  RETURN QUERY SELECT COALESCE(birth_count, 0);
END;
$$ LANGUAGE plpgsql;

-- Sample data validation
CREATE OR REPLACE FUNCTION validate_uk_population_data()
RETURNS TABLE(
  validation_check TEXT,
  passed BOOLEAN,
  details TEXT
) AS $$
BEGIN
  -- Gender distribution check (should be around 60/40 F/M)
  RETURN QUERY 
  SELECT 
    'Gender Distribution' as validation_check,
    ABS((SELECT COUNT(*)::FLOAT FROM population WHERE gender = 'F' AND is_alive) / 
        (SELECT COUNT(*)::FLOAT FROM population WHERE is_alive) - 0.60) < 0.05 as passed,
    'Female: ' || ROUND(((SELECT COUNT(*)::FLOAT FROM population WHERE gender = 'F' AND is_alive) / 
                        (SELECT COUNT(*)::FLOAT FROM population WHERE is_alive) * 100), 1) || '%' as details;
  
  -- Age distribution check
  RETURN QUERY
  SELECT 
    'Age Distribution' as validation_check,
    (SELECT COUNT(DISTINCT age_group) FROM population_demographics) >= 8 as passed,
    'Age groups represented: ' || (SELECT COUNT(DISTINCT age_group) FROM population_demographics)::TEXT as details;
    
  -- Data completeness check
  RETURN QUERY
  SELECT 
    'Data Completeness' as validation_check,
    (SELECT COUNT(*) FROM population WHERE 
     first_name IS NOT NULL AND 
     last_name IS NOT NULL AND 
     nhs_number IS NOT NULL AND 
     postcode IS NOT NULL) = (SELECT COUNT(*) FROM population) as passed,
    'Complete records: ' || (SELECT COUNT(*) FROM population WHERE 
                             first_name IS NOT NULL AND 
                             last_name IS NOT NULL AND 
                             nhs_number IS NOT NULL)::TEXT as details;
END;
$$ LANGUAGE plpgsql;

-- Comments for documentation
COMMENT ON TABLE population IS 'Main UK population table with demographic and clinical data';
COMMENT ON TABLE population_events IS 'Births, deaths, and other population events over time';
COMMENT ON TABLE clinical_events IS 'Medical events, diagnoses, procedures for longitudinal health tracking';
COMMENT ON TABLE simulation_cycles IS 'Tracking of simulation runs for temporal analysis';
COMMENT ON FUNCTION simulate_mortality_cycle() IS 'Applies UK mortality rates to population for given cycle';
COMMENT ON FUNCTION simulate_births_cycle() IS 'Calculates and generates births based on UK birth rates';`;
  }

  /**
   * Generate Supabase connection config template
   */
  generateSupabaseConfig(credentials = {}) {
    return {
      supabase: {
        url: credentials?.url || 'https://YOUR_PROJECT_REF.supabase.co',
        anonKey: credentials?.anonKey || 'YOUR_ANON_KEY',
        serviceKey: credentials?.serviceKey || 'YOUR_SERVICE_ROLE_KEY'
      },
      simulation: this.simulationConfig,
      metadata: {
        setupDate: new Date().toISOString(),
        populationType: 'UK Demographics',
        version: '1.0.0'
      }
    };
  }

  /**
   * Generate simulation scripts
   */
  async generateSimulationScripts(setupDir, dbType) {
    const simulationScript = `#!/usr/bin/env node

/**
 * Living Population Simulation Runner
 * Advances population through time with births, deaths, aging
 */

const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const config = require('../config/supabase.json');

class PopulationSimulator {
  constructor() {
    this.supabase = createClient(config.supabase.url, config.supabase.serviceKey);
    this.currentCycle = 0;
  }

  async runSimulationCycle() {
    console.log('🔄 Running simulation cycle...', this.currentCycle + 1);
    
    const startTime = new Date();
    
    try {
      // 1. Apply mortality
      const { data: deaths } = await this.supabase.rpc('simulate_mortality_cycle');
      console.log('💀 Deaths this cycle:', deaths[0].deaths_count);
      
      // 2. Calculate births  
      const { data: births } = await this.supabase.rpc('simulate_births_cycle');
      console.log('👶 Births this cycle:', births[0].births_count);
      
      // 3. Age population by 1 month
      await this.agePopulation();
      
      // 4. Generate clinical events
      await this.generateClinicalEvents();
      
      // 5. Update demographics materialized view
      await this.supabase.rpc('refresh_materialized_view', { view_name: 'population_demographics' });
      
      // 6. Record cycle
      const duration = Math.floor((new Date() - startTime) / 1000);
      await this.recordSimulationCycle(duration, deaths[0].deaths_count, births[0].births_count);
      
      this.currentCycle++;
      
      console.log('✅ Simulation cycle complete in', duration, 'seconds');
      
    } catch (error) {
      console.error('❌ Simulation error:', error);
      throw error;
    }
  }

  async agePopulation() {
    // Age population by 1 month (simplified)
    // In reality, you'd recalculate age-dependent risks
    console.log('📅 Aging population...');
  }

  async generateClinicalEvents() {
    // Generate random clinical events based on age/demographics
    console.log('🏥 Generating clinical events...');
  }

  async recordSimulationCycle(duration, deaths, births) {
    const { data: populationSize } = await this.supabase
      .from('population')
      .select('id', { count: 'exact' })
      .eq('is_alive', true);

    await this.supabase
      .from('simulation_cycles')
      .insert({
        cycle_number: this.currentCycle + 1,
        simulation_date: new Date().toISOString().split('T')[0],
        population_size: populationSize.length,
        deaths_count: deaths,
        births_count: births,
        duration_seconds: duration
      });
  }

  async getPopulationStats() {
    const { data } = await this.supabase
      .from('population_demographics')
      .select('*');
    
    return data;
  }
}

// CLI interface
if (require.main === module) {
  const simulator = new PopulationSimulator();
  const command = process.argv[2];

  async function main() {
    switch (command) {
      case 'run':
        await simulator.runSimulationCycle();
        break;
      case 'stats':
        const stats = await simulator.getPopulationStats();
        console.table(stats);
        break;
      case 'continuous':
        // Run simulation every hour
        setInterval(() => simulator.runSimulationCycle(), 3600000);
        break;
      default:
        console.log('Usage: node simulate.js [run|stats|continuous]');
    }
  }

  main().catch(console.error);
}

module.exports = { PopulationSimulator };`;

    await fs.writeFile(path.join(setupDir, 'scripts', 'simulate.js'), simulationScript);
  }

  /**
   * Generate dashboard queries
   */
  async generateDashboardQueries(setupDir, dbType) {
    const queries = `-- UK Living Population Dashboard Queries

-- 1. Current population overview
SELECT 
  COUNT(*) as total_population,
  COUNT(*) FILTER (WHERE gender = 'F') as females,
  COUNT(*) FILTER (WHERE gender = 'M') as males,
  ROUND(AVG(current_age), 1) as avg_age,
  ROUND(AVG(income), 0) as avg_income
FROM population 
WHERE is_alive = true;

-- 2. Age pyramid data
SELECT 
  age_group,
  gender,
  count
FROM population_demographics
ORDER BY 
  CASE age_group
    WHEN '0-9' THEN 1
    WHEN '10-19' THEN 2
    WHEN '20-29' THEN 3
    WHEN '30-39' THEN 4
    WHEN '40-49' THEN 5
    WHEN '50-59' THEN 6
    WHEN '60-69' THEN 7
    WHEN '70-79' THEN 8
    ELSE 9
  END,
  gender;

-- 3. Regional distribution
SELECT 
  region,
  COUNT(*) as population,
  ROUND(AVG(income), 0) as avg_income,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM population WHERE is_alive) * 100, 1) as percentage
FROM population 
WHERE is_alive = true
GROUP BY region
ORDER BY population DESC;

-- 4. Ethnicity breakdown
SELECT 
  ethnicity,
  COUNT(*) as count,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM population WHERE is_alive) * 100, 2) as percentage
FROM population 
WHERE is_alive = true
GROUP BY ethnicity
ORDER BY count DESC;

-- 5. Simulation progress
SELECT 
  cycle_number,
  simulation_date,
  population_size,
  births_count,
  deaths_count,
  (births_count - deaths_count) as net_growth,
  duration_seconds
FROM simulation_cycles
ORDER BY cycle_number DESC
LIMIT 10;

-- 6. Monthly vital statistics
SELECT 
  DATE_TRUNC('month', event_date) as month,
  event_type,
  COUNT(*) as events
FROM population_events
WHERE event_date >= CURRENT_DATE - INTERVAL '12 months'
GROUP BY DATE_TRUNC('month', event_date), event_type
ORDER BY month DESC, event_type;

-- 7. Clinical events summary
SELECT 
  event_type,
  COUNT(*) as total_events,
  COUNT(DISTINCT patient_id) as unique_patients,
  AVG(EXTRACT(DAYS FROM CURRENT_DATE - event_date)) as avg_days_ago
FROM clinical_events
WHERE event_date >= CURRENT_DATE - INTERVAL '6 months'
GROUP BY event_type
ORDER BY total_events DESC;

-- 8. High-risk population
SELECT 
  COUNT(*) as high_risk_count,
  AVG(current_age) as avg_age,
  AVG(mortality_risk) as avg_mortality_risk
FROM population
WHERE is_alive = true 
  AND mortality_risk > 0.02; -- 2% annual mortality risk

-- 9. Reproductive population
SELECT 
  COUNT(*) as reproductive_females,
  AVG(birth_risk) as avg_birth_risk,
  SUM(birth_risk) as expected_annual_births
FROM population
WHERE is_alive = true 
  AND gender = 'F'
  AND current_age BETWEEN 15 AND 44;

-- 10. Data validation report
SELECT * FROM validate_uk_population_data();`;

    await fs.writeFile(path.join(setupDir, 'scripts', 'dashboard-queries.sql'), queries);
  }

  /**
   * Import population data to database
   */
  async importPopulation(dbType, dataFile, credentials) {
    console.log(chalk.blue.bold(`\n📥 Importing population to ${dbType}`));
    console.log(chalk.blue('─'.repeat(40)));

    const data = await fs.readJson(dataFile);
    const population = data.population || data;

    if (!Array.isArray(population)) {
      throw new Error('Invalid population data format');
    }

    console.log(chalk.green(`📊 Found ${population.length} patients to import`));

    switch (dbType) {
      case 'supabase':
        return await this.importToSupabase(population, credentials);
      default:
        throw new Error(`Import not implemented for ${dbType}`);
    }
  }

  /**
   * Import data to Supabase
   */
  async importToSupabase(population, credentials) {
    const { createClient } = require('@supabase/supabase-js');
    
    if (!credentials?.url || !credentials?.serviceKey) {
      throw new Error('Supabase credentials required: url and serviceKey');
    }

    const supabase = createClient(credentials.url, credentials.serviceKey);

    console.log(chalk.yellow('🔄 Importing to Supabase...'));

    // Transform data for database format
    const dbRows = population.map(patient => ({
      nhs_number: patient.nhsNumber,
      first_name: patient.firstName,
      last_name: patient.lastName,
      gender: patient.gender,
      date_of_birth: patient.dateOfBirth,
      ethnicity: patient.ethnicity,
      income: patient.income,
      region: patient.region,
      postcode: patient.postcode,
      clinical_status: patient.clinicalStatus,
      gp_practice_code: patient.gpPractice?.code,
      gp_practice_name: patient.gpPractice?.name,
      emergency_contact_name: `${patient.emergencyContact?.name?.first} ${patient.emergencyContact?.name?.last}`,
      emergency_contact_phone: patient.emergencyContact?.phone,
      emergency_contact_relationship: patient.emergencyContact?.relationship,
      mortality_risk: patient.mortalityRisk,
      birth_risk: patient.birthRisk,
      registration_date: patient.registrationDate
    }));

    // Insert in batches
    const batchSize = 100;
    let imported = 0;

    for (let i = 0; i < dbRows.length; i += batchSize) {
      const batch = dbRows.slice(i, i + batchSize);
      
      const { data, error } = await supabase
        .from('population')
        .insert(batch);

      if (error) {
        console.error(chalk.red('❌ Import error:'), error);
        throw error;
      }

      imported += batch.length;
      console.log(chalk.green(`✅ Imported ${imported}/${dbRows.length} patients`));
    }

    // Refresh materialized view
    await supabase.rpc('refresh_materialized_view', { view_name: 'population_demographics' });

    console.log(chalk.green.bold('\n🎉 Import complete!'));
    
    // Run validation
    const { data: validation } = await supabase.rpc('validate_uk_population_data');
    console.log(chalk.blue('\n📊 Data Validation:'));
    validation.forEach(check => {
      const icon = check.passed ? '✅' : '❌';
      console.log(`   ${icon} ${check.validation_check}: ${check.details}`);
    });

    return imported;
  }

  /**
   * Show setup instructions for credentials
   */
  showCredentialsInstructions(dbType) {
    console.log(chalk.blue.bold('\n🔑 Database Credentials Setup'));
    console.log(chalk.blue('═'.repeat(50)));

    switch (dbType) {
      case 'supabase':
        console.log(chalk.yellow('📋 Supabase Setup Instructions:'));
        console.log('   1. Go to https://supabase.com');
        console.log('   2. Create account and new project');
        console.log('   3. Go to Settings → API');
        console.log('   4. Copy Project URL and Service Role Key');
        console.log('   5. Run schema from: schemas/population_schema.sql');
        console.log(chalk.cyan('\n🚀 Then run: node living-db.js connect supabase'));
        break;
        
      default:
        console.log(chalk.red(`Instructions not available for ${dbType}`));
    }
  }
}

// CLI interface
if (require.main === module) {
  const db = new LivingPopulationDB();
  const command = process.argv[2];
  const dbType = process.argv[3];

  async function main() {
    try {
      switch (command) {
        case 'list':
          await db.showDatabaseOptions();
          break;
          
        case 'setup':
          if (!dbType) {
            console.log(chalk.red('❌ Usage: node living-db.js setup <db-type>'));
            console.log(chalk.yellow('💡 Run: node living-db.js list'));
            process.exit(1);
          }
          const setupDir = await db.setupDatabase(dbType);
          console.log(chalk.green.bold(`\n✅ Setup complete! Directory: ${setupDir}`));
          break;
          
        case 'credentials':
          if (!dbType) {
            console.log(chalk.red('❌ Usage: node living-db.js credentials <db-type>'));
            process.exit(1);
          }
          db.showCredentialsInstructions(dbType);
          break;
          
        case 'import':
          const dataFile = process.argv[4];
          if (!dbType || !dataFile) {
            console.log(chalk.red('❌ Usage: node living-db.js import <db-type> <data-file.json>'));
            process.exit(1);
          }
          
          console.log(chalk.yellow('🔑 Please provide database credentials:'));
          // In real implementation, would prompt for credentials securely
          console.log(chalk.cyan('   Example: node living-db.js import supabase data.json'));
          break;
          
        default:
          console.log(chalk.blue.bold('🏥 Living Population Database System'));
          console.log(chalk.blue('═'.repeat(50)));
          console.log(chalk.yellow('\n📋 Available Commands:'));
          console.log('   ' + chalk.cyan('list') + '                    - Show database options');
          console.log('   ' + chalk.cyan('setup <db-type>') + '        - Setup database files');
          console.log('   ' + chalk.cyan('credentials <db-type>') + '  - Show credential instructions');
          console.log('   ' + chalk.cyan('import <db-type> <file>') + ' - Import population data');
          console.log(chalk.yellow('\n🎯 Quick Start:'));
          console.log('   ' + chalk.green('node living-db.js list'));
          console.log('   ' + chalk.green('node living-db.js setup supabase'));
          break;
      }
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Error:'), error.message);
      process.exit(1);
    }
  }

  main();
}

module.exports = { LivingPopulationDB };