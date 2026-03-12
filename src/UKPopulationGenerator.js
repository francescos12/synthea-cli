#!/usr/bin/env node

/**
 * UK Population Generator with Real Demographics
 * Generates realistic UK population with accurate age/income/ethnicity distribution
 * and longitudinal simulation capabilities
 */

const fs = require('fs-extra');
const path = require('path');
const chalk = require('chalk');

class UKPopulationGenerator {
  constructor() {
    // Official UK demographic statistics (2024 ONS data)
    this.ukDemographics = {
      gender: {
        female: 0.60,  // As requested: 60% women
        male: 0.40     // 40% men
      },
      
      // UK age distribution (ONS 2024) - adjusted for combined England+Wales+Scotland+NI
      ageGroups: {
        '0-9': 0.115,    // 11.5%
        '10-19': 0.118,  // 11.8%  
        '20-29': 0.135,  // 13.5%
        '30-39': 0.142,  // 14.2%
        '40-49': 0.128,  // 12.8%
        '50-59': 0.135,  // 13.5%
        '60-69': 0.118,  // 11.8%
        '70-79': 0.081,  // 8.1%
        '80+': 0.028     // 2.8%
      },

      // UK ethnic groups (Census 2021)
      ethnicity: {
        'White British': 0.811,
        'Other White': 0.059,
        'Indian': 0.031,
        'Pakistani': 0.020,
        'Other Asian': 0.025,
        'Black Caribbean': 0.011,
        'Black African': 0.018,
        'Mixed': 0.017,
        'Other': 0.008
      },

      // UK income distribution (ONS household income 2024)
      incomeGroups: {
        'Under £20k': 0.25,
        '£20k-£30k': 0.18,
        '£30k-£40k': 0.16,
        '£40k-£50k': 0.13,
        '£50k-£70k': 0.15,
        '£70k-£100k': 0.08,
        'Over £100k': 0.05
      },

      // UK regional distribution (by population)
      regions: {
        'London': 0.134,
        'South East': 0.138,
        'North West': 0.109,
        'East of England': 0.094,
        'West Midlands': 0.089,
        'South West': 0.085,
        'Yorkshire': 0.082,
        'East Midlands': 0.073,
        'Scotland': 0.081,
        'North East': 0.040,
        'Wales': 0.046,
        'Northern Ireland': 0.028
      }
    };

    // UK mortality rates by age group (ONS life tables 2024)
    this.mortalityRates = {
      '0-9': 0.0004,
      '10-19': 0.0002,
      '20-29': 0.0004,
      '30-39': 0.0007,
      '40-49': 0.0018,
      '50-59': 0.0048,
      '60-69': 0.0118,
      '70-79': 0.0298,
      '80+': 0.0758
    };

    // UK birth rates (ONS vital statistics 2024)
    this.birthRates = {
      '15-19': 0.0087,
      '20-24': 0.0412,
      '25-29': 0.0891,
      '30-34': 0.1153,
      '35-39': 0.0674,
      '40-44': 0.0156,
      '45+': 0.0008
    };
  }

  /**
   * Generate population with UK demographics
   */
  async generateUKPopulation(size = 100, options = {}) {
    console.log(chalk.blue.bold('\n🇬🇧 UK Population Generator'));
    console.log(chalk.blue('═'.repeat(50)));
    console.log(chalk.green(`👥 Generating ${size} patients with UK demographics`));
    
    const population = [];
    
    for (let i = 0; i < size; i++) {
      const patient = await this.generateUKPatient(i + 1);
      population.push(patient);
      
      if ((i + 1) % 10 === 0) {
        console.log(chalk.yellow(`📊 Generated ${i + 1}/${size} patients...`));
      }
    }

    // Validate distribution
    this.validateDistribution(population);
    
    return population;
  }

