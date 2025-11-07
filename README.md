# Attendance Tracking Application

A modern web application built with Next.js for tracking and visualizing attendance data.

## Features

- **Data Management**
  - Load and save attendance records via API endpoints
  - JSON-based data storage for easy maintenance
  - Secure data handling through server-side API routes

- **Interactive Visualization**
  - Dynamic attendance charts using modern visualization libraries
  - Real-time data updates
  - Responsive design for all device sizes

- **Modern Tech Stack**
  - Built with Next.js 14 and TypeScript
  - Server-side rendering for optimal performance
  - API routes for data handling

## Project Structure

```
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   │   ├── load/         # Endpoint for loading attendance data
│   │   └── save/         # Endpoint for saving attendance data
│   ├── components/        # React components
│   ├── context/          # React context providers
│   └── types/            # TypeScript type definitions
├── data/                  # Data storage
│   └── attendance.json    # Attendance records
├── public/                # Static assets
└── styles/               # Global styles
```

## Getting Started

1. Install dependencies:
   ```bash
   npm install
   ```

2. Run the development server:
   ```bash
   npm run dev
   ```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

## API Endpoints

- `GET /api/load` - Retrieve attendance data
- `POST /api/save` - Save new attendance records

## Data Structure

The application uses JSON files for data storage:
- `attendance.json` - Contains the main attendance records
- `audit_before.json` and `audit_after.json` - Audit logs for tracking changes