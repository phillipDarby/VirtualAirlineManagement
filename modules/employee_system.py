# modules/employee_system.py

import sqlite3
import json
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from typing import List, Dict, Optional, Tuple
from enum import Enum
import random
import uuid
import time

class EmployeeRole(Enum):
    PILOT = "pilot"
    COPILOT = "copilot" 
    FLIGHT_ATTENDANT = "flight_attendant"
    MECHANIC = "mechanic"
    GROUND_CREW = "ground_crew"
    AIR_TRAFFIC_CONTROLLER = "air_traffic_controller"
    CUSTOMER_SERVICE = "customer_service"
    MANAGER = "manager"
    CEO = "ceo"

class EmployeeStatus(Enum):
    AVAILABLE = "available"
    WORKING = "working"
    ON_BREAK = "on_break"
    VACATION = "vacation"
    SICK = "sick"
    TRAINING = "training"

@dataclass
class EmployeeSpec:
    """Employee specifications and requirements"""
    role: EmployeeRole
    base_salary: float  # Monthly salary in USD
    skill_level_min: int  # 1-10 skill level requirement
    skill_level_max: int
    experience_years_min: int
    experience_years_max: int
    training_cost: float  # One-time training cost
    description: str

@dataclass
class Employee:
    """Individual employee data"""
    id: str
    name: str
    role: EmployeeRole
    skill_level: int  # 1-10
    experience_years: int
    monthly_salary: float
    status: EmployeeStatus
    hire_date: datetime
    location: str  # Airport code where they're based
    satisfaction: int  # 1-100 job satisfaction
    productivity: int  # 1-100 productivity rating
    last_performance_review: datetime
    training_completed: List[str]  # List of completed training programs
    aircraft_certifications: List[str]  # Aircraft types they can work on

