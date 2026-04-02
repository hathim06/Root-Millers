const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;
const fs = require("fs");
const path = require("path");
require("dotenv").config();

// Standardized Configuration
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const Image = require("../models/image");
const uploadsDir = path.join(__dirname, "../public/uploads");

async function migrate() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("-----------------------------------------");
    console.log("Connected to MongoDB...");

    if (!fs.existsSync(uploadsDir)) {
      console.log("Uploads directory not found. Skipping migration.");
      return;
    }

    const files = fs.readdirSync(uploadsDir);
    console.log(`Found ${files.length} files in public/uploads/`);

    let totalUpdated = 0;

    for (const file of files) {
      if (file === ".gitkeep" || file === "placeholder.txt") continue;

      const filePath = path.join(uploadsDir, file);
      const stats = fs.statSync(filePath);
      if (stats.isDirectory()) continue;

      const isVideo = file.toLowerCase().endsWith(".mp4") || file.toLowerCase().endsWith(".webm");
      const resourceType = isVideo ? "video" : "image";

      // Determine Section based on filename prefix
      let section = "gift"; // Default
      if (file.startsWith("sec-1-")) section = "hero";
      else if (file.startsWith("sec-2-")) section = "gift";
      else if (file.startsWith("sec-3-")) section = "instant-reward";
      else if (file.startsWith("sec-4-")) section = "lucky-draw";
      else if (file.startsWith("loyalty")) section = "loyalty";

      console.log(`\nChecking: ${file} (${resourceType}) -> Section: ${section}`);

      try {
        // ... (rest of the upload logic) ...
        const publicId = file.split(".")[0].replace(/[^a-zA-Z0-9_-]/g, "_");
        const uploadResult = await cloudinary.uploader.upload(filePath, {
          folder: "rootmillers_migration",
          resource_type: resourceType,
          public_id: publicId,
          overwrite: true
        });

        const cloudUrl = uploadResult.secure_url;
        console.log(`  Uploaded to Cloudinary: ${cloudUrl}`);

        // Update EXISTING database records or CREATE new ones for the sections
        const dbMatchingCount = await Image.countDocuments({ filename: file });
        
        if (dbMatchingCount > 0) {
          const updateResult = await Image.updateMany(
            { filename: file },
            { $set: { filename: cloudUrl, section: section } }
          );
          console.log(`  ✅ Updated ${updateResult.modifiedCount} records in Database.`);
          totalUpdated += updateResult.modifiedCount;
        } else {
          // If not in DB, create it! (Since these were hardcoded and we want them dynamic now)
          await Image.create({
            filename: cloudUrl,
            label: "Imported " + file,
            section: section,
            order: parseInt(file.split("-")[2]) || 0,
            isDeleted: false
          });
          console.log(`  ✨ Created NEW record for "${file}" in section "${section}".`);
          totalUpdated++;
        }

      } catch (uploadErr) {
        console.error(`  ❌ Failed to upload ${file}:`, uploadErr.message);
      }
    }

    console.log("\n-----------------------------------------");
    console.log(`Migration Summary:`);
    console.log(`  Total database records updated: ${totalUpdated}`);
    console.log("Migration complete!");
    console.log("-----------------------------------------");
    process.exit(0);
  } catch (err) {
    console.error("Migration error:", err);
    process.exit(1);
  }
}

migrate();
