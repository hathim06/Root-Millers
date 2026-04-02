const Admin = require("../models/admin");

exports.isAdmin = async (req, res, next) => {
  // If the user has a valid admin session, let them proceed
  if (req.session && req.session.isAdmin) {
    try {
      const admin = await Admin.findOne();
      res.locals.admin = admin;
      return next();
    } catch(err) {
      return res.redirect("/admin/login");
    }
  }
  // Otherwise, kick them back to the login page
  res.redirect("/admin/login");
};

exports.isLoggedOut = (req, res, next) => {
  // If the user is ALREADY logged in, they shouldn't see the login page
  if (req.session && req.session.isAdmin) {
    return res.redirect("/admin/dashboard");
  }
  // If they don't have a session, let them see the login page
  next();
};
