#!/usr/bin/env python3
"""
Enhanced Aircraft Management Database Schema
Redesigned for manual flight control, base airport management, and detailed aircraft state tracking.
"""

import sqlite3
import json
from datetime import datetime, timedelta
from enum import Enum
from typing import Dict, List, Optional

class AircraftState(Enum):
    """Aircraft operational states"""
    PARKED = "parked"           # At airport, available for flights
    FLYING = "flying"           # Currently in flight
    REFUELING = "refueling"     # Refueling at airport
    MAINTENANCE = "maintenance"  # Under maintenance
    RETURNING = "returning"     # Returning to base (cancelled flight)

class FlightStatus(Enum):
    """Flight status tracking"""
    SCHEDULED = "scheduled"     # Flight planned but not started
    ACTIVE = "active"          # Currently flying
    CANCELLED = "cancelled"    # Flight cancelled, aircraft returning
    COMPLETED = "completed"    # Flight completed successfully
    EMERGENCY = "emergency"    # Emergency landing/return

def create_enhanced_aircraft_schema(db_path: str):
    """Create enhanced aircraft management database schema"""
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("🔧 Creating enhanced aircraft management schema...")
        
        # 1. Player profile table (includes base airport)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS player_profile (
                id INTEGER PRIMARY KEY,
                airline_name TEXT NOT NULL DEFAULT 'Your Airline',
                base_airport TEXT DEFAULT NULL,
                base_airport_cost REAL DEFAULT 0,
                base_airport_changed_date TEXT,
                cash_balance REAL DEFAULT 50000000,
                total_aircraft INTEGER DEFAULT 0,
                total_routes INTEGER DEFAULT 0,
                reputation_score REAL DEFAULT 50.0,
                premium_points INTEGER DEFAULT 0,
                points_earned_from_flights INTEGER DEFAULT 0,
                total_flights_completed INTEGER DEFAULT 0,
                created_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                last_login TEXT
            )
        ''')
        
        # Add new columns to existing player_profile table if they don't exist
        try:
            cursor.execute('ALTER TABLE player_profile ADD COLUMN premium_points INTEGER DEFAULT 0')
            print("   ✅ Added premium_points column")
        except sqlite3.OperationalError:
            print("   ℹ️ premium_points column already exists")
        
        try:
            cursor.execute('ALTER TABLE player_profile ADD COLUMN points_earned_from_flights INTEGER DEFAULT 0')
            print("   ✅ Added points_earned_from_flights column")
        except sqlite3.OperationalError:
            print("   ℹ️ points_earned_from_flights column already exists")
        
        try:
            cursor.execute('ALTER TABLE player_profile ADD COLUMN total_flights_completed INTEGER DEFAULT 0')
            print("   ✅ Added total_flights_completed column")
        except sqlite3.OperationalError:
            print("   ℹ️ total_flights_completed column already exists")

        # 2. Enhanced aircraft table with detailed state tracking  
        # First add missing columns to existing table if needed
        try:
            cursor.execute('ALTER TABLE aircraft ADD COLUMN created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP')
            print("   ✅ Added created_at column to aircraft table")
        except sqlite3.OperationalError:
            print("   ℹ️ created_at column already exists in aircraft table")
        
        # Use CREATE TABLE IF NOT EXISTS to work with initial_setup.py
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS aircraft (
                id TEXT PRIMARY KEY,
                registration TEXT UNIQUE NOT NULL,
                model TEXT NOT NULL,
                manufacturer TEXT NOT NULL,
                category TEXT NOT NULL,
                
                -- Physical specifications
                passenger_capacity INTEGER NOT NULL,
                cargo_capacity REAL NOT NULL,
                max_range INTEGER NOT NULL,
                cruise_speed INTEGER NOT NULL,
                fuel_capacity REAL NOT NULL,
                fuel_burn_per_hour REAL NOT NULL,
                mtow REAL NOT NULL,
                runway_length_required INTEGER NOT NULL,
                crew_required INTEGER NOT NULL,
                
                -- Ownership and financial
                purchase_price REAL NOT NULL,
                current_value REAL NOT NULL,
                financing_type TEXT NOT NULL,
                monthly_payment REAL DEFAULT 0,
                remaining_payments INTEGER DEFAULT 0,
                
                -- Aircraft condition and maintenance
                condition_percent REAL NOT NULL DEFAULT 100.0,
                age_years REAL NOT NULL DEFAULT 0,
                total_flight_hours INTEGER DEFAULT 0,
                cycles INTEGER DEFAULT 0,
                last_maintenance TEXT,
                maintenance_due_hours INTEGER DEFAULT 500,
                annual_maintenance_cost REAL DEFAULT 0,
                
                -- Current state and location
                state TEXT NOT NULL DEFAULT 'parked',
                current_airport TEXT NOT NULL,
                fuel_gallons REAL NOT NULL,
                current_passengers INTEGER DEFAULT 0,
                
                -- Timestamps
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                purchased_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                
                -- Flight tracking
                current_flight_id TEXT,
                
                -- Route memory system
                last_origin_airport TEXT,
                last_destination_airport TEXT,
                last_passengers INTEGER DEFAULT 0,
                last_ticket_price REAL DEFAULT 200.0,
                last_flight_date TEXT,
                route_memory_enabled INTEGER DEFAULT 1,
                
                FOREIGN KEY (current_flight_id) REFERENCES flights (id)
            )
        ''')
        
        # 3. Flights table for manual flight management
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS flights (
                id TEXT PRIMARY KEY,
                aircraft_id TEXT NOT NULL,
                flight_number TEXT,
                
                -- Route information
                origin_airport TEXT NOT NULL,
                destination_airport TEXT NOT NULL,
                distance_nm INTEGER NOT NULL,
                planned_duration_hours REAL NOT NULL,
                
                -- Flight state
                status TEXT NOT NULL DEFAULT 'scheduled',
                passengers_boarded INTEGER DEFAULT 0,
                cargo_loaded REAL DEFAULT 0,
                fuel_required REAL NOT NULL,
                
                -- Timing
                scheduled_departure TEXT,
                actual_departure TEXT,
                estimated_arrival TEXT,
                actual_arrival TEXT,
                
                -- Progress tracking
                progress_percent REAL DEFAULT 0,
                current_latitude REAL,
                current_longitude REAL,
                
                -- Economics
                ticket_price REAL DEFAULT 0,
                total_revenue REAL DEFAULT 0,
                fuel_cost REAL DEFAULT 0,
                crew_cost REAL DEFAULT 0,
                airport_fees REAL DEFAULT 0,
                profit_loss REAL DEFAULT 0,
                
                -- Timestamps
                created_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                
                FOREIGN KEY (aircraft_id) REFERENCES aircraft (id)
            )
        ''')
        
        # 4. Aircraft marketplace with location-based pricing
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS aircraft_marketplace (
                id TEXT PRIMARY KEY,
                model TEXT NOT NULL,
                manufacturer TEXT NOT NULL,
                category TEXT NOT NULL,
                
                -- Specifications (same as aircraft table)
                passenger_capacity INTEGER NOT NULL,
                cargo_capacity REAL NOT NULL,
                max_range INTEGER NOT NULL,
                cruise_speed INTEGER NOT NULL,
                fuel_capacity REAL NOT NULL,
                fuel_burn_per_hour REAL NOT NULL,
                mtow REAL NOT NULL,
                runway_length_required INTEGER NOT NULL,
                crew_required INTEGER NOT NULL,
                
                -- Market specific
                condition_percent REAL NOT NULL,
                age_years REAL NOT NULL,
                total_flight_hours INTEGER NOT NULL,
                cycles INTEGER NOT NULL,
                asking_price REAL NOT NULL,
                lease_rate_monthly REAL NOT NULL,
                seller_type TEXT NOT NULL,
                location_airport TEXT NOT NULL,
                available_until TEXT NOT NULL,
                maintenance_due_hours INTEGER NOT NULL,
                financing_available TEXT NOT NULL,
                
                created_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        ''')
        
        # 5. Airport-specific aircraft values for selling
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS airport_aircraft_values (
                airport_code TEXT NOT NULL,
                aircraft_model TEXT NOT NULL,
                base_value_multiplier REAL NOT NULL DEFAULT 1.0,
                demand_factor REAL NOT NULL DEFAULT 1.0,
                maintenance_cost_multiplier REAL NOT NULL DEFAULT 1.0,
                last_updated TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                
                PRIMARY KEY (airport_code, aircraft_model)
            )
        ''')
        
        # 6. Base airport costs and benefits
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS base_airport_costs (
                airport_code TEXT PRIMARY KEY,
                monthly_cost REAL NOT NULL,
                maintenance_discount REAL DEFAULT 0,
                fuel_discount REAL DEFAULT 0,
                crew_availability REAL DEFAULT 1.0,
                airport_capacity INTEGER DEFAULT 10,
                description TEXT
            )
        ''')
        
        # 7. Flight history for analytics
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS flight_history (
                id TEXT PRIMARY KEY,
                aircraft_id TEXT NOT NULL,
                flight_number TEXT,
                origin_airport TEXT NOT NULL,
                destination_airport TEXT NOT NULL,
                distance_nm INTEGER NOT NULL,
                duration_hours REAL NOT NULL,
                passengers INTEGER DEFAULT 0,
                cargo_tons REAL DEFAULT 0,
                fuel_used REAL NOT NULL,
                revenue REAL DEFAULT 0,
                profit REAL DEFAULT 0,
                aircraft_condition_after REAL NOT NULL,
                completed_date TEXT NOT NULL,
                
                FOREIGN KEY (aircraft_id) REFERENCES aircraft (id)
            )
        ''')
        
        # 8. Aircraft maintenance records
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS maintenance_records (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                aircraft_id TEXT NOT NULL,
                maintenance_type TEXT NOT NULL,
                cost REAL NOT NULL,
                condition_improvement REAL DEFAULT 0,
                hours_reset INTEGER DEFAULT 0,
                airport_code TEXT NOT NULL,
                start_date TEXT NOT NULL,
                completion_date TEXT,
                notes TEXT,
                
                FOREIGN KEY (aircraft_id) REFERENCES aircraft (id)
            )
        ''')
        
        # Create indexes for performance
        print("📊 Creating database indexes...")
        
        indexes = [
            "CREATE INDEX IF NOT EXISTS idx_aircraft_state ON aircraft(state)",
            "CREATE INDEX IF NOT EXISTS idx_aircraft_airport ON aircraft(current_airport)",
            "CREATE INDEX IF NOT EXISTS idx_aircraft_model ON aircraft(model)",
            "CREATE INDEX IF NOT EXISTS idx_flights_aircraft ON flights(aircraft_id)",
            "CREATE INDEX IF NOT EXISTS idx_flights_status ON flights(status)",
            "CREATE INDEX IF NOT EXISTS idx_flights_date ON flights(scheduled_departure)",
            "CREATE INDEX IF NOT EXISTS idx_marketplace_model ON aircraft_marketplace(model)",
            "CREATE INDEX IF NOT EXISTS idx_marketplace_location ON aircraft_marketplace(location_airport)",
            "CREATE INDEX IF NOT EXISTS idx_history_aircraft ON flight_history(aircraft_id)",
            "CREATE INDEX IF NOT EXISTS idx_history_date ON flight_history(completed_date)",
            "CREATE INDEX IF NOT EXISTS idx_maintenance_aircraft ON maintenance_records(aircraft_id)"
        ]
        
        for index in indexes:
            cursor.execute(index)
        
        # Create views for common queries
        print("📈 Creating database views...")
        
        # Fleet summary view
        cursor.execute('''
            CREATE VIEW IF NOT EXISTS fleet_summary AS
            SELECT 
                model,
                COUNT(*) as count,
                AVG(condition_percent) as avg_condition,
                SUM(current_value) as total_value,
                SUM(monthly_payment) as total_monthly_payments,
                AVG(fuel_gallons / fuel_capacity * 100) as avg_fuel_percent
            FROM aircraft 
            GROUP BY model
        ''')
        
        # Aircraft by state view
        cursor.execute('''
            CREATE VIEW IF NOT EXISTS aircraft_by_state AS
            SELECT 
                state,
                COUNT(*) as count,
                GROUP_CONCAT(registration) as aircraft_list
            FROM aircraft 
            GROUP BY state
        ''')
        
        # Flight statistics view
        cursor.execute('''
            CREATE VIEW IF NOT EXISTS flight_statistics AS
            SELECT 
                COUNT(*) as total_flights,
                COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_flights,
                COUNT(CASE WHEN status = 'active' THEN 1 END) as active_flights,
                COUNT(CASE WHEN status = 'cancelled' THEN 1 END) as cancelled_flights,
                AVG(CASE WHEN status = 'completed' THEN profit_loss END) as avg_profit_per_flight
            FROM flights
        ''')
        
        # Insert initial data
        print("🌟 Inserting initial data...")
        
        # Insert default player profile WITHOUT base airport (user must select one)
        cursor.execute('''
            INSERT OR REPLACE INTO player_profile 
            (id, airline_name, base_airport, cash_balance, created_date)
            VALUES (1, 'Your Airline', NULL, 50000000, ?)
        ''', (datetime.now().isoformat(),))
        
        
        
        # Insert comprehensive airport aircraft values for all airports and aircraft types
        # Get all airports from the database (handle case where airports table doesn't exist yet)
        try:
            cursor.execute('SELECT icao FROM airports')
            all_airports = [row[0] for row in cursor.fetchall()]
        except sqlite3.OperationalError:
            print("⚠️ Airports table not found, using default airport list")
            # Use a comprehensive list of common airports if airports table doesn't exist
            all_airports = [
                'KJFK', 'KLAX', 'KORD', 'KATL', 'KIAH', 'KDEN', 'KPHX', 'KSEA', 'KMIA', 'KBOS',
                'EGLL', 'EGGW', 'EGKK', 'LFPG', 'EDDF', 'EHAM', 'LIRF', 'LEMD', 'EIDW', 'ESSA',
                'RJTT', 'RJAA', 'RKSI', 'VHHH', 'WSSS', 'YMML', 'YSSY', 'NZAA', 'ZBAA', 'ZSPD',
                'OMDB', 'OTHH', 'OERK', 'LTFM', 'LTBA', 'UUEE', 'CYYZ', 'CYVR', 'CYUL', 'SBGR',
                'SAEZ', 'SCEL', 'FACT', 'FAJS', 'HECA', 'VIDP', 'VECC', 'VOMM', 'VTBS', 'WIII'
            ]
        
        if not all_airports:
            print("⚠️ No airports found, using minimal default list")
            all_airports = ['KJFK', 'KLAX', 'EGLL', 'LFPG', 'RJTT']
        
        # Common aircraft models in the game
        aircraft_models = ['A320', 'A321', 'A330', 'A350', 'B737', 'B737 MAX 8', 'B777', 'B787', 'Embraer E175', 'ATR 72-600', 'A380']
        
        # Generate airport values for all combinations
        import random
        airport_values = []
        
        for airport in all_airports:
            for model in aircraft_models:
                # Base multipliers vary by region and airport type
                if airport.startswith('K'):  # US airports
                    base_multiplier = random.uniform(0.95, 1.15)
                    demand_factor = random.uniform(0.9, 1.2)
                    maintenance_multiplier = random.uniform(0.9, 1.1)
                elif airport.startswith('E'):  # European airports
                    base_multiplier = random.uniform(1.0, 1.1)
                    demand_factor = random.uniform(0.95, 1.15)
                    maintenance_multiplier = random.uniform(0.95, 1.05)
                elif airport.startswith('Z'):  # Chinese airports
                    base_multiplier = random.uniform(0.85, 1.05)
                    demand_factor = random.uniform(0.8, 1.1)
                    maintenance_multiplier = random.uniform(1.0, 1.2)
                elif airport.startswith('C'):  # Canadian airports
                    base_multiplier = random.uniform(0.9, 1.05)
                    demand_factor = random.uniform(0.85, 1.1)
                    maintenance_multiplier = random.uniform(0.95, 1.15)
                else:  # Other international airports
                    base_multiplier = random.uniform(0.8, 1.1)
                    demand_factor = random.uniform(0.75, 1.05)
                    maintenance_multiplier = random.uniform(1.0, 1.3)
                
                airport_values.append((airport, model, round(base_multiplier, 3), round(demand_factor, 3), round(maintenance_multiplier, 3)))
        
        # Also add the original sample values for consistency
        premium_values = [
            ('KJFK', 'A321', 1.1, 1.2, 0.95),  # High value, high demand, low maintenance cost
            ('KLAX', 'A321', 1.05, 1.1, 1.0),
            ('KORD', 'A321', 1.0, 1.0, 1.0),   # Baseline
            ('KIAH', 'A321', 0.95, 0.9, 1.05),
            ('KATL', 'A321', 1.02, 1.05, 0.98),
        ]
        
        all_values = premium_values + airport_values
        
        cursor.executemany('''
            INSERT OR REPLACE INTO airport_aircraft_values 
            (airport_code, aircraft_model, base_value_multiplier, demand_factor, maintenance_cost_multiplier)
            VALUES (?, ?, ?, ?, ?)
        ''', all_values)
        
        print(f"✅ Created airport values for {len(all_values)} airport/aircraft combinations")
        
        conn.commit()
        print("✅ Enhanced aircraft management schema created successfully!")
        
        # Show summary
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE '%aircraft%' OR name LIKE '%flight%' OR name LIKE '%player%'")
        tables = [row[0] for row in cursor.fetchall()]
        print(f"📊 Aircraft-related tables: {', '.join(tables)}")
        
        cursor.execute("SELECT name FROM sqlite_master WHERE type='view'")
        views = [row[0] for row in cursor.fetchall()]
        print(f"📈 Views created: {', '.join(views)}")
        
        return True
        
    except Exception as e:
        print(f"❌ Schema creation failed: {e}")
        conn.rollback()
        return False
    
    finally:
        conn.close()

