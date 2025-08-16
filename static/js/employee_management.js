// Employee Management System JavaScript

// =================== EMPLOYEE SYSTEM ===================

async function loadEmployeeData() {
    try {
        // Initialize auto-management switch state
        const toggle = document.getElementById('autoManagementToggle');
        if (toggle) {
            toggle.checked = managementServiceActive;
        }
        // Load employee statistics
        const statsResponse = await fetch('/api/employees/stats');
        const statsData = await statsResponse.json();
        
        // Load all employees
        const employeesResponse = await fetch('/api/employees');
        const employeesData = await employeesResponse.json();
        
        // Update displays
        updateEmployeeStats(statsData.stats);
        updateEmployeeList(employeesData.employees);
        
    } catch (error) {
        console.error('Error loading employee data:', error);
        alert('Error loading employee data. Please try again.');
    }
}

function updateEmployeeStats(stats) {
    document.getElementById('total-employees').textContent = stats.total_employees || 0;
    document.getElementById('monthly-payroll').textContent = `$${(stats.total_monthly_salary || 0).toLocaleString()}`;
    document.getElementById('avg-satisfaction').textContent = `${Math.round(stats.average_satisfaction || 0)}%`;
    document.getElementById('avg-productivity').textContent = `${Math.round(stats.average_productivity || 0)}%`;
}

function formatRole(role) {
    const roleMap = {
        'mechanic': 'Mechanic',
        'air_traffic_controller': 'Air Traffic Controller',
        'customer_service': 'Customer Service',
        'manager': 'Manager',
        'ceo': 'CEO',
        
        // Aircraft-specific pilots
        'pilot_a220': 'A220 Family Pilot',
        'pilot_a320': 'A320 Family Pilot',
        'pilot_a330': 'A330 Family Pilot',
        'pilot_a340': 'A340 Pilot',
        'pilot_a350': 'A350 Pilot',
        'pilot_a380': 'A380 Pilot',
        'pilot_a390': 'A390 Future Pilot',
        'pilot_b737': 'B737 Family Pilot',
        'pilot_b737max': 'B737 MAX Pilot',
        'pilot_b747': 'B747 Pilot',
        'pilot_b767': 'B767 Pilot',
        'pilot_b777': 'B777 Family Pilot',
        'pilot_b787': 'B787 Dreamliner Pilot',
        'pilot_crj': 'CRJ Regional Pilot',
        'pilot_erj': 'ERJ Regional Pilot',
        'pilot_dhc8': 'DHC-8 Turboprop Pilot',
        
        // Aircraft-specific co-pilots
        'copilot_a220': 'A220 Family Co-Pilot',
        'copilot_a320': 'A320 Family Co-Pilot',
        'copilot_a330': 'A330 Family Co-Pilot',
        'copilot_a340': 'A340 Co-Pilot',
        'copilot_a350': 'A350 Co-Pilot',
        'copilot_a380': 'A380 Co-Pilot',
        'copilot_a390': 'A390 Future Co-Pilot',
        'copilot_b737': 'B737 Family Co-Pilot',
        'copilot_b737max': 'B737 MAX Co-Pilot',
        'copilot_b747': 'B747 Co-Pilot',
        'copilot_b767': 'B767 Co-Pilot',
        'copilot_b777': 'B777 Family Co-Pilot',
        'copilot_b787': 'B787 Dreamliner Co-Pilot',
        'copilot_crj': 'CRJ Regional Co-Pilot',
        'copilot_erj': 'ERJ Regional Co-Pilot',
        'copilot_dhc8': 'DHC-8 Turboprop Co-Pilot',
        
        // Aircraft-specific cabin crew
        'cabin_crew_a220': 'A220 Family Cabin Crew',
        'cabin_crew_a320': 'A320 Family Cabin Crew',
        'cabin_crew_a330': 'A330 Family Cabin Crew',
        'cabin_crew_a340': 'A340 Cabin Crew',
        'cabin_crew_a350': 'A350 Cabin Crew',
        'cabin_crew_a380': 'A380 Cabin Crew',
        'cabin_crew_a390': 'A390 Future Cabin Crew',
        'cabin_crew_b737': 'B737 Family Cabin Crew',
        'cabin_crew_b737max': 'B737 MAX Cabin Crew',
        'cabin_crew_b747': 'B747 Cabin Crew',
        'cabin_crew_b767': 'B767 Cabin Crew',
        'cabin_crew_b777': 'B777 Family Cabin Crew',
        'cabin_crew_b787': 'B787 Dreamliner Cabin Crew',
        'cabin_crew_crj': 'CRJ Regional Cabin Crew',
        'cabin_crew_erj': 'ERJ Regional Cabin Crew',
        'cabin_crew_dhc8': 'DHC-8 Turboprop Cabin Crew',
        
        // Aircraft-specific ground crew
        'ground_crew_a220': 'A220 Family Ground Crew',
        'ground_crew_a320': 'A320 Family Ground Crew',
        'ground_crew_a330': 'A330 Family Ground Crew',
        'ground_crew_a340': 'A340 Ground Crew',
        'ground_crew_a350': 'A350 Ground Crew',
        'ground_crew_a380': 'A380 Ground Crew',
        'ground_crew_a390': 'A390 Future Ground Crew',
        'ground_crew_b737': 'B737 Family Ground Crew',
        'ground_crew_b737max': 'B737 MAX Ground Crew',
        'ground_crew_b747': 'B747 Ground Crew',
        'ground_crew_b767': 'B767 Ground Crew',
        'ground_crew_b777': 'B777 Family Ground Crew',
        'ground_crew_b787': 'B787 Dreamliner Ground Crew',
        'ground_crew_crj': 'CRJ Regional Ground Crew',
        'ground_crew_erj': 'ERJ Regional Ground Crew',
        'ground_crew_dhc8': 'DHC-8 Turboprop Ground Crew'
    };
    return roleMap[role] || role;
}

function formatStatus(status) {
    const statusMap = {
        'available': '✅ Available',
        'working': '🔄 Working',
        'on_break': '☕ On Break',
        'vacation': '🏖️ Vacation',
        'sick': '🤒 Sick',
        'training': '📚 Training'
    };
    return statusMap[status] || status;
}

async function showHireDialog() {
    try {
        // Get available roles
        const rolesResponse = await fetch('/api/employees/roles');
        const rolesData = await rolesResponse.json();
        
        if (!rolesData.success) {
            alert('Error loading employee roles');
            return;
        }
        
        // Create role selection dialog
        const roleOptions = rolesData.roles.map(role => 
            `${formatRole(role.role)} - $${role.base_salary.toLocaleString()}/month (Training: $${role.training_cost.toLocaleString()})`
        );
        
        const selectedRoleIndex = prompt(`Select employee role to hire:

${roleOptions.map((option, index) => `${index + 1}. ${option}`).join('\\n')}

Enter number (1-${roleOptions.length}):`);
        
        if (!selectedRoleIndex || selectedRoleIndex < 1 || selectedRoleIndex > roleOptions.length) {
            return;
        }
        
        const selectedRole = rolesData.roles[parseInt(selectedRoleIndex) - 1];
        
        // Ask for location
        const location = prompt('Enter airport location for employee (e.g., JFK, LAX, LHR):', 'JFK');
        if (!location) return;
        
        // Confirm hiring
        const confirmed = confirm(`Hire ${formatRole(selectedRole.role)}?

Base Salary: $${selectedRole.base_salary.toLocaleString()}/month
Training Cost: $${selectedRole.training_cost.toLocaleString()}
Total Cost: $${(selectedRole.base_salary + selectedRole.training_cost).toLocaleString()}
Location: ${location}

${selectedRole.description}`);
        
        if (!confirmed) return;
        
        // Hire employee
        await hireEmployee(selectedRole.role, location);
        
    } catch (error) {
        console.error('Error in hire dialog:', error);
        alert('Error displaying hire dialog. Please try again.');
    }
}

