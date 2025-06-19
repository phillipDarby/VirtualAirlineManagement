# ✈️ Virtual Airline Management - Global Aviation Tycoon

Transform from a startup airline into a global aviation empire with **real-time flight tracking**, **AI competition**, and **comprehensive economic simulation**. Manage your fleet, optimize routes, and dominate the skies!

> **📋 For Development Info**: See [PROJECT_STATUS.md](PROJECT_STATUS.md) for technical details, roadmap, and addiction-focused feature plans.

## 🚀 Key Features

### **🌍 Global Route Network**
- **66 major airports** worldwide across all continents
- **168 available routes** with realistic flight paths
- **Real-time aircraft tracking** with curved route visualization
- **Dynamic weather system** affecting operations (rain, storms, fog, wind)

### **💼 Comprehensive Fleet Management**
- **Aircraft marketplace** with multiple financing options (cash purchase, leasing)
- **Fleet value tracking** with 4% annual depreciation
- **12+ realistic aircraft models** (A320neo, B737 MAX, A350, etc.)
- **Aircraft selling system** for fleet optimization

### **📊 Advanced Economics & Analytics**
- **$100B starting capital** to build your empire
- **Real-time financial tracking** with Net Worth and Cash Flow monitoring
- **Route profitability analysis** with detailed cost breakdowns
- **ROI optimization** targeting 10-15% returns
- **Passenger load factors** (50-95% random) affecting revenue

### **🤖 AI Competition System**
- **8 AI competitor airlines** with unique strategies (Budget, Premium, Aggressive)
- **Dynamic market competition** affecting route profitability
- **Market share battles** and competitive pricing
- **AI fleet expansion** and route competition

### **🎮 Immersive Flight Experience**
- **3D terrain visualization** with detailed aircraft models
- **Smart camera following** across 2D, 3D, and Globe modes
- **Interactive flight selection** with dynamic zoom and tracking
- **Cesium flight simulator** with realistic physics
- **Time acceleration** (0.05x to 200x speed multipliers)

### **⚡ Streamlined Interface**
- **Compact control panel** with icon-based navigation
- **Real-time statistics dashboard** with live flight metrics
- **Comprehensive tutorial** with 12 interactive steps
- **Dark theme** optimized for extended gameplay

## 🎯 Gameplay Overview

**Goal:** Build the world's most profitable airline competing against 8 AI airlines!

### **Starting Conditions**
- **$100B starting capital** for fleet acquisition
- **66 global airports** to choose from
- **168 route combinations** available
- **8 AI competitors** with different strategies

### **Core Gameplay Loop**
1. **Build Fleet**: Lease or buy aircraft from the marketplace
2. **Plan Routes**: Select profitable city-pair routes from 168 options
3. **Monitor Performance**: Track economics, load factors, and competition
4. **Optimize Operations**: Adjust pricing, frequency, and fleet composition
5. **Expand Empire**: Grow routes, upgrade aircraft, dominate markets

### **Strategic Elements**
- **Fleet Strategy**: Mix short-haul (high frequency) with long-haul (high margin)
- **Financial Management**: Lease vs buy decisions based on cash flow
- **Competition**: Monitor AI moves and adapt pricing strategies
- **Route Optimization**: Balance passenger demand with operational costs
- **Weather Management**: Handle disruptions from dynamic weather

## 🛠️ Installation & Setup

### Prerequisites
- Python 3.8+
- Modern web browser

### Quick Start
```bash
# Clone repository
git clone <your-repository-url>
cd VirtualAirlineManagement

# Install dependencies
pip install -r requirements.txt

# Initialize database
python scripts/initial_setup.py

# Create sample airline data
python scripts/create_airline_data.py

# Launch game
python flask_app.py
```

**🌐 Open http://127.0.0.1:5000 in your browser and start building your aviation empire!**

## 📁 Project Architecture

```
VirtualAirlineManagement/
├── flask_app.py              # Flask web server with Socket.IO
├── templates/index.html      # Single-page web application
├── static/
│   ├── css/style.css        # Dark theme styling
│   └── js/app.js            # Real-time client with 3D support
├── core/
│   ├── config_manager.py    # Configuration management
│   ├── database_utils.py    # Database operations
│   └── utils.py            # Shared utilities
├── modules/
│   ├── aircraft_marketplace.py  # Aircraft buying/selling
│   ├── route_management.py     # Route economics & assignments
│   ├── ai_competition.py       # AI airline competition
│   ├── forecasting_engine.py   # Economic forecasting
│   └── secondary_aircraft_market.py  # Used aircraft trading
├── scripts/
│   ├── initial_setup.py     # Database initialization
│   ├── create_airline_data.py  # Sample data generation
│   └── populate_routes_and_airports.py  # Route data setup
├── config.ini              # Configuration file
├── userdata.db            # SQLite game database
└── airline_data.json      # Reference airline data
```

