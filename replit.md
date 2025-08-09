# Image Converter Application

## Overview

This is a full-stack web application for converting JPG/JPEG images to WebP format with optional scaling and quality adjustments. The application provides a drag-and-drop interface for uploading images, configurable conversion settings, and batch processing capabilities. Users can preview converted images, download individual files, and track conversion progress through an intuitive interface.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript and Vite build system
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **State Management**: TanStack React Query for server state, React hooks for local state
- **Routing**: Wouter for lightweight client-side routing
- **File Handling**: react-dropzone for drag-and-drop file uploads

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **API Design**: RESTful API endpoints for file operations
- **File Processing**: Sharp library for image conversion and manipulation
- **Upload Handling**: Multer middleware for multipart form data processing
- **Storage Layer**: Abstracted storage interface with in-memory implementation (MemStorage)
- **Development**: Vite integration for hot module replacement in development

### Data Storage Solutions
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **Schema**: Single table design for tracking converted files with status, progress, and metadata
- **File System**: Local file storage for uploaded and converted images
- **Session Management**: PostgreSQL session store with connect-pg-simple

### Authentication and Authorization
- **Session-based**: Express sessions with PostgreSQL storage
- **File Access**: Server-side validation for file downloads and operations
- **CORS**: Configured for cross-origin requests with credentials

### External Dependencies
- **Database**: Neon Database (PostgreSQL) for production data storage
- **Image Processing**: Sharp for high-performance image conversion
- **UI Framework**: Radix UI for accessible component primitives
- **Build Tools**: Vite for fast development and optimized production builds
- **Development**: Replit-specific plugins for cloud development environment

The application follows a clean separation of concerns with shared TypeScript schemas between client and server, ensuring type safety across the full stack. The modular component architecture allows for easy extension and maintenance, while the abstracted storage layer provides flexibility for different deployment environments.