class EmployeeSystem:
    """Main employee management system"""
    
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.employee_specs = self._init_employee_specs()
        self.init_database()
    
    def _get_db_connection(self, max_retries: int = 3):
        """Get database connection with retry logic and WAL mode"""
        for attempt in range(max_retries):
            try:
                conn = sqlite3.connect(self.db_path, timeout=30.0)
                # Enable WAL mode for better concurrent access
                conn.execute("PRAGMA journal_mode=WAL")
                conn.execute("PRAGMA synchronous=NORMAL")
                # Enable busy timeout to handle concurrent access
                conn.execute("PRAGMA busy_timeout=30000")
                return conn
            except sqlite3.OperationalError as e:
                if "database is locked" in str(e).lower() and attempt < max_retries - 1:
                    time.sleep(1.0 * (attempt + 1))  # Longer backoff
                    continue
                else:
                    raise e
    
    def _execute_with_retry(self, operation_func, *args, **kwargs):
        """Execute database operation with automatic retry and connection management"""
        max_retries = 3
        for attempt in range(max_retries):
            conn = None
            try:
                conn = self._get_db_connection()
                result = operation_func(conn, *args, **kwargs)
                return result
            except sqlite3.OperationalError as e:
                if conn:
                    conn.close()
                if "database is locked" in str(e).lower() and attempt < max_retries - 1:
                    time.sleep(2.0 * (attempt + 1))  # Aggressive backoff
                    continue
                else:
                    raise e
            except Exception as e:
                if conn:
                    conn.close()
                raise e
            finally:
                if conn:
                    conn.close()
    
    def _init_employee_specs(self) -> Dict[EmployeeRole, EmployeeSpec]:
        """Initialize employee role specifications"""
        return {
            EmployeeRole.PILOT: EmployeeSpec(
                EmployeeRole.PILOT, 15000.0, 7, 10, 5, 25, 50000.0,
                "Commercial airline pilot - requires extensive training and certification"
            ),
            EmployeeRole.COPILOT: EmployeeSpec(
                EmployeeRole.COPILOT, 8000.0, 5, 8, 2, 15, 30000.0,
                "First officer and pilot assistant - supports main pilot operations"
            ),
            EmployeeRole.FLIGHT_ATTENDANT: EmployeeSpec(
                EmployeeRole.FLIGHT_ATTENDANT, 4500.0, 3, 8, 1, 20, 8000.0,
                "Cabin crew responsible for passenger safety and service"
            ),
            EmployeeRole.MECHANIC: EmployeeSpec(
                EmployeeRole.MECHANIC, 7500.0, 6, 10, 3, 30, 25000.0,
                "Aircraft maintenance and repair specialist"
            ),
            EmployeeRole.GROUND_CREW: EmployeeSpec(
                EmployeeRole.GROUND_CREW, 3500.0, 2, 6, 0, 15, 5000.0,
                "Ground support operations - baggage, refueling, marshaling"
            ),
            EmployeeRole.AIR_TRAFFIC_CONTROLLER: EmployeeSpec(
                EmployeeRole.AIR_TRAFFIC_CONTROLLER, 9000.0, 7, 10, 3, 25, 40000.0,
                "Air traffic control and flight coordination"
            ),
            EmployeeRole.CUSTOMER_SERVICE: EmployeeSpec(
                EmployeeRole.CUSTOMER_SERVICE, 3000.0, 3, 7, 0, 10, 3000.0,
                "Customer support and ticketing services"
            ),
            EmployeeRole.MANAGER: EmployeeSpec(
                EmployeeRole.MANAGER, 12000.0, 6, 9, 5, 20, 15000.0,
                "Department and operations management"
            ),
            EmployeeRole.CEO: EmployeeSpec(
                EmployeeRole.CEO, 50000.0, 8, 10, 10, 40, 100000.0,
                "Chief Executive Officer - top level management"
            )
        }
    
    def init_database(self):
        """Initialize employee database tables"""
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        cursor = conn.cursor()
        
        # Enable WAL mode for better concurrency
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.execute("PRAGMA synchronous=NORMAL")
        
        # Employees table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS employees (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                role TEXT NOT NULL,
                skill_level INTEGER NOT NULL,
                experience_years INTEGER NOT NULL,
                monthly_salary REAL NOT NULL,
                status TEXT NOT NULL,
                hire_date TEXT NOT NULL,
                location TEXT NOT NULL,
                satisfaction INTEGER NOT NULL,
                productivity INTEGER NOT NULL,
                last_performance_review TEXT NOT NULL,
                training_completed TEXT NOT NULL,
                aircraft_certifications TEXT NOT NULL
            )
        ''')
        
        # Employee transactions (hiring, salary payments, bonuses)
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS employee_transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                employee_id TEXT NOT NULL,
                transaction_type TEXT NOT NULL,
                amount REAL NOT NULL,
                transaction_date TEXT NOT NULL,
                description TEXT,
                FOREIGN KEY (employee_id) REFERENCES employees (id)
            )
        ''')
        
        # Training programs
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS training_programs (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                cost REAL NOT NULL,
                duration_days INTEGER NOT NULL,
                skill_boost INTEGER NOT NULL,
                description TEXT NOT NULL
            )
        ''')
        
        conn.commit()
        conn.close()
        
        # Initialize training programs
        self._init_training_programs()
    
    def _init_training_programs(self):
        """Initialize available training programs"""
        programs = [
            ("safety_training", "Safety Training", 2000, 5, 1, "Basic safety procedures and emergency protocols"),
            ("customer_service_training", "Customer Service Excellence", 1500, 3, 2, "Advanced customer service skills"),
            ("leadership_training", "Leadership Development", 5000, 10, 3, "Management and leadership skills"),
            ("technical_training", "Technical Skills Upgrade", 8000, 14, 4, "Advanced technical and mechanical skills"),
            ("pilot_recertification", "Pilot Recertification", 15000, 21, 2, "Renew and upgrade pilot certifications"),
            ("aircraft_specific", "Aircraft-Specific Training", 10000, 7, 3, "Training for specific aircraft models")
        ]
        
        conn = self._get_db_connection()
        cursor = conn.cursor()
        
        for program_id, name, cost, duration, boost, description in programs:
            cursor.execute('''
                INSERT OR REPLACE INTO training_programs VALUES (?, ?, ?, ?, ?, ?)
            ''', (program_id, name, cost, duration, boost, description))
        
        conn.commit()
        conn.close()
    
    def generate_employee_name(self) -> str:
        """Generate a random employee name"""
        first_names = [
            "Alex", "Jordan", "Casey", "Morgan", "Taylor", "Riley", "Cameron", "Avery",
            "Blake", "Quinn", "Sage", "River", "Phoenix", "Rowan", "Parker", "Emery",
            "Hayden", "Peyton", "Reese", "Skyler", "Drew", "Finley", "Jamie", "Kendall"
        ]
        last_names = [
            "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis",
            "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson",
            "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson"
        ]
        
        return f"{random.choice(first_names)} {random.choice(last_names)}"
    
    def hire_employee(self, role: EmployeeRole, location: str = "JFK") -> Tuple[bool, str, Optional[Employee]]:
        """Hire a new employee"""
        spec = self.employee_specs[role]
        
        # Generate employee attributes
        skill_level = random.randint(spec.skill_level_min, spec.skill_level_max)
        experience = random.randint(spec.experience_years_min, spec.experience_years_max)
        
        # Calculate salary based on skill and experience
        salary_multiplier = 1.0 + (skill_level - 5) * 0.1 + (experience / 10) * 0.2
        monthly_salary = spec.base_salary * salary_multiplier
        
        # Calculate total hiring cost (salary + training)
        total_cost = spec.training_cost + monthly_salary
        
        # Check if airline has sufficient funds
        current_cash = self._get_current_cash()
        if total_cost > current_cash:
            return False, f"Insufficient funds. Need ${total_cost:,.0f} but only have ${current_cash:,.0f}", None
        
        # Create employee
        employee = Employee(
            id=str(uuid.uuid4()),
            name=self.generate_employee_name(),
            role=role,
            skill_level=skill_level,
            experience_years=experience,
            monthly_salary=monthly_salary,
            status=EmployeeStatus.TRAINING,
            hire_date=datetime.now(),
            location=location,
            satisfaction=random.randint(70, 90),
            productivity=random.randint(60, 85),
            last_performance_review=datetime.now(),
            training_completed=[],
            aircraft_certifications=self._generate_certifications(role)
        )
        
        # Save to database with retry mechanism
        def hire_operation(conn, employee, spec, total_cost, role):
            cursor = conn.cursor()
            
            # Add employee
            cursor.execute('''
                INSERT INTO employees VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                employee.id, employee.name, employee.role.value, employee.skill_level,
                employee.experience_years, employee.monthly_salary, employee.status.value,
                employee.hire_date.isoformat(), employee.location, employee.satisfaction,
                employee.productivity, employee.last_performance_review.isoformat(),
                json.dumps(employee.training_completed), json.dumps(employee.aircraft_certifications)
            ))
            
            # Record transaction
            cursor.execute('''
                INSERT INTO employee_transactions (employee_id, transaction_type, amount, transaction_date, description)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                employee.id, "hire", total_cost, datetime.now().isoformat(),
                f"Hired {employee.name} as {role.value} - Training: ${spec.training_cost:,.0f}, First month: ${employee.monthly_salary:,.0f}"
            ))
            
            # Update airline finances
            self._update_cash_balance(-total_cost, f"Hired {employee.name} ({role.value})")
            
            conn.commit()
            
            # Verify employee was saved
            cursor.execute("SELECT COUNT(*) FROM employees WHERE id = ?", (employee.id,))
            count = cursor.fetchone()[0]
            print(f"✅ Employee {employee.name} saved successfully (verified: {count} records)")
            
            return True, f"Successfully hired {employee.name} as {role.value} for ${total_cost:,.0f}", employee
        
        try:
            return self._execute_with_retry(hire_operation, employee, spec, total_cost, role)
        except Exception as e:
            return False, f"Failed to hire employee after retries: {str(e)}", None
    
    def _generate_certifications(self, role: EmployeeRole) -> List[str]:
        """Generate aircraft certifications based on role"""
        if role in [EmployeeRole.PILOT, EmployeeRole.COPILOT]:
            # Pilots get random aircraft family certifications matching the enhanced aircraft manager
            aircraft_families = [
                "A220", "A320", "A330", "A340", "A350", "A380", "A390",
                "B737", "B737MAX", "B747", "B767", "B777", "B787",
                "CRJ", "ERJ", "DHC8"
            ]
            
            # Give pilots 1-4 aircraft family certifications
            num_certs = random.randint(1, 4)
            return random.sample(aircraft_families, num_certs)
        elif role == EmployeeRole.MECHANIC:
            # Mechanics get broad certifications
            return ["General Maintenance", "Avionics", "Engines"]
        else:
            return []
    
    def _get_current_cash(self) -> float:
        """Get current airline cash balance"""
        conn = self._get_db_connection()
        cursor = conn.cursor()
        
        cursor.execute("SELECT cash_balance FROM airline_finances ORDER BY date DESC LIMIT 1")
        row = cursor.fetchone()
        conn.close()
        
        return row[0] if row else 0.0
    
    def _update_cash_balance(self, amount: float, description: str):
        """Update airline cash balance"""
        conn = self._get_db_connection()
        cursor = conn.cursor()
        
        current_cash = self._get_current_cash()
        new_balance = current_cash + amount
        
        cursor.execute('''
            INSERT INTO airline_finances (date, cash_balance, revenue, expenses, profit_loss, notes)
            VALUES (?, ?, ?, ?, ?, ?)
        ''', (
            datetime.now().isoformat(),
            new_balance,
            max(0, amount),  # Revenue if positive
            max(0, -amount),  # Expense if negative
            amount,  # Net change
            description
        ))
        
        conn.commit()
        conn.close()
    
    def get_all_employees(self) -> List[Employee]:
        """Get all employees"""
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        cursor = conn.cursor()
        
        cursor.execute("SELECT * FROM employees")
        rows = cursor.fetchall()
        conn.close()
        
        print(f"📊 Retrieved {len(rows)} employees from database")
        
        employees = []
        for row in rows:
            try:
                employee = Employee(
                    id=row[0], name=row[1], role=EmployeeRole(row[2]), skill_level=row[3],
                    experience_years=row[4], monthly_salary=row[5], status=EmployeeStatus(row[6]),
                    hire_date=datetime.fromisoformat(row[7]), location=row[8], satisfaction=row[9],
                    productivity=row[10], last_performance_review=datetime.fromisoformat(row[11]),
                    training_completed=json.loads(row[12]), aircraft_certifications=json.loads(row[13])
                )
                employees.append(employee)
                print(f"👤 Loaded employee: {employee.name} ({employee.role.value})")
            except Exception as e:
                print(f"❌ Error loading employee from row {row[0]}: {e}")
        
        return employees
    
    def get_employees_by_role(self, role: EmployeeRole) -> List[Employee]:
        """Get employees by role"""
        return [emp for emp in self.get_all_employees() if emp.role == role]
    
    def get_employee_stats(self) -> Dict:
        """Get employee statistics"""
        employees = self.get_all_employees()
        
        if not employees:
            return {
                "total_employees": 0,
                "total_monthly_salary": 0,
                "average_satisfaction": 0,
                "average_productivity": 0,
                "roles_breakdown": {}
            }
        
        total_salary = sum(emp.monthly_salary for emp in employees)
        avg_satisfaction = sum(emp.satisfaction for emp in employees) / len(employees)
        avg_productivity = sum(emp.productivity for emp in employees) / len(employees)
        
        roles_breakdown = {}
        for role in EmployeeRole:
            count = len([emp for emp in employees if emp.role == role])
            roles_breakdown[role.value] = count
        
        return {
            "total_employees": len(employees),
            "total_monthly_salary": total_salary,
            "average_satisfaction": avg_satisfaction,
            "average_productivity": avg_productivity,
            "roles_breakdown": roles_breakdown
        }
    
    def fire_employee(self, employee_id: str) -> Tuple[bool, str]:
        """Fire an employee"""
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        cursor = conn.cursor()
        
        try:
            # Get employee info
            cursor.execute("SELECT name, role, monthly_salary FROM employees WHERE id = ?", (employee_id,))
            row = cursor.fetchone()
            
            if not row:
                return False, "Employee not found"
            
            name, role, salary = row
            
            # Calculate severance (1 month salary)
            severance = salary
            
            # Record transaction
            cursor.execute('''
                INSERT INTO employee_transactions (employee_id, transaction_type, amount, transaction_date, description)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                employee_id, "fire", severance, datetime.now().isoformat(),
                f"Severance pay for {name}"
            ))
            
            # Remove employee
            cursor.execute("DELETE FROM employees WHERE id = ?", (employee_id,))
            
            # Update finances
            self._update_cash_balance(-severance, f"Severance for {name} ({role})")
            
            conn.commit()
            return True, f"Fired {name}. Severance paid: ${severance:,.0f}"
            
        except Exception as e:
            conn.rollback()
            return False, f"Failed to fire employee: {str(e)}"
        finally:
            conn.close()
    
    def pay_monthly_salaries(self) -> Tuple[float, List[str]]:
        """Pay all employee monthly salaries"""
        employees = self.get_all_employees()
        
        if not employees:
            print("💰 No employees to pay salaries to")
            return 0.0, ["No employees hired yet - hire employees first before processing payroll"]
        
        total_cost = sum(emp.monthly_salary for emp in employees)
        current_cash = self._get_current_cash()
        
        if total_cost > current_cash:
            return 0.0, [f"Insufficient funds for payroll. Need ${total_cost:,.0f} but only have ${current_cash:,.0f}"]
        
        # Record salary payments
        conn = sqlite3.connect(self.db_path, timeout=10.0)
        cursor = conn.cursor()
        
        payment_details = []
        
        for emp in employees:
            cursor.execute('''
                INSERT INTO employee_transactions (employee_id, transaction_type, amount, transaction_date, description)
                VALUES (?, ?, ?, ?, ?)
            ''', (
                emp.id, "salary", emp.monthly_salary, datetime.now().isoformat(),
                f"Monthly salary for {emp.name}"
            ))
            payment_details.append(f"{emp.name} ({emp.role.value}): ${emp.monthly_salary:,.0f}")
        
        # Update finances
        self._update_cash_balance(-total_cost, f"Monthly payroll for {len(employees)} employees")
        
        conn.commit()
        conn.close()
        
        return total_cost, payment_details