var TONGTIEN = 0;

window.onload = function () {
    // get data từ localstorage
    list_products = getListProducts() || list_products;
    khoiTaoTonKhoToiThieu();
    adminInfo = getListAdmin() || adminInfo;

    addEventChangeTab();

    if (window.localStorage.getItem('admin')) {
        addTableProducts();
        addTableDonHang();
        addTableKhachHang();
        addQuanLyTonKho();
        addDashboard();
        addThongKe();

        openTab('Trang Chủ')
    } else {
        document.body.innerHTML = `<h1 style="color:red; with:100%; text-align:center; margin: 50px;"> Truy cập bị từ chối.. </h1>`;
    }
}

function logOutAdmin() {
    window.localStorage.removeItem('admin');
}

function getListRandomColor(length) {
    let result = [];
    for(let i = length; i--;) {
        result.push(getRandomColor());
    }
    return result;
}

function addChart(id, chartOption) {
    var canvas = document.getElementById(id);
    // Hủy chart cũ nếu có để tránh chồng chéo
    if (canvas.chart) {
        canvas.chart.destroy();
    }
    var ctx = canvas.getContext('2d');
    canvas.chart = new Chart(ctx, chartOption);
}

function createChartConfig(
    title = 'Title',
    charType = 'bar', 
    labels = ['nothing'], 
    data = [2], 
    colors = ['red'], 
) {
    return {
        type: charType,
        data: {
            labels: labels,
            datasets: [{
                label: title,
                data: data,
                backgroundColor: colors,
                borderColor: colors,
                // borderWidth: 2
            }]
        },
        options: {
            title: {
                fontColor: '#1f2937',
                fontSize: 18,
                display: true,
                text: title
            },
            legend: {
                labels: {
                    fontColor: '#1f2937'
                }
            },
            scales: {
                yAxes: [{
                    ticks: {
                        beginAtZero: true,
                        fontColor: '#1f2937'
                    }
                }],
                xAxes: [{
                    ticks: {
                        fontColor: '#1f2937'
                    }
                }]
            }
        }
    };
}

function addThongKe() {
    var danhSachDonHang = getListDonHang(true);
    var listUser = getListUser();

    // ====== 1. Thống kê tổng quan (Summary Cards) ======
    var tongSoDonHang = danhSachDonHang.length;
    var tongSoUser = listUser.length;
    var tongSoSP = list_products.length;
    var tongTonKho = list_products.reduce(function (total, product) {
        return total + Number(product.stock || 0);
    }, 0);
    var tongDoanhThu = 0;
    var soDonDaDuyet = 0;
    var soDonChoXuLy = 0;
    var soDonDangGiao = 0;
    var soDonDaGiaoHang = 0;
    var soDonThatBai = 0;
    var soDonHoanHang = 0;
    var soDonDaHuy = 0;
    var tongSanPhamDaBan = 0;

    var thongKeHang = {}; // Thống kê theo hãng
    var thongKeTrangThai = {}; // Thống kê theo trạng thái đơn hàng

    danhSachDonHang.forEach(donHang => {
        // Thống kê trạng thái
        var trangThai = donHang.tinhTrang;
        if(!thongKeTrangThai[trangThai]) thongKeTrangThai[trangThai] = 0;
        thongKeTrangThai[trangThai]++;

        if(trangThai === 'Đã duyệt') soDonDaDuyet++;
        else if(trangThai === 'Đang chờ xử lý') soDonChoXuLy++;
        else if(trangThai === 'Đang giao') soDonDangGiao++;
        else if(trangThai === 'Đã giao hàng') soDonDaGiaoHang++;
        else if(trangThai === 'Giao thất bại lần 1') soDonThatBai++;
        else if(trangThai === 'Hoàn hàng') soDonHoanHang++;
        else if(trangThai === 'Đã hủy') soDonDaHuy++;

        // Nếu đơn hàng bị huỷ hoặc hoàn hàng thì không tính vào doanh thu
        if(trangThai === 'Đã hủy' || trangThai === 'Hoàn hàng') return;

        // Lặp qua từng sản phẩm trong đơn hàng
        donHang.sp.forEach(sanPhamTrongDonHang => {
            if(!sanPhamTrongDonHang.sanPham) return;
            let tenHang = sanPhamTrongDonHang.sanPham.company;
            let soLuong = sanPhamTrongDonHang.soLuong;
            let donGia = stringToNum(sanPhamTrongDonHang.sanPham.price);
            let thanhTien = soLuong * donGia;

            tongSanPhamDaBan += soLuong;
            tongDoanhThu += thanhTien;

            if(!thongKeHang[tenHang]) {
                thongKeHang[tenHang] = {
                    soLuongBanRa: 0,
                    doanhThu: 0,
                }
            }

            thongKeHang[tenHang].soLuongBanRa += soLuong;
            thongKeHang[tenHang].doanhThu += thanhTien;
        });
    });

    // Thêm các thẻ thống kê vào stats-grid
    var statsGrid = document.getElementById('thongKeSummary');
    if(statsGrid) {
        statsGrid.innerHTML = `
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">👥</span>
                <strong>` + tongSoUser + `</strong>
                <small>Người dùng</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">📦</span>
                <strong>` + tongSoSP + `</strong>
                <small>Sản phẩm</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">🏬</span>
                <strong>` + tongTonKho + `</strong>
                <small>Tổng tồn kho</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">🛒</span>
                <strong>` + tongSoDonHang + `</strong>
                <small>Đơn hàng</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">💰</span>
                <strong>` + numToString(tongDoanhThu) + `₫</strong>
                <small>Doanh thu</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">✅</span>
                <strong>` + soDonDaDuyet + `</strong>
                <small>Đã duyệt</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">⏳</span>
                <strong>` + soDonChoXuLy + `</strong>
                <small>Chờ xử lý</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">❌</span>
                <strong>` + soDonDaHuy + `</strong>
                <small>Đã hủy</small>
            </div>
            <div class="stats-card" style="display:flex; flex-direction:column; align-items:center; text-align:center;">
                <span style="font-size:2.5rem; margin-bottom:8px;">📱</span>
                <strong>` + tongSanPhamDaBan + `</strong>
                <small>Sản phẩm đã bán</small>
            </div>
        `;
    }

    // ====== 2. Vẽ biểu đồ ======
    var tenHangs = Object.keys(thongKeHang);
    var colors = getListRandomColor(tenHangs.length || 1);

    if(tenHangs.length === 0) {
        tenHangs = ['Chưa có dữ liệu'];
        colors = ['#ccc'];
    }

    // Chart 1: Số lượng bán ra theo hãng (Bar chart)
    addChart('myChart1', createChartConfig(
        'Số lượng bán ra theo hãng',
        'bar', 
        tenHangs, 
        Object.values(thongKeHang).map(_ => _.soLuongBanRa),
        colors,
    ));

    // Chart 2: Doanh thu theo hãng (Doughnut chart)
    addChart('myChart2', createChartConfig(
        'Doanh thu theo hãng',
        'doughnut', 
        tenHangs, 
        Object.values(thongKeHang).map(_ => _.doanhThu),
        colors,
    ));

    // Chart 3: Trạng thái đơn hàng (Pie chart)
    var trangThaiLabels = Object.keys(thongKeTrangThai);
    var trangThaiData = Object.values(thongKeTrangThai);
    var colorsTrangThai = getListRandomColor(trangThaiLabels.length || 1);
    if(trangThaiLabels.length === 0) {
        trangThaiLabels = ['Chưa có dữ liệu'];
        trangThaiData = [1];
        colorsTrangThai = ['#ccc'];
    }
    addChart('myChart3', createChartConfig(
        'Trạng thái đơn hàng',
        'pie', 
        trangThaiLabels, 
        trangThaiData,
        colorsTrangThai,
    ));

    // Chart 4: Top 5 sản phẩm bán chạy nhất (Horizontal Bar)
    var sanPhamBanChay = {};
    danhSachDonHang.forEach(donHang => {
        if(donHang.tinhTrang === 'Đã hủy') return;
        donHang.sp.forEach(sp => {
            if(!sp.sanPham) return;
            var tenSP = sp.sanPham.name;
            if(!sanPhamBanChay[tenSP]) sanPhamBanChay[tenSP] = 0;
            sanPhamBanChay[tenSP] += sp.soLuong;
        });
    });

    var spSorted = Object.entries(sanPhamBanChay)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

    var spLabels = spSorted.map(s => s[0]);
    var spData = spSorted.map(s => s[1]);
    var spColors = getListRandomColor(spLabels.length || 1);

    if(spLabels.length === 0) {
        spLabels = ['Chưa có dữ liệu'];
        spData = [1];
        spColors = ['#ccc'];
    }

    addChart('myChart4', {
        type: 'horizontalBar',
        data: {
            labels: spLabels,
            datasets: [{
                label: 'Số lượng bán',
                data: spData,
                backgroundColor: spColors,
                borderColor: spColors,
            }]
        },
        options: {
            title: {
                fontColor: '#1f2937',
                fontSize: 18,
                display: true,
                text: 'Top 5 sản phẩm bán chạy'
            },
            scales: {
                xAxes: [{
                    ticks: {
                        beginAtZero: true,
                        fontColor: '#1f2937'
                    }
                }],
                yAxes: [{
                    ticks: {
                        fontColor: '#1f2937'
                    }
                }]
            },
            legend: {
                display: false
            }
        }
    });
}

