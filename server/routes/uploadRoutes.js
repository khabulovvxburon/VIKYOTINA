import express from 'express';
import multer from 'multer';
import { CloudinaryStorage } from 'multer-storage-cloudinary';
import { v2 as cloudinary } from 'cloudinary';
import dotenv from 'dotenv';

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'demo',
  api_key: process.env.CLOUDINARY_API_KEY || 'demo',
  api_secret: process.env.CLOUDINARY_API_SECRET || 'demo'
});

const storage = new CloudinaryStorage({
  cloudinary: cloudinary,
  params: {
    folder: 'minecraft-quiz',
    allowed_formats: ['jpg', 'jpeg', 'png', 'gif', 'mp4', 'webm'],
    resource_type: 'auto'
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 10 * 1024 * 1024
  }
});

const router = express.Router();

router.post('/', upload.single('media'), (req, res) => {
  try {
    if (!req.file) {
      console.log('[Upload] No file in request');
      return res.status(400).json({ message: 'No file uploaded' });
    }

    console.log('[Upload] File received:', {
      filename: req.file.filename,
      path: req.file.path,
      resource_type: req.file.resource_type,
      format: req.file.format,
      size: req.file.size
    });

    res.json({
      url: req.file.path,
      publicId: req.file.filename,
      type: req.file.resource_type,
      format: req.file.format
    });
  } catch (error) {
    console.error('[Upload] Error:', error);
    res.status(500).json({ message: 'Upload failed: ' + error.message });
  }
});

export default router;
