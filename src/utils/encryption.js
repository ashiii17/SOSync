const CryptoJS = require('crypto-js');
const crypto = require('crypto');

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'fallback_dev_key_32chars_long!!!';

/**
 * Encrypt data with AES-256
 * @param {string|object} data
 * @returns {string} encrypted string
 */
const encrypt = (data) => {
  const str = typeof data === 'object' ? JSON.stringify(data) : String(data);
  return CryptoJS.AES.encrypt(str, ENCRYPTION_KEY).toString();
};

/**
 * Decrypt AES-256 encrypted string
 * @param {string} encryptedData
 * @returns {string} decrypted string
 */
const decrypt = (encryptedData) => {
  const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
};

/**
 * Encrypt location object
 */
const encryptLocation = (location) => {
  return encrypt(location);
};

/**
 * Decrypt location object
 */
const decryptLocation = (encryptedLocation) => {
  const decrypted = decrypt(encryptedLocation);
  try {
    return JSON.parse(decrypted);
  } catch {
    return decrypted;
  }
};

/**
 * Generate a secure random token
 */
const generateToken = (bytes = 32) => {
  return crypto.randomBytes(bytes).toString('hex');
};

/**
 * Hash a string (one-way, for tokens)
 */
const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

module.exports = { encrypt, decrypt, encryptLocation, decryptLocation, generateToken, hashToken };
