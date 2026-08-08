var currentUser;
var orderFilter = 'all';

// ===================== KHỞI TẠO =====================
window.onload = function () {
    khoiTao();
    currentUser = getCurrentUser();

    // Đồng bộ với ListUser để lấy dữ liệu mới nhất
    if (currentUser) {
        var listUser = getListUser();
        for (var u of listUser) {
            if (equalUser(currentUser, u)) {
                currentUser = u;
                setCurrentUser(u);
                break;
            }
        }
    }

    var hash = window.location.hash.replace('#', '');
    var activeTab = (hash === 'donhang' || hash === 'orders') ? 'orders' : 'profile';

    if (currentUser) {
        capNhat_ThongTin_CurrentUser();
        if (activeTab === 'orders') {
            hienThiDonHang();
        } else {
            hienThiProfile();
        }
    } else {
        hienThiDangNhap();
    }
};

// ===================== TAB =====================
function chuyenTab(tab) {
    var tabs = document.querySelectorAll('.user-tab');
    for (var i = 0; i < tabs.length; i++) {
        tabs[i].classList.remove('active');
        if (tabs[i].getAttribute('data-tab') === tab) {
            tabs[i].classList.add('active');
        }
    }
    if (tab === 'orders') hienThiDonHang();
    else hienThiProfile();
}

// ===================== ĐĂNG NHẬP =====================
function hienThiDangNhap() {
    var content = document.getElementById('tabContent');
    if (!content) return;
    content.innerHTML = '<div style="text-align:center;padding:60px 20px;">' +
        '<i class="fa fa-user-circle" style="font-size:60px;color:#d1d5db;display:block;margin-bottom:16px;"></i>' +
        '<h3 style="color:#374151;margin:0 0 8px 0;">Bạn chưa đăng nhập</h3>' +
        '<p style="color:#6b7280;margin:0 0 20px 0;">Vui lòng đăng nhập để xem thông tin và đơn hàng.</p>' +
        '<a href="index.html" style="display:inline-block;padding:10px 24px;background:#ee4d2d;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;">Về trang chủ</a>' +
        '</div>';
}

// ===================== PROFILE =====================
function hienThiProfile() {
    var user = currentUser;
    var content = document.getElementById('tabContent');
    if (!content || !user) return;

    var hoTen = user.name || (user.ho ? user.ho + ' ' + user.ten : '') || user.username || '...';

    content.innerHTML = '<div class="profile-section">' +
        '<div class="profile-header">' +
            '<div class="profile-avatar">' + hoTen.charAt(0).toUpperCase() + '</div>' +
            '<div class="profile-title">' +
                '<h3>' + hoTen + '</h3>' +
                '<span>@' + (user.username || '') + '</span>' +
            '</div>' +
        '</div>' +
        '<div class="profile-info-grid">' +
            '<div class="info-item"><div class="info-label">Email</div><div class="info-value">' + (user.email || 'Chưa cập nhật') + '</div></div>' +
            '<div class="info-item"><div class="info-label">Số điện thoại</div><div class="info-value">' + (user.phone || 'Chưa cập nhật') + '</div></div>' +
            '<div class="info-item"><div class="info-label">Địa chỉ</div><div class="info-value">' + (user.address || 'Chưa cập nhật') + '</div></div>' +
            '<div class="info-item"><div class="info-label">Tổng đơn hàng</div><div class="info-value">' + ((user.donhang && user.donhang.length) || 0) + ' đơn</div></div>' +
        '</div>' +
        '</div>';
}

