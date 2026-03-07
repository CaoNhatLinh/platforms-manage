import fs from 'fs';
import path from 'path';

import multer from 'multer';
const FILE_CONSTANTS = {
  RANDOM_SUFFIX_MULTIPLIER: 1_000_000_000, // 1E9
  MAX_FILE_SIZE_MB: 500,
  BYTES_PER_KB: 1024,
  KB_PER_MB: 1024,
} as const;

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), 'uploads');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * FILE_CONSTANTS.RANDOM_SUFFIX_MULTIPLIER)}`;
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize:
      FILE_CONSTANTS.MAX_FILE_SIZE_MB * FILE_CONSTANTS.KB_PER_MB * FILE_CONSTANTS.BYTES_PER_KB, // 500MB Limit
  },
});
