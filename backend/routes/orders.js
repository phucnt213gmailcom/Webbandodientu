const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const database = require('../database');

const router = express.Router();

// LẤY DANH SÁCH ĐƠN HÀNG CỦA USER HIỆN TẠI
router.get('/my-orders', authenticateToken, (req, res) => {
    try {
        const orders = database.getOrdersByUser(req.user.id);

        // Lấy chi tiết từng đơn hàng
        const result = orders.reverse().map(order => {
            const items = database.getOrderItems(order.id);
            const itemsWithImg = items.map(item => {
                const product = database.getProductByMasp(item.product_id);
                return { ...item, img: product ? product.img : '' };
            });
            return {
                ...order,
                total_items: items.length,
                items: itemsWithImg
            };
        });

        res.json({ success: true, orders: result });
    } catch (error) {
        console.error('Get my orders error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// LẤY TẤT CẢ ĐƠN HÀNG (admin)
router.get('/all', authenticateToken, requireAdmin, (req, res) => {
    try {
        const { status } = req.query;
        const orders = database.getAllOrders(status);

        // Lấy chi tiết và thông tin user
        const result = orders.reverse().map(order => {
            const user = database.getUserById(order.user_id);
            const items = database.getOrderItems(order.id);
            const itemsWithImg = items.map(item => {
                const product = database.getProductByMasp(item.product_id);
                return { ...item, img: product ? product.img : '' };
            });
            return {
                ...order,
                username: user ? user.username : '',
                ho: user ? user.ho : '',
                ten: user ? user.ten : '',
                total_items: items.length,
                items: itemsWithImg
            };
        });

        res.json({ success: true, orders: result });
    } catch (error) {
        console.error('Get all orders error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// TẠO ĐƠN HÀNG MỚI (từ giỏ hàng)
router.post('/create', authenticateToken, (req, res) => {
    const { shipping_address, phone, note } = req.body;

    if (!shipping_address || !phone) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập địa chỉ giao hàng và số điện thoại!' });
    }

    try {
        // Lấy giỏ hàng của user
        const cartItems = database.getCart(req.user.id);

        if (cartItems.length === 0) {
            return res.status(400).json({ success: false, message: 'Giỏ hàng trống! Vui lòng thêm sản phẩm vào giỏ.' });
        }

        // Tính tổng tiền và tạo order items
        let totalPrice = 0;
        const items = [];

        for (const cartItem of cartItems) {
            const product = database.getProductByMasp(cartItem.product_id);
            if (!product) continue;

            const price = (product.promo_name === 'giareonline' && product.promo_value)
                ? parseFloat(product.promo_value)
                : product.price;
            totalPrice += price * cartItem.quantity;

            items.push({
                product_id: cartItem.product_id,
                product_name: product.name,
                product_price: price,
                quantity: cartItem.quantity
            });
        }

        if (items.length === 0) {
            return res.status(400).json({ success: false, message: 'Không có sản phẩm hợp lệ trong giỏ hàng!' });
        }

        // Tạo đơn hàng
        const order = database.createOrder({
            user_id: req.user.id,
            total_price: totalPrice,
            shipping_address,
            phone,
            note: note || '',
            items
        });

        // Xóa giỏ hàng
        database.clearCart(req.user.id);

        res.json({
            success: true,
            message: 'Đặt hàng thành công!',
            order
        });
    } catch (error) {
        console.error('Create order error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// CẬP NHẬT TRẠNG THÁI ĐƠN HÀNG (admin)
router.put('/:id/status', authenticateToken, requireAdmin, (req, res) => {
    const { status } = req.body;
    const validStatuses = ['pending', 'confirmed', 'processing', 'shipping', 'delivered', 'cancelled'];

    if (!status || !validStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: 'Trạng thái không hợp lệ!' });
    }

    try {
        const orderId = parseInt(req.params.id);
        const order = database.getOrderById(orderId);

        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng!' });
        }

        const updated = database.updateOrderStatus(orderId, status);
        const user = database.getUserById(updated.user_id);

        res.json({
            success: true,
            message: 'Cập nhật trạng thái đơn hàng thành công!',
            order: {
                ...updated,
                username: user ? user.username : '',
                ho: user ? user.ho : '',
                ten: user ? user.ten : ''
            }
        });
    } catch (error) {
        console.error('Update order status error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// HỦY ĐƠN HÀNG (user hủy đơn của mình)
router.put('/:id/cancel', authenticateToken, (req, res) => {
    try {
        const orderId = parseInt(req.params.id);
        const order = database.getOrderById(orderId);

        if (!order) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng!' });
        }

        if (order.user_id !== req.user.id) {
            return res.status(403).json({ success: false, message: 'Bạn không có quyền hủy đơn hàng này!' });
        }

        if (order.status !== 'pending') {
            return res.status(400).json({ success: false, message: 'Chỉ có thể hủy đơn hàng đang chờ xử lý!' });
        }

        database.updateOrderStatus(orderId, 'cancelled');
        res.json({ success: true, message: 'Hủy đơn hàng thành công!' });
    } catch (error) {
        console.error('Cancel order error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

module.exports = router;