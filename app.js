// Telegram WebApp API initialization
let tg = window.Telegram?.WebApp;
if (tg) {
    tg.expand();
    tg.ready();
}

// Application State
const state = {
    plan: {
        name: 'Premium VPN',
        price: 500,
        duration: '30 дней'
    },
    currentPrice: 500,
    originalPrice: 500,
    appliedPromo: null,
    isProcessing: false
};

// Promo codes configuration
const promoCodes = {
    'VPN10': { discount: 10, description: 'Скидка 10%' },
    'VPN20': { discount: 20, description: 'Скидка 20%' },
    'VPN50': { discount: 50, description: 'Скидка 50%' },
    'WELCOME': { discount: 15, description: 'Приветственная скидка 15%' }
};

// Card validation patterns
const cardPatterns = {
    visa: /^4/,
    mastercard: /^5[1-5]/,
    mir: /^220[0-4]/
};

// DOM Elements
const elements = {
    planName: document.getElementById('planName'),
    planDuration: document.getElementById('planDuration'),
    originalPrice: document.getElementById('originalPrice'),
    currentPrice: document.getElementById('currentPrice'),
    finalPrice: document.getElementById('finalPrice'),
    promoInput: document.getElementById('promoInput'),
    applyPromoBtn: document.getElementById('applyPromoBtn'),
    promoMessage: document.getElementById('promoMessage'),
    cardNumber: document.getElementById('cardNumber'),
    expiryDate: document.getElementById('expiryDate'),
    cvv: document.getElementById('cvv'),
    cardHolder: document.getElementById('cardHolder'),
    paymentForm: document.getElementById('paymentForm'),
    submitBtn: document.getElementById('submitBtn'),
    successModal: document.getElementById('successModal'),
    closeModalBtn: document.getElementById('closeModalBtn')
};

// Initialize app with URL parameters or defaults
function initializeApp() {
    // Get parameters from URL or Telegram WebApp
    const urlParams = new URLSearchParams(window.location.search);
    
    if (tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param) {
        try {
            const params = JSON.parse(decodeURIComponent(tg.initDataUnsafe.start_param));
            state.plan.name = params.plan || state.plan.name;
            state.plan.price = parseFloat(params.price) || state.plan.price;
            state.plan.duration = params.duration || state.plan.duration;
        } catch (e) {
            console.log('Using default values');
        }
    } else {
        state.plan.name = urlParams.get('plan') || state.plan.name;
        state.plan.price = parseFloat(urlParams.get('price')) || state.plan.price;
        state.plan.duration = urlParams.get('duration') || state.plan.duration;
    }

    state.currentPrice = state.plan.price;
    state.originalPrice = state.plan.price;

    // Update UI
    updatePlanDisplay();
}

// Update plan display
function updatePlanDisplay() {
    elements.planName.textContent = state.plan.name;
    elements.planDuration.textContent = state.plan.duration;
    elements.currentPrice.textContent = `${state.currentPrice} ₽`;
    elements.finalPrice.textContent = `${state.currentPrice} ₽`;
}

// Format card number with spaces
function formatCardNumber(value) {
    return value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
}

// Format expiry date with slash
function formatExpiryDate(value) {
    const cleaned = value.replace(/\D/g, '');
    if (cleaned.length >= 2) {
        return cleaned.slice(0, 2) + '/' + cleaned.slice(2, 4);
    }
    return cleaned;
}

// Detect card type
function detectCardType(number) {
    const cleaned = number.replace(/\s/g, '');
    
    for (const [type, pattern] of Object.entries(cardPatterns)) {
        if (pattern.test(cleaned)) {
            return type;
        }
    }
    return null;
}

// Update card type indicator
function updateCardTypeIndicator(cardType) {
    const cardIcons = document.querySelectorAll('.card-icon');
    cardIcons.forEach(icon => {
        icon.classList.remove('active');
        if (cardType && icon.dataset.type === cardType) {
            icon.classList.add('active');
        }
    });
}

// Validate card number
function validateCardNumber(number) {
    const cleaned = number.replace(/\s/g, '');
    if (cleaned.length < 13 || cleaned.length > 19) {
        return 'Неверный номер карты';
    }
    if (!/^\d+$/.test(cleaned)) {
        return 'Только цифры';
    }
    return '';
}

// Validate expiry date
function validateExpiryDate(date) {
    if (!/^\d{2}\/\d{2}$/.test(date)) {
        return 'Формат MM/YY';
    }
    
    const [month, year] = date.split('/').map(Number);
    if (month < 1 || month > 12) {
        return 'Неверный месяц';
    }
    
    const currentYear = new Date().getFullYear() % 100;
    const currentMonth = new Date().getMonth() + 1;
    
    if (year < currentYear || (year === currentYear && month < currentMonth)) {
        return 'Карта просрочена';
    }
    
    return '';
}

// Validate CVV
function validateCVV(cvv) {
    if (!/^\d{3}$/.test(cvv)) {
        return 'CVV - 3 цифры';
    }
    return '';
}

// Validate card holder
function validateCardHolder(name) {
    if (name.length < 3) {
        return 'Введите имя';
    }
    if (!/^[A-Za-z\s]+$/.test(name)) {
        return 'Только латинские буквы';
    }
    return '';
}

// Show error message
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
    }
}

// Clear all errors
function clearErrors() {
    document.querySelectorAll('.error-message').forEach(el => {
        el.textContent = '';
    });
}

