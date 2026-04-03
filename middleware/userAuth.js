const Account = require("../models/account");

exports.isUserActive = async (req, res, next) => {
  // If the user hasn't filled the form in this session, send them back to the form
  if (!req.session || (!req.session.userId && !req.session.userPhone && !req.user)) {
    return res.redirect("/login");
  }

  try {
    let account;
    if (req.user) {
        account = req.user;
    } else if (req.session.userId) {
        account = await Account.findById(req.session.userId);
    } else if (req.session.userPhone) {
        // Fallback for old sessions or phone-based auth
        account = await Account.findOne({ phone: req.session.userPhone });
        if (!account) account = await Account.findOne({ email: req.session.userPhone });
        if (!account) account = await Account.findOne({ googleId: req.session.userPhone });
    }
    
    // Check their permissions
    if (!account || account.isActive === false) {
      // The user was either deleted entirely, or the Admin paused their account in the dashboard
      req.session.userPhone = null;
      return res.redirect("/login");
    }

    // The user exists and has a green light from the Admin
    next();
  } catch (error) {
    console.error("User Auth Middleware Error:", error);
    res.redirect("/login");
  }
};
