const express = require("express");
const router = express.Router();
const passport = require("passport");

const formController = require("../controllers/formController");
const { isUserActive } = require("../middleware/userAuth");
const upload = require("../middleware/upload");

// Root Route — Landing for guests, Home for logged-in users
router.get("/", (req, res, next) => {
  if (req.session && (req.session.userId || req.session.userPhone)) {
    return next(); // pass through to isUserActive → userHome below
  }
  res.redirect("/login"); 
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

router.get("/claim", isUserActive, formController.getClaim);
router.post("/submit-claim", isUserActive, formController.submitClaim);

router.get("/login", formController.getLogin);
router.post("/login", formController.postLogin);

// Google Sign-In Routes
router.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get("/auth/google/callback", 
    passport.authenticate("google", { failureRedirect: "/login" }),
    (req, res) => {
        // Successful authentication
        req.session.userId = req.user._id;
        // Keep userPhone for backwards compatibility with old sessions if needed
        req.session.userPhone = req.user.phone || req.user.email || req.user.googleId;
        res.redirect("/");
    }
);

router.get("/contact", formController.getContact);
router.post("/submit-contact", formController.submitContact);
router.get("/team", formController.getTeam);
router.get("/voucher-details", formController.getVoucherDetails);
router.get("/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        req.session.destroy(() => {
            res.redirect("/login");
        });
    });
});

// Password Reset Routes
router.get("/forgot-password", formController.getForgotPassword);
router.post("/forgot-password", formController.postForgotPassword);
router.get("/reset-password/:token", formController.getResetPassword);
router.post("/reset-password/:token", formController.postResetPassword);


// 🔹 Winners & Success Stories
router.get("/winners", formController.getWinners);
router.get("/winners/submit", formController.getSubmitWinner);
router.post("/winners/submit", upload.single("photo"), formController.postSubmitWinner);

module.exports = router;