// Apply promo code
function applyPromoCode() {
    const promoCode = elements.promoInput.value.trim().toUpperCase();
    
    if (!promoCode) {
        showPromoMessage('Введите промокод', 'error');
        return;
    }
    
    if (promoCodes[promoCode]) {
        const promo = promoCodes[promoCode];
        state.appliedPromo = promoCode;
        
        // Calculate discount
        const discount = (state.originalPrice * promo.discount) / 100;
        state.currentPrice = Math.round(state.originalPrice - discount);
        
        // Update UI
        elements.originalPrice.textContent = `${state.originalPrice} ₽`;
        elements.originalPrice.style.display = 'inline';
        elements.currentPrice.textContent = `${state.currentPrice} ₽`;
        elements.currentPrice.classList.add('price-animate');
        elements.finalPrice.textContent = `${state.currentPrice} ₽`;
        
        setTimeout(() => {
            elements.currentPrice.classList.remove('price-animate');
        }, 400);
        
        showPromoMessage(`✓ ${promo.description} применена!`, 'success');
        elements.promoInput.disabled = true;
        elements.applyPromoBtn.disabled = true;
    } else {
        showPromoMessage('Неверный промокод', 'error');
    }
}

// Show promo message
function showPromoMessage(message, type) {
    elements.promoMessage.textContent = message;
    elements.promoMessage.className = `promo-message ${type}`;
    
    if (type === 'error') {
        setTimeout(() => {
            elements.promoMessage.textContent = '';
            elements.promoMessage.className = 'promo-message';
        }, 3000);
    }
}

// Process payment
async function processPayment(e) {
    e.preventDefault();
    
    if (state.isProcessing) return;
    
    // Clear previous errors
    clearErrors();
    
    // Validate all fields
    let hasErrors = false;
    
    const cardNumberError = validateCardNumber(elements.cardNumber.value);
    if (cardNumberError) {
        showError('cardNumberError', cardNumberError);
        hasErrors = true;
    }
    
    const expiryDateError = validateExpiryDate(elements.expiryDate.value);
    if (expiryDateError) {
        showError('expiryDateError', expiryDateError);
        hasErrors = true;
    }
    
    const cvvError = validateCVV(elements.cvv.value);
    if (cvvError) {
        showError('cvvError', cvvError);
        hasErrors = true;
    }
    
    const cardHolderError = validateCardHolder(elements.cardHolder.value);
    if (cardHolderError) {
        showError('cardHolderError', cardHolderError);
        hasErrors = true;
    }
    
    if (hasErrors) return;
    
    // Start processing
    state.isProcessing = true;
    elements.submitBtn.disabled = true;
    elements.submitBtn.querySelector('.btn-text').style.display = 'none';
    elements.submitBtn.querySelector('.btn-loader').style.display = 'block';
    
    // Simulate payment processing
    setTimeout(() => {
        state.isProcessing = false;
        
        // Prepare payment data
        const paymentData = {
            plan: state.plan.name,
            duration: state.plan.duration,
            price: state.currentPrice,
            originalPrice: state.originalPrice,
            promoCode: state.appliedPromo,
            cardLast4: elements.cardNumber.value.replace(/\s/g, '').slice(-4),
            timestamp: new Date().toISOString()
        };
        
        // Send data to Telegram bot
        if (tg) {
            try {
                tg.sendData(JSON.stringify(paymentData));
            } catch (e) {
                console.log('Data prepared for bot:', paymentData);
            }
        }
        
        // Show success modal
        showSuccessModal();
    }, 2000);
}

// Show success modal
function showSuccessModal() {
    elements.successModal.style.display = 'flex';
}

// Close modal and return to bot
function closeModal() {
    if (tg) {
        tg.close();
    } else {
        elements.successModal.style.display = 'none';
        // Reset form
        elements.paymentForm.reset();
        elements.submitBtn.disabled = false;
        elements.submitBtn.querySelector('.btn-text').style.display = 'block';
        elements.submitBtn.querySelector('.btn-loader').style.display = 'none';
    }
}

// Event Listeners

// Card number input
elements.cardNumber.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\s/g, '');
    if (!/^\d*$/.test(value)) {
        value = value.replace(/\D/g, '');
    }
    e.target.value = formatCardNumber(value);
    
    const cardType = detectCardType(value);
    updateCardTypeIndicator(cardType);
    
    if (e.target.value.length > 0) {
        showError('cardNumberError', validateCardNumber(e.target.value));
    }
});

// Expiry date input
elements.expiryDate.addEventListener('input', (e) => {
    let value = e.target.value.replace(/\D/g, '');
    e.target.value = formatExpiryDate(value);
    
    if (e.target.value.length === 5) {
        showError('expiryDateError', validateExpiryDate(e.target.value));
    }
});

// CVV input
elements.cvv.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/\D/g, '').slice(0, 3);
    
    if (e.target.value.length === 3) {
        showError('cvvError', validateCVV(e.target.value));
    }
});

// Card holder input
elements.cardHolder.addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase();
    
    if (e.target.value.length > 0) {
        showError('cardHolderError', validateCardHolder(e.target.value));
    }
});

// Promo code button
elements.applyPromoBtn.addEventListener('click', applyPromoCode);

// Promo code input - apply on Enter
elements.promoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        applyPromoCode();
    }
});

// Payment form submission
elements.paymentForm.addEventListener('submit', processPayment);

// Close modal button
elements.closeModalBtn.addEventListener('click', closeModal);

// Initialize app on load
initializeApp();

console.log('VPN Payment App initialized');
console.log('Available promo codes:', Object.keys(promoCodes));