const Razorpay = require("razorpay");

const keyId = process.env.RAZORPAY_KEY_ID?.trim();
const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

console.log("Razorpay Key ID:", keyId ? `${keyId.slice(0, 8)}...` : "Missing");
console.log("Key ID Length:", keyId?.length);
console.log("Secret Length:", keySecret?.length);

const razorpayInstance = new Razorpay({
key_id: keyId,
key_secret: keySecret
});

module.exports = razorpayInstance;