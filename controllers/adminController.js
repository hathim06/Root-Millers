const User = require("../models/user");
const Image = require("../models/image");
const Admin = require("../models/admin");
const Winner = require("../models/winner");
const Contact = require("../models/contact");
const TeamMember = require("../models/teamMember");
const SiteSettings = require("../models/settings");
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const nodemailer = require("nodemailer");

// ===================== AUTH =====================
exports.getLogin = (req, res) => {
  res.render("adminLogin", { error: null });
};

exports.postLogin = async (req, res) => {
  try {
    const { username, password } = req.body;

    // Seed default credentials if collection is completely empty
    const count = await Admin.countDocuments();
    if (count === 0) {
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await Admin.create({ username: "admin", email: process.env.EMAIL_USER, password: hashedPassword });
    }

    // Verify against MongoDB Compass data
    const admin = await Admin.findOne({ username });
    if (admin) {
      const isMatch = await bcrypt.compare(password, admin.password);
      if (isMatch) {
        req.session.isAdmin = true;
        return res.redirect("/admin/dashboard");
      }
    }

    res.render("adminLogin", { error: "Invalid username or password" });
  } catch (err) {
    res.render("adminLogin", { error: "Database error during login" });
  }
};

exports.logout = (req, res) => {
  req.session.destroy((err) => {
    res.clearCookie("connect.sid");
    res.redirect("/admin/login");
  });
};


// ===================== DASHBOARD =====================
exports.getDashboard = async (req, res) => {
  try {
    const userCount = await User.countDocuments();
    const giftCount = await Image.countDocuments({ isDeleted: { $ne: true }, section: "gift" });
    const luckyDrawCount = await Image.countDocuments({ isDeleted: { $ne: true }, section: "lucky-draw" });
    const voucherCount = await Image.countDocuments({ isDeleted: { $ne: true }, section: "voucher" });
    const instantRewardCount = await Image.countDocuments({ isDeleted: { $ne: true }, section: "instant-reward" });
    const activeUsers = await User.countDocuments({ isActive: true });
    const contactCount = await Contact.countDocuments();
    const heroCount = await Image.countDocuments({ isDeleted: { $ne: true }, section: "hero" });

    res.render("adminDashboard", {
      userCount,
      giftCount,
      luckyDrawCount,
      voucherCount,
      instantRewardCount,
      activeUsers,
      contactCount,
      heroCount,
      activePage: 'dashboard'
    });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

// ===================== USERS =====================
exports.getUsers = async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.render("adminUsers", { users, activePage: 'users' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.searchUsers = async (req, res) => {
  try {
    const query = req.query.q || "";
    // Search by name, phone, or postcode
    const users = await User.find({
      $or: [
        { name: new RegExp(query, "i") },
        { phone: new RegExp(query, "i") },
        { postcode: new RegExp(query, "i") }
      ]
    }).sort({ createdAt: -1 });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: "Search failed" });
  }
};

exports.addUser = async (req, res) => {
  try {
    const { name, phone, postcode } = req.body;
    await User.create({ name, phone, postcode });
    res.redirect("/admin/users");
  } catch (error) {
    console.log(error);
    res.redirect("/admin/users");
  }
};

exports.editUser = async (req, res) => {
  try {
    const { name, phone, postcode } = req.body;
    await User.findByIdAndUpdate(req.params.id, { name, phone, postcode });
    res.redirect("/admin/users");
  } catch (error) {
    res.redirect("/admin/users");
  }
};

exports.toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (user) {
      user.isActive = !user.isActive;
      await user.save();
    }
    res.redirect("/admin/users");
  } catch (error) {
    res.redirect("/admin/users");
  }
};

exports.deleteUser = async (req, res) => {
  try {
    await User.findByIdAndDelete(req.params.id);
    res.redirect("/admin/users");
  } catch (error) {
    res.redirect("/admin/users");
  }
};

