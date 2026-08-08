const express = require('express');
const bcrypt = require('bcryptjs');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const database = require('../database');

const router = express.Router();

// Tất cả routes đều yêu cầu admin
router.use(authenticateToken, requireAdmin);

// DASHBOARD - Thống kê
router.get('/dashboard', (req, res) => {
    try {
        const stats = database.getDashboardStats();
        res.json({ success: true, ...stats });
    } catch (error) {
        console.error('Dashboard error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// QUẢN LÝ USER
// Lấy danh sách user
router.get('/users', (req, res) => {
    try {
        const users = database.getUsers().map(u => ({
            id: u.id,
            username: u.username,
            ho: u.ho,
            ten: u.ten,
            email: u.email,
            role: u.role,
            is_active: u.is_active,
            created_at: u.created_at,
            updated_at: u.updated_at
        }));
        res.json({ success: true, users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// Lấy chi tiết user
router.get('/users/:id', (req, res) => {
    try {
        const user = database.getUserById(parseInt(req.params.id));
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
        }
        const { password, ...userInfo } = user;
        res.json({ success: true, user: userInfo });
    } catch (error) {
        console.error('Get user error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// Thêm user mới (admin)
router.post('/users', (req, res) => {
    try {
        const { username, password, ho, ten, email, role } = req.body;

        if (!username || !password) {
            return res.status(400).json({ success: false, message: 'Vui lòng nhập tên đăng nhập và mật khẩu!' });
        }

        const existing = database.getUserByUsername(username);
        if (existing) {
            return res.status(400).json({ success: false, message: 'Tên đăng nhập đã tồn tại!' });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);
        const newUser = database.createUser({
            username,
            password: hashedPassword,
            ho,
            ten,
            email,
            role: role || 'user'
        });

        const { password: pwd, ...userInfo } = newUser;
        res.json({ success: true, message: 'Thêm người dùng thành công!', user: userInfo });
    } catch (error) {
        console.error('Create user error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// Cập nhật user
router.put('/users/:id', (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const { ho, ten, email, role, is_active } = req.body;

        const user = database.getUserById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
        }

        const updates = {};
        if (ho !== undefined) updates.ho = ho;
        if (ten !== undefined) updates.ten = ten;
        if (email !== undefined) updates.email = email;
        if (role !== undefined) updates.role = role;
        if (is_active !== undefined) updates.is_active = is_active;

        const updated = database.updateUser(userId, updates);
        const { password, ...userInfo } = updated;

        res.json({ success: true, message: 'Cập nhật người dùng thành công!', user: userInfo });
    } catch (error) {
        console.error('Update user error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// Xóa user
router.delete('/users/:id', (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const user = database.getUserById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
        }

        if (user.id === req.user.id) {
            return res.status(400).json({ success: false, message: 'Không thể xóa chính mình!' });
        }

        database.deleteUser(userId);
        res.json({ success: true, message: 'Xóa người dùng thành công!' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// Reset mật khẩu user
router.put('/users/:id/reset-password', (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        const user = database.getUserById(userId);
        if (!user) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy người dùng!' });
        }

        const newPassword = req.body.password || '123456';
        const hashedPassword = bcrypt.hashSync(newPassword, 10);
        database.updateUser(userId, { password: hashedPassword });

        res.json({ success: true, message: `Reset mật khẩu thành công! Mật khẩu mới: ${newPassword}` });
    } catch (error) {
        console.error('Reset password error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

module.exports = router;