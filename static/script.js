// Global variables
let predictionHistory = [];
let predictionResultChart = null;

document.addEventListener('DOMContentLoaded', function() {
    // Tab switching
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            
            tabButtons.forEach(b => b.classList.remove('active'));
            tabContents.forEach(c => c.classList.remove('active'));
            
            btn.classList.add('active');
            document.getElementById(targetTab + '-tab').classList.add('active');
            
            // Load data when switching to dataset tab
            if (targetTab === 'dataset') {
                loadDataset();
            }
        });
    });

    // Initialize prediction form
    initPredictionForm();
    
    // Initialize dataset loading
    document.getElementById('loadDatasetBtn').addEventListener('click', loadDataset);
});

function initPredictionForm() {
    const form = document.getElementById('predictionForm');
    const submitBtn = document.getElementById('submitBtn');
    const btnLoader = document.getElementById('btnLoader');
    const btnText = submitBtn.querySelector('.btn-text');
    const resultDiv = document.getElementById('result');
    const errorDiv = document.getElementById('error');
    const predictionValue = document.getElementById('predictionValue');

    const dateInput = document.getElementById('date');
    const openInput = document.getElementById('open');
    const highInput = document.getElementById('high');
    const lowInput = document.getElementById('low');
    const adjCloseInput = document.getElementById('adj_close');
    const volumeInput = document.getElementById('volume');

    function clearErrors() {
        document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
        errorDiv.style.display = 'none';
        // Clear border colors
        [dateInput, openInput, highInput, lowInput, adjCloseInput, volumeInput].forEach(input => {
            input.style.borderColor = '';
        });
    }

    function showFieldError(fieldId, message) {
        const errorEl = document.getElementById(fieldId + '-error');
        if (errorEl) errorEl.textContent = message;
    }

    function validateForm() {
        clearErrors();
        let isValid = true;

        // Validate date
        if (!dateInput.value || dateInput.value.trim() === '') {
            showFieldError('date', 'Date is required');
            dateInput.style.borderColor = 'var(--error-color)';
            isValid = false;
        } else {
            dateInput.style.borderColor = '';
        }

        // Validate numeric fields
        const fields = [
            { id: 'open', name: 'Open Price', input: openInput },
            { id: 'high', name: 'High Price', input: highInput },
            { id: 'low', name: 'Low Price', input: lowInput },
            { id: 'adj_close', name: 'Adj Close Price', input: adjCloseInput },
            { id: 'volume', name: 'Volume', input: volumeInput }
        ];

        fields.forEach(field => {
            const valueStr = field.input.value.trim();
            const value = parseFloat(valueStr);
            
            if (!valueStr || valueStr === '') {
                showFieldError(field.id, `${field.name} is required`);
                field.input.style.borderColor = 'var(--error-color)';
                isValid = false;
            } else if (isNaN(value)) {
                showFieldError(field.id, `${field.name} must be a valid number`);
                field.input.style.borderColor = 'var(--error-color)';
                isValid = false;
            } else if (value < 0) {
                showFieldError(field.id, `${field.name} cannot be negative`);
                field.input.style.borderColor = 'var(--error-color)';
                isValid = false;
            } else {
                field.input.style.borderColor = '';
            }
        });

        // Validate price relationships only if all prices are valid numbers
        const open = parseFloat(openInput.value);
        const high = parseFloat(highInput.value);
        const low = parseFloat(lowInput.value);
        const adjClose = parseFloat(adjCloseInput.value);

        // First check Low and High relationship
        const lowValid = !isNaN(low) && lowInput.value.trim() !== '';
        const highValid = !isNaN(high) && highInput.value.trim() !== '';
        
        if (lowValid && highValid) {
            if (low > high) {
                showFieldError('low', `Low (${low.toFixed(2)}) cannot be greater than High (${high.toFixed(2)})`);
                showFieldError('high', `High (${high.toFixed(2)}) cannot be less than Low (${low.toFixed(2)})`);
                lowInput.style.borderColor = 'var(--error-color)';
                highInput.style.borderColor = 'var(--error-color)';
                isValid = false;
            } else {
                // Only validate Open and Adj Close if Low <= High
                const openValid = !isNaN(open) && openInput.value.trim() !== '';
                const adjCloseValid = !isNaN(adjClose) && adjCloseInput.value.trim() !== '';
                
                if (openValid) {
                    if (open < low) {
                        showFieldError('open', `Open (${open.toFixed(2)}) must be >= Low (${low.toFixed(2)})`);
                        openInput.style.borderColor = 'var(--error-color)';
                        isValid = false;
                    } else if (open > high) {
                        showFieldError('open', `Open (${open.toFixed(2)}) must be <= High (${high.toFixed(2)})`);
                        openInput.style.borderColor = 'var(--error-color)';
                        isValid = false;
                    }
                }

                if (adjCloseValid) {
                    if (adjClose < low) {
                        showFieldError('adj_close', `Adj Close (${adjClose.toFixed(2)}) must be >= Low (${low.toFixed(2)})`);
                        adjCloseInput.style.borderColor = 'var(--error-color)';
                        isValid = false;
                    } else if (adjClose > high) {
                        showFieldError('adj_close', `Adj Close (${adjClose.toFixed(2)}) must be <= High (${high.toFixed(2)})`);
                        adjCloseInput.style.borderColor = 'var(--error-color)';
                        isValid = false;
                    }
                }
            }
        } else {
            // If Low or High is missing, still check Open and Adj Close if they exist
            const openValid = !isNaN(open) && openInput.value.trim() !== '';
            const adjCloseValid = !isNaN(adjClose) && adjCloseInput.value.trim() !== '';
            
            if (openValid && lowValid && open < low) {
                showFieldError('open', `Open (${open.toFixed(2)}) must be >= Low (${low.toFixed(2)})`);
                openInput.style.borderColor = 'var(--error-color)';
                isValid = false;
            }
            if (openValid && highValid && open > high) {
                showFieldError('open', `Open (${open.toFixed(2)}) must be <= High (${high.toFixed(2)})`);
                openInput.style.borderColor = 'var(--error-color)';
                isValid = false;
            }
            
            if (adjCloseValid && lowValid && adjClose < low) {
                showFieldError('adj_close', `Adj Close (${adjClose.toFixed(2)}) must be >= Low (${low.toFixed(2)})`);
                adjCloseInput.style.borderColor = 'var(--error-color)';
                isValid = false;
            }
            if (adjCloseValid && highValid && adjClose > high) {
                showFieldError('adj_close', `Adj Close (${adjClose.toFixed(2)}) must be <= High (${high.toFixed(2)})`);
                adjCloseInput.style.borderColor = 'var(--error-color)';
                isValid = false;
            }
        }

        return isValid;
    }

    // Real-time validation on blur - validates individual field and relationships
    [dateInput, openInput, highInput, lowInput, adjCloseInput, volumeInput].forEach(input => {
        input.addEventListener('blur', function() {
            // Validate this field and related price relationships
            const valueStr = input.value.trim();
            const errorEl = document.getElementById(input.id + '-error');
            
            if (input.type === 'date') {
                if (!valueStr) {
                    showFieldError(input.id, 'Date is required');
                    input.style.borderColor = 'var(--error-color)';
                } else {
                    if (errorEl) errorEl.textContent = '';
                    input.style.borderColor = '';
                }
            } else if (input.id === 'volume') {
                const value = parseFloat(valueStr);
                if (!valueStr) {
                    showFieldError(input.id, 'Volume is required');
                    input.style.borderColor = 'var(--error-color)';
                } else if (isNaN(value)) {
                    showFieldError(input.id, 'Must be a valid number');
                    input.style.borderColor = 'var(--error-color)';
                } else if (value < 0) {
                    showFieldError(input.id, 'Cannot be negative');
                    input.style.borderColor = 'var(--error-color)';
                } else {
                    if (errorEl) errorEl.textContent = '';
                    input.style.borderColor = '';
                }
            } else {
                // For price fields, validate the field and relationships
                const value = parseFloat(valueStr);
                if (!valueStr) {
                    showFieldError(input.id, 'This field is required');
                    input.style.borderColor = 'var(--error-color)';
                } else if (isNaN(value)) {
                    showFieldError(input.id, 'Must be a valid number');
                    input.style.borderColor = 'var(--error-color)';
                } else if (value < 0) {
                    showFieldError(input.id, 'Cannot be negative');
                    input.style.borderColor = 'var(--error-color)';
                } else {
                    // Clear this field's error, then validate relationships
                    if (errorEl) errorEl.textContent = '';
                    input.style.borderColor = '';
                    
                    // Re-validate price relationships when any price field changes
                    validatePriceRelationships();
                }
            }
        });
        
        input.addEventListener('input', function() {
            // Clear error as user types
            const errorEl = document.getElementById(input.id + '-error');
            if (errorEl) errorEl.textContent = '';
            input.style.borderColor = '';
        });
    });
    
    // Helper function to validate price relationships
    function validatePriceRelationships() {
        const open = parseFloat(openInput.value);
        const high = parseFloat(highInput.value);
        const low = parseFloat(lowInput.value);
        const adjClose = parseFloat(adjCloseInput.value);
        
        const lowValid = !isNaN(low) && lowInput.value.trim() !== '';
        const highValid = !isNaN(high) && highInput.value.trim() !== '';
        const openValid = !isNaN(open) && openInput.value.trim() !== '';
        const adjCloseValid = !isNaN(adjClose) && adjCloseInput.value.trim() !== '';
        
        // Clear previous relationship errors
        if (lowValid && highValid && low <= high) {
            const lowError = document.getElementById('low-error');
            const highError = document.getElementById('high-error');
            if (lowError && !lowError.textContent.includes('required') && !lowError.textContent.includes('valid number') && !lowError.textContent.includes('negative')) {
                lowError.textContent = '';
            }
            if (highError && !highError.textContent.includes('required') && !highError.textContent.includes('valid number') && !highError.textContent.includes('negative')) {
                highError.textContent = '';
            }
            lowInput.style.borderColor = '';
            highInput.style.borderColor = '';
        }
        
        if (openValid && lowValid && highValid && low <= high) {
            if (open >= low && open <= high) {
                const openError = document.getElementById('open-error');
                if (openError && !openError.textContent.includes('required') && !openError.textContent.includes('valid number') && !openError.textContent.includes('negative')) {
                    openError.textContent = '';
                }
                openInput.style.borderColor = '';
            }
        }
        
        if (adjCloseValid && lowValid && highValid && low <= high) {
            if (adjClose >= low && adjClose <= high) {
                const adjCloseError = document.getElementById('adj_close-error');
                if (adjCloseError && !adjCloseError.textContent.includes('required') && !adjCloseError.textContent.includes('valid number') && !adjCloseError.textContent.includes('negative')) {
                    adjCloseError.textContent = '';
                }
                adjCloseInput.style.borderColor = '';
            }
        }
    }

    form.addEventListener('submit', async function(e) {
        e.preventDefault();
        
        // Clear previous errors and reset borders
        document.querySelectorAll('.error-message').forEach(el => el.textContent = '');
        errorDiv.style.display = 'none';
        [dateInput, openInput, highInput, lowInput, adjCloseInput, volumeInput].forEach(input => {
            input.style.borderColor = '';
        });

        // Validate form - must pass all validations
        if (!validateForm()) {
            // Scroll to first error field
            const firstErrorField = document.querySelector('input[style*="border-color: var(--error-color)"], input[style*="border-color: rgb(239, 68, 68)"]');
            if (firstErrorField) {
                firstErrorField.scrollIntoView({ behavior: 'smooth', block: 'center' });
                firstErrorField.focus();
            }
            return;
        }

        submitBtn.disabled = true;
        btnText.textContent = 'Predicting...';
        btnLoader.style.display = 'inline-block';
        resultDiv.style.display = 'none';
        errorDiv.style.display = 'none';

        const formData = {
            date: dateInput.value,
            open: parseFloat(openInput.value),
            high: parseFloat(highInput.value),
            low: parseFloat(lowInput.value),
            adj_close: parseFloat(adjCloseInput.value),
            volume: parseFloat(volumeInput.value)
        };

        try {
            const response = await fetch('/api/predict', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(formData)
            });

            const data = await response.json();

            if (response.ok && data.success) {
                predictionValue.textContent = data.prediction.toFixed(2);
                resultDiv.style.display = 'block';
                errorDiv.style.display = 'none';
                
                // Add to prediction history
                predictionHistory.push({
                    date: data.date,
                    prediction: data.prediction,
                    actual: formData.adj_close,
                    open: formData.open,
                    high: formData.high,
                    low: formData.low
                });
                
                // Show badge with trend
                const resultBadge = document.getElementById('resultBadge');
                const resultBadgeText = document.getElementById('resultBadgeText');
                const isBullish = data.prediction > formData.adj_close;
                const changePercent = ((data.prediction - formData.adj_close) / formData.adj_close) * 100;
                
                if (resultBadge && resultBadgeText) {
                    resultBadge.style.display = 'inline-block';
                    resultBadgeText.textContent = isBullish 
                        ? `📈 Bullish | +${changePercent.toFixed(2)}%` 
                        : `📉 Bearish | ${changePercent.toFixed(2)}%`;
                }
                
                // Create prediction result graph
                createPredictionResultChart(data.prediction, formData);
                
            } else {
                document.getElementById('errorMessage').textContent = data.error || 'An error occurred';
                errorDiv.style.display = 'block';
                resultDiv.style.display = 'none';
            }
        } catch (error) {
            document.getElementById('errorMessage').textContent = 'Network error: ' + error.message;
            errorDiv.style.display = 'block';
            resultDiv.style.display = 'none';
        } finally {
            submitBtn.disabled = false;
            btnText.textContent = 'Predict Price';
            btnLoader.style.display = 'none';
        }
    });
}