// ======================= Các Tab =========================
function addEventChangeTab() {
    var sidebar = document.getElementsByClassName('sidebar')[0];
    var list_a = sidebar.getElementsByTagName('a');
    for(var a of list_a) {
        if(!a.onclick) {
            a.addEventListener('click', function(event) {
                event.preventDefault();
                turnOff_Active();
                this.classList.add('active');
                var tab = this.textContent.trim();
                openTab(tab);
            })
        }
    }
}

function turnOff_Active() {
    var sidebar = document.getElementsByClassName('sidebar')[0];
    var list_a = sidebar.getElementsByTagName('a');
    for(var a of list_a) {
        a.classList.remove('active');
    }
}

function openTab(nameTab) {
    // ẩn hết
    var main = document.getElementsByClassName('main')[0].children;
    for(var e of main) {
        e.style.display = 'none';
    }

    // mở tab
    switch(nameTab) {
        case 'Dashboard':
        case 'Trang Chủ': 
            document.getElementsByClassName('home')[0].style.display = 'block'; 
            addDashboard();
            break;
        case 'Thống kê':
        case 'Thống Kê': 
            document.getElementsByClassName('thongke')[0].style.display = 'block';
            addThongKe(); 
            break;
        case 'Sản Phẩm':
        case 'Quản lý Sản Phẩm':
        case 'Quản lý sản phẩm': document.getElementsByClassName('sanpham')[0].style.display = 'block'; break;
        case 'Quản lý Tồn Kho':
        case 'Quản lý tồn kho': document.getElementsByClassName('tonkho')[0].style.display = 'block'; addQuanLyTonKho(); break;
        case 'Đơn Hàng':
        case 'Quản lý Đơn Hàng':
        case 'Quản lý đơn hàng': document.getElementsByClassName('donhang')[0].style.display = 'block'; break;
        case 'Khách Hàng':
        case 'Quản lý Khách Hàng':
        case 'Quản lý người dùng': document.getElementsByClassName('khachhang')[0].style.display = 'block'; break;
    }
}

// ========================== Sản Phẩm ========================
// Vẽ bảng danh sách sản phẩm
function addTableProducts() {
    var tc = document.getElementsByClassName('sanpham')[0].getElementsByClassName('table-content')[0];
    var s = `<table class="table-outline hideImg">`;

    for (var i = 0; i < list_products.length; i++) {
        var p = list_products[i];
        s += `<tr>
            <td style="width: 5%">` + (i+1) + `</td>
            <td style="width: 10%">` + p.masp + `</td>
            <td style="width: 40%">
                <a title="Xem chi tiết" target="_blank" href="chitietsanpham.html?` + p.name.split(' ').join('-') + `">` + p.name + `</a>
                <img src="` + p.img + `"></img>
            </td>
            <td style="width: 10%">` + p.price + `</td>
            <td style="width: 10%">` + (p.stock !== undefined ? p.stock : 0) + `</td>
            <td style="width: 10%">` + promoToStringValue(p.promo) + `</td>
            <td style="width: 15%">
                <div class="tooltip">
                    <i class="fa fa-wrench" onclick="addKhungSuaSanPham('` + p.masp + `')"></i>
                    <span class="tooltiptext">Sửa</span>
                </div>
                <div class="tooltip">
                    <i class="fa fa-trash" onclick="xoaSanPham('` + p.masp + `', '`+p.name+`')"></i>
                    <span class="tooltiptext">Xóa</span>
                </div>
            </td>
        </tr>`;
    }

    s += `</table>`;

    tc.innerHTML = s;
}

// Tìm kiếm
function timKiemSanPham(inp) {
    var kieuTim = document.getElementsByName('kieuTimSanPham')[0].value;
    var text = inp.value;

    // Lọc
    var vitriKieuTim = {'ma':1, 'ten':2}; // mảng lưu vị trí cột

    var listTr_table = document.getElementsByClassName('sanpham')[0].getElementsByClassName('table-content')[0].getElementsByTagName('tr');
    for (var tr of listTr_table) {
        var td = tr.getElementsByTagName('td')[vitriKieuTim[kieuTim]].innerHTML.toLowerCase();

        if (td.indexOf(text.toLowerCase()) < 0) {
            tr.style.display = 'none';
        } else {
            tr.style.display = '';
        }
    }
}

