const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'store.db.json');

// Helper: read DB
function readDB() {
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
}

// Helper: write DB
function writeDB(data) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

// ===================== VNPay CONFIG =====================
const VNP_TMN_CODE = process.env.VNP_TMN_CODE || '2QX5VN85';
const VNP_HASH_SECRET = process.env.VNP_HASH_SECRET || 'ZATZDPLFVYNEOBQNSGFXCHILXPHRALKUX';
const VNP_URL = process.env.VNP_URL || 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
const VNP_RETURN_URL = process.env.VNP_RETURN_URL || 'http://localhost:3000/api/payment/vnpay_return';

// ===================== MoMo CONFIG =====================
const MOMO_PARTNER_CODE = process.env.MOMO_PARTNER_CODE || 'MOMO';
const MOMO_ACCESS_KEY = process.env.MOMO_ACCESS_KEY || 'F8BBA8FCEC6BDC0';
const MOMO_SECRET_KEY = process.env.MOMO_SECRET_KEY || 'K951B6PE1waDMi6406Xf6N2t5m2m0i6b';
const MOMO_ENDPOINT = process.env.MOMO_ENDPOINT || 'https://test-payment.momo.vn/v2/gateway/api/create';

/**
 * Tạo URL thanh toán VNPay
 * POST /api/payment/vnpay/create
 * body: { orderId, amount, orderInfo }
 */
router.post('/vnpay/create', authenticateToken, (req, res) => {
  try {
    const { orderId, amount, orderInfo } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Số tiền không hợp lệ' });
    }

    const date = new Date();
    const createDate = formatDateVNPay(date);
    const txnRef = orderId ? String(orderId) : ('HD' + Date.now());
    const ipAddr = req.headers['x-forwarded-for'] || req.connection.remoteAddress || '127.0.0.1';

    let vnp_Params = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: VNP_TMN_CODE,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: txnRef,
      vnp_OrderInfo: orderInfo || 'Thanh toan don hang ' + txnRef,
      vnp_OrderType: 'other',
      vnp_Amount: Math.round(Number(amount) * 100),
      vnp_ReturnUrl: VNP_RETURN_URL,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
    };

    vnp_Params = sortObject(vnp_Params);
    const sign = createVNPaySignature(vnp_Params, VNP_HASH_SECRET);
    vnp_Params['vnp_SecureHash'] = sign;

    const paymentUrl = VNP_URL + '?' + new URLSearchParams(vnp_Params).toString();

    // Tạo QR nội bộ với thông tin chuyển khoản
    const bankInfo = 'STK:0123456789-VIETCOMBANK-PHUCNGUYEN-' + txnRef;
    const qrContent = paymentUrl || bankInfo;

    res.json({ success: true, paymentUrl, txnRef, qrContent, provider: 'vnpay' });
  } catch (err) {
    console.error('VNPay create error:', err);
    res.status(500).json({ success: false, message: 'Không thể tạo thanh toán VNPay' });
  }
});

/**
 * VNPay Return URL (khi user thanh toán xong quay về)
 * GET /api/payment/vnpay_return
 */
router.get('/vnpay_return', (req, res) => {
  try {
    let vnp_Params = { ...req.query };
    const secureHash = vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHash'];
    delete vnp_Params['vnp_SecureHashType'];

    vnp_Params = sortObject(vnp_Params);
    const sign = createVNPaySignature(vnp_Params, VNP_HASH_SECRET);

    const responseCode = req.query.vnp_ResponseCode;
    const txnRef = req.query.vnp_TxnRef;
    const isSuccess = secureHash === sign && responseCode === '00';

    // Cập nhật đơn hàng nếu thanh toán thành công
    if (isSuccess && txnRef) {
      const dbData = readDB();
      const orderIndex = dbData.orders.findIndex(o => String(o.id) === String(txnRef));
      if (orderIndex !== -1) {
        dbData.orders[orderIndex].paymentStatus = 'paid';
        dbData.orders[orderIndex].paymentMethod = 'vnpay';
        dbData.orders[orderIndex].transactionId = req.query.vnp_TxnNo || txnRef;
        dbData.orders[orderIndex].paidAt = new Date().toISOString();
        writeDB(dbData);
      }
    }

    const status = isSuccess ? 'success' : 'failed';
    res.redirect('/nguoidung.html?tab=orders&payment=' + status + '&txn=' + (txnRef || ''));
  } catch (err) {
    console.error('VNPay return error:', err);
    res.redirect('/nguoidung.html?tab=orders&payment=error');
  }
});

