const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const { isAdmin, isLoggedOut } = require("../middleware/adminAuth");
const upload = require("../middleware/upload");

// Redirect base admin url to the proper login route
router.get("/", (req, res) => res.redirect("/admin/login"));

// Login/Logout (Protected by isLoggedOut so logged-in admins can't see the login screen)
router.get("/login", isLoggedOut, adminController.getLogin);
router.post("/login", isLoggedOut, adminController.postLogin);
router.get("/logout", isAdmin, adminController.logout);

// Forgot & Reset Password Routes
router.get("/forgot-password", isLoggedOut, adminController.getForgotPassword);
router.post("/forgot-password", isLoggedOut, adminController.postForgotPassword);
router.get("/reset-password/:token", isLoggedOut, adminController.getResetPassword);
router.post("/reset-password/:token", isLoggedOut, adminController.postResetPassword);

// Dashboard
router.get("/dashboard", isAdmin, adminController.getDashboard);

// Profile Management
router.get("/profile", isAdmin, adminController.getProfile);
router.post("/profile/update", isAdmin, upload.single("profilePic"), adminController.updateProfile);
router.post("/profile/delete-pic", isAdmin, adminController.deleteProfilePic);
router.post("/profile/change-password", isAdmin, adminController.changePassword);

// Users Management
router.get("/users", isAdmin, adminController.getUsers);
router.get("/users/search", isAdmin, adminController.searchUsers);
router.post("/users/add", isAdmin, adminController.addUser);
router.post("/users/edit/:id", isAdmin, adminController.editUser);
router.post("/users/toggle/:id", isAdmin, adminController.toggleUserStatus);
router.post("/users/delete/:id", isAdmin, adminController.deleteUser);

// Hero Images Management
router.get("/hero", isAdmin, adminController.getHeroImages);
router.post("/hero/add", isAdmin, upload.single("image"), adminController.addProduct);
router.post("/hero/edit/:id", isAdmin, upload.single("image"), adminController.editProduct);
router.post("/hero/toggle-delete/:id", isAdmin, adminController.toggleSoftDelete);
router.post("/hero/delete/:id", isAdmin, adminController.deleteProduct);

// Gifts Management
router.get("/gifts", isAdmin, adminController.getGifts);
router.post("/gifts/add", isAdmin, upload.single("image"), adminController.addProduct);
router.post("/gifts/edit/:id", isAdmin, upload.single("image"), adminController.editProduct);
router.post("/gifts/toggle-delete/:id", isAdmin, adminController.toggleSoftDelete);
router.post("/gifts/delete/:id", isAdmin, adminController.deleteProduct);

// Lucky Draw Management
router.get("/lucky-draw", isAdmin, adminController.getLuckyDraw);
router.post("/lucky-draw/add", isAdmin, upload.single("image"), adminController.addProduct);
router.post("/lucky-draw/edit/:id", isAdmin, upload.single("image"), adminController.editProduct);
router.post("/lucky-draw/toggle-delete/:id", isAdmin, adminController.toggleSoftDelete);
router.post("/lucky-draw/delete/:id", isAdmin, adminController.deleteProduct);

// Vouchers Management
router.get("/vouchers", isAdmin, adminController.getVouchers);
router.post("/vouchers/add", isAdmin, upload.fields([{ name: "image", maxCount: 1 }, { name: "extraImages", maxCount: 10 }]), adminController.addProduct);
router.post("/vouchers/edit/:id", isAdmin, upload.fields([{ name: "image", maxCount: 1 }, { name: "extraImages", maxCount: 10 }]), adminController.editProduct);
router.post("/vouchers/toggle-delete/:id", isAdmin, adminController.toggleSoftDelete);
router.post("/vouchers/delete/:id", isAdmin, adminController.deleteProduct);

// Instant Rewards Management
router.get("/instant-rewards", isAdmin, adminController.getInstantRewards);
router.post("/instant-rewards/add", isAdmin, upload.single("image"), adminController.addProduct);
router.post("/instant-rewards/edit/:id", isAdmin, upload.single("image"), adminController.editProduct);
router.post("/instant-rewards/toggle-delete/:id", isAdmin, adminController.toggleSoftDelete);
router.post("/instant-rewards/delete/:id", isAdmin, adminController.deleteProduct);

// Generic Products (Images) Management (Optional/Legacy)
router.get("/products", isAdmin, adminController.getProducts);
router.post("/products/add", isAdmin, upload.single("image"), adminController.addProduct);
router.post("/products/edit/:id", isAdmin, upload.single("image"), adminController.editProduct);
router.post("/products/toggle-delete/:id", isAdmin, adminController.toggleSoftDelete);
router.post("/products/delete/:id", isAdmin, adminController.deleteProduct);

// Contact Inquiries
router.get("/contacts", isAdmin, adminController.getContacts);
router.post("/contacts/reply/:id", isAdmin, adminController.replyToContact);
router.post("/contacts/delete/:id", isAdmin, adminController.deleteContact);


// 🔹 Winners & Success Stories Management
router.get("/winners", isAdmin, adminController.getAdminWinners);
router.post("/winners/add", isAdmin, upload.single("image"), adminController.postAdminAddWinner);
router.post("/winners/approve/:id", isAdmin, adminController.postApproveWinner);
router.post("/winners/delete/:id", isAdmin, adminController.postDeleteWinner);

// 🎟️ Raffle Tickets Management
router.get("/raffle", isAdmin, adminController.getRaffleAdmin);
router.post("/raffle/upload", isAdmin, upload.single("image"), adminController.postRaffleUpload);

// 👥 Team Members Management
router.get("/team", isAdmin, adminController.getTeamAdmin);
router.post("/team/add", isAdmin, upload.single("photo"), adminController.addTeamMember);
router.post("/team/edit/:id", isAdmin, upload.single("photo"), adminController.editTeamMember);
router.post("/team/delete/:id", isAdmin, adminController.deleteTeamMember);

// ⚙️ Site Settings
router.get("/settings", isAdmin, adminController.getSettingsAdmin);
router.post("/settings/update", isAdmin, adminController.postSettingsUpdate);

module.exports = router;
