const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const fs = require('fs-extra');
const chalk = require('chalk');

class PopulationDashboard {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server);
    this.port = 3000;
    
    // Data tracking
    this.currentSimulationData = null;
    this.simulationHistory = [];
    this.isWatching = false;
    this.watchInterval = null;
    
    this.setupRoutes();
    this.setupWebSocket();
  }

  setupRoutes() {
    // Serve static files
    this.app.use(express.static(path.join(__dirname, 'dashboard')));
    
    // Main dashboard route
    this.app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'dashboard', 'index.html'));
    });

    // API Routes
    this.app.get('/api/current-data', (req, res) => {
      res.json({
        current: this.currentSimulationData,
        history: this.simulationHistory.slice(-100), // Last 100 data points
        isLive: this.isWatching
      });
    });

    this.app.get('/api/population-summary', async (req, res) => {
      try {
        const summary = await this.getPopulationSummary();
        res.json(summary);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/disease-analytics', async (req, res) => {
      try {
        const analytics = await this.getDiseaseAnalytics();
        res.json(analytics);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.post('/api/start-watching', (req, res) => {
      this.startWatching();
      res.json({ message: 'Started watching simulation data', isWatching: true });
    });

    this.app.post('/api/stop-watching', (req, res) => {
      this.stopWatching();
      res.json({ message: 'Stopped watching simulation data', isWatching: false });
    });

    // Medical Records API Endpoints
    this.app.get('/api/medical-records/index', async (req, res) => {
      try {
        const indexPath = path.join(__dirname, 'medical-records', 'medical_records_index.json');
        if (await fs.pathExists(indexPath)) {
          const index = await fs.readJson(indexPath);
          res.json(index);
        } else {
          res.status(404).json({ error: 'Medical records index not found' });
        }
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/medical-records/patient/:id', async (req, res) => {
      try {
        const patientId = req.params.id;
        const recordPath = path.join(__dirname, 'medical-records', `patient_${patientId}_medical_record.json`);
        
        if (await fs.pathExists(recordPath)) {
          const record = await fs.readJson(recordPath);
          res.json(record);
        } else {
          res.status(404).json({ error: `Medical record not found for patient ${patientId}` });
        }
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/medical-records/search', async (req, res) => {
      try {
        const { query, type } = req.query;
        const indexPath = path.join(__dirname, 'medical-records', 'medical_records_index.json');
        
        if (!await fs.pathExists(indexPath)) {
          return res.status(404).json({ error: 'Medical records index not found' });
        }

        const index = await fs.readJson(indexPath);
        let results = [];

        if (type === 'name') {
          results = index.patients.filter(patient => 
            patient.name.toLowerCase().includes(query.toLowerCase()) ||
            patient.id.toLowerCase().includes(query.toLowerCase()) ||
            patient.nhsNumber.toLowerCase().includes(query.toLowerCase())
          );
        } else if (type === 'condition') {
          // Search for patients with specific condition
          for (const patient of index.patients) {
            const recordPath = path.join(__dirname, 'medical-records', patient.filePath);
            if (await fs.pathExists(recordPath)) {
              const record = await fs.readJson(recordPath);
              const hasCondition = record.medicalHistory.chronicConditions.some(cond => 
                cond.toLowerCase().includes(query.toLowerCase())
              );
              if (hasCondition) {
                results.push({
                  ...patient,
                  conditions: record.medicalHistory.chronicConditions
                });
              }
            }
          }
        } else if (type === 'age') {
          const [minAge, maxAge] = query.split('-').map(age => parseInt(age.trim()));
          results = index.patients.filter(patient => 
            patient.age >= minAge && patient.age <= maxAge
          );
        }

        res.json({ results, total: results.length });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.get('/api/medical-records/statistics', async (req, res) => {
      try {
        const indexPath = path.join(__dirname, 'medical-records', 'medical_records_index.json');
        
        if (!await fs.pathExists(indexPath)) {
          return res.status(404).json({ error: 'Medical records index not found' });
        }

        const index = await fs.readJson(indexPath);
        
        // Calculate additional statistics
        const totalConditions = Object.values(index.statistics.conditions).reduce((a, b) => a + b, 0);
        const totalMedications = Object.values(index.statistics.medications).reduce((a, b) => a + b, 0);
        
        res.json({
          ...index.statistics,
          totals: {
            records: index.totalRecords,
            conditions: totalConditions,
            medications: totalMedications
          },
          averages: {
            conditionsPerPatient: (totalConditions / index.totalRecords).toFixed(1),
            medicationsPerPatient: (totalMedications / index.totalRecords).toFixed(1)
          }
        });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });
  }

  setupWebSocket() {
    this.io.on('connection', (socket) => {
      console.log(chalk.green('📱 New dashboard connection'));
      
      // Send initial data
      socket.emit('population-update', {
        current: this.currentSimulationData,
        history: this.simulationHistory.slice(-50),
        isLive: this.isWatching
      });

      socket.on('request-data', () => {
        socket.emit('population-update', {
          current: this.currentSimulationData,
          history: this.simulationHistory.slice(-50),
          isLive: this.isWatching
        });
      });

      socket.on('disconnect', () => {
        console.log(chalk.gray('📱 Dashboard connection closed'));
      });
    });
  }

  startWatching() {
    if (this.isWatching) return;
    
    this.isWatching = true;
    console.log(chalk.blue('👁️  Started watching simulation data...'));
    
    // Watch for simulation files and updates
    this.watchInterval = setInterval(() => {
      this.updateData();
    }, 5000); // Update every 5 seconds
    
    // Initial data load
    this.updateData();
  }

  stopWatching() {
    if (!this.isWatching) return;
    
    this.isWatching = false;
    if (this.watchInterval) {
      clearInterval(this.watchInterval);
      this.watchInterval = null;
    }
    console.log(chalk.yellow('👁️  Stopped watching simulation data'));
  }

  async updateData() {
    try {
      // Look for latest simulation output directories
      const simulationDirs = await this.findSimulationDirectories();
      
      if (simulationDirs.length === 0) {
        return;
      }

      // Get the most recent simulation directory
      const latestDir = simulationDirs[0];
      const newData = await this.readSimulationData(latestDir);
      
      if (newData && JSON.stringify(newData) !== JSON.stringify(this.currentSimulationData)) {
        this.currentSimulationData = newData;
        this.simulationHistory.push({
          timestamp: new Date().toISOString(),
          ...newData
        });

        // Keep only last 200 history entries
        if (this.simulationHistory.length > 200) {
          this.simulationHistory = this.simulationHistory.slice(-200);
        }

        // Broadcast to all connected clients
        this.io.emit('population-update', {
          current: this.currentSimulationData,
          history: this.simulationHistory.slice(-50),
          isLive: this.isWatching,
          timestamp: new Date().toISOString()
        });
      }
    } catch (error) {
      console.error(chalk.red('Error updating data:'), error.message);
    }
  }

  async findSimulationDirectories() {
    try {
      const files = await fs.readdir('.');
      const simulationDirs = files
        .filter(file => file.startsWith('live_simulation_') || file.startsWith('analytics_demo'))
        .map(dir => {
          const stats = fs.statSync(dir);
          return {
            name: dir,
            mtime: stats.mtime
          };
        })
        .sort((a, b) => b.mtime - a.mtime); // Most recent first

      return simulationDirs;
    } catch (error) {
      return [];
    }
  }

  async readSimulationData(simulationDir) {
    try {
      const dirPath = simulationDir.name;
      
      // Try to read latest medical report
      let medicalReport = null;
      try {
        const reportFiles = await fs.readdir(dirPath);
        const latestReport = reportFiles
          .filter(f => f.startsWith('medical_report_year_'))
          .sort()
          .pop();
        
        if (latestReport) {
          medicalReport = await fs.readJson(path.join(dirPath, latestReport));
        }
      } catch (err) {
        // Medical report not available yet
      }

      // Try to read monthly events
      let monthlyEvents = [];
      try {
        const eventsFile = path.join(dirPath, 'monthly_events.jsonl');
        if (await fs.pathExists(eventsFile)) {
          const eventsData = await fs.readFile(eventsFile, 'utf8');
          monthlyEvents = eventsData
            .trim()
            .split('\n')
            .filter(line => line.trim())
            .map(line => JSON.parse(line))
            .slice(-20); // Last 20 events
        }
      } catch (err) {
        // Events file not available
      }

      // Try to read snapshots
      let latestSnapshot = null;
      try {
        const snapshotDir = path.join(dirPath, 'snapshots');
        if (await fs.pathExists(snapshotDir)) {
          const snapshots = await fs.readdir(snapshotDir);
          const latestSnapshotFile = snapshots
            .filter(f => f.startsWith('year_'))
            .sort()
            .pop();
          
          if (latestSnapshotFile) {
            latestSnapshot = await fs.readJson(path.join(snapshotDir, latestSnapshotFile));
          }
        }
      } catch (err) {
        // Snapshots not available
      }

      return {
        simulationDir: dirPath,
        lastUpdate: new Date().toISOString(),
        medicalReport,
        recentEvents: monthlyEvents,
        latestSnapshot,
        isActive: await this.isSimulationActive(dirPath)
      };
      
    } catch (error) {
      console.error(`Error reading simulation data from ${simulationDir.name}:`, error.message);
      return null;
    }
  }

  async isSimulationActive(dirPath) {
    try {
      // Check if monthly_events.jsonl has been updated recently (within last 2 minutes)
      const eventsFile = path.join(dirPath, 'monthly_events.jsonl');
      if (await fs.pathExists(eventsFile)) {
        const stats = await fs.stat(eventsFile);
        const lastModified = new Date(stats.mtime);
        const now = new Date();
        const diffMinutes = (now - lastModified) / (1000 * 60);
        return diffMinutes < 2; // Active if updated within last 2 minutes
      }
    } catch (error) {
      // File doesn't exist or other error
    }
    return false;
  }

  async getPopulationSummary() {
    if (!this.currentSimulationData) {
      throw new Error('No simulation data available');
    }

    const data = this.currentSimulationData;
    
    if (data.latestSnapshot) {
      const analytics = data.latestSnapshot.analytics;
      const population = data.latestSnapshot.population || [];
      
      const living = population.filter(p => p.status === 'alive');
      const deceased = population.filter(p => p.status === 'deceased');
      
      return {
        totalPopulation: population.length,
        livingPopulation: living.length,
        deceasedPopulation: deceased.length,
        averageAge: living.length > 0 ? 
          (living.reduce((sum, p) => sum + p.age, 0) / living.length).toFixed(1) : 0,
        genderDistribution: {
          male: living.filter(p => p.gender === 'M').length,
          female: living.filter(p => p.gender === 'F').length
        },
        year: data.latestSnapshot.year || 0,
        isActive: data.isActive,
        lastUpdate: data.lastUpdate
      };
    }
    
    return {
      message: 'Waiting for simulation data...',
      isActive: data.isActive,
      lastUpdate: data.lastUpdate
    };
  }

  async getDiseaseAnalytics() {
    if (!this.currentSimulationData || !this.currentSimulationData.latestSnapshot) {
      throw new Error('No disease analytics available');
    }

    const analytics = this.currentSimulationData.latestSnapshot.analytics;
    
    if (!analytics) {
      throw new Error('Analytics data not yet available');
    }

    return {
      diseasePrevalence: analytics.diseaseAnalysis?.prevalence || {},
      diseaseByCategory: analytics.diseaseAnalysis?.byCategory || {},
      riskFactors: analytics.riskFactors?.lifestyle || {},
      mortality: analytics.mortality?.overall || {},
      year: this.currentSimulationData.latestSnapshot.year || 0
    };
  }

  start() {
    this.server.listen(this.port, () => {
      console.log(chalk.blue.bold('\n🌐 Francesco\'s Population Dashboard'));
      console.log(chalk.blue('═'.repeat(50)));
      console.log(chalk.green(`📊 Dashboard running at: http://localhost:${this.port}`));
      console.log(chalk.green(`🔄 Real-time updates: WebSocket enabled`));
      console.log(chalk.yellow(`📱 Open in browser to view live population data`));
      console.log(chalk.blue('═'.repeat(50)));
      
      // Auto-start watching for data
      this.startWatching();
    });
  }

  stop() {
    this.stopWatching();
    this.server.close();
  }
}

// CLI interface
if (require.main === module) {
  const dashboard = new PopulationDashboard();
  
  dashboard.start();
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log(chalk.yellow('\n📊 Shutting down dashboard...'));
    dashboard.stop();
    process.exit(0);
  });
}

module.exports = { PopulationDashboard };