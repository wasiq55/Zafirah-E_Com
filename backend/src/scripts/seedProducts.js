require("dotenv").config();
const bcrypt = require("bcrypt");
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const productModel = require("../models/product.model");
const userModel = require("../models/user.model");

const SAMPLE_PRODUCTS = [
  {
    title: "Relaxed Organic Cotton Overshirt",
    description:
      "Heavyweight brushed cotton overshirt tailored with a clean boxy drape, concealed placket, and tonal buttons for everyday layering.",
    category: "Fashion",
    badge: "New Arrival",
    rating: 4.9,
    price: { amount: 2899, currency: "INR" },
    stock: 18,
    images: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Merino Ribbed Crewneck Knit",
    description:
      "Breathable fine-gauge merino wool sweater with ribbed cuffs and a structured neckline built for year-round comfort.",
    category: "Fashion",
    badge: "Bestseller",
    rating: 4.8,
    price: { amount: 3499, currency: "INR" },
    stock: 12,
    images: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Tailored Linen Blend Trousers",
    description:
      "Wide-leg pleated trousers woven from airy European flax linen and organic cotton with an adjustable inner waist tab.",
    category: "Fashion",
    badge: "New Arrival",
    rating: 4.7,
    price: { amount: 2599, currency: "INR" },
    stock: 15,
    images: [
      "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Boxy Heavyweight Studio Tee",
    description:
      "280 GSM combed cotton t-shirt with dropped shoulders and a crisp collar that holds its shape wash after wash.",
    category: "Fashion",
    badge: "Bestseller",
    rating: 4.9,
    price: { amount: 1299, currency: "INR" },
    stock: 32,
    images: [
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Aether Wireless ANC Headphones",
    description:
      "Hybrid active noise cancelling over-ear headphones with 40-hour battery life, plush memory-foam cushions, and lossless USB-C audio.",
    category: "Electronics",
    badge: "Featured",
    rating: 4.9,
    price: { amount: 8499, currency: "INR" },
    stock: 9,
    images: [
      "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1484704849700-f032a568e944?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Kinetix 75% Mechanical Keyboard",
    description:
      "CNC aluminum wireless mechanical keyboard featuring hot-swappable tactile switches, PBT keycaps, and multi-device Bluetooth.",
    category: "Electronics",
    badge: "Trending",
    rating: 4.8,
    price: { amount: 6299, currency: "INR" },
    stock: 7,
    images: [
      "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Aura Matte Smart Desk Speaker",
    description:
      "Compact acoustic wireless speaker with rich 360-degree studio sound, woven fabric grille, and 18-hour playback.",
    category: "Electronics",
    badge: "New Arrival",
    rating: 4.7,
    price: { amount: 4499, currency: "INR" },
    stock: 14,
    images: [
      "https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Chronos Minimalist Sapphire Watch",
    description:
      "38mm brushed stainless steel timepiece with scratch-resistant sapphire crystal, Japanese quartz movement, and Italian leather strap.",
    category: "Accessories",
    badge: "Limited",
    rating: 4.9,
    price: { amount: 5499, currency: "INR" },
    stock: 4,
    images: [
      "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=900&q=85",
      "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Nomad Waxed Canvas Weekender",
    description:
      "Water-resistant 18oz waxed canvas travel bag with full-grain leather handles, padded 16-inch laptop sleeve, and trolley pass-through.",
    category: "Accessories",
    badge: "Bestseller",
    rating: 4.8,
    price: { amount: 3999, currency: "INR" },
    stock: 11,
    images: [
      "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Solstice Polarized Acetate Sunglasses",
    description:
      "Hand-finished bio-acetate frames fitted with UV400 polarized lenses and spring hinges in a slim protective case.",
    category: "Accessories",
    badge: "New Arrival",
    rating: 4.7,
    price: { amount: 2199, currency: "INR" },
    stock: 16,
    images: [
      "https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Sculpted Matte Ceramic Table Lamp",
    description:
      "Hand-thrown stoneware lamp base paired with a warm 2700K diffused linen shade and touch-dimmable LED bulb.",
    category: "Home",
    badge: "Editor's Pick",
    rating: 4.9,
    price: { amount: 3199, currency: "INR" },
    stock: 10,
    images: [
      "https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Artisan Pour-Over Glass Carafe",
    description:
      "Borosilicate glass coffee brewer with a heat-safe collar and precision micro-etched stainless steel reusable filter.",
    category: "Home",
    badge: "New Arrival",
    rating: 4.8,
    price: { amount: 1799, currency: "INR" },
    stock: 21,
    images: [
      "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Woven Herringbone Throw Blanket",
    description:
      "Ultra-soft organic cotton and bamboo blend throw with hand-knotted fringe for sofas and reading corners.",
    category: "Home",
    badge: "Cozy",
    rating: 4.8,
    price: { amount: 2299, currency: "INR" },
    stock: 3,
    images: [
      "https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Botanical Cedarwood & Amber Diffuser",
    description:
      "Small-batch reed diffuser blended with Himalayan cedarwood, warm amber, and bergamot essential oils for 90 days of subtle scent.",
    category: "Beauty",
    badge: "Bestseller",
    rating: 4.9,
    price: { amount: 1499, currency: "INR" },
    stock: 25,
    images: [
      "https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Hydrating Ceramide Barrier Serum",
    description:
      "Lightweight daily facial serum formulated with plant squalane, niacinamide, and 5-ceramide complex for calm, dewy skin.",
    category: "Beauty",
    badge: "Clean Formula",
    rating: 4.8,
    price: { amount: 1699, currency: "INR" },
    stock: 19,
    images: [
      "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=900&q=85",
    ],
  },
  {
    title: "Insulated Matte Steel Hydration Flask",
    description:
      "Double-wall vacuum insulated 750ml bottle keeping drinks cold for 24 hours or hot for 12 hours with a leak-proof bamboo cap.",
    category: "Lifestyle",
    badge: "Everyday",
    rating: 4.9,
    price: { amount: 1199, currency: "INR" },
    stock: 28,
    images: [
      "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=900&q=85",
    ],
  },
];

async function seedProducts() {
  await connectDB();

  if (mongoose.connection.readyState !== 1) {
    console.error("Cannot seed products: database is not connected.");
    process.exit(1);
  }

  let seller = await userModel.findOne({ role: "seller" });

  if (!seller) {
    const hashedPassword = await bcrypt.hash("ZafirahSeller@123", 10);
    seller = await userModel.create({
      username: "zafirah_studio",
      email: "studio@zafirah.local",
      fullname: {
        firstName: "Zafirah",
        lastName: "Studio",
      },
      role: "seller",
      password: hashedPassword,
    });
    console.log("Created demo seller account: studio@zafirah.local");
  }

  let inserted = 0;
  for (const item of SAMPLE_PRODUCTS) {
    const exists = await productModel.findOne({ title: item.title });
    if (!exists) {
      await productModel.create({
        ...item,
        seller: seller._id,
      });
      inserted += 1;
    }
  }

  console.log(`Seed complete: added ${inserted} new products (${SAMPLE_PRODUCTS.length} total templates checked).`);
  await mongoose.disconnect();
  process.exit(0);
}

seedProducts().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