// Thêm
let previewSrc; // biến toàn cục lưu file ảnh đang thêm
function layThongTinSanPhamTuTable(id) {
    var khung = document.getElementById(id);
    var tr = khung.getElementsByTagName('tr');

    var masp = tr[1].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var name = tr[2].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var company = tr[3].getElementsByTagName('td')[1].getElementsByTagName('select')[0].value;
    var img = tr[4].getElementsByTagName('td')[1].getElementsByTagName('img')[0].src;
    var price = tr[5].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var stock = tr[6].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var star = tr[7].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var rateCount = tr[8].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var promoName = tr[9].getElementsByTagName('td')[1].getElementsByTagName('select')[0].value;
    var promoValue = tr[10].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;

    var screen = tr[12].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var os = tr[13].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var camara = tr[14].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var camaraFront = tr[15].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var cpu = tr[16].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var ram = tr[17].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var rom = tr[18].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var microUSB = tr[19].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;
    var battery = tr[20].getElementsByTagName('td')[1].getElementsByTagName('input')[0].value;

    if(isNaN(price)) {
        alert('Giá phải là số nguyên');
        return false;
    }

    if(isNaN(star)) {
        alert('Số sao phải là số nguyên');
        return false;
    }

    if(isNaN(rateCount)) {
        alert('Số đánh giá phải là số nguyên');
        return false;
    }

    if(isNaN(stock)) {
        alert('Số lượng tồn kho phải là số nguyên');
        return false;
    }

    try {
        var imageToSave = previewSrc || img;
        return {
            "name": name,
            "company": company,
            "img": imageToSave,
            "price": numToString(Number.parseInt(price, 10)),
            "stock": Number.parseInt(stock, 10),
            "star": Number.parseInt(star, 10),
            "rateCount": Number.parseInt(rateCount, 10),
            "promo": {
                "name": promoName,
                "value": promoValue
            },
            "detail": {
                "screen": screen,
                "os": os,
                "camara": camara,
                "camaraFront": camaraFront,
                "cpu": cpu,
                "ram": ram,
                "rom": rom,
                "microUSB": microUSB,
                "battery": battery
            },
            "masp" : masp
        }
    } catch(e) {
        alert('Lỗi: ' + e.toString());
        return false;
    }
}
function themSanPham() {
    var newSp = layThongTinSanPhamTuTable('khungThemSanPham');
    if(!newSp) return;

    for(var p of list_products) {
        if(p.masp == newSp.masp) {
            alert('Mã sản phẩm bị trùng !!');
            return false;
        }

        if(p.name == newSp.name) {
            alert('Tên sản phẩm bị trùng !!');
            return false;
        }
    }
     // Them san pham vao list_products
     list_products.push(newSp);

     // Lưu vào localstorage
     setListProducts(list_products);
 
     // Vẽ lại table
     addTableProducts();

    alert('Thêm sản phẩm "' + newSp.name + '" thành công.');
    document.getElementById('khungThemSanPham').style.transform = 'scale(0)';
}
function autoMaSanPham(company) {
    // hàm tự tạo mã cho sản phẩm mới
    if(!company) company = document.getElementsByName('chonCompany')[0].value;
    var index = 0;
    for (var i = 0; i < list_products.length; i++) {
        if (list_products[i].company == company) {
            index++;
        }
    }
    document.getElementById('maspThem').value = company.substring(0, 3) + index;
}

// Xóa
function xoaSanPham(masp, tensp) {
    if (window.confirm('Bạn có chắc muốn xóa ' + tensp)) {
        // Xóa
        for(var i = 0; i < list_products.length; i++) {
            if(list_products[i].masp == masp) {
                list_products.splice(i, 1);
            }
        }

        // Lưu vào localstorage
        setListProducts(list_products);

        // Vẽ lại table 
        addTableProducts();
    }
}

// Sửa
function suaSanPham(masp) {
    var sp = layThongTinSanPhamTuTable('khungSuaSanPham');
    if(!sp) return;

    for(var p of list_products) {
        if(p.masp == masp && p.masp != sp.masp) {
            alert('Mã sản phẩm bị trùng !!');
            return false;
        }

        if(p.name == sp.name && p.masp != sp.masp) {
            alert('Tên sản phẩm bị trùng !!');
            return false;
        }
    }

    for(var i = 0; i < list_products.length; i++) {
        if(list_products[i].masp == masp) {
            list_products[i] = sp;
        }
    }

    setListProducts(list_products);
    addTableProducts();

    previewSrc = null;
    alert('Sửa ' + sp.name + ' thành công');
    document.getElementById('khungSuaSanPham').style.transform = 'scale(0)';
}

