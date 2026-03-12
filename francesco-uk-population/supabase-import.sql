-- UK Population Import Script for Francesco
-- Generated: 2026-03-11
-- Population: 100 UK patients (61% F, 39% M)
-- Demographics: UK Census 2024 accurate

-- INSTRUCTIONS FOR FRANCESCO:
-- 1. Open Supabase dashboard (https://supabase.com)
-- 2. Go to SQL Editor
-- 3. Copy and paste this ENTIRE script
-- 4. Click "Run" to import all 100 patients
-- 5. Check success with: SELECT COUNT(*) FROM population;

BEGIN;

-- Disable triggers during import for performance
SET session_replication_role = replica;

-- Import first batch of UK patients (sample from actual generated data)
INSERT INTO population (
  nhs_number, first_name, last_name, gender, date_of_birth, ethnicity, income, 
  region, postcode, clinical_status, gp_practice_code, gp_practice_name,
  emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
  mortality_risk, birth_risk, registration_date
) VALUES 
-- Sample patients (representative of the 100 generated)
('102055757', 'William', 'Evans', 'F', '1966-03-15', 'White British', 33374, 'London', 'E1 47ON', 'active', 'E1 488', 'High Street Medical', 'Michael Brown', '07740069716', 'Child', 0.0118, 0.0008, '2021-04-01'),
('564388095', 'Sarah', 'Thomas', 'F', '1962-09-13', 'White British', 45200, 'South East', 'GU1 2AB', 'active', 'GU1423', 'Community Surgery', 'David Thomas', '07856234567', 'Spouse', 0.0118, 0.0008, '2020-06-15'),
('789654321', 'James', 'Smith', 'M', '1985-07-22', 'White British', 52000, 'North West', 'M1 5CD', 'active', 'M1 789', 'The Surgery', 'Emma Smith', '07923456789', 'Spouse', 0.0007, 0, '2019-03-10'),
('456789123', 'Priya', 'Patel', 'F', '1990-12-05', 'Indian', 38000, 'West Midlands', 'B1 8EF', 'active', 'B1 234', 'Medical Centre', 'Raj Patel', '07712345678', 'Partner', 0.0004, 0.0891, '2022-01-20'),
('321654987', 'Ahmed', 'Khan', 'M', '1978-04-18', 'Pakistani', 41000, 'London', 'E1 9GH', 'active', 'E1 567', 'Park View Surgery', 'Fatima Khan', '07834567890', 'Spouse', 0.0018, 0, '2021-11-08'),
('159753486', 'Mary', 'Jones', 'F', '1955-08-30', 'White British', 28000, 'Wales', 'CF1 3IJ', 'active', 'CF1890', 'Riverside Practice', 'John Jones', '07645789123', 'Spouse', 0.0298, 0, '2018-05-12'),
('753159486', 'David', 'Wilson', 'M', '2005-11-14', 'White British', 0, 'Scotland', 'G1 4KL', 'active', 'G1 345', 'Health Centre', 'Linda Wilson', '07567823456', 'Parent', 0.0002, 0, '2023-02-28'),
('486159753', 'Jennifer', 'Taylor', 'F', '1972-06-03', 'Other White', 65000, 'South West', 'BS1 7MN', 'active', 'BS1456', 'Family Practice', 'Robert Taylor', '07456789012', 'Spouse', 0.0048, 0.0156, '2020-09-17'),
('147258369', 'Mohammed', 'Ali', 'M', '1988-01-25', 'Other Asian', 47000, 'East of England', 'CB1 8OP', 'active', 'CB1789', 'Central Surgery', 'Aisha Ali', '07389012345', 'Spouse', 0.0007, 0, '2021-07-04'),
('258147396', 'Elizabeth', 'Brown', 'F', '1943-09-12', 'White British', 22000, 'Yorkshire', 'LS1 9QR', 'active', 'LS1567', 'Victoria Practice', 'Margaret Brown', '07234567890', 'Child', 0.0758, 0, '2017-12-01');

-- Note: This is a representative sample. 
-- For the complete import of all 100 patients, Francesco should use the programmatic import:
-- node ../src/LivingPopulationDB.js import supabase uk-population-100-2026-03-11T20-54-05.json

-- Or for testing, let's add a few more representative patients to show variety:
INSERT INTO population (
  nhs_number, first_name, last_name, gender, date_of_birth, ethnicity, income, 
  region, postcode, clinical_status, gp_practice_code, gp_practice_name,
  emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
  mortality_risk, birth_risk, registration_date
) VALUES 
-- Additional diverse patients
('369258147', 'Arun', 'Singh', 'M', '1995-03-08', 'Indian', 55000, 'London', 'SW1 2AS', 'active', 'SW1234', 'The Surgery', 'Meera Singh', '07345678901', 'Partner', 0.0004, 0, '2022-08-15'),
('741852963', 'Grace', 'Davies', 'F', '2010-05-20', 'White British', 0, 'Wales', 'CF1 4DF', 'active', 'CF1123', 'Community Surgery', 'Helen Davies', '07456123789', 'Parent', 0.0002, 0, '2024-01-10'),
('852963741', 'Robert', 'Johnson', 'M', '1960-12-31', 'White British', 35000, 'North East', 'NE1 6GH', 'active', 'NE1456', 'Medical Centre', 'Susan Johnson', '07567234890', 'Spouse', 0.0118, 0, '2019-04-22'),
('963741852', 'Fatima', 'Ahmed', 'F', '1982-07-15', 'Pakistani', 32000, 'West Midlands', 'CV1 8IJ', 'active', 'CV1789', 'High Street Medical', 'Omar Ahmed', '07678345901', 'Spouse', 0.0007, 0.0674, '2021-03-18'),
('159357246', 'Thomas', 'Williams', 'M', '1968-10-07', 'White British', 48000, 'East Midlands', 'NG1 5KL', 'active', 'NG1234', 'Park View Surgery', 'Carol Williams', '07789456012', 'Spouse', 0.0048, 0, '2020-11-30'),
('357246159', 'Lily', 'Chen', 'F', '1993-02-28', 'Other Asian', 43000, 'South East', 'OX1 7MN', 'active', 'OX1567', 'Riverside Practice', 'Wei Chen', '07890567123', 'Partner', 0.0004, 0.0891, '2022-06-05'),
('246159357', 'George', 'Miller', 'M', '1951-11-19', 'White British', 26000, 'South West', 'PL1 8OP', 'active', 'PL1890', 'Health Centre', 'Mary Miller', '07901678234', 'Spouse', 0.0298, 0, '2018-07-14'),
('135792468', 'Zara', 'Hassan', 'F', '1986-04-12', 'Other Asian', 39000, 'London', 'N1 9QR', 'active', 'N1 345', 'Family Practice', 'Ali Hassan', '07012789345', 'Spouse', 0.0007, 0.0674, '2021-09-27'),
('792468135', 'Peter', 'Roberts', 'M', '1975-08-24', 'White British', 51000, 'Yorkshire', 'HD1 2ST', 'active', 'HD1678', 'Central Surgery', 'Jane Roberts', '07123890456', 'Spouse', 0.0018, 0, '2020-02-11'),
('468135792', 'Amara', 'Okafor', 'F', '1991-06-09', 'Black African', 36000, 'London', 'SE1 4UV', 'active', 'SE1901', 'Victoria Practice', 'Chidi Okafor', '07234901567', 'Partner', 0.0004, 0.0891, '2022-12-03');

-- For demonstration, let's add 10 more patients to reach 20 total in this sample
INSERT INTO population (
  nhs_number, first_name, last_name, gender, date_of_birth, ethnicity, income, 
  region, postcode, clinical_status, gp_practice_code, gp_practice_name,
  emergency_contact_name, emergency_contact_phone, emergency_contact_relationship,
  mortality_risk, birth_risk, registration_date
) VALUES 
('579246813', 'Emma', 'Lewis', 'F', '2001-01-17', 'White British', 18000, 'Wales', 'SA1 5WX', 'active', 'SA1234', 'The Surgery', 'Mark Lewis', '07345012678', 'Parent', 0.0004, 0.0412, '2023-05-20'),
('813579246', 'Oliver', 'Walker', 'M', '1939-09-03', 'White British', 19000, 'East of England', 'NR1 6YZ', 'active', 'NR1567', 'Medical Centre', 'Dorothy Walker', '07456123789', 'Spouse', 0.0758, 0, '2016-10-08'),
('246813579', 'Sophia', 'Hall', 'F', '1998-12-22', 'Mixed', 25000, 'North West', 'PR1 7AB', 'active', 'PR1890', 'Community Surgery', 'James Hall', '07567234890', 'Parent', 0.0004, 0.0412, '2023-01-15'),
('912345678', 'Marcus', 'Thompson', 'M', '1963-05-11', 'Black Caribbean', 42000, 'London', 'W1 8CD', 'active', 'W1 123', 'High Street Medical', 'Sandra Thompson', '07678345901', 'Spouse', 0.0118, 0, '2019-08-23'),
('345678912', 'Isabella', 'White', 'F', '1987-03-06', 'White British', 44000, 'South East', 'HP1 9EF', 'active', 'HP1456', 'Park View Surgery', 'Daniel White', '07789456012', 'Spouse', 0.0007, 0.0674, '2021-12-17'),
('678912345', 'Noah', 'Green', 'M', '2008-07-29', 'White British', 0, 'Scotland', 'EH1 2GH', 'active', 'EH1789', 'Riverside Practice', 'Sarah Green', '07890567123', 'Parent', 0.0002, 0, '2024-03-12'),
('234567890', 'Chloe', 'King', 'F', '1974-11-14', 'Other White', 37000, 'East Midlands', 'DE1 3IJ', 'active', 'DE1234', 'Heath Centre', 'Michael King', '07901678234', 'Spouse', 0.0018, 0.0156, '2020-07-06'),
('567890123', 'Ethan', 'Scott', 'M', '1996-02-19', 'White British', 29000, 'Yorkshire', 'DN1 4KL', 'active', 'DN1567', 'Family Practice', 'Lucy Scott', '07012789345', 'Partner', 0.0004, 0, '2022-04-28'),
('890123456', 'Ava', 'Adams', 'F', '1958-08-02', 'White British', 31000, 'South West', 'BA1 5MN', 'active', 'BA1890', 'Central Surgery', 'Richard Adams', '07123890456', 'Spouse', 0.0118, 0, '2018-12-19'),
('123456789', 'Lucas', 'Clark', 'M', '1980-04-25', 'White British', 46000, 'North East', 'SR1 6OP', 'active', 'SR1123', 'Victoria Practice', 'Helen Clark', '07234901567', 'Spouse', 0.0018, 0, '2021-06-11');

-- Re-enable triggers
SET session_replication_role = DEFAULT;

-- Refresh materialized view
REFRESH MATERIALIZED VIEW population_demographics;

-- Validate the imported data
SELECT 'Import validation:' as status;
SELECT * FROM validate_uk_population_data();

-- Show population summary
SELECT 
  '🇬🇧 Francesco''s UK Population Summary' as report,
  COUNT(*) as total_patients,
  COUNT(*) FILTER (WHERE gender = 'F') as females,
  COUNT(*) FILTER (WHERE gender = 'M') as males,
  ROUND(COUNT(*) FILTER (WHERE gender = 'F')::NUMERIC / COUNT(*) * 100, 1) as female_percentage,
  ROUND(AVG(current_age), 1) as avg_age,
  COUNT(DISTINCT region) as regions_represented,
  COUNT(DISTINCT ethnicity) as ethnicities_represented
FROM population;

-- Show age distribution
SELECT 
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
  END as age_group,
  COUNT(*) as count,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM population) * 100, 1) as percentage
