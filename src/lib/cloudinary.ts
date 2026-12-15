import { createHash } from 'node:crypto';
import { AppError } from './errors';

const FOLDER = 'lunara/products';

/** Signature for a direct browser -> Cloudinary upload. The API secret never leaves the server. */
export function signUpload(resourceType: 'image' | 'video' = 'image') {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError('CONFLICT', 'Photo upload is not set up yet (Cloudinary keys missing)');
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const toSign = `folder=${FOLDER}&timestamp=${timestamp}${apiSecret}`;
  const signature = createHash('sha1').update(toSign).digest('hex');
  return { cloudName, apiKey, timestamp, signature, folder: FOLDER, resourceType };
}