function addKhungSuaSanPham(masp) {
    var sp;
    for(var p of list_products) {
        if(p.masp == masp) {
            sp = p;
        }
    }

    var s = `<span class="close" onclick="this.parentElement.style.transform = 'scale(0)';">&times;</span>
    <table class="overlayTable table-outline table-content table-header">
        <tr>
            <th colspan="2">`+sp.name+`</th>
        </tr>
        <tr>
            <td>Mã sản phẩm:</td>
            <td><input type="text" value="`+sp.masp+`"></td>
        </tr>
        <tr>
            <td>Tên sẩn phẩm:</td>
            <td><input type="text" value="`+sp.name+`"></td>
        </tr>
        <tr>
            <td>Hãng:</td>
            <td>
                <select>`
                    
    var company = ["Apple", "Samsung", "Oppo", "Nokia", "Huawei", "Xiaomi","Realme", "Vivo", "Philips", "Mobell", "Mobiistar", "Itel","Coolpad", "HTC", "Motorola"];
    for(var c of company) {
        if(sp.company == c)
            s += (`<option value="`+c+`" selected>`+c+`</option>`);
        else s += (`<option value="`+c+`">`+c+`</option>`);
    }

    s += `
                </select>
            </td>
        </tr>
        <tr>
            <td>Hình:</td>
            <td>
                <img class="hinhDaiDien" id="anhDaiDienSanPhamSua" src="`+sp.img+`">
                <input type="file" accept="image/*" onchange="capNhatAnhSanPham(this.files, 'anhDaiDienSanPhamSua')">
            </td>
        </tr>
        <tr>
            <td>Giá tiền (số nguyên):</td>
            <td><input type="text" value="`+stringToNum(sp.price)+`"></td>
        </tr>
        <tr>
            <td>Tồn kho:</td>
            <td><input type="text" value="`+(sp.stock !== undefined ? sp.stock : 0)+`"></td>
        </tr>
        <tr>
            <td>Số sao (số nguyên 0->5):</td>
            <td><input type="text" value="`+sp.star+`"></td>
        </tr>
        <tr>
            <td>Đánh giá (số nguyên):</td>
            <td><input type="text" value="`+sp.rateCount+`"></td>
        </tr>
        <tr>
            <td>Khuyến mãi:</td>
            <td>
                <select>
                    <option value="">Không</option>
                    <option value="tragop" `+(sp.promo.name == 'tragop'?'selected':'')+`>Trả góp</option>
                    <option value="giamgia" `+(sp.promo.name == 'giamgia'?'selected':'')+`>Giảm giá</option>
                    <option value="giareonline" `+(sp.promo.name == 'giareonline'?'selected':'')+`>Giá rẻ online</option>
                    <option value="moiramat" `+(sp.promo.name == 'moiramat'?'selected':'')+`>Mới ra mắt</option>
                </select>
            </td>
        </tr>
        <tr>
            <td>Giá trị khuyến mãi:</td>
            <td><input type="text" value="`+sp.promo.value+`"></td>
        </tr>
        <tr>
            <th colspan="2">Thông số kĩ thuật</th>
        </tr>
        <tr>
            <td>Màn hình:</td>
            <td><input type="text" value="`+sp.detail.screen+`"></td>
        </tr>
        <tr>
            <td>Hệ điều hành:</td>
            <td><input type="text" value="`+sp.detail.os+`"></td>
        </tr>
        <tr>
            <td>Camara sau:</td>
            <td><input type="text" value="`+sp.detail.camara+`"></td>
        </tr>
        <tr>
            <td>Camara trước:</td>
            <td><input type="text" value="`+sp.detail.camaraFront+`"></td>
        </tr>
        <tr>
            <td>CPU:</td>
            <td><input type="text" value="`+sp.detail.cpu+`"></td>
        </tr>
        <tr>
            <td>RAM:</td>
            <td><input type="text" value="`+sp.detail.ram+`"></td>
        </tr>
        <tr>
            <td>Bộ nhớ trong:</td>
            <td><input type="text" value="`+sp.detail.rom+`"></td>
        </tr>
        <tr>
            <td>Thẻ nhớ:</td>
            <td><input type="text" value="`+sp.detail.microUSB+`"></td>
        </tr>
        <tr>
            <td>Dung lượng Pin:</td>
            <td><input type="text" value="`+sp.detail.battery+`"></td>
        </tr>
        <tr>
            <td colspan="2"  class="table-footer"> <button onclick="suaSanPham('`+sp.masp+`')">SỬA</button> </td>
        </tr>
    </table>`
    previewSrc = sp.img;
    var khung = document.getElementById('khungSuaSanPham');
    khung.innerHTML = s;
    khung.style.transform = 'scale(1)';
}

// Cập nhật ảnh sản phẩm
function capNhatAnhSanPham(files, id) {
    // var url = '';
    // if(files.length) url = window.URL.createObjectURL(files[0]);
    
    // document.getElementById(id).src = url;

    const reader = new FileReader();
    reader.addEventListener("load", function () {
        // convert image file to base64 string
        previewSrc = reader.result;
        document.getElementById(id).src = previewSrc;
    }, false);

    if (files[0]) {
        reader.readAsDataURL(files[0]);
    }
} 

// Sắp Xếp sản phẩm
function sortProductsTable(loai) {
    var list = document.getElementsByClassName('sanpham')[0].getElementsByClassName("table-content")[0];
    var tr = list.getElementsByTagName('tr');

    quickSort(tr, 0, tr.length-1, loai, getValueOfTypeInTable_SanPham); // type cho phép lựa chọn sort theo mã hoặc tên hoặc giá ... 
    decrease = !decrease;
}

// Lấy giá trị của loại(cột) dữ liệu nào đó trong bảng
function getValueOfTypeInTable_SanPham(tr, loai) {
    var td = tr.getElementsByTagName('td');
    switch(loai) {
        case 'stt' : return Number(td[0].innerHTML);
        case 'masp' : return td[1].innerHTML.toLowerCase();
        case 'ten' : return td[2].innerHTML.toLowerCase();
        case 'gia' : return stringToNum(td[3].innerHTML);
        case 'khuyenmai' : return td[4].innerHTML.toLowerCase();
    }
    return false;
}

// ========================= Đơn Hàng ===========================
// Vẽ bảng
function addTableDonHang() {
    var tc = document.getElementsByClassName('donhang')[0].getElementsByClassName('table-content')[0];
    var s = `<table class="table-outline hideImg">`;

    var listDH = getListDonHang();

    TONGTIEN = 0;
    for (var i = 0; i < listDH.length; i++) {
        var d = listDH[i];
        var trangThai = d.tinhTrang;
        var actionHtml = '';

        // Admin chỉ duyệt hoặc hủy đơn, các hành động giao hàng do Shipper thực hiện
        if(trangThai == 'Đang chờ xử lý') {
            actionHtml = `
                <div class="tooltip">
                    <i class="fa fa-check" style="color:#10b981;" onclick="duyet('`+d.ma+`', 'duyet')"></i>
                    <span class="tooltiptext">Duyệt đơn</span>
                </div>
                <div class="tooltip">
                    <i class="fa fa-remove" style="color:#ef4444;" onclick="duyet('`+d.ma+`', 'huy')"></i>
                    <span class="tooltiptext">Hủy đơn</span>
                </div>`;
        } else if(trangThai == 'Đã duyệt') {
            actionHtml = `<span style="color:#999;font-size:12px;">⏳ Chờ shipper nhận</span>`;
        } else if(trangThai == 'Đang giao') {
            actionHtml = `<span style="color:#2196F3;font-size:12px;">🚚 Shipper đang giao</span>`;
        } else if(trangThai == 'Đã giao hàng') {
            actionHtml = `<span style="color:#4CAF50;font-size:12px;">✅ Đã giao</span>`;
        } else if(trangThai == 'Giao thất bại lần 1') {
            actionHtml = `<span style="color:#ff9800;font-size:12px;">⚠️ Chờ xử lý</span>`;
        } else if(trangThai == 'Hoàn hàng') {
            actionHtml = `<span style="color:#f44336;font-size:12px;">📦 Hoàn hàng</span>`;
        } else {
            actionHtml = `<span style="color:#999;font-size:12px;">—</span>`;
        }

        s += `<tr>
            <td style="width: 5%">` + (i+1) + `</td>
            <td style="width: 13%">` + d.ma + `</td>
            <td style="width: 7%">` + d.khach + `</td>
            <td style="width: 20%">` + d.sp + `</td>
            <td style="width: 15%">` + d.tongtien + `</td>
            <td style="width: 10%">` + d.ngaygio + `</td>
            <td style="width: 10%">` + d.tinhTrang + `</td>
            <td style="width: 10%">` + actionHtml + `</td>
        </tr>`;
        TONGTIEN += stringToNum(d.tongtien);
    }

    s += `</table>`;
    tc.innerHTML = s;
}

