# 📂 File Organizer CLI

A Node.js CLI tool for scanning directories, finding duplicates, organizing files, and cleaning up old data.

---

## 🚀 Features

* 🔍 **Scan** directories and get detailed statistics
* ♻️ **Find duplicates** using SHA-256 hashing
* 📦 **Organize files** by categories (Documents, Images, etc.)
* 🧹 **Cleanup** old files with safe dry-run mode
* ⚡ Uses **streams** for large files
* 🎯 Built with **EventEmitter architecture**

---

## 📦 Installation

```bash
git clone https://github.com/MargoSkubaeva/file-organizer.git
cd file-organizer
npm install
```

---

## ▶️ Usage

### 🔍 Scan directory

```bash
npm run scan -- ./test-folder
```

Shows:

* total files
* total size
* file types
* file age stats
* largest files

---

### ♻️ Find duplicates

```bash
npm run duplicates -- ./test-folder
```

* groups identical files
* shows wasted disk space

---

### 📦 Organize files

```bash
npm run organize -- ./test-folder --output ./organized
```

Files will be sorted into:

```
organized/
├── Documents/
├── Images/
├── Videos/
├── Archives/
├── Code/
└── Other/
```

✔ Automatically renames duplicates:

```
file.pdf → file(1).pdf
```

✔ Uses streams for large files (>10MB)

---

### 🧹 Cleanup old files

```bash
npm run cleanup -- ./test-folder --older-than 90
```

👉 Dry run (safe)

To actually delete:

```bash
npm run cleanup -- ./test-folder --older-than 90 --confirm
```

---

## 🧠 Architecture

* **Scanner** → analyzes files
* **DuplicateFinder** → hashes files
* **Organizer** → sorts files
* **Cleanup** → removes old files

All modules use **EventEmitter** for better structure.

---

## ⚠️ Error Handling

* Handles missing directories (`ENOENT`)
* Handles permission errors (`EACCES`)
* Safe cleanup with confirmation flag

---

## 📊 Example

```bash
npm run scan -- ./test-folder
npm run organize -- ./test-folder --output ./organized
npm run cleanup -- ./test-folder --older-than 30
```

---

## 🛠 Tech Stack

* Node.js
* fs/promises
* streams (pipeline)
* crypto (SHA-256)
* EventEmitter

---

## 📌 Author

Skubaeva Margarita
