const User = require("../models/user");

exports.isUserActive = async (req, res, next) => {
  // If the user hasn't filled the form in this session, send them back to the form
  if (!req.session || !req.session.userPhone) {
    return res.redirect("/form");
  }

  try {
    // Look up the exact user in the database
    const user = await User.findOne({ phone: req.session.userPhone });
    
    // Check their permissions
    if (!user || user.isActive === false) {
      // The user was either deleted entirely, or the Admin paused their account in the dashboard
      req.session.userPhone = null;
      return res.redirect("/form");
    }

    // The user exists and has a green light from the Admin
    next();
  } catch (error) {
    console.error("User Auth Middleware Error:", error);
    res.redirect("/form");
  }
};
