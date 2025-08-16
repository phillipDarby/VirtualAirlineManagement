#!/usr/bin/env python3
"""
Enhanced Aircraft Management Module
Handles manual flight control, base airport management, and detailed aircraft state tracking.
"""

import sqlite3
import json
import uuid
import math
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from enum import Enum
from dataclasses import dataclass, asdict

class AircraftState(Enum):
    """Aircraft operational states"""
    PARKED = "parked"
    FLYING = "flying"
    REFUELING = "refueling"
    MAINTENANCE = "maintenance"
    RETURNING = "returning"

class FlightStatus(Enum):
    """Flight status tracking"""
    SCHEDULED = "scheduled"
    ACTIVE = "active"
    CANCELLED = "cancelled"
    COMPLETED = "completed"
    EMERGENCY = "emergency"

@dataclass
class Aircraft:
    """Enhanced aircraft data structure"""
    id: str
    registration: str
    model: str
    manufacturer: str
    category: str
    
    # Specifications
    passenger_capacity: int
    cargo_capacity: float
    max_range: int
    cruise_speed: int
    fuel_capacity: float
    fuel_burn_per_hour: float
    mtow: float
    runway_length_required: int
    crew_required: int
    
    # Financial
    purchase_price: float
    current_value: float
    financing_type: str
    monthly_payment: float
    remaining_payments: int
    
    # Condition
    condition_percent: float
    age_years: float
    total_flight_hours: int
    cycles: int
    last_maintenance: str
    maintenance_due_hours: int
    annual_maintenance_cost: float
    
    # Current state
    state: str  # Store as string, convert to enum when needed
    current_airport: str
    fuel_gallons: float
    current_passengers: int
    
    # Metadata
    purchased_date: str
    last_updated: str
    current_flight_id: Optional[str] = None
    
    # Route memory system
    last_origin_airport: Optional[str] = None
    last_destination_airport: Optional[str] = None
    last_passengers: Optional[int] = None
    last_ticket_price: Optional[float] = None
    last_flight_date: Optional[str] = None
    route_memory_enabled: Optional[int] = None

@dataclass
class Flight:
    """Flight data structure"""
    id: str
    aircraft_id: str
    flight_number: str
    origin_airport: str
    destination_airport: str
    distance_nm: int
    planned_duration_hours: float
    status: str  # Store as string, convert to enum when needed
    passengers_boarded: int
    cargo_loaded: float
    fuel_required: float
    
    # Timing
    scheduled_departure: str
    actual_departure: Optional[str]
    estimated_arrival: str
    actual_arrival: Optional[str]
    
    # Progress
    progress_percent: float
    current_latitude: Optional[float]
    current_longitude: Optional[float]
    
    # Economics
    ticket_price: float
    total_revenue: float
    fuel_cost: float
    crew_cost: float
    airport_fees: float
    profit_loss: float
    
    created_date: str
    last_updated: str

@dataclass
class PlayerProfile:
    """Player profile and base airport info"""
    id: int
    airline_name: str
    base_airport: str
    base_airport_cost: float
    base_airport_changed_date: Optional[str]
    cash_balance: float
    total_aircraft: int
    total_routes: int
    reputation_score: float
    created_date: str
    last_login: Optional[str]

