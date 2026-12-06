const config = require("../config/env");

let cloudinary = null;
function enabled() {
  const { cloudName, apiKey, apiSecret } = config.cloudinary;
  return Boolean(cloudName && apiKey && apiSecret);
}

function client() {
  if (!enabled()) return null;
  if (!cloudinary) {
    // Lazy require so the dependency is optional at runtime.
    const { v2 } = require("cloudinary");
    v2.config({
      cloud_name: config.cloudinary.cloudName,
      api_key: config.cloudinary.apiKey,
      api_secret: config.cloudinary.apiSecret,
    });
    cloudinary = v2;
  }
  return cloudinary;
}

// Upload a local file and return the public URL. Falls back to null when
// Cloudinary is not configured (caller then uses the local /uploads path).
async function uploadDocument(filePath, folder = "sahulat/documents") {
  const c = client();
  if (!c) return null;
  const result = await c.uploader.upload(filePath, {
    folder,
    resource_type: "auto",
  });
  return result.secure_url;
}

module.exports = { enabled, uploadDocument };
