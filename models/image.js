const mongoose=require('mongoose');


const imageSchema = new mongoose.Schema({
  label: {
    type: String,
    required: false
  },
  filename: {
    type: String,
    required: false
  },
  section: {
    type: String, 
    required: true
  },
  order: {
    type: Number,
    default: 0
  },
  description: {
    type: String,
    default: ""
  },
  price: {
    type: String,
    default: ""
  },
  category: {
    type: String,
    enum: ["hidden", "luckydraw", "restaurant", "none"],
    default: "none"
  },
  subtitle: {
    type: String,
    default: ""
  },
  steps: {
    type: [String],
    default: []
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  extraImages: {
    type: [String],
    default: []
  },
  voucherCode: {
    type: String,
    default: ""
  },
  raffleData: {
    type: Object,
    default: {}
  }
}, { timestamps: true });

module.exports = mongoose.model("Image", imageSchema);