// ===================== HOME ASSETS (HERO) =====================
exports.getHeroImages = async (req, res) => {
  try {
    const products = await Image.find({ section: "hero" }).sort({ order: 1 });
    res.render("adminHero", { products, activePage: 'hero' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

// ===================== PRODUCTS =====================
exports.getProducts = async (req, res) => {
  try {
    const products = await Image.find().sort({ section: 1, order: 1 });
    res.render("adminProducts", { products, activePage: 'products' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.getGifts = async (req, res) => {
  try {
    const products = await Image.find({ section: "gift" }).sort({ order: 1 });
    res.render("adminGifts", { products, activePage: 'gifts' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.getLuckyDraw = async (req, res) => {
  try {
    const products = await Image.find({ section: "lucky-draw" }).sort({ order: 1 });
    res.render("adminLuckyDraw", { products, activePage: 'luckyDraw' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.getVouchers = async (req, res) => {
  try {
    const products = await Image.find({ section: "voucher" }).sort({ order: 1 });
    res.render("adminVouchers", { products, activePage: 'vouchers' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.getInstantRewards = async (req, res) => {
  try {
    const products = await Image.find({ section: "instant-reward" }).sort({ order: 1 });
    res.render("adminInstantRewards", { products, activePage: 'instantRewards' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.addProduct = async (req, res) => {
  try {
    const { label, section, order, description, price, category, subtitle, steps, voucherCode } = req.body;
    let filename = req.body.filename;
    let extraImages = [];

    // Handle Main Image (from single or fields)
    if (req.file) {
      filename = req.file.path;
    } else if (req.files && req.files.image) {
      filename = req.files.image[0].path;
    }
    // No fallback to logo. If no image, it stays undefined/empty.


    // Handle Extra Images (from fields)
    if (req.files && req.files.extraImages) {
      extraImages = req.files.extraImages.map(file => file.path);
    } else if (req.body.extraImages) {
      // Fallback to URL text if provided
      extraImages = req.body.extraImages.split(/\r?\n/).filter(line => line.trim());
    }

    await Image.create({ 
      label, 
      filename, 
      section, 
      order: order || 0, 
      description: description || "", 
      price: price || "",
      category: category || "none",
      subtitle: subtitle || "",
      steps: steps ? steps.split(/\r?\n/).filter(line => line.trim()) : [],
      extraImages: extraImages,
      voucherCode: voucherCode || filename // Fallback to filename if voucherCode isn't explicitly provided (legacy)
    });

    const redirectPath = section === "gift" ? "gifts" : (section === "lucky-draw" ? "lucky-draw" : (section === "voucher" ? "vouchers" : (section === "instant-reward" ? "instant-rewards" : "products")));
    res.redirect("/admin/" + redirectPath);
  } catch (error) {
    console.error(error);
    const section = req.body.section || "vouchers";
    const redirectPath = section === "gift" ? "gifts" : (section === "lucky-draw" ? "lucky-draw" : (section === "voucher" ? "vouchers" : (section === "instant-reward" ? "instant-rewards" : "vouchers")));
    res.redirect("/admin/" + redirectPath);
  }
};

exports.editProduct = async (req, res) => {
  try {
    const { label, section, order, description, price, category, subtitle, steps, voucherCode } = req.body;
    const updateData = {};

    // Only update text fields if they are provided
    if (label) updateData.label = label;
    if (section) updateData.section = section;
    if (order !== undefined && order !== "") updateData.order = order;
    if (description) updateData.description = description;
    if (price) updateData.price = price;
    if (category && category !== "none") updateData.category = category;
    if (subtitle) updateData.subtitle = subtitle;
    if (voucherCode) updateData.voucherCode = voucherCode;

    // Only update steps if they are provided
    if (steps) {
      updateData.steps = steps.split(/\r?\n/).filter(line => line.trim());
    }

    // Handle Main Image Update (Only if a new one is selected)
    if (req.file) {
      updateData.filename = req.file.path;
    } else if (req.files && req.files.image) {
      updateData.filename = req.files.image[0].path;
    }
    // Do NOT fallback to req.body.filename or old filename if none provided here.
    // If updateData.filename isn't set, findByIdAndUpdate won't touch it.


    // Handle Extra Images Update (Only if new ones are uploaded or provided)
    if (req.files && req.files.extraImages) {
      updateData.extraImages = req.files.extraImages.map(file => file.path);
    } else if (req.body.extraImages && req.body.extraImages.trim()) {
      // Allow manual URL update if provided
      updateData.extraImages = req.body.extraImages.split(/\r?\n/).filter(line => line.trim());
    }

    await Image.findByIdAndUpdate(req.params.id, updateData);

    const redirectPath = section === "gift" ? "gifts" : (section === "lucky-draw" ? "lucky-draw" : (section === "voucher" ? "vouchers" : (section === "instant-reward" ? "instant-rewards" : "products")));
    res.redirect("/admin/" + (redirectPath || "vouchers"));
  } catch (error) {
    console.error(error);
    const section = req.body.section || "vouchers";
    const redirectPath = section === "gift" ? "gifts" : (section === "lucky-draw" ? "lucky-draw" : (section === "voucher" ? "vouchers" : (section === "instant-reward" ? "instant-rewards" : "vouchers")));
    res.redirect("/admin/" + redirectPath);
  }
};

exports.toggleSoftDelete = async (req, res) => {
  try {
    const product = await Image.findById(req.params.id);
    if (product) {
      product.isDeleted = !product.isDeleted;
      await product.save();
      const redirectPath = product.section === "gift" ? "gifts" : (product.section === "lucky-draw" ? "lucky-draw" : (product.section === "voucher" ? "vouchers" : (product.section === "instant-reward" ? "instant-rewards" : "products")));
      return res.redirect("/admin/" + redirectPath);
    }
    res.redirect("/admin/dashboard");
  } catch (error) {
    res.redirect("/admin/dashboard");
  }
};

exports.deleteProduct = async (req, res) => {
  try {
    const product = await Image.findById(req.params.id);
    if (!product) return res.redirect("/admin/dashboard");
    
    const section = product.section;
    await Image.findByIdAndDelete(req.params.id);
    
    const redirectPath = section === "gift" ? "gifts" : (section === "lucky-draw" ? "lucky-draw" : (section === "voucher" ? "vouchers" : (section === "instant-reward" ? "instant-rewards" : "products")));
    res.redirect("/admin/" + redirectPath);
  } catch (error) {
    res.redirect("/admin/dashboard");
  }
};

// ===================== RECOVERY =====================
exports.getForgotPassword = (req, res) => {
  res.render("adminForgotPassword", { error: null, success: null, activePage: 'forgot' });
};

exports.postForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    let admin = await Admin.findOne({ email });

    // Fallback: Bind master email if it's currently unbound
    if (!admin && email === process.env.EMAIL_USER) {
      const defaultAdmin = await Admin.findOne();
      if (defaultAdmin && !defaultAdmin.email) {
        defaultAdmin.email = process.env.EMAIL_USER;
        await defaultAdmin.save();
        admin = defaultAdmin;
      }
    }

    if (!admin) {
      return res.render("adminForgotPassword", { error: "No admin account is associated with that email.", success: null });
    }

    admin.resetPasswordToken = crypto.randomBytes(32).toString("hex");
    admin.resetPasswordExpires = Date.now() + 3600000; // 1 hour validity
    await admin.save();

    const resetURL = `http://${req.headers.host}/admin/reset-password/${admin.resetPasswordToken}`;

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      to: admin.email,
      from: process.env.EMAIL_USER,
      subject: "Admin Password Reset - Root Millers",
      text: `You requested a password reset for your admin account.\n\n` +
        `Please navigate to the following secure link to complete the process:\n\n` +
        `${resetURL}\n\n` +
        `If you did not request this, please ignore this email and your password will remain entirely unchanged.\n`
    });

    res.render("adminForgotPassword", { error: null, success: "An e-mail has been securely sent to " + admin.email + " with instructions." });
  } catch (err) {
    console.error("Forgot PW Error:", err);
    res.render("adminForgotPassword", { error: "Error sending email. Check .env configuration.", success: null });
  }
};

exports.getResetPassword = async (req, res) => {
  try {
    const admin = await Admin.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!admin) {
      return res.render("adminForgotPassword", { error: "Password reset token is invalid or has completely expired.", success: null });
    }

    res.render("adminResetPassword", { token: req.params.token, error: null });
  } catch (err) {
    res.redirect("/admin/login");
  }
};

exports.postResetPassword = async (req, res) => {
  try {
    const { password, confirmPassword } = req.body;
    if (password !== confirmPassword) {
      return res.render("adminResetPassword", { token: req.params.token, error: "Passwords do not closely match." });
    }

    const admin = await Admin.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!admin) {
      return res.render("adminForgotPassword", { error: "Password reset token is invalid or has expired.", success: null });
    }

    admin.password = await bcrypt.hash(password, 10);
    admin.resetPasswordToken = undefined;
    admin.resetPasswordExpires = undefined;
    await admin.save();

    res.redirect("/admin/login");
  } catch (err) {
    res.redirect("/admin/login");
  }
};

// ===================== PROFILE =====================
exports.getProfile = async (req, res) => {
  res.render("adminProfile", { error: null, success: null, activePage: 'profile' });
};

exports.deleteProfilePic = async (req, res) => {
  try {
    const admin = await Admin.findOne();
    admin.profilePic = ""; // Make completely empty natively
    await admin.save();
    res.redirect("/admin/profile");
  } catch (err) {
    res.redirect("/admin/profile");
  }
};

exports.updateProfile = async (req, res) => {
  try {
    const { username, email } = req.body;
    const admin = await Admin.findOne();

    admin.username = username || admin.username;
    admin.email = email || admin.email;

    if (req.file) {
      admin.profilePic = "/uploads/" + req.file.filename;
    }

    await admin.save();
    res.render("adminProfile", { error: null, success: "Profile info updated successfully!" });
  } catch (err) {
    console.error(err);
    res.render("adminProfile", { error: "Failed to update profile.", success: null });
  }
};

exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (newPassword !== confirmPassword) {
      return res.render("adminProfile", { error: "New passwords do not match.", success: null });
    }

    const admin = await Admin.findOne();
    const isMatch = await bcrypt.compare(currentPassword, admin.password);

    if (!isMatch) {
      return res.render("adminProfile", { error: "Current password is incorrect.", success: null });
    }

    admin.password = await bcrypt.hash(newPassword, 10);
    await admin.save();

    res.render("adminProfile", { error: null, success: "Password changed securely!" });
  } catch (err) {
    res.render("adminProfile", { error: "Failed to change password.", success: null });
  }
};
// ===================== CONTACTS =====================
exports.getContacts = async (req, res) => {
  try {
    const contacts = await Contact.find().sort({ createdAt: -1 });
    res.render("adminContacts", { contacts, query: req.query, activePage: 'contacts' });
  } catch (error) {
    res.status(500).send("Server Error");
  }
};

exports.deleteContact = async (req, res) => {
  try {
    await Contact.findByIdAndDelete(req.params.id);
    res.redirect("/admin/contacts");
  } catch (error) {
    res.redirect("/admin/contacts");
  }
};

exports.replyToContact = async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) return res.redirect("/admin/contacts");

    const { replyMessage } = req.body;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Root Millers Support" <${process.env.EMAIL_USER}>`,
      to: contact.email,
      replyTo: process.env.EMAIL_USER,
      subject: `Re: Your message to Root Millers`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #ff4d4d, #ff930f); padding: 28px; text-align: center;">
            <h2 style="color: white; margin: 0; font-size: 22px;">Root Millers Support</h2>
            <p style="color: rgba(255,255,255,0.85); margin: 6px 0 0; font-size: 14px;">We've responded to your enquiry</p>
          </div>
          <div style="padding: 30px; background: #fff;">
            <p style="color: #333; font-size: 15px; margin-bottom: 6px;">Hi <strong>${contact.name}</strong>,</p>
            <p style="color: #555; font-size: 14px; margin-bottom: 24px;">Thank you for contacting us. Here is our response to your message:</p>
            <div style="background: #f8f9fa; border-left: 4px solid #ff4d4d; border-radius: 10px; padding: 18px 22px; margin-bottom: 24px; font-size: 15px; color: #333; line-height: 1.7;">
              ${replyMessage}
            </div>
            <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0;">
            <p style="color: #aaa; font-size: 13px;"><strong>Your original message:</strong></p>
            <p style="color: #aaa; font-size: 13px; font-style: italic;">"${contact.message}"</p>
          </div>
          <div style="padding: 18px; text-align: center; background: #f8f9fa; border-top: 1px solid #eee;">
            <p style="color: #bbb; font-size: 12px; margin: 0;">© 2026 Root Millers. Calicut, Kerala, India.</p>
          </div>
        </div>
      `,
    });

    // Mark as replied in DB
    await Contact.findByIdAndUpdate(req.params.id, { replied: true, repliedAt: new Date() });

    res.redirect("/admin/contacts?replied=1");
  } catch (error) {
    console.error("Reply error:", error.message);
    res.redirect("/admin/contacts?error=1");
  }
};

// 🔹 Winners & Success Stories Management
exports.getAdminWinners = async (req, res) => {
  try {
    const winners = await Winner.find().sort({ createdAt: -1 });
    res.render("adminWinners", { winners, activePage: 'winners' });
  } catch (error) {
    console.error("Admin winners error:", error);
    res.redirect("/admin/dashboard");
  }
};

exports.postAdminAddWinner = async (req, res) => {
  try {
    const { name, review } = req.body;
    let photoUrl = "";

    if (req.file) {
      photoUrl = req.file.path; // Cloudinary URL
    }

    await Winner.create({
      name,
      review,
      photoUrl,
      isApproved: true // Admin uploads are auto-approved
    });

    res.redirect("/admin/winners?success=added");
  } catch (error) {
    console.error("Admin add winner error:", error);
    res.redirect("/admin/winners?error=add_failed");
  }
};

exports.postApproveWinner = async (req, res) => {
  try {
    const winner = await Winner.findById(req.params.id);
    winner.isApproved = !winner.isApproved;
    await winner.save();
    res.redirect("/admin/winners?success=updated");
  } catch (error) {
    console.error("Approve winner error:", error);
    res.redirect("/admin/winners?error=update_failed");
  }
};

exports.postDeleteWinner = async (req, res) => {
  try {
    await Winner.findByIdAndDelete(req.params.id);
    res.redirect("/admin/winners?success=deleted");
  } catch (error) {
    console.error("Delete winner error:", error);
    res.redirect("/admin/winners?error=delete_failed");
  }
};

// ===================== RAFFLE TICKETS =====================
exports.getRaffleAdmin = async (req, res) => {
  try {
    const raffleEntry = await Image.findOne({ section: 'raffle' });
    res.render('adminRaffle', { raffleEntry, success: req.query.success || null, error: req.query.error || null, activePage: 'raffle' });
  } catch (error) {
    console.error('Get raffle admin error:', error);
    res.render('adminRaffle', { raffleEntry: null, success: null, error: 'Failed to load raffle data.' });
  }
};

exports.postRaffleUpload = async (req, res) => {
  try {
    const { intro, p1Title, p1Action, p1Enter, p1Prize, p2Title, p2Offer, p2Claim, p2Redeem, p3Title, p3Important, p3Keep, p3Verify } = req.body;
    
    let raffleEntry = await Image.findOne({ section: 'raffle' });
    
    if (!raffleEntry) {
      // If this is the first time setting up the raffle ticket, an image is absolutely required.
      if (!req.file) {
        return res.redirect('/admin/raffle?error=update_failed_no_image');
      }
      raffleEntry = new Image({
        section: 'raffle',
        label: 'Raffle Ticket',
        filename: req.file.path,
        isDeleted: false
      });
    } else {
      // It exists, if there is a new file, update it
      if (req.file) {
        raffleEntry.filename = req.file.path;
      }
      raffleEntry.isDeleted = false;
    }

    // Always update text data
    raffleEntry.raffleData = { intro, p1Title, p1Action, p1Enter, p1Prize, p2Title, p2Offer, p2Claim, p2Redeem, p3Title, p3Important, p3Keep, p3Verify };
    raffleEntry.markModified('raffleData'); // Important for Mixed types or Objects in Mongoose

    await raffleEntry.save();
    
    res.redirect('/admin/raffle?success=updated');
  } catch (error) {
    console.error('Raffle update error:', error);
    res.redirect('/admin/raffle?error=update_failed_server');
  }
};

// ===================== TEAM MEMBERS =====================
exports.getTeamAdmin = async (req, res) => {
  try {
    const members = await TeamMember.find().sort({ order: 1, createdAt: 1 });
    res.render('adminTeam', {
      members,
      success: req.query.success || null,
      error: req.query.error || null,
      activePage: 'team'
    });
  } catch (error) {
    console.error('Get team admin error:', error);
    res.render('adminTeam', { members: [], success: null, error: 'Failed to load team members.' });
  }
};

exports.addTeamMember = async (req, res) => {
  try {
    const { name, jobTitle, role, bio, order } = req.body;
    let photo = '';
    if (req.file) photo = req.file.path;

    await TeamMember.create({
      name: name || '',
      jobTitle: jobTitle || '',
      role: role || '',
      bio: bio || '',
      photo,
      order: order ? parseInt(order) : 0
    });

    res.redirect('/admin/team?success=added');
  } catch (error) {
    console.error('Add team member error:', error);
    res.redirect('/admin/team?error=add_failed');
  }
};

exports.editTeamMember = async (req, res) => {
  try {
    const { name, jobTitle, role, bio, order } = req.body;
    const updateData = {
      name: name || '',
      jobTitle: jobTitle || '',
      role: role || '',
      bio: bio || '',
      order: order ? parseInt(order) : 0
    };

    if (req.file) updateData.photo = req.file.path;

    await TeamMember.findByIdAndUpdate(req.params.id, updateData);
    res.redirect('/admin/team?success=updated');
  } catch (error) {
    console.error('Edit team member error:', error);
    res.redirect('/admin/team?error=edit_failed');
  }
};

exports.deleteTeamMember = async (req, res) => {
  try {
    await TeamMember.findByIdAndDelete(req.params.id);
    res.redirect('/admin/team?success=deleted');
  } catch (error) {
    console.error('Delete team member error:', error);
    res.redirect('/admin/team?error=delete_failed');
  }
};

// ===================== SITE SETTINGS =====================
exports.getSettingsAdmin = async (req, res) => {
  try {
    let settings = await SiteSettings.findOne();
    if (!settings) {
      settings = await SiteSettings.create({});
    }
    res.render('adminSettings', { 
      settings,
      activePage: 'settings',
      success: req.query.success || null,
      error: req.query.error || null
    });
  } catch (error) {
    console.error('Get settings admin error:', error);
    res.redirect('/admin/dashboard');
  }
};

exports.postSettingsUpdate = async (req, res) => {
  try {
    const updateData = req.body;
    let settings = await SiteSettings.findOne();
    if (!settings) {
      await SiteSettings.create(updateData);
    } else {
      await SiteSettings.findOneAndUpdate({}, updateData, { new: true });
    }
    res.redirect('/admin/settings?success=updated');
  } catch (error) {
    console.error('Post settings update error:', error);
    res.redirect('/admin/settings?error=update_failed');
  }
};