async function loadDataset() {
    const tableHead = document.getElementById('datasetTableHead');
    const tableBody = document.getElementById('datasetTableBody');
    const errorDiv = document.getElementById('datasetError');
    const loadingDiv = document.getElementById('datasetLoading');
    const limit = parseInt(document.getElementById('datasetLimit').value) || 50;

    loadingDiv.style.display = 'block';
    errorDiv.style.display = 'none';
    tableHead.innerHTML = '';
    tableBody.innerHTML = '';

    try {
        const response = await fetch(`/api/dataset?limit=${limit}&offset=0`);
        const data = await response.json();

        if (response.ok && data.success) {
            // Hide error message
            errorDiv.style.display = 'none';
            
            // Clear previous content
            tableHead.innerHTML = '';
            tableBody.innerHTML = '';
            
            // Create table header
            const headerRow = document.createElement('tr');
            data.columns.forEach(col => {
                const th = document.createElement('th');
                th.textContent = col;
                headerRow.appendChild(th);
            });
            tableHead.appendChild(headerRow);

            // Create table rows
            if (data.data && data.data.length > 0) {
                data.data.forEach(row => {
                    const tr = document.createElement('tr');
                    data.columns.forEach(col => {
                        const td = document.createElement('td');
                        let value = row[col];
                        if (typeof value === 'string' && value.includes('T')) {
                            try {
                                value = new Date(value).toLocaleDateString();
                            } catch (e) {
                                // Keep original value if date parsing fails
                            }
                        }
                        td.textContent = typeof value === 'number' ? value.toLocaleString('en-US', {maximumFractionDigits: 2}) : (value || '');
                        tr.appendChild(td);
                    });
                    tableBody.appendChild(tr);
                });
            } else {
                // No data available
                const noDataRow = document.createElement('tr');
                const noDataCell = document.createElement('td');
                noDataCell.setAttribute('colspan', data.columns.length);
                noDataCell.style.cssText = 'text-align: center; padding: 40px; color: #64748b;';
                noDataCell.textContent = 'No data available';
                noDataRow.appendChild(noDataCell);
                tableBody.appendChild(noDataRow);
            }
        } else {
            // Clear table
            tableHead.innerHTML = '';
            tableBody.innerHTML = '';
            
            // Show error message
            let errorMsg = data.error || 'Failed to load dataset';
            if (errorMsg.includes('not found') || errorMsg.includes('Dataset not found')) {
                errorMsg = 'Dataset CSV file not found. Please download the Google Stock dataset from Kaggle and place it in the project directory.';
            }
            document.getElementById('datasetErrorMessage').innerHTML = errorMsg;
            errorDiv.style.display = 'block';
            
            // Show message in table area
            const placeholderRow = document.createElement('tr');
            const placeholderCell = document.createElement('td');
            placeholderCell.setAttribute('colspan', '10');
            placeholderCell.style.cssText = 'text-align: center; padding: 40px; color: #64748b;';
            placeholderCell.innerHTML = `
                <p style="font-size: 1.1rem; margin-bottom: 10px; font-weight: 600;">📊 Dataset Not Found</p>
                <p style="margin-bottom: 10px;">Please download the Google Stock dataset from Kaggle:</p>
                <p style="margin-bottom: 15px;">
                    <a href="https://www.kaggle.com/datasets/varpit94/google-stock-data" target="_blank" 
                       style="color: #6366f1; text-decoration: underline; font-weight: 600;">
                        Download Dataset from Kaggle
                    </a>
                </p>
                <p style="margin-top: 15px; font-size: 0.9rem;">Place the CSV file in the project root directory (same folder as app.py)</p>
            `;
            placeholderRow.appendChild(placeholderCell);
            tableBody.appendChild(placeholderRow);
        }
    } catch (error) {
        // Clear table
        tableHead.innerHTML = '';
        tableBody.innerHTML = '';
        
        // Show error
        document.getElementById('datasetErrorMessage').textContent = 'Error loading dataset: ' + error.message;
        errorDiv.style.display = 'block';
        
        // Show placeholder in table
        const placeholderRow = document.createElement('tr');
        const placeholderCell = document.createElement('td');
        placeholderCell.setAttribute('colspan', '10');
        placeholderCell.style.cssText = 'text-align: center; padding: 40px; color: #64748b;';
        placeholderCell.innerHTML = `
            <p style="font-size: 1.1rem; margin-bottom: 10px; font-weight: 600;">⚠️ Error Loading Dataset</p>
            <p style="margin-bottom: 10px;">${error.message}</p>
            <p style="margin-top: 15px; font-size: 0.9rem;">Please check that the CSV file exists and is in the correct location.</p>
        `;
        placeholderRow.appendChild(placeholderCell);
        tableBody.appendChild(placeholderRow);
    } finally {
        loadingDiv.style.display = 'none';
    }
}

