const express = require("express");
const productController = require("../controllers/product.controller");
const multer = require("multer");
const authMiddleware = require("../middlewares/auth.middleware");

const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.post(
  "/create-product",
  authMiddleware.authSeller,
  upload.array("images", 5),
  productController.createProduct
);

router.put(
  "/update-product/:id",
  authMiddleware.authSeller,
  productController.updateProduct
);

router.patch(
  "/update-stock/:id",
  authMiddleware.authSeller,
  productController.updateProductStock
);

router.delete(
  "/delete-product/:id",
  authMiddleware.authSeller,
  productController.deleteProduct
);

router.post(
  "/:id/reviews",
  authMiddleware.authUser,
  productController.addProductReview
);

router.post(
  "/:id/questions",
  authMiddleware.authUser,
  productController.addProductQuestion
);

router.patch(
  "/:id/questions/:questionId/answer",
  authMiddleware.authSeller,
  productController.answerProductQuestion
);

router.post(
  "/:id/stock-alert",
  productController.subscribeStockAlert
);

/* GET seller & storefront */
router.get("/seller-products",authMiddleware.authSeller, productController.getSellerProducts);
router.get("/seller-questions", authMiddleware.authSeller, productController.getSellerQuestions);
router.get("/studio/:sellerId", productController.getStudioStorefront);
router.get("/all-products", productController.getAllProducts);
router.get('/product-detail/:id',productController.getProductDetails);



module.exports = router;
