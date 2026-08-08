const express = require('express');
const cors = require('cors');
const path = require('path');
const database = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Khởi tạo database
database.initDatabase();

// Serve static files from parent directory. Disable cache in local development
// so localhost always shows the latest HTML/CSS/JS changes.
app.use(express.static(path.join(__dirname, '..'), { maxAge: 0, etag: false }));
app.use((req, res, next) => {
    if (!req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
});

// Routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const cartRoutes = require('./routes/cart');
const orderRoutes = require('./routes/orders');
const adminRoutes = require('./routes/admin');
const paymentRoutes = require('./routes/payment');

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payment', paymentRoutes);

// Health check
app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Server is running!', time: new Date().toISOString() });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Unhandled error:', err);
    res.status(500).json({ success: false, message: 'Internal server error!' });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ success: false, message: 'Route not found!' });
});

app.listen(PORT, () => {
    console.log('========================================');
    console.log(`  Server đang chạy trên port ${PORT}`);
    console.log(`  http://localhost:${PORT}`);
    console.log('========================================');
    console.log(`  API Endpoints:`);
    console.log(`  POST   /api/auth/register      - Đăng ký`);
    console.log(`  POST   /api/auth/login          - Đăng nhập`);
    console.log(`  GET    /api/auth/me             - Thông tin user (token)`);
    console.log(`  PUT    /api/auth/update         - Cập nhật user (token)`);
    console.log(`  PUT    /api/auth/change-password - Đổi mật khẩu (token)`);
    console.log(`  GET    /api/products            - Danh sách sản phẩm`);
    console.log(`  GET    /api/products/:masp      - Chi tiết sản phẩm`);
    console.log(`  GET    /api/cart                - Giỏ hàng (token)`);
    console.log(`  POST   /api/cart/add            - Thêm vào giỏ (token)`);
    console.log(`  PUT    /api/cart/update         - Cập nhật giỏ (token)`);
    console.log(`  DELETE /api/cart/remove/:id     - Xóa khỏi giỏ (token)`);
    console.log(`  POST   /api/orders/create       - Tạo đơn hàng (token)`);
    console.log(`  GET    /api/orders/my-orders    - Đơn hàng của tôi (token)`);
    console.log(`  GET    /api/orders/all          - Tất cả đơn (admin)`);
    console.log(`  PUT    /api/orders/:id/status   - Cập nhật trạng thái (admin)`);
    console.log(`  GET    /api/admin/dashboard     - Dashboard (admin)`);
    console.log(`  GET    /api/admin/users         - Danh sách users (admin)`);
    console.log(`  POST   /api/payment/vnpay/create - Tạo thanh toán VNPay (token)`);
    console.log(`  GET    /api/payment/vnpay_return - VNPay callback`);
    console.log(`  POST   /api/payment/momo/create  - Tạo thanh toán MoMo (token)`);
    console.log(`  POST   /api/payment/momo_ipn     - MoMo IPN callback`);
    console.log('========================================');
});