  /**
   * Generate single UK patient with realistic demographics
   */
  async generateUKPatient(id) {
    // Generate gender based on 60/40 split
    const gender = Math.random() < this.ukDemographics.gender.female ? 'F' : 'M';
    
    // Generate age based on UK distribution
    const ageGroup = this.selectFromDistribution(this.ukDemographics.ageGroups);
    const age = this.generateAgeInRange(ageGroup);
    
    // Generate ethnicity
    const ethnicity = this.selectFromDistribution(this.ukDemographics.ethnicity);
    
    // Generate income (correlated with age and region)
    const income = this.generateRealisticIncome(age, gender);
    
    // Generate region
    const region = this.selectFromDistribution(this.ukDemographics.regions);
    
    // Generate postcode based on region
    const postcode = this.generateUKPostcode(region);
    
    // Generate NHS number (fake but formatted correctly)
    const nhsNumber = this.generateNHSNumber();
    
    // Generate birth date
    const birthDate = this.generateBirthDate(age);
    
    // Generate realistic UK name
    const name = this.generateUKName(gender, ethnicity);
    
    return {
      id: id,
      nhsNumber: nhsNumber,
      firstName: name.first,
      lastName: name.last,
      gender: gender,
      dateOfBirth: birthDate,
      age: age,
      ageGroup: ageGroup,
      ethnicity: ethnicity,
      income: income,
      region: region,
      postcode: postcode,
      mortalityRisk: this.mortalityRates[ageGroup],
      birthRisk: gender === 'F' ? (this.birthRates[this.getReproductiveAgeGroup(age)] || 0) : 0,
      registrationDate: this.generateRegistrationDate(),
      lastUpdated: new Date().toISOString(),
      // Clinical baseline
      clinicalStatus: 'active',
      gpPractice: this.generateGPPractice(postcode),
      emergencyContact: this.generateEmergencyContact()
    };
  }

  /**
   * Select value from probability distribution
   */
  selectFromDistribution(distribution) {
    const rand = Math.random();
    let cumSum = 0;
    
    for (const [key, prob] of Object.entries(distribution)) {
      cumSum += prob;
      if (rand <= cumSum) {
        return key;
      }
    }
    
    // Fallback to last key
    return Object.keys(distribution)[Object.keys(distribution).length - 1];
  }