// ===================== ĐƠN HÀNG =====================
function hienThiDonHang() {
    var content = document.getElementById('tabContent');
    if (!content) return;

    var dsDonHang = (currentUser && currentUser.donhang) ? currentUser.donhang : [];
    var dsLoc = locDonHang(dsDonHang, orderFilter);
    dsLoc.sort(function(a, b) { return new Date(b.ngaymua || 0) - new Date(a.ngaymua || 0); });

    // Đếm số lượng theo trạng thái
    var dem = { all: dsDonHang.length, pending: 0, approved: 0, shipping: 0, done: 0, failed: 0, cancelled: 0 };
    for (var i = 0; i < dsDonHang.length; i++) {
        var s = (dsDonHang[i].tinhTrang || '').toLowerCase();
        if (s.includes('chờ')) dem.pending++;
        else if (s.includes('duyệt') && !s.includes('chờ')) dem.approved++;
        else if (s.includes('đang giao')) dem.shipping++;
        else if (s.includes('thành công') || s.includes('đã giao') || s.includes('hoàn thành')) dem.done++;
        else if (s.includes('thất bại')) dem.failed++;
        else if (s.includes('hủy') || s.includes('hoàn hàng')) dem.cancelled++;
    }

    var html = '';

    // ====== THỐNG KÊ NHANH ======
    html += '<div class="order-stats">' +
        '<div class="stat-box" onclick="locDonHangClick(\'all\')"><strong>' + dem.all + '</strong><span>Tất cả</span></div>' +
        '<div class="stat-box pending" onclick="locDonHangClick(\'pending\')"><strong>' + dem.pending + '</strong><span>Chờ duyệt</span></div>' +
        '<div class="stat-box approved" onclick="locDonHangClick(\'approved\')"><strong>' + dem.approved + '</strong><span>Đã duyệt</span></div>' +
        '<div class="stat-box shipping" onclick="locDonHangClick(\'shipping\')"><strong>' + dem.shipping + '</strong><span>Đang giao</span></div>' +
        '<div class="stat-box done" onclick="locDonHangClick(\'done\')"><strong>' + dem.done + '</strong><span>Thành công</span></div>' +
        '<div class="stat-box failed" onclick="locDonHangClick(\'failed\')"><strong>' + dem.failed + '</strong><span>Thất bại</span></div>' +
        '<div class="stat-box cancelled" onclick="locDonHangClick(\'cancelled\')"><strong>' + dem.cancelled + '</strong><span>Đã hủy</span></div>' +
    '</div>';

    // ====== BỘ LỌC ======
    html += '<div class="orders-header">' +
        '<h3>📋 Lịch sử đơn hàng (' + dsLoc.length + ')</h3>' +
        '<div class="orders-filter">' +
            '<span class="filter-chip' + (orderFilter === 'all' ? ' active' : '') + '" onclick="locDonHangClick(\'all\')">Tất cả</span>' +
            '<span class="filter-chip' + (orderFilter === 'pending' ? ' active' : '') + '" onclick="locDonHangClick(\'pending\')">⏳ Chờ duyệt</span>' +
            '<span class="filter-chip' + (orderFilter === 'approved' ? ' active' : '') + '" onclick="locDonHangClick(\'approved\')">✅ Đã duyệt</span>' +
            '<span class="filter-chip' + (orderFilter === 'shipping' ? ' active' : '') + '" onclick="locDonHangClick(\'shipping\')">🚚 Đang giao</span>' +
            '<span class="filter-chip' + (orderFilter === 'done' ? ' active' : '') + '" onclick="locDonHangClick(\'done\')">🎉 Thành công</span>' +
            '<span class="filter-chip' + (orderFilter === 'failed' ? ' active' : '') + '" onclick="locDonHangClick(\'failed\')">❌ Thất bại</span>' +
            '<span class="filter-chip' + (orderFilter === 'cancelled' ? ' active' : '') + '" onclick="locDonHangClick(\'cancelled\')">🗑 Đã hủy</span>' +
        '</div>' +
    '</div>';

    if (dsLoc.length === 0) {
        html += '<div class="no-orders"><i class="fa fa-inbox"></i><h3>Không có đơn hàng</h3><p>Bạn chưa có đơn hàng nào ở mục này.</p></div>';
        content.innerHTML = html;
        return;
    }

    for (var i = 0; i < dsLoc.length; i++) {
        html += veDonHang(dsLoc[i]);
    }

    content.innerHTML = html;
}

function locDonHangClick(filter) {
    orderFilter = filter;
    hienThiDonHang();
}

