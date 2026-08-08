const express = require('express');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const database = require('../database');

const router = express.Router();

// LẤY DANH SÁCH SẢN PHẨM
router.get('/', (req, res) => {
    try {
        let products = database.getProducts();
        const { search } = req.query;

        if (search) {
            products = products.filter(p =>
                p.name.toLowerCase().includes(search.toLowerCase())
            );
        }

        // Sắp xếp theo tên
        products.sort((a, b) => a.name.localeCompare(b.name));

        res.json({ success: true, products });
    } catch (error) {
        console.error('Get products error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// LẤY CHI TIẾT SẢN PHẨM THEO MÃ
router.get('/:masp', (req, res) => {
    try {
        const product = database.getProductByMasp(req.params.masp);

        if (!product) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm!' });
        }

        res.json({ success: true, product });
    } catch (error) {
        console.error('Get product error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// THÊM SẢN PHẨM (admin)
router.post('/', authenticateToken, requireAdmin, (req, res) => {
    const { masp, name, img, price, star, rateCount, promo_name, promo_value } = req.body;

    if (!masp || !name || !price) {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập đầy đủ thông tin sản phẩm!' });
    }

    try {
        const existing = database.getProductByMasp(masp);
        if (existing) {
            return res.status(400).json({ success: false, message: 'Mã sản phẩm đã tồn tại!' });
        }

        const product = database.createProduct({ masp, name, img, price, star, rateCount, promo_name, promo_value });
        res.json({ success: true, message: 'Thêm sản phẩm thành công!', product });
    } catch (error) {
        console.error('Create product error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// CẬP NHẬT SẢN PHẨM (admin)
router.put('/:masp', authenticateToken, requireAdmin, (req, res) => {
    try {
        const existing = database.getProductByMasp(req.params.masp);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm!' });
        }

        const { name, img, price, star, rateCount, promo_name, promo_value } = req.body;
        const product = database.updateProduct(req.params.masp, { name, img, price, star, rateCount, promo_name, promo_value });

        res.json({ success: true, message: 'Cập nhật sản phẩm thành công!', product });
    } catch (error) {
        console.error('Update product error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

// XÓA SẢN PHẨM (admin)
router.delete('/:masp', authenticateToken, requireAdmin, (req, res) => {
    try {
        const existing = database.getProductByMasp(req.params.masp);
        if (!existing) {
            return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm!' });
        }

        database.deleteProduct(req.params.masp);
        res.json({ success: true, message: 'Xóa sản phẩm thành công!' });
    } catch (error) {
        console.error('Delete product error:', error);
        res.status(500).json({ success: false, message: 'Lỗi server: ' + error.message });
    }
});

module.exports = router;