## 🎮 Gameplay Guide

### **Getting Started**
1. **Launch Tutorial**: Click the help (?) button for interactive 12-step tutorial
2. **Build Fleet**: Visit "Market" tab to lease your first 2-3 aircraft
3. **Plan Routes**: Use "Routes" tab to assign aircraft to profitable routes
4. **Monitor Economics**: Track performance in "Economics" tab
5. **Compete**: Monitor AI competition and adapt strategies

### **Control Panel Functions**
- **⚡ Time Speed**: Accelerate gameplay up to 200x
- **💰 Net Worth**: Monitor your $100B starting capital
- **📈 Cash Flow**: Track monthly profit/loss
- **✈️ Fleet Count**: View total aircraft owned
- **🗺️ Routes Toggle**: Show/hide flight paths
- **☁️ Weather Toggle**: Display weather conditions
- **❓ Tutorial**: Access comprehensive game guide

### **Economic Strategy**
- **Aircraft Financing**: Start with leasing (lower upfront cost)
- **Route Selection**: Focus on high-demand, profitable routes
- **Load Factor Optimization**: Higher frequency = more revenue opportunities
- **Competition Monitoring**: Track AI airlines and adjust pricing
- **Fleet Management**: Sell unprofitable aircraft, upgrade to newer models

### **Flight Tracking Features**
- **2D Map View**: Traditional top-down perspective
- **3D Terrain Mode**: Realistic landscapes with aircraft models
- **Globe Flight Mode**: Full 3D Earth visualization
- **Smart Camera**: Automatic following of selected aircraft
- **Flight Simulator**: Cesium-powered realistic flight physics

## 🏆 Success Metrics

### **Financial Targets**
- **ROI**: Target 10-15% return on investment
- **Cash Flow**: Maintain positive monthly profits
- **Net Worth Growth**: Expand from $100B starting capital
- **Fleet Utilization**: Optimize aircraft assignments

### **Operational Excellence**
- **Route Profitability**: Maximize revenue per route
- **Load Factor**: Achieve high passenger occupancy
- **Competition**: Outperform 8 AI airlines
- **Market Share**: Dominate key city-pair routes

## 🔧 Technical Details

### **Backend Architecture**
- **Flask + Socket.IO**: Real-time web communication
- **SQLite Database**: Game state persistence
- **Python Economics Engine**: Route calculations and AI simulation

### **Frontend Technologies**
- **Leaflet Maps**: Interactive 2D mapping
- **MapTiler SDK**: 3D terrain visualization
- **Cesium**: Flight simulator and globe mode
- **Socket.IO Client**: Real-time aircraft updates
- **Dark Theme**: Professional interface design

### **Real-time Features**
- **WebSocket Updates**: Live aircraft position streaming
- **Dynamic Weather**: Changing conditions every 2-5 minutes
- **AI Decision Making**: Competitor airlines adapt strategies
- **Financial Monitoring**: Live P&L and cash flow tracking

## 🌟 Advanced Features

### **AI Competition System**
- **8 Unique Airlines**: GlobalWings Airways, SkyBridge, EconoFly, etc.
- **Strategy Variety**: Budget, Premium, Aggressive approaches
- **Dynamic Pricing**: AI adjusts fares based on competition
- **Route Expansion**: AI airlines grow their networks

### **Economic Simulation**
- **Realistic Costs**: Fuel (40%), Crew (20%), Maintenance (25%), Fees (15%)
- **Aircraft Depreciation**: 4% annual value decline
- **Passenger Demand**: Random load factors (50-95%)
- **Market Dynamics**: Competition affects route profitability

### **Weather Impact**
- **Rain**: Moderate visibility impact
- **Storms**: Severe delays and diversions
- **Fog**: Approach and landing delays
- **Wind**: Turbulence and fuel efficiency effects

## 🚀 Future Development

The game is designed for continuous expansion:
- **Seasonal Demand**: Dynamic passenger patterns
- **Cargo Operations**: Freight and logistics expansion
- **Alliance System**: Airline partnerships
- **Airport Congestion**: Slot management
- **Maintenance Scheduling**: Aircraft downtime
- **Crew Management**: Pilot and staff scheduling

## 📝 License

MIT License - Build amazing airline simulations and compete for global aviation dominance!

---

**Ready to become an aviation tycoon? Launch the game and start your journey to airline domination!** 🛫