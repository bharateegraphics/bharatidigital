# Bharatee Digital Service & Bharatee Graphix — Official Website

A fast, mobile-friendly, GitHub Pages-ready website bringing both businesses under one roof for **Nilamani Pujhari** in Junagarh, Kalahandi (Odisha).

- **Bharatee Digital Service:** Cyber Cafe, Custom Photo Frames, Online Job Forms, PAN/e-District Services, Color Printing, Lamination & Ticket Booking.
- **Bharatee Graphix:** Wedding, Pre-Wedding, Maternity & Birthday Photography and 4K Cinematic Videography.

---

## Owner & Shop Details

- **Owner:** Nilamani Pujhari
- **Address:** Near Bank of Baroda, Junagarh, Kalahandi (Odisha), Pin - 766014
- **Phone / WhatsApp:** +91 7978484716

---

## Key Features Included

- **Dual-Brand Split Hero:** Visitors immediately choose between **Bharatee Digital Service** (royal navy, azure blue, saffron orange & gold theme from the uploaded logo) and **Bharatee Graphix** (cinematic obsidian & white studio-strobe theme from the uploaded logos).
- **Searchable Digital Service Catalog:** Category filters (`Online Jobwork`, `Cyber & Print`, `PAN & Govt.`, `Photos & Frames`) with live search and 1-click WhatsApp inquiry links.
- **Interactive Custom Photo Frame Estimator:** Live frame border preview (`Classic Teak Wood`, `Gallery Matte Black`, `Brushed Royal Gold`, `Crystal Acrylic`), portrait sizes (`4×6"` to `16×24"`), finish selector, instant ₹ estimate, and WhatsApp order button.
- **Filterable Portfolio & Keyboard Lightbox:** Browse wedding, pre-wedding, maternity, birthday & cinematography work with full-screen previews and arrow/Esc navigation.
- **Shoot Packages Switcher:** Switch between Wedding Coverage, Pre-Wedding Shoots, and Maternity & Birthday packages — clicking a package automatically selects it in the booking form.
- **Dual-Mode Booking Form (No Backend Required):** Generates a formatted WhatsApp message and saves recent inquiries locally in the browser.
- **Live IST Open/Closed Badge, Copy Number, Google Maps Embed & Save Contact (`.vcf`) vCard Download.**

---

## How to Publish Free on GitHub Pages

1. **Create a GitHub account** (if you don't already have one) at https://github.com
2. Click **New Repository** and name it, for example: `bharatee-website` (set it to **Public**).
3. **Upload all files** inside this folder (`index.html`, `styles.css`, `script.js`, `data.js`, `.nojekyll`, and the `assets/` folder with its `logos/` and `images/` subfolders) directly to the root of the repository.
   - Or push via Git:
     ```bash
     git init
     git add .
     git commit -m "Launch Bharatee Digital Service & Bharatee Graphix website"
     git branch -M main
     git remote add origin https://github.com/<YOUR-USERNAME>/bharatee-website.git
     git push -u origin main
     ```
4. Go to your repository **Settings → Pages**.
5. Under **Build and deployment → Source**, choose **Deploy from a branch**.
6. Select Branch: **`main`** and Folder: **`/ (root)`**, then click **Save**.
7. Wait 1–2 minutes. Your live website URL will appear at:
   `https://<YOUR-USERNAME>.github.io/bharatee-website/`

---

## Built-In Admin Panel (`admin.html`)

Open **`admin.html`** (or click the subtle **Admin Panel** link in the footer) to visually manage everything with zero coding:
- **Default Access PIN:** `bharatee2026` *(changeable under **Publish & Security**; stored in your browser)*.
- **Manage:** Business Info, Digital Services & Prices, Frame Designs / Sizes / Finishes, Portfolio Photos (with automatic resizing & JPEG compression for monthly updates), and Wedding / Pre-Wedding / Maternity & Birthday Packages.
- **Preview Before Publishing:** Click **Preview Site** to inspect your draft changes live on `index.html?preview=1` without affecting public visitors.
- **Two Publishing Modes:**
  1. **One-Click GitHub Publish:** Enter your GitHub username, repo name, and a fine-grained Personal Access Token (`Contents: Read & Write` only for this repo) once inside **Publish & Security**. Click **Publish to GitHub** to upload new compressed photos and commit updated `data.js` straight to your live site.
  2. **Manual Download:** Click **Download data.js** (and download any new resized photos from the Portfolio tab) and upload them to your GitHub repo manually.

---

## Manual Editing (Optional)

You can also edit **`data.js`** directly on GitHub:
- **Phone / WhatsApp / Address / Hours:** Edit the `business` block at the top.
- **Digital Services:** Edit, add, or remove items inside `digitalServices`.
- **Photo Frame Prices:** Edit base prices or multipliers inside `frameBuilder`.
- **Portfolio Photos:** Replace image files in `assets/images/` or add new objects inside `portfolioItems`.
- **Shoot Packages:** Edit deliverables and starting prices inside `packages`.
