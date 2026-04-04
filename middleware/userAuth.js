const User = require("../models/user");

exports.isUserActive = async (req, res, next) => {
  // If the user hasn't filled the form in this session, send them back to the form
  if (!req.session || (!req.session.userId && !req.user)) {
    return res.redirect("/");
  }

  try {
    let user;
    if (req.user) {
        user = req.user;
    } else if (req.session.userId) {
        user = await User.findById(req.session.userId);
    }
    
    // Check if user exists and is active
    if (!user || user.isActive === false) {
      req.session.userId = null;
      return res.redirect("/");
    }

    // Access granted
    next();
  } catch (error) {
    console.error("User Auth Middleware Error:", error);
    res.redirect("/");
  }
};
