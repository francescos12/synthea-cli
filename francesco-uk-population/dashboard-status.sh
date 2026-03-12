#!/bin/bash

# 📊 Dashboard Status Checker
# Shows running processes and access information

echo "🌐 Francesco's Dashboard Status"
echo "==============================="

# Check if dashboard server is running
DASHBOARD_PID=$(pgrep -f "dashboard-server.js")
if [ -n "$DASHBOARD_PID" ]; then
    echo "✅ Dashboard server: RUNNING (PID: $DASHBOARD_PID)"
    echo "   🌐 URL: http://localhost:3000"
    echo "   📱 Browser access: Available"
else
    echo "❌ Dashboard server: NOT RUNNING"
    echo "   💡 Start with: node dashboard-server.js"
fi

echo ""

# Check if simulation is running
SIMULATION_PID=$(pgrep -f "RealTimeDiseaseSimulator.js")
if [ -n "$SIMULATION_PID" ]; then
    echo "✅ Live simulation: RUNNING (PID: $SIMULATION_PID)"
    echo "   ⏰ Time scale: 1 min = 1 month"
    echo "   📊 Data updates: Real-time"
else
    echo "❌ Live simulation: NOT RUNNING"
    echo "   💡 Start with: ./start-live-simulation.sh"
fi

echo ""

# Check for simulation data directories
echo "📁 Simulation Data:"
DATA_DIRS=$(ls -1d live_simulation_* analytics_demo 2>/dev/null | head -3)
if [ -n "$DATA_DIRS" ]; then
    for dir in $DATA_DIRS; do
        if [ -d "$dir" ]; then
            FILE_COUNT=$(find "$dir" -name "*.json" -o -name "*.jsonl" | wc -l)
            echo "   📂 $dir ($FILE_COUNT files)"
        fi
    done
else
    echo "   📂 No simulation data found"
    echo "   💡 Run simulation to generate data"
fi

echo ""

# Show quick access commands
echo "🚀 Quick Commands:"
echo "   ./start-dashboard.sh     - Start full dashboard + simulation"
echo "   node dashboard-server.js - Dashboard only"
echo "   ./start-live-simulation.sh - Simulation only"
echo "   ./demo-analytics.js      - Quick analytics demo"

echo ""

# Check if we can open browser
if command -v xdg-open > /dev/null || command -v open > /dev/null; then
    if [ -n "$DASHBOARD_PID" ]; then
        echo "🌐 Open dashboard: http://localhost:3000"
    fi
fi

echo "📊 Dashboard features: Live charts, disease analytics, real-time updates"