async function hireEmployee(role, location, silent = false) {
    try {
        const response = await fetch('/api/employees/hire', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                role: role,
                location: location
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            if (!silent) {
                alert(`✅ ${data.message}

Employee Details:
• Name: ${data.employee.name}
• Role: ${formatRole(data.employee.role)}
• Skill Level: ${data.employee.skill_level}/10
• Monthly Salary: $${data.employee.monthly_salary.toLocaleString()}
• Location: ${data.employee.location}`);
            }
            
            // Always refresh employee data after hiring
            await loadEmployeeData();
            
            // Refresh economics display to update employee count
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
            
            // Also update the economics display manually to fix the count
            if (window.tracker && window.tracker.updateFinancialInfo) {
                window.tracker.updateFinancialInfo();
            }
            
            return data;
        } else {
            if (!silent) {
                alert(`❌ Hiring Failed: ${data.message}`);
            }
            throw new Error(data.message);
        }
    } catch (error) {
        console.error('Error hiring employee:', error);
        if (!silent) {
            alert('Error hiring employee. Please try again.');
        }
        throw error;
    }
}

async function fireEmployee(employeeId, employeeName) {
    const confirmed = confirm(`Fire ${employeeName}?

This will:
• Remove them from your workforce
• Pay 1 month severance
• Cannot be undone

Are you sure you want to proceed?`);
    
    if (!confirmed) return;
    
    try {
        const response = await fetch('/api/employees/fire', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                employee_id: employeeId
            })
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ ${data.message}`);
            
            // Refresh employee data
            await loadEmployeeData();
            
            // Refresh economics display to update employee count
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
            
            // Force update the main economics display to show new employee count
            if (window.tracker && window.tracker.updateFinancialInfo) {
                window.tracker.updateFinancialInfo();
            }
        } else {
            alert(`❌ Failed to fire employee: ${data.message}`);
        }
    } catch (error) {
        console.error('Error firing employee:', error);
        alert('Error firing employee. Please try again.');
    }
}

async function payAllSalaries() {
    const confirmed = confirm(`Pay monthly salaries to all employees?

This will deduct the total monthly payroll from your cash balance.

Continue with payroll?`);
    
    if (!confirmed) return;
    
    try {
        const response = await fetch('/api/employees/payroll', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            }
        });
        
        const data = await response.json();
        
        if (data.success) {
            alert(`✅ Payroll Complete!

${data.message}

Payment Details:
${data.payment_details.join('\\n')}`);
            
            // Refresh economics display
            if (typeof updateEconomics === 'function') {
                updateEconomics();
            }
        } else {
            alert(`❌ Payroll Failed: ${data.message}`);
        }
    } catch (error) {
        console.error('Error processing payroll:', error);
        alert('Error processing payroll. Please try again.');
    }
}

function showEmployeeInstructions() {
    alert(`👥 EMPLOYEE MANAGEMENT INSTRUCTIONS 👥

🏢 AIRCRAFT TYPE-SPECIFIC CREW SYSTEM:
• Each aircraft requires TYPE-RATED pilots
• Pilots need specific certification for each aircraft family
• A320 pilots cannot fly B777 without additional training
• Realistic airline operations with type ratings

✈️ AIRCRAFT-SPECIFIC PILOT REQUIREMENTS:
🎯 A320 FAMILY (A320, A321, A321neo): A320 Family Pilots
🎯 A330 FAMILY (A330-200, A330-300, A330-900neo): A330 Family Pilots  
🎯 A350: A350 Pilots (Next-Generation)
🎯 A380: A380 Pilots (Super-Jumbo Elite)
🎯 B737 FAMILY (B737-700, B737-800, B737-900): B737 Family Pilots
🎯 B737 MAX FAMILY: B737 MAX Pilots (Latest Generation)
🎯 B777 FAMILY (B777-200, B777-200LR, B777-300ER): B777 Family Pilots
🎯 B787 FAMILY (B787-8, B787-9): B787 Dreamliner Pilots

💰 PILOT SALARIES BY AIRCRAFT TYPE:
• Regional Pilots (CRJ, ERJ): $11,000-$12,000/month
• Narrow Body Pilots (A320, B737): $15,000-$16,000/month
• Wide Body Pilots (A330, B767, B787): $17,000-$20,000/month
• Super Jumbo Pilots (A380, B747): $22,000-$25,000/month

🎓 TYPE RATING TRAINING COSTS:
• Regional Aircraft: $20,000-$25,000 per pilot
• Narrow Body: $35,000-$40,000 per pilot
• Wide Body: $45,000-$55,000 per pilot
• Super Jumbo: $65,000-$75,000 per pilot

👨‍✈️ OTHER CREW ROLES:
• Flight Attendant ($4,500/month) - Cabin crew for passenger service
• Mechanic ($7,500/month) - Aircraft maintenance specialists
• Ground Crew ($3,500/month) - Baggage, refueling, marshaling
• Air Traffic Controller ($9,000/month) - Flight coordination
• Customer Service ($3,000/month) - Ticketing and support
• Manager ($12,000/month) - Department management

🤖 HR APPROVAL SYSTEM:
• Auto-management requests approval before hiring
• Detailed justification for each hiring decision
• Complete cost analysis (salary + training)
• Fleet analysis and crew requirement breakdown
• You approve or reject each hiring request

🎯 REALISTIC OPERATIONS:
• Buy A320 → Need A320 Family Pilots
• Buy A380 → Need A380 Super-Jumbo Pilots  
• Different aircraft = Different pilot requirements
• Higher training costs for complex aircraft

💡 STRATEGIC ADVICE:
• Consider pilot training costs when buying aircraft
• Larger/complex aircraft = more expensive pilots
• Fleet diversity increases pilot training requirements
• Auto-management calculates exact crew needs per aircraft type`);
}

async function showCrewRequirements() {
    try {
        // Get current fleet data
        const fleetResponse = await fetch('/api/enhanced_aircraft');
        const fleetData = await fleetResponse.json();
        
        if (!fleetData.success) {
            alert('❌ Failed to get fleet data');
            return;
        }
        
        const aircraft = fleetData.aircraft || [];
        
        if (aircraft.length === 0) {
            alert('📭 No aircraft in fleet\n\nPurchase aircraft from the marketplace to see crew requirements.');
            return;
        }
        
        // Calculate crew requirements
        const crewRequirements = calculateCrewRequirements(aircraft);
        
        // Get current employee stats
        const statsResponse = await fetch('/api/employees/stats');
        const statsData = await statsResponse.json();
        const roleBreakdown = statsData.success ? (statsData.stats.roles_breakdown || {}) : {};
        
        // Build detailed breakdown
        let detailsText = `✈️ FLEET CREW REQUIREMENTS (${aircraft.length} Aircraft)\n\n`;
        
        // Add aircraft breakdown
        const aircraftByType = {};
        aircraft.forEach(plane => {
            const type = plane.model;
            if (!aircraftByType[type]) aircraftByType[type] = [];
            aircraftByType[type].push(plane);
        });
        
        Object.entries(aircraftByType).forEach(([type, planes]) => {
            const specs = getAircraftCrewSpecs(type);
            detailsText += `${type} (${planes.length}x):\n`;
            detailsText += `  • ${specs.pilots * planes.length} Pilots, ${specs.copilots * planes.length} Co-Pilots\n`;
            detailsText += `  • ${specs.flightAttendants * planes.length} Flight Attendants\n`;
            detailsText += `  • ${specs.mechanics * planes.length} Mechanics, ${specs.groundCrew * planes.length} Ground Crew\n\n`;
        });
        
        // Add total requirements vs current staff
        detailsText += `📊 TOTAL REQUIREMENTS vs CURRENT STAFF:\n\n`;
        
        const baseReqs = { air_traffic_controller: 2, customer_service: 3, manager: 1 };
        const totalReqs = { ...crewRequirements, ...baseReqs };
        
        // Group and display aircraft-specific crew
        const pilotTypes = Object.keys(totalReqs).filter(key => key.startsWith('pilot_'));
        const copilotTypes = Object.keys(totalReqs).filter(key => key.startsWith('copilot_'));
        const cabinCrewTypes = Object.keys(totalReqs).filter(key => key.startsWith('cabin_crew_'));
        const groundCrewTypes = Object.keys(totalReqs).filter(key => key.startsWith('ground_crew_'));
        
        if (pilotTypes.length > 0) {
            detailsText += `👨‍✈️ AIRCRAFT-SPECIFIC PILOTS:\n`;
            pilotTypes.forEach(role => {
                const required = totalReqs[role] || 0;
                const current = roleBreakdown[role] || 0;
                const status = current >= required ? '✅' : '❌';
                detailsText += `${status} ${formatRole(role)}: ${current}/${required}\n`;
            });
            detailsText += `\n`;
        }
        
        if (copilotTypes.length > 0) {
            detailsText += `👨‍✈️ AIRCRAFT-SPECIFIC CO-PILOTS:\n`;
            copilotTypes.forEach(role => {
                const required = totalReqs[role] || 0;
                const current = roleBreakdown[role] || 0;
                const status = current >= required ? '✅' : '❌';
                detailsText += `${status} ${formatRole(role)}: ${current}/${required}\n`;
            });
            detailsText += `\n`;
        }
        
        if (cabinCrewTypes.length > 0) {
            detailsText += `🛩️ AIRCRAFT-SPECIFIC CABIN CREW:\n`;
            cabinCrewTypes.forEach(role => {
                const required = totalReqs[role] || 0;
                const current = roleBreakdown[role] || 0;
                const status = current >= required ? '✅' : '❌';
                detailsText += `${status} ${formatRole(role)}: ${current}/${required}\n`;
            });
            detailsText += `\n`;
        }
        
        if (groundCrewTypes.length > 0) {
            detailsText += `🚛 AIRCRAFT-SPECIFIC GROUND CREW:\n`;
            groundCrewTypes.forEach(role => {
                const required = totalReqs[role] || 0;
                const current = roleBreakdown[role] || 0;
                const status = current >= required ? '✅' : '❌';
                detailsText += `${status} ${formatRole(role)}: ${current}/${required}\n`;
            });
            detailsText += `\n`;
        }
        
        // General crew roles
        const generalRoles = [
            { key: 'mechanic', name: 'Mechanics (General)' },
            { key: 'air_traffic_controller', name: 'Air Traffic Controllers' },
            { key: 'customer_service', name: 'Customer Service' },
            { key: 'manager', name: 'Managers' }
        ];
        
        detailsText += `👥 GENERAL SUPPORT CREW:\n`;
        generalRoles.forEach(role => {
            const required = totalReqs[role.key] || 0;
            const current = roleBreakdown[role.key] || 0;
            const status = current >= required ? '✅' : '❌';
            detailsText += `${status} ${role.name}: ${current}/${required}\n`;
        });
        
        detailsText += `\n🤖 Enable Auto-Management to automatically hire required crew!`;
        
        alert(detailsText);
        
    } catch (error) {
        console.error('Error showing crew requirements:', error);
        alert('Error loading crew requirements. Please try again.');
    }
}

// Management service variables
let managementServiceActive = false;
let managementServiceInterval = null;

// Toggle auto-management service (unified function for switch)
async function toggleManagementService() {
    const toggle = document.getElementById('autoManagementToggle');
    
    if (toggle.checked) {
        await enableManagementService();
        // If enableManagementService fails, uncheck the toggle
        if (!managementServiceActive) {
            toggle.checked = false;
        }
    } else {
        disableManagementService();
    }
}

// Enable auto-management service
async function enableManagementService() {
    try {
        const confirmation = confirm(
            "Enable Auto-Management Service?\n\n" +
            "• Cost: $20,000 per month\n" +
            "• Automatically pays all employee salaries\n" +
            "• Handles HR management tasks\n" +
            "• Organizes employee operations\n\n" +
            "Continue?"
        );
        
        if (!confirmation) return;
        
        // Check if airline has sufficient funds for first payment
        const response = await fetch('/api/airline_finances');
        const finances = await response.json();
        const currentCash = finances.cash_balance || 0;
        
        if (currentCash < 20000) {
            alert(`Insufficient funds! Need $20,000 but only have $${currentCash.toLocaleString()}`);
            return;
        }
        
        // Enable the service
        managementServiceActive = true;
        
        // Make initial payment
        const paymentResponse = await fetch('/api/management_service_payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: 20000 })
        });
        
        if (paymentResponse.ok) {
            alert("Auto-Management Service Activated!\n\n✅ $20,000 monthly fee charged\n✅ Automatic salary payments enabled\n✅ HR operations streamlined");
            
            // Set up monthly automation (every 60 seconds for demo = 1 month, reduced database pressure)
            managementServiceInterval = setInterval(async () => {
                if (managementServiceActive) {
                    await performMonthlyManagement();
                }
            }, 60000); // 60 seconds = 1 month in demo
            
        } else {
            alert("Failed to activate management service. Please try again.");
        }
        
    } catch (error) {
        console.error('Error enabling management service:', error);
        alert("Error activating management service. Please try again.");
    }
}

// Disable auto-management service
function disableManagementService() {
    managementServiceActive = false;
    
    if (managementServiceInterval) {
        clearInterval(managementServiceInterval);
        managementServiceInterval = null;
    }
    
    // Update switch state if disabled due to insufficient funds
    const toggle = document.getElementById('autoManagementToggle');
    if (toggle) {
        toggle.checked = false;
    }
    
    alert("🔴 Auto-Management Service Disabled\n\n" +
          "• Automatic hiring has been stopped\n" +
          "• You will need to hire employees manually\n" +
          "• Monthly fee ($20,000) will no longer be charged");
}

// Perform monthly management tasks
async function performMonthlyManagement() {
    try {
        console.log('🤖 Auto-Management: Performing monthly tasks...');
        
        // Pay management service fee
        const paymentResponse = await fetch('/api/management_service_payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: 20000 })
        });
        
        if (!paymentResponse.ok) {
            console.error('Management service payment failed');
            disableManagementService();
            alert("Auto-Management Service suspended due to insufficient funds!");
            return;
        }
        
        // Auto-hire employees if we need more staff (with delay to reduce database contention)
        await autoHireEmployees();
        
        // Wait a bit before the next database operation
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Automatically pay all employee salaries
        const salaryResult = await payAllSalaries(true); // true = silent mode
        
        console.log('✅ Auto-Management: Monthly tasks completed');
        
        // Refresh employee data
        await loadEmployeeData();
        
        // Force update the main economics display to show new employee count
        if (window.tracker && window.tracker.updateFinancialInfo) {
            window.tracker.updateFinancialInfo();
        }
        
        // Also trigger updateEconomics if available
        if (typeof updateEconomics === 'function') {
            updateEconomics();
        }
        
        // Show brief notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed; top: 20px; right: 20px; z-index: 9999;
            background: #28a745; color: white; padding: 10px 15px;
            border-radius: 5px; font-weight: bold;
        `;
        notification.innerHTML = '🤖 Auto-Management: Monthly tasks completed';
        document.body.appendChild(notification);
        
        setTimeout(() => document.body.removeChild(notification), 3000);
        
    } catch (error) {
        console.error('Error in monthly management:', error);
    }
}

