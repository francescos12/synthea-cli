-- UK Living Population Dashboard Queries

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
SELECT * FROM validate_uk_population_data();