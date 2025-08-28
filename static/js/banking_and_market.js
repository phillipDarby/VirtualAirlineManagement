// Banking and New Market System JavaScript

// Get real aircraft image URL
function getAircraftImageUrl(model) {
    const imageMap = {
        'A320': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Airbus_A320-232_-_TAM_PR-MBK.jpg/400px-Airbus_A320-232_-_TAM_PR-MBK.jpg',
        'A321': 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/A321-200_D-AIDG_LH_MUC.jpg/400px-A321-200_D-AIDG_LH_MUC.jpg',
        'A330-900neo': 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7a/Airbus_A330-941_Delta_Air_Lines_N401DZ.jpg/400px-Airbus_A330-941_Delta_Air_Lines_N401DZ.jpg',
        'A350-900': 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/67/A350-941_F-WXWB_MSN002_28jan14_LFBO.jpg/400px-A350-941_F-WXWB_MSN002_28jan14_LFBO.jpg',
        'A380': 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/A6-EDY_A380_Emirates_31-3-2013.jpg/400px-A6-EDY_A380_Emirates_31-3-2013.jpg',
        'A390': 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/A6-EDY_A380_Emirates_31-3-2013.jpg/400px-A6-EDY_A380_Emirates_31-3-2013.jpg',
        'B737-800': 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Southwest_Airlines_Boeing_737-8H4_N8642E.jpg/400px-Southwest_Airlines_Boeing_737-8H4_N8642E.jpg',
        'B777-200LR': 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Delta_Air_Lines_Boeing_777-232-LR_N704DK.jpg/400px-Delta_Air_Lines_Boeing_777-232-LR_N704DK.jpg',
        'B777-300ER': 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fe/Emirates_Boeing_777-31H-ER_A6-ECE_DXB_2015.jpg/400px-Emirates_Boeing_777-31H-ER_A6-ECE_DXB_2015.jpg',
        'B787-9': 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2b/Boeing_787-9_KLM_PH-BHA.jpg/400px-Boeing_787-9_KLM_PH-BHA.jpg',
        'B747-400': 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/Lufthansa_Boeing_747-430_D-ABVR.jpg/400px-Lufthansa_Boeing_747-430_D-ABVR.jpg'
    };
    
    return imageMap[model] || 'https://via.placeholder.com/200x120/4CAF50/ffffff?text=' + encodeURIComponent(model);
}

// =================== BANKING SYSTEM ===================

async function createBankAccount() {
    const accountType = prompt("Select account type:\n- savings (2.5% APR)\n- checking (0.1% APR)\n- high_yield (4.5% APR)", "savings");
    
    if (!accountType || !['savings', 'checking', 'high_yield'].includes(accountType)) {
        return;
    }
    
    const initialDeposit = prompt("How much do you want to deposit initially? (optional)", "0");
    const deposit = parseFloat(initialDeposit) || 0;
    
    try {
        const response = await fetch('/api/banking/create_account', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                account_type: accountType,
                initial_deposit: deposit
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ${data.message}`);
            loadBankingData();
        } else {
            alert(`❌ Failed to create account: ${data.message}`);
        }
    } catch (error) {
        console.error('Error creating bank account:', error);
        alert('Error creating bank account. Please try again.');
    }
}

async function applyForLoan() {
    const amount = prompt("How much do you want to borrow? (in millions, e.g., 50 = $50M)", "50");
    
    if (!amount || amount.trim() === "") {
        return;
    }
    
    const loanAmountInMillions = parseFloat(amount);
    
    // Input validation
    if (isNaN(loanAmountInMillions)) {
        alert("❌ Invalid input: Please enter a valid number (e.g., 50 for $50M)");
        return;
    }
    
    if (loanAmountInMillions <= 0) {
        alert("❌ Invalid amount: Loan amount must be greater than 0");
        return;
    }
    
    if (loanAmountInMillions < 1) {
        alert("❌ Minimum loan amount is $1M. Please enter at least 1.");
        return;
    }
    
    if (loanAmountInMillions > 10000) {
        alert("❌ Maximum loan amount is $10,000M ($10B). Please enter a smaller amount.");
        return;
    }
    
    // Convert millions to actual dollars for database storage
    const loanAmount = loanAmountInMillions * 1000000;
    
    // Simplified - use default values for other parameters
    const termMonths = 60; // Default 5 years
    const collateralType = "aircraft"; // Default collateral type
    const collateralValue = loanAmount; // Use loan amount as collateral value
    
    try {
        const response = await fetch('/api/banking/apply_loan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                amount: loanAmount,
                term_months: termMonths,
                collateral_type: collateralType,
                collateral_value: collateralValue
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ${data.message}`);
            loadBankingData();
            // Refresh economics display
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
        } else {
            alert(`❌ Loan application denied: ${data.message}`);
        }
    } catch (error) {
        console.error('Error applying for loan:', error);
        alert('Error applying for loan. Please try again.');
    }
}

