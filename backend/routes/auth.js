const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { authenticateToken } = require('../middleware/auth');
const database = require('../database');

const router = express.Router();

// ĐĂNG KÝ
router.post('/register', (req, res) => {
    try {
        const { username, password, ho, ten, email } = req.body;

        if (!username || !password) {
            return res.json({ success: false, message: 'Vui lòng nhập tên đăng nhập và mật khẩu!' });
        }

        if (password.length < 6) {
            return res.json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự!' });
        }

        const existing = database.getUserByUsername(username);
        if (existing) {
            return res.json({ success: false, message: 'Tên đăng nhập đã tồn tại!' });
        }

        const hashedPassword = bcrypt.hashSync(password, 10);
        const newUser = database.createUser({
            username,
            password: hashedPassword,
            ho,
            ten,
            email,
            role: 'user'
        });

        const token = jwt.sign(
            { id: newUser.id, username: newUser.username, role: newUser.role },
            process.env.JWT_SECRET || 'phongvu_secret_key_2024',
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            message: 'Đăng ký thành công!',
            token,
            user: {
                id: newUser.id,
                username: newUser.username,
                ho: newUser.ho,
                ten: newUser.ten,
                email: newUser.email,
                role: newUser.role
            }
        });
    } catch (error) {
        console.error('Register error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// ĐĂNG NHẬP
router.post('/login', (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.json({ success: false, message: 'Vui lòng nhập tên đăng nhập và mật khẩu!' });
        }

        const user = database.getUserByUsername(username);
        if (!user) {
            return res.json({ success: false, message: 'Tên đăng nhập hoặc mật khẩu không đúng!' });
        }

        if (!user.is_active) {
            return res.json({ success: false, message: 'Tài khoản đã bị khóa!' });
        }

        const validPassword = bcrypt.compareSync(password, user.password);
        if (!validPassword) {
            return res.json({ success: false, message: 'Tên đăng nhập hoặc mật khẩu không đúng!' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET || 'phongvu_secret_key_2024',
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            message: 'Đăng nhập thành công!',
            token,
            user: {
                id: user.id,
                username: user.username,
                ho: user.ho,
                ten: user.ten,
                email: user.email,
                role: user.role
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// LẤY THÔNG TIN USER HIỆN TẠI
router.get('/me', authenticateToken, (req, res) => {
    try {
        const user = database.getUserById(req.user.id);
        if (!user) {
            return res.json({ success: false, message: 'Không tìm thấy người dùng!' });
        }

        res.json({
            success: true,
            user: {
                id: user.id,
                username: user.username,
                ho: user.ho,
                ten: user.ten,
                email: user.email,
                role: user.role,
                is_active: user.is_active,
                created_at: user.created_at
            }
        });
    } catch (error) {
        console.error('Get profile error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// CẬP NHẬT THÔNG TIN USER
router.put('/update', authenticateToken, (req, res) => {
    try {
        const { ho, ten, email } = req.body;
        const updated = database.updateUser(req.user.id, { ho, ten, email });

        if (!updated) {
            return res.json({ success: false, message: 'Không tìm thấy người dùng!' });
        }

        res.json({
            success: true,
            message: 'Cập nhật thông tin thành công!',
            user: {
                id: updated.id,
                username: updated.username,
                ho: updated.ho,
                ten: updated.ten,
                email: updated.email,
                role: updated.role
            }
        });
    } catch (error) {
        console.error('Update profile error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// ĐỔI MẬT KHẨU
router.put('/change-password', authenticateToken, (req, res) => {
    try {
        const { oldPassword, newPassword } = req.body;

        if (!oldPassword || !newPassword) {
            return res.json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin!' });
        }

        if (newPassword.length < 6) {
            return res.json({ success: false, message: 'Mật khẩu mới phải có ít nhất 6 ký tự!' });
        }

        const user = database.getUserById(req.user.id);
        if (!user) {
            return res.json({ success: false, message: 'Không tìm thấy người dùng!' });
        }

        const validPassword = bcrypt.compareSync(oldPassword, user.password);
        if (!validPassword) {
            return res.json({ success: false, message: 'Mật khẩu cũ không đúng!' });
        }

        const hashedPassword = bcrypt.hashSync(newPassword, 10);
        database.updateUser(req.user.id, { password: hashedPassword });

        res.json({ success: true, message: 'Đổi mật khẩu thành công!' });
    } catch (error) {
        console.error('Change password error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

module.exports = router;