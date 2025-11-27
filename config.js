export const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

module.exports = {
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  PORT: process.env.PORT || 5000,
  CLIENT_URL: process.env.CLIENT_URL || "https://jay-iv-generator.netlify.app", // ,
};
