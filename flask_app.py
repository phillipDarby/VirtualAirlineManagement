#!/usr/bin/env python3
"""
Flask Backend with Socket.IO for Real-Time Aircraft Tracking
No more page refreshes - pure WebSocket updates!
"""

from flask import Flask, render_template, jsonify, request
from flask_socketio import SocketIO, emit
import sqlite3
import json
import time
import math
import threading
from datetime import datetime
import sys
import os
from contextlib import contextmanager

# Add path for imports
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

# Global flag to prevent database access during reset
is_resetting = False

# Queue for flights pending completion (to avoid database conflicts)
completed_flights_queue = set()

# Real-time loan growth timer (updated every hour)
last_loan_growth_update = 0

# Import route management for load factor calculations
from modules.route_management import RouteEconomics
from modules.aircraft_marketplace import AircraftMarketplace, AircraftCategory, FinancingType
from modules.ai_competition import AICompetitionManager
from modules.enhanced_aircraft_manager import EnhancedAircraftManager, AircraftState, FlightStatus
from core.config_manager import ConfigManager

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your-secret-key-here'
socketio = SocketIO(app, cors_allowed_origins="*")

# Database connection manager to prevent leaks
@contextmanager
def get_db_connection(db_path):
    """Context manager for database connections to ensure they're always closed"""
    conn = None
    try:
        conn = sqlite3.connect(db_path, timeout=30.0)
        # Enable WAL mode for better concurrent access
        conn.execute("PRAGMA journal_mode=WAL")
        conn.execute("PRAGMA synchronous=NORMAL")
        conn.execute("PRAGMA busy_timeout=30000")
        yield conn
    except Exception as e:
        if conn:
            conn.rollback()
        raise e
    finally:
        if conn:
            conn.close()

# Global variables
config_manager = ConfigManager()

# Initialize database if it doesn't exist
def initialize_database_if_needed():
    """Initialize database and config if they don't exist"""
    db_path = config_manager.get_database_path('userdata')
    
    if not os.path.exists(db_path):
        print("🚀 First time setup - initializing database...")
        # Import and run initial setup
        from scripts.initial_setup import main as setup_main
        setup_main()
        print("✅ Database initialized successfully!")
        
        # Apply enhanced aircraft schema
        try:
            from scripts.enhanced_aircraft_schema import create_enhanced_aircraft_schema, migrate_existing_data
            print("🔧 Applying enhanced aircraft schema...")
            if create_enhanced_aircraft_schema(db_path):
                migrate_existing_data(db_path)
                print("✅ Enhanced aircraft schema applied successfully!")
                
                # Verify airport values were created
                import sqlite3
                with sqlite3.connect(db_path) as conn:
                    cursor = conn.cursor()
                    cursor.execute('SELECT COUNT(*) FROM airport_aircraft_values')
                    count = cursor.fetchone()[0]
                    print(f"✅ Created {count} airport/aircraft value combinations")
                    if count < 100:
                        print("⚠️ Warning: Very few airport values created, this may cause selling price issues")
            else:
                print("⚠️ Enhanced aircraft schema application failed")
        except Exception as e:
            print(f"⚠️ Could not apply enhanced aircraft schema: {e}")
            print("   Enhanced aircraft management features may not be available")
            import traceback
            traceback.print_exc()
    
    return db_path

# Initialize database and get path    
db_path = initialize_database_if_needed()
route_economics = RouteEconomics(db_path)
aircraft_marketplace = AircraftMarketplace(db_path)
ai_competition = AICompetitionManager(db_path)
enhanced_aircraft_manager = EnhancedAircraftManager(db_path)

# Initialize banking system
from modules.banking_system import BankingSystem
banking_system = BankingSystem(db_path)

# Time speed multiplier (global setting)
time_speed = 1.0
# Reference time for consistent calculations
reference_time = time.time()  # Fixed reference point
# Track flight progress to prevent jumps during speed changes
flight_progress_at_speed_change = {}  # {flight_id: (progress, real_time_when_speed_changed)}

# Load airports from database
def load_airports():
    """Load airports from database"""
    try:
        with sqlite3.connect(db_path) as conn:
            query = """
                SELECT icao, name, city, country, latitude, longitude
                FROM airports
                ORDER BY country, city
            """
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(query)
            airports = {}
            for row in cursor.fetchall():
                airports[row['icao']] = {
                    'lat': row['latitude'],
                    'lon': row['longitude'], 
                    'name': row['name'],
                    'city': row['city'],
                    'country': row['country']
                }
            return airports
    except Exception as e:
        print(f"Error loading airports: {e}")
        return {}

# Load airports from database
AIRPORTS = load_airports()

def load_aircraft():
    """Load owned aircraft from database"""
    try:
        with sqlite3.connect(db_path) as conn:
            # Load from modern owned_aircraft table
            query = """
                SELECT id, model as aircraft_type, 
                       json_extract(spec_data, '$.model') as registration,
                       location, 'active' as status,
                       current_value, financing_type, spec_data
                FROM owned_aircraft
            """
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(query)
            aircraft_data = [dict(row) for row in cursor.fetchall()]
            
            # Fix registration field - extract from spec_data or use id
            for aircraft in aircraft_data:
                if not aircraft['registration']:
                    aircraft['registration'] = aircraft['id']
            
            print(f"✈️ Loaded {len(aircraft_data)} owned aircraft from owned_aircraft table")
            return aircraft_data
    except Exception as e:
        print(f"❌ Error loading aircraft: {e}")
        return []

def load_routes():
    """Load routes from database"""
    try:
        with sqlite3.connect(db_path) as conn:
            query = """
                SELECT id, departure_airport, arrival_airport, distance_nm, base_ticket_price
                FROM routes
                ORDER BY distance_nm
            """
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(query)
            return [dict(row) for row in cursor.fetchall()]
    except Exception as e:
        print(f"Error loading routes: {e}")
        return []

def calculate_great_circle_position(lat1, lon1, lat2, lon2, progress):
    """Calculate position along great circle route (shortest path on sphere)"""
    
    # Convert degrees to radians
    lat1_rad = math.radians(lat1)
    lon1_rad = math.radians(lon1)
    lat2_rad = math.radians(lat2)
    lon2_rad = math.radians(lon2)
    
    # Calculate the great circle distance
    dlon = lon2_rad - lon1_rad
    
    # Handle longitude wrapping for trans-Pacific flights
    # Choose the shorter path across the dateline
    if abs(dlon) > math.pi:
        if dlon > 0:
            dlon = dlon - 2 * math.pi
        else:
            dlon = dlon + 2 * math.pi
    
    # For very short distances, use linear interpolation
    great_circle_distance = math.acos(
        math.sin(lat1_rad) * math.sin(lat2_rad) + 
        math.cos(lat1_rad) * math.cos(lat2_rad) * math.cos(abs(dlon))
    )
    
    if great_circle_distance < 0.001:  # Very short distance
        lat = lat1 + (lat2 - lat1) * progress
        lon = lon1 + (lon2 - lon1) * progress
        # Handle longitude wrapping for display
        if lon > 180:
            lon -= 360
        elif lon < -180:
            lon += 360
        return lat, lon
    
    # Interpolation along great circle
    A = math.sin((1 - progress) * great_circle_distance) / math.sin(great_circle_distance)
    B = math.sin(progress * great_circle_distance) / math.sin(great_circle_distance)
    
    x = A * math.cos(lat1_rad) * math.cos(lon1_rad) + B * math.cos(lat2_rad) * math.cos(lon2_rad)
    y = A * math.cos(lat1_rad) * math.sin(lon1_rad) + B * math.cos(lat2_rad) * math.sin(lon2_rad)
    z = A * math.sin(lat1_rad) + B * math.sin(lat2_rad)
    
    # Convert back to lat/lon
    lat = math.degrees(math.atan2(z, math.sqrt(x * x + y * y)))
    lon = math.degrees(math.atan2(y, x))
    
    return lat, lon

def calculate_great_circle_distance(lat1, lon1, lat2, lon2):
    """Calculate great circle distance in nautical miles using Haversine formula"""
    
    # Convert degrees to radians
    lat1_rad = math.radians(lat1)
    lon1_rad = math.radians(lon1)
    lat2_rad = math.radians(lat2)
    lon2_rad = math.radians(lon2)
    
    # Haversine formula
    dlat = lat2_rad - lat1_rad
    dlon = lon2_rad - lon1_rad
    
    # Handle longitude wrapping (choose shorter path)
    if abs(dlon) > math.pi:
        if dlon > 0:
            dlon = dlon - 2 * math.pi
        else:
            dlon = dlon + 2 * math.pi
    
    a = math.sin(dlat/2)**2 + math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(dlon/2)**2
    c = 2 * math.asin(math.sqrt(a))
    
    # Earth radius in nautical miles
    distance_nm = int(3440.065 * c)
    return distance_nm

def calculate_position_with_wrapping(lat1, lon1, lat2, lon2, progress):
    """Calculate flight position with 2D map edge wrapping support"""
    
    # Use great circle calculation for realistic flight paths
    lat, lon = calculate_great_circle_position(lat1, lon1, lat2, lon2, progress)
    
    # For 2D map display, we need to handle edge wrapping
    # The map should show aircraft disappearing at one edge and appearing at the other
    
    # Determine if this is a trans-Pacific flight (crosses 180° longitude)
    delta_lon = lon2 - lon1
    crosses_dateline = abs(delta_lon) > 180
    
    # Calculate wrapped position for 2D display
    display_lat = lat
    display_lon = lon
    needs_wrapping = False
    wrap_side = None
    
    if crosses_dateline:
        # For trans-Pacific flights, determine which side of the map to show aircraft on
        if delta_lon > 180:  # Going westward across dateline
            if progress < 0.5:
                # Show on right side (positive longitude) until midpoint
                if lon < 0:
                    display_lon = lon + 360
                    needs_wrapping = True
                    wrap_side = "right"
            else:
                # Show on left side (negative longitude) after midpoint
                if lon > 0:
                    display_lon = lon - 360
                    needs_wrapping = True
                    wrap_side = "left"
        elif delta_lon < -180:  # Going eastward across dateline
            if progress < 0.5:
                # Show on left side (negative longitude) until midpoint
                if lon > 0:
                    display_lon = lon - 360
                    needs_wrapping = True
                    wrap_side = "left"
            else:
                # Show on right side (positive longitude) after midpoint
                if lon < 0:
                    display_lon = lon + 360
                    needs_wrapping = True
                    wrap_side = "right"
    
    # Ensure longitude stays within display bounds (-180 to 180)
    if display_lon > 180:
        display_lon = display_lon - 360
    elif display_lon < -180:
        display_lon = display_lon + 360
    
    return display_lat, display_lon, needs_wrapping, wrap_side

def load_assignments():
    """Load current route assignments for existing aircraft"""
    global is_resetting
    # Skip loading if database is being reset
    if is_resetting:
        return []
    
    try:
        with sqlite3.connect(db_path) as conn:
            # Try to load assignments with modern owned_aircraft table first
            try:
                cursor = conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='owned_aircraft'")
                if cursor.fetchone():
                    query = """
                        SELECT ra.aircraft_id, ra.route_id, ra.frequency_weekly, 
                               ra.fare_economy, ra.fare_business, ra.active,
                               r.departure_airport, r.arrival_airport, r.distance_nm
                        FROM route_assignments ra
                        JOIN routes r ON ra.route_id = r.id
                        JOIN owned_aircraft oa ON ra.aircraft_id = oa.id
                        WHERE ra.active = 1
                    """
                    conn.row_factory = sqlite3.Row
                    cursor = conn.execute(query)
                    assignments = [dict(row) for row in cursor.fetchall()]
                    print(f"📋 Loaded {len(assignments)} route assignments from owned_aircraft")
                    return assignments
            except sqlite3.OperationalError:
                pass  # owned_aircraft table doesn't exist or JOIN failed
            
            # Fall back to legacy fleet table
            try:
                cursor = conn.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='fleet'")
                if cursor.fetchone():
                    query = """
                        SELECT COALESCE(f.aircraft_id, ra.aircraft_id) as aircraft_id, 
                               ra.route_id, ra.frequency_weekly, 
                               ra.fare_economy, ra.fare_business, ra.active,
                               r.departure_airport, r.arrival_airport, r.distance_nm
                        FROM route_assignments ra
                        JOIN routes r ON ra.route_id = r.id
                        LEFT JOIN fleet f ON ra.aircraft_id = f.id
                        WHERE ra.active = 1
                    """
                    conn.row_factory = sqlite3.Row
                    cursor = conn.execute(query)
                    assignments = [dict(row) for row in cursor.fetchall()]
                    print(f"📋 Loaded {len(assignments)} route assignments from legacy system")
                    return assignments
            except sqlite3.OperationalError:
                pass  # fleet table doesn't exist or JOIN failed
            
            # No valid aircraft table found, load assignments without aircraft validation
            print("⚠️ Loading assignments without aircraft table validation")
            query = """
                SELECT ra.aircraft_id, ra.route_id, ra.frequency_weekly, 
                       ra.fare_economy, ra.fare_business, ra.active,
                       r.departure_airport, r.arrival_airport, r.distance_nm
                FROM route_assignments ra
                JOIN routes r ON ra.route_id = r.id
                WHERE ra.active = 1
            """
            conn.row_factory = sqlite3.Row
            cursor = conn.execute(query)
            assignments = [dict(row) for row in cursor.fetchall()]
            print(f"📋 Loaded {len(assignments)} route assignments (no aircraft validation)")
            return assignments
    except Exception as e:
        print(f"❌ Error loading assignments: {e}")
        return []

