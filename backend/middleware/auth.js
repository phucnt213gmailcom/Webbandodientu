const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'phongvu_secret_key_2024';

// Middleware xác thực token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
        return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập để tiếp tục!' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ success: false, message: 'Token không hợp lệ hoặc đã hết hạn!' });
        }
        req.user = user;
        next();
    });
}

// Middleware kiểm tra quyền admin
function requireAdmin(req, res, next) {
    if (req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Bạn không có quyền truy cập chức năng này!' });
    }
    next();
}

module.exports = { authenticateToken, requireAdmin };