/**
 * Tạo thanh toán MoMo
 * POST /api/payment/momo/create
 * body: { orderId, amount, orderInfo }
 */
router.post('/momo/create', authenticateToken, async (req, res) => {
  try {
    const { orderId, amount, orderInfo } = req.body;
    if (!amount || amount <= 0) {
      return res.status(400).json({ success: false, message: 'Số tiền không hợp lệ' });
    }

    const orderIdMomo = orderId ? String(orderId) : ('MOMO' + Date.now());
    const requestId = orderIdMomo + '-' + Date.now();
    const orderInfoMomo = orderInfo || 'Thanh toan don hang ' + orderIdMomo;
    const redirectUrl = 'http://localhost:3000/nguoidung.html?tab=orders';
    const ipnUrl = 'http://localhost:3000/api/payment/momo_ipn';
    const requestType = 'captureWallet';

    const rawSignature =
      'accessKey=' + MOMO_ACCESS_KEY +
      '&amount=' + Math.round(Number(amount)) +
      '&extraData=' +
      '&ipnUrl=' + ipnUrl +
      '&orderId=' + orderIdMomo +
      '&orderInfo=' + orderInfoMomo +
      '&partnerCode=' + MOMO_PARTNER_CODE +
      '&redirectUrl=' + redirectUrl +
      '&requestId=' + requestId +
      '&requestType=' + requestType;

    const signature = crypto.createHmac('sha256', MOMO_SECRET_KEY).update(rawSignature).digest('hex');

    const body = {
      partnerCode: MOMO_PARTNER_CODE,
      accessKey: MOMO_ACCESS_KEY,
      requestId: requestId,
      amount: Math.round(Number(amount)),
      orderId: orderIdMomo,
      orderInfo: orderInfoMomo,
      redirectUrl: redirectUrl,
      ipnUrl: ipnUrl,
      extraData: '',
      requestType: requestType,
      signature: signature,
      lang: 'vi',
    };

    let momoResult = { payUrl: null, qrUrl: null };
    try {
      const response = await fetch(MOMO_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      momoResult = await response.json();
    } catch (e) {
      console.log('MoMo API unreachable, using demo mode:', e.message);
    }

    // Luôn có QR nội bộ
    const qrContent = momoResult.qrUrl || momoResult.payUrl ||
      'momo://app?phone=0999999999&amount=' + Math.round(Number(amount)) + '&note=' + encodeURIComponent(orderInfoMomo);

    res.json({
      success: true,
      paymentUrl: momoResult.payUrl || null,
      qrContent,
      txnRef: orderIdMomo,
      provider: 'momo',
      message: momoResult.message || 'Quét mã QR bằng app MoMo để thanh toán',
    });
  } catch (err) {
    console.error('MoMo create error:', err);
    res.status(500).json({ success: false, message: 'Không thể tạo thanh toán MoMo' });
  }
});

/**
 * MoMo IPN (Instant Payment Notification)
 * POST /api/payment/momo_ipn
 */
router.post('/momo_ipn', (req, res) => {
  try {
    const { orderId, resultCode, transId } = req.body;
    if (resultCode === 0 && orderId) {
      const dbData = readDB();
      const orderIndex = dbData.orders.findIndex(o => String(o.id) === String(orderId));
      if (orderIndex !== -1) {
        dbData.orders[orderIndex].paymentStatus = 'paid';
        dbData.orders[orderIndex].paymentMethod = 'momo';
        dbData.orders[orderIndex].transactionId = transId || orderId;
        dbData.orders[orderIndex].paidAt = new Date().toISOString();
        writeDB(dbData);
      }
    }
    res.status(204).end();
  } catch (err) {
    console.error('MoMo IPN error:', err);
    res.status(500).json({ success: false, message: 'IPN error' });
  }
});

// ===================== Helpers =====================
function formatDateVNPay(date) {
  const yyyy = date.getUTCFullYear();
  const MM = String(date.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const HH = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return yyyy + MM + dd + HH + mm + ss;
}

function sortObject(obj) {
  const sorted = {};
  const keys = Object.keys(obj).sort();
  for (const key of keys) {
    sorted[key] = obj[key];
  }
  return sorted;
}

function createVNPaySignature(params, secret) {
  const query = new URLSearchParams(params).toString();
  return crypto.createHmac('sha512', secret).update(query).digest('hex');
}

module.exports = router;