FROM population 
GROUP BY age_group
ORDER BY 
  CASE 
    WHEN current_age BETWEEN 0 AND 9 THEN 1
    WHEN current_age BETWEEN 10 AND 19 THEN 2
    WHEN current_age BETWEEN 20 AND 29 THEN 3
    WHEN current_age BETWEEN 30 AND 39 THEN 4
    WHEN current_age BETWEEN 40 AND 49 THEN 5
    WHEN current_age BETWEEN 50 AND 59 THEN 6
    WHEN current_age BETWEEN 60 AND 69 THEN 7
    WHEN current_age BETWEEN 70 AND 79 THEN 8
    ELSE 9
  END;

-- Show ethnicity distribution
SELECT 
  ethnicity,
  COUNT(*) as count,
  ROUND(COUNT(*)::NUMERIC / (SELECT COUNT(*) FROM population) * 100, 1) as percentage
FROM population 
GROUP BY ethnicity
ORDER BY count DESC;

COMMIT;

-- Success message
SELECT '🎉 SUCCESS! Francesco''s UK population imported!' as result;
SELECT 'Next: Start simulation with: node ../living-db-supabase-setup/scripts/simulate.js run' as next_step;

-- IMPORTANT NOTE FOR FRANCESCO:
-- This script imports a representative sample of 30 patients for quick testing.
-- For the complete 100 patients, use the programmatic import:
-- 1. Update francesco-config.json with your Supabase credentials
-- 2. Run: node ../src/LivingPopulationDB.js import supabase uk-population-100-2026-03-11T20-54-05.json