def generate_active_flights(assignments, time_multiplier=1.0):
    """Generate real-time moving flights - ONE AIRCRAFT = ONE FLIGHT AT A TIME"""
    # Use global reference time for consistent calculations
    global reference_time
    real_time = time.time()
    # Calculate accelerated time based on our reference point
    elapsed_real_time = real_time - reference_time
    accelerated_elapsed_time = elapsed_real_time * time_multiplier
    current_time = reference_time + accelerated_elapsed_time
    active_flights = []
    
    for assignment in assignments:
        dep_airport = AIRPORTS.get(assignment['departure_airport'])
        arr_airport = AIRPORTS.get(assignment['arrival_airport'])
        
        if not dep_airport or not arr_airport:
            continue
            
        dep_lat, dep_lon = dep_airport['lat'], dep_airport['lon']
        arr_lat, arr_lon = arr_airport['lat'], arr_airport['lon']
        
        # Calculate flight time based on distance (ULTRA fast game pace)
        distance = math.sqrt((arr_lat - dep_lat)**2 + (arr_lon - dep_lon)**2)
        flight_time_hours = max(0.005, distance * 0.02)  # ULTRA fast - flights in seconds!
        
        # Rest time between flights (visible parking period)
        rest_time_hours = 0.01  # About 36 seconds rest between flights for visible parking
        total_cycle_time = flight_time_hours + rest_time_hours
        
        # Calculate round-trip cycles (continuous operation)
        frequency = assignment['frequency_weekly']
        # One complete round trip = outbound flight + rest + return flight + rest
        round_trip_duration_hours = (flight_time_hours + rest_time_hours) * 2
        
        # Current position in the round-trip cycle
        current_cycle_time = (current_time / 3600) % round_trip_duration_hours  # Convert to hours
        
        # Debug info (reduced frequency to avoid spam)
        if assignment == assignments[0] and int(current_time) % 10 == 0:  # Every 10 seconds only
            print(f"🔍 Debug - Aircraft {assignment['aircraft_id']}: cycle_time={current_cycle_time:.3f}h, flight_time={flight_time_hours:.3f}h, round_trip={round_trip_duration_hours:.3f}h, speed={time_multiplier}x")
        
        # Determine current phase of round trip
        first_leg_end = flight_time_hours  # End of outbound flight
        first_rest_end = first_leg_end + rest_time_hours  # End of first rest
        second_leg_end = first_rest_end + flight_time_hours  # End of return flight
        # second_rest_end = second_leg_end + rest_time_hours  # End of second rest (cycle repeats)
        
        if current_cycle_time < first_leg_end:
            # OUTBOUND FLIGHT: dep_airport → arr_airport
            raw_progress = current_cycle_time / flight_time_hours
            
            # 🛬 SLOW DOWN LANDING: When close to ground (>90%), reduce progress speed by 50%
            if raw_progress >= 0.90:
                # Create slower landing phase - map 0.90-1.0 to 0.90-1.0 but with 50% speed
                landing_phase = (raw_progress - 0.90) / 0.10  # 0.0 to 1.0 during landing
                slowed_landing = landing_phase * 0.5  # Slow down by 50%
                progress = 0.90 + (slowed_landing * 0.10)  # Map back to 0.90-1.0 range
                if progress > 1.0:  # Cap at 100%
                    progress = 1.0
                print(f"🛬 SLOW LANDING: Aircraft {assignment['aircraft_id']} - raw: {raw_progress:.3f} → slowed: {progress:.3f}")
            else:
                progress = raw_progress
                
            # Use great circle calculation for realistic flight paths
            flight_lat, flight_lon, needs_wrapping, wrap_side = calculate_position_with_wrapping(dep_lat, dep_lon, arr_lat, arr_lon, progress)
            
            lat_diff = arr_lat - dep_lat
            lon_diff = arr_lon - dep_lon
            route_direction = f"{assignment['departure_airport']} → {assignment['arrival_airport']}"
            current_dep = assignment['departure_airport']
            current_arr = assignment['arrival_airport']
            is_return_flight = False
            
        elif current_cycle_time < first_rest_end:
            # 🅿️ RESTING AT ARRIVAL AIRPORT - aircraft parked on ground
            flight_lat = arr_lat  # Parked at arrival airport
            flight_lon = arr_lon
            
            lat_diff = 0  # No movement while parked
            lon_diff = 0
            route_direction = f"PARKED at {assignment['arrival_airport']}"
            current_dep = assignment['arrival_airport']  # Currently at arrival airport
            current_arr = assignment['departure_airport']  # Next destination is departure airport  
            is_return_flight = False
            progress = 0  # 0% progress while resting
            
        elif current_cycle_time < second_leg_end:
            # RETURN FLIGHT: arr_airport → dep_airport  
            flight_progress_time = current_cycle_time - first_rest_end
            raw_progress = flight_progress_time / flight_time_hours
            
            # 🛬 SLOW DOWN LANDING: When close to ground (>90%), reduce progress speed by 50%
            if raw_progress >= 0.90:
                # Create slower landing phase - map 0.90-1.0 to 0.90-1.0 but with 50% speed
                landing_phase = (raw_progress - 0.90) / 0.10  # 0.0 to 1.0 during landing
                slowed_landing = landing_phase * 0.5  # Slow down by 50%
                progress = 0.90 + (slowed_landing * 0.10)  # Map back to 0.90-1.0 range
                if progress > 1.0:  # Cap at 100%
                    progress = 1.0
                print(f"🛬 SLOW LANDING: Aircraft {assignment['aircraft_id']} - raw: {raw_progress:.3f} → slowed: {progress:.3f}")
            else:
                progress = raw_progress
                
            # Use great circle calculation for realistic flight paths (return flight: arr -> dep)
            flight_lat, flight_lon, needs_wrapping, wrap_side = calculate_position_with_wrapping(arr_lat, arr_lon, dep_lat, dep_lon, progress)
            
            lat_diff = dep_lat - arr_lat
            lon_diff = dep_lon - arr_lon
            route_direction = f"{assignment['arrival_airport']} → {assignment['departure_airport']}"
            current_dep = assignment['arrival_airport']
            current_arr = assignment['departure_airport']
            is_return_flight = True
            
        else:
            # 🅿️ RESTING AT DEPARTURE AIRPORT - aircraft parked on ground
            flight_lat = dep_lat  # Parked at departure airport
            flight_lon = dep_lon
            
            lat_diff = 0  # No movement while parked
            lon_diff = 0
            route_direction = f"PARKED at {assignment['departure_airport']}"
            current_dep = assignment['departure_airport']  # Currently at departure airport
            current_arr = assignment['arrival_airport']   # Next destination is arrival airport
            is_return_flight = False
            progress = 0  # 0% progress while resting
            
        # Calculate heading for the current flight
        heading = math.degrees(math.atan2(lon_diff, lat_diff))
        if heading < 0:
            heading += 360
        
        # Calculate realistic altitude based on flight phase
        cruise_altitude = 35000  # Cruise altitude in feet
        
        if progress == 0:
            # 🅿️ PARKED PHASE: Aircraft is resting at airport on ground
            altitude = 0  # On the ground at airport
            status = 'parked'
            color = '#FFC107'  # Yellow/gold for parked aircraft
        elif progress <= 0.05:
            # TAKEOFF PHASE: Climb from 0 to cruise altitude
            takeoff_progress = progress / 0.05  # 0 to 1 during takeoff
            altitude = int(takeoff_progress * cruise_altitude)
            status = 'departing'
            color = 'green'
        elif progress >= 0.90:
            # LANDING PHASE: Descend from cruise altitude to 0 (extended phase for better viewing)
            landing_progress = (1.0 - progress) / 0.10  # 1 to 0 during extended landing phase
            altitude = int(landing_progress * cruise_altitude)
            status = 'arriving'
            color = 'orange'
        else:
            # CRUISE PHASE: Maintain cruise altitude
            altitude = cruise_altitude
            status = 'en_route'
            color = 'red'
        
        flight_name = f"Flight {assignment['aircraft_id']}"
        
        # Calculate passenger load factor for this flight
        load_factor_data = None
        passengers_on_flight = 0
        load_factor_percent = 0
        
        try:
            # Get aircraft capacity for load factor calculation
            aircraft_capacity = 150  # Default capacity, will be replaced with actual data
            
            # Try to get actual aircraft capacity from database
            try:
                with sqlite3.connect(db_path) as conn:
                    cursor = conn.execute("""
                        SELECT capacity FROM aircraft_specs 
                        WHERE id = (SELECT aircraft_spec_id FROM fleet WHERE id = ?)
                    """, (assignment['aircraft_id'],))
                    result = cursor.fetchone()
                    if result:
                        aircraft_capacity = result[0]
            except:
                pass  # Use default if can't get actual capacity
            
            # Get route revenue calculation which includes load factor
            route_revenue_data = route_economics.calculate_route_revenue(
                route_id=assignment['route_id'],
                aircraft_capacity=aircraft_capacity,
                frequency_weekly=assignment['frequency_weekly'],
                fare_economy=assignment['fare_economy'],
                fare_business=assignment.get('fare_business', 0)
            )
            if route_revenue_data:
                load_factor_percent = round(route_revenue_data['expected_load_factor'] * 100, 1)
                passengers_on_flight = round(route_revenue_data['passengers_per_flight'], 0)
        except Exception as e:
            # Fallback to random load factor if calculation fails
            import random
            load_factor_percent = round(random.uniform(50, 95), 1)
            passengers_on_flight = round(load_factor_percent * 1.5)  # Estimate based on typical aircraft
        
        active_flights.append({
            'id': f"{assignment['aircraft_id']}",
            'name': flight_name,
            'lat': flight_lat,
            'lon': flight_lon,
            'heading': heading,
            'aircraft_id': assignment['aircraft_id'],
            'route': route_direction,
            'progress': progress * 100,
            'dep_airport': current_dep,
            'arr_airport': current_arr,
            'status': status,
            'color': color,
            'speed': f"{time_multiplier}x",
            'altitude': altitude,  # Realistic altitude based on flight phase
            'altitude_meters': altitude * 0.3048,  # Convert feet to meters for 3D globe
            'ground_speed': 450 + (progress * 50),  # Simulated varying speed
            'is_return_flight': is_return_flight,
            'cycle_time_remaining': round_trip_duration_hours - current_cycle_time,
            'rest_time_remaining': 0,
            'load_factor_percent': load_factor_percent,  # Passenger load factor percentage
            'passengers_on_flight': int(passengers_on_flight),  # Number of passengers
            'debug_info': {
                'current_cycle_time': current_cycle_time,
                'flight_time_hours': flight_time_hours,
                'round_trip_duration_hours': round_trip_duration_hours,
                'time_multiplier': time_multiplier,
                'phase': 'outbound' if not is_return_flight else 'return'
            }
        })
    
    return active_flights

@app.route('/')
def index():
    """Main page with the aircraft tracking map"""
    return render_template('index.html')

@app.route('/api/aircraft')
def api_aircraft():
    """Get all aircraft"""
    aircraft = load_aircraft()
    return jsonify(aircraft)

@app.route('/api/routes')
def api_routes():
    """Get all routes"""
    routes = load_routes()
    return jsonify(routes)

@app.route('/api/assignments')
def api_assignments():
    """Get route assignments"""
    assignments = load_assignments()
    return jsonify(assignments)

@app.route('/api/airports')
def api_airports():
    """Get airport data"""
    # Always load fresh from database to avoid caching issues
    fresh_airports = load_airports()
    return jsonify({'success': True, 'airports': fresh_airports})