// Auto-hire employees based on aircraft fleet requirements
async function autoHireEmployees() {
    try {
        console.log('🤖 Auto-Management: Starting crew requirement analysis...');
        
        // Get current fleet data
        const fleetResponse = await fetch('/api/enhanced_aircraft');
        const fleetData = await fleetResponse.json();
        
        if (!fleetData.success) {
            console.log('❌ Failed to get fleet data for crew requirements');
            return;
        }
        
        const aircraft = fleetData.aircraft || [];
        console.log(`✈️ Analyzing crew requirements for ${aircraft.length} aircraft`);
        
        // Get current employee stats
        const statsResponse = await fetch('/api/employees/stats');
        const statsData = await statsResponse.json();
        
        if (!statsData.success) return;
        
        const stats = statsData.stats;
        const roleBreakdown = stats.roles_breakdown || {};
        
        // Calculate crew requirements based on aircraft
        const crewRequirements = calculateCrewRequirements(aircraft);
        console.log('📊 Calculated crew requirements:', crewRequirements);
        
        // Add minimum base requirements
        const baseRequirements = {
            'air_traffic_controller': 2,
            'customer_service': 3,
            'manager': 1
        };
        
        // Merge aircraft requirements with base requirements
        const totalRequirements = { ...crewRequirements, ...baseRequirements };
        
        // Check each role and request HR approval for hiring
        for (const [role, requiredCount] of Object.entries(totalRequirements)) {
            const currentCount = roleBreakdown[role] || 0;
            
            if (currentCount < requiredCount) {
                const needed = requiredCount - currentCount;
                console.log(`🤖 Auto-Management: Need ${needed} more ${role}(s) - currently have ${currentCount}, need ${requiredCount}`);
                
                // Request HR approval for hiring
                const approved = await requestHiringApproval(role, needed, currentCount, requiredCount, aircraft);
                
                if (approved) {
                    // Hire the approved employees
                    for (let i = 0; i < needed; i++) {
                        try {
                            console.log(`🤖 Auto-Management: Hiring approved ${role} (${i+1}/${needed})`);
                            await hireEmployee(role, 'JFK', true); // true = silent mode
                            
                            // Force update economics display after each hire
                            if (window.tracker && window.tracker.updateFinancialInfo) {
                                window.tracker.updateFinancialInfo();
                            }
                            
                            await new Promise(resolve => setTimeout(resolve, 800)); // Delay between hires
                        } catch (error) {
                            console.error(`Failed to auto-hire ${role}:`, error);
                            // Continue with other roles even if one fails
                            break;
                        }
                    }
                } else {
                    console.log(`❌ HR Approval denied for hiring ${needed} ${role}(s)`);
                }
            } else {
                console.log(`✅ ${role}: Have ${currentCount}, need ${requiredCount} - OK`);
            }
        }
        
        console.log('✅ Auto-Management: Crew requirement analysis complete');
        
    } catch (error) {
        console.error('Error in auto-hiring:', error);
    }
}

