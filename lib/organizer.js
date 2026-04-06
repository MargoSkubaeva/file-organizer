import { EventEmitter } from 'events';
import fs from 'fs/promises';
import fsSync from 'fs';
import path from 'path';
import { pipeline } from 'stream/promises';

const categories = {
  Documents: ['.pdf', '.docx', '.doc', '.txt', '.md', '.xlsx', '.pptx'],
  Images: ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.webp'],
  Archives: ['.zip', '.rar', '.tar', '.gz', '.7z'],
  Code: ['.js', '.py', '.java', '.cpp', '.html', '.css', '.json'],
  Videos: ['.mp4', '.avi', '.mkv', '.mov', '.webm'],
  Other: []
};

export default class Organizer extends EventEmitter {

  getCategory(ext) {
    for (const [category, exts] of Object.entries(categories)) {
      if (exts.includes(ext.toLowerCase())) return category;
    }
    return 'Other';
  }

  async organize(source, target) {
    try {
      console.log(`📦 Organizing: ${source}`);
      console.log(`Target: ${target}\n`);

      const files = await this.getFiles(source);

      this.emit('organize-start', { source, target, total: files.length });

      // створення папок
      console.log('Creating folders...');
      for (const category of Object.keys(categories)) {
        const dir = path.join(target, category);
        await fs.mkdir(dir, { recursive: true });
        console.log(`  ✓ ${category}/`);
      }

      let processed = 0;
      let totalSize = 0;
      const stats = {};

      for (const category of Object.keys(categories)) {
        stats[category] = 0;
      }

      console.log('\nCopying files...\n');

      for (const file of files) {
        try {
          this.emit('copy-start', file);

          const fileStats = await fs.stat(file);
          const ext = path.extname(file);
          const category = this.getCategory(ext);

          const destDir = path.join(target, category);

          let destPath = path.join(destDir, path.basename(file));
          destPath = await this.getUniqueName(destPath);

          // streams для великих файлів
          if (fileStats.size >= 10 * 1024 * 1024) {
            await pipeline(
              fsSync.createReadStream(file),
              fsSync.createWriteStream(destPath)
            );
          } else {
            await fs.copyFile(file, destPath);
          }

          processed++;
          totalSize += fileStats.size;
          stats[category]++;

          this.emit('copy-complete', destPath);

          process.stdout.write(`\rProgress: ${processed}/${files.length}`);

        } catch (err) {
          this.emit('copy-error', file);
          this.handleError(err, file);
        }
      }

      console.log('\n\n✅ Organization complete!\n');

      console.log('Summary:');
      for (const [cat, count] of Object.entries(stats)) {
        console.log(`  ${cat}: ${count} files → ${path.join(target, cat)}`);
      }

      console.log(`\nTotal copied: ${processed} files`);
      console.log(`Total size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);

      this.emit('organize-complete', {
        totalFiles: processed,
        totalSize,
        stats
      });

    } catch (error) {
      this.emit('organize-error', source);
      this.handleError(error, source);
    }
  }

  async getUniqueName(filePath) {
    let counter = 1;
    let newPath = filePath;

    while (true) {
      try {
        await fs.access(newPath);
        const ext = path.extname(filePath);
        const name = path.basename(filePath, ext);
        const dir = path.dirname(filePath);

        newPath = path.join(dir, `${name}(${counter})${ext}`);
        counter++;
      } catch {
        return newPath;
      }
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