function getListDonHang(traVeDanhSachSanPham = false) {
    var u = getListUser();
    var result = [];
    for(var i = 0; i < u.length; i++) {
        for(var j = 0; j < u[i].donhang.length; j++) {
            // Tổng tiền
            var tongtien = 0;
            for(var s of u[i].donhang[j].sp) {
                var timsp = timKiemTheoMa(list_products, s.ma);
                if(timsp.promo.name == 'giareonline') tongtien += stringToNum(timsp.promo.value);
                else tongtien += stringToNum(timsp.price);
            }

            // Ngày giờ
            var x = new Date(u[i].donhang[j].ngaymua).toLocaleString();

            // Các sản phẩm - dạng html
            var sps = '';
            for(var s of u[i].donhang[j].sp) {
                sps += `<p style="text-align: right">`+(timKiemTheoMa(list_products, s.ma).name + ' [' + s.soluong + ']') + `</p>`;
            }

            var diaChi = u[i].donhang[j].shipping_address || 'Chưa cập nhật';
            var soDienThoai = u[i].donhang[j].phone || 'Chưa cập nhật';
            var phuongThucThanhToan = u[i].donhang[j].paymentMethod || 'Tiền mặt khi nhận hàng';
            var ghiChu = u[i].donhang[j].note || '';
            var thongTinHoaDon = `
                <div style="margin-top: 8px; font-size: 12px; line-height: 1.5; text-align: left; border-top: 1px dashed #ccc; padding-top: 6px;">
                    <p style="margin: 1px 0;"><strong>Địa chỉ:</strong> ` + diaChi + `</p>
                    <p style="margin: 1px 0;"><strong>SĐT:</strong> ` + soDienThoai + `</p>
                    <p style="margin: 1px 0;"><strong>Thanh toán:</strong> ` + phuongThucThanhToan + `</p>
                    ` + (ghiChu ? `<p style="margin: 1px 0;"><strong>Ghi chú:</strong> ` + ghiChu + `</p>` : '') + `
                </div>`;

            // Các sản phẩm - dạng mảng
            var danhSachSanPham = [];
            for(var s of u[i].donhang[j].sp) {
                danhSachSanPham.push({
                    sanPham: timKiemTheoMa(list_products, s.ma),
                    soLuong: s.soluong,
                });
            }

            // Lưu vào result - giữ nguyên trạng thái gốc
            var tinhTrang = u[i].donhang[j].tinhTrang;

            result.push({
                "ma": u[i].donhang[j].ngaymua.toString(),
                "khach": u[i].username,
                "sp": traVeDanhSachSanPham ? danhSachSanPham : sps + thongTinHoaDon,
                "tongtien": numToString(tongtien),
                "ngaygio": x,
                "tinhTrang": tinhTrang
            });
        }
    }
    return result;
}

// Duyệt - xử lý quy trình đơn hàng
function duyet(maDonHang, hanhDong) {
    var u = getListUser();
    var daCapNhat = false;
    var thongBao = '';

    for(var i = 0; i < u.length; i++) {
        for(var j = 0; j < u[i].donhang.length; j++) {
            if(u[i].donhang[j].ngaymua == maDonHang) {
                var tinhTrang = u[i].donhang[j].tinhTrang;

                if(hanhDong == 'duyet') { // Duyệt đơn: Đang chờ xử lý -> Đã duyệt
                    if(tinhTrang == 'Đang chờ xử lý') {
                        u[i].donhang[j].tinhTrang = 'Đã duyệt';
                        daCapNhat = true;
                        thongBao = 'Đã duyệt đơn hàng thành công!';
                    } else {
                        alert('Không thể duyệt đơn hàng ở trạng thái hiện tại!');
                        return;
                    }
                } else if(hanhDong == 'huy') { // Hủy đơn
                    if(tinhTrang == 'Đang chờ xử lý') {
                        if(window.confirm('Bạn có chắc muốn hủy đơn hàng này?')) {
                            u[i].donhang[j].tinhTrang = 'Đã hủy';
							raHangVeKho(u[i].donhang[j]);
                            daCapNhat = true;
                            thongBao = 'Đã hủy đơn hàng!';
                        }
                    } else {
                        alert('Không thể hủy đơn hàng ở trạng thái này!');
                        return;
                    }
                } else if(hanhDong == 'giaohang') { // Giao hàng: Đã duyệt -> Đang giao
                    if(tinhTrang == 'Đã duyệt') {
                        u[i].donhang[j].tinhTrang = 'Đang giao';
                        daCapNhat = true;
                        thongBao = 'Đã chuyển sang trạng thái đang giao hàng!';
                    } else {
                        alert('Đơn hàng chưa được duyệt!');
                        return;
                    }
                } else if(hanhDong == 'thanhcong') { // Giao thành công: Đang giao -> Đã giao hàng
                    if(tinhTrang == 'Đang giao') {
                        u[i].donhang[j].tinhTrang = 'Đã giao hàng';
                        daCapNhat = true;
                        thongBao = 'Giao hàng thành công!';
                    } else {
                        alert('Đơn hàng không ở trạng thái đang giao!');
                        return;
                    }
                } else if(hanhDong == 'thatbai') { // Giao thất bại lần 1: Đang giao -> Giao thất bại lần 1
                    if(tinhTrang == 'Đang giao') {
                        if(window.confirm('Xác nhận giao hàng thất bại? Sẽ giao lại sau.')) {
                            u[i].donhang[j].tinhTrang = 'Giao thất bại lần 1';
                            daCapNhat = true;
                            thongBao = 'Đã ghi nhận giao thất bại lần 1. Sẽ giao lại!';
                        }
                    } else {
                        alert('Đơn hàng không ở trạng thái đang giao!');
                        return;
                    }
                } else if(hanhDong == 'giaolai') { // Giao lại: Giao thất bại lần 1 -> Đang giao
                    if(tinhTrang == 'Giao thất bại lần 1') {
                        u[i].donhang[j].tinhTrang = 'Đang giao';
                        daCapNhat = true;
                        thongBao = 'Đang giao lại hàng!';
                    } else {
                        alert('Đơn hàng không ở trạng thái giao thất bại!');
                        return;
                    }
                } else if(hanhDong == 'hoanhang') { // Hoàn hàng: Giao thất bại lần 1 -> Hoàn hàng
                    if(tinhTrang == 'Giao thất bại lần 1') {
                        if(window.confirm('Xác nhận hoàn hàng? Hàng sẽ được trả về kho.')) {
                            u[i].donhang[j].tinhTrang = 'Hoàn hàng';
							raHangVeKho(u[i].donhang[j]);
                            daCapNhat = true;
                            thongBao = 'Đã hoàn hàng!';
                        }
                    } else {
                        alert('Đơn hàng không ở trạng thái giao thất bại!');
                        return;
                    }
                }

                var currentUser = getCurrentUser();
                if (currentUser && currentUser.username == u[i].username && currentUser.pass == u[i].pass) {
                    currentUser.donhang = copyObject(u[i].donhang);
                    setCurrentUser(currentUser);
                }
                break;
            }
        }
    }

    if (!daCapNhat) return;

    // lưu lại
    setListUser(u);
    window.localStorage.setItem('orderStatusUpdated', Date.now().toString());

    // vẽ lại
    addTableDonHang();

    if(thongBao) alert(thongBao);
}

