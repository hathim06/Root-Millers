const nodemailer = require("nodemailer");
const path = require("path");
const fs = require("fs");
const { google } = require("googleapis");
const User = require("../models/user");

// 🔐 Auth config - supports both a physical JSON file and an environment variable JSON string
let authConfig = { scopes: ["https://www.googleapis.com/auth/spreadsheets"] };

let envJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
const localPath1 = path.join(__dirname, "../credentials.json");
const localPath2 = path.join(__dirname, "../credential.json");

if (envJson && envJson.trim().length > 0) {
  try {
    // 🧹 Clean up logic: Remove accidental wrapping quotes if the user added them in .env
    const cleanJson = (envJson.startsWith("'") && envJson.endsWith("'")) || (envJson.startsWith('"') && envJson.endsWith('"'))
      ? envJson.slice(1, -1)
      : envJson;
    
    const parsed = JSON.parse(cleanJson);
    
    // 🔑 Key Formatting: Convert literal \n strings into real newlines for the OpenSSL decoder
    if (parsed.private_key) {
      parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    }
    
    authConfig.credentials = parsed;
  } catch (e) {
    console.error("❌ Invalid GOOGLE_SERVICE_ACCOUNT_JSON in .env:", e.message);
  }
} 

// 📁 Fallback to local files if environment variable failed or is missing
if (!authConfig.credentials) {
  if (fs.existsSync(localPath1)) {
    authConfig.keyFile = localPath1;
  } else if (fs.existsSync(localPath2)) {
    authConfig.keyFile = localPath2;
  }
}

const auth = new google.auth.GoogleAuth(authConfig);

const saveToGoogleSheet = async (data) => {
  try {
    // 🔍 Early exit if no valid authentication method is available
    if (!authConfig.credentials && !authConfig.keyFile) {
        throw new Error("Google Sheets Configuration Error: Missing credentials. Please provide GOOGLE_SERVICE_ACCOUNT_JSON in .env or credentials.json in the root.");
    }

    const client = await auth.getClient();
    const sheets = google.sheets({ version: "v4", auth: client });

    const response = await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.GOOGLE_SPREADSHEET_ID,
      range: "Sheet1!A:D",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[data.name, data.email, data.phone, data.postcode]],
      },
    });

    console.log("✅ Sheet Updated:", response.status);
  } catch (error) {
    console.error("❌ Google Sheets Error Details:", {
        message: error.message,
        code: error.code,
        details: error.errors ? error.errors[0] : "No details"
    });
    
    let userMsg = "Spreadsheet Error: ";
    if (error.code === 403) userMsg += "Permission denied. Have you shared the sheet with the service account email?";
    else if (error.message.includes("Sheet1")) userMsg += "Tab 'Sheet1' not found in your spreadsheet.";
    else userMsg += error.message;

    throw new Error(userMsg);
  }
};


// 📌 Send Email
const sendEmail = async (data) => {
const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 465,
  secure: true,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

  const mailOptions = {
      from: process.env.EMAIL_USER,   // ✅ use env
  to: process.env.EMAIL_USER,
    subject: "New Lead Submission",
    text: `
      Name: ${data.name}
      Email: ${data.email}
      Phone: ${data.phone}
      Postcode: ${data.postcode}
    `,
  };

  await transporter.sendMail(mailOptions);
};

// spreadsheetId moved to .env
// 📌 Main Service (Used for processing leads and claims)
exports.processForm = async (data) => {
  // 🔍 check first by both phone and email
  let user = await User.findOne({ $or: [{ phone: data.phone }, { email: data.email }] });

  if (!user) {
    // Doesn't exist? Create new one
    await User.create(data);
  } else {
    // Exists? Update current record (don't create duplicate)
    user.name = data.name;
    user.email = data.email || user.email;
    user.postcode = data.postcode;
    await user.save();
  }

  // ✅ save to sheet and email even if they already had a record
  await saveToGoogleSheet(data);
  await sendEmail(data);
};

// 📌 Process Claim (For the new flow)
exports.processClaim = async (data) => {
  // Only submit to sheets and email
  await saveToGoogleSheet(data);
  await sendEmail(data);
};

const checkUserExists = async (data) => {
  const user = await User.findOne({ phone: data.phone });
  return user ? true : false;
};