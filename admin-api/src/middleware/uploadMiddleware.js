const multer = require('multer');
const sharp = require('sharp');
const path = require('path');
const crypto = require('crypto');
const { saveMediaBuffer, deleteMediaByUrl } = require('../utils/mediaStorage');

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files (JPEG, PNG, WebP, GIF) are allowed.'), false);
  }
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter,
});

/**
 * Factory for single-image Sharp processing + durable disk/GridFS persistence.
 */
const createSingleImageProcessor = ({
  subFolder,
  prefix,
  width,
  height = null,
  fit = 'inside',
  position,
  withoutEnlargement = true,
  quality = 80,
  errorLabel,
  errorMessage,
}) => async (req, res, next) => {
  if (!req.file) return next();

  try {
    const filename = `${prefix}-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
    const resizeOptions = { fit, withoutEnlargement };
    if (position) resizeOptions.position = position;

    const buffer = await sharp(req.file.buffer, { limitInputPixels: 40000000 })
      .resize(width, height, resizeOptions)
      .webp({ quality })
      .toBuffer();

    req.processedImageUrl = await saveMediaBuffer(subFolder, filename, buffer, 'image/webp');
    next();
  } catch (error) {
    console.error(`${errorLabel}:`, error);
    return res.status(400).json({ success: false, message: errorMessage });
  }
};

// Middleware to process Portfolio image with Sharp
const processPortfolioImage = createSingleImageProcessor({
  subFolder: 'portfolio',
  prefix: 'portfolio',
  width: 1600,
  quality: 80,
  errorLabel: 'Sharp image processing error',
  errorMessage: 'Failed to process image file.',
});

// Middleware to process Client Logo image with Sharp
const processClientLogoImage = createSingleImageProcessor({
  subFolder: 'clients',
  prefix: 'client',
  width: 400,
  quality: 85,
  errorLabel: 'Sharp client logo processing error',
  errorMessage: 'Failed to process client logo image.',
});

// Middleware to process Hero Banner image with Sharp
const processBannerImage = createSingleImageProcessor({
  subFolder: 'banners',
  prefix: 'banner',
  width: 2560,
  quality: 85,
  errorLabel: 'Sharp banner processing error',
  errorMessage: 'Failed to process banner image.',
});

// Gallery-specific file filter (static JPEG, PNG, WebP only; rejects animated GIFs)
const GALLERY_ALLOWED_EXTS = /\.(jpe?g|png|webp)$/i;
const GALLERY_ALLOWED_MIMES = /^image\/(jpeg|jpg|png|webp)$/i;

const galleryFileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  if (ext === '.gif' || file.mimetype === 'image/gif') {
    return cb(new Error('Animated GIFs are not supported. Only static JPEG, PNG, and WebP images are allowed.'), false);
  }
  const extValid = GALLERY_ALLOWED_EXTS.test(ext);
  const mimeValid = GALLERY_ALLOWED_MIMES.test(file.mimetype);
  if (extValid && mimeValid) {
    cb(null, true);
  } else {
    cb(new Error('Only valid image files (JPEG, PNG, WebP) are allowed.'), false);
  }
};

const galleryUpload = multer({
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 10,                  // max 10 files
  },
  fileFilter: galleryFileFilter,
});

const galleryUploadMultiple = (req, res, next) => {
  galleryUpload.array('images', 10)(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ success: false, message: 'File size exceeds limit (max 10MB per image).' });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({ success: false, message: 'Unexpected field name or file limit exceeded (max 10 images under "images" field).' });
      }
      return res.status(400).json({ success: false, message: err.message || 'Image upload validation error.' });
    }
    next();
  });
};

// Middleware to process multiple Portfolio images with Sharp & all-or-nothing rollback
const processMultiplePortfolioImages = async (req, res, next) => {
  if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
    return res.status(400).json({ success: false, message: 'No image files provided.' });
  }

  const savedUrls = [];
  const processedImages = [];

  try {
    // Process all buffers first so corrupt inputs fail before persisting anything
    const prepared = [];
    for (const file of req.files) {
      if (!file.buffer || file.buffer.length === 0) {
        throw new Error('Zero-byte or empty image file rejected.');
      }

      const safeFilename = `portfolio-${Date.now()}-${crypto.randomBytes(8).toString('hex')}.webp`;
      const buffer = await sharp(file.buffer, { limitInputPixels: 40000000 })
        .rotate()
        .resize({
          width: 1600,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 80 })
        .toBuffer();

      prepared.push({ filename: safeFilename, buffer });
    }

    for (const item of prepared) {
      const url = await saveMediaBuffer('portfolio', item.filename, item.buffer, 'image/webp');
      savedUrls.push(url);
      processedImages.push({
        url,
        filename: item.filename,
      });
    }

    req.processedImages = processedImages;
    req.processedImageUrls = processedImages.map((img) => img.url);
    next();
  } catch (error) {
    console.error('Sharp multiple image processing error:', error.message || error);

    for (const url of savedUrls) {
      await deleteMediaByUrl(url).catch((unlinkErr) => {
        console.error('Rollback delete error for:', url, unlinkErr.message);
      });
    }

    const safeMsg = error.message && (error.message.includes('Zero-byte') || error.message.includes('not supported'))
      ? error.message
      : 'Failed to process image file. Ensure all images are valid, uncorrupted JPEG, PNG, or WebP.';

    return res.status(400).json({ success: false, message: safeMsg });
  }
};

// Middleware to process Founder Showcase / Award slide image with Sharp
const processFounderSlideImage = createSingleImageProcessor({
  subFolder: 'founder',
  prefix: 'founder-slide',
  width: 2560,
  height: 1440,
  quality: 92,
  errorLabel: 'Sharp founder slide processing error',
  errorMessage: 'Failed to process founder showcase image.',
});

// Middleware to process Blog Cover image with Sharp
const processBlogCoverImage = createSingleImageProcessor({
  subFolder: 'blog',
  prefix: 'blog',
  width: 1600,
  height: 900,
  fit: 'cover',
  position: 'center',
  withoutEnlargement: false,
  quality: 85,
  errorLabel: 'Sharp blog image processing error',
  errorMessage: 'Failed to process blog cover image.',
});

module.exports = {
  uploadSingle: upload.single('image'),
  galleryUploadMultiple,
  processPortfolioImage,
  processMultiplePortfolioImages,
  processClientLogoImage,
  processBannerImage,
  processFounderSlideImage,
  processBlogCoverImage,
};
