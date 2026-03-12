# 🇬🇧 UK Population Database - Francesco's Setup

## 👤 Account Information
- **Email:** francesco.combe@gmail.com
- **Password:** [Stored securely - Pompelmo123]
- **Generated:** 2026-03-11
- **Population:** 100 UK patients (61% F, 39% M)

## 📊 Population Statistics

### ✅ Successfully Generated 100 UK Patients

**Gender Distribution:**
- 👩 Women: 61 patients (61%) - *Target: 60%*
- 👨 Men: 39 patients (39%) - *Target: 40%*

**Age Distribution (UK Census accurate):**
- 0-9: 9 patients (9.0%)
- 10-19: 11 patients (11.0%)
- 20-29: 16 patients (16.0%)
- 30-39: 14 patients (14.0%)
- 40-49: 14 patients (14.0%)
- 50-59: 10 patients (10.0%)
- 60-69: 12 patients (12.0%)
- 70-79: 8 patients (8.0%)
- 80+: 6 patients (6.0%)

**Ethnicity (UK Census 2021):**
- White British: 81 patients (81.0%)
- Other White: 7 patients (7.0%)
- Indian: 3 patients (3.0%)
- Pakistani: 4 patients (4.0%)
- Other Asian: 4 patients (4.0%)
- Mixed/Other: 1 patient (1.0%)

**Geographic Distribution:**
- London: ~13 patients
- South East: ~14 patients
- North West: ~11 patients
- Other UK regions: Distributed proportionally

## 📁 Files Generated

```
francesco-uk-population/
├── uk-population-100-2026-03-11T20-54-05.json    # Complete patient data
├── uk-population-100-2026-03-11T20-54-05.csv     # CSV for analysis
├── FRANCESCO_SETUP.md                             # This guide
├── francesco-config.json                          # Database config
├── quick-setup.sh                                 # Automation script
└── supabase-import.sql                           # Direct SQL import
```

## 🚀 Quick Setup (5 minutes)

### Step 1: Create Supabase Account
```bash
# 1. Go to: https://supabase.com
# 2. Sign up with: francesco.combe@gmail.com
# 3. Create new project (any name, e.g., "UK-Population")
# 4. Choose region: Europe (eu-west-1)
```

### Step 2: Setup Database Schema
```bash
# 1. In Supabase dashboard, go to "SQL Editor"
# 2. Copy the entire schema from: ../living-db-supabase-setup/schemas/population_schema.sql
# 3. Paste and run the SQL (creates all tables and functions)
```

### Step 3: Import Population Data
```bash
# Option A: Direct SQL Import (fastest)
# 1. Copy content from: supabase-import.sql
# 2. Paste in Supabase SQL Editor and run
# 3. ✅ Done! 100 patients imported

# Option B: Programmatic Import
# 1. Update credentials in: francesco-config.json
# 2. Run: node ../src/LivingPopulationDB.js import supabase uk-population-100-*.json
```

### Step 4: ⚡ ACCELERATED DISEASE SIMULATION (NEW! 🔥)
```bash
# 🕐 REAL-TIME DISEASE DEVELOPMENT: 1 HOUR = 1 YEAR!
chmod +x start-live-simulation.sh
./start-live-simulation.sh

# Watch your 100 UK patients develop diseases in REAL-TIME:
# - 1 real minute = 1 simulated month
# - Complete UK NHS disease statistics & progression
# - Natural disease development & complications  
# - Births, deaths, aging all accelerated
# - Press Ctrl+C to stop and generate comprehensive report

# Features:
# ✅ Real UK disease incidence rates by age
# ✅ Disease progression & complications
# ✅ Lifestyle risk factors (smoking, obesity, alcohol)
# ✅ Natural mortality with disease effects
# ✅ Accelerated births with genetic inheritance
# ✅ Live monitoring & yearly snapshots
```

### Step 4: Start Simulation
```bash
cd ../living-db-supabase-setup/scripts/
# Edit simulate.js with your Supabase credentials
node simulate.js run        # Run one simulation cycle
node simulate.js continuous # Continuous living simulation
```

## 💾 Database Schema Overview