function locDonHang(ds, filter) {
    if (filter === 'all') return ds;
    return ds.filter(function(o) {
        var s = (o.tinhTrang || '').toLowerCase();
        if (filter === 'pending') return s.includes('chờ xử lý') || s.includes('chờ duyệt');
        if (filter === 'approved') return (s.includes('đã duyệt') || s.includes('duyệt')) && !s.includes('chờ');
        if (filter === 'shipping') return s.includes('đang giao');
        if (filter === 'done') return s.includes('thành công') || s.includes('đã giao') || s.includes('hoàn thành');
        if (filter === 'failed') return s.includes('thất bại');
        if (filter === 'cancelled') return s.includes('hủy') || s.includes('hoàn hàng');
        return true;
    });
}

// ===================== VẼ ĐƠN HÀNG =====================
function veDonHang(dh) {
    var orderId = 'DH' + (dh.ngaymua ? new Date(dh.ngaymua).getTime() : Date.now());
    var ngay = dh.ngaymua ? formatDate(dh.ngaymua) : '...';
    var status = dh.tinhTrang || 'Đang chờ xử lý';
    var sps = dh.sp || [];
    var diaChi = dh.shipping_address || '';
    var sdt = dh.phone || '';
    var ghiChu = dh.note || '';

    // Tính tổng tiền + tạo HTML sản phẩm
    var tongTien = 0;
    var htmlSp = '';
    for (var i = 0; i < sps.length; i++) {
        var sp = sps[i];
        var p = timKiemTheoMa(list_products, sp.ma);
        var ten = p ? p.name : 'Sản phẩm';
        var img = p ? p.img : 'img/logo.jpg';
        var sl = sp.soluong || 1;
        var gia = 0;
        if (p) {
            gia = (p.promo && p.promo.name == 'giareonline') ? stringToNum(p.promo.value) : stringToNum(p.price);
        }
        tongTien += gia * sl;

        htmlSp += '<div class="order-product-item">' +
            '<img src="' + img + '" alt="' + ten + '" onerror="this.src=\'img/logo.jpg\'">' +
            '<div class="product-info">' +
                '<div class="product-name">' + ten + '</div>' +
                '<div class="product-meta">' +
                    '<span class="product-qty">x' + sl + '</span>' +
                    '<span class="product-price">' + numToString(gia) + '₫</span>' +
                '</div>' +
            '</div>' +
        '</div>';
    }

    // Trạng thái badge
    var statusInfo = getStatusInfo(status);

    var html = '<div class="order-card">' +
        // HEADER
        '<div class="order-card-header">' +
            '<div class="order-header-left">' +
                '<span class="order-id">#' + orderId + '</span>' +
                '<span class="order-date">' + ngay + '</span>' +
            '</div>' +
            '<div class="order-header-right">' +
                '<span class="order-status ' + statusInfo.class + '">' + statusInfo.icon + ' ' + status + '</span>' +
            '</div>' +
        '</div>' +

        // BODY
        '<div class="order-card-body">' +
            // Sản phẩm
            '<div class="order-products">' + htmlSp + '</div>' +

            // Timeline
            '<div class="order-timeline-container">' +
                '<div class="timeline-title">📌 Trạng thái đơn hàng</div>' +
                getTimeline(status) +
            '</div>' +

            // Thông tin giao hàng
            '<div class="order-info-section">' +
                '<div class="info-title"><i class="fa fa-info-circle"></i> Thông tin giao hàng</div>' +
                '<div class="order-meta-row">' +
                    (diaChi ? '<div class="order-meta-item"><span class="meta-icon">📍</span> <strong>Địa chỉ:</strong> ' + diaChi + '</div>' : '') +
                    (sdt ? '<div class="order-meta-item"><span class="meta-icon">📞</span> <strong>SĐT:</strong> ' + sdt + '</div>' : '') +
                    (ghiChu ? '<div class="order-meta-item"><span class="meta-icon">📝</span> <strong>Ghi chú:</strong> ' + ghiChu + '</div>' : '') +
                '</div>' +
            '</div>' +
        '</div>' +

        // FOOTER
        '<div class="order-card-footer">' +
            '<div class="order-total">Tổng tiền: <strong>' + numToString(tongTien) + '₫</strong></div>' +
        '</div>' +
    '</div>';

    return html;
}

