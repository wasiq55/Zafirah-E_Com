const mongoose = require("mongoose");
const productModel = require("../models/product.model");
const { uploadFile } = require("../services/storage.service");

async function createProduct(req, res, next) {
  try {
    const { title, description, price, stock, category, badge } = req.body;
    const files = await Promise.all(
      (req.files || []).map(async function (file) {
        return await uploadFile(file.buffer);
      })
    );

    const seller = req.seller;
    const realPrice = typeof price === "string" ? JSON.parse(price) : price;

    const product = await productModel.create({
      title,
      description,
      images: files.map((file) => file.url),
      price: {
        amount: realPrice.amount,
        currency: realPrice.currency,
      },
      seller: seller._id,
      stock: parseInt(stock, 10) || 0,
      ...(category ? { category } : {}),
      ...(badge ? { badge } : {}),
    });

    return res.status(201).json({
      message: "Product created successfully!",
      product,
    });
  } catch (error) {
    next(error);
  }
}

async function getSellerProducts(req, res, next) {
  try {
    const seller = req.seller;

    const products = await productModel
      .find({ seller: seller._id })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    res.status(200).json({
      message: "Seller Products Fetched!",
      products,
    });
  } catch (error) {
    next(error);
  }
}

async function getAllProducts(req, res, next) {
  try {
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const parsedPage = Math.max(1, parseInt(req.query.page, 10) || 1);
    const parsedLimit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));

    const conditions = [];

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      conditions.push({
        $or: [
          { title: { $regex: escapedSearch, $options: "i" } },
          { description: { $regex: escapedSearch, $options: "i" } },
          { category: { $regex: escapedSearch, $options: "i" } },
        ],
      });
    }

    if (category && category.toLowerCase() !== "all products") {
      const escapedCategory = category.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      conditions.push({
        $or: [
          { category: { $regex: `^${escapedCategory}$`, $options: "i" } },
          { title: { $regex: escapedCategory, $options: "i" } },
          { description: { $regex: escapedCategory, $options: "i" } },
        ],
      });
    }

    const query = conditions.length > 0 ? { $and: conditions } : {};
    const skip = (parsedPage - 1) * parsedLimit;

    const [products, total] = await Promise.all([
      productModel
        .find(query)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(parsedLimit)
        .lean(),
      productModel.countDocuments(query),
    ]);

    res.status(200).json({
      message: "Products fetched successfully",
      products,
      pagination: {
        currentPage: parsedPage,
        limit: parsedLimit,
        totalPages: Math.ceil(total / parsedLimit),
        totalProducts: total,
        hasNext: parsedPage * parsedLimit < total,
        hasPrev: parsedPage > 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function getProductDetails(req, res, next) {
  try {
    const productId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid product ID",
      });
    }

    const product = await productModel.findById(productId).lean();

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.status(200).json({
      message: "product details fetched successfully",
      product,
    });
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const existing = await productModel.findById(productId);
    if (!existing) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (String(existing.seller) !== String(req.seller._id)) {
      return res.status(403).json({ message: "Forbidden: not your product" });
    }

    const { title, description, price, stock, category, badge, images } = req.body;
    if (title !== undefined) existing.title = title;
    if (description !== undefined) existing.description = description;
    if (stock !== undefined) existing.stock = Math.max(0, parseInt(stock, 10) || 0);
    if (category !== undefined) existing.category = category;
    if (badge !== undefined) existing.badge = badge;
    if (Array.isArray(images)) existing.images = images;
    if (price !== undefined) {
      const parsedPrice = typeof price === "string" ? JSON.parse(price) : price;
      existing.price = {
        amount: Number(parsedPrice.amount ?? existing.price.amount),
        currency: parsedPrice.currency || existing.price.currency || "INR",
      };
    }

    await existing.save();

    return res.status(200).json({
      message: "Product updated successfully!",
      product: existing,
    });
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const existing = await productModel.findById(productId);
    if (!existing) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (String(existing.seller) !== String(req.seller._id)) {
      return res.status(403).json({ message: "Forbidden: not your product" });
    }

    await productModel.findByIdAndDelete(productId);

    return res.status(200).json({
      message: "Product deleted successfully!",
    });
  } catch (error) {
    next(error);
  }
}

async function addProductReview(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const { rating, title, comment, author } = req.body;
    const numericRating = Number(rating);

    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }
    if (!title?.trim() || !comment?.trim()) {
      return res.status(400).json({ message: "Title and comment are required" });
    }

    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const newReview = {
      user: req.user._id,
      author: author?.trim() || req.user.username || "Verified Shopper",
      rating: numericRating,
      title: title.trim(),
      comment: comment.trim(),
      verified: true,
    };

    product.reviews.unshift(newReview);
    const total = product.reviews.length;
    const avg =
      product.reviews.reduce((sum, rev) => sum + Number(rev.rating || 0), 0) /
      total;
    product.rating = Number(avg.toFixed(1));

    await product.save();

    return res.status(201).json({
      message: "Review added successfully!",
      reviews: product.reviews,
      rating: product.rating,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  createProduct,
  getSellerProducts,
  getAllProducts,
  getProductDetails,
  updateProduct,
  deleteProduct,
  addProductReview,
};