// Calculate crew requirements based on aircraft fleet with type-specific crew
function calculateCrewRequirements(aircraft) {
    const requirements = {
        'mechanic': 0  // Mechanics remain general
    };
    
    // Track aircraft-specific crew requirements
    const aircraftTypes = {};
    
    aircraft.forEach(plane => {
        // Get aircraft specifications
        const aircraftSpecs = getAircraftCrewSpecs(plane.model);
        
        console.log(`✈️ ${plane.model} (${plane.registration}) requires:`, aircraftSpecs);
        
        // Track aircraft type for all crew certifications
        const aircraftFamily = getAircraftFamily(plane.model);
        if (!aircraftTypes[aircraftFamily]) {
            aircraftTypes[aircraftFamily] = { 
                count: 0, 
                pilots: aircraftSpecs.pilots, 
                copilots: aircraftSpecs.copilots,
                flightAttendants: aircraftSpecs.flightAttendants,
                groundCrew: aircraftSpecs.groundCrew
            };
        }
        aircraftTypes[aircraftFamily].count++;
        
        // Add general mechanic requirements (not aircraft-specific)
        requirements.mechanic += aircraftSpecs.mechanics;
    });
    
    // Add aircraft-specific crew requirements
    Object.entries(aircraftTypes).forEach(([family, data]) => {
        const familyLower = family.toLowerCase();
        
        // Aircraft-specific roles
        requirements[`pilot_${familyLower}`] = Math.ceil(data.count * data.pilots);
        requirements[`copilot_${familyLower}`] = Math.ceil(data.count * data.copilots);
        requirements[`cabin_crew_${familyLower}`] = Math.ceil(data.count * data.flightAttendants);
        requirements[`ground_crew_${familyLower}`] = Math.ceil(data.count * data.groundCrew);
    });
    
    console.log('🎯 Aircraft-specific crew requirements:', requirements);
    return requirements;
}

// Get aircraft family for pilot type ratings
function getAircraftFamily(model) {
    const families = {
        // Airbus Families
        'A220-100': 'A220', 'A220-300': 'A220',
        'A319': 'A320', 'A320': 'A320', 'A321': 'A320', 'A321neo': 'A320', 'A321XLR': 'A320',
        'A330-200': 'A330', 'A330-300': 'A330', 'A330-900neo': 'A330',
        'A340-200': 'A340', 'A340-300': 'A340', 'A340-500': 'A340', 'A340-600': 'A340',
        'A350-900': 'A350', 'A350-1000': 'A350',
        'A380': 'A380',
        'A390': 'A390',
        
        // Boeing Families  
        'B737-700': 'B737', 'B737-800': 'B737', 'B737-900': 'B737',
        'B737 MAX 7': 'B737MAX', 'B737 MAX 8': 'B737MAX', 'B737 MAX 9': 'B737MAX', 'B737 MAX 10': 'B737MAX',
        'B747-400': 'B747', 'B747-8': 'B747',
        'B767-200': 'B767', 'B767-300': 'B767',
        'B777-200': 'B777', 'B777-200LR': 'B777', 'B777-300ER': 'B777', 'B777-8': 'B777',
        'B787-8': 'B787', 'B787-9': 'B787', 'B787-10': 'B787',
        
        // Regional
        'CRJ-200': 'CRJ', 'ERJ-145': 'ERJ', 'DHC-8-400': 'DHC8'
    };
    
    return families[model] || model;
}

