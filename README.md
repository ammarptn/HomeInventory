# Home Inventory Management System

A complete web application for managing your home inventory with search functionality and mobile-responsive design.

## 🏠 Overview

This system helps you track personal belongings and their storage locations throughout your home. Never lose track of where you stored something again!

## ✨ Features

- **Item Management**: Add, edit, delete, and view items with photos
- **Smart Search**: Find items quickly by name with real-time search
- **Location Tracking**: Organize items by rooms, containers, and specific locations
- **Category Organization**: Group items by categories (Electronics, Clothing, etc.)
- **Mobile Responsive**: Fully optimized for mobile devices
- **Photo Support**: Add photos to items via URL
- **Value Tracking**: Track item values and purchase dates

## 🚀 Getting Started

### Prerequisites

- Node.js (v14 or higher)
- npm (comes with Node.js)

### Installation & Setup

1. **Clone or navigate to the project directory**
   ```bash
   cd HomeInventory
   ```

2. **Start the Backend Server**
   ```bash
   cd backend
   npm install  # (if not already installed)
   npm run dev
   ```
   The backend will start on `http://localhost:3001`

3. **Start the Frontend (in a new terminal)**
   ```bash
   cd frontend
   npm install  # (if not already installed)
   npm start
   ```
   The frontend will start on `http://localhost:3000`

4. **Open your browser**
   Visit `http://localhost:3000` to use the application

## 📱 Usage

### Adding Items
1. Click "Add Item" in the header
2. Fill in item details (name and location are required)
3. Optionally add category, value, purchase date, and photo URL
4. Click "Add Item" to save

### Searching Items
- Use the search bar in the header to find items by name
- Results update in real-time as you type
- Clear search to view all items

### Managing Locations
1. Go to "Locations" in the header
2. Click "Add Location" to create new storage locations
3. Set up hierarchical locations (e.g., Room > Container > Shelf)

### Filtering Items
- Use the filter panel on the main page
- Filter by category and/or location
- Combine filters for precise results

## 🗂️ Project Structure

```
HomeInventory/
├── backend/                 # Node.js/Express API server
│   ├── src/
│   │   ├── routes/         # API endpoints
│   │   ├── database/       # Database setup and schema
│   │   └── models/         # Data models
│   ├── uploads/            # File storage
│   ├── database.sqlite     # SQLite database
│   └── app.js             # Main server file
├── frontend/               # React application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── api/           # API service layer
│   │   └── App.js         # Main App component
│   └── public/            # Static files
└── docs/                  # Documentation
```

## 🔧 API Endpoints

### Items
- `GET /api/items` - Get all items (supports search and filters)
- `GET /api/items/:id` - Get specific item
- `POST /api/items` - Create new item
- `PUT /api/items/:id` - Update item
- `DELETE /api/items/:id` - Delete item

### Locations
- `GET /api/locations` - Get all locations
- `POST /api/locations` - Create new location
- `PUT /api/locations/:id` - Update location
- `DELETE /api/locations/:id` - Delete location

### Categories
- `GET /api/categories` - Get all categories
- `POST /api/categories` - Create new category
- `PUT /api/categories/:id` - Update category
- `DELETE /api/categories/:id` - Delete category

## 📱 Mobile Features

- Touch-friendly buttons (44px minimum)
- Responsive grid layouts
- Mobile-first design approach
- Optimized navigation for small screens
- Swipe-friendly item cards

## 🎨 Technologies Used

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **SQLite** - Database (better-sqlite3)
- **CORS** - Cross-origin requests
- **Multer** - File uploads

### Frontend
- **React** - UI framework (JavaScript, no TypeScript)
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **CSS3** - Responsive styling

## 📊 Database Schema

### Items Table
- id, name, description, category_id, location_id
- value, purchase_date, photo_url
- created_at, updated_at

### Locations Table
- id, name, type, parent_location_id
- description, created_at, updated_at

### Categories Table
- id, name, description, created_at

## 🔍 Search & Performance

- **Real-time search** as you type
- **Database indexes** on name, location, and category
- **Optimized queries** with pagination support
- **Sub-second search results**

## 📝 Development Notes

### Sample Data
The system comes pre-seeded with:
- 9 default categories (Electronics, Clothing, Kitchen, etc.)
- 5 default locations (Living Room, Bedroom, Kitchen, Garage, Basement)

### Adding Photos
Currently supports photos via URL. For local file upload, additional backend configuration would be needed.

### Future Enhancements
- Barcode scanning
- Photo upload to server
- Mobile app (PWA)
- Backup/restore functionality
- Multi-user support

## 🐛 Troubleshooting

**Port Conflicts**: If port 3001 is in use, change it in `backend/app.js`

**Database Issues**: Delete `backend/database.sqlite` to reset the database

**Frontend Issues**: Clear browser cache and restart development server

## 🤝 Contributing

1. Follow the existing code style
2. Test thoroughly on mobile devices
3. Update documentation for new features
4. Ensure responsive design principles

## 📄 License

This project is for personal use. Feel free to modify and adapt for your needs.

---

**Happy organizing! 🏠📦**