const Image = require("../models/image");

exports.getImages = async (req, res) => {
  const images = await Image.find().sort({ section: 1, order: 1 });
  res.json(images);
};

exports.addImage = async (req, res) => {
  try {
    const img = await Image.create(req.body);
    res.json({ success: true, img });
  } catch (err) {
    res.json({ success: false, error: err.message });
  }
};

exports.deleteImage = async (req, res) => {
  await Image.findByIdAndDelete(req.params.id);
  res.json({ success: true });
};