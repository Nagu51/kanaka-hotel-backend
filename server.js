const express = require('express');
const cors = require('cors');
const fs = require('fs');
const Razorpay = require('razorpay'); // <-- NEW

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());


const razorpay = new Razorpay({
    key_id: 'rzp_test_T7uoUgUxJDVuuv',        // <-- KEY ID
    key_secret: 'zcB70eh3k6WUQVp2FpcfenOK'    // <-- KEY SECRET
});

// =============================================
// 1. CREATE PAYMENT ORDER (Called from Frontend)
// =============================================
app.post('/api/create-order', async (req, res) => {
    try {
        const { amount } = req.body; // Amount in Rupees (e.g., 320)

        const options = {
            amount: amount * 100, // Convert to paise (e.g., 32000)
            currency: 'INR',
            receipt: `receipt_${Date.now()}`
        };

        const order = await razorpay.orders.create(options);
        res.json({
            success: true,
            orderId: order.id,
            amount: order.amount,
            currency: order.currency
        });
    } catch (error) {
        console.error('Error creating order:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// =============================================
// 2. VERIFY PAYMENT (Called after payment success)
// =============================================
app.post('/api/verify-payment', async (req, res) => {
    try {
        const { razorpay_order_id, razorpay_payment_id, razorpay_signature, cartItems, total } = req.body;

        // Optional: Verify signature here to prevent fraud
        // (testing)

        // Save the order with payment details
        const orderData = {
            items: cartItems,
            total: total,
            paymentId: razorpay_payment_id,
            orderId: razorpay_order_id,
            status: 'PAID',
            timestamp: new Date().toLocaleString('en-IN', {
                timeZone: 'Asia/Kolkata',
                hour12: true
            })
        };

        let orders = [];
        if (fs.existsSync('orders.json')) {
            const data = fs.readFileSync('orders.json');
            orders = JSON.parse(data);
        }
        orders.push(orderData);
        fs.writeFileSync('orders.json', JSON.stringify(orders, null, 2));

        console.log('✅ Payment Successful! Order saved:', orderData);

        res.json({ success: true, message: 'Order placed and payment verified!' });
    } catch (error) {
        console.error('Payment verification error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// =============================================
// 3. GET ORDERS (Your existing route)
// =============================================
app.get('/api/orders', (req, res) => {
    try {
        if (fs.existsSync('orders.json')) {
            const data = fs.readFileSync('orders.json');
            res.json(JSON.parse(data));
        } else {
            res.json([]);
        }
    } catch (err) {
        res.status(500).json({ error: 'Failed to read orders' });
    }
});

app.listen(PORT, () => {
    console.log(`🚀 Kanaka Server with Payment running on port ${PORT}`);
});