// Get crew specifications for each aircraft type
function getAircraftCrewSpecs(model) {
    // Aircraft crew requirements database
    const crewSpecs = {
        // REGIONAL AIRCRAFT
        'CRJ-200': { pilots: 2, copilots: 1, flightAttendants: 1, mechanics: 1, groundCrew: 2 },
        'ERJ-145': { pilots: 2, copilots: 1, flightAttendants: 1, mechanics: 1, groundCrew: 2 },
        'DHC-8-400': { pilots: 2, copilots: 1, flightAttendants: 2, mechanics: 1, groundCrew: 2 },
        
        // NARROW BODY AIRCRAFT
        'A220-100': { pilots: 2, copilots: 1, flightAttendants: 3, mechanics: 2, groundCrew: 2 },
        'A220-300': { pilots: 2, copilots: 1, flightAttendants: 3, mechanics: 2, groundCrew: 3 },
        'A319': { pilots: 2, copilots: 1, flightAttendants: 3, mechanics: 2, groundCrew: 3 },
        'A320': { pilots: 2, copilots: 1, flightAttendants: 4, mechanics: 2, groundCrew: 3 },
        'A321': { pilots: 2, copilots: 1, flightAttendants: 5, mechanics: 2, groundCrew: 4 },
        'A321neo': { pilots: 2, copilots: 1, flightAttendants: 5, mechanics: 2, groundCrew: 4 },
        'A321XLR': { pilots: 2, copilots: 1, flightAttendants: 6, mechanics: 2, groundCrew: 4 },
        'B737-700': { pilots: 2, copilots: 1, flightAttendants: 3, mechanics: 2, groundCrew: 3 },
        'B737-800': { pilots: 2, copilots: 1, flightAttendants: 4, mechanics: 2, groundCrew: 3 },
        'B737-900': { pilots: 2, copilots: 1, flightAttendants: 5, mechanics: 2, groundCrew: 4 },
        'B737 MAX 7': { pilots: 2, copilots: 1, flightAttendants: 4, mechanics: 2, groundCrew: 3 },
        'B737 MAX 8': { pilots: 2, copilots: 1, flightAttendants: 4, mechanics: 2, groundCrew: 3 },
        'B737 MAX 9': { pilots: 2, copilots: 1, flightAttendants: 5, mechanics: 2, groundCrew: 4 },
        'B737 MAX 10': { pilots: 2, copilots: 1, flightAttendants: 5, mechanics: 2, groundCrew: 4 },
        
        // WIDE BODY AIRCRAFT
        'A330-200': { pilots: 3, copilots: 2, flightAttendants: 8, mechanics: 3, groundCrew: 5 },
        'A330-900neo': { pilots: 3, copilots: 2, flightAttendants: 8, mechanics: 3, groundCrew: 5 },
        'A340-200': { pilots: 3, copilots: 2, flightAttendants: 9, mechanics: 4, groundCrew: 6 },
        'A340-300': { pilots: 3, copilots: 2, flightAttendants: 10, mechanics: 4, groundCrew: 6 },
        'A340-500': { pilots: 3, copilots: 2, flightAttendants: 11, mechanics: 4, groundCrew: 7 },
        'A340-600': { pilots: 3, copilots: 2, flightAttendants: 12, mechanics: 4, groundCrew: 7 },
        'A350-900': { pilots: 3, copilots: 2, flightAttendants: 10, mechanics: 3, groundCrew: 6 },
        'A350-1000': { pilots: 3, copilots: 2, flightAttendants: 12, mechanics: 3, groundCrew: 7 },
        'A380': { pilots: 4, copilots: 3, flightAttendants: 16, mechanics: 5, groundCrew: 8 },
        'A390': { pilots: 4, copilots: 3, flightAttendants: 18, mechanics: 5, groundCrew: 9 },
        'B747-8': { pilots: 4, copilots: 3, flightAttendants: 14, mechanics: 5, groundCrew: 8 },
        'B767-200': { pilots: 3, copilots: 2, flightAttendants: 6, mechanics: 3, groundCrew: 4 },
        'B767-300': { pilots: 3, copilots: 2, flightAttendants: 7, mechanics: 3, groundCrew: 5 },
        'B777-300ER': { pilots: 3, copilots: 2, flightAttendants: 12, mechanics: 4, groundCrew: 7 },
        'B777-8': { pilots: 3, copilots: 2, flightAttendants: 10, mechanics: 4, groundCrew: 6 },
        'B787-8': { pilots: 3, copilots: 2, flightAttendants: 8, mechanics: 3, groundCrew: 5 },
        'B787-9': { pilots: 3, copilots: 2, flightAttendants: 9, mechanics: 3, groundCrew: 6 },
        'B787-10': { pilots: 3, copilots: 2, flightAttendants: 10, mechanics: 3, groundCrew: 6 }
    };
    
    // Return specs for the aircraft, or default for unknown aircraft
    return crewSpecs[model] || { pilots: 2, copilots: 1, flightAttendants: 3, mechanics: 2, groundCrew: 3 };
}

