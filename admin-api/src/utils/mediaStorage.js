const path = require('path');
const fs = require('fs');
const { connectDB, mongoose } = require('../config/db');

const BUCKET_NAME = 'media_uploads';
const MAX_DISK_CACHE_BYTES = 15 * 1024 * 1024;

const MIME_BY_EXT = {
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.avif': 'image/avif',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
};

/**
 * Returns the root directory used for local upload caching and static assets.
 * Supports overriding via UPLOADS_DIR for persistent external disk mounts.
 */
function getUploadsRoot() {
  if (process.env.UPLOADS_DIR && process.env.UPLOADS_DIR.trim()) {
    return path.resolve(process.env.UPLOADS_DIR.trim());
  }
  return path.resolve(__dirname, '../../uploads');
}

/**
 * Normalizes a URL or relative upload path (e.g. "/uploads/portfolio/a.webp")
 * into a safe POSIX relative key ("portfolio/a.webp"), or returns null if invalid.
 */
function normalizeUploadKey(input) {
  if (!input || typeof input !== 'string') return null;

  let cleaned = input.split('?')[0].split('#')[0].trim().replace(/\\/g, '/');
  if (!cleaned || cleaned.includes('\0')) return null;

  cleaned = cleaned.replace(/^\/+/, '');
  if (cleaned.startsWith('api/uploads/')) {
    cleaned = cleaned.slice('api/uploads/'.length);
  } else if (cleaned.startsWith('uploads/')) {
    cleaned = cleaned.slice('uploads/'.length);
  }

  if (!cleaned || /^[a-zA-Z]:/.test(cleaned)) return null;

  const segments = cleaned.split('/').filter(Boolean);
  if (segments.length === 0) return null;
  if (segments.some((seg) => seg === '.' || seg === '..')) return null;

  return segments.join('/');
}

/**
 * Resolves a safe local file path inside getUploadsRoot() for a normalized key.
 */
function resolveLocalUploadPath(key) {
  const uploadsRoot = getUploadsRoot();
  const fullPath = path.resolve(uploadsRoot, key);
  if (fullPath !== uploadsRoot && !fullPath.startsWith(uploadsRoot + path.sep)) {
    return null;
  }
  return fullPath;
}

function getMimeType(filename) {
  const ext = path.extname(filename || '').toLowerCase();
  return MIME_BY_EXT[ext] || 'application/octet-stream';
}

async function getBucket() {
  await connectDB();
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: BUCKET_NAME,
  });
}

async function deleteGridFsFilesByKey(bucket, key) {
  const filesCol = mongoose.connection.db.collection(`${BUCKET_NAME}.files`);
  const existing = await filesCol.find({ filename: key }).project({ _id: 1 }).toArray();
  for (const doc of existing) {
    try {
      await bucket.delete(doc._id);
    } catch (err) {
      if (err && err.code !== 'ENOENT') {
        console.error(`GridFS delete error for ${key}:`, err.message);
      }
    }
  }
}

/**
 * Persists a processed media buffer both to local disk (for fast static serving)
 * and to MongoDB GridFS (so uploads survive host/container redeploys).
 */
async function saveMediaBuffer(subFolder, filename, buffer, contentType) {
  const key = normalizeUploadKey(`${subFolder}/${filename}`);
  if (!key) {
    throw new Error('Invalid upload target path.');
  }

  const localPath = resolveLocalUploadPath(key);
  if (!localPath) {
    throw new Error('Unsafe upload target path.');
  }

  await fs.promises.mkdir(path.dirname(localPath), { recursive: true });
  await fs.promises.writeFile(localPath, buffer);

  try {
    const bucket = await getBucket();
    await deleteGridFsFilesByKey(bucket, key);

    await new Promise((resolve, reject) => {
      const uploadStream = bucket.openUploadStream(key, {
        metadata: {
          contentType: contentType || getMimeType(filename),
          folder: subFolder,
        },
      });
      uploadStream.on('error', reject);
      uploadStream.on('finish', resolve);
      uploadStream.end(buffer);
    });
  } catch (err) {
    // Roll back local file if durable GridFS persistence fails
    await fs.promises.unlink(localPath).catch(() => {});
    throw err;
  }

  return `/uploads/${key}`;
}

/**
 * Removes a media asset from both local disk and MongoDB GridFS if it is a /uploads/ asset.
 */
async function deleteMediaByUrl(url) {
  if (!url || typeof url !== 'string') return;
  const trimmed = url.trim();
  if (!trimmed.startsWith('/uploads/') && !trimmed.startsWith('uploads/')) {
    return;
  }

  const key = normalizeUploadKey(trimmed);
  if (!key) return;

  const localPath = resolveLocalUploadPath(key);
  if (localPath) {
    await fs.promises.unlink(localPath).catch((err) => {
      if (err && err.code !== 'ENOENT') {
        console.error(`Error removing local file ${localPath}:`, err.message);
      }
    });
  }

  try {
    const bucket = await getBucket();
    await deleteGridFsFilesByKey(bucket, key);
  } catch (err) {
    console.error(`Error removing GridFS file ${key}:`, err.message);
  }
}

