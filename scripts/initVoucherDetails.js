const mongoose = require("mongoose");
const Image = require("../models/image");
require("dotenv").config();

async function initVoucherDetails() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB...");

    const vouchers = [
      {
        label: "Discover the Hidden Vouchers",
        subtitle: "Unwrap more than just groceries. Your next purchase could hold a golden surprise!",
        filename: "https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/hidden.jpg",
        section: "voucher",
        category: "hidden",
        steps: [
          "The Hunt: We have tucked exclusive Hidden Vouchers inside selected Root Packs and product packaging throughout the store.",
          "The Purchase: Simply buy your favorite products from the Root Millers store to participate.",
          "The Reveal: Check inside the packaging of \"Selected Root Packs\" to see if you’ve discovered a voucher."
        ]
      },
      {
        label: "Lucky Draw Vouchers",
        subtitle: "Your ticket to the Big Win",
        filename: "https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/luckydraw.jpg",
        section: "voucher",
        category: "luckydraw",
        steps: [
          "Earn 1 ticket for every £10 spent in-store.",
          "Wait for the live draw every Sunday at 6:00 PM.",
          "Check your phone for the winner announcement.",
          "Redeem your big prize within 7 days at our customer desk."
        ]
      },
      {
        label: "Restaurant Vouchers",
        subtitle: "Premium Dining Experiences",
        filename: "https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/restaurent.jpeg",
        section: "voucher",
        category: "restaurant",
        steps: [
          "Visit our partner restaurants listed on the back of the voucher.",
          "Present your Root Millers digital membership.",
          "The discount will be applied automatically to your bill.",
          "Enjoy your meal and share the experience!"
        ]
      }
    ];

    for (const v of vouchers) {
      // Upsert based on category and section
      await Image.findOneAndUpdate(
        { section: "voucher", category: v.category },
        { $set: v },
        { upsert: true, new: true }
      );
      console.log(`✅ Initialized/Updated instructions for: ${v.category}`);
    }

    console.log("Voucher details initialization complete!");
    process.exit(0);
  } catch (err) {
    console.error("Init Error:", err);
    process.exit(1);
  }
}

initVoucherDetails();
