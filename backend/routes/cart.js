const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const database = require('../database');

const router = express.Router();

// LẤY GIỎ HÀNG CỦA USER
router.get('/', authenticateToken, (req, res) => {
    try {
        const cartItems = database.getCart(req.user.id);

        // Kết hợp với thông tin sản phẩm
        const items = cartItems.map(item => {
            const product = database.getProductByMasp(item.product_id);
            if (!product) return null;

            const displayPrice = (product.promo_name === 'giareonline' && product.promo_value)
                ? parseFloat(product.promo_value)
                : product.price;
            const subtotal = displayPrice * item.quantity;

            return {
                ...item,
                name: product.name,
                img: product.img,
                price: product.price,
                displayPrice,
                subtotal
            };
        }).filter(Boolean);

        const totalPrice = items.reduce((sum, item) => sum + item.subtotal, 0);

        res.json({ success: true, items, totalPrice });
    } catch (error) {
        console.error('Get cart error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// THÊM SẢN PHẨM VÀO GIỎ HÀNG
router.post('/add', authenticateToken, (req, res) => {
    const { product_id, quantity } = req.body;

    if (!product_id) {
        return res.status(400).json({ success: false, message: 'Vui lòng chọn sản phẩm!' });
    }

    try {
        // Kiểm tra sản phẩm tồn tại
        const product = database.getProductByMasp(product_id);
        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm!' });
        }

        const qty = quantity || 1;
        const cartCount = database.addToCart(req.user.id, product_id, qty);

        res.json({
            success: true,
            message: 'Đã thêm sản phẩm vào giỏ hàng!',
            cartCount
        });
    } catch (error) {
        console.error('Add to cart error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// CẬP NHẬT SỐ LƯỢNG SẢN PHẨM TRONG GIỎ
router.put('/update', authenticateToken, (req, res) => {
    const { product_id, quantity } = req.body;

    if (!product_id || !quantity) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin!' });
    }

    if (quantity < 1) {
        return res.status(400).json({ success: false, message: 'Số lượng phải lớn hơn 0!' });
    }

    try {
        const result = database.updateCartItem(req.user.id, product_id, quantity);
        if (!result) {
            return res.status(404).json({ success: false, message: 'Sản phẩm không có trong giỏ hàng!' });
        }

        res.json({ success: true, message: 'Cập nhật số lượng thành công!' });
    } catch (error) {
        console.error('Update cart error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// XÓA SẢN PHẨM KHỎI GIỎ HÀNG
router.delete('/remove/:product_id', authenticateToken, (req, res) => {
    try {
        const cartCount = database.removeFromCart(req.user.id, req.params.product_id);
        res.json({
            success: true,
            message: 'Đã xóa sản phẩm khỏi giỏ hàng!',
            cartCount
        });
    } catch (error) {
        console.error('Remove from cart error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// XÓA TOÀN BỘ GIỎ HÀNG
router.delete('/clear', authenticateToken, (req, res) => {
    try {
        database.clearCart(req.user.id);
        res.json({ success: true, message: 'Đã xóa toàn bộ giỏ hàng!' });
    } catch (error) {
        console.error('Clear cart error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

module.exports = router;