@app.route('/api/airports_by_country')
def api_airports_by_country():
    """Get airports organized by country for Airline Manager 4 style selection"""
    try:
        with sqlite3.connect(db_path) as conn:
            cursor = conn.cursor()
            
            # Get airports with country and continent data
            cursor.execute("""
                SELECT icao, iata, name, city, country_name, country, continent,
                       latitude, longitude, hub_size, landing_fee_base, gate_cost_per_hour
                FROM airports 
                ORDER BY continent, country_name, name
            """)
            
            airports = cursor.fetchall()
            
            # Organize by continent and country
            organized_airports = {}
            
            for airport in airports:
                icao, iata, name, city, country_name, country_code, continent, lat, lon, hub_size, landing_fee, gate_cost = airport
                
                # Use country_name if available, otherwise use country_code
                country = country_name if country_name and country_name != "Unknown" else country_code
                continent = continent if continent and continent != "Unknown" else "Other"
                
                # Initialize continent if not exists
                if continent not in organized_airports:
                    organized_airports[continent] = {}
                
                # Initialize country if not exists
                if country not in organized_airports[continent]:
                    organized_airports[continent][country] = []
                
                # Add airport to country
                organized_airports[continent][country].append({
                    'icao': icao,
                    'iata': iata,
                    'name': name,
                    'city': city,
                    'country': country,
                    'continent': continent,
                    'lat': lat,
                    'lon': lon,
                    'hub_size': hub_size,
                    'landing_fee': landing_fee,
                    'gate_cost': gate_cost
                })
            
            return jsonify({
                'success': True, 
                'airports_by_country': organized_airports,
                'total_countries': sum(len(countries) for countries in organized_airports.values()),
                'total_airports': len(airports)
            })
            
    except Exception as e:
        print(f"❌ Error loading airports by country: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/marketplace')
def api_marketplace():
    """Get aircraft marketplace data with filtering and refresh support"""
    try:
        # Check if refresh is requested
        refresh = request.args.get('refresh', 'false').lower() == 'true'
        
        # Get filter parameters
        min_price = request.args.get('min_price', type=float)
        max_price = request.args.get('max_price', type=float)
        min_age = request.args.get('min_age', type=int)
        max_age = request.args.get('max_age', type=int)
        min_range = request.args.get('min_range', type=int)
        max_range = request.args.get('max_range', type=int)
        manufacturer = request.args.get('manufacturer', '').lower()  # 'airbus' or 'boeing'
        aircraft_type = request.args.get('aircraft_type', '').lower()  # specific model like 'a320', 'a321', 'b737-800'
        
        if refresh:
            print("🔄 Refresh requested - generating new marketplace aircraft...")
            market_aircraft = aircraft_marketplace.refresh_marketplace(50)
            print(f"✅ Generated {len(market_aircraft)} fresh aircraft for marketplace")
        else:
            print(f"🛩️ Loading marketplace data from: {aircraft_marketplace.db_path}")
            market_aircraft = aircraft_marketplace.get_market_aircraft()
            print(f"📊 Found {len(market_aircraft)} aircraft in marketplace")
        
        # Apply filters to aircraft data
        filtered_aircraft = []
        for aircraft in market_aircraft:
            # Price filter
            if min_price is not None and aircraft.asking_price < min_price:
                continue
            if max_price is not None and aircraft.asking_price > max_price:
                continue
            
            # Age filter
            if min_age is not None and aircraft.age_years < min_age:
                continue
            if max_age is not None and aircraft.age_years > max_age:
                continue
            
            # Range filter (convert nm to miles for filtering)
            aircraft_range_miles = aircraft.spec.max_range
            if min_range is not None and aircraft_range_miles < min_range:
                continue
            if max_range is not None and aircraft_range_miles > max_range:
                continue
            
            # Manufacturer filter
            if manufacturer:
                model_lower = aircraft.spec.model.lower()
                if manufacturer == 'airbus' and not model_lower.startswith('a'):
                    continue
                if manufacturer == 'boeing' and not (model_lower.startswith('b') or model_lower.startswith('737') or model_lower.startswith('747') or model_lower.startswith('777') or model_lower.startswith('787')):
                    continue
            
            # Aircraft type filter (specific aircraft models)
            if aircraft_type:
                # Filter by specific aircraft model (e.g., 'a320', 'a321', 'b737-800')
                aircraft_model_lower = aircraft.spec.model.lower().replace(' ', '').replace('-', '')
                filter_type_clean = aircraft_type.replace(' ', '').replace('-', '')
                if filter_type_clean not in aircraft_model_lower:
                    continue
            
            # Aircraft passed all filters
            filtered_aircraft.append({
                'id': aircraft.id,
                'model': aircraft.spec.model,
                'capacity': aircraft.spec.passenger_capacity,
                'range': aircraft.spec.max_range,
                'speed': aircraft.spec.cruise_speed,
                'age': aircraft.age_years,
                'condition': aircraft.condition.value,
                'location': aircraft.location,
                'price': aircraft.asking_price,
                'lease_rate': aircraft.lease_rate_monthly
            })
        
        # If no aircraft after filtering and no refresh was done, try to populate market
        if len(filtered_aircraft) == 0 and not refresh:
            print("⚠️ No aircraft found in marketplace - checking if market needs to be populated")
            try:
                print("🔄 Attempting to populate marketplace...")
                generated_aircraft = aircraft_marketplace.generate_market_aircraft(50)
                aircraft_marketplace.save_market_aircraft(generated_aircraft)
                print(f"✅ Generated {len(generated_aircraft)} aircraft for marketplace")
                
                # Reload and reapply filters
                market_aircraft = aircraft_marketplace.get_market_aircraft()
                for aircraft in market_aircraft:
                    # Apply same filters as above
                    if min_price is not None and aircraft.asking_price < min_price:
                        continue
                    if max_price is not None and aircraft.asking_price > max_price:
                        continue
                    if min_age is not None and aircraft.age_years < min_age:
                        continue
                    if max_age is not None and aircraft.age_years > max_age:
                        continue
                    
                    aircraft_range_miles = aircraft.spec.max_range
                    if min_range is not None and aircraft_range_miles < min_range:
                        continue
                    if max_range is not None and aircraft_range_miles > max_range:
                        continue
                    
                    if manufacturer:
                        model_lower = aircraft.spec.model.lower()
                        if manufacturer == 'airbus' and not model_lower.startswith('a'):
                            continue
                        if manufacturer == 'boeing' and not (model_lower.startswith('b') or model_lower.startswith('737') or model_lower.startswith('747') or model_lower.startswith('777') or model_lower.startswith('787')):
                            continue
                    
                    if aircraft_type:
                        # Filter by specific aircraft model (e.g., 'a320', 'a321', 'b737-800')
                        aircraft_model_lower = aircraft.spec.model.lower().replace(' ', '').replace('-', '')
                        filter_type_clean = aircraft_type.replace(' ', '').replace('-', '')
                        if filter_type_clean not in aircraft_model_lower:
                            continue
                    
                    filtered_aircraft.append({
                        'id': aircraft.id,
                        'model': aircraft.spec.model,
                        'capacity': aircraft.spec.passenger_capacity,
                        'range': aircraft.spec.max_range,
                        'speed': aircraft.spec.cruise_speed,
                        'age': aircraft.age_years,
                        'condition': aircraft.condition.value,
                        'location': aircraft.location,
                        'price': aircraft.asking_price,
                        'lease_rate': aircraft.lease_rate_monthly
                    })
            except Exception as populate_error:
                print(f"❌ Failed to populate marketplace: {populate_error}")
        
        print(f"🔍 Filtered results: {len(filtered_aircraft)} aircraft (from {len(market_aircraft)} total)")
        return jsonify(filtered_aircraft)
    except Exception as e:
        print(f"❌ Marketplace API error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'error': str(e)}), 500

@app.route('/api/owned_aircraft')
def api_owned_aircraft():
    """Get owned aircraft data"""
    try:
        owned_aircraft = aircraft_marketplace.get_owned_aircraft()
        aircraft_data = []
        for aircraft in owned_aircraft:
            aircraft_data.append({
                'id': aircraft.id,
                'model': aircraft.spec.model,
                'registration': aircraft.id,
                'airframeIcao': aircraft.spec.model,
                'location': aircraft.location,
                'condition': aircraft.condition.value,
                'age_years': aircraft.age_years,
                'purchase_price': aircraft.purchase_price,
                'current_value': aircraft.current_value,
                'financing_type': aircraft.financing_type.value,
                'monthly_payment': aircraft.monthly_payment / 1000,  # Convert to thousands
                'status': 'Active'
            })
        return jsonify(aircraft_data)
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/purchase', methods=['POST'])
def api_purchase():
    """Purchase aircraft"""
    try:
        data = request.get_json()
        print(f"🛒 Purchase request received: {data}")
        
        aircraft_id = data.get('aircraft_id')
        financing_type = data.get('financing_type', 'CASH')
        
        print(f"🛩️ Attempting to purchase aircraft {aircraft_id} with {financing_type}")
        
        # Check if FinancingType enum value exists
        try:
            financing_enum = FinancingType[financing_type]
        except KeyError:
            return jsonify({
                'success': False,
                'message': f'Invalid financing type: {financing_type}'
            })
        
        success, message, owned = aircraft_marketplace.purchase_aircraft(
            aircraft_id, financing_enum
        )
        
        print(f"💰 Purchase result: success={success}, message='{message}'")
        
        aircraft_data = None
        if owned and success:
            # Get player's base airport
            player_profile = enhanced_aircraft_manager.get_player_profile()
            base_airport = player_profile.base_airport if player_profile else "KJFK"
            
            print(f"🏠 Player base airport: {base_airport}")
            
            # Update aircraft location to base airport in owned_aircraft table
            enhanced_aircraft_manager.update_owned_aircraft_location(owned.id, base_airport)
            print(f"📍 Updated aircraft location to {base_airport}")
            
            # Add aircraft to enhanced aircraft management system
            enhanced_aircraft_manager.add_aircraft_from_owned(owned.id, base_airport)
            print(f"✅ Added aircraft to enhanced management system")
            
            aircraft_data = {
                'id': owned.id,
                'model': owned.spec.model,
                'condition': owned.condition.value,
                'age_years': owned.age_years,
                'purchase_price': owned.purchase_price,
                'current_value': owned.current_value,
                'financing_type': owned.financing_type.value,
                'monthly_payment': owned.monthly_payment,
                'location': base_airport  # Show updated location
            }
        
        return jsonify({
            'success': success,
            'message': message,
            'aircraft': aircraft_data
        })
    except Exception as e:
        print(f"❌ Purchase API error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Purchase failed: {str(e)}'
        })

@app.route('/api/sell_aircraft', methods=['POST'])
def api_sell_aircraft():
    """Sell owned aircraft back to market"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        
        if not aircraft_id:
            return jsonify({
                'success': False,
                'message': 'Aircraft ID is required'
            })
        
        print(f"💰 Selling aircraft: {aircraft_id}")
        
        # Use the global marketplace instance (same database as other operations)
        global aircraft_marketplace
        
        print(f"📂 Using database: {aircraft_marketplace.db_path}")
        
        # Check if aircraft exists before sale
        with sqlite3.connect(aircraft_marketplace.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM owned_aircraft WHERE id = ?", (aircraft_id,))
            count_before = cursor.fetchone()[0]
            print(f"✈️ Aircraft found before sale: {count_before}")
        
        # Attempt to sell aircraft
        success, message, sale_price = aircraft_marketplace.sell_aircraft(aircraft_id)
        
        print(f"📊 Sale result: success={success}, message={message}, price={sale_price}")
        
        # Check if aircraft exists after sale
        with sqlite3.connect(aircraft_marketplace.db_path) as conn:
            cursor = conn.cursor()
            cursor.execute("SELECT COUNT(*) FROM owned_aircraft WHERE id = ?", (aircraft_id,))
            count_after = cursor.fetchone()[0]
            print(f"✈️ Aircraft found after sale: {count_after}")
            
            cursor.execute("SELECT COUNT(*) FROM owned_aircraft")
            total_aircraft = cursor.fetchone()[0]
            print(f"🚁 Total aircraft remaining: {total_aircraft}")
        
        return jsonify({
            'success': success,
            'message': message,
            'sale_price': sale_price
        })
        
    except Exception as e:
        print(f"❌ Sell aircraft API error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Sale failed: {str(e)}'
        })

@app.route('/api/aircraft_resale_value/<aircraft_id>', methods=['GET'])
def api_aircraft_resale_value(aircraft_id):
    """Get estimated resale value for an aircraft"""
    try:
        print(f"📊 Getting resale value for: {aircraft_id}")
        
        # Use the global marketplace instance (same database as other operations)
        global aircraft_marketplace
        
        # Get resale value
        found, current_value, net_proceeds = aircraft_marketplace.get_aircraft_resale_value(aircraft_id)
        
        if not found:
            return jsonify({
                'success': False,
                'message': 'Aircraft not found'
            })
        
        # Estimate sale price (similar to sell_aircraft logic)
        import random
        depreciation_factor = random.uniform(0.80, 0.90)
        estimated_sale_price = current_value * depreciation_factor
        
        return jsonify({
            'success': True,
            'current_value': current_value,
            'estimated_sale_price': estimated_sale_price,
            'net_proceeds': net_proceeds
        })
        
    except Exception as e:
        print(f"❌ Resale value API error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Failed to get resale value: {str(e)}'
        })

@app.route('/api/assign_route', methods=['POST'])
def api_assign_route():
    """Assign aircraft to route with proper validation"""
    try:
        data = request.get_json()
        route_id = data.get('route_id')
        aircraft_id = data.get('aircraft_id')
        frequency = data.get('frequency', 7)
        economy_fare = data.get('economy_fare', 250)
        business_fare = data.get('business_fare', 875)
        
        print(f"🛩️ Route assignment request: Aircraft {aircraft_id} -> Route {route_id}")
        
        with sqlite3.connect(db_path) as conn:
            # Check if aircraft is already assigned to an active route
            check_query = """
                SELECT route_id, departure_airport, arrival_airport 
                FROM route_assignments ra
                JOIN routes r ON ra.route_id = r.id
                WHERE ra.aircraft_id = ? AND ra.active = 1
            """
            existing = conn.execute(check_query, (str(aircraft_id),)).fetchone()
            
            if existing:
                existing_route_id, dep_airport, arr_airport = existing
                return jsonify({
                    'success': False,
                    'message': f'Aircraft is already assigned to route {dep_airport} → {arr_airport}. Remove existing assignment first.'
                })
            
            # Check if this exact assignment already exists (prevent duplicates)
            duplicate_query = """
                SELECT id FROM route_assignments 
                WHERE aircraft_id = ? AND route_id = ? AND active = 1
            """
            duplicate = conn.execute(duplicate_query, (str(aircraft_id), route_id)).fetchone()
            
            if duplicate:
                return jsonify({
                    'success': False,
                    'message': 'This exact route assignment already exists.'
                })
        
        # Simplified frequency handling for fast game pace
        max_frequency = min(frequency, 7)  # Allow up to daily flights
        departure_times = ["08:00"] * max_frequency
        
        success, message = route_economics.assign_aircraft_to_route(
            route_id, str(aircraft_id), max_frequency, departure_times, 
            economy_fare, business_fare
        )
        
        if success:
            message = f"Route assigned successfully! Flying {max_frequency} times per week (with rest periods)."
        
        return jsonify({
            'success': success,
            'message': message
        })
        
    except Exception as e:
        print(f"❌ Route assignment error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Assignment failed: {str(e)}'
        })

@app.route('/api/remove_assignment', methods=['POST'])
def api_remove_assignment():
    """Remove aircraft route assignment"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        route_id = data.get('route_id')
        
        if not aircraft_id or not route_id:
            return jsonify({
                'success': False,
                'message': 'Aircraft ID and Route ID are required'
            })
        
        with sqlite3.connect(db_path) as conn:
            # Remove the assignment
            query = """
                UPDATE route_assignments 
                SET active = 0 
                WHERE aircraft_id = ? AND route_id = ? AND active = 1
            """
            cursor = conn.execute(query, (str(aircraft_id), route_id))
            
            if cursor.rowcount > 0:
                conn.commit()
                return jsonify({
                    'success': True,
                    'message': f'Route assignment removed successfully'
                })
            else:
                return jsonify({
                    'success': False,
                    'message': 'No active assignment found to remove'
                })
                
    except Exception as e:
        print(f"❌ Remove assignment error: {e}")
        return jsonify({
            'success': False,
            'message': f'Error removing assignment: {str(e)}'
        })

@app.route('/api/cleanup_assignments', methods=['POST'])
def api_cleanup_assignments():
    """Clean up duplicate and invalid route assignments"""
    try:
        with sqlite3.connect(db_path) as conn:
            # Find and remove duplicate assignments (keep only the latest)
            cleanup_query = """
                DELETE FROM route_assignments 
                WHERE id NOT IN (
                    SELECT MAX(id) 
                    FROM route_assignments 
                    GROUP BY aircraft_id, route_id, active
                )
            """
            result = conn.execute(cleanup_query)
            duplicates_removed = result.rowcount
            
            # Deactivate assignments for aircraft that don't exist in fleet
            deactivate_query = """
                UPDATE route_assignments 
                SET active = 0 
                WHERE aircraft_id NOT IN (SELECT id FROM fleet) 
                AND active = 1
            """
            result = conn.execute(deactivate_query)
            invalid_deactivated = result.rowcount
            
            conn.commit()
            
            return jsonify({
                'success': True,
                'message': f'Cleaned up {duplicates_removed} duplicate assignments and deactivated {invalid_deactivated} invalid assignments',
                'duplicates_removed': duplicates_removed,
                'invalid_deactivated': invalid_deactivated
            })
            
    except Exception as e:
        print(f"❌ Cleanup error: {e}")
        return jsonify({
            'success': False,
            'message': f'Error cleaning up assignments: {str(e)}'
        })

@app.route('/api/sync_aircraft', methods=['POST'])
def api_sync_aircraft():
    """Sync owned aircraft to fleet table for route assignments"""
    try:
        with sqlite3.connect(db_path) as conn:
            # Get owned aircraft
            owned_query = """
                SELECT id, model, location, age_years, current_value 
                FROM owned_aircraft
            """
            owned_aircraft = conn.execute(owned_query).fetchall()
            
            # Clear existing fleet entries (keep only non-marketplace aircraft)
            conn.execute("DELETE FROM fleet WHERE airlineCode = 1")
            
            # Insert owned aircraft into fleet table
            for aircraft in owned_aircraft:
                aircraft_id, model, location, age_years, current_value = aircraft
                
                # Generate registration number from ID
                registration = aircraft_id.replace('_', '-')
                
                # Map model to ICAO code
                model_mapping = {
                    'A320': 'A320',
                    'A321': 'A321', 
                    'A330': 'A330',
                    'A350': 'A350',
                    'B737': 'B737',
                    'B737 MAX 8': 'B38M',
                    'B777': 'B777',
                    'B787': 'B787',
                    'Embraer E175': 'E175',
                    'ATR 72-600': 'AT76'
                }
                
                # Extract base model for mapping
                base_model = model.split(' ')[0]  # Get first part
                if 'B737' in model:
                    icao_code = 'B38M' if 'MAX' in model else 'B737'
                elif 'Embraer' in model:
                    icao_code = 'E175'
                elif 'ATR' in model:
                    icao_code = 'AT76'
                else:
                    icao_code = model_mapping.get(base_model, 'A321')
                
                # Insert into fleet
                fleet_query = """
                    INSERT OR REPLACE INTO fleet 
                    (id, aircraft_id, model, registration, status, location, last_updated, airlineCode, airframeIcao, logLocation)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """
                
                # Use a sequential ID for fleet
                fleet_id = len([r for r in conn.execute("SELECT id FROM fleet").fetchall()]) + 1
                
                from datetime import datetime
                
                conn.execute(fleet_query, (
                    fleet_id,           # id
                    aircraft_id,        # aircraft_id
                    model,              # model
                    registration,       # registration  
                    'active',          # status
                    location,          # location
                    datetime.now().isoformat(),  # last_updated
                    1,                 # airlineCode
                    icao_code,         # airframeIcao
                    location           # logLocation
                ))
            
            conn.commit()
            
            return jsonify({
                'success': True,
                'message': f'Synced {len(owned_aircraft)} aircraft to fleet',
                'synced_count': len(owned_aircraft)
            })
            
    except Exception as e:
        print(f"❌ Sync aircraft error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Error syncing aircraft: {str(e)}'
        })

