const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema({
  // Contact details
  contactEmail: { type: String, default: "thefiftyfest@gmail.com" },
  contactPhone: { type: String, default: "07933909595" },
  contactAddress: { type: String, default: "SPEEDAGE PVT LTD, 120E Melton Rd, Leicester, LE2 5ED, United Kingdom" },
  
  // Social Links
  facebook: { type: String, default: "#" },
  instagram: { type: String, default: "#" },
  twitter: { type: String, default: "#" },
  linkedin: { type: String, default: "#" },
  
}, { timestamps: true });

module.exports = mongoose.model("SiteSettings", settingsSchema);
