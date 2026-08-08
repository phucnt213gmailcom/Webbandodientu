# Ghi chú `classes.js` và `api.js`

## 1. `js/classes.js` làm gì?

File này không gọi API. Nó tạo dữ liệu JavaScript và dựng HTML cho sản phẩm.

### `User(...)`

Tạo đối tượng người dùng gồm:

- `username`, `pass`
- `ho`, `ten`, `email`
- `products`: sản phẩm trong giỏ hàng
- `donhang`: danh sách đơn hàng

### `equalUser(u1, u2)`

So sánh hai tài khoản bằng `username` và `pass`.

### `Promo(name, value)`

Tạo thông tin khuyến mãi. Hàm `toWeb()` chuyển khuyến mãi thành HTML:

- `giamgia`: giảm tiền
- `tragop`: trả góp
- `giareonline`: giá rẻ online
- `moiramat`: mới ra mắt

### `Product(...)`

Tạo đối tượng sản phẩm gồm:

- `masp`: mã sản phẩm
- `name`: tên
- `img`: hình ảnh
- `price`: giá
- `star`: số sao
- `rateCount`: số lượt đánh giá
- `promo`: khuyến mãi

Trường `stock` được đọc thêm từ dữ liệu sản phẩm để hiển thị tồn kho.

### `addToWeb(p, ele, returnString)`

Chuyển một sản phẩm thành thẻ HTML trong danh sách sản phẩm.

Luồng:

```text
sản phẩm p
  ↓
tính giá/khuyến mãi
  ↓
hiển thị hình, tên, giá, đánh giá
  ↓
hiển thị trạng thái tồn kho
  ↓
tạo nút thêm vào giỏ
```

Nếu `stock <= 0`:

- Hiển thị `HẾT HÀNG`.
- Nút thêm vào giỏ bị khóa.

Nếu `stock < 5`:

- Hiển thị `Sắp hết - còn X`.

Nếu `returnString = true`, hàm trả về chuỗi HTML. Nếu không, hàm thêm HTML vào phần tử `#products`.

## 2. `js/api.js` làm gì?

File này chứa các hàm gọi Backend API bằng `fetch()`.

API gốc:

```js
const API_BASE = 'http://localhost:3000/api';
```

Ví dụ:

```js
apiCall('/products')
```

sẽ gọi:

```text
http://localhost:3000/api/products
```

## 3. `apiCall(endpoint, options)`

Đây là hàm trung tâm của mọi API.

Nó tự động:

1. Ghép `API_BASE` với endpoint.
2. Gửi header `Content-Type: application/json`.
3. Đọc token từ `localStorage['token']`.
4. Gửi token dạng:

```text
Authorization: Bearer TOKEN
```

5. Đọc kết quả JSON.
6. Nếu server lỗi, trả về:

```js
{ success: false, message: 'Lỗi kết nối đến server!' }
```

## 4. Bảng tổng hợp API

| Hàm Frontend | Method | Endpoint Backend | Mục đích |
|---|---:|---|---|
| `apiLogin()` | POST | `/api/auth/login` | Đăng nhập |
| `apiRegister()` | POST | `/api/auth/register` | Đăng ký |
| `apiGetMe()` | GET | `/api/auth/me` | Lấy user hiện tại |
| `apiUpdateProfile()` | PUT | `/api/auth/update` | Sửa thông tin cá nhân |
| `apiChangePassword()` | PUT | `/api/auth/change-password` | Đổi mật khẩu |
| `apiGetProducts()` | GET | `/api/products` | Lấy tất cả sản phẩm |
| `apiGetProduct(masp)` | GET | `/api/products/:masp` | Lấy một sản phẩm |
| `apiGetCart()` | GET | `/api/cart` | Lấy giỏ hàng Backend |
| `apiAddToCart()` | POST | `/api/cart/add` | Thêm vào giỏ Backend |
| `apiUpdateCart()` | PUT | `/api/cart/update` | Sửa số lượng giỏ Backend |
| `apiRemoveFromCart()` | DELETE | `/api/cart/remove/:id` | Xóa một sản phẩm |
| `apiClearCart()` | DELETE | `/api/cart/clear` | Xóa toàn bộ giỏ |
| `apiCreateOrder()` | POST | `/api/orders/create` | Tạo đơn hàng |
| `apiGetMyOrders()` | GET | `/api/orders/my-orders` | Lấy đơn của user |
| `apiGetAllOrders()` | GET | `/api/orders/all` | Admin lấy tất cả đơn |
| `apiUpdateOrderStatus()` | PUT | `/api/orders/:id/status` | Admin cập nhật trạng thái |
| `apiCreateVNPayPayment()` | POST | `/api/payment/vnpay/create` | Tạo URL VNPay |
| `apiCreateMoMoPayment()` | POST | `/api/payment/momo/create` | Tạo URL MoMo |
| `apiGetDashboard()` | GET | `/api/admin/dashboard` | Lấy thống kê Admin |
| `apiGetUsers()` | GET | `/api/admin/users` | Lấy danh sách users |

## 5. Luồng gọi API thanh toán

### VNPay

```text
apiCreateVNPayPayment()
  ↓
POST /api/payment/vnpay/create
  ↓
Backend tạo paymentUrl
  ↓
Frontend chuyển user sang paymentUrl
  ↓
VNPay gọi /api/payment/vnpay_return
```

### MoMo

```text
apiCreateMoMoPayment()
  ↓
POST /api/payment/momo/create
  ↓
Backend gọi MoMo
  ↓
Trả payUrl/qrUrl
  ↓
MoMo gọi /api/payment/momo_ipn
```

## 6. Lưu ý quan trọng của project hiện tại

`classes.js` không gọi API.

Nhiều trang hiện tại đang dùng `localStorage` trực tiếp:

```text
CurrentUser
ListUser
ListProducts
InventoryHistory
```

Trong khi `api.js` gọi Backend lưu ở:

```text
backend/store.db.json
```

Vì vậy cần phân biệt:

```text
classes.js → dựng giao diện sản phẩm
api.js     → gọi Backend API
dungchung.js → xử lý localStorage và giỏ hàng hiện tại
```

Hiện `api.js` đã khai báo nhiều API, nhưng chưa phải tất cả luồng Frontend đều sử dụng chúng. Muốn hệ thống nhiều tài khoản dùng chung dữ liệu thật, cần chuyển giỏ hàng, đơn hàng và tồn kho sang dùng API Backend thống nhất.
