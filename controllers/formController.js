const formService = require("../services/formService");
const Image = require("../models/image");
const Account = require("../models/account");
const SiteSettings = require("../models/settings");
const Winner = require("../models/winner");
const Contact = require("../models/contact");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
exports.landing = async (req, res) => {
  try {
    const images = await Image.find({ section: "hero", isDeleted: { $ne: true } }).sort({ order: 1 });
    const winners = await Winner.find({ isApproved: true }).sort({ createdAt: -1 });
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});
    res.render("landing", { heroImages: images, winners, settings });
  } catch (error) {
    res.render("landing", { heroImages: [], winners: [], settings: {} });
  }
};

// ✅ Show registration form
exports.getForm = (req, res) => {
  if (req.session && (req.session.userId || req.session.userPhone)) {
    console.log("Logged-in user tried to access /form - Redirecting to Home");
    return res.redirect("/");
  }
  res.render("form");
};

// ✅ Show claim form
exports.getClaim = (req, res) => {
  res.render("claim");
};

// ✅ Submit Claim Form
exports.submitClaim = async (req, res) => {
  try {
    const data = req.body;
    
    // Find the account who is logged in
    const account = await Account.findById(req.session.userId);
    if (!account) {
        return res.redirect("/login");
    }

    // Process using formService to create/check the User model
    // The user model contains Name, Phone, Postcode.
    await formService.processForm(data);

    // success → redirect back with success param for browser alert
    res.redirect("/claim?success=true");

  } catch (error) {
    console.log("Error:", error.message);
    res.render("claim", {
      error: error.message || "An error occurred submitting the claim ❌"
    });
  }
};

// ✅ Show login form
exports.getLogin = (req, res) => {
  if (req.session && (req.session.userId || req.session.userPhone)) {
    console.log("Logged-in user tried to access /login - Redirecting to Home");
    return res.redirect("/");
  }
  
  const signupSuccess = req.query.signup === 'success';
  res.render("login", { 
    error: null, 
    success: signupSuccess ? "✅ Account created successfully! Please login below." : null 
  });
};

// ✅ Process login
exports.postLogin = async (req, res) => {
  try {
    const { email, password } = req.body;
    let account = await Account.findOne({ email: email });
    
    if (!account) {
      return res.render("login", {
        error: "❌ Email not found. Please sign up first."
      });
    }

    // Email domain validation (Gmail only)
    if (!email.toLowerCase().endsWith("@gmail.com")) {
      return res.render("login", {
        error: "❌ For security reasons, only @gmail.com addresses are allowed."
      });
    }

    if (!account.isActive) {
      return res.render("login", {
        error: "❌ Your account has been disabled. Please contact support."
      });
    }

    if (account.password) {
        const isMatch = await bcrypt.compare(password, account.password);
        if (!isMatch) {
            return res.render("login", { error: "❌ Incorrect password." });
        }
    }

    req.session.userId = account._id; // Updated to use User ID
    res.redirect("/");
  } catch (error) {
    res.render("login", {
      error: "An error occurred completing your login."
    });
  }
};

