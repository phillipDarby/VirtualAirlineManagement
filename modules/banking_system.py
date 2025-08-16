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
        """Apply for a loan"""
        import uuid
        
        if amount <= 0:
            return False, "Loan amount must be positive", None
        
        # Calculate interest rate based on amount and collateral
        base_rate = 0.08  # 8% base annual rate
        if collateral_type:
            base_rate -= 0.02  # 2% discount for collateral
        if amount > 100000000:  # $100M+
            base_rate -= 0.01  # 1% discount for large loans
        
        # Calculate monthly payment
        monthly_rate = base_rate / 12
        monthly_payment = amount * (monthly_rate * (1 + monthly_rate)**term_months) / ((1 + monthly_rate)**term_months - 1)
        
        loan_id = str(uuid.uuid4())
        now = datetime.now()
        end_date = now + timedelta(days=term_months * 30)
        
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            cursor.execute('''
                INSERT INTO loans (
                    id, principal_amount, remaining_balance, interest_rate,
                    monthly_payment, start_date, end_date, status,
                    collateral_type, collateral_value
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (loan_id, amount, amount, base_rate, monthly_payment,
                  now.isoformat(), end_date.isoformat(), LoanStatus.ACTIVE.value,
                  collateral_type, collateral_value))
            
            # Add loan amount to player's cash
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance + ?
                WHERE id = 1
            ''', (amount,))
            
            self._record_transaction(cursor, None, loan_id, TransactionType.LOAN_DISBURSEMENT,
                                   amount, f"Loan disbursement: ${amount:,.2f} at {base_rate*100:.2f}% APR")
            
            conn.commit()
            return True, f"Loan approved! ${amount:,.2f} at {base_rate*100:.2f}% APR, Monthly payment: ${monthly_payment:,.2f}", loan_id
            
        except Exception as e:
            conn.rollback()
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
            
            # Check player has enough money
            cursor.execute("SELECT cash_balance FROM player_profile WHERE id = 1")
            balance_row = cursor.fetchone()
            if not balance_row or balance_row[0] < payment_amount:
                return False, f"Insufficient funds. Payment amount: ${payment_amount:,.2f}"
            
            # Make payment
            new_balance = remaining_balance - payment_amount
            
            cursor.execute('''
                UPDATE loans 
                SET remaining_balance = ?
                WHERE id = ?
            ''', (new_balance, loan_id))
            
            cursor.execute('''
                UPDATE player_profile 
                SET cash_balance = cash_balance - ?
                WHERE id = 1
            ''', (payment_amount,))
            
            # Mark as paid off if balance is zero
            if new_balance <= 0.01:  # Account for floating point precision
                cursor.execute('''
                    UPDATE loans 
                    SET status = ?, remaining_balance = 0
                    WHERE id = ?
                ''', (LoanStatus.PAID_OFF.value, loan_id))
                message = f"Loan paid off! Final payment: ${payment_amount:,.2f}"
            else:
                message = f"Payment made: ${payment_amount:,.2f}. Remaining balance: ${new_balance:,.2f}"
            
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
                id, account_id, loan_id, transaction_type, amount, description, transaction_date
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ''', (transaction_id, account_id, loan_id, transaction_type.value, 
              amount, description, datetime.now().isoformat()))
    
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