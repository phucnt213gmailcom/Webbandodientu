var currentuser; // user hiện tại, biến toàn cục
window.onload = function () {
    khoiTao();

	// autocomplete cho khung tim kiem
	autocomplete(document.getElementById('search-box'), list_products);

	// thêm tags (từ khóa) vào khung tìm kiếm
	var tags = ["Samsung", "iPhone", "Huawei", "Oppo", "Mobi"];
	for (var t of tags) addTags(t, "index.html?search=" + t)

	currentuser = getCurrentUser();
	// Đồng bộ user hiện tại với ListUser để lấy giỏ hàng mới nhất
	if (currentuser) {
		var listUser = getListUser();
		for (var u of listUser) {
			if (equalUser(currentuser, u)) {
				currentuser = u;
				setCurrentUser(u);
				break;
			}
		}
	}
	addProductToTable(currentuser);
}

function addProductToTable(user) {
	var itemContainer = document.getElementsByClassName('cart-items')[0];
	var summaryContainer = document.getElementsByClassName('cart-summary')[0];

	// Đảm bảo user có mảng products
	if (user && !user.products) user.products = [];

	if (!user) {
		itemContainer.innerHTML = `<div class="cart-empty">
			<h2>Bạn chưa đăng nhập !!</h2>
			<p>Vui lòng đăng nhập để xem giỏ hàng và tiến hành thanh toán.</p>
		</div>`;
		summaryContainer.innerHTML = '';
		return;
	} else if (user.products.length == 0) {
		itemContainer.innerHTML = `<div class="cart-empty">
			<h2>Giỏ hàng trống !!</h2>
			<p>Thêm sản phẩm vào giỏ hàng để tiếp tục.</p>
		</div>`;
		summaryContainer.innerHTML = '';
		return;
	}

	var itemHtml = '';
	var totalPrice = 0;
	var totalQty = 0;

	for (var i = 0; i < user.products.length; i++) {
		var masp = user.products[i].ma;
		var soluongSp = user.products[i].soluong;
		var p = timKiemTheoMa(list_products, masp);
		var price = (p.promo.name == 'giareonline' ? p.promo.value : p.price);
		var thanhtien = stringToNum(price) * soluongSp;

		itemHtml += `
			<div class="cart-item-card">
				<div class="cart-item-thumb">
					<img src="` + p.img + `" alt="` + p.name + `">
				</div>
				<div class="cart-item-main">
					<div class="cart-item-header">
						<div>
							<a target="_blank" href="chitietsanpham.html?` + p.name.split(' ').join('-') + `" class="cart-item-name">` + p.name + `</a>
							<div class="cart-item-meta">` + promoToStringValue(p.promo) + `</div>
						</div>
						<div class="cart-item-price">` + price + ` ₫</div>
					</div>

					<div class="cart-item-actions">
						<div class="soluong">
							<button onclick="giamSoLuong('` + masp + `')"><i class="fa fa-minus"></i></button>
							<input type="number" min="1" onchange="capNhatSoLuongFromInput(this, '` + masp + `')" value="` + soluongSp + `">
							<button onclick="tangSoLuong('` + masp + `')"><i class="fa fa-plus"></i></button>
						</div>
						<div class="cart-item-total">Thành tiền: <strong>` + numToString(thanhtien) + ` ₫</strong></div>
						<button class="button remove-item" onclick="xoaSanPhamTrongGioHang(` + i + `)"><i class="fa fa-trash"></i></button>
					</div>
				</div>
			</div>`;

		totalQty += soluongSp;
		totalPrice += thanhtien;
	}

	itemContainer.innerHTML = itemHtml;
	summaryContainer.innerHTML = `
		<div class="summary-card">
			<h2>Tóm tắt đơn hàng</h2>
			<div class="summary-row"><span>Số lượng sản phẩm:</span><strong>` + totalQty + `</strong></div>
			<div class="summary-row"><span>Tạm tính:</span><strong>` + numToString(totalPrice) + ` ₫</strong></div>
			<div class="summary-row"><span>Phí vận chuyển:</span><strong>Miễn phí</strong></div>
			<div class="summary-row total"><span>Tổng cộng:</span><strong>` + numToString(totalPrice) + ` ₫</strong></div>
			<button class="button checkout" onclick="hienFormThanhToan()">Tiến hành thanh toán</button>
			<form class="checkout-form" id="checkout-form" onsubmit="xacNhanThanhToan(event)">
				<h3>Thông tin nhận hàng</h3>
				<label for="shipping-address">Địa chỉ nhận hàng <span>*</span></label>
				<textarea id="shipping-address" name="shipping_address" rows="3" required placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố">` + (currentuser.shipping_address || '') + `</textarea>
				<label for="shipping-phone">Số điện thoại <span>*</span></label>
				<input id="shipping-phone" name="phone" type="tel" required pattern="[0-9\\s+()-]{9,15}" value="` + (currentuser.phone || '') + `" placeholder="Ví dụ: 0901234567">
				<label for="payment-method">Phương thức thanh toán <span>*</span></label>
				<select id="payment-method" name="paymentMethod" required>
					<option value="cod">Tiền mặt khi nhận hàng</option>
					<option value="momo">MoMo</option>
					<option value="vnpay">VNPay</option>
				</select>
				<label for="shipping-note">Ghi chú</label>
				<textarea id="shipping-note" name="note" rows="2" placeholder="Ghi chú cho người giao hàng (không bắt buộc)"></textarea>
				<div class="checkout-form-actions">
					<button type="button" class="checkout-cancel" onclick="anFormThanhToan()">Hủy</button>
					<button type="submit" class="button checkout-submit">Xác nhận đặt hàng</button>
				</div>
			</form>
			<a class="continue-shopping" href="index.html"><i class="fa fa-arrow-left"></i> Tiếp tục mua sắm</a>
		</div>`;
}