// ✅ Submit form with validation (Now handles Email/Password Signup)
exports.submitForm = async (req, res) => {
  try {
    const { name, email, password, rePassword } = req.body;

    if (!name || !email || !password || !rePassword) {
      return res.render("form", { error: "❌ All fields are required." });
    }

    if (password.length < 6) {
      return res.render("form", { error: "❌ Password must be at least 6 characters long." });
    }

    // Check if passwords match
    if (password !== rePassword) {
      return res.render("form", {
        error: "❌ Passwords do not match. Please try again."
      });
    }

    // Strict Email Domain Check
    if (!email.toLowerCase().endsWith("@gmail.com")) {
      return res.render("form", {
        error: "❌ Email must be a @gmail.com address."
      });
    }

    // Strict Password Complexity Check
    // At least 8 chars, 1 uppercase, 1 number, 1 special char
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.render("form", {
        error: "❌ Password must be at least 8 characters long and include an uppercase letter, a number, and a special character."
      });
    }

    // Robust Duplicate Check - Strict blocking
    const existingAccount = await Account.findOne({ email: email });
    if (existingAccount) {
      return res.render("form", {
        error: "❌ This email is already registered. Please login."
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the new account with auth credentials
    const newAccount = await Account.create({
        username: name,
        email: email,
        password: hashedPassword
    });

    // success → go to login with success message
    res.redirect("/login?signup=success");

  } catch (error) {
    console.log("Error:", error.message);
    res.render("form", {
      error: error.message || "An error occurred during signup ❌"
    });
  }
};

// 🔹 Forgot Password Flow
exports.getForgotPassword = (req, res) => {
  res.render("forgotPassword", { error: null, success: null });
};

exports.postForgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email.toLowerCase().endsWith("@gmail.com")) {
        return res.render("forgotPassword", { error: "❌ Please enter a valid @gmail.com address.", success: null });
    }

    const account = await Account.findOne({ email });
    if (!account) {
      return res.render("forgotPassword", { error: "❌ No account found with that email address.", success: null });
    }

    // Generate random token
    const token = crypto.randomBytes(20).toString('hex');
    account.resetPasswordToken = token;
    account.resetPasswordExpires = Date.now() + 3600000; // 1 hour
    await account.save();

    // Send the email
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    const resetUrl = `http://${req.headers.host}/reset-password/${token}`;
    
    await transporter.sendMail({
      to: account.email,
      from: '"Root Millers Security" <' + process.env.EMAIL_USER + '>',
      subject: 'Password Reset Request — Root Millers',
      html: `
        <div style="font-family: Outfit, sans-serif; max-width: 600px; margin: 0 auto; color: #333;">
          <h2 style="color: #ff4d4d;">Password Reset Request</h2>
          <p>You are receiving this because you (or someone else) have requested the reset of the password for your Root Millers account.</p>
          <p>Please click on the following button to complete the process:</p>
          <a href="${resetUrl}" style="display: inline-block; padding: 15px 30px; background-color: #ff4d4d; color: white; text-decoration: none; border-radius: 10px; font-weight: bold; margin: 20px 0;">Reset Password</a>
          <p>If you did not request this, please ignore this email and your password will remain unchanged.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;">
          <p style="font-size: 12px; color: #999;">This link will expire in 1 hour.</p>
        </div>
      `
    });

    res.render("forgotPassword", { error: null, success: "✅ Reset link sent! Please check your email (and spam folder)." });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.render("forgotPassword", { error: "An error occurred. Please try again.", success: null });
  }
};

exports.getResetPassword = async (req, res) => {
  try {
    const account = await Account.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() }
    });
    
    if (!account) {
      return res.render("forgotPassword", { error: "❌ Password reset token is invalid or has expired.", success: null });
    }
    
    res.render("resetPassword", { token: req.params.token, error: null });
  } catch (error) {
    res.redirect("/forgot-password");
  }
};

exports.postResetPassword = async (req, res) => {
  try {
    const { password, rePassword } = req.body;
    
    if (password !== rePassword) {
      return res.render("resetPassword", { token: req.params.token, error: "❌ Passwords do not match." });
    }

    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.render("resetPassword", {
        token: req.params.token,
        error: "❌ Password must be at least 8 chars long with uppercase, number, and special char."
      });
    }

    const account = await Account.findOne({
      resetPasswordToken: req.params.token,
      resetPasswordExpires: { $gt: Date.now() }
    });

    if (!account) {
      return res.render("forgotPassword", { error: "❌ Token invalid or expired.", success: null });
    }

    account.password = await bcrypt.hash(password, 10);
    account.resetPasswordToken = undefined;
    account.resetPasswordExpires = undefined;
    await account.save();

    res.render("login", { success: "✅ Password reset successful! You can now log in.", error: null });
  } catch (error) {
    console.error("Reset password error:", error);
    res.render("resetPassword", { token: req.params.token, error: "An error occurred." });
  }
};

// ✅ Home page (no session needed)
exports.userHome = async (req, res) => {
  try {
    const images = await Image.find({ isDeleted: { $ne: true } }).sort({ order: 1 });

    const heroImages = images.filter(img => img.section === "hero");
    const giftImages = images.filter(img => img.section === "gift");
    const luckyDrawImages = images.filter(img => img.section === "lucky-draw");
    const voucherImages = images.filter(img => img.section === "voucher");
    const instantRewardImages = images.filter(img => img.section === "instant-reward");
    
    // 🔹 Fetch Approved Winners for the Reviews Section
    const winners = await Winner.find({ isApproved: true }).sort({ createdAt: -1 });

    // 🔹 Fetch Site Settings (Social Links)
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});

    res.render("userHome", {
      heroImages,
      giftImages,
      luckyDrawImages,
      voucherImages,
      instantRewardImages,
      winners,
      settings
    });
  } catch (error) {
    console.log("Home Error:", error.message);
    res.status(500).send("Internal Server Error");
  }
};

// ✅ Contact Page
exports.getContact = async (req, res) => {
  try {
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});
    res.render("contact", { settings });
  } catch (err) {
    res.render("contact", { settings: {} });
  }
};


