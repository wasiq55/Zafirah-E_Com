const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
  price: {
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      required: true,
      default: "INR",
      enum: ["INR", "USD"],
    },
  },
  images: [
    {
      type: String,
    },
  ],
  seller: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "user",
    required: true,
  },
  stock: {
    type: Number,
    default: 0,
  },
  category: {
    type: String,
    default: "Lifestyle",
    trim: true,
  },
  rating: {
    type: Number,
    default: 4.8,
    min: 1,
    max: 5,
  },
  badge: {
    type: String,
    default: "New Arrival",
    trim: true,
  },
  reviews: [
    {
      user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "user",
      },
      author: {
        type: String,
        required: true,
        trim: true,
      },
      rating: {
        type: Number,
        required: true,
        min: 1,
        max: 5,
      },
      title: {
        type: String,
        required: true,
        trim: true,
      },
      comment: {
        type: String,
        required: true,
        trim: true,
      },
      verified: {
        type: Boolean,
        default: true,
      },
      createdAt: {
        type: Date,
        default: Date.now,
      },
    },
  ],
}, { timestamps: true });

productSchema.index({ createdAt: -1, _id: -1 });

const productModel = mongoose.model("product", productSchema);

module.exports = productModel;