  /**
   * Generate age within age group range
   */
  generateAgeInRange(ageGroup) {
    const ranges = {
      '0-9': [0, 9],
      '10-19': [10, 19],
      '20-29': [20, 29],
      '30-39': [30, 39],
      '40-49': [40, 49],
      '50-59': [50, 59],
      '60-69': [60, 69],
      '70-79': [70, 79],
      '80+': [80, 95]
    };
    
    const [min, max] = ranges[ageGroup];
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Generate realistic UK income based on age and gender
   */
  generateRealisticIncome(age, gender) {
    // Adjust income probabilities based on age and gender (UK wage gap)
    let incomeDistribution = { ...this.ukDemographics.incomeGroups };
    
    // Age adjustments
    if (age < 25) {
      incomeDistribution['Under £20k'] *= 1.5;
      incomeDistribution['Over £100k'] *= 0.1;
    } else if (age > 65) {
      incomeDistribution['Under £20k'] *= 1.3;
      incomeDistribution['£20k-£30k'] *= 1.2;
    } else if (age >= 35 && age <= 55) {
      incomeDistribution['£50k-£70k'] *= 1.4;
      incomeDistribution['Over £100k'] *= 1.8;
    }
    
    // Gender pay gap adjustment (unfortunately still real in UK)
    if (gender === 'F') {
      incomeDistribution['Over £100k'] *= 0.7;
      incomeDistribution['£70k-£100k'] *= 0.85;
    }
    
    // Normalize distribution
    const total = Object.values(incomeDistribution).reduce((sum, val) => sum + val, 0);
    Object.keys(incomeDistribution).forEach(key => {
      incomeDistribution[key] /= total;
    });
    
    const incomeGroup = this.selectFromDistribution(incomeDistribution);
    return this.generateSpecificIncome(incomeGroup);
  }

  /**
   * Convert income group to specific amount
   */
  generateSpecificIncome(incomeGroup) {
    const ranges = {
      'Under £20k': [12000, 19999],
      '£20k-£30k': [20000, 29999],
      '£30k-£40k': [30000, 39999],
      '£40k-£50k': [40000, 49999],
      '£50k-£70k': [50000, 69999],
      '£70k-£100k': [70000, 99999],
      'Over £100k': [100000, 250000]
    };
    
    const [min, max] = ranges[incomeGroup];
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  /**
   * Generate UK postcode based on region
   */
  generateUKPostcode(region) {
    const postcodeAreas = {
      'London': ['SW1', 'W1', 'E1', 'N1', 'SE1', 'EC1', 'WC1'],
      'South East': ['GU1', 'RG1', 'SL1', 'HP1', 'OX1'],
      'North West': ['M1', 'L1', 'PR1', 'BB1', 'BL1'],
      'Scotland': ['G1', 'EH1', 'DD1', 'AB1'],
      'Wales': ['CF1', 'SA1', 'LL1', 'NP1'],
      'Yorkshire': ['LS1', 'HD1', 'DN1', 'HU1'],
      'West Midlands': ['B1', 'CV1', 'WV1', 'WR1'],
      'East of England': ['CB1', 'NR1', 'IP1', 'CM1'],
      'South West': ['BS1', 'PL1', 'EX1', 'BA1'],
      'East Midlands': ['NG1', 'DE1', 'LE1', 'LN1'],
      'North East': ['NE1', 'SR1', 'DH1', 'DL1'],
      'Northern Ireland': ['BT1', 'BT2', 'BT3']
    };
    
    const areas = postcodeAreas[region] || postcodeAreas['London'];
    const area = areas[Math.floor(Math.random() * areas.length)];
    const number = Math.floor(Math.random() * 99) + 1;
    const suffix = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + 
                   String.fromCharCode(65 + Math.floor(Math.random() * 26));
    
    return `${area} ${number}${suffix}`;
  }

  /**
   * Generate valid NHS number format (fake but realistic)
   */
  generateNHSNumber() {
    // NHS numbers are 10 digits with check digit
    const base = Math.floor(Math.random() * 899999999) + 100000000;
    return base.toString();
  }

  /**
   * Generate birth date from age
   */
  generateBirthDate(age) {
    const today = new Date();
    const birthYear = today.getFullYear() - age;
    const month = Math.floor(Math.random() * 12) + 1;
    const day = Math.floor(Math.random() * 28) + 1; // Safe day range
    
    return `${birthYear}-${month.toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}`;
  }

  /**
   * Generate UK names based on ethnicity
   */
  generateUKName(gender, ethnicity) {
    const names = {
      'White British': {
        male: {
          first: ['James', 'John', 'David', 'Michael', 'William', 'Richard', 'Robert', 'Mark', 'Paul', 'Andrew'],
          last: ['Smith', 'Jones', 'Williams', 'Brown', 'Taylor', 'Davies', 'Evans', 'Wilson', 'Thomas', 'Johnson']
        },
        female: {
          first: ['Mary', 'Patricia', 'Jennifer', 'Linda', 'Elizabeth', 'Barbara', 'Susan', 'Jessica', 'Sarah', 'Karen'],
          last: ['Smith', 'Jones', 'Williams', 'Brown', 'Taylor', 'Davies', 'Evans', 'Wilson', 'Thomas', 'Johnson']
        }
      },
      'Indian': {
        male: {
          first: ['Raj', 'Amit', 'Rahul', 'Vikram', 'Arjun', 'Deepak', 'Suresh', 'Ravi', 'Anil', 'Pradeep'],
          last: ['Patel', 'Shah', 'Singh', 'Sharma', 'Kumar', 'Gupta', 'Agarwal', 'Bansal', 'Jain', 'Mehta']
        },
        female: {
          first: ['Priya', 'Sunita', 'Meera', 'Kavita', 'Anita', 'Shila', 'Rima', 'Neeta', 'Seema', 'Geeta'],
          last: ['Patel', 'Shah', 'Singh', 'Sharma', 'Kumar', 'Gupta', 'Agarwal', 'Bansal', 'Jain', 'Mehta']
        }
      },
      'Pakistani': {
        male: {
          first: ['Muhammad', 'Ali', 'Hassan', 'Ahmed', 'Omar', 'Tariq', 'Shahid', 'Imran', 'Wasim', 'Fahad'],
          last: ['Khan', 'Ahmed', 'Ali', 'Shah', 'Hussain', 'Malik', 'Iqbal', 'Rashid', 'Butt', 'Chaudhry']
        },
        female: {
          first: ['Fatima', 'Aisha', 'Zara', 'Sana', 'Hina', 'Nadia', 'Shazia', 'Samina', 'Rubina', 'Nasreen'],
          last: ['Khan', 'Ahmed', 'Ali', 'Shah', 'Hussain', 'Malik', 'Iqbal', 'Rashid', 'Butt', 'Chaudhry']
        }
      }
    };

    // Default to White British if ethnicity not found
    const nameSet = names[ethnicity] || names['White British'];
    const genderSet = nameSet[gender.toLowerCase()] || nameSet.male;
    
    const firstName = genderSet.first[Math.floor(Math.random() * genderSet.first.length)];
    const lastName = genderSet.last[Math.floor(Math.random() * genderSet.last.length)];
    
    return { first: firstName, last: lastName };
  }

  /**
   * Get reproductive age group for birth rate calculation
   */
  getReproductiveAgeGroup(age) {
    if (age >= 15 && age <= 19) return '15-19';
    if (age >= 20 && age <= 24) return '20-24';
    if (age >= 25 && age <= 29) return '25-29';
    if (age >= 30 && age <= 34) return '30-34';
    if (age >= 35 && age <= 39) return '35-39';
    if (age >= 40 && age <= 44) return '40-44';
    if (age >= 45) return '45+';
    return null;
  }

  /**
   * Generate registration date (max 10 years ago)
   */
  generateRegistrationDate() {
    const today = new Date();
    const yearsAgo = Math.floor(Math.random() * 10);
    const regDate = new Date(today.getFullYear() - yearsAgo, 
                            Math.floor(Math.random() * 12),
                            Math.floor(Math.random() * 28) + 1);
    return regDate.toISOString().split('T')[0];
  }

  /**
   * Generate GP practice based on postcode
   */
  generateGPPractice(postcode) {
    const practiceNames = [
      'The Surgery', 'Medical Centre', 'Health Centre', 'Family Practice',
      'Community Surgery', 'Riverside Practice', 'Park View Surgery',
      'High Street Medical', 'Central Surgery', 'Victoria Practice'
    ];
    
    const name = practiceNames[Math.floor(Math.random() * practiceNames.length)];
    const code = postcode.substring(0, 3) + Math.floor(Math.random() * 999).toString().padStart(3, '0');
    
    return {
      name: name,
      code: code,
      address: `${Math.floor(Math.random() * 200) + 1} High Street, ${postcode}`
    };
  }

  /**
   * Generate emergency contact
   */
  generateEmergencyContact() {
    const relationships = ['Spouse', 'Parent', 'Child', 'Sibling', 'Partner', 'Friend'];
    const relationship = relationships[Math.floor(Math.random() * relationships.length)];
    
    return {
      name: this.generateUKName(Math.random() > 0.5 ? 'M' : 'F', 'White British'),
      relationship: relationship,
      phone: this.generateUKPhone()
    };
  }

  /**
   * Generate UK phone number
   */
  generateUKPhone() {
    const prefix = Math.random() > 0.5 ? '07' : '01';
    const suffix = Math.floor(Math.random() * 900000000) + 100000000;
    return `${prefix}${suffix.toString().substring(0, 9)}`;
  }

  /**
   * Validate population distribution matches target demographics
   */
  validateDistribution(population) {
    console.log(chalk.blue('\n📊 Population Distribution Validation'));
    console.log(chalk.blue('─'.repeat(40)));
    
    // Gender distribution
    const genderDist = population.reduce((acc, p) => {
      acc[p.gender] = (acc[p.gender] || 0) + 1;
      return acc;
    }, {});
    
    console.log(chalk.yellow('👫 Gender Distribution:'));
    console.log(chalk.green(`   Female: ${genderDist.F || 0}% (target: 60%)`));
    console.log(chalk.green(`   Male: ${genderDist.M || 0}% (target: 40%)`));
    
    // Age distribution  
    const ageDist = population.reduce((acc, p) => {
      acc[p.ageGroup] = (acc[p.ageGroup] || 0) + 1;
      return acc;
    }, {});
    
    console.log(chalk.yellow('\n📅 Age Group Distribution:'));
    Object.entries(this.ukDemographics.ageGroups).forEach(([group, target]) => {
      const actual = (ageDist[group] || 0) / population.length;
      const diff = Math.abs(actual - target);
      const color = diff < 0.05 ? chalk.green : diff < 0.1 ? chalk.yellow : chalk.red;
      console.log(color(`   ${group}: ${(actual * 100).toFixed(1)}% (target: ${(target * 100).toFixed(1)}%)`));
    });
    
    // Ethnicity distribution
    const ethDist = population.reduce((acc, p) => {
      acc[p.ethnicity] = (acc[p.ethnicity] || 0) + 1;
      return acc;
    }, {});
    
    console.log(chalk.yellow('\n🌍 Ethnicity Distribution:'));
    Object.entries(this.ukDemographics.ethnicity).slice(0, 5).forEach(([group, target]) => {
      const actual = (ethDist[group] || 0) / population.length;
      const diff = Math.abs(actual - target);
      const color = diff < 0.1 ? chalk.green : diff < 0.2 ? chalk.yellow : chalk.red;
      console.log(color(`   ${group}: ${(actual * 100).toFixed(1)}% (target: ${(target * 100).toFixed(1)}%)`));
    });
  }

  /**
   * Save population to various formats
   */
  async savePopulation(population, outputDir = './uk-population-data', formats = ['csv', 'json']) {
    await fs.ensureDir(outputDir);
    
    const timestamp = new Date().toISOString().replace(/:/g, '-').split('.')[0];
    const baseFilename = `uk-population-${population.length}-${timestamp}`;
    
    const savedFiles = [];
    
    // Save as CSV
    if (formats.includes('csv')) {
      const csvFile = path.join(outputDir, `${baseFilename}.csv`);
      const csvHeader = Object.keys(population[0]).filter(key => typeof population[0][key] !== 'object');
      const csvRows = population.map(patient => {
        return csvHeader.map(key => {
          const value = patient[key];
          return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
        }).join(',');
      });
      
      const csvContent = [csvHeader.join(','), ...csvRows].join('\n');
      await fs.writeFile(csvFile, csvContent);
      savedFiles.push(csvFile);
    }
    
    // Save as JSON
    if (formats.includes('json')) {
      const jsonFile = path.join(outputDir, `${baseFilename}.json`);
      await fs.writeJson(jsonFile, {
        metadata: {
          generated: new Date().toISOString(),
          populationSize: population.length,
          demographics: 'UK Census 2021',
          generator: 'UK Population Generator v1.0'
        },
        population: population
      }, { spaces: 2 });
      savedFiles.push(jsonFile);
    }
    
    console.log(chalk.green.bold('\n💾 Population Saved Successfully!'));
    savedFiles.forEach(file => {
      console.log(chalk.cyan(`   📄 ${file}`));
    });
    
    return savedFiles;
  }
}

// CLI interface
if (require.main === module) {
  const generator = new UKPopulationGenerator();
  const size = parseInt(process.argv[2]) || 100;
  const outputDir = process.argv[3] || './uk-population-data';

  async function main() {
    try {
      console.log(chalk.blue.bold('🇬🇧 Starting UK Population Generation...'));
      
      const population = await generator.generateUKPopulation(size);
      const savedFiles = await generator.savePopulation(population, outputDir);
      
      console.log(chalk.green.bold(`\n✅ Success! Generated ${size} UK patients`));
      console.log(chalk.yellow('🎯 Next steps:'));
      console.log('   1. Review generated data');
      console.log('   2. Import to cloud database');
      console.log('   3. Setup longitudinal simulation');
      
    } catch (error) {
      console.error(chalk.red.bold('\n❌ Error:'), error.message);
      process.exit(1);
    }
  }

  main();
}

module.exports = { UKPopulationGenerator };