function xoaSanPhamTrongGioHang(i) {
	if (window.confirm('Xác nhận hủy mua')) {
		currentuser.products.splice(i, 1);
		capNhatMoiThu();
	}
}

function hienFormThanhToan() {
	var form = document.getElementById('checkout-form');
	if (!form) return;
	form.classList.add('is-visible');
	form.querySelector('textarea').focus();
}

function anFormThanhToan() {
	var form = document.getElementById('checkout-form');
	if (form) form.classList.remove('is-visible');
}

function xacNhanThanhToan(event) {
	event.preventDefault();
	var c_user = getCurrentUser();
	var form = event.target;
	if(c_user.off) {
        alert('Tài khoản của bạn hiện đang bị khóa nên không thể mua hàng!');
        addAlertBox('Tài khoản của bạn đã bị khóa bởi Admin.', '#aa0000', '#fff', 10000);
        return;
	}
	
	if (!currentuser.products.length) {
		addAlertBox('Không có mặt hàng nào cần thanh toán !!', '#ffb400', '#fff', 2000);
		return;
	}
	if (window.confirm('Xác nhận đặt hàng với thông tin nhận hàng đã nhập?')) {
		// Lưu thông tin giao hàng để tự điền cho lần mua sau.
		currentuser.shipping_address = form.shipping_address.value.trim();
		currentuser.phone = form.phone.value.trim();
		setCurrentUser(currentuser);
		updateListUser(currentuser);
		var sanPhamDatHang = copyObject(currentuser.products);
		var tongTienDonHang = 0;
		sanPhamDatHang.forEach(function (item) {
			var product = timKiemTheoMa(list_products, item.ma);
			var price = product.promo && product.promo.name == 'giareonline' ? product.promo.value : product.price;
			tongTienDonHang += stringToNum(price) * Number(item.soluong);
		});
		var thongTinDonHang = {
			"sp": sanPhamDatHang,
			"ngaymua": new Date(),
			"tinhTrang": 'Đang chờ xử lý',
			"shipping_address": form.shipping_address.value.trim(),
			"phone": form.phone.value.trim(),
			"paymentMethod": form.paymentMethod.options[form.paymentMethod.selectedIndex].text,
			"note": form.note.value.trim()
		};
		for (var cartItem of currentuser.products) {
			var stockProduct = timKiemTheoMa(list_products, cartItem.ma);
			var stock = stockProduct && Number(stockProduct.stock || 0);
			if (!stockProduct || stock < Number(cartItem.soluong)) {
				alert('Sản phẩm "' + (stockProduct ? stockProduct.name : cartItem.ma) + '" không đủ tồn kho.');
				return;
			}
		}

		for (var itemToDeduct of currentuser.products) {
			var productToDeduct = timKiemTheoMa(list_products, itemToDeduct.ma);
			productToDeduct.stock = Number(productToDeduct.stock || 0) - Number(itemToDeduct.soluong);
			ghiLichSuKho('Xuất kho', productToDeduct.name, Number(itemToDeduct.soluong), 'Đặt hàng');
		}
		setListProducts(list_products);
		currentuser.donhang.push(thongTinDonHang);
		currentuser.products = [];
		capNhatMoiThu();
		hienBillThanhToan(thongTinDonHang, tongTienDonHang);
		addAlertBox('Các sản phẩm đã được gửi vào đơn hàng và chờ xử lý.', '#17c671', '#fff', 4000);
	}
}