exports.submitContact = async (req, res) => {
  try {
    const { name, email, message } = req.body;

    // ✅ Save to database
    await Contact.create({ name, email, message });

    // ✅ Send email notification to admin
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    await transporter.sendMail({
      from: `"Root Millers Contact" <${process.env.EMAIL_USER}>`,
      to: process.env.EMAIL_USER,           // admin receives the message
      replyTo: email,                        // clicking Reply goes to the user
      subject: `📩 New Contact Message from ${name}`,
      html: `
        <div style="font-family: Outfit, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #eee; border-radius: 16px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #ff4d4d, #ff930f); padding: 30px; text-align: center;">
            <h1 style="color: white; font-size: 24px; margin: 0;">📬 New Contact Message</h1>
            <p style="color: rgba(255,255,255,0.85); margin: 8px 0 0;">Root Millers — Contact Form</p>
          </div>
          <div style="padding: 30px; background: #fff;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 10px 0; color: #888; font-size: 14px; width: 100px;">Name</td>
                <td style="padding: 10px 0; font-weight: 600; color: #111;">${name}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #888; font-size: 14px;">Email</td>
                <td style="padding: 10px 0; font-weight: 600; color: #ff4d4d;">${email}</td>
              </tr>
              <tr>
                <td style="padding: 10px 0; color: #888; font-size: 14px; vertical-align: top;">Message</td>
                <td style="padding: 10px 0; color: #333; line-height: 1.6;">${message}</td>
              </tr>
            </table>
            <div style="margin-top: 28px; padding: 16px; background: #f8f9fa; border-radius: 10px; border-left: 4px solid #ff4d4d;">
              <p style="margin: 0; font-size: 13px; color: #666;">💡 <strong>Tip:</strong> Simply click <strong>Reply</strong> in this email to send your response directly to <strong>${email}</strong></p>
            </div>
          </div>
          <div style="padding: 20px; text-align: center; background: #f8f9fa; border-top: 1px solid #eee;">
            <p style="color: #aaa; font-size: 12px; margin: 0;">© 2026 Root Millers. This is an automated notification.</p>
          </div>
        </div>
      `,
    });

    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});

    res.render("contact", { 
      settings,
      success: "✅ Thank you! Your message has been sent. Our team will contact you soon." 
    });
  } catch (error) {
    console.error("Contact submit error:", error.message);
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});
    res.render("contact", { 
      settings,
      error: "An error occurred. Please try again." 
    });
  }
};

// ✅ Team Page
const TeamMember = require('../models/teamMember');
exports.getTeam = async (req, res) => {
  try {
    const members = await TeamMember.find().sort({ order: 1, createdAt: 1 });
    res.render('team', { members });
  } catch (error) {
    console.error('Team page error:', error);
    res.render('team', { members: [] });
  }
};

