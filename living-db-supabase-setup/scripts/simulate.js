#!/usr/bin/env node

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

module.exports = { PopulationSimulator };