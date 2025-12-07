const express = require("express");
const router = express.Router();
const classController = require("../controllers/classController");
const { protect, restrictTo } = require("../middleware/auth");

// Create a new class (teacher only)
router.post("/", protect, restrictTo("teacher"), classController.createClass);

// Join a class using code (student only)
router.post("/join", protect, restrictTo("student"), classController.joinClass);

// Get all classes for the logged-in user (teacher: their classes, student: joined classes)
router.get("/", protect, classController.getMyClasses);

// Get a specific class by ID
router.get("/:id", protect, classController.getClassById);

module.exports = router;
