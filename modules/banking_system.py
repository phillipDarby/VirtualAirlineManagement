#!/usr/bin/env python3
"""
Banking System Module
Handles loans, deposits, interest rates, and financial services for the airline game.
"""

import sqlite3
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from enum import Enum

class LoanStatus(Enum):
    ACTIVE = "active"
    PAID_OFF = "paid_off"
    DEFAULTED = "defaulted"

class TransactionType(Enum):
    DEPOSIT = "deposit"
    WITHDRAWAL = "withdrawal" 
    LOAN_DISBURSEMENT = "loan_disbursement"
    LOAN_PAYMENT = "loan_payment"
    INTEREST_EARNED = "interest_earned"
    INTEREST_CHARGED = "interest_charged"

@dataclass
class Loan:
    id: str
    principal_amount: float
    remaining_balance: float
    interest_rate: float  # annual percentage
    monthly_payment: float
    start_date: str
    end_date: str
    status: str
    collateral_type: Optional[str] = None
    collateral_value: Optional[float] = None

@dataclass
class BankAccount:
    id: str
    account_type: str  # savings, checking, loan
    balance: float
    interest_rate: float
    created_date: str
    last_interest_date: str

class BankingSystem:
    """Complete banking system for the airline game"""
    
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.init_database()
    
    def init_database(self):
        """Initialize banking database tables"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # Bank accounts table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS bank_accounts (
                id TEXT PRIMARY KEY,
                account_type TEXT NOT NULL,
                balance REAL DEFAULT 0.0,
                interest_rate REAL DEFAULT 0.02,
                created_date TEXT NOT NULL,
                last_interest_date TEXT NOT NULL
            )
        ''')
        
        # Loans table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS loans (
                id TEXT PRIMARY KEY,
                principal_amount REAL NOT NULL,
                remaining_balance REAL NOT NULL,
                interest_rate REAL NOT NULL,
                monthly_payment REAL NOT NULL,
                start_date TEXT NOT NULL,
                end_date TEXT NOT NULL,
                status TEXT NOT NULL,
                collateral_type TEXT,
                collateral_value REAL
            )
        ''')
        
        # Banking transactions table
        cursor.execute('''
            CREATE TABLE IF NOT EXISTS banking_transactions (
                id TEXT PRIMARY KEY,
                account_id TEXT,
                loan_id TEXT,
                transaction_type TEXT NOT NULL,
                amount REAL NOT NULL,
                description TEXT,
                transaction_date TEXT NOT NULL,
                FOREIGN KEY (account_id) REFERENCES bank_accounts (id),
                FOREIGN KEY (loan_id) REFERENCES loans (id)
            )
        ''')
        
        conn.commit()
        conn.close()
    
    # Bank Account Management
    def create_bank_account(self, account_type: str = "savings", initial_deposit: float = 0.0) -> str:
        """Create a new bank account"""
        import uuid
        account_id = str(uuid.uuid4())
        now = datetime.now().isoformat()
        
        # Set interest rates based on account type
        interest_rates = {
            "savings": 0.025,    # 2.5% annual
            "checking": 0.001,   # 0.1% annual
            "high_yield": 0.045  # 4.5% annual
        }
        
        interest_rate = interest_rates.get(account_type, 0.02)
        
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                INSERT INTO bank_accounts (
                    id, account_type, balance, interest_rate, created_date, last_interest_date
                ) VALUES (?, ?, ?, ?, ?, ?)
            ''', (account_id, account_type, initial_deposit, interest_rate, now, now))
            
            if initial_deposit > 0:
                self._record_transaction(cursor, account_id, None, TransactionType.DEPOSIT, 
                                       initial_deposit, f"Initial deposit for {account_type} account")
            
            conn.commit()
            return account_id
            
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
    
    def deposit_money(self, account_id: str, amount: float, description: str = "") -> bool:
        """Deposit money into bank account"""
        if amount <= 0:
            return False
            
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                UPDATE bank_accounts 
                SET balance = balance + ?
                WHERE id = ?
            ''', (amount, account_id))
            
            if cursor.rowcount == 0:
                return False
            
            self._record_transaction(cursor, account_id, None, TransactionType.DEPOSIT, 
                                   amount, description or f"Deposit of ${amount:,.2f}")
            
            conn.commit()
            return True
            
        except Exception as e:
            conn.rollback()
            return False
        finally:
            conn.close()
    
    def withdraw_money(self, account_id: str, amount: float, description: str = "") -> bool:
        """Withdraw money from bank account"""
        if amount <= 0:
            return False
            
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Check balance
            cursor.execute("SELECT balance FROM bank_accounts WHERE id = ?", (account_id,))
            row = cursor.fetchone()
            if not row or row[0] < amount:
                return False
            
            cursor.execute('''
                UPDATE bank_accounts 
                SET balance = balance - ?
                WHERE id = ?
            ''', (amount, account_id))
            
            self._record_transaction(cursor, account_id, None, TransactionType.WITHDRAWAL,
                                   amount, description or f"Withdrawal of ${amount:,.2f}")
            
            conn.commit()
            return True
            
        except Exception as e:
            conn.rollback()
            return False
        finally:
            conn.close()
    
    # Loan Management
    def apply_for_loan(self, amount: float, term_months: int = 60, 
                      collateral_type: str = None, collateral_value: float = None) -> tuple[bool, str, Optional[str]]:
        """Apply for a loan - now automatically grows every hour between 1000-2000M"""
        import uuid
        import random
        
        if amount <= 0:
            return False, "Loan amount must be positive", None
        
        # Moderate interest rate: 5% annually (converted to hourly compounding)
        annual_rate = 0.05  # 5% per year
        hourly_rate = annual_rate / (365 * 24)  # Convert to hourly rate
        
        # Calculate monthly payment
        monthly_rate = annual_rate / 12
        if monthly_rate > 0:
            monthly_payment = amount * (monthly_rate * (1 + monthly_rate)**term_months) / ((1 + monthly_rate)**term_months - 1)
        else:
            monthly_payment = amount / term_months
        
        loan_id = str(uuid.uuid4())
        now = datetime.now()
        end_date = now + timedelta(days=term_months * 30)
        
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Convert amount from millions to actual dollars for internal storage
            amount_dollars = amount * 1_000_000
            monthly_payment_dollars = monthly_payment * 1_000_000
            
            cursor.execute('''
                INSERT INTO loans (
                    id, principal_amount, remaining_balance, interest_rate,
                    monthly_payment, start_date, end_date, status,
                    collateral_type, collateral_value
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (loan_id, amount_dollars, amount_dollars, hourly_rate, monthly_payment_dollars,
                  now.isoformat(), end_date.isoformat(), LoanStatus.ACTIVE.value,
                  collateral_type, collateral_value))
            
            # Add loan amount to airline finances (not player_profile)
            cursor.execute('''
                INSERT INTO airline_finances (date, cash_balance, revenue, expenses, profit_loss, notes)
                SELECT ?, 
                       COALESCE((SELECT cash_balance FROM airline_finances ORDER BY date DESC LIMIT 1), 0) + ?, 
                       ?, 0, ?, ?
            ''', (now.isoformat(), amount_dollars, amount_dollars, amount_dollars, 
                  f"Loan disbursement: ${amount:.1f}M at {annual_rate*100:.1f}% APR"))
            
            # CRITICAL: Also update player_profile.cash_balance (frontend reads from this table)
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance + ?
                WHERE id = 1
            ''', (amount_dollars,))
            
            self._record_transaction(cursor, None, loan_id, TransactionType.LOAN_DISBURSEMENT,
                                   amount_dollars, f"Loan disbursement: ${amount:.1f}M at {annual_rate*100:.1f}% APR")
            
            conn.commit()
            return True, f"Loan approved! ${amount:.1f}M at {annual_rate*100:.1f}% APR, Monthly payment: ${monthly_payment:.1f}M", loan_id
            
        except Exception as e:
            conn.rollback()
            import traceback
            traceback.print_exc()
            print(f"ERROR: Loan application failed with: {type(e).__name__}: {str(e)}")
            print(f"Loan parameters: amount={amount}, amount_dollars={amount_dollars if 'amount_dollars' in locals() else 'undefined'}")
            return False, f"Loan application failed: {str(e)}", None
        finally:
            conn.close()
    
    def make_loan_payment(self, loan_id: str, payment_amount: float = None) -> tuple[bool, str]:
        """Make a loan payment"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Get loan details
            cursor.execute("SELECT * FROM loans WHERE id = ? AND status = ?", (loan_id, LoanStatus.ACTIVE.value))
            loan_row = cursor.fetchone()
            if not loan_row:
                return False, "Loan not found or already paid off"
            
            remaining_balance = loan_row[2]
            monthly_payment = loan_row[4]
            
            # Use monthly payment if no amount specified
            if payment_amount is None:
                payment_amount = min(monthly_payment, remaining_balance)
            else:
                # Convert from millions to dollars
                payment_amount = payment_amount * 1_000_000
            
            # Check airline has enough money (from player_profile - what frontend uses)
            cursor.execute("SELECT cash_balance FROM player_profile WHERE id = 1")
            balance_row = cursor.fetchone()
            current_cash = balance_row[0] if balance_row else 0
            
            if current_cash < payment_amount:
                return False, f"Insufficient funds. Payment amount: ${payment_amount/1_000_000:.1f}M but only have ${current_cash/1_000_000:.1f}M"
            
            # Make payment
            new_balance = remaining_balance - payment_amount
            
            cursor.execute('''
                UPDATE loans 
                SET remaining_balance = ?
                WHERE id = ?
            ''', (new_balance, loan_id))
            
            # Update airline finances
            new_cash_balance = current_cash - payment_amount
            cursor.execute('''
                INSERT INTO airline_finances (date, cash_balance, revenue, expenses, profit_loss, notes)
                VALUES (?, ?, ?, ?, ?, ?)
            ''', (datetime.now().isoformat(), new_cash_balance, 0, payment_amount, 
                  -payment_amount, f"Loan payment: ${payment_amount/1_000_000:.1f}M"))
            
            # CRITICAL: Also deduct from player_profile.cash_balance (frontend reads from this table)
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance - ?
                WHERE id = 1
            ''', (payment_amount,))
            
            # Mark as paid off if balance is zero
            if new_balance <= 1000:  # Account for rounding (less than $1000 remaining)
                cursor.execute('''
                    UPDATE loans 
                    SET status = ?, remaining_balance = 0
                    WHERE id = ?
                ''', (LoanStatus.PAID_OFF.value, loan_id))
                message = f"Loan paid off! Final payment: ${payment_amount/1_000_000:.1f}M"
            else:
                message = f"Payment made: ${payment_amount/1_000_000:.1f}M. Remaining balance: ${new_balance/1_000_000:.1f}M"
            
            self._record_transaction(cursor, None, loan_id, TransactionType.LOAN_PAYMENT,
                                   payment_amount, message)
            
            conn.commit()
            return True, message
            
        except Exception as e:
            conn.rollback()
            return False, f"Payment failed: {str(e)}"
        finally:
            conn.close()
    
    # Interest and Maintenance
    def apply_hourly_loan_growth(self) -> Dict:
        """Apply hourly loan growth: each loan increases by 1000-2000M every real hour"""
        import random
        
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        growth_summary = {"loans_updated": 0, "total_growth": 0.0}
        
        try:
            # Get all active loans
            cursor.execute("SELECT * FROM loans WHERE status = ?", (LoanStatus.ACTIVE.value,))
            loans = cursor.fetchall()
            
            for loan in loans:
                loan_id, principal, remaining_balance, hourly_rate, monthly_payment, start_date, end_date, status, collateral_type, collateral_value = loan
                
                if remaining_balance > 0:
                    # Random growth between 1000-2000M (convert to dollars)
                    growth_millions = random.uniform(1000, 2000)  # 1000-2000M
                    growth_dollars = growth_millions * 1_000_000  # Convert to actual dollars
                    
                    new_balance = remaining_balance + growth_dollars
                    
                    # Cap at reasonable maximum to prevent overflow
                    MAX_LOAN_BALANCE = 1e15  # 1 quadrillion dollars max
                    if new_balance > MAX_LOAN_BALANCE:
                        new_balance = MAX_LOAN_BALANCE
                        growth_dollars = MAX_LOAN_BALANCE - remaining_balance
                        growth_millions = growth_dollars / 1_000_000
                    
                    # Update loan balance
                    cursor.execute('''
                        UPDATE loans 
                        SET remaining_balance = ?
                        WHERE id = ?
                    ''', (new_balance, loan_id))
                    
                    self._record_transaction(cursor, None, loan_id, TransactionType.INTEREST_CHARGED,
                                           growth_dollars, f"Hourly loan growth: +${growth_millions:.0f}M")
                    
                    growth_summary["loans_updated"] += 1
                    growth_summary["total_growth"] += growth_dollars
            
            conn.commit()
            
            # Check for bankruptcy after applying growth
            is_bankrupt, bankruptcy_message = self.check_bankruptcy()
            if is_bankrupt:
                growth_summary["bankruptcy_triggered"] = True
                growth_summary["bankruptcy_message"] = bankruptcy_message
            else:
                growth_summary["bankruptcy_triggered"] = False
            
            return growth_summary
            
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
    
    def check_bankruptcy(self) -> tuple[bool, str]:
        """Check if player is bankrupt (loans >$1000M and cash = $0)"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Get total outstanding loan balance
            cursor.execute('''
                SELECT SUM(remaining_balance) 
                FROM loans 
                WHERE status = ?
            ''', (LoanStatus.ACTIVE.value,))
            
            total_debt_row = cursor.fetchone()
            total_debt = total_debt_row[0] if total_debt_row and total_debt_row[0] else 0.0
            
            # Get current cash balance from airline_finances
            cursor.execute("SELECT cash_balance FROM airline_finances ORDER BY date DESC LIMIT 1")
            cash_row = cursor.fetchone()
            current_cash = cash_row[0] if cash_row else 0.0
            
            # Convert debt to millions for comparison
            total_debt_millions = total_debt / 1_000_000
            current_cash_millions = current_cash / 1_000_000
            
            # Check bankruptcy conditions: >$1000M debt AND $0 cash
            if total_debt_millions > 1000.0 and current_cash_millions <= 0.0:
                return True, f"BANKRUPTCY! Outstanding loans: ${total_debt_millions:,.0f}M with $0 cash remaining"
            
            return False, f"Financial status OK - Debt: ${total_debt_millions:,.0f}M, Cash: ${current_cash_millions:,.0f}M"
            
        except Exception as e:
            return False, f"Error checking bankruptcy: {str(e)}"
        finally:
            conn.close()
    
    def declare_bankruptcy(self) -> tuple[bool, str]:
        """Declare bankruptcy and reset the game"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Mark all loans as defaulted
            cursor.execute('''
                UPDATE loans 
                SET status = ? 
                WHERE status = ?
            ''', (LoanStatus.DEFAULTED.value, LoanStatus.ACTIVE.value))
            
            # Reset player cash to starting amount
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = 50000000
                WHERE id = 1
            ''', ())
            
            # Record bankruptcy transaction
            self._record_transaction(cursor, None, None, TransactionType.WITHDRAWAL,
                                   0, "BANKRUPTCY DECLARED - Game Reset")
            
            conn.commit()
            return True, "Bankruptcy declared! All loans defaulted. Game reset with $50M starting cash."
            
        except Exception as e:
            conn.rollback()
            return False, f"Failed to declare bankruptcy: {str(e)}"
        finally:
            conn.close()
            
    def calculate_daily_interest(self) -> Dict:
        """Calculate and apply daily interest to all accounts"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        interest_summary = {"accounts_updated": 0, "total_interest": 0.0}
        
        try:
            # Get all accounts
            cursor.execute("SELECT * FROM bank_accounts")
            accounts = cursor.fetchall()
            
            for account in accounts:
                account_id, account_type, balance, annual_rate, created_date, last_interest_date = account
                
                if balance > 0:
                    # Calculate daily interest
                    daily_rate = annual_rate / 365
                    daily_interest = balance * daily_rate
                    
                    # Apply interest
                    cursor.execute('''
                        UPDATE bank_accounts 
                        SET balance = balance + ?, last_interest_date = ?
                        WHERE id = ?
                    ''', (daily_interest, datetime.now().isoformat(), account_id))
                    
                    self._record_transaction(cursor, account_id, None, TransactionType.INTEREST_EARNED,
                                           daily_interest, f"Daily interest: {annual_rate*100:.2f}% APR")
                    
                    interest_summary["accounts_updated"] += 1
                    interest_summary["total_interest"] += daily_interest
            
            conn.commit()
            return interest_summary
            
        except Exception as e:
            conn.rollback()
            raise e
        finally:
            conn.close()
    
    # Helper Functions
    def _record_transaction(self, cursor, account_id: str, loan_id: str, 
                          transaction_type: TransactionType, amount: float, description: str):
        """Record a banking transaction"""
        import uuid
        transaction_id = str(uuid.uuid4())
        
        cursor.execute('''
            INSERT INTO banking_transactions (
                account_id, loan_id, transaction_type, amount, balance_after, transaction_date, description
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (account_id, loan_id, transaction_type.value, 
              amount, 0, datetime.now().isoformat(), description))
    
    def get_bank_summary(self) -> Dict:
        """Get comprehensive banking summary"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # Account summary
            cursor.execute('''
                SELECT account_type, COUNT(*), SUM(balance)
                FROM bank_accounts 
                GROUP BY account_type
            ''')
            accounts = cursor.fetchall()
            
            # Active loans summary
            cursor.execute('''
                SELECT COUNT(*), SUM(remaining_balance), AVG(interest_rate)
                FROM loans 
                WHERE status = ?
            ''', (LoanStatus.ACTIVE.value,))
            loans = cursor.fetchone()
            
            # Recent transactions
            cursor.execute('''
                SELECT transaction_type, SUM(amount), COUNT(*)
                FROM banking_transactions 
                WHERE transaction_date >= date('now', '-30 days')
                GROUP BY transaction_type
            ''')
            transactions = cursor.fetchall()
            
            return {
                "accounts": [{"type": acc[0], "count": acc[1], "total_balance": acc[2]} for acc in accounts],
                "loans": {
                    "active_count": loans[0] or 0,
                    "total_debt": loans[1] or 0.0,
                    "avg_interest_rate": loans[2] or 0.0
                },
                "recent_transactions": [{"type": tx[0], "total": tx[1], "count": tx[2]} for tx in transactions]
            }
            
        finally:
            conn.close()
    
    def get_all_loans(self) -> List[Loan]:
        """Get all loans"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM loans ORDER BY start_date DESC")
            rows = cursor.fetchall()
            
            return [Loan(
                id=row[0], principal_amount=row[1], remaining_balance=row[2],
                interest_rate=row[3], monthly_payment=row[4], start_date=row[5],
                end_date=row[6], status=row[7], collateral_type=row[8], 
                collateral_value=row[9]
            ) for row in rows]
            
        finally:
            conn.close()
    
    def get_all_accounts(self) -> List[BankAccount]:
        """Get all bank accounts"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            cursor.execute("SELECT * FROM bank_accounts ORDER BY created_date DESC")
            rows = cursor.fetchall()
            
            return [BankAccount(
                id=row[0], account_type=row[1], balance=row[2],
                interest_rate=row[3], created_date=row[4], last_interest_date=row[5]
            ) for row in rows]
            
        finally:
            conn.close()