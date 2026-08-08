// ===================== API Helper =====================
// Dùng API cùng host để chạy được qua localhost hoặc domain khi deploy.
const API_BASE = '/api';

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': 'Bearer ' + token } : {}),
        ...options.headers
    };

    try {
        const response = await fetch(API_BASE + endpoint, {
            ...options,
            headers
        });
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('API Error:', error);
        return { success: false, message: 'Lỗi kết nối đến server!' };
    }
}

// ===================== AUTH API =====================
async function apiLogin(username, password) {
    const result = await apiCall('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password })
    });
    if (result.success) {
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
    }
    return result;
}

async function apiRegister(userData) {
    const result = await apiCall('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData)
    });
    if (result.success) {
        localStorage.setItem('token', result.token);
        localStorage.setItem('user', JSON.stringify(result.user));
    }
    return result;
}

async function apiGetMe() {
    return await apiCall('/auth/me');
}

async function apiUpdateProfile(data) {
    return await apiCall('/auth/update', {
        method: 'PUT',
        body: JSON.stringify(data)
    });
}

async function apiChangePassword(data) {
    return await apiCall('/auth/change-password', {
        method: 'PUT',
        body: JSON.stringify(data)
    });
}

// ===================== PRODUCT API =====================
async function apiGetProducts() {
    return await apiCall('/products');
}

async function apiGetProduct(masp) {
    return await apiCall('/products/' + encodeURIComponent(masp));
}

// ===================== CART API =====================
async function apiGetCart() {
    return await apiCall('/cart');
}

async function apiAddToCart(productId, quantity = 1) {
    return await apiCall('/cart/add', {
        method: 'POST',
        body: JSON.stringify({ product_id: productId, quantity })
    });
}

async function apiUpdateCart(productId, quantity) {
    return await apiCall('/cart/update', {
        method: 'PUT',
        body: JSON.stringify({ product_id: productId, quantity })
    });
}

async function apiRemoveFromCart(productId) {
    return await apiCall('/cart/remove/' + encodeURIComponent(productId), {
        method: 'DELETE'
    });
}

async function apiClearCart() {
    return await apiCall('/cart/clear', {
        method: 'DELETE'
    });
}

// ===================== ORDER API =====================
async function apiCreateOrder(cartItems, totalAmount, shippingAddress, paymentMethod) {
    return await apiCall('/orders/create', {
        method: 'POST',
        body: JSON.stringify({ cartItems, totalAmount, shippingAddress, paymentMethod })
    });
}

async function apiGetMyOrders() {
    return await apiCall('/orders/my-orders');
}

async function apiGetAllOrders() {
    return await apiCall('/orders/all');
}

// ===================== PAYMENT API =====================
async function apiCreateVNPayPayment(orderId, amount, orderInfo) {
    return await apiCall('/payment/vnpay/create', {
        method: 'POST',
        body: JSON.stringify({ orderId, amount, orderInfo })
    });
}

async function apiCreateMoMoPayment(orderId, amount, orderInfo) {
    return await apiCall('/payment/momo/create', {
        method: 'POST',
        body: JSON.stringify({ orderId, amount, orderInfo })
    });
}

async function apiCreateOrderWithPayment(cartItems, totalAmount, shippingAddress, phone, paymentMethod, note) {
    return await apiCall('/orders/create', {
        method: 'POST',
        body: JSON.stringify({ 
            cartItems, 
            totalAmount, 
            shipping_address: shippingAddress,
            phone, 
            paymentMethod, 
            note 
        })
    });
}

async function apiUpdateOrderStatus(orderId, status) {
    return await apiCall('/orders/' + orderId + '/status', {
        method: 'PUT',
        body: JSON.stringify({ status })
    });
}

// ===================== ADMIN API =====================
async function apiGetDashboard() {
    return await apiCall('/admin/dashboard');
}

async function apiGetUsers() {
    return await apiCall('/admin/users');
}

// ===================== Helper functions =====================
function getCurrentUser() {
    return JSON.parse(localStorage.getItem('user'));
}

function getToken() {
    return localStorage.getItem('token');
}

function isLoggedIn() {
    return !!getToken();
}

function isAdmin() {
    const user = getCurrentUser();
    return user && user.role === 'admin';
}

function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.reload();
}
