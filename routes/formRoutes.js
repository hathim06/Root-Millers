const express = require("express");
const router = express.Router();

const formController = require("../controllers/formController");
const { isUserActive } = require("../middleware/userAuth");
const upload = require("../middleware/upload");

// Root Route — Landing for guests, Home for logged-in users
router.get("/", (req, res, next) => {
  if (req.session && req.session.userPhone) {
    return next(); // pass through to isUserActive → userHome below
  }
  formController.landing(req, res); // show dynamic landing page to guests
}, isUserActive, formController.userHome);

router.get("/UserHome", isUserActive, formController.userHome);

// Public Landing Page (always accessible)
router.get("/landing", formController.landing);
router.get("/loyalty-points", formController.getLoyaltyPoints);

// Raffle Tickets Page
router.get("/raffle-tickets", formController.getRaffleTickets);

// Public Routes
router.get("/form", formController.getForm);
router.post("/submit", formController.submitForm);

router.get("/contact", formController.getContact);
router.post("/submit-contact", formController.submitContact);
router.get("/team", formController.getTeam);
router.get("/voucher-details", formController.getVoucherDetails);
router.get("/logout", (req, res) => {
    req.session.destroy();
    res.redirect("/");
});


// 🔹 Winners & Success Stories
router.get("/winners", formController.getWinners);
router.get("/winners/submit", formController.getSubmitWinner);
router.post("/winners/submit", upload.single("photo"), formController.postSubmitWinner);

module.exports = router;