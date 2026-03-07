
import fs from 'fs';
import path from 'path';
const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const MINUTES_PER_HOUR = 60;
const DEFAULT_MAX_AGE_MS = MINUTES_PER_HOUR * SECONDS_PER_MINUTE * MS_PER_SECOND; // 1 hour
export const cleanupTempFiles = (
  files: { path: string }[] | string[] | string | undefined
): void => {
  if (files === undefined || files === null) {
    return;
  }

  const filePaths: string[] = [];

  if (typeof files === 'string') {
    filePaths.push(files);
  } else if (Array.isArray(files)) {
    files.forEach((file) => {
      if (typeof file === 'string') {
        filePaths.push(file);
      } else if (
        file !== null &&
        typeof file === 'object' &&
        'path' in file &&
        typeof file.path === 'string'
      ) {
        filePaths.push(file.path);
      }
    });
  }

  filePaths.forEach((filePath) => {
    try {
      if (fs.existsSync(filePath)) {
        fs.unlink(filePath, () => {
        });
      }
    } catch (error) {
    }
  });
};
export const cleanupOldTempFiles = (maxAgeMs: number = DEFAULT_MAX_AGE_MS): void => {
  const tempDir = path.join(__dirname, '../uploads/temp');

  if (!fs.existsSync(tempDir)) {
    return;
  }

  try {
    const files = fs.readdirSync(tempDir);
    const now = Date.now();

    files.forEach((file) => {
      const filePath = path.join(tempDir, file);
      try {
        const stats = fs.statSync(filePath);
        if (now - stats.mtimeMs > maxAgeMs) {
          fs.unlink(filePath, (err) => {
            if (err === null || err === undefined) {
            }
          });
        }
      } catch (err) {
      }
    });
  } catch (error) {
  }
};