// ============ HR APPROVAL SYSTEM ============
async function requestHiringApproval(role, needed, currentCount, requiredCount, aircraft) {
    try {
        // Generate hiring reason based on role and fleet analysis
        const reason = generateHiringReason(role, needed, currentCount, requiredCount, aircraft);
        
        // Calculate costs (including aircraft-specific crew types)
        const roleCosts = {
            // Generic roles
            'mechanic': { salary: 7500, training: 12000 },
            'air_traffic_controller': { salary: 9000, training: 15000 },
            'customer_service': { salary: 3000, training: 2000 },
            'manager': { salary: 12000, training: 8000 },
            
            // Aircraft-specific pilots
            'pilot_a220': { salary: 14000, training: 30000 },
            'pilot_a320': { salary: 15000, training: 35000 },
            'pilot_a330': { salary: 18000, training: 45000 },
            'pilot_a340': { salary: 19000, training: 50000 },
            'pilot_a350': { salary: 20000, training: 55000 },
            'pilot_a380': { salary: 25000, training: 75000 },
            'pilot_a390': { salary: 28000, training: 85000 },
            'pilot_b737': { salary: 15000, training: 35000 },
            'pilot_b737max': { salary: 16000, training: 40000 },
            'pilot_b747': { salary: 22000, training: 65000 },
            'pilot_b767': { salary: 17000, training: 45000 },
            'pilot_b777': { salary: 20000, training: 55000 },
            'pilot_b787': { salary: 19000, training: 50000 },
            'pilot_crj': { salary: 12000, training: 25000 },
            'pilot_erj': { salary: 12000, training: 25000 },
            'pilot_dhc8': { salary: 11000, training: 20000 },
            
            // Aircraft-specific co-pilots
            'copilot_a220': { salary: 7500, training: 18000 },
            'copilot_a320': { salary: 8000, training: 20000 },
            'copilot_a330': { salary: 10000, training: 25000 },
            'copilot_a340': { salary: 11000, training: 30000 },
            'copilot_a350': { salary: 12000, training: 35000 },
            'copilot_a380': { salary: 15000, training: 45000 },
            'copilot_a390': { salary: 18000, training: 55000 },
            'copilot_b737': { salary: 8000, training: 20000 },
            'copilot_b737max': { salary: 9000, training: 25000 },
            'copilot_b747': { salary: 13000, training: 40000 },
            'copilot_b767': { salary: 10000, training: 25000 },
            'copilot_b777': { salary: 12000, training: 35000 },
            'copilot_b787': { salary: 11000, training: 30000 },
            'copilot_crj': { salary: 7000, training: 15000 },
            'copilot_erj': { salary: 7000, training: 15000 },
            'copilot_dhc8': { salary: 6500, training: 12000 },
            
            // Aircraft-specific cabin crew
            'cabin_crew_a220': { salary: 4200, training: 7000 },
            'cabin_crew_a320': { salary: 4500, training: 8000 },
            'cabin_crew_a330': { salary: 5500, training: 12000 },
            'cabin_crew_a340': { salary: 5800, training: 15000 },
            'cabin_crew_a350': { salary: 6000, training: 15000 },
            'cabin_crew_a380': { salary: 7500, training: 25000 },
            'cabin_crew_a390': { salary: 8500, training: 30000 },
            'cabin_crew_b737': { salary: 4500, training: 8000 },
            'cabin_crew_b737max': { salary: 4800, training: 10000 },
            'cabin_crew_b747': { salary: 6500, training: 20000 },
            'cabin_crew_b767': { salary: 5200, training: 12000 },
            'cabin_crew_b777': { salary: 6000, training: 15000 },
            'cabin_crew_b787': { salary: 5800, training: 15000 },
            'cabin_crew_crj': { salary: 3800, training: 5000 },
            'cabin_crew_erj': { salary: 3800, training: 5000 },
            'cabin_crew_dhc8': { salary: 3500, training: 4000 },
            
            // Aircraft-specific ground crew
            'ground_crew_a220': { salary: 3200, training: 4500 },
            'ground_crew_a320': { salary: 3500, training: 5000 },
            'ground_crew_a330': { salary: 4200, training: 8000 },
            'ground_crew_a340': { salary: 4500, training: 10000 },
            'ground_crew_a350': { salary: 4800, training: 10000 },
            'ground_crew_a380': { salary: 6000, training: 15000 },
            'ground_crew_a390': { salary: 7000, training: 18000 },
            'ground_crew_b737': { salary: 3500, training: 5000 },
            'ground_crew_b737max': { salary: 3800, training: 6000 },
            'ground_crew_b747': { salary: 5500, training: 12000 },
            'ground_crew_b767': { salary: 4000, training: 8000 },
            'ground_crew_b777': { salary: 4800, training: 10000 },
            'ground_crew_b787': { salary: 4500, training: 10000 },
            'ground_crew_crj': { salary: 3000, training: 3000 },
            'ground_crew_erj': { salary: 3000, training: 3000 },
            'ground_crew_dhc8': { salary: 2800, training: 2500 }
        };
        
        const cost = roleCosts[role] || { salary: 5000, training: 5000 };
        const totalMonthlyCost = cost.salary * needed;
        const totalTrainingCost = cost.training * needed;
        const totalFirstYearCost = (totalMonthlyCost * 12) + totalTrainingCost;
        
        // Create detailed HR approval dialog
        const approvalMessage = `🏢 HR HIRING APPROVAL REQUEST

👤 POSITION: ${formatRole(role)} (${needed} ${needed === 1 ? 'position' : 'positions'})

📋 HIRING JUSTIFICATION:
${reason}

💰 FINANCIAL IMPACT:
• Monthly Salary Cost: $${totalMonthlyCost.toLocaleString()}
• Training Cost (One-time): $${totalTrainingCost.toLocaleString()}
• First Year Total Cost: $${totalFirstYearCost.toLocaleString()}

📊 STAFFING ANALYSIS:
• Current Staff: ${currentCount}
• Required Staff: ${requiredCount}
• Shortage: ${needed}

✈️ FLEET STATUS:
• Total Aircraft: ${aircraft.length}
• Fleet Composition: ${getFleetSummary(aircraft)}

🤖 HR RECOMMENDATION: APPROVE
This hiring request aligns with operational requirements and fleet expansion needs.

Do you approve this hiring request?`;

        // Show approval dialog
        const approved = confirm(approvalMessage);
        
        if (approved) {
            console.log(`✅ HR Approved: Hiring ${needed} ${role}(s) - ${reason}`);
        } else {
            console.log(`❌ HR Denied: Hiring ${needed} ${role}(s) rejected by management`);
        }
        
        return approved;
        
    } catch (error) {
        console.error('Error in HR approval request:', error);
        return false;
    }
}

