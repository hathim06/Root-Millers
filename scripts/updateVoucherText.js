const mongoose = require("mongoose");
const Image = require("../models/image");
require("dotenv").config();

async function updateRestaurantVoucher() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB...");

    const restaurantUpdate = {
      label: "The Fifty Fest: Restaurant Partner Vouchers",
      subtitle: "Eat, Stamp, and Earn! Enjoy exclusive discounts at our partner restaurants and turn your meal into Root Loyalty Points.",
      steps: [
        "Get Your Card: Pick up your physical \"Fifty Fest\" stamp card at the Root Millers store.",
        "Dine & Discount: Visit any of our participating restaurant partners and present your card to receive exclusive discounts (up to 20% off!).",
        "Get Stamped: Ensure the restaurant stamps your card after your meal.",
        "Earn Points: Return your completed/stamped card to Root Millers to receive 100 Root Loyalty Points added to your account"
      ]
    };

    const result = await Image.findOneAndUpdate(
      { section: "voucher", category: "restaurant" },
      { $set: restaurantUpdate },
      { new: true }
    );

    if (result) {
      console.log("✅ Successfully updated Restaurant Voucher content in DB.");
    } else {
      console.log("⚠️ Could not find Restaurant Voucher in DB. Creating new...");
      await Image.create({
        ...restaurantUpdate,
        section: "voucher",
        category: "restaurant",
        filename: "https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/restaurent.jpeg", // Default fallback if missing
        order: 0
      });
      console.log("✅ Created Restaurant Voucher content in DB.");
    }

    process.exit(0);
  } catch (err) {
    console.error("DB Update Error:", err);
    process.exit(1);
  }
}

updateRestaurantVoucher();
