import Scanner from './lib/scanner.js';
import DuplicateFinder from './lib/duplicates.js';
import Organizer from './lib/organizer.js';
import Cleanup from './lib/cleanup.js';

const args = process.argv.slice(2);
const command = args[0];

function formatSize(bytes) {
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  } else if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  } else {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
}

async function main() {
  try {
    // ================= SCAN =================
    if (command === 'scan') {
      const dir = args[1];
      const scanner = new Scanner();

      scanner.on('scan-start', ({ directory }) => {
        console.log(`📂 Scanning: ${directory}`);
      });

      scanner.on('file-found', ({ processed, total }) => {
        process.stdout.write(`\rProcessing... ${processed}/${total}`);
      });

      scanner.on('scan-complete', (data) => {
        console.log('\n\n📊 Scan Results:');
        console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

        console.log(`Total files: ${data.totalFiles}`);
        console.log(`Total size: ${formatSize(data.totalSize)}\n`);

        console.log('By File Type:');
        for (const [ext, info] of data.byType.entries()) {
          console.log(
            `${ext.padEnd(8)} ${info.count} files   ${formatSize(info.size)}`
          );
        }

        console.log('\nFile Age:');
        console.log(`Last 7 days: ${data.ageStats.last7}`);
        console.log(`Last 30 days: ${data.ageStats.last30}`);
        console.log(`Older than 90: ${data.ageStats.older90}`);

        console.log('\nLargest files:');
        data.largest.forEach((f, i) => {
          console.log(
            `${i + 1}. ${f.file} (${formatSize(f.size)})`
          );
        });

        console.log('\nOldest file:');
        console.log(
          `${data.oldestFile.file} (modified ${data.oldestFile.mtime})`
        );
      });

      await scanner.scan(dir);
    }

    // ================= DUPLICATES =================
    else if (command === 'duplicates') {
      const dir = args[1];
      const finder = new DuplicateFinder();

      finder.on('duplicates-found', (groups) => {
        console.log(`\nFound ${groups.length} duplicate groups\n`);

        let totalWasted = 0;

        groups.forEach(([hash, files], index) => {
          console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
          console.log(`Group ${index + 1} (${files.length} copies):`);
          console.log(`SHA-256: ${hash.slice(0, 12)}...\n`);

          files.forEach(f => console.log(`📄 ${f}`));

          const size = 1; 
          const wasted = size * (files.length - 1);
          totalWasted += wasted;

          console.log(`\nWasted space: ${wasted}`);
        });

        console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
        console.log(`💾 Total wasted space: ${totalWasted}`);
      });

      await finder.find(dir);
    }

    // ================= ORGANIZE =================
    else if (command === 'organize') {
      const source = args[1];
      const outputIndex = args.indexOf('--output');
      const target = args[outputIndex + 1];

      const organizer = new Organizer();
      await organizer.organize(source, target);
    }

    // ================= CLEANUP =================
    else if (command === 'cleanup') {
      const dir = args[1];
      const days = parseInt(args[args.indexOf('--older-than') + 1]);
      const confirm = args.includes('--confirm');

      const cleanup = new Cleanup();
      await cleanup.clean(dir, days, confirm);
    }

    else {
      console.log('❗ Unknown command');
    }

  } catch (error) {
    if (error.code === 'ENOENT') {
      console.error('❌ Directory not found');
    } else if (error.code === 'EACCES') {
      console.error('❌ Permission denied');
    } else {
      console.error('❌ Error:', error.message);
    }
    process.exit(1);
  }
}

main();