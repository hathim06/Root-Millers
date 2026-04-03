const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const Account = require("../models/account");

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const user = await Account.findById(id);
        done(null, user);
    } catch (err) {
        done(err, null);
    }
});

passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID || "PLACEHOLDER_CLIENT_ID",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || "PLACEHOLDER_CLIENT_SECRET",
    callbackURL: process.env.BASE_URL ? `${process.env.BASE_URL}/auth/google/callback` : "/auth/google/callback",
    proxy: true
},
async (accessToken, refreshToken, profile, done) => {
    try {
        console.log("Google Auth Profile Received:", profile.id, profile.emails ? profile.emails[0].value : "No Email");
        // Find user by googleId
        let user = await Account.findOne({ googleId: profile.id });
        if (user) {
            return done(null, user);
        }
        
        // Or find by email
        let email = profile.emails && profile.emails.length > 0 ? profile.emails[0].value : null;
        if (email) {
            user = await Account.findOne({ email: email });
            if (user) {
                user.googleId = profile.id;
                await user.save();
                return done(null, user);
            }
        }

        user = new Account({
            username: profile.displayName || "Google User",
            email: email,
            googleId: profile.id,
            isActive: true
        });

        await user.save();
        return done(null, user);
    } catch (err) {
        return done(err, null);
    }
}));