// Generate intelligent hiring reasons based on fleet analysis
function generateHiringReason(role, needed, currentCount, requiredCount, aircraft) {
    const aircraftByType = {};
    aircraft.forEach(plane => {
        const type = plane.model;
        if (!aircraftByType[type]) aircraftByType[type] = [];
        aircraftByType[type].push(plane);
    });
    
    // Extract aircraft family from role name
    const isAircraftSpecificPilot = role.startsWith('pilot_') || role.startsWith('copilot_');
    const aircraftFamily = isAircraftSpecificPilot ? role.split('_')[1].toUpperCase() : '';
    
    const reasons = {
        // Aircraft-specific pilot reasons
        'pilot_a320': [
            `A320 Family fleet expansion requires additional type-rated captains`,
            `Federal aviation regulations mandate certified A320 pilots for commercial operations`,
            `Current A320 pilot shortage impacts flight scheduling and route capacity`,
            `New A320 aircraft deliveries require immediate pilot certification and deployment`
        ],
        'pilot_a330': [
            `A330 wide-body operations require specialized long-haul certified pilots`,
            `International route expansion demands additional A330 type-rated captains`,
            `Complex A330 systems require experienced pilots with specific aircraft training`,
            `Trans-oceanic flights mandate dual-qualified A330 pilot coverage`
        ],
        'pilot_a340': [
            `A340 four-engine operations require specialized pilot certification`,
            `Long-range international routes demand experienced A340 captains`,
            `Complex A340 flight management systems need type-specific training`,
            `Premium service routes require dedicated A340 pilot expertise`
        ],
        'pilot_a350': [
            `A350 next-generation aircraft requires advanced pilot type rating`,
            `Fuel-efficient A350 operations demand specialized pilot training`,
            `Modern A350 avionics systems require updated pilot certification`,
            `Premium long-haul routes need dedicated A350 flight crews`
        ],
        'pilot_a380': [
            `A380 super-jumbo operations require elite pilot certification`,
            `World's largest passenger aircraft demands specialized pilot training`,
            `Complex A380 systems require extensive type-rating certification`,
            `Flagship route operations need experienced A380 captains`
        ],
        'pilot_b737': [
            `B737 Family fleet operations require additional type-rated pilots`,
            `Boeing 737 certification essential for narrow-body route expansion`,
            `Current B737 pilot shortage impacts domestic and regional operations`,
            `High-frequency B737 operations demand adequate pilot coverage`
        ],
        'pilot_b737max': [
            `B737 MAX operations require updated pilot certification and training`,
            `Latest generation B737 MAX systems demand specialized pilot expertise`,
            `Fuel-efficient B737 MAX fleet expansion needs additional certified pilots`,
            `Enhanced B737 MAX safety protocols require dedicated pilot training`
        ],
        'pilot_b747': [
            `B747 jumbo jet operations require experienced wide-body pilots`,
            `Four-engine B747 certification demands specialized pilot training`,
            `Cargo and passenger B747 operations need dedicated flight crews`,
            `Legacy B747 fleet maintenance requires certified pilot expertise`
        ],
        'pilot_b767': [
            `B767 mid-size wide-body operations require specialized pilot certification`,
            `International B767 routes demand experienced twin-aisle pilots`,
            `B767 freighter operations need dedicated cargo-certified pilots`,
            `Medium-haul B767 routes require adequate pilot coverage`
        ],
        'pilot_b777': [
            `B777 long-range operations require elite wide-body pilot certification`,
            `Ultra-long-haul B777 flights demand experienced international pilots`,
            `Advanced B777 flight systems require specialized pilot training`,
            `Premium B777 service routes need dedicated flight crew expertise`
        ],
        'pilot_b787': [
            `B787 Dreamliner operations require next-generation pilot certification`,
            `Advanced B787 composites and systems demand specialized training`,
            `Fuel-efficient B787 long-haul routes need certified pilots`,
            `Modern B787 avionics require updated pilot type ratings`
        ],
        'pilot_crj': [
            `CRJ regional operations require specialized regional jet pilots`,
            `Short-haul CRJ routes demand adequate regional pilot coverage`,
            `CRJ feed operations essential for hub connectivity and schedules`,
            `Regional CRJ network expansion requires additional certified pilots`
        ],
        'pilot_erj': [
            `ERJ regional jet operations require specialized pilot certification`,
            `Embraer ERJ routes demand experienced regional airline pilots`,
            `ERJ fleet operations need dedicated regional jet expertise`,
            `Small-market ERJ services require adequate pilot coverage`
        ],
        'pilot_dhc8': [
            `DHC-8 turboprop operations require specialized propeller aircraft pilots`,
            `Short-runway DHC-8 services demand experienced turboprop pilots`,
            `Regional DHC-8 connectivity requires dedicated pilot certification`,
            `Turboprop DHC-8 expertise essential for remote airport operations`
        ],
        
        // Co-pilot versions (similar but for first officers)
        'copilot_a320': [`A320 Family first officer positions essential for flight safety and training pipeline`],
        'copilot_a330': [`A330 wide-body co-pilots required for international operations and captain development`],
        'copilot_a340': [`A340 first officers needed for four-engine operations and pilot advancement`],
        'copilot_a350': [`A350 co-pilots essential for next-generation aircraft operations`],
        'copilot_a380': [`A380 first officers required for super-jumbo operations and elite pilot training`],
        'copilot_b737': [`B737 Family co-pilots essential for narrow-body operations and career progression`],
        'copilot_b737max': [`B737 MAX first officers needed for latest generation aircraft operations`],
        'copilot_b747': [`B747 co-pilots required for jumbo jet operations and wide-body experience`],
        'copilot_b767': [`B767 first officers essential for mid-size wide-body operations`],
        'copilot_b777': [`B777 co-pilots needed for long-range operations and captain development`],
        'copilot_b787': [`B787 Dreamliner first officers required for modern aircraft operations`],
        'copilot_crj': [`CRJ regional co-pilots essential for regional jet operations and pilot training`],
        'copilot_erj': [`ERJ first officers needed for regional airline operations and career development`],
        'copilot_dhc8': [`DHC-8 turboprop co-pilots required for regional connectivity and pilot experience`],
        'flight_attendant': [
            `Passenger safety regulations require minimum cabin crew per aircraft capacity`,
            `Service quality standards demand adequate flight attendant coverage for ${aircraft.length} aircraft`,
            `International routes require additional cabin crew for extended flight operations`,
            `Peak season operations need full flight attendant complement for customer satisfaction`
        ],
        'mechanic': [
            `Aircraft maintenance requirements increase with fleet size and flight hours`,
            `24/7 maintenance coverage essential for operational reliability and safety`,
            `Specialized technicians needed for ${Object.keys(aircraftByType).join(', ')} maintenance programs`,
            `Preventive maintenance schedule requires additional certified mechanics`
        ],
        'ground_crew': [
            `Ground operations scaling required for ${aircraft.length} aircraft fleet size`,
            `Turnaround time optimization needs adequate ground support personnel`,
            `Baggage handling, refueling, and marshaling services require full staffing`,
            `Multi-shift operations demand comprehensive ground crew coverage`
        ],
        'air_traffic_controller': [
            `Internal flight coordination requires dedicated air traffic control staff`,
            `Operational safety and efficiency demand experienced ATC personnel`,
            `Flight planning and route optimization need specialized controller expertise`,
            `Base airport operations require on-site air traffic coordination`
        ],
        'customer_service': [
            `Passenger service quality requires adequate customer support staffing`,
            `Ticketing, check-in, and customer relations need professional staff coverage`,
            `Service excellence standards demand full customer service complement`,
            `Growing passenger volume requires expanded customer service capacity`
        ],
        'manager': [
            `Operational complexity requires experienced management oversight`,
            `Department coordination and efficiency need qualified managerial staff`,
            `Strategic planning and team leadership essential for business growth`,
            `Regulatory compliance and operational standards require management supervision`
        ]
    };
    
    const roleReasons = reasons[role] || [`Operational requirements demand additional ${role} personnel`];
    const selectedReason = roleReasons[Math.floor(Math.random() * roleReasons.length)];
    
    return selectedReason;
}

// Get fleet summary for HR reports
function getFleetSummary(aircraft) {
    const summary = {};
    aircraft.forEach(plane => {
        const type = plane.model;
        summary[type] = (summary[type] || 0) + 1;
    });
    
    return Object.entries(summary)
        .map(([type, count]) => `${count}x ${type}`)
        .join(', ') || 'No aircraft';
}

// Enhanced employee card display with condensed view
function displayEmployeeCard(employee, condensed = false) {
    const cardId = `employee-${employee.id}`;
    
    if (condensed) {
        return `
            <div class="employee-card condensed" id="${cardId}">
                <div class="employee-header" onclick="toggleEmployeeDetails('${employee.id}')">
                    <div class="employee-basic-info">
                        <span class="employee-name">${employee.name}</span>
                        <span class="employee-role-badge">${employee.role}</span>
                        <span class="employee-salary">$${employee.monthly_salary.toLocaleString()}/mo</span>
                    </div>
                    <div class="employee-toggle">
                        <i class="fas fa-chevron-down" id="toggle-${employee.id}"></i>
                    </div>
                </div>
                <div class="employee-details" id="details-${employee.id}" style="display: none;">
                    <div class="employee-detail-grid">
                        <div><strong>Skill Level:</strong> ${employee.skill_level}/10</div>
                        <div><strong>Experience:</strong> ${employee.experience_years} years</div>
                        <div><strong>Status:</strong> ${employee.status}</div>
                        <div><strong>Location:</strong> ${employee.location}</div>
                        <div><strong>Satisfaction:</strong> ${employee.satisfaction}%</div>
                        <div><strong>Productivity:</strong> ${employee.productivity}%</div>
                    </div>
                    <div class="employee-actions">
                        <button class="btn btn-sm btn-danger" onclick="fireEmployee('${employee.id}', '${employee.name}')">
                            <i class="fas fa-user-times"></i> Fire
                        </button>
                    </div>
                </div>
            </div>
        `;
    } else {
        // Return full employee card format
        return `
            <div class="employee-card" id="employee-${employee.id}">
                <div class="employee-header">
                    <h4>${employee.name}</h4>
                    <span class="employee-role-badge">${formatRole(employee.role)}</span>
                </div>
                <div class="employee-info">
                    <div class="employee-detail-grid">
                        <div><strong>Skill Level:</strong> ${employee.skill_level}/10</div>
                        <div><strong>Experience:</strong> ${employee.experience_years} years</div>
                        <div><strong>Monthly Salary:</strong> $${employee.monthly_salary.toLocaleString()}</div>
                        <div><strong>Status:</strong> ${formatStatus(employee.status)}</div>
                        <div><strong>Location:</strong> ${employee.location}</div>
                        <div><strong>Satisfaction:</strong> ${employee.satisfaction}%</div>
                        <div><strong>Productivity:</strong> ${employee.productivity}%</div>
                        <div><strong>Hire Date:</strong> ${new Date(employee.hire_date).toLocaleDateString()}</div>
                    </div>
                    <div class="employee-certifications">
                        <strong>Aircraft Certifications:</strong>
                        <div class="certification-badges">
                            ${employee.aircraft_certifications.map(cert => 
                                `<span class="cert-badge">${cert}</span>`
                            ).join('')}
                        </div>
                    </div>
                    <div class="employee-actions">
                        <button class="btn btn-sm btn-danger" onclick="fireEmployee('${employee.id}', '${employee.name}')">
                            <i class="fas fa-user-times"></i> Fire Employee
                        </button>
                    </div>
                </div>
            </div>
        `;
    }
}

