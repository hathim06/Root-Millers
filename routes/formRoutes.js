const express = require("express");
const router = express.Router();

const formController = require("../controllers/formController");
const { isUserActive } = require("../middleware/userAuth");
const upload = require("../middleware/upload");

// Root Route — Landing for guests (with integrated form), Home for logged-in users
router.get("/", (req, res, next) => {
  if (req.session && req.session.userId) {
    return next(); // pass through to isUserActive → userHome below
  }
  formController.landing(req, res); // Show professional landing with integrated form
}, isUserActive, formController.userHome);

// Public Routes (Loyalty, Raffle, etc.)
router.get("/loyalty-points", formController.getLoyaltyPoints);
router.get("/raffle-tickets", formController.getRaffleTickets);

// Registration Form
router.get("/form", formController.getForm);
router.post("/submit", formController.submitForm);

// ✅ Logout
router.get("/logout", formController.logout);

router.get("/claim", formController.getClaim);
router.post("/submit-claim", isUserActive, formController.submitClaim);



router.get("/contact", formController.getContact);
router.post("/submit-contact", formController.submitContact);
router.get("/team", formController.getTeam);
router.get("/voucher-details", formController.getVoucherDetails);




// 🔹 Winners & Success Stories
router.get("/winners", formController.getWinners);
router.get("/winners/submit", formController.getSubmitWinner);
router.post("/winners/submit", upload.single("photo"), formController.postSubmitWinner);

module.exports = router;