const jwt = require("jsonwebtoken");
const userModel = require("../models/user.model");

const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: "None",
};

const extractToken = (req) => {
  if (req.cookies?.token) return req.cookies.token;
  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

// Helper function to sanitize user object by removing password
const sanitizeUser = (user) => {
  const safe = user.toObject();
  delete safe.password;
  return safe;
};

const authSeller = async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      msg: "Unauthorized!",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await userModel.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        msg: "Unauthorized!",
      });
    }

    if (user.role !== "seller") {
      return res.status(403).json({
        msg: "forbidden, you don't have required role!",
      });
    }

    req.seller = sanitizeUser(user);

    next();
  } catch (error) {
    res.status(401).json({
      msg: "Unauthorized!",
    });
  }
};

const authUser = async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({
      msg: "Unauthorized, token not found",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await userModel.findById(decoded.id);

    if (!user) {
      return res.status(401).json({
        msg: "Unauthorized",
      });
    }

    req.user = sanitizeUser(user);

    next();
  } catch (error) {
    res.status(401).json({
      msg: "Unauthorized",
      error: error,
    });
  }
};

module.exports = {
  authSeller,
  authUser,
  extractToken,
  sanitizeUser,
  AUTH_COOKIE_OPTIONS,
};