// 🎟️ Raffle Tickets Page
exports.getRaffleTickets = async (req, res) => {
  try {
    const raffleEntry = await Image.findOne({ section: 'raffle', isDeleted: { $ne: true } });
    const raffleImage = raffleEntry ? raffleEntry.filename : null;
    const rd = (raffleEntry && raffleEntry.raffleData) ? raffleEntry.raffleData : {};
    res.render('raffleTickets', { raffleImage, rd });
  } catch (error) {
    console.error('Raffle tickets error:', error);
    res.render('raffleTickets', { raffleImage: null, rd: {} });
  }
};
//  Voucher Details (How to Claim)
exports.getVoucherDetails = async (req, res) => {
  try {
    const id = req.query.id;
    const type = req.query.type || 'hidden';
    
    let details;
    if (id) {
      details = await Image.findById(id);
    } else {
      // Fallback: Find by category if no ID is provided
      details = await Image.findOne({ section: 'voucher', category: type, isDeleted: { $ne: true } });
    }

    if (!details) {
      if (type === 'hidden') {
        details = {
          title: 'Discover the Hidden Vouchers',
          subtitle: 'Unwrap more than just groceries. Your next purchase could hold a golden surprise!',
          image: 'https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/hidden.jpg',
          icon: '🔍',
          steps: [
            'The Hunt: We have tucked exclusive Hidden Vouchers inside selected Root Packs and product packaging throughout the store.',
            'The Purchase: Simply buy your favorite products from the Root Millers store to participate.',
            'The Reveal: Check inside the packaging of "Selected Root Packs" to see if you\'ve discovered a voucher'
          ],
          extraImages: [],
          voucherCode: null
        };
      } else if (type === 'luckydraw') {
        details = {
          title: 'Lucky Draw Vouchers',
          subtitle: 'Your ticket to the Big Win',
          image: 'https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/luckydraw.jpg',
          icon: '🎟️',
          steps: [
            'Earn 1 ticket for every £10 spent in-store.',
            'Wait for the live draw every Sunday at 6:00 PM.',
            'Check your phone for the winner announcement.',
            'Redeem your big prize within 7 days at our customer desk.'
          ],
          extraImages: [],
          voucherCode: null
        };
      } else if (type === 'restaurant') {
        details = {
          title: 'The Fifty Fest: Restaurant Partner Vouchers',
          subtitle: 'Eat, Stamp, and Earn! Enjoy exclusive discounts at our partner restaurants and turn your meal into Root Loyalty Points.',
          image: 'https://res.cloudinary.com/hathimmohammad06/image/upload/rootmillers_migration/restaurent.jpeg',
          icon: '🍽️',
          steps: [
            'Get Your Card: Pick up your physical "Fifty Fest" stamp card at the Root Millers store.',
            'Dine & Discount: Visit any of our participating restaurant partners and present your card to receive exclusive discounts (up to 20% off!).',
            'Get Stamped: Ensure the restaurant stamps your card after your meal.',
            'Earn Points: Return your completed/stamped card to Root Millers to receive 100 Root Loyalty Points added to your account'
          ],
          extraImages: [],
          voucherCode: null
        };
      }
    } else {
      // Map DB fields to the format expected by the view
      const rawCode = details.voucherCode;
      // Map DB fields with smart fallbacks to ensure original text stays visible
      const isHidden = details.category === 'hidden';
      const isLucky = details.category === 'luckydraw';
      const isRest = details.category === 'restaurant';

      details = {
        title: details.label || (isHidden ? 'Discover the Hidden Vouchers' : (isLucky ? 'Lucky Draw Vouchers' : 'The Fifty Fest: Restaurant Partner Vouchers')),
        subtitle: details.subtitle || (isHidden ? 'Unwrap more than just groceries. Your next purchase could hold a golden surprise!' : (isLucky ? 'Your ticket to the Big Win' : 'Eat, Stamp, and Earn! Enjoy exclusive discounts at our partner restaurants.')),
        image: details.filename,
        icon: isHidden ? '🔍' : (isLucky ? '🎟️' : '🍽️'),
        steps: details.steps && details.steps.length > 0 ? details.steps : (
          isHidden ? [
            'The Hunt: We have tucked exclusive Hidden Vouchers inside selected Root Packs and product packaging throughout the store.',
            'The Purchase: Simply buy your favorite products from the Root Millers store to participate.',
            'The Reveal: Check inside the packaging of "Selected Root Packs" to see if you\'ve discovered a voucher'
          ] : (isLucky ? [
            'Earn 1 ticket for every £10 spent in-store.',
            'Wait for the live draw every Sunday at 6:00 PM.',
            'Check your phone for the winner announcement.',
            'Redeem your big prize within 7 days at our customer desk.'
          ] : [
            'Get Your Card: Pick up your physical "Fifty Fest" stamp card at the Root Millers store.',
            'Dine & Discount: Visit any of our participating restaurant partners and present your card to receive exclusive discounts (up to 20% off!).',
            'Get Stamped: Ensure the restaurant stamps your card after your meal.',
            'Earn Points: Return your completed/stamped card to Root Millers to receive 100 Root Loyalty Points added to your account'
          ])
        ),
        extraImages: details.extraImages || [],
        // Only show voucher code if it's a short code (not a URL)
        voucherCode: rawCode && !rawCode.startsWith('http') ? rawCode : null
      };
    }

    res.render('voucherDetails', { details, type });
  } catch (error) {
    console.error("Voucher details error:", error);
    res.redirect("/");
  }
};

// 🔹 Winners & Success Stories
exports.getWinners = async (req, res) => {
  try {
    const winners = await Winner.find({ isApproved: true }).sort({ createdAt: -1 });
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});
    res.render("winners", { winners, settings });
  } catch (error) {
    console.error("Winners list error:", error);
    res.redirect("/");
  }
};

exports.getSubmitWinner = async (req, res) => {
  let settings = await SiteSettings.findOne();
  if (!settings) settings = await SiteSettings.create({});
  res.render("submitWinner", { success: req.query.success === 'true', settings });
};

exports.getLoyaltyPoints = async (req, res) => {
  try {
    let settings = await SiteSettings.findOne();
    if (!settings) settings = await SiteSettings.create({});
    res.render("loyaltyPoints", { settings });
  } catch (error) {
    res.render("loyaltyPoints", { settings: {} });
  }
};

exports.postSubmitWinner = async (req, res) => {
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
      isApproved: false // Requires admin approval
    });

    res.redirect("/winners/submit?success=true");
  } catch (error) {
    console.error("Winner submission error:", error);
    res.redirect("/winners/submit?success=false");
  }
};
