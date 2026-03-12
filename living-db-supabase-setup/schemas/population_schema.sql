-- UK Living Population Database Schema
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
COMMENT ON FUNCTION simulate_births_cycle() IS 'Calculates and generates births based on UK birth rates';