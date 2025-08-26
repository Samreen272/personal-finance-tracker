// A single source of truth for all HTML elements
const DOM = {
    balanceEl: document.getElementById('balance-amount'),
    incomeEl: document.getElementById('income-amount'),
    expensesEl: document.getElementById('expenses-amount'),
    transactionForm: document.getElementById('transaction-form'),
    transactionsList: document.getElementById('transactions-list'),
    descriptionInput: document.getElementById('transaction-description'),
    amountInput: document.getElementById('transaction-amount'),
    typeSelect: document.getElementById('transaction-type'),
    searchBar: document.getElementById('search-bar'),
    filterType: document.getElementById('filter-type'),
    chartEl: document.getElementById('expense-chart'),
    darkModeToggle: document.getElementById('dark-mode-toggle')
};

// Data persistence using localStorage
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];

// Chart.js instance
let myChart;

// Function to save transactions to Local Storage
function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

// Function to render a single transaction item
function renderTransaction(transaction) {
    const li = document.createElement('li');
    li.classList.add('transaction-item', transaction.type);
    li.dataset.id = transaction.id;

    const sign = transaction.type === 'expense' ? '-' : '+';
    const amountClass = transaction.type === 'expense' ? 'expense-amount' : 'income-amount';

    li.innerHTML = `
        <div>
            <span class="transaction-description">${transaction.description}</span>
        </div>
        <div>
            <span class="${amountClass}">${sign}$${Math.abs(transaction.amount).toFixed(2)}</span>
            <button class="delete-btn">&times;</button>
        </div>
    `;

    DOM.transactionsList.appendChild(li);
}

// Function to update all UI elements
function updateUI() {
    // Clear the list to re-render it
    DOM.transactionsList.innerHTML = '';
    
    // Calculate totals
    const income = transactions
        .filter(t => t.type === 'income')
        .reduce((sum, t) => sum + t.amount, 0);

    const expenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount, 0);

    const balance = income - expenses;

    DOM.balanceEl.textContent = `$${balance.toFixed(2)}`;
    DOM.incomeEl.textContent = `$${income.toFixed(2)}`;
    DOM.expensesEl.textContent = `$${expenses.toFixed(2)}`;

    // Get current filter and search values
    const filter = DOM.filterType.value;
    const searchTerm = DOM.searchBar.value.toLowerCase();

    // Filter and search logic
    const filteredTransactions = transactions.filter(t => {
        const matchesSearch = t.description.toLowerCase().includes(searchTerm);
        const matchesFilter = filter === 'all' || t.type === filter;
        return matchesSearch && matchesFilter;
    });

    // Render filtered transactions
    filteredTransactions.forEach(renderTransaction);
    
    // Update chart
    updateChart();
}

// Function to add a new transaction
function addTransaction(e) {
    e.preventDefault();

    const description = DOM.descriptionInput.value.trim();
    const amount = parseFloat(DOM.amountInput.value);
    const type = DOM.typeSelect.value;

    if (!description || isNaN(amount) || amount <= 0) {
        alert('Please enter a valid description and amount.');
        return;
    }

    const newTransaction = {
        id: new Date().getTime(),
        description,
        amount,
        type
    };

    transactions.push(newTransaction);
    saveTransactions();
    updateUI();
    
    // Clear form inputs
    DOM.transactionForm.reset();
}

// Function to delete a transaction
function deleteTransaction(e) {
    if (e.target.classList.contains('delete-btn')) {
        const id = e.target.closest('.transaction-item').dataset.id;
        transactions = transactions.filter(t => t.id !== parseInt(id));
        saveTransactions();
        updateUI();
    }
}

// Function to toggle dark mode
function toggleDarkMode() {
    const isDark = DOM.darkModeToggle.checked;
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
    
    // Update chart colors to match theme
    updateChart();
}

// Function to update the Chart.js chart
function updateChart() {
    // Get expense data by category
    const expenseCategories = {};
    transactions.filter(t => t.type === 'expense').forEach(t => {
        const category = t.description; // In a real app, this would be a separate input
        expenseCategories[category] = (expenseCategories[category] || 0) + t.amount;
    });
    
    const chartLabels = Object.keys(expenseCategories);
    const chartData = Object.values(expenseCategories);

    if (myChart) {
        myChart.destroy(); // Destroy old chart instance
    }
    
    const chartColors = [
        'rgba(255, 99, 132, 0.8)',
        'rgba(54, 162, 235, 0.8)',
        'rgba(255, 206, 86, 0.8)',
        'rgba(75, 192, 192, 0.8)',
        'rgba(153, 102, 255, 0.8)',
        'rgba(255, 159, 64, 0.8)'
    ];

    myChart = new Chart(DOM.chartEl, {
        type: 'pie',
        data: {
            labels: chartLabels,
            datasets: [{
                data: chartData,
                backgroundColor: chartColors,
                borderWidth: 1,
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: 'top',
                    labels: {
                        color: document.documentElement.dataset.theme === 'dark' ? '#e0e0e0' : '#333'
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            let label = context.label || '';
                            if (label) {
                                label += ': ';
                            }
                            if (context.parsed !== null) {
                                label += `$${context.parsed.toFixed(2)}`;
                            }
                            return label;
                        }
                    }
                }
            }
        }
    });
}

// Event Listeners
DOM.transactionForm.addEventListener('submit', addTransaction);
DOM.transactionsList.addEventListener('click', deleteTransaction);
DOM.searchBar.addEventListener('input', updateUI);
DOM.filterType.addEventListener('change', updateUI);
DOM.darkModeToggle.addEventListener('change', toggleDarkMode);

// Initial load
document.addEventListener('DOMContentLoaded', () => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        DOM.darkModeToggle.checked = savedTheme === 'dark';
    }
    document.documentElement.dataset.theme = savedTheme || 'light';
    updateUI();
});