function addDashboard() {
    var users = getListUser();
    var orders = getListDonHang(true);
    var pending = orders.filter(function (o) { return o.tinhTrang === 'Đang chờ xử lý'; }).length;
    var shipping = orders.filter(function (o) { return o.tinhTrang === 'Đang giao'; }).length;
    var lowStock = list_products.filter(function (p) { return Number(p.stock || 0) < 5; });
    document.getElementById('dashboardCards').innerHTML = '<div class="stats-card"><strong>' + users.length + '</strong><small>Khách hàng</small></div><div class="stats-card"><strong>' + orders.length + '</strong><small>Tổng đơn hàng</small></div><div class="stats-card"><strong>' + pending + '</strong><small>Đơn chờ xử lý</small></div><div class="stats-card"><strong>' + shipping + '</strong><small>Đang giao</small></div>';
    var recent = orders.slice(-5).reverse();
    document.getElementById('dashboardRecentOrders').innerHTML = recent.length ? recent.map(function (o) { return '<p><b>' + o.khach + '</b> - ' + o.tinhTrang + '<br><small>' + o.ngaygio + '</small></p>'; }).join('') : '<p>Chưa có đơn hàng.</p>';
    document.getElementById('dashboardLowStock').innerHTML = lowStock.length ? lowStock.map(function (p) { return '<p><b>' + p.name + '</b><br><small>Còn ' + Number(p.stock || 0) + ' sản phẩm</small></p>'; }).join('') : '<p>Tồn kho ổn định.</p>';
}

function addQuanLyTonKho() {
    var total = list_products.reduce(function (sum, p) { return sum + Number(p.stock || 0); }, 0);
    var summary = document.getElementById('tonKhoSummary');
    var table = document.getElementById('tonKhoTable');
    var history = document.getElementById('tonKhoHistory');
    if (!summary || !table || !history) return;
    summary.innerHTML = '<div class="stats-card"><span style="font-size:2rem">🏬</span><strong>' + total + '</strong><small>Tổng sản phẩm tồn</small></div><div class="stats-card"><span style="font-size:2rem">📦</span><strong>' + list_products.length + '</strong><small>Mặt hàng</small></div>';
    var rows = list_products.map(function (p, index) { var stock = Number(p.stock || 0); var status = stock <= 0 ? 'out-of-stock' : stock < 5 ? 'low-stock' : 'in-stock'; return '<tr data-stock-status="' + status + '"><td>' + (index + 1) + '</td><td>' + p.masp + '</td><td>' + p.name + '</td><td>' + stock + '</td><td>' + (stock <= 0 ? '<span class="stock-out">Hết hàng</span>' : stock < 5 ? '<span class="stock-low">Sắp hết</span>' : '<span class="stock-ok">Còn hàng</span>') + '</td></tr>'; }).join('');
    table.innerHTML = '<table class="table-outline"><tr><th>STT</th><th>Mã</th><th>Sản phẩm</th><th>Số lượng tồn</th><th>Trạng thái</th></tr>' + rows + '</table>';
    var logs = getLichSuKho();
    history.innerHTML = logs.length ? '<table class="table-outline"><tr><th>Thời gian</th><th>Loại</th><th>Sản phẩm</th><th>Số lượng</th><th>Ghi chú</th></tr>' + logs.slice().reverse().map(function (log) { return '<tr><td>' + new Date(log.time).toLocaleString('vi-VN') + '</td><td>' + log.type + '</td><td>' + log.product + '</td><td>' + log.quantity + '</td><td>' + log.note + '</td></tr>'; }).join('') + '</table>' : '<p>Chưa có lịch sử tồn kho.</p>';
}

function locTonKhoTheoTrangThai(status) {
    var rows = document.getElementById('tonKhoTable').getElementsByTagName('tr');
    for (var i = 1; i < rows.length; i++) {
        rows[i].style.display = status === 'all' || rows[i].getAttribute('data-stock-status') === status ? '' : 'none';
    }
}

function raHangVeKho(donHang) {
    if (donHang.daTraKho) return;
    (donHang.sp || []).forEach(function (item) {
        var ma = item.ma || item.masp;
        var product = timKiemTheoMa(list_products, ma);
        if (product) {
            var quantity = Number(item.soluong || item.soLuong || 0);
            product.stock = Number(product.stock || 0) + quantity;
            ghiLichSuKho('Nhập kho', product.name, quantity, donHang.tinhTrang === 'Đã hủy' ? 'Hủy đơn hàng' : 'Hoàn hàng');
        }
    });
    donHang.daTraKho = true;
    setListProducts(list_products);
}

function locDonHangTheoTrangThai(trangThai, btn) {
    // Cập nhật active class cho các nút
    var buttons = btn.parentElement.getElementsByClassName('status-btn');
    for(var b of buttons) {
        b.classList.remove('active');
    }
    btn.classList.add('active');

    // Lọc các dòng trong bảng đơn hàng
    var listTr_table = document.getElementsByClassName('donhang')[0].getElementsByClassName('table-content')[0].getElementsByTagName('tr');
    for (var tr of listTr_table) {
        if(trangThai === 'all') {
            tr.style.display = '';
        } else {
            var td = tr.getElementsByTagName('td')[6]; // cột trạng thái ở index 6
            if(td && td.innerHTML.indexOf(trangThai) >= 0) {
                tr.style.display = '';
            } else {
                tr.style.display = 'none';
            }
        }
    }
}

function locDonHangTheoKhoangNgay() {
    var from = document.getElementById('fromDate').valueAsDate;
    var to = document.getElementById('toDate').valueAsDate;

    var listTr_table = document.getElementsByClassName('donhang')[0].getElementsByClassName('table-content')[0].getElementsByTagName('tr');
    for (var tr of listTr_table) {
        var td = tr.getElementsByTagName('td')[5].innerHTML;
        var d = new Date(td);

        if (d >= from && d <= to) {
            tr.style.display = '';
        } else {
            tr.style.display = 'none';
        }
    }
}

