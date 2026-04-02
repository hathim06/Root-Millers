const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
  },
  email: {
    type: String,
    unique: true,
    sparse: true // Supports null initially
  },
  password: {
    type: String,
    required: true,
  },
  profilePic: {
    type: String,
    default: "" // No image by default
  },
  resetPasswordToken: String,
  resetPasswordExpires: Date,
});

module.exports = mongoose.model("Admin", adminSchema);
