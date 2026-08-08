const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'store.db.json');

// Khởi tạo database
function initDatabase() {
    if (!fs.existsSync(DB_PATH)) {
        const initialData = {
            users: [],
            products: [],
            orders: [],
            order_items: [],
            cart: []
        };
        fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2));
        console.log('Database created at:', DB_PATH);
    }
}

// Đọc toàn bộ database
function readDB() {
    if (!fs.existsSync(DB_PATH)) {
        initDatabase();
    }
    const data = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(data);
}

// Ghi database
function writeDB(data) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ==================== USER OPERATIONS ====================

function getUsers() {
    const db = readDB();
    return db.users || [];
}

function getUserById(id) {
    const db = readDB();
    return db.users.find(u => u.id === id) || null;
}

function getUserByUsername(username) {
    const db = readDB();
    return db.users.find(u => u.username === username) || null;
}

function createUser({ username, password, ho, ten, email, role = 'user' }) {
    const db = readDB();
    const id = db.users.length > 0 ? Math.max(...db.users.map(u => u.id)) + 1 : 1;

    const newUser = {
        id,
        username,
        password,
        ho: ho || '',
        ten: ten || '',
        email: email || '',
        role,
        is_active: 1,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    db.users.push(newUser);
    writeDB(db);
    return newUser;
}

function updateUser(id, updates) {
    const db = readDB();
    const index = db.users.findIndex(u => u.id === id);
    if (index === -1) return null;

    db.users[index] = { ...db.users[index], ...updates, updated_at: new Date().toISOString() };
    writeDB(db);
    return db.users[index];
}

function deleteUser(id) {
    const db = readDB();
    db.users = db.users.filter(u => u.id !== id);
    writeDB(db);
    return true;
}

// ==================== PRODUCT OPERATIONS ====================

function getProducts() {
    const db = readDB();
    return db.products || [];
}

function getProductByMasp(masp) {
    const db = readDB();
    return db.products.find(p => p.masp === masp) || null;
}

function createProduct({ masp, name, img, price, star, rateCount, promo_name, promo_value }) {
    const db = readDB();
    const newProduct = {
        masp,
        name,
        img: img || '',
        price: parseFloat(price),
        star: star || 0,
        rateCount: rateCount || 0,
        promo_name: promo_name || '',
        promo_value: promo_value || ''
    };
    db.products.push(newProduct);
    writeDB(db);
    return newProduct;
}

function updateProduct(masp, updates) {
    const db = readDB();
    const index = db.products.findIndex(p => p.masp === masp);
    if (index === -1) return null;

    db.products[index] = { ...db.products[index], ...updates };
    writeDB(db);
    return db.products[index];
}

function deleteProduct(masp) {
    const db = readDB();
    db.products = db.products.filter(p => p.masp !== masp);
    writeDB(db);
    return true;
}

// ==================== CART OPERATIONS ====================

function getCart(userId) {
    const db = readDB();
    return db.cart.filter(c => c.user_id === userId) || [];
}

function addToCart(userId, productId, quantity = 1) {
    const db = readDB();

    // Kiểm tra sản phẩm đã có trong giỏ chưa
    const existingIndex = db.cart.findIndex(c => c.user_id === userId && c.product_id === productId);

    if (existingIndex !== -1) {
        // Cập nhật số lượng
        db.cart[existingIndex].quantity += quantity;
        db.cart[existingIndex].added_date = new Date().toISOString();
    } else {
        // Thêm mới
        db.cart.push({
            id: Date.now(),
            user_id: userId,
            product_id: productId,
            quantity: quantity,
            added_date: new Date().toISOString()
        });
    }

    writeDB(db);

    // Lấy số lượng sản phẩm trong giỏ
    const cartItems = db.cart.filter(c => c.user_id === userId);
    const totalQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    return totalQty;
}

function updateCartItem(userId, productId, quantity) {
    const db = readDB();
    const index = db.cart.findIndex(c => c.user_id === userId && c.product_id === productId);
    if (index === -1) return false;

    db.cart[index].quantity = quantity;
    writeDB(db);
    return true;
}

function removeFromCart(userId, productId) {
    const db = readDB();
    db.cart = db.cart.filter(c => !(c.user_id === userId && c.product_id === productId));
    writeDB(db);

    const cartItems = db.cart.filter(c => c.user_id === userId);
    return cartItems.reduce((sum, item) => sum + item.quantity, 0);
}

function clearCart(userId) {
    const db = readDB();
    db.cart = db.cart.filter(c => c.user_id !== userId);
    writeDB(db);
}

// ==================== ORDER OPERATIONS ====================

function getOrdersByUser(userId) {
    const db = readDB();
    return db.orders.filter(o => o.user_id === userId) || [];
}

function getAllOrders(status) {
    const db = readDB();
    let orders = db.orders || [];
    if (status) {
        orders = orders.filter(o => o.status === status);
    }
    return orders;
}

function getOrderById(orderId) {
    const db = readDB();
    return db.orders.find(o => o.id === orderId) || null;
}

function createOrder({ user_id, total_price, shipping_address, phone, note, items }) {
    const db = readDB();
    const id = db.orders.length > 0 ? Math.max(...db.orders.map(o => o.id)) + 1 : 1;

    const newOrder = {
        id,
        user_id,
        total_price,
        status: 'pending',
        shipping_address,
        phone,
        note: note || '',
        order_date: new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    db.orders.push(newOrder);

    // Thêm order items
    const orderItems = items.map(item => ({
        id: Date.now() + Math.random(),
        order_id: id,
        product_id: item.product_id,
        product_name: item.product_name,
        product_price: item.product_price,
        quantity: item.quantity
    }));
    db.order_items.push(...orderItems);

    writeDB(db);
    return { ...newOrder, items: orderItems };
}

function updateOrderStatus(orderId, status) {
    const db = readDB();
    const index = db.orders.findIndex(o => o.id === orderId);
    if (index === -1) return null;

    db.orders[index].status = status;
    db.orders[index].updated_at = new Date().toISOString();
    writeDB(db);
    return db.orders[index];
}

function getOrderItems(orderId) {
    const db = readDB();
    return db.order_items.filter(oi => oi.order_id === orderId) || [];
}

// Dashboard stats
function getDashboardStats() {
    const db = readDB();
    const users = db.users || [];
    const orders = db.orders || [];
    const products = db.products || [];

    const deliveredOrders = orders.filter(o => o.status === 'delivered');
    const totalRevenue = deliveredOrders.reduce((sum, o) => sum + o.total_price, 0);

    const ordersByStatus = {};
    orders.forEach(o => {
        ordersByStatus[o.status] = (ordersByStatus[o.status] || 0) + 1;
    });

    // Recent orders với thông tin user
    const recentOrders = orders.slice(-10).reverse().map(o => {
        const user = users.find(u => u.id === o.user_id);
        return {
            ...o,
            username: user ? user.username : '',
            ho: user ? user.ho : '',
            ten: user ? user.ten : ''
        };
    });

    return {
        totalUsers: users.length,
        totalOrders: orders.length,
        totalProducts: products.length,
        revenue: totalRevenue,
        ordersByStatus,
        recentOrders
    };
}

module.exports = {
    initDatabase,
    // Users
    getUsers,
    getUserById,
    getUserByUsername,
    createUser,
    updateUser,
    deleteUser,
    // Products
    getProducts,
    getProductByMasp,
    createProduct,
    updateProduct,
    deleteProduct,
    // Cart
    getCart,
    addToCart,
    updateCartItem,
    removeFromCart,
    clearCart,
    // Orders
    getOrdersByUser,
    getAllOrders,
    getOrderById,
    createOrder,
    updateOrderStatus,
    getOrderItems,
    getDashboardStats
};