@app.route('/api/time_speed', methods=['POST'])
def api_set_time_speed():
    """Set time speed multiplier"""
    global time_speed, reference_time, flight_progress_at_speed_change
    try:
        data = request.get_json()
        new_speed = float(data.get('speed', 1.0))
        
        # Validate speed range (0.05x to 200x)
        if new_speed < 0.05 or new_speed > 200:
            return jsonify({'error': 'Speed must be between 0.05x and 200x'}), 400
        
        # Simply change the speed - progress tracking is handled in the main loop
        time_speed = new_speed
        
        # Broadcast new speed to all clients
        socketio.emit('time_speed_update', {'speed': time_speed})
        
        print(f"⚡ Time speed set to {time_speed}x (captured progress for {len(flight_progress_at_speed_change)} flights)")
        return jsonify({'success': True, 'speed': time_speed})
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@app.route('/api/economics')
def api_economics():
    """Get financial overview and economics data"""
    try:
        # Enhanced aircraft system doesn't use legacy assignments for basic economics
        assignments = []
        
        # Use enhanced aircraft as primary fleet count (legacy aircraft no longer used)
        fleet_size = 0
        try:
            if enhanced_aircraft_manager:
                enhanced_aircraft = enhanced_aircraft_manager.get_all_aircraft()
                fleet_size = len(enhanced_aircraft)
        except Exception as e:
            print(f"Error loading enhanced aircraft count: {e}")
            fleet_size = 0
        
        # Calculate cash balance from airline_finances table (the actual current balance)
        try:
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute("SELECT cash_balance, premium_points, total_flights_completed FROM player_profile WHERE id = 1")
            player_data = cursor.fetchone()
            if player_data:
                cash_balance = player_data[0] / 1000000  # Convert to millions for display
                premium_points = player_data[1] if player_data[1] is not None else 0
                total_flights = player_data[2] if player_data[2] is not None else 0
            else:
                cash_balance = 100.0
                premium_points = 0
                total_flights = 0
            conn.close()
        except:
            cash_balance = 100.0
            premium_points = 0
            total_flights = 0
        
        # Calculate fleet value from enhanced aircraft
        fleet_value = 0
        try:
            if enhanced_aircraft_manager:
                enhanced_aircraft = enhanced_aircraft_manager.get_all_aircraft()
                fleet_value = sum(aircraft.current_value for aircraft in enhanced_aircraft)
        except:
            fleet_value = 0
        
        # Calculate monthly financial metrics
        monthly_revenue = 0
        monthly_costs = 0
        route_performance = []
        
        cost_breakdown = {
            'fuel': 0,
            'crew': 0,
            'maintenance': 0,
            'airport_fees': 0
        }
        
        for assignment in assignments:
            try:
                # Validate assignment structure
                required_fields = ['route_id', 'frequency_weekly', 'fare_economy', 'fare_business']
                if not all(field in assignment for field in required_fields):
                    print(f"Assignment missing required fields: {assignment}")
                    continue
                
                # Simplified route profitability calculation
                aircraft_spec = {
                    'passenger_capacity': 180,
                    'cruise_speed': 470,
                    'fuel_burn_per_hour': 800,
                    'crew_required': 2,
                    'base_price': 110
                }
                
                analysis = route_economics.calculate_route_profitability(
                    assignment['route_id'], aircraft_spec, 
                    assignment['frequency_weekly'], 
                    assignment['fare_economy'], 
                    assignment['fare_business']
                )
                
                # Check if analysis returned an error
                if 'error' in analysis:
                    print(f"Route analysis error for {assignment['route_id']}: {analysis['error']}")
                    continue
                
                # Check if analysis has the expected structure
                if 'revenue' not in analysis or 'costs' not in analysis or 'profitability' not in analysis:
                    print(f"Invalid analysis structure for {assignment['route_id']}: {list(analysis.keys())}")
                    continue
                
                route_revenue = analysis['revenue']['monthly_revenue']
                route_costs = analysis['costs']['monthly_total']
                route_profit = analysis['profitability']['monthly_profit']
                
                monthly_revenue += route_revenue
                monthly_costs += route_costs
                
                # Add to cost breakdown
                costs = analysis['costs'].get('breakdown', {})
                cost_breakdown['fuel'] += costs.get('fuel', 0)
                cost_breakdown['crew'] += costs.get('crew', 0)
                cost_breakdown['maintenance'] += costs.get('maintenance', 0)
                cost_breakdown['airport_fees'] += costs.get('airport_fees', 0)
                
                # Get aircraft info for display (enhanced system)
                assigned_aircraft = None
                
                # Extract aircraft type from available fields
                if assigned_aircraft:
                    # Try to get aircraft type from registration or airframeIcao
                    registration = assigned_aircraft.get('registration', '')
                    airframe_icao = assigned_aircraft.get('airframeIcao', '')
                    
                    # Extract model from registration (e.g., "A321-8212" -> "A321")
                    if registration and '-' in registration:
                        aircraft_type = registration.split('-')[0]
                    elif airframe_icao:
                        aircraft_type = airframe_icao
                    else:
                        aircraft_type = f"Aircraft {assigned_aircraft.get('id', 'Unknown')}"
                else:
                    aircraft_type = 'Unassigned'
                
                # Add to route performance
                route_performance.append({
                    'origin': assignment['departure_airport'],
                    'destination': assignment['arrival_airport'],
                    'distance': assignment['distance_nm'],
                    'frequency': assignment['frequency_weekly'] * 4,  # Convert weekly to monthly
                    'aircraft_type': aircraft_type,
                    'revenue': route_revenue,
                    'costs': route_costs,
                    'profit': route_profit,
                    'margin': analysis['profitability']['profit_margin']
                })
                
            except Exception as e:
                print(f"Error calculating route profitability: {e}")
                continue
        
        net_profit = monthly_revenue - monthly_costs
        
        # Fix ROI calculation for airline tycoon game
        # Use a more reasonable base investment (fleet value + operational capital)
        # Instead of total cash, use a more realistic investment base
        if cash_balance > 1000:  # If cash is unrealistically high (like 99 billion)
            # Use fleet size as proxy for investment base (each aircraft ~$100M investment)
            fleet_investment = fleet_size * 100  # $100M per aircraft in millions
            base_investment = max(fleet_investment, 100)  # Minimum $100M base
        else:
            base_investment = max(cash_balance, 100)  # Use actual cash if reasonable
        
        # ROI = (Annual Profit / Investment Base) * 100
        annual_profit = net_profit * 12
        roi = (annual_profit / (base_investment * 1000000)) * 100 if base_investment > 0 else 0
        
        # Check for bankruptcy
        bankruptcy = cash_balance < 0
        
        try:
            conn = sqlite3.connect(config_manager.get_database_path('userdata'), timeout=10.0)
            cursor = conn.cursor()
            row = cursor.fetchone()
            conn.close()
        except Exception as e:
            print(f"Error in economics endpoint: {e}")

        return jsonify({
            'cash_balance': cash_balance,  # Already in millions
            'fleet_value': fleet_value,
            'monthly_revenue': monthly_revenue,
            'monthly_costs': monthly_costs,
            'net_profit': net_profit,
            'roi': roi,
            'cost_breakdown': cost_breakdown,
            'route_performance': route_performance,
            'fleet_size': fleet_size,
            'bankruptcy': bankruptcy,
            'premium_points': premium_points,
            'total_flights_completed': total_flights
        })
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/purchase_premium', methods=['POST'])
def api_purchase_premium():
    """Purchase premium aircraft with points"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        
        if not aircraft_id:
            return jsonify({'success': False, 'message': 'Aircraft ID required'})
        
        # Check if player has enough points
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT premium_points FROM player_profile WHERE id = 1")
        profile_data = cursor.fetchone()
        
        if not profile_data:
            conn.close()
            return jsonify({'success': False, 'message': 'Player profile not found'})
        
        current_points = profile_data[0] or 0
        
        if current_points < 100:
            conn.close()
            return jsonify({
                'success': False, 
                'message': f'Insufficient points. Need 100 but only have {current_points}'
            })
        
        # Get aircraft details from marketplace
        if not aircraft_marketplace:
            conn.close()
            return jsonify({'success': False, 'message': 'Marketplace not available'})
        
        # Find the aircraft in marketplace
        all_aircraft = aircraft_marketplace.get_available_aircraft()
        target_aircraft = None
        
        for aircraft in all_aircraft:
            if aircraft.id == aircraft_id:
                target_aircraft = aircraft
                break
        
        if not target_aircraft:
            conn.close()
            return jsonify({'success': False, 'message': 'Aircraft not found in marketplace'})
        
        # Verify it's an A390
        if target_aircraft.spec.model != 'A390':
            conn.close()
            return jsonify({'success': False, 'message': 'Premium purchase only available for A390 aircraft'})
        
        # Deduct points and "purchase" the aircraft (add to enhanced fleet)
        new_points = current_points - 100
        
        cursor.execute("""
            UPDATE player_profile 
            SET premium_points = ? 
            WHERE id = 1
        """, (new_points,))
        
        # Add aircraft to enhanced fleet using the enhanced aircraft manager
        if enhanced_aircraft_manager:
            # Generate a unique aircraft registration
            import uuid
            registration = f"A390-{str(uuid.uuid4())[:4].upper()}"
            
            # Add aircraft to enhanced fleet
            aircraft_data = {
                'id': f"PREMIUM_{aircraft_id}",
                'registration': registration,
                'model': 'A390',
                'manufacturer': 'Airbus',
                'category': 'Ultra Wide Body',
                'passenger_capacity': 999999999,
                'cargo_capacity': 999999999.0,
                'max_range': 15000,
                'cruise_speed': 700,
                'fuel_capacity': 500000.0,
                'fuel_burn_per_hour': 15000.0,
                'mtow': 999999.0,
                'runway_length_required': 4000,
                'crew_required': 4,
                'fuel_gallons': 500000.0,
                'condition_percent': 100.0,
                'state': 'parked',
                'current_airport': 'KJFK',  # Default to JFK
                'base_airport': 'KJFK'
            }
            
            # Insert into aircraft table
            cursor.execute('''
                INSERT INTO aircraft (
                    id, registration, model, manufacturer, category,
                    passenger_capacity, cargo_capacity, max_range, cruise_speed,
                    fuel_capacity, fuel_burn_per_hour, mtow, runway_length_required, crew_required,
                    fuel_gallons, condition_percent, state, current_airport, base_airport
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                aircraft_data['id'], aircraft_data['registration'], aircraft_data['model'],
                aircraft_data['manufacturer'], aircraft_data['category'],
                aircraft_data['passenger_capacity'], aircraft_data['cargo_capacity'],
                aircraft_data['max_range'], aircraft_data['cruise_speed'],
                aircraft_data['fuel_capacity'], aircraft_data['fuel_burn_per_hour'],
                aircraft_data['mtow'], aircraft_data['runway_length_required'], aircraft_data['crew_required'],
                aircraft_data['fuel_gallons'], aircraft_data['condition_percent'],
                aircraft_data['state'], aircraft_data['current_airport'], aircraft_data['base_airport']
            ))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': f'Premium A390 {registration} purchased successfully!',
            'remaining_points': new_points,
            'aircraft_registration': registration
        })
        
    except Exception as e:
        print(f"Error in premium purchase: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'message': f'Purchase failed: {str(e)}'})

@app.route('/api/purchase_points', methods=['POST'])
def api_purchase_points():
    """Purchase premium points with cash"""
    try:
        data = request.get_json()
        points_to_buy = data.get('points', 1)
        
        if points_to_buy <= 0:
            return jsonify({'success': False, 'message': 'Invalid points amount'})
        
        # Each point costs $1B = $1,000,000,000
        cost_per_point = 1000000000  # $1B in actual dollars
        total_cost = cost_per_point * points_to_buy
        
        # Get current player data
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT cash_balance, premium_points FROM player_profile WHERE id = 1")
        profile_data = cursor.fetchone()
        
        if not profile_data:
            conn.close()
            return jsonify({'success': False, 'message': 'Player profile not found'})
        
        current_cash = profile_data[0] or 0
        current_points = profile_data[1] or 0
        
        if current_cash < total_cost:
            conn.close()
            return jsonify({
                'success': False, 
                'message': f'Insufficient funds. Need ${total_cost:,.0f} but only have ${current_cash:,.0f}'
            })
        
        # Deduct cash and add points
        new_cash = current_cash - total_cost
        new_points = current_points + points_to_buy
        
        cursor.execute("""
            UPDATE player_profile 
            SET cash_balance = ?, premium_points = ? 
            WHERE id = 1
        """, (new_cash, new_points))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': f'Successfully purchased {points_to_buy} premium point{"s" if points_to_buy > 1 else ""}!',
            'new_points': new_points,
            'new_cash_balance': new_cash / 1000000,  # Convert to millions for display
            'cost': total_cost
        })
        
    except Exception as e:
        print(f"Error in points purchase: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'message': f'Purchase failed: {str(e)}'})

@app.route('/api/use_speed_point', methods=['POST'])
def api_use_speed_point():
    """Use a premium point to change time speed"""
    try:
        data = request.get_json()
        new_speed = data.get('new_speed')
        
        if new_speed is None:
            return jsonify({'success': False, 'message': 'Speed value required'})
        
        # Get current player data
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        cursor.execute("SELECT premium_points FROM player_profile WHERE id = 1")
        profile_data = cursor.fetchone()
        
        if not profile_data:
            conn.close()
            return jsonify({'success': False, 'message': 'Player profile not found'})
        
        current_points = profile_data[0] or 0
        
        if current_points < 1:
            conn.close()
            return jsonify({
                'success': False, 
                'message': f'Insufficient points. Need 1 but only have {current_points}'
            })
        
        # Deduct 1 point
        new_points = current_points - 1
        
        cursor.execute("""
            UPDATE player_profile 
            SET premium_points = ? 
            WHERE id = 1
        """, (new_points,))
        
        conn.commit()
        conn.close()
        
        return jsonify({
            'success': True,
            'message': f'Time speed changed to {new_speed}x for 1 premium point',
            'remaining_points': new_points,
            'new_speed': new_speed
        })
        
    except Exception as e:
        print(f"Error using speed point: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'message': f'Speed change failed: {str(e)}'})

@app.route('/api/flight_history')
def api_flight_history():
    """Get flight history for P&L analysis"""
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        # Get completed flights with P&L data
        cursor.execute('''
            SELECT 
                id, aircraft_id, flight_number, origin_airport, destination_airport,
                distance_nm, duration_hours, passengers, fuel_used, revenue, profit,
                completed_date
            FROM flight_history 
            ORDER BY completed_date DESC
            LIMIT 50
        ''')
        
        flights = []
        for row in cursor.fetchall():
            flights.append({
                'id': row[0],
                'aircraft_id': row[1], 
                'flight_number': row[2],
                'origin': row[3],
                'destination': row[4],
                'distance_nm': row[5],
                'duration_hours': row[6],
                'passengers': row[7],
                'fuel_used': row[8],
                'revenue': row[9],
                'profit': row[10],
                'completed_date': row[11],
                'margin': (row[10] / row[9] * 100) if row[9] > 0 else 0
            })
        
        conn.close()
        return jsonify({'flights': flights})
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/route_analysis', methods=['POST'])
def api_route_analysis():
    """Analyze route profitability for assignment"""
    try:
        data = request.get_json()
        route_id = data.get('route_id')
        frequency = data.get('frequency', 7)
        economy_fare = data.get('economy_fare', 250)
        business_fare = data.get('business_fare', 875)
        
        # Default aircraft spec
        aircraft_spec = {
            'passenger_capacity': 180,
            'cruise_speed': 470,
            'fuel_burn_per_hour': 800,
            'crew_required': 2,
            'base_price': 110
        }
        
        analysis = route_economics.calculate_route_profitability(
            route_id, aircraft_spec, frequency, economy_fare, business_fare
        )
        
        return jsonify(analysis)
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@socketio.on('connect')
def handle_connect():
    """Handle client connection"""
    print('Client connected')
    # Send initial data
    emit('time_speed_update', {'speed': time_speed})

@socketio.on('disconnect')
def handle_disconnect():
    """Handle client disconnection"""
    print('Client disconnected')


def broadcast_aircraft_updates():
    """Background thread to broadcast aircraft position updates"""
    global is_resetting, last_loan_growth_update
    last_financial_update = time.time()
    financial_update_interval = 30.0  # Update finances every 30 seconds (game time)
    
    # Initialize loan growth timer if first run
    if last_loan_growth_update == 0:
        last_loan_growth_update = time.time()
    loan_growth_interval = 3600.0  # Apply loan growth every 1 hour REAL TIME (not game time)
    
    while True:
        try:
            # Skip update if database is being reset
            if is_resetting:
                time.sleep(1)
                continue
            # Only use enhanced aircraft system - no more legacy flights
            active_flights = []
            
            # Get enhanced aircraft (both parked and flying)
            parked_aircraft = []
            enhanced_flights = []
            try:
                if enhanced_aircraft_manager:
                    enhanced_aircraft = enhanced_aircraft_manager.get_all_aircraft()
                    enhanced_active_flights = enhanced_aircraft_manager.get_active_flights()
                    # Enhanced system status
                    
                    for aircraft in enhanced_aircraft:
                        # Calculate fuel percentage
                        fuel_percent = (aircraft.fuel_gallons / aircraft.fuel_capacity * 100) if aircraft.fuel_capacity > 0 else 0
                        
                        if aircraft.state == 'parked':
                            parked_aircraft.append({
                                'id': aircraft.id,
                                'registration': aircraft.registration,
                                'model': aircraft.model,
                                'manufacturer': aircraft.manufacturer,
                                'location': aircraft.current_airport,
                                'state': aircraft.state,
                                'fuel_percent': fuel_percent,
                                'condition_percent': aircraft.condition_percent,
                                'passengers': aircraft.current_passengers
                            })
                    
                    # Process completed flights first (when database is less busy)
                    global completed_flights_queue
                    if completed_flights_queue:
                        flights_to_complete = list(completed_flights_queue)
                        completed_flights_queue.clear()
                        
                        for flight_id in flights_to_complete:
                            try:
                                print(f"🛬 Processing queued completion for flight {flight_id}")
                                enhanced_aircraft_manager._complete_flight(flight_id)
                                print(f"✅ Successfully completed queued flight {flight_id}")
                            except Exception as e:
                                print(f"⚠️ Failed to complete queued flight {flight_id}: {e}")
                                # Re-queue for next attempt
                                completed_flights_queue.add(flight_id)
                    
                    # Process enhanced active flights and calculate positions
                    for flight in enhanced_active_flights:
                        try:
                            # Skip flights that are queued for completion
                            if flight.id in completed_flights_queue:
                                continue
                            # Get aircraft details for this flight
                            flight_aircraft = None
                            for aircraft in enhanced_aircraft:
                                if aircraft.id == flight.aircraft_id:
                                    flight_aircraft = aircraft
                                    break
                            
                            if not flight_aircraft:
                                continue  # Skip if aircraft not found
                                
                            # Load airport coordinates
                            airports = load_airports()
                            if flight.origin_airport in airports and flight.destination_airport in airports:
                                origin_coords = airports[flight.origin_airport]
                                dest_coords = airports[flight.destination_airport]
                                
                                # Calculate flight duration and progress with time acceleration
                                # Use actual_departure if available, otherwise scheduled_departure
                                departure_time_str = flight.actual_departure or flight.scheduled_departure
                                departure_time = datetime.fromisoformat(departure_time_str).timestamp()
                                arrival_time = datetime.fromisoformat(flight.estimated_arrival).timestamp()
                                current_time = time.time()
                                flight_duration = arrival_time - departure_time
                                
                                # Store current progress before any speed calculation for next speed change
                                if flight.id not in flight_progress_at_speed_change:
                                    # Initialize with current progress from database if available
                                    flight_progress_at_speed_change[flight.id] = (flight.progress_percent / 100.0, departure_time)
                                
                                # Get stored progress and time
                                stored_progress, last_update_time = flight_progress_at_speed_change[flight.id]
                                time_since_last_update = current_time - last_update_time
                                
                                # Calculate incremental progress at current speed
                                incremental_progress = (time_since_last_update * time_speed) / flight_duration
                                progress = min(max(stored_progress + incremental_progress, 0), 1)
                                
                                # Update stored progress for next calculation
                                flight_progress_at_speed_change[flight.id] = (progress, current_time)
                                
                                # DEBUG: Log progress calculation
                                print(f"🔍 Flight {flight.flight_number}: stored={stored_progress:.3f}, time_delta={time_since_last_update:.1f}s, incremental={incremental_progress:.3f}, final={progress:.3f}, speed={time_speed}x")
                                
                                # Calculate current position using great circle route
                                current_lat, current_lon, needs_wrapping, wrap_side = calculate_position_with_wrapping(
                                    origin_coords['lat'], origin_coords['lon'],
                                    dest_coords['lat'], dest_coords['lon'],
                                    progress
                                )
                                
                                # Check if flight should be completed and queue it
                                if progress >= 1.0:
                                    print(f"🎯 Flight {flight.flight_number} reached destination! Queueing for completion...")
                                    completed_flights_queue.add(flight.id)
                                    # Clean up speed change tracking for completed flight
                                    if flight.id in flight_progress_at_speed_change:
                                        del flight_progress_at_speed_change[flight.id]
                                    continue  # Skip further processing for completed flights
                                
                                # Update flight progress (only for in-progress flights)
                                try:
                                    enhanced_aircraft_manager.update_flight_progress(
                                        flight.id, progress * 100, current_lat, current_lon
                                    )
                                except Exception as database_error:
                                    # If database is locked, skip this update but continue processing for display
                                    if "database is locked" in str(database_error).lower():
                                        print(f"⚠️ Database busy, skipping progress update for flight {flight.flight_number}")
                                    else:
                                        print(f"⚠️ Error updating flight progress for {flight.flight_number}: {database_error}")
                                        continue
                                
                                # Calculate fuel percentage
                                fuel_percent = (flight_aircraft.fuel_gallons / flight_aircraft.fuel_capacity * 100) if flight_aircraft.fuel_capacity > 0 else 0
                                
                                # Calculate flight status and color based on progress
                                if progress < 0.05:  # First 5% of flight
                                    flight_status = 'departing'
                                    marker_color = 'green'
                                elif progress > 0.95:  # Last 5% of flight
                                    flight_status = 'arriving'
                                    marker_color = 'orange'
                                else:  # Middle 90% of flight
                                    flight_status = 'en_route'
                                    marker_color = 'red'
                                
                                # Flight status calculation (debug on high speeds only)
                                if time_speed >= 10:
                                    print(f"🔍 Flight {flight.flight_number}: speed={time_speed}x → progress={progress*100:.1f}% → status={flight_status}")
                                
                                # Calculate realistic flight parameters
                                ground_speed = flight_aircraft.cruise_speed or 454  # Default A321 cruise speed
                                altitude = 35000  # Standard cruise altitude
                                
                                # Add to enhanced flights list for broadcast (using same format as legacy flights)
                                flight_data = {
                                    'id': flight.id,  # Remove prefix - unified system
                                    'flight_number': flight.flight_number,
                                    'aircraft_id': flight.aircraft_id,
                                    'registration': flight_aircraft.registration,
                                    'model': flight_aircraft.model,
                                    'name': f"{flight_aircraft.registration} ({flight_aircraft.model})",
                                    'route': f"{flight.origin_airport} → {flight.destination_airport}",  # Frontend expects this
                                    'departure_airport': flight.origin_airport,
                                    'arrival_airport': flight.destination_airport,
                                    'lat': current_lat,
                                    'lon': current_lon,
                                    'progress': progress * 100,  # Frontend expects percentage
                                    'status': flight_status,  # departing/en_route/arriving
                                    'color': marker_color,  # Use legend colors
                                    'ground_speed': ground_speed,
                                    'altitude': altitude,
                                    'fuel_percent': fuel_percent,
                                    'passengers_on_flight': flight.passengers_boarded,
                                    'load_factor_percent': (flight.passengers_boarded / flight_aircraft.passenger_capacity * 100) if flight_aircraft.passenger_capacity > 0 else 0,
                                    'ticket_price': flight.ticket_price
                                }
                                enhanced_flights.append(flight_data)
                        except Exception as flight_error:
                            print(f"⚠️ Error processing enhanced flight {flight.id}: {flight_error}")
                            
            except Exception as e:
                print(f"⚠️ Error loading enhanced aircraft: {e}")
                # Continue without enhanced aircraft data to prevent crashes
            
            # Use only enhanced flights - unified system
            all_flights = enhanced_flights
            # Broadcasting flight updates
            
            # Broadcast to all connected clients
            socketio.emit('aircraft_update', {
                'flights': all_flights,
                'parked_aircraft': parked_aircraft,
                'timestamp': datetime.now().isoformat(),
                'time_speed': time_speed
            })
            
            # Periodic financial updates (simplified for enhanced aircraft system)
            current_time = time.time()
            if current_time - last_financial_update >= (financial_update_interval / max(time_speed, 1)):
                try:
                    # Enhanced aircraft financial updates based on active flights
                    total_revenue = 0
                    total_costs = 0
                    
                    # Calculate revenue from enhanced flights
                    for flight_data in enhanced_flights:
                        if 'ticket_price' in flight_data and 'passengers_on_flight' in flight_data:
                            flight_revenue = flight_data['ticket_price'] * flight_data['passengers_on_flight']
                            # Scale revenue based on flight progress and time
                            progress_increment = (flight_data.get('progress', 0) / 100) * 0.1  # Small incremental revenue
                            total_revenue += flight_revenue * progress_increment * time_speed
                    
                    # Calculate operational costs (simplified)
                    num_aircraft = len(enhanced_flights)
                    if num_aircraft > 0:
                        operational_costs_per_aircraft = 500  # $500 per aircraft per update period
                        total_costs = num_aircraft * operational_costs_per_aircraft * time_speed
                    
                    net_change = total_revenue - total_costs
                    
                    if abs(net_change) > 0.01:  # Only update if change is significant
                        # Update cash balance in database
                        aircraft_marketplace.update_cash_balance(net_change, f"Flight operations: +${total_revenue:.2f} revenue, -${total_costs:.2f} costs")
                        
                        # Only log significant financial changes (> $1000)
                        if abs(net_change) > 1000:
                            print(f"💰 Enhanced Financial Update: +${total_revenue:.2f} revenue, -${total_costs:.2f} costs, net: ${net_change:+.2f}")
                        
                        # Broadcast financial update to clients
                        socketio.emit('financial_update', {
                            'revenue_increment': total_revenue,
                            'cost_increment': total_costs,
                            'net_change': net_change,
                            'timestamp': datetime.now().isoformat()
                        })
                    
                    last_financial_update = current_time
                except Exception as fe:
                    print(f"Error in enhanced financial update: {fe}")
            
            # Apply hourly loan growth (1000-2000M per hour REAL TIME - every 3600 seconds)
            if current_time - last_loan_growth_update >= loan_growth_interval and not is_resetting:
                try:
                    growth_summary = banking_system.apply_hourly_loan_growth()
                    if growth_summary['loans_updated'] > 0:
                        print(f"💸 Applied hourly loan growth: ${growth_summary['total_growth']/1_000_000:.0f}M added to {growth_summary['loans_updated']} loans")
                        
                        # Check for bankruptcy
                        if growth_summary.get('bankruptcy_triggered', False):
                            print(f"🚨 BANKRUPTCY DETECTED: {growth_summary['bankruptcy_message']}")
                            
                            # Broadcast bankruptcy alert to all clients
                            socketio.emit('bankruptcy_alert', {
                                'bankrupt': True,
                                'message': growth_summary['bankruptcy_message'],
                                'timestamp': datetime.now().isoformat()
                            })
                        
                        # Broadcast loan growth update to clients
                        socketio.emit('loan_growth_update', {
                            'growth_added': growth_summary['total_growth'],
                            'loans_affected': growth_summary['loans_updated'],
                            'bankruptcy_triggered': growth_summary.get('bankruptcy_triggered', False),
                            'timestamp': datetime.now().isoformat()
                        })
                    
                    last_loan_growth_update = current_time
                except Exception as le:
                    print(f"Error applying loan growth: {le}")
            
            # Balanced update frequency - reduce database contention at high speeds
            if time_speed <= 10:
                update_interval = 1.0  # 1 second for normal speeds
            elif time_speed <= 50:
                update_interval = 1.0  # Slower updates for high speeds to reduce DB conflicts
            else:
                update_interval = 1.5  # Even slower for ludicrous speeds
            time.sleep(update_interval)
            
        except Exception as e:
            print(f"Error in broadcast thread: {e}")
            time.sleep(5)

@app.route('/api/ai_competition', methods=['GET'])
def api_ai_competition():
    """Get AI competition status and market overview"""
    try:
        # Initialize AI airlines if they don't exist
        if not ai_competition.ai_airlines:
            ai_competition.initialize_ai_airlines(6)
        
        # Simulate AI decisions
        decisions = ai_competition.simulate_ai_decisions()
        
        # Get competition data
        airlines_data = []
        for airline in ai_competition.ai_airlines:
            airlines_data.append({
                'name': airline.name,
                'iata_code': airline.iata_code,
                'strategy': airline.strategy.value,
                'market_share': airline.market_share,
                'reputation': airline.reputation,
                'fleet_size': airline.fleet_size,
                'route_count': airline.route_count,
                'hub_airport': airline.hub_airport
            })
        
        return jsonify({
            'success': True,
            'ai_airlines': airlines_data,
            'recent_decisions': decisions,
            'market_activity': len(decisions)
        })
        
    except Exception as e:
        print(f"❌ AI Competition API error: {e}")
        return jsonify({
            'success': False,
            'message': f'Failed to get AI competition data: {str(e)}'
        })

@app.route('/api/route_competition/<origin>/<destination>', methods=['GET'])
def api_route_competition(origin, destination):
    """Get competition analysis for a specific route"""
    try:
        competition = ai_competition.get_route_competition(origin, destination)
        
        return jsonify({
            'success': True,
            'origin': origin,
            'destination': destination,
            **competition
        })
        
    except Exception as e:
        print(f"❌ Route Competition API error: {e}")
        return jsonify({
            'success': False,
            'message': f'Failed to get route competition: {str(e)}'
        })

@app.route('/api/ai_routes', methods=['GET'])
def api_ai_routes():
    """Get all AI airline routes for map visualization"""
    try:
        # Initialize AI airlines if they don't exist
        print("🔍 Checking for AI airlines...")
        if not ai_competition.ai_airlines:
            print("🚀 No AI airlines found, initializing...")
            ai_competition.initialize_ai_airlines(8)
            print("✅ AI airlines initialized")
        
        # Simulate AI decisions to create routes if none exist
        with sqlite3.connect(db_path) as conn:
            cursor = conn.execute("SELECT COUNT(*) FROM ai_routes")
            route_count = cursor.fetchone()[0]
            print(f"🔍 Found {route_count} existing AI routes")
            
            if route_count == 0:
                print("🚀 No AI routes found, simulating AI decisions to create routes...")
                ai_competition.simulate_ai_decisions()
                print("✅ AI decisions simulated")
        
        # Get all AI routes with airline information
        with sqlite3.connect(db_path) as conn:
            conn.row_factory = sqlite3.Row
            cursor = conn.execute("""
                SELECT 
                    ar.id as route_id,
                    ar.origin,
                    ar.destination,
                    ar.frequency_weekly,
                    ar.fare_economy,
                    ar.aircraft_type,
                    ar.load_factor,
                    aa.name as airline_name,
                    aa.iata_code,
                    aa.strategy,
                    aa.hub_airport
                FROM ai_routes ar
                JOIN ai_airlines aa ON ar.airline_id = aa.id
                ORDER BY aa.name, ar.origin, ar.destination
            """)
            
            routes = []
            all_rows = cursor.fetchall()
            print(f"🔍 Found {len(all_rows)} total AI route records in database")
            
            for i, row in enumerate(all_rows):
                route_data = dict(row)
                print(f"🔍 Processing route {i+1}: {route_data['origin']} → {route_data['destination']} ({route_data['airline_name']})")
                
                # Get airport coordinates
                origin_airport = AIRPORTS.get(route_data['origin'])
                dest_airport = AIRPORTS.get(route_data['destination'])
                
                if not origin_airport:
                    print(f"⚠️ Origin airport {route_data['origin']} not found in AIRPORTS")
                    continue
                    
                if not dest_airport:
                    print(f"⚠️ Destination airport {route_data['destination']} not found in AIRPORTS")
                    continue
                
                route_obj = {
                    'route_id': route_data['route_id'],
                    'airline_name': route_data['airline_name'],
                    'iata_code': route_data['iata_code'],
                    'strategy': route_data['strategy'],
                    'hub_airport': route_data['hub_airport'],
                    'origin': route_data['origin'],
                    'destination': route_data['destination'],
                    'origin_coords': [origin_airport['lat'], origin_airport['lon']],
                    'dest_coords': [dest_airport['lat'], dest_airport['lon']],
                    'frequency_weekly': route_data['frequency_weekly'],
                    'fare_economy': route_data['fare_economy'],
                    'aircraft_type': route_data['aircraft_type'],
                    'load_factor': round((route_data['load_factor'] or 0.75) * 100, 1),
                    'route_name': f"{route_data['origin']} → {route_data['destination']}"
                }
                routes.append(route_obj)
                print(f"✅ Added route: {route_obj['route_name']}")
        
        print(f"📊 Final result: {len(routes)} valid routes to return")
        
        return jsonify({
            'success': True,
            'routes': routes,
            'total_routes': len(routes)
        })
        
    except Exception as e:
        print(f"❌ AI Routes API error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Failed to get AI routes: {str(e)}',
            'routes': []
        })

@app.route('/api/init_ai_competition', methods=['POST'])
def api_init_ai_competition():
    """Manually initialize AI competition system"""
    try:
        print("🚀 Manually initializing AI competition...")
        
        # Initialize AI airlines
        ai_competition.initialize_ai_airlines(8)
        print("✅ AI airlines initialized")
        
        # Simulate decisions to create routes
        ai_competition.simulate_ai_decisions()
        print("✅ AI decisions simulated")
        
        # Check results
        with sqlite3.connect(db_path) as conn:
            cursor = conn.execute("SELECT COUNT(*) FROM ai_airlines")
            airline_count = cursor.fetchone()[0]
            
            cursor = conn.execute("SELECT COUNT(*) FROM ai_routes")
            route_count = cursor.fetchone()[0]
        
        return jsonify({
            'success': True,
            'message': f'AI competition initialized: {airline_count} airlines, {route_count} routes',
            'airline_count': airline_count,
            'route_count': route_count
        })
        
    except Exception as e:
        print(f"❌ Error initializing AI competition: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': f'Failed to initialize AI competition: {str(e)}'
        })

@app.route('/api/debug_airports', methods=['GET'])
def api_debug_airports():
    """Debug endpoint to check available airports"""
    try:
        airport_codes = list(AIRPORTS.keys())
        return jsonify({
            'success': True,
            'total_airports': len(airport_codes),
            'airport_codes': sorted(airport_codes),
            'sample_airports': {code: AIRPORTS[code] for code in sorted(airport_codes)[:5]}
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': str(e)
        })

@app.route('/api/test_simple', methods=['GET'])
def api_test_simple():
    """Simple test endpoint"""
    return jsonify({
        'success': True,
        'message': 'API is working',
        'timestamp': datetime.now().isoformat()
    })

@app.route('/api/reset_game', methods=['POST'])
def reset_game():
    """Reset the entire game to initial state by deleting and recreating the database"""
    global db_path, route_economics, aircraft_marketplace, ai_competition, AIRPORTS, is_resetting, enhanced_aircraft_manager
    
    try:
        print("🔄 Resetting game database...")
        
        # Set reset flag to prevent background thread database access
        is_resetting = True
        
        import os
        import subprocess
        import sys
        import time
        
        # Get the project root directory
        project_dir = os.path.dirname(os.path.abspath(__file__))
        
        # Database files to remove
        db_files = ['userdata.db', 'config.ini']
        
        # Remove existing database files
        for db_file in db_files:
            file_path = os.path.join(project_dir, db_file)
            if os.path.exists(file_path):
                try:
                    os.remove(file_path)
                    print(f"🗑️ Removed {db_file}")
                except OSError as e:
                    print(f"⚠️ Could not remove {db_file}: {e}")
        
        # Wait a moment for file system to update
        time.sleep(0.5)
        
        # Run the initial setup script to recreate everything
        setup_script = os.path.join(project_dir, 'scripts', 'initial_setup.py')
        
        if os.path.exists(setup_script):
            # Execute the setup script
            result = subprocess.run([sys.executable, setup_script], 
                                  capture_output=True, text=True, cwd=project_dir)
            
            if result.returncode == 0:
                print("✅ Database reset successfully")
                
                # IMPORTANT: Apply enhanced aircraft schema after initial setup
                enhanced_schema_script = os.path.join(project_dir, 'scripts', 'enhanced_aircraft_schema.py')
                if os.path.exists(enhanced_schema_script):
                    print("🔧 Applying enhanced aircraft schema...")
                    result_enhanced = subprocess.run([sys.executable, enhanced_schema_script, db_path], 
                                                   capture_output=True, text=True, cwd=project_dir)
                    
                    if result_enhanced.returncode == 0:
                        print("✅ Enhanced aircraft schema applied successfully")
                    else:
                        print(f"⚠️ Enhanced schema failed: {result_enhanced.stderr}")
                else:
                    print("⚠️ Enhanced aircraft schema script not found")
                
                # IMPORTANT: Populate routes and airports after schema
                populate_script = os.path.join(project_dir, 'scripts', 'populate_routes_and_airports.py')
                if os.path.exists(populate_script):
                    print("🌍 Populating routes and airports...")
                    # Use uv run to ensure proper environment
                    result_populate = subprocess.run(['uv', 'run', 'python', populate_script], 
                                                   capture_output=True, text=True, cwd=project_dir)
                    
                    if result_populate.returncode == 0:
                        print("✅ Routes and airports populated successfully")
                        print(f"📊 Populate output: {result_populate.stdout}")
                        
                        # IMPORTANT: Regenerate airport values with full airport list
                        try:
                            from scripts.enhanced_aircraft_schema import regenerate_airport_values
                            print("🔄 Regenerating airport values with full airport list...")
                            if regenerate_airport_values(db_path):
                                print("✅ Airport values regenerated successfully")
                            else:
                                print("⚠️ Airport values regeneration failed")
                        except Exception as e:
                            print(f"⚠️ Could not regenerate airport values: {e}")
                        
                    else:
                        print(f"⚠️ Populate failed: {result_populate.stderr}")
                        print(f"📊 Populate stdout: {result_populate.stdout}")
                else:
                    print("⚠️ Populate routes script not found")
                
                # IMPORTANT: Reinitialize global objects with new database
                db_path = initialize_database_if_needed()
                route_economics = RouteEconomics(db_path)
                aircraft_marketplace = AircraftMarketplace(db_path)
                ai_competition = AICompetitionManager(db_path)
                enhanced_aircraft_manager = EnhancedAircraftManager(db_path)
                AIRPORTS = load_airports()
                print("🔄 Global objects refreshed with new database")
                
                # Clear reset flag to resume normal operations
                is_resetting = False
                
                # Trigger a global refresh of all connected clients
                socketio.emit('game_reset', {
                    'message': 'Game has been reset to initial state',
                    'reload_required': True
                })
                
                return jsonify({
                    'success': True,
                    'message': 'Game has been reset to initial state',
                    'output': result.stdout
                })
            else:
                print(f"❌ Setup script failed: {result.stderr}")
                is_resetting = False  # Clear flag on error
                return jsonify({
                    'success': False,
                    'message': f'Failed to reset database: {result.stderr}'
                }), 500
        else:
            print(f"❌ Setup script not found at: {setup_script}")
            is_resetting = False  # Clear flag on error
            return jsonify({
                'success': False,
                'message': 'Setup script not found'
            }), 500
            
    except Exception as e:
        print(f"❌ Reset game error: {e}")
        is_resetting = False  # Clear flag on error
        return jsonify({
            'success': False,
            'message': f'Failed to reset game: {str(e)}'
        }), 500

# =============================================================================
# ENHANCED AIRCRAFT MANAGEMENT API ENDPOINTS
# =============================================================================

@app.route('/api/player_profile')
def api_player_profile():
    """Get player profile including base airport"""
    try:
        profile = enhanced_aircraft_manager.get_player_profile()
        if profile:
            return jsonify({
                'success': True,
                'profile': {
                    'airline_name': profile.airline_name,
                    'base_airport': profile.base_airport,
                    'base_airport_cost': profile.base_airport_cost,
                    'cash_balance': profile.cash_balance,
                    'total_aircraft': profile.total_aircraft,
                    'total_routes': profile.total_routes,
                    'reputation_score': profile.reputation_score
                }
            })
        else:
            return jsonify({'success': False, 'message': 'Player profile not found'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/base_airports')
def api_base_airports():
    """Get available base airports and their costs"""
    try:
        airports = enhanced_aircraft_manager.get_base_airport_costs()
        return jsonify({'success': True, 'airports': airports})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/change_base_airport', methods=['POST'])
def api_change_base_airport():
    """Change player's base airport"""
    try:
        data = request.get_json()
        new_airport = data.get('airport_code')
        monthly_cost = data.get('monthly_cost')
        
        if not new_airport or monthly_cost is None:
            return jsonify({'success': False, 'message': 'Airport code and cost required'})
        
        try:
            monthly_cost = float(monthly_cost)
        except (ValueError, TypeError):
            return jsonify({'success': False, 'message': 'Invalid monthly_cost format'})
        
        # Call the enhanced aircraft manager to update base airport
        success = enhanced_aircraft_manager.update_base_airport(new_airport, monthly_cost)
        
        if success:
            return jsonify({
                'success': True,
                'message': f'Base airport changed to {new_airport}'
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to change base airport'
            })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/sync_owned_aircraft', methods=['POST'])
