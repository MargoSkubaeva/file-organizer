import { EventEmitter } from 'events';
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import fsPromises from 'fs/promises';

export default class DuplicateFinder extends EventEmitter {

  async find(directory) {
    const files = await this.getFiles(directory);
    const map = new Map();

    for (const file of files) {
      const hash = await this.hashFile(file);

      if (!map.has(hash)) {
        map.set(hash, []);
      }

      map.get(hash).push(file);
    }

    const duplicates = [...map.entries()]
      .filter(([_, files]) => files.length > 1);

    this.emit('duplicates-found', duplicates);
  }

  hashFile(filePath) {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);

      stream.on('data', chunk => hash.update(chunk));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  async getFiles(dir) {
    let results = [];
    const list = await fsPromises.readdir(dir);

    for (const file of list) {
      const full = path.join(dir, file);
      const stat = await fsPromises.stat(full);

      if (stat.isDirectory()) {
        results = results.concat(await this.getFiles(full));
      } else {
        results.push(full);
      }
    }

    return results;
  }
}