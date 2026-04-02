const bcrypt = require("bcrypt");

const password = process.argv[2];

if (!password) {
  console.log("Please provide a password to hash!");
  console.log("Usage: node generateHash.js <your_password>");
  process.exit(1);
}

async function generate() {
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);
  console.log("\n--- BCRYPT HASH GENERATOR ---");
  console.log("Password:", password);
  console.log("Hashed Password:", hash);
  console.log("-----------------------------\n");
  console.log("Copy the 'Hashed Password' string exactly and paste it into the password field in MongoDB Compass!\n");
}

generate();