/**
 * Lists image files in a folder across both local disk and MongoDB GridFS.
 */
async function listMediaInFolder(subFolder, allowedExts) {
  const normalizedFolder = normalizeUploadKey(subFolder);
  if (!normalizedFolder) return [];

  const merged = new Map();

  // 1. Scan local disk
  const localFolder = resolveLocalUploadPath(normalizedFolder);
  if (localFolder) {
    try {
      const entries = await fs.promises.readdir(localFolder);
      for (const file of entries) {
        if (file.startsWith('.')) continue;
        const ext = path.extname(file).toLowerCase();
        if (allowedExts && !allowedExts.has(ext)) continue;

        const fullPath = path.join(localFolder, file);
        try {
          const stats = await fs.promises.stat(fullPath);
          if (!stats.isFile()) continue;
          merged.set(file, {
            filename: file,
            url: `/uploads/${normalizedFolder}/${file}`,
            mtime: stats.mtime,
          });
        } catch {
          // Ignore individual stat errors
        }
      }
    } catch (err) {
      if (err && err.code !== 'ENOENT') {
        console.error(`Error reading local folder ${localFolder}:`, err.message);
      }
    }
  }

  // 2. Merge GridFS entries (covers files after redeploy before first GET warms disk)
  try {
    await connectDB();
    const filesCol = mongoose.connection.db.collection(`${BUCKET_NAME}.files`);
    const escapedFolder = normalizedFolder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const docs = await filesCol
      .find({ filename: { $regex: `^${escapedFolder}/[^/]+$` } })
      .project({ filename: 1, uploadDate: 1 })
      .toArray();

    for (const doc of docs) {
      const file = path.posix.basename(doc.filename);
      if (file.startsWith('.')) continue;
      const ext = path.extname(file).toLowerCase();
      if (allowedExts && !allowedExts.has(ext)) continue;

      if (!merged.has(file)) {
        merged.set(file, {
          filename: file,
          url: `/uploads/${normalizedFolder}/${file}`,
          mtime: doc.uploadDate || new Date(),
        });
      }
    }
  } catch (err) {
    console.error(`Error listing GridFS folder ${normalizedFolder}:`, err.message);
  }

  return Array.from(merged.values());
}

/**
 * Express fallback middleware mounted after express.static on /uploads and /api/uploads.
 * Serves files from MongoDB GridFS if missing on local disk and warms the local disk cache.
 */
async function serveMediaFromGridFS(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return next();
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(req.path);
  } catch {
    return next();
  }

  const key = normalizeUploadKey(decodedPath);
  if (!key) {
    return next();
  }

  try {
    const bucket = await getBucket();
    const filesCol = mongoose.connection.db.collection(`${BUCKET_NAME}.files`);
    const fileDoc = await filesCol.findOne({ filename: key }, { sort: { uploadDate: -1 } });

    if (!fileDoc) {
      return next();
    }

    const contentType = (fileDoc.metadata && fileDoc.metadata.contentType) || getMimeType(key);
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=604800');
    if (typeof fileDoc.length === 'number') {
      res.setHeader('Content-Length', String(fileDoc.length));
    }

    if (req.method === 'HEAD') {
      return res.status(200).end();
    }

    const shouldCacheToDisk = typeof fileDoc.length === 'number' && fileDoc.length <= MAX_DISK_CACHE_BYTES;
    const chunks = shouldCacheToDisk ? [] : null;

    const downloadStream = bucket.openDownloadStream(fileDoc._id);

    downloadStream.on('data', (chunk) => {
      if (chunks) chunks.push(chunk);
    });

    downloadStream.on('error', (err) => {
      console.error(`GridFS download error for ${key}:`, err.message);
      if (!res.headersSent) {
        return next();
      }
      res.destroy(err);
    });

    downloadStream.on('end', () => {
      if (chunks) {
        const localPath = resolveLocalUploadPath(key);
        if (localPath) {
          const buffer = Buffer.concat(chunks);
          fs.promises
            .mkdir(path.dirname(localPath), { recursive: true })
            .then(() => fs.promises.writeFile(localPath, buffer))
            .catch(() => {});
        }
      }
    });

    res.on('close', () => {
      if (!res.writableEnded) {
        downloadStream.destroy();
      }
    });

    return downloadStream.pipe(res);
  } catch (err) {
    console.error(`GridFS lookup error for ${key}:`, err.message);
    return next();
  }
}

module.exports = {
  getUploadsRoot,
  normalizeUploadKey,
  saveMediaBuffer,
  deleteMediaByUrl,
  listMediaInFolder,
  serveMediaFromGridFS,
};