def migrate_existing_data(db_path: str):
    """Migrate existing owned_aircraft data to new schema"""
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("🔄 Migrating existing aircraft data...")
        
        # Check if old owned_aircraft table exists
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='owned_aircraft'")
        if not cursor.fetchone():
            print("📝 No existing aircraft data to migrate")
            return True
        
        # First, fix any corrupted current_value in owned_aircraft table
        print("🔧 Fixing corrupted aircraft values...")
        cursor.execute('''
            UPDATE owned_aircraft 
            SET current_value = purchase_price * 0.8 
            WHERE current_value < 10000 AND purchase_price > 1000000
        ''')
        fixed_count = cursor.rowcount
        if fixed_count > 0:
            print(f"✅ Fixed {fixed_count} corrupted aircraft values")
        
        # Also fix corrupted values in aircraft table if it exists
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='aircraft'")
        if cursor.fetchone():
            cursor.execute('''
                UPDATE aircraft 
                SET current_value = purchase_price * 0.8 
                WHERE current_value < 10000 AND purchase_price > 1000000
            ''')
            fixed_aircraft_count = cursor.rowcount
            if fixed_aircraft_count > 0:
                print(f"✅ Fixed {fixed_aircraft_count} corrupted values in aircraft table")
        
        # Migrate data from owned_aircraft to new aircraft table
        cursor.execute('''
            INSERT OR IGNORE INTO aircraft (
                id, registration, model, manufacturer, category,
                passenger_capacity, cargo_capacity, max_range, cruise_speed,
                fuel_capacity, fuel_burn_per_hour, mtow, runway_length_required, crew_required,
                purchase_price, current_value, financing_type, monthly_payment, remaining_payments,
                condition_percent, age_years, total_flight_hours, cycles,
                current_airport, fuel_gallons, purchased_date
            )
            SELECT 
                oa.id,
                'N' || substr(oa.id, 1, 5) as registration,
                oa.model,
                CASE 
                    WHEN oa.model LIKE 'A%' THEN 'Airbus'
                    WHEN oa.model LIKE 'B%' THEN 'Boeing'
                    ELSE 'Unknown'
                END as manufacturer,
                'narrow_body' as category,
                220 as passenger_capacity,
                32.9 as cargo_capacity,
                3200 as max_range,
                454 as cruise_speed,
                8700 as fuel_capacity,
                750 as fuel_burn_per_hour,
                97 as mtow,
                8200 as runway_length_required,
                2 as crew_required,
                oa.purchase_price,
                oa.current_value,
                oa.financing_type,
                oa.monthly_payment,
                oa.remaining_payments,
                CASE oa.condition
                    WHEN 'new' THEN 100.0
                    WHEN 'excellent' THEN 90.0
                    WHEN 'good' THEN 75.0
                    WHEN 'fair' THEN 60.0
                    WHEN 'poor' THEN 40.0
                    ELSE 80.0
                END as condition_percent,
                oa.age_years,
                oa.total_flight_hours,
                oa.cycles,
                oa.location,
                8700 * 0.8 as fuel_gallons,  -- 80% fuel
                datetime('now')
            FROM owned_aircraft oa
        ''')
        
        migrated_count = cursor.rowcount
        print(f"✅ Migrated {migrated_count} aircraft to new schema")
        
        conn.commit()
        return True
        
    except Exception as e:
        print(f"❌ Data migration failed: {e}")
        conn.rollback()
        return False
    
    finally:
        conn.close()

