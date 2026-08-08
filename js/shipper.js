var currentShipper = null;
var currentShipperOrders = [];
var currentDashboardOrders = [];

function getListShipper() {
    return JSON.parse(localStorage.getItem('ListShipper')) || [];
}

function setListShipper(list) {
    localStorage.setItem('ListShipper', JSON.stringify(list));
}

function shipperLogout() {
    localStorage.removeItem('shipper');
    localStorage.removeItem('currentShipper');
}

function getCurrentShipper() {
    return JSON.parse(localStorage.getItem('currentShipper')) || null;
}

function setCurrentShipper(s) {
    localStorage.setItem('currentShipper', JSON.stringify(s));
}

window.onload = function () {
    list_products = getListProducts() || list_products;

    if (!localStorage.getItem('shipper')) {
        document.body.innerHTML = '<h1 style="color:red;text-align:center;margin:50px;">Truy cập bị từ chối. Vui lòng đăng nhập với tài khoản shipper!</h1>';
        return;
    }

    currentShipper = getCurrentShipper();
    if (!currentShipper) {
        document.body.innerHTML = '<h1 style="color:red;text-align:center;margin:50px;">Không tìm thấy thông tin shipper!</h1>';
        return;
    }

    document.getElementById('shipperName').textContent = '🚚 ' + currentShipper.name;
    document.getElementById('shipperWelcome').textContent = currentShipper.name;

    showTab('dashboard');
    loadShipperData();
};

function showTab(tab) {
    var els = document.querySelectorAll('.main > div');
    for (var e of els) e.style.display = 'none';

    var sidebar = document.querySelector('.sidebar');
    var links = sidebar.querySelectorAll('a');
    for (var a of links) a.classList.remove('active');

    if (tab === 'dashboard') {
        document.getElementById('shipperDashboard').style.display = 'block';
        event.target ? event.target.classList.add('active') : sidebar.querySelectorAll('a')[0].classList.add('active');
        loadShipperData();
    } else if (tab === 'orders') {
        document.getElementById('shipperOrders').style.display = 'block';
        event.target ? event.target.classList.add('active') : sidebar.querySelectorAll('a')[1].classList.add('active');
        loadAllShipperOrders();
    }
}

function loadShipperData() {
    var listUser = getListUser();
    var shipperName = currentShipper.name;
    var canNhan = []; // Đã duyệt - có thể nhận giao
    var dangGiao = []; // Đang giao - đã nhận
    var daGiao = []; // Đã giao hàng
    var thatBai = []; // Giao thất bại lần 1

    for (var u of listUser) {
        for (var dh of (u.donhang || [])) {
            var tt = dh.tinhTrang;
            var assignedShipper = dh.shipper || '';
            if (tt === 'Đã duyệt' && !assignedShipper) {
                canNhan.push({ user: u, donhang: dh });
            } else if (assignedShipper === shipperName && tt === 'Đang giao') {
                dangGiao.push({ user: u, donhang: dh });
            } else if (assignedShipper === shipperName && tt === 'Đã giao hàng') {
                daGiao.push({ user: u, donhang: dh });
            } else if (assignedShipper === shipperName && tt === 'Giao thất bại lần 1') {
                thatBai.push({ user: u, donhang: dh });
            }
        }
    }

    // Summary
    document.getElementById('shipperSummary').innerHTML = `
        <div class="summary-card pending"><div class="num">${canNhan.length}</div><div class="label">Chờ nhận giao</div></div>
        <div class="summary-card shipping"><div class="num">${dangGiao.length}</div><div class="label">Đang giao</div></div>
        <div class="summary-card done"><div class="num">${daGiao.length}</div><div class="label">Đã giao</div></div>
        <div class="summary-card" style="border-left:4px solid #ff9800;"><div class="num" style="color:#ff9800;">${thatBai.length}</div><div class="label">Thất bại</div></div>
    `;

    // Order list
    var html = '';
    var allOrders = [];

    // Đơn chờ nhận giao (Đã duyệt)
    for (var o of canNhan) {
        allOrders.push({ type: 'pending', user: o.user, donhang: o.donhang });
    }
    // Đơn đang giao
    for (var o of dangGiao) {
        allOrders.push({ type: 'shipping', user: o.user, donhang: o.donhang });
    }
    // Đơn giao thất bại
    for (var o of thatBai) {
        allOrders.push({ type: 'failed', user: o.user, donhang: o.donhang });
    }

    currentDashboardOrders = allOrders;
    locDonDashboard();
}