function timKiemDonHang(inp) {
    var kieuTim = document.getElementsByName('kieuTimDonHang')[0].value;
    var text = inp.value;

    // Lọc
    var vitriKieuTim = {'ma':1, 'khachhang':2, 'trangThai':6};

    var listTr_table = document.getElementsByClassName('donhang')[0].getElementsByClassName('table-content')[0].getElementsByTagName('tr');
    for (var tr of listTr_table) {
        var td = tr.getElementsByTagName('td')[vitriKieuTim[kieuTim]].innerHTML.toLowerCase();

        if (td.indexOf(text.toLowerCase()) < 0) {
            tr.style.display = 'none';
        } else {
            tr.style.display = '';
        }
    }
}

// Sắp xếp
function sortDonHangTable(loai) {
    var list = document.getElementsByClassName('donhang')[0].getElementsByClassName("table-content")[0];
    var tr = list.getElementsByTagName('tr');

    quickSort(tr, 0, tr.length-1, loai, getValueOfTypeInTable_DonHang); 
    decrease = !decrease;
}

// Lấy giá trị của loại(cột) dữ liệu nào đó trong bảng
function getValueOfTypeInTable_DonHang(tr, loai) {
    var td = tr.getElementsByTagName('td');
    switch(loai) {
        case 'stt': return Number(td[0].innerHTML);
        case 'ma' : return new Date(td[1].innerHTML); // chuyển về dạng ngày để so sánh ngày
        case 'khach' : return td[2].innerHTML.toLowerCase(); // lấy tên khách
        case 'sanpham' : return td[3].children.length;    // lấy số lượng hàng trong đơn này, length ở đây là số lượng <p>
        case 'tongtien' : return stringToNum(td[4].innerHTML); // trả về dạng giá tiền
        case 'ngaygio' : return new Date(td[5].innerHTML); // chuyển về ngày
        case 'trangthai': return td[6].innerHTML.toLowerCase(); //
    }
    return false;
}

// ====================== Khách Hàng =============================
// Vẽ bảng
function addTableKhachHang() {
    var tc = document.getElementsByClassName('khachhang')[0].getElementsByClassName('table-content')[0];
    var s = `<table class="table-outline hideImg">`;

    var listUser = getListUser();

    for (var i = 0; i < listUser.length; i++) {
        var u = listUser[i];
        s += `<tr>
            <td style="width: 5%">` + (i+1) + `</td>
            <td style="width: 15%">` + u.ho + ' ' + u.ten + `</td>
            <td style="width: 20%">` + u.email + `</td>
            <td style="width: 20%">` + u.username + `</td>
            <td style="width: 10%">` + u.pass + `</td>
            <td style="width: 10%">
                <div class="tooltip">
                    <label class="switch">
                        <input type="checkbox" `+(u.off?'':'checked')+` onclick="voHieuHoaNguoiDung(this, '`+u.username+`')">
                        <span class="slider round"></span>
                    </label>
                    <span class="tooltiptext">`+(u.off?'Mở':'Khóa')+`</span>
                </div>
                <div class="tooltip">
                    <i class="fa fa-pencil" onclick="suaThongTinNguoiDung('`+u.username+`')"></i>
                    <span class="tooltiptext">Sửa</span>
                </div>
                <div class="tooltip">
                    <i class="fa fa-remove" onclick="xoaNguoiDung('`+u.username+`')"></i>
                    <span class="tooltiptext">Xóa</span>
                </div>
            </td>
        </tr>`;
    }

    s += `</table>`;
    tc.innerHTML = s;
}

// Tìm kiếm
function timKiemNguoiDung(inp) {
    var kieuTim = document.getElementsByName('kieuTimKhachHang')[0].value;
    var text = inp.value;

    // Lọc
    var vitriKieuTim = {'ten':1, 'email':2, 'taikhoan':3};

    var listTr_table = document.getElementsByClassName('khachhang')[0].getElementsByClassName('table-content')[0].getElementsByTagName('tr');
    for (var tr of listTr_table) {
        var td = tr.getElementsByTagName('td')[vitriKieuTim[kieuTim]].innerHTML.toLowerCase();

        if (td.indexOf(text.toLowerCase()) < 0) {
            tr.style.display = 'none';
        } else {
            tr.style.display = '';
        }
    }
}

function openThemNguoiDung() {
    document.getElementById('khungThemNguoiDung').style.transform = 'scale(1)';
}

function suaThongTinNguoiDung(taikhoan) {
    var listUser = getListUser();
    var user = null;

    for (var i = 0; i < listUser.length; i++) {
        if (listUser[i].username == taikhoan) {
            user = listUser[i];
            break;
        }
    }

    if (!user) {
        alert('Không tìm thấy khách hàng này!');
        return;
    }

    // Lưu username cũ để kiểm tra sau
    document.getElementById('suaUserTitle').innerHTML = 'Sửa thông tin: ' + user.username;
    document.getElementById('suaUserOldUsername').value = user.username;
    document.getElementById('suaUserHo').value = user.ho;
    document.getElementById('suaUserTen').value = user.ten;
    document.getElementById('suaUserEmail').value = user.email;
    document.getElementById('suaUserUsername').value = user.username;
    document.getElementById('suaUserPass').value = user.pass;

    // Mở overlay
    document.getElementById('khungSuaNguoiDung').style.transform = 'scale(1)';
}

function suaThongTinNguoiDungSubmit() {
    var ho = document.getElementById('suaUserHo').value.trim();
    var ten = document.getElementById('suaUserTen').value.trim();
    var email = document.getElementById('suaUserEmail').value.trim();
    var username = document.getElementById('suaUserUsername').value.trim();
    var pass = document.getElementById('suaUserPass').value.trim();
    var oldUsername = document.getElementById('suaUserOldUsername').value;

    if (!ho || !ten || !email || !username || !pass) {
        alert('Không được để trống thông tin!');
        return;
    }

    var listUser = getListUser();
    var user = null;

    for (var i = 0; i < listUser.length; i++) {
        if (listUser[i].username == oldUsername) {
            user = listUser[i];
            break;
        }
    }

    if (!user) {
        alert('Không tìm thấy khách hàng!');
        return;
    }

    // Kiểm tra trùng username và email
    for (var i = 0; i < listUser.length; i++) {
        if (listUser[i].username == username && listUser[i].username != oldUsername) {
            alert('Tên tài khoản "' + username + '" đã có người sử dụng!');
            return;
        }
        if (listUser[i].email == email && listUser[i].username != oldUsername) {
            alert('Email "' + email + '" đã có người sử dụng!');
            return;
        }
    }

    user.ho = ho;
    user.ten = ten;
    user.email = email;
    user.username = username;
    user.pass = pass;

    setListUser(listUser);

    // Cập nhật currentUser nếu đang sửa chính mình
    var currentUser = getCurrentUser();
    if (currentUser && currentUser.username == oldUsername) {
        setCurrentUser(user);
    }

    addTableKhachHang();
    addTableDonHang();
    document.getElementById('khungSuaNguoiDung').style.transform = 'scale(0)';
    alert('Cập nhật thông tin khách hàng thành công!');
}