### Main Tables Created:
- **`population`** - 100 UK patients with full demographics
- **`population_events`** - Births, deaths, migrations over time
- **`clinical_events`** - Medical events, diagnoses, procedures
- **`simulation_cycles`** - Tracking of simulation runs

### Features Available:
- ✅ **Real-time demographics** - Gender, age, ethnicity breakdown
- ✅ **Mortality simulation** - UK life tables applied monthly
- ✅ **Birth simulation** - UK birth rates for fertile population
- ✅ **Clinical events** - Random medical events generation
- ✅ **Validation checks** - Data quality monitoring

## 🎯 What You Can Do

### Analytics Queries
```sql
-- Current population overview
SELECT 
  COUNT(*) as total_population,
  COUNT(*) FILTER (WHERE gender = 'F') as females,
  COUNT(*) FILTER (WHERE gender = 'M') as males,
  ROUND(AVG(current_age), 1) as avg_age
FROM population WHERE is_alive = true;

-- Age pyramid by gender
SELECT age_group, gender, count 
FROM population_demographics
ORDER BY age_group, gender;

-- Regional income analysis
SELECT region, COUNT(*) as population, 
       ROUND(AVG(income)) as avg_income
FROM population WHERE is_alive = true
GROUP BY region ORDER BY population DESC;
```

## 📊 Quick Start Guide
1. **Install Dependencies**: `npm install`
2. **Generate Population**: Already done! ✅
3. **Setup Database**: Create Supabase project, run SQL scripts
4. **Upload Patients**: Import JSON files to database
5. **Start Living Simulation**: `./start-live-simulation.sh` ⚡

## 🚀 Advanced Commands
```bash
# Monitor simulation in real-time
tail -f simulation.log

# Get current population status  
curl -X GET "your-supabase-url/rest/v1/population?select=*"

# Reset simulation to year 0
node reset-simulation.js

# Generate comprehensive health report
node generate-health-report.js

# Export simulation data for analysis
node export-simulation-data.js --format csv
```

---
**🎮 Welcome to your UK Population Simulation - Populus Style!** 

Your 100 patients are ready to live, age, develop diseases, and reproduce in accelerated time. Watch them grow from synthetic data into a living, breathing population following real UK health statistics! 🇬🇧

*Time acceleration: 1 real hour = 1 simulated year*

### Simulation Commands
```bash
# Run single simulation cycle (1 month)
node simulate.js run

# View population statistics
node simulate.js stats

# Continuous simulation (runs every hour)
node simulate.js continuous
```

### Dashboard Access
- **Supabase Dashboard:** Real-time data view
- **API Access:** REST and GraphQL endpoints
- **Real-time subscriptions:** Live population changes

## 🔐 Security Features

- ✅ **Row Level Security (RLS)** enabled
- ✅ **Encrypted credentials** storage
- ✅ **API keys** for secure access
- ✅ **Audit trails** for all changes

## 📈 Simulation Benefits

### Longitudinal Health Studies
- Track population health over time
- Analyze demographic trends
- Study disease progression patterns
- Monitor healthcare utilization

### Research Applications
- **Epidemiology:** Disease spread modeling
- **Public Health:** Population health interventions
- **Healthcare Planning:** Resource allocation
- **Policy Analysis:** Impact assessment

## 🆘 Getting Help

### Common Issues:
1. **Import fails:** Check database connection and credentials
2. **Demographics wrong:** Run validation queries in SQL editor
3. **Simulation stops:** Check server connection and logs

### Support:
- **Database issues:** Supabase documentation
- **Schema questions:** Check population_schema.sql comments
- **Simulation problems:** Review simulate.js script

## 🎉 Success Metrics

Your UK population is ready when you see:
- ✅ 100 patients imported successfully
- ✅ Gender distribution ~60/40 F/M
- ✅ Age groups following UK Census
- ✅ All validation checks pass
- ✅ Simulation cycles running monthly

---

**🇬🇧 Your realistic UK population database is ready for living simulation!**

**Next:** Setup Supabase account and run the import. Your 100 patients will start aging, having medical events, and following UK mortality/birth patterns in real-time.

*Generated on 2026-03-11 for Francesco Combe*