// Prediction Result Chart
function createPredictionResultChart(prediction, formData) {
    const ctx = document.getElementById('predictionResultChart').getContext('2d');

    if (predictionResultChart) {
        predictionResultChart.destroy();
    }

    // Calculate price range and prediction position
    const minPrice = Math.min(formData.low, formData.open, formData.adj_close, prediction);
    const maxPrice = Math.max(formData.high, formData.open, formData.adj_close, prediction);
    const priceRange = maxPrice - minPrice;
    
    // Prepare data for stock prediction visualization
    const labels = ['Low', 'Open', 'Adj Close', 'High', 'Predicted'];
    const values = [
        formData.low,
        formData.open,
        formData.adj_close,
        formData.high,
        prediction
    ];
    
    // Color scheme with emphasis on prediction
    const colors = [
        'rgba(239, 68, 68, 0.7)',     // Low - Red
        'rgba(99, 102, 241, 0.7)',    // Open - Indigo
        'rgba(139, 92, 246, 0.7)',    // Adj Close - Purple
        'rgba(16, 185, 129, 0.7)',    // High - Green
        'rgba(245, 158, 11, 1)'       // Predicted - Amber (highlighted)
    ];
    
    const borderColors = [
        'rgb(239, 68, 68)',
        'rgb(99, 102, 241)',
        'rgb(139, 92, 246)',
        'rgb(16, 185, 129)',
        'rgb(245, 158, 11)'
    ];

    // Determine if prediction is bullish or bearish
    const isBullish = prediction > formData.adj_close;
    const changePercent = ((prediction - formData.adj_close) / formData.adj_close) * 100;
    const changeValue = prediction - formData.adj_close;

    predictionResultChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'Price ($)',
                data: values,
                backgroundColor: colors,
                borderColor: borderColors,
                borderWidth: 3,
                borderRadius: 10,
                borderSkipped: false
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: `Stock Price Analysis | Prediction: $${prediction.toFixed(2)} (${isBullish ? '↑' : '↓'} ${Math.abs(changePercent).toFixed(2)}% | ${changeValue >= 0 ? '+' : ''}$${changeValue.toFixed(2)})`,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    color: isBullish ? '#10b981' : '#ef4444',
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                },
                legend: {
                    display: false
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.parsed.y;
                            let label = context.label + ': $' + value.toFixed(2);
                            if (context.label === 'Predicted') {
                                const diff = value - formData.adj_close;
                                label += ` (${diff >= 0 ? '+' : ''}${diff.toFixed(2)} vs Adj Close)`;
                            }
                            return label;
                        }
                    },
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 12,
                    titleFont: {
                        size: 14,
                        weight: 'bold'
                    },
                    bodyFont: {
                        size: 13
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    min: minPrice - (priceRange * 0.1),
                    max: maxPrice + (priceRange * 0.1),
                    title: {
                        display: true,
                        text: 'Stock Price ($)',
                        font: {
                            size: 13,
                            weight: 'bold'
                        },
                        color: '#1e293b'
                    },
                    ticks: {
                        callback: function(value) {
                            return '$' + value.toFixed(2);
                        },
                        font: {
                            size: 11
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)',
                        drawBorder: true
                    }
                },
                x: {
                    title: {
                        display: true,
                        text: 'Price Metrics',
                        font: {
                            size: 13,
                            weight: 'bold'
                        },
                        color: '#1e293b'
                    },
                    grid: {
                        display: false
                    },
                    ticks: {
                        font: {
                            size: 11,
                            weight: 'bold'
                        }
                    }
                }
            },
            animation: {
                duration: 2000,
                easing: 'easeInOutQuart'
            },
            interaction: {
                mode: 'index',
                intersect: false
            }
        }
    });
}