// ===================== HELPER =====================
function getStatusInfo(status) {
    var s = (status || '').toLowerCase();
    if (s.includes('chờ')) return { class: 'status-pending', icon: '⏳' };
    if (s.includes('duyệt') && !s.includes('chờ')) return { class: 'status-confirmed', icon: '✅' };
    if (s.includes('đang giao')) return { class: 'status-shipping', icon: '🚚' };
    if (s.includes('thành công') || s.includes('đã giao') || s.includes('hoàn thành')) return { class: 'status-delivered', icon: '🎉' };
    if (s.includes('thất bại')) return { class: 'status-failed', icon: '❌' };
    if (s.includes('hủy') || s.includes('hoàn hàng')) return { class: 'status-cancelled', icon: '🗑' };
    return { class: 'status-pending', icon: '⏳' };
}

function getTimeline(status) {
    var s = (status || '').toLowerCase();
    var steps = [
        { label: 'Chờ duyệt', icon: '📋' },
        { label: 'Đã duyệt', icon: '✅' },
        { label: 'Đang giao', icon: '🚚' },
        { label: 'Hoàn thành', icon: '🎉' }
    ];
    var current = -1;
    if (s.includes('chờ')) current = 0;
    else if (s.includes('duyệt') && !s.includes('chờ')) current = 1;
    else if (s.includes('đang giao')) current = 2;
    else if (s.includes('thành công') || s.includes('đã giao') || s.includes('hoàn thành')) current = 3;

    // Trường hợp thất bại
    if (s.includes('thất bại')) {
        return '<div class="order-timeline failed">' +
            '<div class="tl-step done"><div class="tl-dot"></div><div class="tl-label">📋 Chờ duyệt</div></div>' +
            '<div class="tl-step done"><div class="tl-dot"></div><div class="tl-label">✅ Đã duyệt</div></div>' +
            '<div class="tl-step done"><div class="tl-dot"></div><div class="tl-label">🚚 Đang giao</div></div>' +
            '<div class="tl-step fail"><div class="tl-dot"></div><div class="tl-label" style="color:#ef4444;font-weight:700;">❌ Thất bại</div></div>' +
            '</div>';
    }

    // Trường hợp hủy
    if (s.includes('hủy') || s.includes('hoàn hàng')) {
        return '<div class="order-timeline cancelled">' +
            '<div class="tl-step done"><div class="tl-dot"></div><div class="tl-label">📋 Chờ duyệt</div></div>' +
            '<div class="tl-step fail"><div class="tl-dot"></div><div class="tl-label" style="color:#ef4444;font-weight:700;">🗑 Đã hủy</div></div>' +
            '</div>';
    }

    if (current < 0) return '';

    var html = '<div class="order-timeline">';
    for (var i = 0; i < steps.length; i++) {
        var cls = '';
        if (i < current) cls = 'done';
        else if (i === current) cls = 'active';
        else cls = '';
        html += '<div class="tl-step ' + cls + '"><div class="tl-dot"></div><div class="tl-label">' + steps[i].icon + ' ' + steps[i].label + '</div></div>';
    }
    html += '</div>';
    return html;
}

function formatDate(d) {
    if (!d) return '...';
    var date = new Date(d);
    if (isNaN(date.getTime())) return d;
    var dd = String(date.getDate()).padStart(2, '0');
    var mm = String(date.getMonth() + 1).padStart(2, '0');
    var yyyy = date.getFullYear();
    var h = String(date.getHours()).padStart(2, '0');
    var m = String(date.getMinutes()).padStart(2, '0');
    return dd + '/' + mm + '/' + yyyy + ' lúc ' + h + ':' + m;
}

// Logout
function logout() {
    if (window.confirm('Xác nhận đăng xuất?')) {
        localStorage.removeItem('CurrentUser');
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('admin');
        window.location.reload();
    }
}