class EnhancedAircraftManager:
    """Enhanced aircraft management system"""
    
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.current_flights: Dict[str, Flight] = {}
        self.flight_update_interval = 30  # seconds
        
        # Import employee system for pilot checking
        try:
            from modules.employee_system import EmployeeSystem
            self.employee_system = EmployeeSystem(db_path)
        except ImportError:
            print("Warning: Employee system not available - pilot requirements disabled")
            self.employee_system = None
        
    def _get_connection(self) -> sqlite3.Connection:
        """Get database connection with timeout"""
        conn = sqlite3.connect(self.db_path, timeout=10.0)  # 10 second timeout
        conn.row_factory = sqlite3.Row
        return conn
    
    def _check_pilot_availability(self, aircraft_model: str) -> tuple[bool, str]:
        """Check if pilots are available for this aircraft type"""
        if not self.employee_system:
            return True, "Pilot requirement system disabled"
        
        try:
            # Get all pilots
            from modules.employee_system import EmployeeRole
            pilots = self.employee_system.get_employees_by_role(EmployeeRole.PILOT)
            copilots = self.employee_system.get_employees_by_role(EmployeeRole.COPILOT)
            
            # Check if we have any available pilots
            available_pilots = [p for p in pilots if p.status.value == 'available']
            available_copilots = [p for p in copilots if p.status.value == 'available']
            
            total_available = len(available_pilots) + len(available_copilots)
            
            if total_available == 0:
                return False, "No pilots available - hire pilots before creating flights"
            elif len(available_pilots) == 0:
                return False, "No captains available - need at least one pilot (not just co-pilots)"
            
            # Check if we have pilots certified for this aircraft type
            aircraft_family = self._get_aircraft_family(aircraft_model)
            certified_pilots = []
            
            for pilot in available_pilots:
                if aircraft_family.lower() in [cert.lower() for cert in pilot.aircraft_certifications]:
                    certified_pilots.append(pilot)
            
            if not certified_pilots:
                return False, f"No pilots certified for {aircraft_family} aircraft - hire {aircraft_family}-certified pilots"
            
            return True, f"Pilot available: {certified_pilots[0].name} certified for {aircraft_family}"
            
        except Exception as e:
            print(f"Error checking pilot availability: {e}")
            return True, "Pilot check failed - allowing flight"
    
    def _get_aircraft_family(self, model: str) -> str:
        """Get aircraft family for pilot certification matching"""
        families = {
            # Airbus Families
            'A220-100': 'A220', 'A220-300': 'A220',
            'A319': 'A320', 'A320': 'A320', 'A321': 'A320', 'A321neo': 'A320', 'A321XLR': 'A320',
            'A330-200': 'A330', 'A330-300': 'A330', 'A330-900neo': 'A330',
            'A340-200': 'A340', 'A340-300': 'A340', 'A340-500': 'A340', 'A340-600': 'A340',
            'A350-900': 'A350', 'A350-1000': 'A350',
            'A380': 'A380',
            'A390': 'A390',
            
            # Boeing Families  
            'B737-700': 'B737', 'B737-800': 'B737', 'B737-900': 'B737',
            'B737 MAX 7': 'B737MAX', 'B737 MAX 8': 'B737MAX', 'B737 MAX 9': 'B737MAX', 'B737 MAX 10': 'B737MAX',
            'B747-400': 'B747', 'B747-8': 'B747',
            'B767-200': 'B767', 'B767-300': 'B767',
            'B777-200': 'B777', 'B777-200LR': 'B777', 'B777-300ER': 'B777', 'B777-8': 'B777',
            'B787-8': 'B787', 'B787-9': 'B787', 'B787-10': 'B787',
            
            # Regional
            'CRJ-200': 'CRJ', 'ERJ-145': 'ERJ', 'DHC-8-400': 'DHC8'
        }
        
        return families.get(model, model)
    
    def _assign_pilot_to_flight(self, flight_id: str, aircraft_model: str):
        """Assign an available pilot to a flight and mark them as working"""
        if not self.employee_system:
            return
        
        try:
            from modules.employee_system import EmployeeRole, EmployeeStatus
            pilots = self.employee_system.get_employees_by_role(EmployeeRole.PILOT)
            
            # Find available pilots certified for this aircraft
            aircraft_family = self._get_aircraft_family(aircraft_model)
            available_certified_pilots = []
            
            for pilot in pilots:
                if (pilot.status == EmployeeStatus.AVAILABLE and 
                    aircraft_family.lower() in [cert.lower() for cert in pilot.aircraft_certifications]):
                    available_certified_pilots.append(pilot)
            
            if available_certified_pilots:
                # Assign the first available pilot
                selected_pilot = available_certified_pilots[0]
                
                # Update pilot status to working
                conn = sqlite3.connect(self.db_path, timeout=10.0)
                cursor = conn.cursor()
                
                cursor.execute('''
                    UPDATE employees 
                    SET status = ? 
                    WHERE id = ?
                ''', ('working', selected_pilot.id))
                
                conn.commit()
                conn.close()
                
                print(f"👨‍✈️ Assigned pilot {selected_pilot.name} to flight {flight_id}")
                
        except Exception as e:
            print(f"Error assigning pilot to flight: {e}")
    
    def _release_pilot_from_flight(self, flight_id: str):
        """Release pilots from completed flight and mark them as available"""
        if not self.employee_system:
            return
        
        try:
            from modules.employee_system import EmployeeStatus
            
            # Find working pilots and mark them as available
            # (In a more complex system, we'd track which specific pilot was assigned)
            conn = sqlite3.connect(self.db_path, timeout=10.0)
            cursor = conn.cursor()
            
            cursor.execute('''
                UPDATE employees 
                SET status = ? 
                WHERE status = ? AND role IN ('pilot', 'copilot')
            ''', ('available', 'working'))
            
            rows_updated = cursor.rowcount
            conn.commit()
            conn.close()
            
            if rows_updated > 0:
                print(f"✅ Released {rows_updated} pilots from completed flight")
                
        except Exception as e:
            print(f"Error releasing pilot from flight: {e}")
    
    # Player Profile Management
    def get_player_profile(self) -> Optional[PlayerProfile]:
        """Get player profile information"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM player_profile WHERE id = 1")
            row = cursor.fetchone()
            
            if row:
                return PlayerProfile(**dict(row))
            return None
            
        finally:
            conn.close()
    
    def update_base_airport(self, new_airport: str, monthly_cost: float) -> bool:
        """Change player's base airport"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Update player profile with the provided cost
            cursor.execute('''
                UPDATE player_profile 
                SET base_airport = ?, 
                    base_airport_cost = ?, 
                    base_airport_changed_date = ?,
                    cash_balance = cash_balance - ?
                WHERE id = 1
            ''', (new_airport, monthly_cost, datetime.now().isoformat(), monthly_cost))
            
            conn.commit()
            return True
            
        except Exception as e:
            print(f"Error updating base airport: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    # Aircraft Management
    def get_aircraft_by_id(self, aircraft_id: str) -> Optional[Aircraft]:
        """Get aircraft by ID"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM aircraft WHERE id = ?", (aircraft_id,))
            row = cursor.fetchone()
            
            if row:
                return Aircraft(**dict(row))
            return None
            
        finally:
            conn.close()
    
    def get_all_aircraft(self) -> List[Aircraft]:
        """Get all player aircraft"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM aircraft ORDER BY registration")
            rows = cursor.fetchall()
            
            return [Aircraft(**dict(row)) for row in rows]
            
        finally:
            conn.close()
    
    def get_aircraft_at_airport(self, airport_code: str) -> List[Aircraft]:
        """Get all aircraft at specific airport"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM aircraft WHERE current_airport = ? ORDER BY registration", (airport_code,))
            rows = cursor.fetchall()
            
            return [Aircraft(**dict(row)) for row in rows]
            
        finally:
            conn.close()
    
    def update_aircraft_state(self, aircraft_id: str, new_state: AircraftState, location: Optional[str] = None) -> bool:
        """Update aircraft state and location"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            update_fields = ["state = ?", "last_updated = ?"]
            update_values = [new_state.value, datetime.now().isoformat()]
            
            if location:
                update_fields.append("current_airport = ?")
                update_values.append(location)
            
            update_values.append(aircraft_id)
            
            cursor.execute(f'''
                UPDATE aircraft 
                SET {', '.join(update_fields)}
                WHERE id = ?
            ''', update_values)
            
            conn.commit()
            return cursor.rowcount > 0
            
        except Exception as e:
            print(f"Error updating aircraft state: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def refuel_aircraft(self, aircraft_id: str, fuel_amount: float) -> bool:
        """Refuel aircraft - can be done at any time"""
        aircraft = self.get_aircraft_by_id(aircraft_id)
        if not aircraft:
            return False
        
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Calculate fuel cost (example: $6 per gallon)
            fuel_cost = fuel_amount * 6.0
            new_fuel = min(aircraft.fuel_gallons + fuel_amount, aircraft.fuel_capacity)
            
            cursor.execute('''
                UPDATE aircraft 
                SET fuel_gallons = ?, last_updated = ?
                WHERE id = ?
            ''', (new_fuel, datetime.now().isoformat(), aircraft_id))
            
            # Deduct cost from player balance
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance - ?
                WHERE id = 1
            ''', (fuel_cost,))
            
            conn.commit()
            return True
            
        except Exception as e:
            print(f"Error refueling aircraft: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def repair_aircraft(self, aircraft_id: str, target_condition: float = 100.0) -> tuple[bool, str, float]:
        """Repair aircraft condition - can be done at any time"""
        aircraft = self.get_aircraft_by_id(aircraft_id)
        if not aircraft:
            return False, "Aircraft not found", 0.0
        
        # Calculate how much repair is needed
        current_condition = aircraft.condition_percent
        if current_condition >= target_condition:
            return False, f"Aircraft condition is already {current_condition:.1f}%", 0.0
        
        # Calculate repair cost based on aircraft value and condition difference
        condition_to_repair = target_condition - current_condition
        base_repair_cost = aircraft.current_value * 0.01  # 1% of aircraft value per 1% condition
        repair_cost = (condition_to_repair / 100.0) * base_repair_cost
        
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Check if player has enough money
            cursor.execute("SELECT cash_balance FROM player_profile WHERE id = 1")
            balance_row = cursor.fetchone()
            if not balance_row or balance_row[0] < repair_cost:
                return False, f"Insufficient funds. Repair cost: ${repair_cost:,.2f}", repair_cost
            
            # Update aircraft condition
            cursor.execute('''
                UPDATE aircraft 
                SET condition_percent = ?, last_updated = ?, last_maintenance = ?
                WHERE id = ?
            ''', (target_condition, datetime.now().isoformat(), datetime.now().isoformat(), aircraft_id))
            
            # Deduct cost from player balance
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance - ?
                WHERE id = 1
            ''', (repair_cost,))
            
            conn.commit()
            return True, f"Aircraft repaired to {target_condition:.1f}% condition for ${repair_cost:,.2f}", repair_cost
            
        except Exception as e:
            print(f"Error repairing aircraft: {e}")
            conn.rollback()
            return False, f"Database error: {str(e)}", 0.0
        finally:
            conn.close()
    
    def get_aircraft_selling_price(self, aircraft_id: str, airport_code: str) -> float:
        """Calculate aircraft selling price at specific airport"""
        aircraft = self.get_aircraft_by_id(aircraft_id)
        if not aircraft:
            return 0.0
        
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Get airport value multiplier
            cursor.execute('''
                SELECT base_value_multiplier, demand_factor 
                FROM airport_aircraft_values 
                WHERE airport_code = ? AND aircraft_model = ?
            ''', (airport_code, aircraft.model))
            
            row = cursor.fetchone()
            if row:
                base_multiplier, demand_factor = row[0], row[1]
            else:
                base_multiplier, demand_factor = 1.0, 1.0
            
            # Calculate selling price
            base_value = aircraft.current_value
            condition_factor = aircraft.condition_percent / 100.0
            
            selling_price = base_value * base_multiplier * demand_factor * condition_factor
            
            return selling_price
            
        finally:
            conn.close()
    
    def sell_aircraft(self, aircraft_id: str) -> bool:
        """Sell aircraft at its current location"""
        aircraft = self.get_aircraft_by_id(aircraft_id)
        if not aircraft or aircraft.state != "parked":
            return False
        
        selling_price = self.get_aircraft_selling_price(aircraft_id, aircraft.current_airport)
        
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Add cash to player
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance + ?, total_aircraft = total_aircraft - 1
                WHERE id = 1
            ''', (selling_price,))
            
            # Record transaction
            cursor.execute('''
                INSERT INTO aircraft_transactions 
                (aircraft_id, transaction_type, amount, transaction_date, details)
                VALUES (?, 'sale', ?, ?, ?)
            ''', (aircraft_id, selling_price, datetime.now().isoformat(), 
                  f"Sold at {aircraft.current_airport}"))
            
            # Delete aircraft
            cursor.execute("DELETE FROM aircraft WHERE id = ?", (aircraft_id,))
            
            conn.commit()
            return True
            
        except Exception as e:
            print(f"Error selling aircraft: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    # Flight Management
    def create_flight_with_validation(self, aircraft_id: str, origin: str, destination: str, 
                     passengers: int = 0, ticket_price: float = 200.0) -> tuple[bool, str, Optional[str]]:
        """Create a new flight with detailed validation feedback"""
        aircraft = self.get_aircraft_by_id(aircraft_id)
        
        if not aircraft:
            return False, f"Aircraft {aircraft_id} not found", None
            
        if aircraft.state != "parked":
            return False, f"Aircraft is currently {aircraft.state}, must be parked to create flights", None
            
        if aircraft.current_airport != origin:
            return False, f"Aircraft is at {aircraft.current_airport}, not at origin {origin}", None
        
        # Check if aircraft already has an active or scheduled flight
        conn = self._get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "SELECT id, status, destination_airport FROM flights WHERE aircraft_id = ? AND status IN ('scheduled', 'active')",
                (aircraft_id,)
            )
            existing_flight = cursor.fetchone()
            if existing_flight:
                return False, f"Aircraft already has a {existing_flight[1]} flight to {existing_flight[2]}", None
        finally:
            conn.close()
        
        # Calculate flight parameters for validation
        distance_nm = self._calculate_distance(origin, destination)
        if distance_nm > aircraft.max_range:
            return False, f"Route distance ({distance_nm} nm) exceeds aircraft range ({aircraft.max_range} nm)", None
        
        duration_hours = 20.0 / 3600.0  # Fixed 20 seconds converted to hours
        fuel_required = duration_hours * aircraft.fuel_burn_per_hour
        
        if fuel_required > aircraft.fuel_gallons:
            return False, f"Insufficient fuel: need {fuel_required:.0f} gallons, have {aircraft.fuel_gallons:.0f}", None
        
        # Check pilot availability for this aircraft type
        pilot_available, pilot_message = self._check_pilot_availability(aircraft.model)
        if not pilot_available:
            return False, pilot_message, None
        
        # Create the flight using existing method
        flight_id = self.create_flight(aircraft_id, origin, destination, passengers, ticket_price)
        
        if flight_id:
            return True, "Flight created successfully", flight_id
        else:
            return False, "Database error during flight creation", None

    def create_flight(self, aircraft_id: str, origin: str, destination: str, 
                     passengers: int = 0, ticket_price: float = 200.0) -> Optional[str]:
        """Create a new flight (legacy method for backward compatibility)"""
        aircraft = self.get_aircraft_by_id(aircraft_id)
        print(f"DEBUG: Aircraft found: {aircraft is not None}")
        if aircraft:
            print(f"DEBUG: Aircraft state: {aircraft.state}, current_airport: {aircraft.current_airport}")
            print(f"DEBUG: Origin: {origin}, State check: {aircraft.state == 'parked'}, Location check: {aircraft.current_airport == origin}")
            
        if not aircraft or aircraft.state != "parked" or aircraft.current_airport != origin:
            print(f"DEBUG: Initial checks failed")
            return None
        
        # Check if aircraft already has an active or scheduled flight
        conn = self._get_connection()
        cursor = conn.cursor()
        try:
            cursor.execute(
                "SELECT id, status FROM flights WHERE aircraft_id = ? AND status IN ('scheduled', 'active')",
                (aircraft_id,)
            )
            existing_flight = cursor.fetchone()
            if existing_flight:
                print(f"DEBUG: Aircraft already has {existing_flight[1]} flight: {existing_flight[0]}")
                return None
        finally:
            conn.close()
        
        # Calculate flight parameters
        distance_nm = self._calculate_distance(origin, destination)
        print(f"DEBUG: Distance: {distance_nm}, Max range: {aircraft.max_range}")
        if distance_nm > aircraft.max_range:
            print(f"DEBUG: Out of range")
            return None  # Out of range
        
        # Check pilot availability for this aircraft type
        pilot_available, pilot_message = self._check_pilot_availability(aircraft.model)
        if not pilot_available:
            print(f"DEBUG: Pilot check failed: {pilot_message}")
            return None
        else:
            print(f"DEBUG: Pilot check passed: {pilot_message}")
        
        # Validate and cap ticket price based on distance
        price_cap = self.get_flexible_ticket_price_cap(distance_nm)
        if ticket_price > price_cap:
            print(f"⚠️ Ticket price ${ticket_price} exceeds cap ${price_cap} for {distance_nm}nm flight, capping price")
            ticket_price = price_cap
        
        duration_hours = 20.0 / 3600.0  # Fixed 20 seconds converted to hours
        fuel_required = duration_hours * aircraft.fuel_burn_per_hour
        print(f"DEBUG: Fuel required: {fuel_required}, Available: {aircraft.fuel_gallons}")
        
        if fuel_required > aircraft.fuel_gallons:
            print(f"DEBUG: Insufficient fuel")
            return None  # Insufficient fuel
        
        flight_id = str(uuid.uuid4())
        flight_number = f"{aircraft.registration}-{datetime.now().strftime('%m%d%H%M')}"
        
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            now = datetime.now().isoformat()
            estimated_arrival = (datetime.now() + timedelta(hours=duration_hours)).isoformat()
            
            cursor.execute('''
                INSERT INTO flights (
                    id, aircraft_id, flight_number, origin_airport, destination_airport,
                    distance_nm, planned_duration_hours, status, passengers_boarded,
                    cargo_loaded, fuel_required, scheduled_departure, estimated_arrival,
                    progress_percent, ticket_price, total_revenue, fuel_cost, crew_cost,
                    airport_fees, profit_loss, created_date, last_updated
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (flight_id, aircraft_id, flight_number, origin, destination,
                  distance_nm, duration_hours, "scheduled", passengers,
                  0.0, fuel_required, now, estimated_arrival, 0.0, ticket_price,
                  passengers * ticket_price, fuel_required * 6.0, 1000.0, 500.0,
                  0.0, now, now))
            
            # Update aircraft to link to flight and save route memory
            cursor.execute('''
                UPDATE aircraft 
                SET current_flight_id = ?, last_updated = ?,
                    last_origin_airport = ?, last_destination_airport = ?,
                    last_passengers = ?, last_ticket_price = ?, last_flight_date = ?
                WHERE id = ?
            ''', (flight_id, now, origin, destination, passengers, ticket_price, now, aircraft_id))
            
            print(f"💾 Saved route memory: {origin} → {destination} ({passengers} pax, ${ticket_price}) for aircraft {aircraft_id}")
            
            conn.commit()
            print(f"✅ Flight {flight_number} created with status 'scheduled'")
            return flight_id
            
        except Exception as e:
            print(f"Error creating flight: {e}")
            conn.rollback()
            return None
        finally:
            conn.close()
    
    def start_flight(self, flight_id: str) -> bool:
        """Start a scheduled flight"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Get flight info
            cursor.execute("SELECT * FROM flights WHERE id = ?", (flight_id,))
            flight_row = cursor.fetchone()
            
            print(f"🛫 Starting flight {flight_id}")
            if not flight_row:
                print(f"❌ Flight {flight_id} not found in database")
                return False
            
            print(f"✈️ Flight found: status='{flight_row['status']}', aircraft_id='{flight_row['aircraft_id']}'")
            
            if flight_row['status'] != "scheduled":
                print(f"❌ Flight {flight_id} status is '{flight_row['status']}', expected 'scheduled'")
                return False
            
            aircraft_id = flight_row['aircraft_id']
            
            # Get aircraft model to check pilot availability and assign pilot
            cursor.execute("SELECT model FROM aircraft WHERE id = ?", (aircraft_id,))
            aircraft_row = cursor.fetchone()
            if aircraft_row:
                pilot_available, pilot_message = self._check_pilot_availability(aircraft_row['model'])
                if not pilot_available:
                    print(f"❌ Cannot start flight: {pilot_message}")
                    return False
                else:
                    print(f"✅ Pilot check passed: {pilot_message}")
                    # Mark pilot as working for this flight
                    self._assign_pilot_to_flight(flight_id, aircraft_row['model'])
            
            now = datetime.now().isoformat()
            
            # Update flight status
            cursor.execute('''
                UPDATE flights 
                SET status = ?, actual_departure = ?, last_updated = ?
                WHERE id = ?
            ''', ("active", now, now, flight_id))
            
            # Update aircraft state
            cursor.execute('''
                UPDATE aircraft 
                SET state = ?, last_updated = ?
                WHERE id = ?
            ''', ("flying", now, aircraft_id))
            
            conn.commit()
            return True
            
        except Exception as e:
            print(f"Error starting flight: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def cancel_flight(self, flight_id: str) -> bool:
        """Cancel a flight and return aircraft to base"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Get flight info
            cursor.execute("SELECT * FROM flights WHERE id = ?", (flight_id,))
            flight_row = cursor.fetchone()
            
            if not flight_row:
                return False
            
            aircraft_id = flight_row['aircraft_id']
            now = datetime.now().isoformat()
            
            # Update flight status
            cursor.execute('''
                UPDATE flights 
                SET status = ?, last_updated = ?
                WHERE id = ?
            ''', ("cancelled", now, flight_id))
            
            # Update aircraft state - set to parked at current location
            cursor.execute('''
                UPDATE aircraft 
                SET state = ?, current_flight_id = NULL, last_updated = ?
                WHERE id = ?
            ''', ("parked", now, aircraft_id))
            
            conn.commit()
            
            # Release pilot from cancelled flight
            self._release_pilot_from_flight(flight_id)
            
            return True
            
        except Exception as e:
            print(f"Error cancelling flight: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def update_flight_progress(self, flight_id: str, progress_percent: float, 
                             current_lat: float, current_lon: float) -> bool:
        """Update flight progress"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            now = datetime.now().isoformat()
            
            cursor.execute('''
                UPDATE flights 
                SET progress_percent = ?, current_latitude = ?, current_longitude = ?, last_updated = ?
                WHERE id = ?
            ''', (progress_percent, current_lat, current_lon, now, flight_id))
            
            conn.commit()
            
            # Check if flight is complete - do this AFTER committing progress update
            if progress_percent >= 100.0:
                try:
                    self._complete_flight(flight_id)
                except Exception as completion_error:
                    print(f"Error completing flight: {completion_error}")
                    # Progress was still updated successfully
            
            return True
            
        except Exception as e:
            print(f"Error updating flight progress: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def _complete_flight(self, flight_id: str) -> bool:
        """Complete a flight and update aircraft state"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Get flight info
            cursor.execute("SELECT * FROM flights WHERE id = ?", (flight_id,))
            flight_row = cursor.fetchone()
            
            if not flight_row:
                return False
            
            aircraft_id = flight_row['aircraft_id']
            destination = flight_row['destination_airport']
            fuel_used = flight_row['fuel_required']
            now = datetime.now().isoformat()
            
            # Calculate actual flight costs
            fuel_cost = fuel_used * 6.0  # $6 per gallon
            crew_cost = flight_row['planned_duration_hours'] * 500  # $500/hour for crew
            airport_fees = 200  # Fixed airport fees
            maintenance_cost = flight_row['distance_nm'] * 0.5  # $0.50 per nautical mile
            
            total_costs = fuel_cost + crew_cost + airport_fees + maintenance_cost
            revenue = flight_row['total_revenue']
            profit = revenue - total_costs
            
            # Update flight status
            cursor.execute('''
                UPDATE flights 
                SET status = ?, actual_arrival = ?, last_updated = ?
                WHERE id = ?
            ''', ("completed", now, now, flight_id))
            
            # Update aircraft
            cursor.execute('''
                UPDATE aircraft 
                SET state = ?, current_airport = ?, fuel_gallons = fuel_gallons - ?,
                    total_flight_hours = total_flight_hours + ?, cycles = cycles + 1,
                    condition_percent = condition_percent - 0.1, current_flight_id = NULL,
                    last_updated = ?
                WHERE id = ?
            ''', ("parked", destination, fuel_used, 
                  flight_row['planned_duration_hours'], now, aircraft_id))
            
            # Add to flight history with calculated profit
            cursor.execute('''
                INSERT INTO flight_history (
                    id, aircraft_id, flight_number, origin_airport, destination_airport,
                    distance_nm, duration_hours, passengers, cargo_tons, fuel_used,
                    revenue, profit, aircraft_condition_after, completed_date
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (flight_id, aircraft_id, flight_row['flight_number'], 
                  flight_row['origin_airport'], flight_row['destination_airport'],
                  flight_row['distance_nm'], flight_row['planned_duration_hours'],
                  flight_row['passengers_boarded'], flight_row['cargo_loaded'],
                  fuel_used, revenue, profit,
                  0.0, now))  # Will calculate condition after update
            
            print(f"💰 Flight {flight_row['flight_number']} completed: Revenue ${revenue:,.2f}, Costs ${total_costs:,.2f}, Profit ${profit:,.2f}")
            
            conn.commit()
            
            # Release pilot from completed flight
            self._release_pilot_from_flight(flight_id)
            
            return True
            
        except Exception as e:
            print(f"Error completing flight: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def get_active_flights(self) -> List[Flight]:
        """Get all active flights"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM flights WHERE status = 'active' ORDER BY scheduled_departure")
            rows = cursor.fetchall()
            
            return [Flight(**dict(row)) for row in rows]
            
        finally:
            conn.close()
    
    def get_flight_by_id(self, flight_id: str) -> Optional[Flight]:
        """Get flight by ID"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM flights WHERE id = ?", (flight_id,))
            row = cursor.fetchone()
            
            if row:
                return Flight(**dict(row))
            return None
            
        finally:
            conn.close()
    
    # Route Memory & Bulk Operations
    def get_parked_aircraft_with_route_memory(self) -> list:
        """Get all parked aircraft that have remembered routes"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                SELECT id, registration, model, current_airport, 
                       last_origin_airport, last_destination_airport,
                       last_passengers, last_ticket_price, last_flight_date,
                       fuel_gallons, condition_percent
                FROM aircraft 
                WHERE state = 'parked' 
                AND route_memory_enabled = 1
                AND last_origin_airport IS NOT NULL 
                AND last_destination_airport IS NOT NULL
                ORDER BY registration
            ''')
            
            rows = cursor.fetchall()
            result = []
            
            for row in rows:
                aircraft_data = dict(row)
                # Smart route logic: if at destination, return to origin; if at origin, go to destination
                current_airport = aircraft_data['current_airport']
                last_origin = aircraft_data['last_origin_airport']
                last_destination = aircraft_data['last_destination_airport']
                
                # Determine next destination based on current location
                if current_airport == last_destination:
                    # At destination, return to origin
                    aircraft_data['next_destination'] = last_origin
                elif current_airport == last_origin:
                    # At origin, go to destination  
                    aircraft_data['next_destination'] = last_destination
                else:
                    # At different airport, go to last destination
                    aircraft_data['next_destination'] = last_destination
                
                # Only include if there's a valid next destination different from current location
                if aircraft_data['next_destination'] and aircraft_data['next_destination'] != current_airport:
                    result.append(aircraft_data)
                    
            return result
            
        finally:
            conn.close()
    
    def start_all_parked_flights(self) -> dict:
        """Start flights for all parked aircraft with route memory"""
        aircraft_list = self.get_parked_aircraft_with_route_memory()
        
        if not aircraft_list:
            return {
                'success': True,
                'message': 'No parked aircraft with route memory found',
                'flights_created': 0,
                'flights_started': 0,
                'errors': []
            }
        
        flights_created = 0
        flights_started = 0
        errors = []
        
        print(f"🚀 Starting bulk flight operations for {len(aircraft_list)} aircraft...")
        
        for aircraft in aircraft_list:
            try:
                # Check fuel and basic validation
                aircraft_obj = self.get_aircraft_by_id(aircraft['id'])
                if not aircraft_obj:
                    errors.append(f"Aircraft {aircraft['registration']}: Not found")
                    continue
                
                # Calculate fuel requirements from current location to next destination
                distance_nm = self._calculate_distance(
                    aircraft['current_airport'], 
                    aircraft['next_destination']
                )
                
                duration_hours = 20.0 / 3600.0  # Fixed 20 seconds converted to hours
                fuel_required = duration_hours * aircraft_obj.fuel_burn_per_hour
                
                if fuel_required > aircraft['fuel_gallons']:
                    errors.append(f"Aircraft {aircraft['registration']}: Insufficient fuel ({aircraft['fuel_gallons']:.0f} gallons available, {fuel_required:.0f} required)")
                    continue
                
                # Create flight from current location to next destination
                flight_id = self.create_flight(
                    aircraft['id'],
                    aircraft['current_airport'],
                    aircraft['next_destination'],
                    aircraft['last_passengers'],
                    aircraft['last_ticket_price']
                )
                
                if flight_id:
                    flights_created += 1
                    print(f"✅ Created flight {flight_id} for {aircraft['registration']}")
                    
                    # Start the flight
                    if self.start_flight(flight_id):
                        flights_started += 1
                        print(f"🛫 Started flight for {aircraft['registration']}: {aircraft['last_origin_airport']} → {aircraft['last_destination_airport']}")
                    else:
                        errors.append(f"Aircraft {aircraft['registration']}: Flight created but failed to start")
                else:
                    errors.append(f"Aircraft {aircraft['registration']}: Failed to create flight")
                    
            except Exception as e:
                error_msg = f"Aircraft {aircraft['registration']}: {str(e)}"
                errors.append(error_msg)
                print(f"❌ {error_msg}")
        
        return {
            'success': True,
            'message': f'Bulk operation completed: {flights_started}/{len(aircraft_list)} flights started',
            'flights_created': flights_created,
            'flights_started': flights_started,
            'total_aircraft': len(aircraft_list),
            'errors': errors
        }
    
    def disable_route_memory(self, aircraft_id: str) -> bool:
        """Disable route memory for an aircraft"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                UPDATE aircraft 
                SET route_memory_enabled = 0, last_updated = ?
                WHERE id = ?
            ''', (datetime.now().isoformat(), aircraft_id))
            
            conn.commit()
            return cursor.rowcount > 0
            
        except Exception as e:
            print(f"Error disabling route memory: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def enable_route_memory(self, aircraft_id: str) -> bool:
        """Enable route memory for an aircraft"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                UPDATE aircraft 
                SET route_memory_enabled = 1, last_updated = ?
                WHERE id = ?
            ''', (datetime.now().isoformat(), aircraft_id))
            
            conn.commit()
            return cursor.rowcount > 0
            
        except Exception as e:
            print(f"Error enabling route memory: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()

    # Utility functions
    def _calculate_distance(self, origin: str, destination: str) -> int:
        """Calculate great circle distance between airports in nautical miles"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Get origin airport coordinates
            cursor.execute("SELECT latitude, longitude FROM airports WHERE icao = ?", (origin,))
            origin_coords = cursor.fetchone()
            
            # Get destination airport coordinates
            cursor.execute("SELECT latitude, longitude FROM airports WHERE icao = ?", (destination,))
            dest_coords = cursor.fetchone()
            
            if not origin_coords or not dest_coords:
                print(f"⚠️ Could not find coordinates for {origin} or {destination}")
                return 800  # Default fallback distance
            
            # Use Haversine formula for great circle distance
            lat1, lon1 = math.radians(origin_coords[0]), math.radians(origin_coords[1])
            lat2, lon2 = math.radians(dest_coords[0]), math.radians(dest_coords[1])
            
            dlat = lat2 - lat1
            dlon = lon2 - lon1
            
            # Handle longitude wrapping (choose shorter path)
            if abs(dlon) > math.pi:
                if dlon > 0:
                    dlon = dlon - 2 * math.pi
                else:
                    dlon = dlon + 2 * math.pi
            
            a = math.sin(dlat/2)**2 + math.cos(lat1) * math.cos(lat2) * math.sin(dlon/2)**2
            c = 2 * math.asin(math.sqrt(a))
            
            # Earth radius in nautical miles
            distance_nm = int(3440.065 * c)
            
            print(f"✈️ Distance {origin} → {destination}: {distance_nm} nm")
            return distance_nm
            
        except Exception as e:
            print(f"❌ Error calculating distance {origin} → {destination}: {e}")
            return 800  # Fallback
        finally:
            conn.close()
    
    def get_flexible_ticket_price_cap(self, distance_nm: int) -> int:
        """Calculate flexible ticket price cap based on flight distance"""
        # Short flights (<1000nm): $10,000 cap
        # Long flights (>=1000nm): $100,000 cap
        if distance_nm < 1000:
            return 10000
        else:
            return 100000
    
    def get_base_airport_costs(self) -> List[Dict]:
        """Get available base airports and their costs"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                SELECT icao as airport_code, name || ', ' || city as description, 
                       CASE 
                           WHEN hub_size = 'large' THEN 50000
                           WHEN hub_size = 'medium' THEN 25000
                           ELSE 10000
                       END as monthly_cost
                FROM airports 
                ORDER BY monthly_cost, airport_code
            ''')
            rows = cursor.fetchall()
            
            return [dict(row) for row in rows]
            
        finally:
            conn.close()
    
    def get_fleet_summary(self) -> Dict:
        """Get fleet summary statistics"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM fleet_summary")
            rows = cursor.fetchall()
            
            cursor.execute("SELECT * FROM aircraft_by_state")
            state_rows = cursor.fetchall()
            
            return {
                'fleet_by_model': [dict(row) for row in rows],
                'aircraft_by_state': [dict(row) for row in state_rows]
            }
            
        finally:
            conn.close()
    
    def add_aircraft_from_owned(self, owned_aircraft_id: str, base_airport: str = None) -> bool:
        """Add aircraft from owned_aircraft table to enhanced aircraft table"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            # Get the player's base airport if not provided
            if not base_airport:
                profile = self.get_player_profile()
                base_airport = profile.base_airport if profile else "KJFK"  # Default to JFK
            
            # Check if aircraft already exists in enhanced table
            cursor.execute("SELECT id FROM aircraft WHERE id = ?", (owned_aircraft_id,))
            if cursor.fetchone():
                print(f"Aircraft {owned_aircraft_id} already exists in enhanced table")
                return True
            
            # Get aircraft data from owned_aircraft table
            cursor.execute("SELECT * FROM owned_aircraft WHERE id = ?", (owned_aircraft_id,))
            owned_row = cursor.fetchone()
            
            if not owned_row:
                print(f"Aircraft {owned_aircraft_id} not found in owned_aircraft table")
                return False
            
            # Get proper aircraft specifications from marketplace database
            from modules.aircraft_marketplace import AircraftDatabase
            aircraft_db = AircraftDatabase()
            model = owned_row['model']
            spec = aircraft_db.get_spec(model)
            
            if not spec:
                print(f"⚠️ No specification found for {model}, using default A321 specs")
                # Fallback to A321 specs if model not found
                spec = aircraft_db.get_spec('A321')
            
            print(f"✈️ Adding {model} with {spec.max_range:,} nm range, {spec.passenger_capacity} passengers")
            
            # Insert into enhanced aircraft table with proper specifications
            cursor.execute('''
                INSERT INTO aircraft (
                    id, registration, model, manufacturer, category,
                    passenger_capacity, cargo_capacity, max_range, cruise_speed,
                    fuel_capacity, fuel_burn_per_hour, mtow, runway_length_required, crew_required,
                    purchase_price, current_value, financing_type, monthly_payment, remaining_payments,
                    condition_percent, age_years, total_flight_hours, cycles,
                    current_airport, fuel_gallons, purchased_date
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                owned_row['id'],
                f"N{owned_row['id'][-4:]}",  # Generate unique registration from last 4 chars
                owned_row['model'],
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
                owned_row['purchase_price'],
                owned_row['current_value'],
                owned_row['financing_type'],
                owned_row['monthly_payment'],
                dict(owned_row).get('remaining_payments', 0),
                100.0 if owned_row['condition'] == 'new' else 90.0,  # Convert condition to percentage
                owned_row['age_years'],
                dict(owned_row).get('total_flight_hours', 0),
                dict(owned_row).get('cycles', 0),
                base_airport,  # Place at base airport
                spec.fuel_capacity * 0.8,  # 80% fuel based on actual capacity
                datetime.now().isoformat()
            ))
            
            conn.commit()
            print(f"✅ Added aircraft {owned_aircraft_id} to enhanced table at {base_airport}")
            return True
            
        except Exception as e:
            print(f"❌ Error adding aircraft to enhanced table: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def update_owned_aircraft_location(self, owned_aircraft_id: str, new_location: str) -> bool:
        """Update aircraft location in owned_aircraft table"""
        conn = self._get_connection()
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                UPDATE owned_aircraft 
                SET location = ?
                WHERE id = ?
            ''', (new_location, owned_aircraft_id))
            
            conn.commit()
            return cursor.rowcount > 0
            
        except Exception as e:
            print(f"❌ Error updating owned aircraft location: {e}")
            conn.rollback()
            return False
        finally:
            conn.close()