function hienBillThanhToan(donHang, tongTien) {
	var maDon = new Date(donHang.ngaymua).getTime();
	var chiTiet = donHang.sp.map(function (item) {
		var product = timKiemTheoMa(list_products, item.ma);
		var price = product.promo && product.promo.name == 'giareonline' ? product.promo.value : product.price;
		return '<div class="bill-item"><span>' + product.name + ' x ' + item.soluong + '</span><strong>' + numToString(stringToNum(price) * item.soluong) + ' ₫</strong></div>';
	}).join('');
	var bill = document.createElement('div');
	bill.className = 'payment-success-overlay';
	bill.innerHTML = '<div class="payment-success-bill">' +
		'<button class="bill-close" onclick="this.parentElement.parentElement.remove()">&times;</button>' +
		'<div class="success-icon"><i class="fa fa-check"></i></div>' +
		'<h2>Thanh toán thành công!</h2>' +
		'<p class="bill-status">Đơn hàng đang chờ xử lý</p>' +
		'<div class="bill-info"><p><b>Mã đơn hàng:</b> ' + maDon + '</p><p><b>Thời gian:</b> ' + new Date(donHang.ngaymua).toLocaleString('vi-VN') + '</p></div>' +
		'<div class="bill-items">' + chiTiet + '</div>' +
		'<div class="bill-total"><span>Tổng thanh toán</span><strong>' + numToString(tongTien) + ' ₫</strong></div>' +
		'<p class="bill-detail"><b>Thanh toán:</b> ' + donHang.paymentMethod + '<br><b>Giao đến:</b> ' + donHang.shipping_address + '<br><b>Số điện thoại:</b> ' + donHang.phone + '</p>' +
		'<button class="button bill-done" onclick="this.parentElement.parentElement.remove()">Đóng hóa đơn</button>' +
		'</div>';
	document.body.appendChild(bill);
}

function xoaHet() {
	if (currentuser.products.length) {
		if (window.confirm('Bạn có chắc chắn muốn xóa hết sản phẩm trong giỏ !!')) {
			currentuser.products = [];
			capNhatMoiThu();
		}
	}
}

// Cập nhật số lượng lúc nhập số lượng vào input
function capNhatSoLuongFromInput(inp, masp) {
	var soLuongMoi = Number(inp.value);
	if (!soLuongMoi || soLuongMoi <= 0) soLuongMoi = 1;

	for (var p of currentuser.products) {
		if (p.ma == masp) {
			p.soluong = soLuongMoi;
		}
	}

	capNhatMoiThu();
}

function tangSoLuong(masp) {
	for (var p of currentuser.products) {
		if (p.ma == masp) {
			p.soluong++;
		}
	}

	capNhatMoiThu();
}

function giamSoLuong(masp) {
	for (var p of currentuser.products) {
		if (p.ma == masp) {
			if (p.soluong > 1) {
				p.soluong--;
			} else {
				return;
			}
		}
	}

	capNhatMoiThu();
}

function capNhatMoiThu() { // Mọi thứ
	animateCartNumber();

	// Đảm bảo currentuser có mảng products
	if (!currentuser.products) currentuser.products = [];

	// cập nhật danh sách sản phẩm trong localstorage
	setCurrentUser(currentuser);
	updateListUser(currentuser);

	// cập nhật danh sách sản phẩm ở table
	addProductToTable(currentuser);

	// Cập nhật trên header
	capNhat_ThongTin_CurrentUser();
}