function locDonDashboard() {
    var status = document.getElementById('dashboardStatusFilter').value;
    var keyword = document.getElementById('dashboardSearch').value.trim().toLowerCase();
    var from = document.getElementById('dashboardFromDate').value;
    var to = document.getElementById('dashboardToDate').value;
    var filtered = currentDashboardOrders.filter(function (o) {
        var dh = o.donhang;
        var dateOnly = new Date(dh.ngaymua).toISOString().slice(0, 10);
        var text = [dh.ngaymua, o.user.username, o.user.ho, o.user.ten, dh.phone, dh.shipping_address].join(' ').toLowerCase();
        return (status === 'all' || dh.tinhTrang === status) && (!keyword || text.indexOf(keyword) >= 0) && (!from || dateOnly >= from) && (!to || dateOnly <= to);
    });
    document.getElementById('shipperOrderList').innerHTML = filtered.length ? filtered.map(renderOrderCard).join('') : '<div style="text-align:center;padding:40px;color:#999;">Không tìm thấy đơn hàng phù hợp.</div>';
}

function renderOrderCard(o) {
    var dh = o.donhang;
    var u = o.user;
    var tt = dh.tinhTrang;
    var total = 0;
    var spHtml = '';
    for (var s of (dh.sp || [])) {
        var p = timKiemTheoMa(list_products, s.ma);
        if (p) {
            var price = (p.promo && p.promo.name === 'giareonline') ? p.promo.value : p.price;
            total += stringToNum(price) * s.soluong;
            spHtml += '<div style="font-size:13px;color:#555;">• ' + p.name + ' x' + s.soluong + '</div>';
        }
    }

    var cardClass = 'order-card';
    if (tt === 'Đã duyệt') cardClass += ' pending';
    else if (tt === 'Đang giao') cardClass += ' shipping';
    else if (tt === 'Đã giao hàng') cardClass += ' done';
    else if (tt === 'Giao thất bại lần 1') cardClass += ' failed';

    var actions = '<button class="btn-secondary" onclick="xemChiTietDonHang(\'' + u.username + '\',\'' + dh.ngaymua + '\')"><i class="fa fa-eye"></i> Xem chi tiết</button>';
    if (tt === 'Đã duyệt') {
        actions = '<button class="btn-info" onclick="nhanGiao(\'' + u.username + '\',\'' + dh.ngaymua + '\')"><i class="fa fa-hand-o-right"></i> Nhận giao</button>';
    } else if (tt === 'Đang giao') {
        actions = '<button class="btn-success" onclick="shipperXuLy(\'' + u.username + '\',\'' + dh.ngaymua + '\',\'thanhcong\')"><i class="fa fa-check-circle"></i> Giao thành công</button>' +
                  '<button class="btn-warning" onclick="shipperXuLy(\'' + u.username + '\',\'' + dh.ngaymua + '\',\'thatbai\')"><i class="fa fa-exclamation-triangle"></i> Giao thất bại</button>';
    } else if (tt === 'Giao thất bại lần 1') {
        actions = '<button class="btn-info" onclick="shipperXuLy(\'' + u.username + '\',\'' + dh.ngaymua + '\',\'giaolai\')"><i class="fa fa-repeat"></i> Giao lại</button>' +
                  '<button class="btn-danger" onclick="shipperXuLy(\'' + u.username + '\',\'' + dh.ngaymua + '\',\'hoanhang\')"><i class="fa fa-undo"></i> Hoàn hàng</button>';
    }

    var diaChi = dh.shipping_address || 'Chưa cập nhật';
    var sdt = dh.phone || 'Chưa cập nhật';

    return '<div class="' + cardClass + '">' +
        '<div class="order-info">' +
            '<div><strong>' + u.ho + ' ' + u.ten + '</strong><br><span style="font-size:13px;color:#666;">' + diaChi + ' - ' + sdt + '</span></div>' +
            '<div style="text-align:right;"><span class="shipper-badge">' + tt + '</span><br><strong style="font-size:18px;color:#e53935;">' + numToString(total) + '₫</strong></div>' +
        '</div>' +
        '<div style="margin-top:8px;font-size:13px;color:#888;">Ngày: ' + new Date(dh.ngaymua).toLocaleString() + '</div>' +
        '<div style="margin-top:6px;">' + spHtml + '</div>' +
        '<div class="order-actions">' + actions + '</div>' +
    '</div>';
}

function nhanGiao(username, ngayMua) {
    if (!confirm('Xác nhận nhận đơn hàng này để giao?')) return;
    var listUser = getListUser();
    for (var u of listUser) {
        if (u.username === username) {
            for (var dh of (u.donhang || [])) {
                if (String(dh.ngaymua) === String(ngayMua) && dh.tinhTrang === 'Đã duyệt') {
                    dh.tinhTrang = 'Đang giao';
                    dh.shipper = currentShipper.name;
                    setListUser(listUser);
                    localStorage.setItem('orderStatusUpdated', Date.now().toString());
                    alert('Đã nhận đơn hàng! Đang tiến hành giao.');
                    loadShipperData();
                    return;
                }
            }
        }
    }
    alert('Không thể nhận đơn hàng này!');
}

