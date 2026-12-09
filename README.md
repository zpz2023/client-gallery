# ZPZ Photography: Client Gallery Template

A powerful client photo gallery built with Next.js, TypeScript and Tailwind CSS 3. Features multiple favorite lists, photo sets, activity tracking, and bulk downloads - **better than Pixieset** at a fraction of the cost. Requires Node 18.18 or newer.

🎉 **NEW:** Collections, multiple favorite lists, activity analytics, and bulk downloads! See [IMPROVEMENTS.md](IMPROVEMENTS.md) for details.

Open `/gallery/demo` to see it.

## ✨ Features

### Client Features
- 📸 **Photo Sets** - Organize events into collections (Ceremony, Reception, etc.)
- ❤️ **Multiple Favorite Lists** - Clients can create unlimited lists with selection limits
- 💾 **Bulk Download** - Download entire gallery, sets, or favorites as ZIP
- 📱 **Mobile Optimized** - Perfect experience on all devices
- 🔒 **Password Protection** - Secure gallery access
- ✍️ **Photo Notes** - Add comments to favorites for editing requests

### Photographer Features
- 📊 **Activity Dashboard** - Track views, downloads, and favorites
- 🎨 **Set Manager** - Visually organize photos into sub-galleries
- 📋 **Client Selections** - See and download client favorite lists
- 📈 **Analytics** - Unique visitors, most viewed photos, engagement metrics
- ⚡ **Fast Uploads** - Drag-and-drop with progress tracking
- 💼 **Self-Hosted** - You own your data, no monthly fees

[See full feature comparison with Pixieset →](IMPROVEMENTS.md)

## Quick Start

```bash
npm install
npm run dev      # http://localhost:3000/gallery/demo
npm run build    # production build
npm start        # serve the production build
```

## Change the title, date or brand

Edit `src/data/galleries.ts`:

```ts
slug: "demo",
brand: "ZPZ Photography",
title: "A Beautiful Celebration",
date: "September 20, 2026",
```

## Replace the sample photos

1. Export your edited JPEGs (about 2000 px on the long edge is a good size for the web).
2. Delete the sample `.svg` files in `public/gallery/demo/` and copy your JPEGs in.
   Use simple file names such as `01.jpg`, `02.jpg`, and `cover.jpg` for the cover.
3. Open `src/data/galleries.ts` and update the `cover` and `files` list to match:

```ts
cover: { file: "cover.jpg", alt: "Bride and groom at sunset" },
files: [
  { file: "01.jpg", width: 2000, height: 1333, alt: "First dance" },
  { file: "02.jpg", width: 1333, height: 2000, alt: "Bouquet on a chair" },
],
```

- `width` and `height` are the real pixel size of each file. They let the grid reserve the right space
  so nothing jumps while images load. You can see them in Finder (Get Info) or Windows (Properties > Details).
- `alt` is a short description for screen readers.
- The download button saves the file under its own name, so name files the way you want clients to receive them.
- The order of the list is the order in the gallery.

## Add another gallery

Copy the `buildGallery({ ... })` block in `src/data/galleries.ts`, give it a new `slug` (for example `"smith-wedding"`),
and put its photos in `public/gallery/smith-wedding/`. It will be available at `/gallery/smith-wedding`.

## Upload page and passwords

### 1. Set your admin password

Copy `.env.example` to `.env.local` and choose a password:

```
ADMIN_PASSWORD=choose-a-long-password
```

Restart the server after changing it. Without this the upload page stays locked.

### 2. Upload photos

Go to `/admin`, log in, then:

1. Pick **New gallery**, add a title, an event date and (optionally) a gallery password, and click **Create gallery**.
2. Drag photos onto the drop area, or click it to choose files. Each file shows its own progress.
3. Click **View gallery** or **Copy link** to share it with your client.

You can change or remove a gallery's password at any time under **Gallery password** on the same page.
Changing it signs out anyone who had already entered the old one.

- Accepted files are JPEG, PNG and WebP, up to 40 MB each. Photos are shown in file-name order,
  so `01.jpg`, `02.jpg` and so on keep your order. The first photo becomes the cover.
- Photos are stored as uploaded, not resized, so export web-sized JPEGs (about 2000 px on the long edge) first.
- Uploaded photos are saved in the `storage/` folder next to the project. **Back that folder up**; it is your gallery data.
  Use `STORAGE_DIR` in `.env.local` to keep it somewhere else.
- Gallery passwords protect the page and the photo files themselves, because uploaded photos are served through a
  password check rather than from `public/`.

### Hosting notes

- Uploads are written to disk, so this needs a host with a normal, persistent file system (your own computer,
  a VPS, or a Node host with a persistent disk). Serverless hosts such as Vercel can't keep uploaded files.
- Use HTTPS when it's online, so passwords aren't sent in the clear.
- The sample `demo` gallery lives in `src/data/galleries.ts` and its files are in `public/`, so it has no password.
  Only galleries made on the upload page can be password protected.
- `/admin` isn't linked from anywhere. Bookmark it.

## Favorites

Favorites are saved in the visitor's own browser (localStorage), separately for each gallery.
They are not shared with you or between devices.
To clear them while testing, run `localStorage.clear()` in the browser console.

## Project layout

```
public/gallery/demo/        photos (sample SVGs for now)
src/data/galleries.ts       gallery title, date and photo list
src/app/gallery/[slug]/     the gallery page
src/components/             GalleryView, PhotoGrid, Lightbox, FavoriteButton
src/lib/useFavorites.ts     localStorage favorites
src/lib/auth.ts, store.ts   passwords, logins and file storage
src/app/admin/              upload page
src/app/api/                upload, login and photo routes
storage/                    uploaded galleries (created automatically)
```

Fonts (Cormorant Garamond and DM Sans) are installed from npm, so nothing loads from an external site.
# client-gallery
# brandbatch
