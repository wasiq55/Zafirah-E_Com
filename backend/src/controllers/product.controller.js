const mongoose = require("mongoose");
const productModel = require("../models/product.model");
const userModel = require("../models/user.model");
const { uploadFile } = require("../services/storage.service");

async function createProduct(req, res, next) {
  try {
    const {
      title,
      description,
      price,
      stock,
      category,
      badge,
      compareAtPrice,
      flashSaleEndsAt,
    } = req.body;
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
      ...(compareAtPrice ? { compareAtPrice: Number(compareAtPrice) } : {}),
      ...(flashSaleEndsAt ? { flashSaleEndsAt: new Date(flashSaleEndsAt) } : {}),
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

    const product = await productModel
      .findById(productId)
      .populate("seller", "username fullname sellerProfile")
      .lean();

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

    const {
      title,
      description,
      price,
      stock,
      category,
      badge,
      images,
      compareAtPrice,
      flashSaleEndsAt,
    } = req.body;
    if (title !== undefined) existing.title = title;
    if (description !== undefined) existing.description = description;
    if (stock !== undefined) existing.stock = Math.max(0, parseInt(stock, 10) || 0);
    if (category !== undefined) existing.category = category;
    if (badge !== undefined) existing.badge = badge;
    if (Array.isArray(images)) existing.images = images;
    if (compareAtPrice !== undefined) {
      existing.compareAtPrice =
        compareAtPrice === null || compareAtPrice === ""
          ? null
          : Number(compareAtPrice);
    }
    if (flashSaleEndsAt !== undefined) {
      existing.flashSaleEndsAt = flashSaleEndsAt
        ? new Date(flashSaleEndsAt)
        : null;
    }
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

async function updateProductStock(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const parsedStock = parseInt(req.body.stock, 10);
    if (Number.isNaN(parsedStock) || parsedStock < 0) {
      return res.status(400).json({ message: "Stock must be 0 or greater" });
    }

    const existing = await productModel.findById(productId);
    if (!existing) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (String(existing.seller) !== String(req.seller._id)) {
      return res.status(403).json({ message: "Forbidden: not your product" });
    }

    existing.stock = parsedStock;
    await existing.save();

    return res.status(200).json({
      message: "Stock updated successfully",
      product: existing,
    });
  } catch (error) {
    next(error);
  }
}

async function getStudioStorefront(req, res, next) {
  try {
    const sellerId = req.params.sellerId;
    if (!mongoose.Types.ObjectId.isValid(sellerId)) {
      return res.status(400).json({ message: "Invalid studio ID" });
    }

    const seller = await userModel
      .findById(sellerId)
      .select("username fullname sellerProfile role")
      .lean();

    if (!seller) {
      return res.status(404).json({ message: "Studio not found" });
    }

    const products = await productModel
      .find({ seller: sellerId })
      .sort({ createdAt: -1, _id: -1 })
      .lean();

    const totalProducts = products.length;
    const totalReviews = products.reduce(
      (sum, p) => sum + (p.reviews?.length || 0),
      0
    );
    const avgRating = totalProducts
      ? Number(
          (
            products.reduce((sum, p) => sum + Number(p.rating || 4.8), 0) /
            totalProducts
          ).toFixed(1)
        )
      : 4.8;

    return res.status(200).json({
      seller,
      products,
      stats: {
        totalProducts,
        totalReviews,
        avgRating,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function addProductQuestion(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const questionText = typeof req.body.question === "string" ? req.body.question.trim() : "";
    if (!questionText) {
      return res.status(400).json({ message: "Question cannot be empty" });
    }

    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    product.questions.unshift({
      user: req.user._id,
      author: req.user.username || req.user.fullname?.firstName || "Shopper",
      question: questionText,
    });

    await product.save();

    return res.status(201).json({
      message: "Question submitted to the seller",
      questions: product.questions,
    });
  } catch (error) {
    next(error);
  }
}

async function answerProductQuestion(req, res, next) {
  try {
    const { id: productId, questionId } = req.params;
    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !mongoose.Types.ObjectId.isValid(questionId)
    ) {
      return res.status(400).json({ message: "Invalid ID" });
    }

    const answerText = typeof req.body.answer === "string" ? req.body.answer.trim() : "";
    if (!answerText) {
      return res.status(400).json({ message: "Answer cannot be empty" });
    }

    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (String(product.seller) !== String(req.seller._id)) {
      return res.status(403).json({ message: "Forbidden: not your product" });
    }

    const targetQ = product.questions.id(questionId);
    if (!targetQ) {
      return res.status(404).json({ message: "Question not found" });
    }

    targetQ.answer = answerText;
    targetQ.answeredBy =
      req.seller.sellerProfile?.storeName || req.seller.username || "Seller Studio";
    targetQ.answeredAt = new Date();

    await product.save();

    return res.status(200).json({
      message: "Answer published",
      question: targetQ,
    });
  } catch (error) {
    next(error);
  }
}

async function getSellerQuestions(req, res, next) {
  try {
    const products = await productModel
      .find({ seller: req.seller._id })
      .select("title images questions")
      .lean();

    const questions = [];
    for (const product of products) {
      for (const q of product.questions || []) {
        questions.push({
          ...q,
          productId: product._id,
          productTitle: product.title,
          productImage: product.images?.[0] || "",
        });
      }
    }

    questions.sort(
      (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );

    return res.status(200).json({ questions });
  } catch (error) {
    next(error);
  }
}

async function subscribeStockAlert(req, res, next) {
  try {
    const productId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID" });
    }

    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ message: "Valid email address is required" });
    }

    const product = await productModel.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const alreadySubscribed = (product.stockAlerts || []).some(
      (entry) => entry.email === email
    );

    if (!alreadySubscribed) {
      product.stockAlerts.push({ email });
      await product.save();
    }

    return res.status(200).json({
      message: alreadySubscribed
        ? "You are already subscribed for restock alerts on this item"
        : "We'll notify you as soon as this item is restocked!",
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
  updateProductStock,
  deleteProduct,
  addProductReview,
  getStudioStorefront,
  addProductQuestion,
  answerProductQuestion,
  getSellerQuestions,
  subscribeStockAlert,
};
