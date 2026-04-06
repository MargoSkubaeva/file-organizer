import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';

export default class Scanner extends EventEmitter {

  async scan(directory) {
    try {
      this.emit('scan-start', { directory });

      const files = await this.getFiles(directory);

      let totalSize = 0;
      const byType = new Map();
      const now = Date.now();

      const ageStats = {
        last7: 0,
        last30: 0,
        older90: 0
      };

      let largest = [];
      let oldestFile = null;

      let processed = 0;

      for (const file of files) {
        try {
          const stats = await fs.stat(file);
          const ext = path.extname(file) || '(other)';

          totalSize += stats.size;

          // 📊 групування по типу
          if (!byType.has(ext)) {
            byType.set(ext, { count: 0, size: 0 });
          }
          byType.get(ext).count++;
          byType.get(ext).size += stats.size;

          // 📅 вік файлів
          const days = (now - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);

          if (days <= 7) ageStats.last7++;
          if (days <= 30) ageStats.last30++;
          if (days > 90) ageStats.older90++;

          // 🏆 топ 3 найбільших
          largest.push({ file, size: stats.size });
          largest.sort((a, b) => b.size - a.size);
          largest = largest.slice(0, 3);

          // 🕰 найстаріший файл
          if (!oldestFile || stats.mtime < oldestFile.mtime) {
            oldestFile = {
              file,
              mtime: stats.mtime
            };
          }

          processed++;
          this.emit('file-found', { processed, total: files.length });

        } catch (err) {
          this.handleError(err, file);
        }
      }

      this.emit('scan-complete', {
        totalFiles: files.length,
        totalSize,
        byType,
        ageStats,
        largest,
        oldestFile
      });

    } catch (error) {
      this.handleError(error, directory);
    }
  }

  async getFiles(dir) {
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });

      const files = await Promise.all(entries.map(entry => {
        const fullPath = path.resolve(dir, entry.name);
        return entry.isDirectory()
          ? this.getFiles(fullPath)
          : fullPath;
      }));

      return files.flat();

    } catch (error) {
      this.handleError(error, dir);
      return [];
    }
  }

  handleError(error, target) {
    if (error.code === 'ENOENT') {
      console.error(`❌ Not found: ${target}`);
    } else if (error.code === 'EACCES') {
      console.error(`❌ No access: ${target}`);
    } else {
      console.error(`❌ Error (${target}): ${error.message}`);
    }
  }
}