async function makeLoanPayment(loanId, monthlyPayment) {
    const paymentOptions = [
        `Monthly payment ($${(monthlyPayment / 1000000).toFixed(2)}M)`,
        "Custom amount",
        "Pay off entire loan"
    ];
    
    const choice = prompt(
        `Select payment option:\n1. ${paymentOptions[0]}\n2. ${paymentOptions[1]}\n3. ${paymentOptions[2]}\n\nEnter choice (1-3):`,
        "1"
    );
    
    let paymentAmount = null;
    
    switch (choice) {
        case "1":
            paymentAmount = monthlyPayment;
            break;
        case "2":
            const customAmount = prompt("Enter payment amount (in millions, e.g., 5 = $5M):");
            const customAmountInMillions = parseFloat(customAmount);
            
            if (isNaN(customAmountInMillions) || customAmountInMillions <= 0) {
                alert("❌ Invalid payment amount. Please enter a positive number.");
                return;
            }
            
            if (customAmountInMillions > 10000) {
                alert("❌ Maximum payment amount is $10,000M. Please enter a smaller amount.");
                return;
            }
            
            paymentAmount = customAmountInMillions * 1000000;
            break;
        case "3":
            // Will use null to pay off entire loan
            paymentAmount = null;
            break;
        default:
            return;
    }
    
    try {
        const response = await fetch('/api/banking/pay_loan', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                loan_id: loanId,
                payment_amount: paymentAmount
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ${data.message}`);
            loadBankingData();
            // Refresh economics display
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
        } else {
            alert(`❌ Payment failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Error making loan payment:', error);
        alert('Error making loan payment. Please try again.');
    }
}

async function bankDeposit(accountId) {
    const amount = prompt("How much do you want to deposit?");
    const depositAmount = parseFloat(amount);
    
    if (!depositAmount || depositAmount <= 0) {
        return;
    }
    
    try {
        const response = await fetch('/api/banking/deposit', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                account_id: accountId,
                amount: depositAmount
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ${data.message}`);
            loadBankingData();
            // Refresh economics display
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
        } else {
            alert(`❌ Deposit failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Error making deposit:', error);
        alert('Error making deposit. Please try again.');
    }
}

async function bankWithdraw(accountId) {
    const amount = prompt("How much do you want to withdraw?");
    const withdrawAmount = parseFloat(amount);
    
    if (!withdrawAmount || withdrawAmount <= 0) {
        return;
    }
    
    try {
        const response = await fetch('/api/banking/withdraw', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                account_id: accountId,
                amount: withdrawAmount
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ${data.message}`);
            loadBankingData();
            // Refresh economics display
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
        } else {
            alert(`❌ Withdrawal failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Error making withdrawal:', error);
        alert('Error making withdrawal. Please try again.');
    }
}

async function loadBankingData() {
    try {
        // Load banking summary
        const summaryResponse = await fetch('/api/banking/summary');
        const summaryData = await summaryResponse.json();
        
        // Load accounts
        const accountsResponse = await fetch('/api/banking/accounts');
        const accountsData = await accountsResponse.json();
        
        // Load loans
        const loansResponse = await fetch('/api/banking/loans');
        const loansData = await loansResponse.json();
        
        // Update banking display
        updateBankingDisplay(summaryData.data, accountsData.accounts, loansData.loans);
        
    } catch (error) {
        console.error('Error loading banking data:', error);
    }
}

function updateBankingDisplay(summary, accounts, loans) {
    // Update summary stats
    const totalSavings = accounts?.reduce((sum, acc) => sum + acc.balance, 0) || 0;
    const activeLoansCount = loans?.filter(loan => loan.status === 'active').length || 0;
    const avgInterestRate = summary?.loans?.avg_interest_rate || 0;
    
    document.getElementById('total-savings').textContent = `$${totalSavings.toLocaleString()}`;
    document.getElementById('active-loans').textContent = activeLoansCount;
    document.getElementById('avg-interest').textContent = `${(avgInterestRate * 100).toFixed(2)}%`;
    
    // Update accounts list
    const accountsList = document.getElementById('bank-accounts-list');
    if (accounts && accounts.length > 0) {
        accountsList.innerHTML = accounts.map(account => `
            <div class="account-card">
                <div class="account-header">
                    <h6>${account.type.toUpperCase()} Account</h6>
                    <span class="account-balance">$${account.balance.toLocaleString()}</span>
                </div>
                <div class="account-details">
                    <p>Interest Rate: ${(account.interest_rate * 100).toFixed(2)}% APR</p>
                    <p>Created: ${new Date(account.created_date).toLocaleDateString()}</p>
                </div>
                <div class="account-actions">
                    <button class="btn btn-sm btn-success" onclick="bankDeposit('${account.id}')">
                        <i class="fas fa-plus"></i> Deposit
                    </button>
                    <button class="btn btn-sm btn-warning" onclick="bankWithdraw('${account.id}')">
                        <i class="fas fa-minus"></i> Withdraw
                    </button>
                </div>
            </div>
        `).join('');
    } else {
        accountsList.innerHTML = '<div class="no-data">No bank accounts yet</div>';
    }
    
    // Update loans list
    const loansList = document.getElementById('loans-list');
    if (loans && loans.length > 0) {
        loansList.innerHTML = loans.map(loan => `
            <div class="loan-card ${loan.status}">
                <div class="loan-header">
                    <h6>Loan #${loan.id.substring(0, 8)}</h6>
                    <span class="loan-status">${loan.status.toUpperCase()}</span>
                </div>
                <div class="loan-details">
                    <p>Principal: $${(loan.principal_amount / 1000000).toFixed(1)}M</p>
                    <p>Remaining: $${(loan.remaining_balance / 1000000).toFixed(1)}M</p>
                    <p>Interest Rate: ${(loan.interest_rate * 100).toFixed(2)}% APR</p>
                    <p>Monthly Payment: $${(loan.monthly_payment / 1000000).toFixed(2)}M</p>
                </div>
                ${loan.status === 'active' ? `
                    <div class="loan-actions">
                        <button class="btn btn-sm btn-primary" onclick="makeLoanPayment('${loan.id}', ${loan.monthly_payment})">
                            <i class="fas fa-credit-card"></i> Make Payment
                        </button>
                    </div>
                ` : ''}
            </div>
        `).join('');
    } else {
        loansList.innerHTML = '<div class="no-data">No loans yet</div>';
    }
}

// =================== NEW MARKET SYSTEM ===================

// All aircraft specifications from the database
const aircraftSpecs = {
    // === AIRBUS NARROW-BODY ===
    "A220-100": { manufacturer: "Airbus", category: "A220 Family", passengers: 135, range: 3450, speed: 454, price: 91.5 },
    "A220-300": { manufacturer: "Airbus", category: "A220 Family", passengers: 160, range: 3350, speed: 454, price: 109.0 },
    "A319": { manufacturer: "Airbus", category: "A320 Family", passengers: 156, range: 3750, speed: 447, price: 92.3 },
    "A320": { manufacturer: "Airbus", category: "A320 Family", passengers: 180, range: 3300, speed: 447, price: 110.7 },
    "A321": { manufacturer: "Airbus", category: "A320 Family", passengers: 220, range: 3200, speed: 454, price: 142.0 },
    "A321neo": { manufacturer: "Airbus", category: "A320 Family", passengers: 244, range: 4000, speed: 454, price: 149.5 },
    "A321XLR": { manufacturer: "Airbus", category: "A320 Family", passengers: 244, range: 4700, speed: 454, price: 165.0 },
    
    // === BOEING NARROW-BODY ===
    "B737-700": { manufacturer: "Boeing", category: "B737 Family", passengers: 149, range: 3010, speed: 453, price: 89.1 },
    "B737-800": { manufacturer: "Boeing", category: "B737 Family", passengers: 189, range: 2935, speed: 453, price: 106.1 },
    "B737-900": { manufacturer: "Boeing", category: "B737 Family", passengers: 220, range: 2800, speed: 453, price: 124.4 },
    "B737 MAX 7": { manufacturer: "Boeing", category: "B737 MAX Family", passengers: 172, range: 3850, speed: 453, price: 99.7 },
    "B737 MAX 8": { manufacturer: "Boeing", category: "B737 MAX Family", passengers: 210, range: 3550, speed: 453, price: 121.6 },
    "B737 MAX 9": { manufacturer: "Boeing", category: "B737 MAX Family", passengers: 220, range: 3300, speed: 453, price: 128.9 },
    "B737 MAX 10": { manufacturer: "Boeing", category: "B737 MAX Family", passengers: 230, range: 3100, speed: 453, price: 134.9 },
    
    // === AIRBUS WIDE-BODY ===
    "A330-200": { manufacturer: "Airbus", category: "A330 Family", passengers: 406, range: 7250, speed: 541, price: 238.0 },
    "A330-300": { manufacturer: "Airbus", category: "A330 Family", passengers: 440, range: 6350, speed: 541, price: 264.2 },
    "A330-800neo": { manufacturer: "Airbus", category: "A330 Family", passengers: 406, range: 8150, speed: 541, price: 259.9 },
    "A330-900neo": { manufacturer: "Airbus", category: "A330 Family", passengers: 440, range: 7200, speed: 541, price: 296.4 },
    "A340-200": { manufacturer: "Airbus", category: "A340 Family", passengers: 303, range: 8000, speed: 541, price: 175.0 },
    "A340-300": { manufacturer: "Airbus", category: "A340 Family", passengers: 440, range: 7300, speed: 541, price: 200.0 },
    "A340-500": { manufacturer: "Airbus", category: "A340 Family", passengers: 372, range: 9000, speed: 541, price: 261.8 },
    "A340-600": { manufacturer: "Airbus", category: "A340 Family", passengers: 475, range: 7900, speed: 541, price: 275.4 },
    "A350-900": { manufacturer: "Airbus", category: "A350 Family", passengers: 440, range: 8100, speed: 561, price: 317.4 },
    "A350-1000": { manufacturer: "Airbus", category: "A350 Family", passengers: 480, range: 8700, speed: 561, price: 366.5 },
    "A380": { manufacturer: "Airbus", category: "A380 Family", passengers: 853, range: 8000, speed: 560, price: 445.6 },
    
    // === BOEING WIDE-BODY ===
    "B767-200": { manufacturer: "Boeing", category: "B767 Family", passengers: 290, range: 6385, speed: 530, price: 197.4 },
    "B767-300": { manufacturer: "Boeing", category: "B767 Family", passengers: 350, range: 5990, speed: 530, price: 217.9 },
    "B767-400": { manufacturer: "Boeing", category: "B767 Family", passengers: 375, range: 5625, speed: 530, price: 229.5 },
    "B777-200": { manufacturer: "Boeing", category: "B777 Family", passengers: 440, range: 5240, speed: 560, price: 261.5 },
    "B777-200ER": { manufacturer: "Boeing", category: "B777 Family", passengers: 440, range: 7700, speed: 560, price: 286.0 },
    "B777-200LR": { manufacturer: "Boeing", category: "B777 Family", passengers: 440, range: 8555, speed: 560, price: 346.9 },
    "B777-300": { manufacturer: "Boeing", category: "B777 Family", passengers: 550, range: 5845, speed: 560, price: 320.2 },
    "B777-300ER": { manufacturer: "Boeing", category: "B777 Family", passengers: 550, range: 7370, speed: 560, price: 375.5 },
    "B777-8": { manufacturer: "Boeing", category: "B777X Family", passengers: 395, range: 8700, speed: 560, price: 410.2 },
    "B777-9": { manufacturer: "Boeing", category: "B777X Family", passengers: 425, range: 7285, speed: 560, price: 442.2 },
    "B787-8": { manufacturer: "Boeing", category: "B787 Family", passengers: 359, range: 7355, speed: 561, price: 248.3 },
    "B787-9": { manufacturer: "Boeing", category: "B787 Family", passengers: 406, range: 7635, speed: 561, price: 292.5 },
    "B787-10": { manufacturer: "Boeing", category: "B787 Family", passengers: 440, range: 6430, speed: 561, price: 338.4 },
    "B747-400": { manufacturer: "Boeing", category: "B747 Family", passengers: 660, range: 7260, speed: 567, price: 266.5 },
    "B747-8": { manufacturer: "Boeing", category: "B747 Family", passengers: 700, range: 8000, speed: 567, price: 418.4 },
    
    // === SPECIAL AIRCRAFT ===
    "A390": { manufacturer: "Airbus", category: "Ultra Aircraft", passengers: 1000000, range: 15000, speed: 700, price: 10000.0 }
};

function showA390Details() {
    alert(`🛫 AIRBUS A390 ULTRA SPECIFICATIONS 🛫

✈️ Model: A390 Ultra
🏭 Manufacturer: Airbus
👥 Passenger Capacity: 1,000,000 passengers
⛽ Fuel Range: 15,000 nautical miles
🚀 Cruise Speed: 700 knots
💰 Price: $10,000,000,000

🌟 SPECIAL FEATURES:
• Massive passenger capacity (1M seats)
• Ultra long range (15,000nm)
• Super fuel efficiency
• Can reach any destination globally
• The ultimate airline tycoon aircraft!

This aircraft offers unprecedented capacity and range!`);
}

async function buyA390() {
    const confirmed = confirm(`💸 PURCHASE CONFIRMATION 💸

Aircraft: Airbus A390 Ultra
Price: $10,000,000,000

This aircraft has:
✈️ UNLIMITED passenger capacity
🌍 UNLIMITED flight range
⚡ Super speed and efficiency

Do you want to purchase this ultimate aircraft?`);
    
    if (!confirmed) {
        return;
    }
    
    try {
        // Use the existing aircraft marketplace purchase system
        const response = await fetch('/api/purchase_aircraft', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: 'A390',
                financing_type: 'cash',
                down_payment: 10000000000 // $10B
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`🎉 CONGRATULATIONS! 🎉

You have successfully purchased the Airbus A390 Ultra!

✅ Aircraft delivered to your base airport
✅ $10,000,000,000 deducted from account
✅ Registration: ${data.aircraft_id || 'A390-ULTRA'}

The most powerful aircraft in your fleet is ready for service!`);
            
            // Refresh fleet and economics
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
            if (typeof window.enhancedAircraftManager?.loadEnhancedFleet === 'function') {
                window.enhancedAircraftManager.loadEnhancedFleet();
            }
        } else {
            alert(`❌ Purchase Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Error purchasing A390:', error);
        alert('Error purchasing aircraft. Please try again.');
    }
}

function confirmA390Purchase() {
    buyA390();
}

function loadMarketData() {
    alert(`🏪 NEW AIRCRAFT MARKET REFRESHED 🏪

Currently Available:
✈️ Airbus A390 Ultra - $10,000,000,000

🔄 Market data updated!
📊 Prices are current as of ${new Date().toLocaleString()}`);
}

// =================== INSTRUCTIONS FUNCTIONS ===================

function showBankingInstructions() {
    alert(`🏦 BANKING SYSTEM INSTRUCTIONS 🏦

💼 ACCOUNT TYPES:
• Savings Account (2.5% APR) - Earn interest on deposits
• Checking Account (0.1% APR) - Low interest, easy access
• High-Yield Account (4.5% APR) - Best interest rates

💰 HOW TO USE BANKING:
1️⃣ CREATE ACCOUNT: Click "Create Account" and choose type
2️⃣ DEPOSIT MONEY: Move cash from game to bank to earn interest
3️⃣ WITHDRAW MONEY: Take money from bank back to game cash
4️⃣ APPLY FOR LOANS: Get instant cash for expensive aircraft

💵 LOAN FEATURES:
• Base Rate: 8% APR (reduced with collateral)
• Collateral Discount: -2% APR for aircraft/property backing
• Large Loan Discount: -1% APR for loans over $100M
• Flexible Terms: Choose 12-120 months
• Early Payoff: Pay loans off early to save interest

📈 DAILY INTEREST:
• Interest compounds daily on all accounts
• Check back daily to see your money grow!
• Higher balance = more daily interest earned

💡 PRO TIPS:
• Use loans to buy expensive aircraft immediately
• Deposit excess cash to earn passive income
• High-yield accounts give best returns
• Pay loans early to save on interest costs`);
}

function showMarketInstructions() {
    alert(`🛒 NEW AIRCRAFT MARKET INSTRUCTIONS 🛒

✈️ AVAILABLE AIRCRAFT:
• All aircraft from A320 to A390 Ultra
• Real specifications and pricing
• Instant delivery to your base airport

🛫 AIRCRAFT CATEGORIES:
• Narrow Body: A320, A321, B737-800 (regional routes)
• Wide Body: A330, A350, B777, B787 (long-haul)
• Super Aircraft: A380 (853 passengers), A390 (1M)

💰 HOW TO PURCHASE:
1️⃣ LOAD ALL AIRCRAFT: See complete aircraft catalog
2️⃣ COMPARE SPECS: Check passenger capacity, range, price
3️⃣ PURCHASE: Buy with cash or apply for bank loan first
4️⃣ DELIVERY: Aircraft appears at your base airport instantly

📊 SPECIFICATIONS EXPLAINED:
• Passengers: Maximum capacity per flight
• Range: Maximum flight distance (nautical miles)
• Speed: Cruise speed affects flight time
• Price: Purchase cost in millions USD

🌟 SPECIAL AIRCRAFT:
• A380: 853 passenger capacity - world's largest passenger airliner!
• A390 ULTRA: Unlimited passengers and range!
• Perfect for maximizing profits on any route

💡 FINANCING TIPS:
• Use banking system for loans if short on cash
• Expensive aircraft generate more revenue
• A390 can fly anywhere with 1M passengers
• Consider range vs route requirements`);
}

// =================== ALL AIRCRAFT MARKET FUNCTIONS ===================

let filteredAircraftSpecs = {};

function applyFilters() {
    const manufacturerFilter = document.getElementById('manufacturer-filter')?.value;
    const categoryFilter = document.getElementById('category-filter')?.value;
    const priceFilter = document.getElementById('price-filter')?.value;
    const ageFilter = document.getElementById('age-filter')?.value;
    
    filteredAircraftSpecs = {};
    
    Object.entries(aircraftSpecs).forEach(([model, specs]) => {
        // Apply manufacturer filter
        if (manufacturerFilter && specs.manufacturer !== manufacturerFilter) {
            return;
        }
        
        // Apply model filter
        if (categoryFilter && model !== categoryFilter) {
            return;
        }
        
        // Apply price filter - fix the comparison logic
        if (priceFilter) {
            const maxPrice = parseInt(priceFilter);
            if (specs.price > maxPrice) {
                return;
            }
        }
        
        // Aircraft passed all filters (age will be applied in loadAllAircraft since we generate random ages there)
        filteredAircraftSpecs[model] = specs;
    });
    
    console.log(`🔍 Filters applied: ${Object.keys(filteredAircraftSpecs).length} aircraft match criteria`);
    loadAllAircraft();
}

function clearAllMarketFilters() {
    // Clear all filter selections
    const manufacturerFilter = document.getElementById('manufacturer-filter');
    const categoryFilter = document.getElementById('category-filter');
    const priceFilter = document.getElementById('price-filter');
    const ageFilter = document.getElementById('age-filter');
    
    if (manufacturerFilter) manufacturerFilter.value = '';
    if (categoryFilter) categoryFilter.value = '';
    if (priceFilter) priceFilter.value = '';
    if (ageFilter) ageFilter.value = '';
    
    // Clear filtered specs and reload all aircraft
    filteredAircraftSpecs = {};
    loadAllAircraft();
    
    console.log('🧹 All market filters cleared');
}

function loadAllAircraft() {
    const marketGrid = document.getElementById('aircraft-market-grid');
    const ageFilter = document.getElementById('age-filter')?.value;
    
    let aircraftHTML = '';
    
    // Use filtered specs if filters are applied, otherwise use all specs
    const specsToShow = Object.keys(filteredAircraftSpecs).length > 0 ? filteredAircraftSpecs : aircraftSpecs;
    
    Object.entries(specsToShow).forEach(([model, specs]) => {
        // Generate random age between 0-30 years
        const aircraftAge = Math.random() * 30;
        
        // Apply age filter
        if (ageFilter) {
            const maxAge = parseInt(ageFilter);
            if (aircraftAge > maxAge) {
                return; // Skip this aircraft if it's too old
            }
        }
        
        const passengerDisplay = specs.passengers >= 999999999 ? "1M" : specs.passengers.toLocaleString();
        const rangeDisplay = specs.range >= 999999999 ? "15,000 nm" : `${specs.range.toLocaleString()} nm`;
        const priceDisplay = `$${(specs.price * 1000000).toLocaleString()}.00`;
        const priceUSD = specs.price * 1000000; // Convert millions to actual price
        
        aircraftHTML += `
            <div class="aircraft-card" data-model="${model}">
                <div class="aircraft-header">
                    <h3>${model}</h3>
                    <span class="aircraft-category">${specs.category}</span>
                </div>
                
                <div class="aircraft-image">
                    <img src="${getAircraftImageUrl(model)}" class="aircraft-photo" alt="${model}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block'">
                    <i class="fas fa-plane aircraft-icon" style="display: none;"></i>
                    <span class="manufacturer">${specs.manufacturer}</span>
                </div>
                
                <div class="aircraft-specs">
                    <div class="spec-row">
                        <span class="spec-label">👥 Passengers:</span>
                        <span class="spec-value">${passengerDisplay}</span>
                    </div>
                    <div class="spec-row">
                        <span class="spec-label">🌍 Range:</span>
                        <span class="spec-value">${rangeDisplay}</span>
                    </div>
                    <div class="spec-row">
                        <span class="spec-label">⚡ Speed:</span>
                        <span class="spec-value">${specs.speed} kts</span>
                    </div>
                    <div class="spec-row">
                        <span class="spec-label">📅 Age:</span>
                        <span class="spec-value">${aircraftAge.toFixed(1)} years</span>
                    </div>
                    <div class="spec-row">
                        <span class="spec-label">💰 Price:</span>
                        <span class="spec-value">${priceDisplay}</span>
                    </div>
                </div>
                
                <div class="aircraft-actions">
                    <button class="btn btn-primary btn-sm" onclick="showAircraftDetails('${model}')">
                        <i class="fas fa-info-circle"></i> Details
                    </button>
                    <button class="btn btn-success btn-purchase-aircraft" onclick="purchaseAircraft('${model}', ${priceUSD})">
                        <i class="fas fa-shopping-cart"></i> Buy ${priceDisplay}
                    </button>
                </div>
            </div>
        `;
    });
    
    marketGrid.innerHTML = aircraftHTML;
}

function showAircraftDetails(model) {
    const specs = aircraftSpecs[model];
    if (!specs) return;
    
    const passengerDisplay = specs.passengers >= 999999999 ? "UNLIMITED" : specs.passengers.toLocaleString();
    const rangeDisplay = specs.range >= 999999999 ? "UNLIMITED nautical miles" : `${specs.range.toLocaleString()} nautical miles`;
    
    let specialFeatures = "";
    if (model === "A390") {
        specialFeatures = `
🌟 ULTRA FEATURES:
• Infinite passenger capacity
• Unlimited flight range
• Breaks all conventional limits
• Ultimate profit potential
• Can fly any route instantly`;
    } else if (model === "A380") {
        specialFeatures = `
🌟 SUPER FEATURES:
• 100 million passenger capacity
• Extreme profit potential
• Perfect for high-demand routes
• Massive fuel efficiency`;
    } else {
        specialFeatures = `
🌟 FEATURES:
• Reliable ${specs.manufacturer} engineering
• Optimal for ${specs.category.toLowerCase()} operations
• Proven track record
• Efficient fuel consumption`;
    }
    
    alert(`✈️ ${model} SPECIFICATIONS ✈️

🏭 Manufacturer: ${specs.manufacturer}
📂 Category: ${specs.category}
👥 Passenger Capacity: ${passengerDisplay}
🌍 Maximum Range: ${rangeDisplay}
⚡ Cruise Speed: ${specs.speed} knots
💰 Purchase Price: $${(specs.price * 1000000).toLocaleString()}.00

${specialFeatures}

💡 Perfect for building your airline empire!`);
}

async function purchaseAircraft(model, price) {
    const specs = aircraftSpecs[model];
    const confirmed = confirm(`💸 PURCHASE CONFIRMATION 💸

Aircraft: ${specs.manufacturer} ${model}
Category: ${specs.category}
Passengers: ${specs.passengers >= 999999999 ? "UNLIMITED" : specs.passengers.toLocaleString()}
Range: ${specs.range >= 999999999 ? "UNLIMITED nm" : specs.range.toLocaleString() + " nm"}
Price: $${price.toLocaleString()}.00

Do you want to purchase this aircraft?`);
    
    if (!confirmed) return;
    
    try {
        console.log(`🛒 Purchasing ${model} for $${price.toLocaleString()}`);
        
        const response = await fetch('/api/purchase_aircraft', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: model,
                financing_type: 'cash',
                down_payment: price
            })
        });
        
        console.log('📡 Purchase response status:', response.status);
        
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }
        
        const data = await response.json();
        console.log('📊 Purchase response data:', data);
        
        if (data.success) {
            alert(`🎉 PURCHASE SUCCESSFUL! 🎉

${specs.manufacturer} ${model} has been delivered to your base airport!

✅ Aircraft ID: ${data.aircraft_id || model + '-' + Date.now()}
✅ Cost: $${price.toLocaleString()}.00
✅ Status: Ready for operations

Check your Fleet tab to see your new aircraft!`);
            
            // Refresh displays
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
            if (typeof window.enhancedAircraftManager?.loadEnhancedFleet === 'function') {
                window.enhancedAircraftManager.loadEnhancedFleet();
            }
        } else {
            alert(`❌ Purchase Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('❌ Error purchasing aircraft:', error);
        alert(`❌ Error purchasing aircraft: ${error.message}\n\nPlease check the console for details and try again.`);
    }
}

function showPurchaseOptions() {
    alert(`💳 PURCHASE OPTIONS 💳

💰 PAYMENT METHODS:
1️⃣ Cash Purchase - Pay full amount immediately
2️⃣ Bank Loan - Apply for financing first
3️⃣ Mixed - Use savings + loan combination

💡 FINANCING TIPS:
• Check your cash balance first
• Apply for loans in Banking tab if needed
• Loans give you instant buying power
• Consider monthly payments vs full price

🎯 PURCHASE PROCESS:
1. Load all aircraft to see options
2. Compare specifications and prices  
3. Ensure you have enough funds or apply for loan
4. Click "Buy" button on desired aircraft
5. Aircraft delivers instantly to base airport

💵 PAYMENT PRIORITY:
• System uses cash first
• Shows error if insufficient funds
• Use Banking tab to get loans for expensive aircraft`);
}

function compareAircraft() {
    alert(`📊 AIRCRAFT COMPARISON GUIDE 📊

💼 NARROW BODY (Regional/Domestic):
• A320: 180 pax, 3,300nm, $110.7M - Reliable workhorse
• A321: 220 pax, 3,200nm, $118.3M - Higher capacity
• B737-800: 189 pax, 2,935nm, $106.1M - Most affordable

🌍 WIDE BODY (Long-Haul/International):
• A330-900neo: 287 pax, 7,200nm, $296M - Modern efficiency
• B787-9: 296 pax, 7,635nm, $292.5M - Best range/price
• A350-900: 325 pax, 8,100nm, $317.4M - Premium comfort
• B777-200LR: 317 pax, 9,420nm, $346.9M - Ultra long range
• B777-300ER: 396 pax, 7,825nm, $375.5M - Highest capacity

🚀 SUPER AIRCRAFT (Ultimate):
• A380: 853 pax, 8,000nm, $445.6M - World's largest airliner
• A390 ULTRA: 1M pax, 15,000nm, $10,000M - Ultra capacity & range!

🎯 SELECTION GUIDE:
• Short routes: A320, A321, B737-800
• Long routes: B787-9, A350-900, B777-200LR  
• High traffic: B777-300ER, A380
• Ultimate profit: A390 (1M passengers!)

💡 The A390 Ultra is the best investment - 1M seat capacity means maximum revenue on any route!`);
}

// Initialize banking data when the banking tab is first opened
document.addEventListener('DOMContentLoaded', function() {
    // Add event listener for tab switching
    const bankingTabButton = document.querySelector('[data-tab="banking"]');
    if (bankingTabButton) {
        bankingTabButton.addEventListener('click', function() {
            // Load banking data when tab is opened
            setTimeout(loadBankingData, 100);
        });
    }
    
    // Add event listener for new market tab
    const newMarketTabButton = document.querySelector('[data-tab="newmarket"]');
    if (newMarketTabButton) {
        newMarketTabButton.addEventListener('click', function() {
            // Load market data when tab is opened
            setTimeout(loadMarketData, 100);
        });
    }
});