function shipperXuLy(username, ngayMua, hanhDong) {
    var listUser = getListUser();
    var thongBao = '';

    for (var u of listUser) {
        if (u.username === username) {
            for (var dh of (u.donhang || [])) {
                if (String(dh.ngaymua) === String(ngayMua)) {
                    if (hanhDong === 'thanhcong') {
                        if (dh.tinhTrang !== 'Đang giao') { alert('Đơn không ở trạng thái đang giao!'); return; }
                        dh.tinhTrang = 'Đã giao hàng';
                        thongBao = 'Giao hàng thành công!';
                    } else if (hanhDong === 'thatbai') {
                        if (dh.tinhTrang !== 'Đang giao') { alert('Đơn không ở trạng thái đang giao!'); return; }
                        if (!confirm('Xác nhận giao thất bại? Sẽ giao lại sau.')) return;
                        dh.tinhTrang = 'Giao thất bại lần 1';
                        thongBao = 'Đã ghi nhận thất bại lần 1.';
                    } else if (hanhDong === 'giaolai') {
                        if (dh.tinhTrang !== 'Giao thất bại lần 1') { alert('Đơn không ở trạng thái thất bại!'); return; }
                        dh.tinhTrang = 'Đang giao';
                        thongBao = 'Đang giao lại!';
                    } else if (hanhDong === 'hoanhang') {
                        if (dh.tinhTrang !== 'Giao thất bại lần 1') { alert('Đơn không ở trạng thái thất bại!'); return; }
                        if (!confirm('Xác nhận hoàn hàng? Hàng sẽ trả về kho.')) return;
                        dh.tinhTrang = 'Hoàn hàng';
                        thongBao = 'Đã hoàn hàng!';
                    }

                    setListUser(listUser);
                    localStorage.setItem('orderStatusUpdated', Date.now().toString());
                    if (thongBao) alert(thongBao);
                    loadShipperData();
                    return;
                }
            }
        }
    }
}

function loadAllShipperOrders() {
    var listUser = getListUser();
    var html = '';
    var orders = [];

    for (var u of listUser) {
        for (var dh of (u.donhang || [])) {
            if (dh.shipper === currentShipper.name) {
                orders.push({ user: u, donhang: dh });
            }
        }
    }

    currentShipperOrders = orders;
    locDonShipper();
}

function locDonShipper() {
    var status = document.getElementById('shipperStatusFilter').value;
    var keyword = document.getElementById('shipperSearch').value.trim().toLowerCase();
    var from = document.getElementById('shipperFromDate').value;
    var to = document.getElementById('shipperToDate').value;
    var filtered = currentShipperOrders.filter(function (o) {
        var dh = o.donhang;
        var dateOnly = new Date(dh.ngaymua).toISOString().slice(0, 10);
        var text = [dh.ngaymua, o.user.username, o.user.ho, o.user.ten, dh.phone, dh.shipping_address].join(' ').toLowerCase();
        return (status === 'all' || dh.tinhTrang === status) && (!keyword || text.indexOf(keyword) >= 0) && (!from || dateOnly >= from) && (!to || dateOnly <= to);
    });
    var container = document.getElementById('shipperAllOrders');
    container.innerHTML = filtered.length ? filtered.map(renderOrderCard).join('') : '<div style="text-align:center;padding:40px;color:#999;">Không tìm thấy đơn hàng phù hợp.</div>';
}

function xemChiTietDonHang(username, ngayMua) {
    var found = currentShipperOrders.concat(currentDashboardOrders).find(function (o) { return o.user.username === username && String(o.donhang.ngaymua) === String(ngayMua); });
    if (!found) return;
    var dh = found.donhang;
    var items = (dh.sp || []).map(function (s) { var p = timKiemTheoMa(list_products, s.ma); return '<li>' + (p ? p.name : s.ma) + ' × ' + s.soluong + '</li>'; }).join('');
    var modal = document.createElement('div');
    modal.className = 'shipper-detail-modal';
    modal.innerHTML = '<div class="shipper-detail-box"><button class="detail-close" onclick="this.parentElement.parentElement.remove()">&times;</button><h2>Chi tiết đơn hàng</h2><p><b>Mã đơn:</b> ' + new Date(dh.ngaymua).getTime() + '</p><p><b>Khách hàng:</b> ' + found.user.ho + ' ' + found.user.ten + '</p><p><b>Số điện thoại:</b> ' + (dh.phone || 'Chưa cập nhật') + '</p><p><b>Địa chỉ:</b> ' + (dh.shipping_address || 'Chưa cập nhật') + '</p><p><b>Trạng thái:</b> ' + dh.tinhTrang + '</p><p><b>Sản phẩm:</b></p><ul>' + items + '</ul><button class="btn-info" onclick="this.parentElement.parentElement.remove()">Đóng</button></div>';
    document.body.appendChild(modal);
}