function themNguoiDungSubmit() {
    var ho = document.getElementById('themUserHo').value.trim();
    var ten = document.getElementById('themUserTen').value.trim();
    var email = document.getElementById('themUserEmail').value.trim();
    var username = document.getElementById('themUserUsername').value.trim();
    var pass = document.getElementById('themUserPass').value.trim();

    if (!ho || !ten || !email || !username || !pass) {
        alert('Không được để trống thông tin!');
        return;
    }

    var listUser = getListUser();

    // Kiểm tra trùng username và email
    for (var i = 0; i < listUser.length; i++) {
        if (listUser[i].username == username) {
            alert('Tên tài khoản "' + username + '" đã có người sử dụng!');
            return;
        }
        if (listUser[i].email == email) {
            alert('Email "' + email + '" đã có người sử dụng!');
            return;
        }
    }

    // Tạo user mới
    var newUser = {
        ho: ho,
        ten: ten,
        email: email,
        username: username,
        pass: pass,
        products: [],
        donhang: []
    };

    listUser.push(newUser);
    setListUser(listUser);

    addTableKhachHang();
    document.getElementById('khungThemNguoiDung').style.transform = 'scale(0)';

    // Reset form
    document.getElementById('themUserHo').value = '';
    document.getElementById('themUserTen').value = '';
    document.getElementById('themUserEmail').value = '';
    document.getElementById('themUserUsername').value = '';
    document.getElementById('themUserPass').value = '123456';

    alert('Thêm người dùng "' + username + '" thành công!');
}

// vô hiệu hóa người dùng (tạm dừng, không cho đăng nhập vào)
function voHieuHoaNguoiDung(inp, taikhoan) {
    var listUser = getListUser();
    for(var u of listUser) {
        if(u.username == taikhoan) {
            let value = !inp.checked
            u.off = value;
            setListUser(listUser);
            
            setTimeout(() => alert(`${value ? 'Khoá' : 'Mở khoá'} tải khoản ${u.username} thành công.`), 500);
            break;
        }
    }
    var span = inp.parentElement.nextElementSibling;
        span.innerHTML = (inp.checked?'Khóa':'Mở');
}

// Xóa người dùng
function xoaNguoiDung(taikhoan) {
    if(window.confirm('Xác nhận xóa '+taikhoan+'? \nMọi dữ liệu về '+taikhoan+' sẽ mất! Bao gồm cả những đơn hàng của '+taikhoan)) {
        var listuser = getListUser();
        for(var i = 0; i < listuser.length; i++) {
            if(listuser[i].username == taikhoan) {
                listuser.splice(i, 1); // xóa
                setListUser(listuser); // lưu thay đổi
                localStorage.removeItem('CurrentUser'); // đăng xuất khỏi tài khoản hiện tại (current user)
                addTableKhachHang(); // vẽ lại bảng khách hàng
                addTableDonHang(); // vẽ lại bảng đơn hàng
                return;
            }
        }
    }
}

// Sắp xếp
function sortKhachHangTable(loai) {
    var list = document.getElementsByClassName('khachhang')[0].getElementsByClassName("table-content")[0];
    var tr = list.getElementsByTagName('tr');

    quickSort(tr, 0, tr.length-1, loai, getValueOfTypeInTable_KhachHang); 
    decrease = !decrease;
}

function getValueOfTypeInTable_KhachHang(tr, loai) {
    var td = tr.getElementsByTagName('td');
    switch(loai) {
        case 'stt': return Number(td[0].innerHTML);
        case 'hoten' : return td[1].innerHTML.toLowerCase();
        case 'email' : return td[2].innerHTML.toLowerCase();
        case 'taikhoan' : return td[3].innerHTML.toLowerCase();    
        case 'matkhau' : return td[4].innerHTML.toLowerCase(); 
    }
    return false;
}

// ================== Sort ====================
// https://github.com/HoangTran0410/First_html_css_js/blob/master/sketch.js
var decrease = true; // Sắp xếp giảm dần

// loại là tên cột, func là hàm giúp lấy giá trị từ cột loai
function quickSort(arr, left, right, loai, func) {
    var pivot,
        partitionIndex;

    if (left < right) {
        pivot = right;
        partitionIndex = partition(arr, pivot, left, right, loai, func);

        //sort left and right
        quickSort(arr, left, partitionIndex - 1, loai, func);
        quickSort(arr, partitionIndex + 1, right, loai, func);
    }
    return arr;
}

function partition(arr, pivot, left, right, loai, func) {
    var pivotValue =  func(arr[pivot], loai),
        partitionIndex = left;
    
    for (var i = left; i < right; i++) {
        if (decrease && func(arr[i], loai) > pivotValue
        || !decrease && func(arr[i], loai) < pivotValue) {
            swap(arr, i, partitionIndex);
            partitionIndex++;
        }
    }
    swap(arr, right, partitionIndex);
    return partitionIndex;
}

function swap(arr, i, j) {
    var tempi = arr[i].cloneNode(true);
    var tempj = arr[j].cloneNode(true);
    arr[i].parentNode.replaceChild(tempj, arr[i]);
    arr[j].parentNode.replaceChild(tempi, arr[j]);
}

// ================= các hàm thêm ====================
// Chuyển khuyến mãi vễ dạng chuỗi tiếng việt
function promoToStringValue(pr) {
    switch (pr.name) {
        case 'tragop':
            return 'Góp ' + pr.value + '%';
        case 'giamgia':
            return 'Giảm ' + pr.value;
        case 'giareonline':
            return 'Online (' + pr.value + ')';
        case 'moiramat':
            return 'Mới';
    }
    return '';
}

function progress(percent, bg, width, height) {

    return `<div class="progress" style="width: ` + width + `; height:` + height + `">
                <div class="progress-bar bg-info" style="width: ` + percent + `%; background-color:` + bg + `"></div>
            </div>`
}

// for(var i = 0; i < list_products.length; i++) {
//     list_products[i].masp = list_products[i].company.substring(0, 3) + vitriCompany(list_products[i], i);
// }

// console.log(JSON.stringify(list_products));
