const required = ["MONGO_URI", "JWT_SECRET"];

export function validateEnv() {
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Missing environment variables: ${missing.join(", ")}`);
}

export const env = {
  port: Number(process.env.PORT || 5000),
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  saltRounds: Number(process.env.BCRYPT_SALT_ROUNDS || 12),
  clientUrl: process.env.CLIENT_URL || "http://localhost:3001",
  adminUrl: process.env.ADMIN_URL || "http://localhost:3000",
  khaltiSecret: process.env.KHALTI_SECRET_KEY,
  khaltiBaseUrl: process.env.KHALTI_BASE_URL || "https://dev.khalti.com/api/v2",
  esewaSecret: process.env.ESEWA_SECRET_KEY || "8gBm/:&EnhH.1/q",
  esewaProductCode: process.env.ESEWA_PRODUCT_CODE || "EPAYTEST",
  esewaFormUrl: process.env.ESEWA_FORM_URL || "https://rc-epay.esewa.com.np/api/epay/main/v2/form",
  esewaStatusUrl: process.env.ESEWA_STATUS_URL || "https://rc.esewa.com.np/api/epay/transaction/status/",
  geminiApiKey: process.env.GEMINI_API_KEY,
  geminiModel: process.env.GEMINI_MODEL || "gemini-3.1-flash-lite",
};