def regenerate_airport_values(db_path: str):
    """Regenerate airport values after airports table is populated"""
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    try:
        print("🔄 Regenerating airport values with full airport list...")
        
        # Get all airports from the database
        try:
            cursor.execute('SELECT icao FROM airports')
            all_airports = [row[0] for row in cursor.fetchall()]
        except sqlite3.OperationalError:
            print("⚠️ Airports table still not found")
            return False
        
        if not all_airports:
            print("⚠️ No airports found in database")
            return False
        
        print(f"📍 Found {len(all_airports)} airports in database")
        
        # Common aircraft models in the game
        aircraft_models = ['A320', 'A321', 'A330', 'A350', 'B737', 'B737 MAX 8', 'B777', 'B787', 'Embraer E175', 'ATR 72-600', 'A380']
        
        # Clear existing airport values
        cursor.execute('DELETE FROM airport_aircraft_values')
        
        # Generate airport values for all combinations
        import random
        airport_values = []
        
        for airport in all_airports:
            for model in aircraft_models:
                # Base multipliers vary by region and airport type
                if airport.startswith('K'):  # US airports
                    base_multiplier = random.uniform(0.95, 1.15)
                    demand_factor = random.uniform(0.9, 1.2)
                    maintenance_multiplier = random.uniform(0.9, 1.1)
                elif airport.startswith('E'):  # European airports
                    base_multiplier = random.uniform(1.0, 1.1)
                    demand_factor = random.uniform(0.95, 1.15)
                    maintenance_multiplier = random.uniform(0.95, 1.05)
                elif airport.startswith('Z'):  # Chinese airports
                    base_multiplier = random.uniform(0.85, 1.05)
                    demand_factor = random.uniform(0.8, 1.1)
                    maintenance_multiplier = random.uniform(1.0, 1.2)
                elif airport.startswith('C'):  # Canadian airports
                    base_multiplier = random.uniform(0.9, 1.05)
                    demand_factor = random.uniform(0.85, 1.1)
                    maintenance_multiplier = random.uniform(0.95, 1.15)
                else:  # Other international airports
                    base_multiplier = random.uniform(0.8, 1.1)
                    demand_factor = random.uniform(0.75, 1.05)
                    maintenance_multiplier = random.uniform(1.0, 1.3)
                
                airport_values.append((airport, model, round(base_multiplier, 3), round(demand_factor, 3), round(maintenance_multiplier, 3)))
        
        # Also add the original premium values for consistency
        premium_values = [
            ('KJFK', 'A321', 1.1, 1.2, 0.95),  # High value, high demand, low maintenance cost
            ('KLAX', 'A321', 1.05, 1.1, 1.0),
            ('KORD', 'A321', 1.0, 1.0, 1.0),   # Baseline
            ('KIAH', 'A321', 0.95, 0.9, 1.05),
            ('KATL', 'A321', 1.02, 1.05, 0.98),
        ]
        
        all_values = premium_values + airport_values
        
        cursor.executemany('''
            INSERT OR REPLACE INTO airport_aircraft_values 
            (airport_code, aircraft_model, base_value_multiplier, demand_factor, maintenance_cost_multiplier)
            VALUES (?, ?, ?, ?, ?)
        ''', all_values)
        
        print(f"✅ Regenerated airport values for {len(all_values)} airport/aircraft combinations")
        
        conn.commit()
        return True
        
    except Exception as e:
        print(f"❌ Airport values regeneration failed: {e}")
        conn.rollback()
        return False
    
    finally:
        conn.close()

if __name__ == "__main__":
    import sys
    
    if len(sys.argv) > 1:
        db_path = sys.argv[1]
    else:
        db_path = "userdata.db"
    
    print(f"🚀 Enhanced Aircraft Management Schema Setup")
    print(f"Database: {db_path}")
    print("=" * 50)
    
    # Create new schema
    if create_enhanced_aircraft_schema(db_path):
        # Migrate existing data
        migrate_existing_data(db_path)
        print("\n🎉 Aircraft management system ready!")
        print("\n📋 Key Features:")
        print("• Base airport selection with costs and benefits")
        print("• Manual flight control with start/cancel buttons")
        print("• Detailed aircraft state tracking (parked, flying, maintenance)")
        print("• Airport-specific aircraft selling prices")
        print("• Fuel, wear, and passenger management")
        print("• Flight history and maintenance records")
    else:
        print("\n❌ Schema setup failed!")
        sys.exit(1)