// Toggle employee details visibility
function toggleEmployeeDetails(employeeId) {
    const details = document.getElementById(`details-${employeeId}`);
    const toggle = document.getElementById(`toggle-${employeeId}`);
    
    if (details && toggle) {
        if (details.style.display === 'none') {
            details.style.display = 'block';
            toggle.className = 'fas fa-chevron-up';
        } else {
            details.style.display = 'none';
            toggle.className = 'fas fa-chevron-down';
        }
    }
}

// Enhanced payAllSalaries function with silent mode
async function payAllSalaries(silent = false) {
    if (!silent) {
        console.log('💰 Initiating salary payments...');
    }
    
    try {
        const response = await fetch('/api/pay_salaries', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        
        const result = await response.json();
        
        if (result.success) {
            if (!silent) {
                alert(`Salary payments completed!\n\nTotal paid: $${result.total_paid.toLocaleString()}\nEmployees paid: ${result.employees_paid}\n\nDetails:\n${result.details.slice(0, 5).join('\n')}${result.details.length > 5 ? '\n...' : ''}`);
            }
            
            // Refresh employee data and finances
            await loadEmployeeData();
            if (window.tracker && window.tracker.updateFinancialInfo) {
                window.tracker.updateFinancialInfo();
            }
            
            return result;
        } else {
            if (!silent) {
                alert(`Salary payment failed: ${result.message}`);
            }
            return null;
        }
    } catch (error) {
        console.error('Error paying salaries:', error);
        if (!silent) {
            alert('Error processing salary payments. Please try again.');
        }
        return null;
    }
}

// Employee list scroll management
function initializeEmployeeScrollNavigation() {
    const employeeList = document.getElementById('employee-list');
    const scrollUpBtn = document.getElementById('employee-scroll-up');
    const scrollDownBtn = document.getElementById('employee-scroll-down');
    const scrollIndicator = document.getElementById('employee-scroll-indicator');
    const scrollThumb = document.getElementById('employee-scroll-thumb');
    
    if (!employeeList || !scrollUpBtn || !scrollDownBtn) {
        console.error('❌ Employee scroll elements not found!');
        return;
    }
    
    function updateScrollNavigation() {
        const hasScroll = employeeList.scrollHeight > employeeList.clientHeight;
        const hasEmployees = employeeList.children.length > 0 && !employeeList.querySelector('.no-data, .loading-message');
        
        console.log('🔍 Scroll navigation check:', {
            hasScroll,
            hasEmployees,
            scrollHeight: employeeList.scrollHeight,
            clientHeight: employeeList.clientHeight,
            children: employeeList.children.length
        });
        
        // Show arrows if there are employees (even if no scroll needed yet)
        if (hasEmployees) {
            scrollUpBtn.style.display = 'flex';
            scrollDownBtn.style.display = 'flex';
            scrollIndicator.style.display = 'block';
            
            if (hasScroll) {
                // Update scroll indicators
                const scrollTop = employeeList.scrollTop;
                const scrollHeight = employeeList.scrollHeight - employeeList.clientHeight;
                const scrollPercent = scrollTop / scrollHeight;
                
                // Update button states
                scrollUpBtn.disabled = scrollTop <= 0;
                scrollDownBtn.disabled = scrollTop >= scrollHeight;
                
                // Update scroll thumb position and size
                const thumbHeight = (employeeList.clientHeight / employeeList.scrollHeight) * 100;
                const thumbTop = scrollPercent * (100 - thumbHeight);
                
                if (scrollThumb) {
                    scrollThumb.style.height = `${thumbHeight}%`;
                    scrollThumb.style.top = `${thumbTop}%`;
                }
            } else {
                // No scroll needed, but keep arrows visible
                scrollUpBtn.disabled = true;
                scrollDownBtn.disabled = true;
            }
        } else {
            scrollUpBtn.style.display = 'none';
            scrollDownBtn.style.display = 'none';
            scrollIndicator.style.display = 'none';
        }
    }
    
    // Scroll event listener
    employeeList.addEventListener('scroll', updateScrollNavigation);
    
    // Navigation button handlers
    scrollUpBtn.addEventListener('click', () => {
        employeeList.scrollBy({ top: -150, behavior: 'smooth' });
    });
    
    scrollDownBtn.addEventListener('click', () => {
        employeeList.scrollBy({ top: 150, behavior: 'smooth' });
    });
    
    // Initial update
    setTimeout(updateScrollNavigation, 100);
    
    // Update after content changes
    const observer = new MutationObserver(updateScrollNavigation);
    observer.observe(employeeList, { childList: true, subtree: true });
    
    return updateScrollNavigation;
}

// Enhanced updateEmployeeList function with scroll navigation
function updateEmployeeList(employees) {
    const employeeList = document.getElementById('employee-list');
    
    if (!employees || employees.length === 0) {
        employeeList.innerHTML = '<div class="no-data">No employees hired yet</div>';
        // Hide scroll navigation when no employees
        const scrollUpBtn = document.getElementById('employee-scroll-up');
        const scrollDownBtn = document.getElementById('employee-scroll-down');
        const scrollIndicator = document.getElementById('employee-scroll-indicator');
        if (scrollUpBtn) scrollUpBtn.style.display = 'none';
        if (scrollDownBtn) scrollDownBtn.style.display = 'none';
        if (scrollIndicator) scrollIndicator.style.display = 'none';
        return;
    }
    
    // Use condensed view by default for better organization
    const employeeHTML = employees.map(employee => displayEmployeeCard(employee, true)).join('');
    
    employeeList.innerHTML = employeeHTML;
    
    // Force show navigation arrows for testing
    const scrollUpBtn = document.getElementById('employee-scroll-up');
    const scrollDownBtn = document.getElementById('employee-scroll-down');
    const scrollIndicator = document.getElementById('employee-scroll-indicator');
    
    console.log('🔍 Checking arrow elements:', {
        upBtn: !!scrollUpBtn,
        downBtn: !!scrollDownBtn,
        indicator: !!scrollIndicator
    });
    
    if (scrollUpBtn && scrollDownBtn) {
        // Force visibility for debugging
        scrollUpBtn.style.display = 'flex !important';
        scrollDownBtn.style.display = 'flex !important';
        scrollUpBtn.style.visibility = 'visible';
        scrollDownBtn.style.visibility = 'visible';
        scrollUpBtn.style.opacity = '1';
        scrollDownBtn.style.opacity = '1';
        
        console.log('✅ Navigation arrows forced visible');
        
        if (scrollIndicator) {
            scrollIndicator.style.display = 'block';
            console.log('✅ Scroll indicator shown');
        }
    } else {
        console.error('❌ Arrow elements not found!');
    }
    
    // Initialize or update scroll navigation
    setTimeout(() => {
        if (!window.employeeScrollUpdate) {
            window.employeeScrollUpdate = initializeEmployeeScrollNavigation();
        } else {
            window.employeeScrollUpdate();
        }
    }, 200);
}

// Initialize employee data when the employees tab is first opened
document.addEventListener('DOMContentLoaded', function() {
    // Add event listener for employees tab
    const employeesTabButton = document.querySelector('[data-tab="employees"]');
    if (employeesTabButton) {
        employeesTabButton.addEventListener('click', function() {
            // Load employee data when tab is opened
            setTimeout(loadEmployeeData, 100);
        });
    }
    
    // Initialize scroll navigation
    initializeEmployeeScrollNavigation();
});