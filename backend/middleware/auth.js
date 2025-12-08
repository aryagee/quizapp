const jwt = require("jsonwebtoken");
const User = require("../models/user");

exports.protect = async (req, res, next) => {
  try {
    let token;

    // Check for token in authorization header
    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer ")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    // If no token found, return error
    if (!token) {
      console.warn("Authentication failed: No token provided");
      return res.status(401).json({
        success: false,
        message: "Not authorized to access this route",
      });
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (jwtError) {
      console.warn("JWT verification failed:", jwtError.message);
      return res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
    }

    // Find user by token ID
    req.user = await User.findById(decoded.id).select("-password");

    if (!req.user) {
      console.warn("Authentication failed: User not found for token");
      return res.status(401).json({
        success: false,
        message: "User not found",
      });
    }

    console.log(
      `[AUTH] User authenticated - ID: ${req.user._id}, Role: ${req.user.role}, Email: ${req.user.email}`
    );
    next();
  } catch (error) {
    console.error("Authentication middleware error:", error);
    res.status(401).json({
      success: false,
      message: "Not authorized to access this route",
    });
  }
};

exports.restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      console.warn(`[AUTH] Access denied - No user object in request`);
      return res.status(401).json({
        success: false,
        message: "Not authenticated. Please log in first.",
      });
    }

    console.log(
      `[AUTH] Checking role - User role: "${
        req.user.role
      }", Required roles: [${roles.join(", ")}]`
    );

    if (!roles.includes(req.user.role)) {
      console.warn(
        `[AUTH] Access denied - Role mismatch. User: ${req.user._id}, Role: ${req.user.role}`
      );
      return res.status(403).json({
        success: false,
        message: `Access denied. This action requires one of: ${roles.join(
          ", "
        )}`,
      });
    }
    next();
  };
};
