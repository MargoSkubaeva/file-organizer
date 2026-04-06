import { EventEmitter } from 'events';
import fs from 'fs/promises';
import path from 'path';

export default class Cleanup extends EventEmitter {

  async clean(dir, days, confirm) {
    try {
      console.log(`🧹 Cleanup: ${dir}`);
      console.log(`Looking for files older than ${days} days...\n`);

      const files = await this.getFiles(dir);
      const now = Date.now();

      const toDelete = [];

      for (const file of files) {
        try {
          const stats = await fs.stat(file);
          const age = (now - stats.mtime.getTime()) / (1000 * 60 * 60 * 24);

          if (age > days) {
            toDelete.push({
              path: file,
              size: stats.size,
              mtime: stats.mtime,
              daysOld: Math.floor(age)
            });

            this.emit('file-found', file);
          }

        } catch (err) {
          this.handleError(err, file);
        }
      }

      if (toDelete.length === 0) {
        console.log('✅ No old files found');
        return;
      }

      let totalSize = 0;

      console.log(`Found ${toDelete.length} files to delete:\n`);
      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

      toDelete.forEach(file => {
        totalSize += file.size;

        console.log(path.basename(file.path));
        console.log(`  Size: ${this.formatSize(file.size)}`);
        console.log(`  Modified: ${file.daysOld} days ago (${file.mtime.toISOString().split('T')[0]})\n`);
      });

      console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

      console.log(`Total: ${toDelete.length} files (${this.formatSize(totalSize)})\n`);

      // 🔹 DRY RUN
      if (!confirm) {
        console.log('⚠️  DRY RUN MODE: No files were deleted.');
        console.log('Run with --confirm to delete files.');
        return;
      }

      // 🔥 DELETE
      console.log(`⚠️  DELETING ${toDelete.length} files (${this.formatSize(totalSize)})`);
      console.log('This action cannot be undone!\n');

      let deleted = 0;

      for (const file of toDelete) {
        try {
          await fs.unlink(file.path);
          deleted++;

          process.stdout.write(`\rDeleting... ${deleted}/${toDelete.length}`);
          this.emit('file-deleted', file.path);

        } catch (err) {
          this.handleError(err, file.path);
        }
      }

      console.log('\n\n✅ Cleanup complete!');
      console.log(`Deleted: ${deleted} files (${this.formatSize(totalSize)} freed)`);

      this.emit('cleanup-complete');

    } catch (error) {
      this.handleError(error, dir);
    }
  }

  async getFiles(dir) {
    const entries = await fs.readdir(dir, { withFileTypes: true });

    const files = await Promise.all(entries.map(entry => {
      const res = path.resolve(dir, entry.name);
      return entry.isDirectory()
        ? this.getFiles(res)
        : res;
    }));

    return files.flat();
  }

  formatSize(bytes) {
    if (bytes < 1024 * 1024) {
      return `${(bytes / 1024).toFixed(1)} KB`;
    } else if (bytes < 1024 * 1024 * 1024) {
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    } else {
      return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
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