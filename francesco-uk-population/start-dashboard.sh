#!/bin/bash

# 🌐 Francesco's Live Population Dashboard Launcher
# Starts both the simulation and the web dashboard

echo "🌐 Francesco's Live Population Dashboard"
echo "======================================="
echo "🚀 Starting live simulation with web dashboard"
echo "📊 Dashboard will be available at: http://localhost:3000"
echo ""

# Check if population file exists
POPULATION_FILE="uk-population-100-2026-03-11T20-54-05.json"
if [ ! -f "$POPULATION_FILE" ]; then
    echo "❌ Population file not found: $POPULATION_FILE"
    echo "💡 Make sure you're in the francesco-uk-population directory"
    exit 1
fi

# Install dashboard dependencies
echo "📦 Installing dashboard dependencies..."
cd /workspaces/synthea-cli
npm install express socket.io
cd /workspaces/synthea-cli/francesco-uk-population

# Function to cleanup background processes
cleanup() {
    echo ""
    echo "🛑 Shutting down dashboard and simulation..."
    
    # Kill dashboard server
    if [ ! -z "$DASHBOARD_PID" ]; then
        kill $DASHBOARD_PID 2>/dev/null
    fi
    
    # Kill simulation process
    if [ ! -z "$SIMULATION_PID" ]; then
        kill $SIMULATION_PID 2>/dev/null
    fi
    
    echo "✅ Cleanup complete"
    exit 0
}

# Set up cleanup on exit
trap cleanup SIGINT SIGTERM EXIT

# Start dashboard server in background
echo "📊 Starting dashboard server..."
node dashboard-server.js &
DASHBOARD_PID=$!

# Wait a moment for dashboard to start
sleep 3

# Check if dashboard started successfully
if kill -0 $DASHBOARD_PID 2>/dev/null; then
    echo "✅ Dashboard server started (PID: $DASHBOARD_PID)"
    echo "🌐 Dashboard available at: http://localhost:3000"
    echo ""
else
    echo "❌ Failed to start dashboard server"
    exit 1
fi

# Start simulation in background
echo "🎬 Starting live simulation..."
echo "⏰ 1 REAL MINUTE = 1 SIMULATED MONTH"
echo "📈 1 REAL HOUR = 1 SIMULATED YEAR"
echo ""

# Create a unique simulation directory for this run
SIMULATION_DIR="live_dashboard_$(date +%Y%m%d_%H%M%S)"
mkdir -p "$SIMULATION_DIR"

# Start the simulation
node RealTimeDiseaseSimulator.js "$POPULATION_FILE" "$SIMULATION_DIR" &
SIMULATION_PID=$!

# Wait a moment for simulation to start
sleep 2

# Check if simulation started successfully
if kill -0 $SIMULATION_PID 2>/dev/null; then
    echo "✅ Live simulation started (PID: $SIMULATION_PID)"
    echo "📁 Simulation output: $SIMULATION_DIR"
    echo ""
else
    echo "❌ Failed to start simulation"
    cleanup
    exit 1
fi

# Show status and instructions
echo "🎉 FRANCESCO'S LIVE POPULATION DASHBOARD IS RUNNING!"
echo "═══════════════════════════════════════════════════"
echo ""
echo "📊 To view the dashboard:"
echo "   🌐 Open browser: http://localhost:3000"
echo "   📱 Real-time updates automatically"
echo "   📈 Live charts and disease progression"
echo ""
echo "⚡ Live Simulation Features:"
echo "   🕐 Time scale: 1 real minute = 1 simulated month"
echo "   🏥 Disease development based on UK NHS statistics"
echo "   📊 Comprehensive medical analytics every 12 months"
echo "   👥 100 UK patients aging, getting sick, recovering"
echo ""
echo "🛑 To stop everything: Press Ctrl+C"
echo ""

# Open browser automatically (if available)
if command -v xdg-open > /dev/null; then
    echo "🌐 Opening dashboard in browser..."
    xdg-open http://localhost:3000 &
elif command -v open > /dev/null; then
    echo "🌐 Opening dashboard in browser..."
    open http://localhost:3000 &
fi

# Monitor processes and wait
echo "👁️  Monitoring simulation and dashboard..."
echo "📊 Dashboard: http://localhost:3000"
echo "⏸️  Press Ctrl+C to stop"
echo ""

# Keep script running and monitor processes
while true; do
    # Check if dashboard is still running
    if ! kill -0 $DASHBOARD_PID 2>/dev/null; then
        echo "❌ Dashboard server stopped unexpectedly"
        cleanup
        exit 1
    fi
    
    # Check if simulation is still running
    if ! kill -0 $SIMULATION_PID 2>/dev/null; then
        echo "❌ Simulation stopped unexpectedly"
        cleanup
        exit 1
    fi
    
    # Show status every 30 seconds
    echo "✅ Status: Dashboard (PID: $DASHBOARD_PID) | Simulation (PID: $SIMULATION_PID) | $(date +%H:%M:%S)"
    
    sleep 30
done