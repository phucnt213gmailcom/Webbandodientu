const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const database = require('./database');

// Khởi tạo database
database.initDatabase();

// Seed dữ liệu mẫu
function seedData() {
    const dbPath = path.join(__dirname, 'store.db.json');
    const rawData = fs.readFileSync(dbPath, 'utf-8');
    const db = JSON.parse(rawData);

    // Kiểm tra nếu đã có dữ liệu thì không seed
    if (db.users.length > 0 || db.products.length > 0) {
        console.log('Database already has data, skipping seed.');
        return;
    }

    console.log('Seeding database with sample data...');

    // ==================== USERS ====================
    const users = [
        {
            id: 1,
            username: 'admin',
            password: bcrypt.hashSync('admin123', 10),
            ho: 'Admin',
            ten: 'System',
            email: 'admin@phonestore.vn',
            role: 'admin',
            is_active: 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        },
        {
            id: 2,
            username: 'testuser',
            password: bcrypt.hashSync('123456', 10),
            ho: 'Nguyễn',
            ten: 'Văn A',
            email: 'test@example.com',
            role: 'user',
            is_active: 1,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        }
    ];

    // ==================== PRODUCTS ====================
    const products = [
        { masp: 'IP15PM', name: 'iPhone 15 Pro Max 256GB', img: 'img/products/iphone-15-pro-max.png', price: 33990000, star: 5, rateCount: 128, promo_name: 'giareonline', promo_value: '31990000' },
        { masp: 'IP15P', name: 'iPhone 15 Pro 128GB', img: 'img/products/iphone-15-pro.png', price: 27990000, star: 5, rateCount: 95, promo_name: 'giareonline', promo_value: '26490000' },
        { masp: 'IP15', name: 'iPhone 15 128GB', img: 'img/products/iphone-15.png', price: 19990000, star: 4, rateCount: 156, promo_name: 'giareonline', promo_value: '18990000' },
        { masp: 'IP14PM', name: 'iPhone 14 Pro Max 128GB', img: 'img/products/iphone-14-pro-max.png', price: 25990000, star: 4, rateCount: 89, promo_name: '', promo_value: '' },
        { masp: 'IP14', name: 'iPhone 14 128GB', img: 'img/products/iphone-14.png', price: 16990000, star: 4, rateCount: 203, promo_name: 'giareonline', promo_value: '15990000' },
        { masp: 'SS24U', name: 'Samsung Galaxy S24 Ultra', img: 'img/products/samsung-s24-ultra.png', price: 28990000, star: 5, rateCount: 112, promo_name: 'giareonline', promo_value: '26990000' },
        { masp: 'SS24P', name: 'Samsung Galaxy S24+', img: 'img/products/samsung-s24-plus.png', price: 21990000, star: 4, rateCount: 78, promo_name: '', promo_value: '' },
        { masp: 'SS24', name: 'Samsung Galaxy S24', img: 'img/products/samsung-s24.png', price: 17990000, star: 4, rateCount: 145, promo_name: 'giareonline', promo_value: '16990000' },
        { masp: 'OPF', name: 'OPPO Find X7 Ultra', img: 'img/products/oppo-find-x7.png', price: 24990000, star: 4, rateCount: 67, promo_name: '', promo_value: '' },
        { masp: 'OPR', name: 'OPPO Reno 11 Pro', img: 'img/products/oppo-reno-11-pro.png', price: 11990000, star: 3, rateCount: 89, promo_name: 'giareonline', promo_value: '10990000' },
        { masp: 'X14', name: 'Xiaomi 14 Pro', img: 'img/products/xiaomi-14-pro.png', price: 17990000, star: 4, rateCount: 56, promo_name: '', promo_value: '' },
        { masp: 'XR13', name: 'Xiaomi Redmi Note 13 Pro+', img: 'img/products/xiaomi-redmi-note-13-pro+.png', price: 8990000, star: 4, rateCount: 234, promo_name: 'giareonline', promo_value: '7990000' },
        { masp: 'GGP8P', name: 'Google Pixel 8 Pro', img: 'img/products/google-pixel-8-pro.png', price: 21990000, star: 4, rateCount: 45, promo_name: '', promo_value: '' },
        { masp: 'GGP8', name: 'Google Pixel 8', img: 'img/products/google-pixel-8.png', price: 16990000, star: 4, rateCount: 62, promo_name: 'giareonline', promo_value: '15990000' },
        { masp: 'ON12', name: 'OnePlus 12', img: 'img/products/oneplus-12.png', price: 19990000, star: 4, rateCount: 34, promo_name: '', promo_value: '' }
    ];

    db.users = users;
    db.products = products;

    fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
    console.log('Database seeded successfully!');
    console.log('========================================');
    console.log('  Sample accounts:');
    console.log('  Admin: admin / admin123');
    console.log('  User:  testuser / 123456');
    console.log('========================================');
    console.log(`  ${products.length} products added`);
    console.log(`  ${users.length} users added`);
    console.log('========================================');
}

seedData();