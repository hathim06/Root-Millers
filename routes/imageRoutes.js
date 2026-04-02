const express = require("express");
const router = express.Router();
const imageController = require("../controllers/imageController");

router.get("/images", imageController.getImages);
router.post("/images", imageController.addImage);
router.delete("/images/:id", imageController.deleteImage);

module.exports = router;