const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const authController = require("../controllers/auth.controller");
const {
  authUser,
  authSeller,
  extractToken,
  sanitizeUser,
  AUTH_COOKIE_OPTIONS,
} = require("../middlewares/auth.middleware");
const userModel = require("../models/user.model");

router.get("/me", async (req, res) => {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(200).json({ user: null, isAuthenticated: false });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel.findById(decoded.id);
    if (!user) {
      res.clearCookie("token", AUTH_COOKIE_OPTIONS);
      return res.status(200).json({ user: null, isAuthenticated: false });
    }

    return res.status(200).json({
      user: sanitizeUser(user),
      isAuthenticated: true,
    });
  } catch (error) {
    res.clearCookie("token", AUTH_COOKIE_OPTIONS);
    return res.status(200).json({ user: null, isAuthenticated: false });
  }
});

//user
router.post("/user/register", authController.registerUser);
router.post("/user/login", authController.loginUser);
router.get("/user/logout", authController.logoutUser);
router.put("/user/role", authUser, authController.updateUserRole);
router.get("/user/purchases", authUser, authController.getUserPurchases);
router.put("/user/profile", authUser, authController.updateUserProfile);

//seller
router.post("/seller/register", authController.registerSeller);
router.post("/seller/login", authController.loginSeller);
router.put("/seller/profile", authSeller, authController.updateSellerProfile);

module.exports = router;
