require("dotenv").config({ override: true });
const express = require("express");
const path = require("path");
const nocache = require("nocache");
const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const morgan = require("morgan");
const app = express();

const formRoutes = require("./routes/formRoutes");
const connectDB = require("./config/db");
const imageRoutes = require("./routes/imageRoutes");
const adminRoutes = require("./routes/adminRoutes");


app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");

app.use(nocache());
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Expires", "-1");
  res.set("Pragma", "no-cache");
  next();
});

app.use(morgan("dev"));
app.use(
  session({
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI,
      ttl: 365 * 24 * 60 * 60 // 1 year session TTL in database
    }),
    cookie: {
      secure: false, // Set to true if using HTTPS
      httpOnly: true,
      maxAge: 365 * 24 * 60 * 60 * 1000 // 1 year cookie persistence
    },
  })
);
app.set("trust proxy", 1);
const User = require("./models/user");

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

app.use(async (req, res, next) => {
  if (req.session.userId) {
    try {
      res.locals.user = await User.findById(req.session.userId);
    } catch (err) {
      res.locals.user = null;
    }
  } else {
    res.locals.user = null;
  }
  next();
});

app.use("/", formRoutes);
app.use("/", imageRoutes);
app.use("/admin", adminRoutes);

// 🔹 404 Handler (Page Not Found)
app.use((req, res) => {
  res.status(404).render("404");
});

// 🔹 500 Handler (Internal Server Error)
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send('<div style="font-family: sans-serif; text-align: center; padding: 50px;"><h1>500 - Internal Server Error</h1><p>Something went wrong on our end. Please try again later.</p><a href="/">Go to Homepage</a></div>');
});

connectDB();
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