def api_sync_owned_aircraft():
    """Sync owned_aircraft to enhanced aircraft table"""
    try:
        # Re-run the migration to sync any new aircraft
        from scripts.enhanced_aircraft_schema import migrate_existing_data
        migrate_existing_data(db_path)
        
        return jsonify({
            'success': True,
            'message': 'Aircraft synchronized successfully'
        })
    except Exception as e:
        print(f"Error syncing aircraft: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/enhanced_aircraft')
def api_enhanced_aircraft():
    """Get all aircraft with enhanced data"""
    try:
        aircraft_list = enhanced_aircraft_manager.get_all_aircraft()
        aircraft_data = []
        
        for aircraft in aircraft_list:
            aircraft_data.append({
                'id': aircraft.id,
                'registration': aircraft.registration,
                'model': aircraft.model,
                'manufacturer': aircraft.manufacturer,
                'state': aircraft.state,
                'current_airport': aircraft.current_airport,
                'fuel_gallons': aircraft.fuel_gallons,
                'fuel_capacity': aircraft.fuel_capacity,
                'fuel_percent': round((aircraft.fuel_gallons / aircraft.fuel_capacity) * 100, 1),
                'condition_percent': aircraft.condition_percent,
                'current_passengers': aircraft.current_passengers,
                'passenger_capacity': aircraft.passenger_capacity,
                'current_value': aircraft.current_value,
                'financing_type': aircraft.financing_type,
                'monthly_payment': aircraft.monthly_payment,
                'current_flight_id': aircraft.current_flight_id
            })
        
        return jsonify({'success': True, 'aircraft': aircraft_data})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/aircraft_at_airport/<airport_code>')
def api_aircraft_at_airport(airport_code):
    """Get aircraft at specific airport"""
    try:
        aircraft_list = enhanced_aircraft_manager.get_aircraft_at_airport(airport_code)
        aircraft_data = []
        
        for aircraft in aircraft_list:
            aircraft_data.append({
                'id': aircraft.id,
                'registration': aircraft.registration,
                'model': aircraft.model,
                'state': aircraft.state,
                'fuel_percent': round((aircraft.fuel_gallons / aircraft.fuel_capacity) * 100, 1),
                'condition_percent': aircraft.condition_percent,
                'passenger_capacity': aircraft.passenger_capacity
            })
        
        return jsonify({'success': True, 'aircraft': aircraft_data})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/create_flight', methods=['POST'])
def api_create_flight():
    """Create a new flight"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        origin = data.get('origin')
        destination = data.get('destination')
        passengers = data.get('passengers', 0)
        ticket_price = data.get('ticket_price', 200.0)
        
        if not all([aircraft_id, origin, destination]):
            return jsonify({
                'success': False,
                'message': 'Aircraft ID, origin, and destination are required'
            })
        
        flight_id = enhanced_aircraft_manager.create_flight(
            aircraft_id, origin, destination, passengers, ticket_price
        )
        
        if flight_id:
            return jsonify({
                'success': True,
                'flight_id': flight_id,
                'message': 'Flight created successfully'
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to create flight (check aircraft state, range, fuel)'
            })
    except Exception as e:
        print(f"Create flight API error: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/start_flight', methods=['POST'])
def api_start_flight():
    """Start a scheduled flight"""
    try:
        data = request.get_json()
        flight_id = data.get('flight_id')
        
        if not flight_id:
            return jsonify({'success': False, 'message': 'Flight ID required'})
        
        success = enhanced_aircraft_manager.start_flight(flight_id)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Flight started successfully'
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to start flight'
            })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/cancel_flight', methods=['POST'])
def api_cancel_flight():
    """Cancel a flight"""
    try:
        data = request.get_json()
        flight_id = data.get('flight_id')
        
        if not flight_id:
            return jsonify({'success': False, 'message': 'Flight ID required'})
        
        success = enhanced_aircraft_manager.cancel_flight(flight_id)
        
        if success:
            return jsonify({
                'success': True,
                'message': 'Flight cancelled - aircraft returning to origin'
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to cancel flight'
            })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/refuel_aircraft', methods=['POST'])
def api_refuel_aircraft():
    """Refuel aircraft"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        fuel_amount = data.get('fuel_amount', 0)
        
        if not aircraft_id or fuel_amount <= 0:
            return jsonify({
                'success': False,
                'message': 'Aircraft ID and positive fuel amount required'
            })
        
        success = enhanced_aircraft_manager.refuel_aircraft(aircraft_id, fuel_amount)
        
        if success:
            return jsonify({
                'success': True,
                'message': f'Aircraft refueled with {fuel_amount} gallons'
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to refuel aircraft'
            })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/repair_aircraft', methods=['POST'])
def api_repair_aircraft():
    """Repair aircraft condition"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        target_condition = data.get('target_condition', 100.0)
        
        if not aircraft_id:
            return jsonify({
                'success': False,
                'message': 'Aircraft ID required'
            })
        
        if target_condition < 0 or target_condition > 100:
            return jsonify({
                'success': False,
                'message': 'Target condition must be between 0 and 100'
            })
        
        success, message, cost = enhanced_aircraft_manager.repair_aircraft(aircraft_id, target_condition)
        
        return jsonify({
            'success': success,
            'message': message,
            'repair_cost': cost
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/purchase_aircraft', methods=['POST'])
def api_purchase_aircraft_by_model():
    """Purchase aircraft directly by model (for new market)"""
    try:
        data = request.get_json()
        print(f"🛒 New market purchase request: {data}")
        
        model = data.get('model')
        financing_type = data.get('financing_type', 'cash')
        down_payment = data.get('down_payment', 0)
        
        if not model:
            return jsonify({
                'success': False,
                'message': 'Aircraft model is required'
            })
        
        # Get aircraft specifications
        from modules.aircraft_marketplace import AircraftDatabase
        aircraft_db = AircraftDatabase()
        spec = aircraft_db.get_spec(model)
        
        if not spec:
            return jsonify({
                'success': False,
                'message': f'Aircraft model {model} not found'
            })
        
        # Check if player has enough money
        try:
            import sqlite3
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            cursor.execute("SELECT cash_balance FROM player_profile WHERE id = 1")
            balance_row = cursor.fetchone()
            current_balance = balance_row[0] if balance_row else 0
            conn.close()
            
            if current_balance < down_payment:
                return jsonify({
                    'success': False,
                    'message': f'Insufficient funds. Need ${down_payment:,.2f}, have ${current_balance:,.2f}'
                })
            
        except Exception as e:
            return jsonify({
                'success': False,
                'message': f'Error checking balance: {str(e)}'
            })
        
        # Create aircraft directly in enhanced system
        try:
            import uuid
            aircraft_id = f"{model}_{uuid.uuid4().hex[:8]}"
            
            # Get player's base airport
            player_profile = enhanced_aircraft_manager.get_player_profile()
            base_airport = player_profile.base_airport if player_profile else "KJFK"
            
            # Add aircraft to enhanced aircraft management system
            conn = sqlite3.connect(db_path)
            cursor = conn.cursor()
            
            # Insert new aircraft
            cursor.execute('''
                INSERT INTO aircraft (
                    id, registration, model, manufacturer, category,
                    passenger_capacity, cargo_capacity, max_range, cruise_speed,
                    fuel_capacity, fuel_burn_per_hour, mtow, runway_length_required, crew_required,
                    purchase_price, current_value, financing_type, monthly_payment, remaining_payments,
                    condition_percent, age_years, total_flight_hours, cycles,
                    last_maintenance, maintenance_due_hours, annual_maintenance_cost,
                    state, current_airport, fuel_gallons, current_passengers,
                    purchased_date, last_updated
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                aircraft_id,
                f"N{aircraft_id[-4:]}",  # Registration
                spec.model,
                spec.manufacturer,
                spec.category.value,
                spec.passenger_capacity,
                spec.cargo_capacity,
                spec.max_range,
                spec.cruise_speed,
                spec.fuel_capacity,
                spec.fuel_burn_per_hour,
                spec.mtow,
                spec.runway_length_required,
                spec.crew_required,
                down_payment,  # Purchase price
                down_payment,  # Current value
                financing_type,
                0,  # Monthly payment
                0,  # Remaining payments
                100.0,  # Perfect condition
                0.0,  # New aircraft
                0,  # No flight hours
                0,  # No cycles
                datetime.now().isoformat(),  # Last maintenance
                1000,  # Maintenance due hours
                down_payment * 0.02,  # 2% annual maintenance
                "parked",  # State
                base_airport,  # Current airport
                spec.fuel_capacity * 0.8,  # 80% fuel
                0,  # No passengers
                datetime.now().isoformat(),  # Purchased date
                datetime.now().isoformat()   # Last updated
            ))
            
            # Deduct money from player
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance - ?, total_aircraft = total_aircraft + 1
                WHERE id = 1
            ''', (down_payment,))
            
            conn.commit()
            conn.close()
            
            print(f"✅ Successfully created aircraft {aircraft_id} at {base_airport}")
            
            return jsonify({
                'success': True,
                'message': f'Successfully purchased {spec.manufacturer} {model}',
                'aircraft_id': aircraft_id,
                'model': model,
                'cost': down_payment
            })
            
        except Exception as e:
            print(f"❌ Error creating aircraft: {e}")
            return jsonify({
                'success': False,
                'message': f'Error creating aircraft: {str(e)}'
            })
        
    except Exception as e:
        print(f"❌ Purchase error: {e}")
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/aircraft_selling_price/<aircraft_id>/<airport_code>')
def api_aircraft_selling_price(aircraft_id, airport_code):
    """Get aircraft selling price at specific airport"""
    try:
        price = enhanced_aircraft_manager.get_aircraft_selling_price(aircraft_id, airport_code)
        return jsonify({
            'success': True,
            'selling_price': price,
            'airport_code': airport_code
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/enhanced_sell_aircraft', methods=['POST'])
def api_enhanced_sell_aircraft():
    """Sell aircraft at current location"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        
        if not aircraft_id:
            return jsonify({'success': False, 'message': 'Aircraft ID required'})
        
        # Get selling price first
        aircraft = enhanced_aircraft_manager.get_aircraft_by_id(aircraft_id)
        if not aircraft:
            return jsonify({'success': False, 'message': 'Aircraft not found'})
        
        selling_price = enhanced_aircraft_manager.get_aircraft_selling_price(
            aircraft_id, aircraft.current_airport
        )
        
        success = enhanced_aircraft_manager.sell_aircraft(aircraft_id)
        
        if success:
            return jsonify({
                'success': True,
                'message': f'Aircraft sold for ${selling_price:,.0f}',
                'selling_price': selling_price
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to sell aircraft (must be parked)'
            })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/active_flights')
def api_active_flights():
    """Get all active flights"""
    try:
        flights = enhanced_aircraft_manager.get_active_flights()
        flight_data = []
        
        for flight in flights:
            flight_data.append({
                'id': flight.id,
                'aircraft_id': flight.aircraft_id,
                'flight_number': flight.flight_number,
                'origin': flight.origin_airport,
                'destination': flight.destination_airport,
                'progress_percent': flight.progress_percent,
                'current_latitude': flight.current_latitude,
                'current_longitude': flight.current_longitude,
                'passengers': flight.passengers_boarded,
                'estimated_arrival': flight.estimated_arrival
            })
        
        return jsonify({'success': True, 'flights': flight_data})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/fleet_summary')
def api_fleet_summary():
    """Get fleet summary statistics"""
    try:
        summary = enhanced_aircraft_manager.get_fleet_summary()
        return jsonify({'success': True, 'summary': summary})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/parked_aircraft_with_routes')
def api_parked_aircraft_with_routes():
    """Get all parked aircraft that have remembered routes"""
    try:
        aircraft = enhanced_aircraft_manager.get_parked_aircraft_with_route_memory()
        return jsonify({'success': True, 'aircraft': aircraft})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/start_all_parked_flights', methods=['POST'])
def api_start_all_parked_flights():
    """Start flights for all parked aircraft with route memory"""
    try:
        result = enhanced_aircraft_manager.start_all_parked_flights()
        return jsonify(result)
    except Exception as e:
        return jsonify({
            'success': False, 
            'message': f'Error starting bulk flights: {str(e)}',
            'flights_created': 0,
            'flights_started': 0,
            'errors': [str(e)]
        }), 500

@app.route('/api/toggle_route_memory', methods=['POST'])
def api_toggle_route_memory():
    """Enable or disable route memory for an aircraft"""
    try:
        data = request.get_json()
        aircraft_id = data.get('aircraft_id')
        enabled = data.get('enabled', True)
        
        if not aircraft_id:
            return jsonify({'success': False, 'message': 'Aircraft ID required'})
        
        if enabled:
            success = enhanced_aircraft_manager.enable_route_memory(aircraft_id)
        else:
            success = enhanced_aircraft_manager.disable_route_memory(aircraft_id)
        
        return jsonify({
            'success': success,
            'message': f'Route memory {"enabled" if enabled else "disabled"} for aircraft'
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/fix_aircraft_values', methods=['POST'])
def api_fix_aircraft_values():
    """Manually fix corrupted aircraft values and apply enhanced schema"""
    try:
        from scripts.enhanced_aircraft_schema import create_enhanced_aircraft_schema, migrate_existing_data
        
        print("🔧 Manually applying enhanced aircraft schema...")
        
        # Apply schema (this will create airport values)
        if create_enhanced_aircraft_schema(db_path):
            # Run migration (this will fix corrupted values)
            migrate_existing_data(db_path)
            
            # Verify results
            import sqlite3
            with sqlite3.connect(db_path) as conn:
                cursor = conn.cursor()
                cursor.execute('SELECT COUNT(*) FROM airport_aircraft_values')
                airport_count = cursor.fetchone()[0]
                
                cursor.execute('SELECT COUNT(*) FROM owned_aircraft WHERE current_value > 1000000')
                fixed_aircraft = cursor.fetchone()[0]
                
            return jsonify({
                'success': True,
                'message': f'Enhanced schema applied successfully',
                'airport_values_created': airport_count,
                'aircraft_with_proper_values': fixed_aircraft
            })
        else:
            return jsonify({
                'success': False,
                'message': 'Failed to apply enhanced schema'
            })
            
    except Exception as e:
        print(f"Error applying enhanced schema: {e}")
        import traceback
        traceback.print_exc()
        return jsonify({
            'success': False,
            'message': str(e)
        }), 500

@app.route('/api/aircraft_spec/<aircraft_id>')
def api_aircraft_spec(aircraft_id):
    """Get aircraft specifications for dynamic pricing and capacity"""
    try:
        aircraft = enhanced_aircraft_manager.get_aircraft_by_id(aircraft_id)
        if not aircraft:
            return jsonify({'success': False, 'message': 'Aircraft not found'})
        
        return jsonify({
            'success': True,
            'aircraft': {
                'id': aircraft.id,
                'model': aircraft.model,
                'passenger_capacity': aircraft.passenger_capacity,
                'max_range': aircraft.max_range,
                'current_airport': aircraft.current_airport
            }
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

@app.route('/api/flight_distance/<origin>/<destination>')
def api_flight_distance(origin, destination):
    """Calculate flight distance and price cap"""
    try:
        distance_nm = enhanced_aircraft_manager._calculate_distance(origin, destination)
        price_cap = enhanced_aircraft_manager.get_flexible_ticket_price_cap(distance_nm)
        
        return jsonify({
            'success': True,
            'distance_nm': distance_nm,
            'price_cap': price_cap,
            'flight_type': 'short' if distance_nm < 1000 else 'long'
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)})

# ======================== BANKING SYSTEM API ENDPOINTS ========================

@app.route('/api/banking/summary')
def api_banking_summary():
    """Get banking system summary"""
    try:
        summary = banking_system.get_bank_summary()
        return jsonify({'success': True, 'data': summary})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/create_account', methods=['POST'])
def api_create_bank_account():
    """Create a new bank account"""
    try:
        data = request.get_json()
        account_type = data.get('account_type', 'savings')
        initial_deposit = data.get('initial_deposit', 0.0)
        
        account_id = banking_system.create_bank_account(account_type, initial_deposit)
        
        return jsonify({
            'success': True,
            'account_id': account_id,
            'message': f'{account_type.title()} account created successfully'
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/deposit', methods=['POST'])
def api_bank_deposit():
    """Deposit money into bank account"""
    try:
        data = request.get_json()
        account_id = data.get('account_id')
        amount = data.get('amount', 0.0)
        description = data.get('description', '')
        
        if not account_id or amount <= 0:
            return jsonify({'success': False, 'message': 'Valid account ID and positive amount required'})
        
        # Check if player has enough money
        player_balance = get_player_balance()
        if player_balance < amount:
            return jsonify({'success': False, 'message': f'Insufficient funds. Available: ${player_balance:,.2f}'})
        
        # Deduct from player balance
        update_player_balance(-amount)
        
        success = banking_system.deposit_money(account_id, amount, description)
        
        if success:
            return jsonify({
                'success': True,
                'message': f'Deposited ${amount:,.2f} successfully'
            })
        else:
            # Refund if deposit failed
            update_player_balance(amount)
            return jsonify({'success': False, 'message': 'Deposit failed'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/withdraw', methods=['POST'])
def api_bank_withdraw():
    """Withdraw money from bank account"""
    try:
        data = request.get_json()
        account_id = data.get('account_id')
        amount = data.get('amount', 0.0)
        description = data.get('description', '')
        
        if not account_id or amount <= 0:
            return jsonify({'success': False, 'message': 'Valid account ID and positive amount required'})
        
        success = banking_system.withdraw_money(account_id, amount, description)
        
        if success:
            # Add to player balance
            update_player_balance(amount)
            return jsonify({
                'success': True,
                'message': f'Withdrew ${amount:,.2f} successfully'
            })
        else:
            return jsonify({'success': False, 'message': 'Withdrawal failed - insufficient funds or invalid account'})
            
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/apply_loan', methods=['POST'])
def api_apply_loan():
    """Apply for a loan"""
    try:
        # Ensure banking system is initialized
        global banking_system
        if not hasattr(banking_system, 'db_path'):
            banking_system = BankingSystem(config_manager.get_database_path('userdata'))
            
        data = request.get_json()
        amount = data.get('amount', 0.0)
        term_months = data.get('term_months', 60)
        collateral_type = data.get('collateral_type')
        collateral_value = data.get('collateral_value')
        
        if amount <= 0:
            return jsonify({'success': False, 'message': 'Loan amount must be positive'})
        
        success, message, loan_id = banking_system.apply_for_loan(
            amount, term_months, collateral_type, collateral_value
        )
        
        return jsonify({
            'success': success,
            'message': message,
            'loan_id': loan_id
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/pay_loan', methods=['POST'])
def api_pay_loan():
    """Make a loan payment"""
    try:
        data = request.get_json()
        loan_id = data.get('loan_id')
        payment_amount = data.get('payment_amount')
        
        if not loan_id:
            return jsonify({'success': False, 'message': 'Loan ID required'})
        
        success, message = banking_system.make_loan_payment(loan_id, payment_amount)
        
        return jsonify({
            'success': success,
            'message': message
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/accounts')
def api_get_bank_accounts():
    """Get all bank accounts"""
    try:
        accounts = banking_system.get_all_accounts()
        return jsonify({
            'success': True,
            'accounts': [
                {
                    'id': acc.id,
                    'type': acc.account_type,
                    'balance': acc.balance,
                    'interest_rate': acc.interest_rate,
                    'created_date': acc.created_date
                }
                for acc in accounts
            ]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/loans')
def api_get_loans():
    """Get all loans"""
    try:
        loans = banking_system.get_all_loans()
        return jsonify({
            'success': True,
            'loans': [
                {
                    'id': loan.id,
                    'principal_amount': loan.principal_amount,
                    'remaining_balance': loan.remaining_balance,
                    'interest_rate': loan.interest_rate,
                    'monthly_payment': loan.monthly_payment,
                    'status': loan.status,
                    'start_date': loan.start_date,
                    'end_date': loan.end_date
                }
                for loan in loans
            ]
        })
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/apply_hourly_growth', methods=['POST'])
def api_apply_hourly_growth():
    """Apply hourly loan growth: each loan increases by 1000-2000M per hour"""
    try:
        growth_summary = banking_system.apply_hourly_loan_growth()
        
        message = f"Applied hourly growth to {growth_summary['loans_updated']} loans. Total growth: ${growth_summary['total_growth']/1_000_000:.0f}M"
        
        # Check for bankruptcy
        if growth_summary.get('bankruptcy_triggered', False):
            message += f" ⚠️ {growth_summary['bankruptcy_message']}"
        
        return jsonify({
            'success': True,
            'message': message,
            'data': growth_summary
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/check_bankruptcy')
def api_check_bankruptcy():
    """Check if player is bankrupt"""
    try:
        is_bankrupt, message = banking_system.check_bankruptcy()
        
        return jsonify({
            'success': True,
            'bankrupt': is_bankrupt,
            'message': message
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/banking/declare_bankruptcy', methods=['POST'])
def api_declare_bankruptcy():
    """Declare bankruptcy and reset game"""
    try:
        success, message = banking_system.declare_bankruptcy()
        
        return jsonify({
            'success': success,
            'message': message
        })
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

if __name__ == '__main__':
    # Start background thread for aircraft updates
    update_thread = threading.Thread(target=broadcast_aircraft_updates, daemon=True)
    update_thread.start()
    
    print("🚀 Starting Flask app with Socket.IO...")
    print("✈️ Aircraft will update in real-time via WebSocket!")
    print("🗺️ No more page refreshes - smooth map updates!")
    
    # Run the app
    socketio.run(app, host='0.0.0.0', port=9999, debug=True, allow_unsafe_werkzeug=True)