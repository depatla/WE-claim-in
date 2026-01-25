# We-Claim: Insurance Management System

A comprehensive role-based insurance management platform built with Next.js, TypeScript, Prisma, and Material-UI.

## Project Overview

We-Claim is a full-stack web application designed to manage insurance policies, customer information, and nominee records with hierarchical role-based access control. The system supports three user roles with distinct permissions and visibility levels.

## System Architecture

### Technology Stack

- **Frontend**: Next.js 16 with TypeScript & React
- **UI Framework**: Material-UI (MUI) v5
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: JWT-based session management
- **State Management**: React Hooks (useState, useCallback)

### Key Features

#### 1. Role-Based Access Control (RBAC)

The application implements a three-tier hierarchical role system:

**SUPER_ADMIN**
- Complete visibility across all users and data
- Can create and manage ADMIN users
- Can view all insurances, customers, and group members
- Access to system-wide analytics and reports
- Can delete any user or policy

**ADMIN**
- Manages agents and customer data created by their organization
- Can create and manage AGENT users
- Can view users created directly or by agents they manage
- Can modify and delete users within their hierarchy
- Access to hierarchical analytics

**AGENT**
- Limited to customers they personally created
- Can manage customer information and policies
- Cannot view other agents' customers
- Read-only access to their own portfolio
- Cannot create new agents or admins

#### 2. Insurance Management

**Single Insurance**
- Individual insurance policies with nominee support
- Category: SINGLE
- One primary policyholder
- Support for multiple nominees with relationship tracking

**Group Insurance**
- Group-based insurance policies with member management
- Category: GROUP
- Support for multiple group members
- Each member has:
  - Name and mobile contact
  - Predefined relationship (Spouse, Son, Daughter, Parent, Sibling, Child, Friend, Relative, Other)
  - Individual nominee assignments
  - Cascade delete protection

#### 3. Dashboard Overview

- Real-time statistics display
- Role-specific data visualization
- Recent users and insurances tables
- Active/expired insurance tracking
- Quick navigation to detailed records

## Project Structure

```
We-Claim/
├── app/
│   ├── dashboard/
│   │   ├── api/
│   │   │   ├── overview/           # Dashboard statistics endpoints
│   │   │   ├── users/              # User management CRUD
│   │   │   ├── system-users/       # System user (ADMIN/AGENT) management
│   │   │   └── [userId]/
│   │   │       └── insurances/     # Insurance & group member endpoints
│   │   ├── overview/               # Dashboard page
│   │   ├── users/                  # User management pages
│   │   ├── system-users/           # System user pages
│   │   └── components/             # Reusable components
│   ├── api/auth/                   # Authentication routes (login/logout)
│   ├── layout.tsx                  # Root layout
│   ├── page.tsx                    # Landing page
│   └── globals.css
├── lib/
│   ├── prisma.ts                   # Prisma client singleton
│   ├── theme.ts                    # MUI theme configuration
│   └── permissions.ts              # Permission checking utilities
├── prisma/
│   └── schema.prisma               # Database schema
├── middleware.ts                   # Next.js middleware for auth
└── package.json
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/me` - Current user info

### Dashboard
- `GET /dashboard/api/overview/stats` - Get dashboard statistics
- `GET /dashboard/api/overview/recent-users` - Fetch recent users
- `GET /dashboard/api/overview/recent-insurances` - Fetch recent insurances

### User Management
- `GET /dashboard/api/users` - List accessible users (role-filtered)
- `POST /dashboard/api/users` - Create new user
- `GET /dashboard/api/users/[id]/insurances` - Get user's insurances
- `POST /dashboard/api/users/[id]/insurances` - Create insurance
- `PUT /dashboard/api/users/[id]/insurances/[insuranceId]` - Update insurance
- `DELETE /dashboard/api/users/[id]/insurances/[insuranceId]` - Delete insurance

### Insurance Group Members
- `GET /dashboard/api/users/[id]/insurances/[insuranceId]/group-members` - List members
- `POST /dashboard/api/users/[id]/insurances/[insuranceId]/group-members` - Add member
- `PUT /dashboard/api/users/[id]/insurances/[insuranceId]/group-members/[memberId]` - Update member
- `DELETE /dashboard/api/users/[id]/insurances/[insuranceId]/group-members/[memberId]` - Remove member

### System User Management
- `GET /dashboard/api/system-users` - List agents/admins (role-filtered)
- `POST /dashboard/api/system-users` - Create agent/admin

## Database Schema Highlights

### SystemUser (Roles: SUPER_ADMIN, ADMIN, AGENT)
- Hierarchical relationship via `createdById`
- SUPER_ADMIN creates ADMINs
- ADMINs create AGENTs
- Each user tracks creation relationship for permission checks

### User (Customer Records)
- Created by a SystemUser (`createdById`)
- Tracks proof type (AADHAR, PAN)
- Linked to multiple insurances

### Insurance
- Single or Group type (via InsuranceCategory)
- Tracks policy dates and amounts
- Has nominees and group members

### InsuranceGroupMember
- Members of GROUP insurances
- Relationship tracking (Spouse, Child, etc.)
- Cascade delete with nominees

## Permission Checking Flow

```
1. Authentication: Extract JWT token from cookies
2. Authorization: Identify user role (SUPER_ADMIN, ADMIN, AGENT)
3. Access Control:
   - SUPER_ADMIN: Bypass all checks
   - ADMIN: Check if target user created by self or by their agents
   - AGENT: Check if target user created by self
4. Return data or 403 Forbidden response
```

## Getting Started

### Prerequisites
- Node.js 18+ 
- PostgreSQL database
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Setup environment variables
# Create .env.local with:
DATABASE_URL="postgresql://user:password@localhost:5432/weclaim"
JWT_SECRET="your-secret-key"
NEXT_PUBLIC_API_URL="http://localhost:3000"

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Start development server
npm run dev
```

The application will be available at [http://localhost:3000](http://localhost:3000)

### Development

```bash
# Start development server with hot reload
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linting
npm run lint

# Generate Prisma client
npx prisma generate
```

## Key Implementation Details

### Permission Utility Functions

Located in `lib/permissions.ts`:
- `getAccessibleUserIds()` - Returns user IDs visible to current role
- `canAccessUser()` - Checks single-user access
- `canAccessUsers()` - Checks multi-user access

### API Route Protection

All protected routes:
1. Extract auth token from cookies
2. Verify JWT signature
3. Check permission against requested resource
4. Return 401 for unauthenticated, 403 for unauthorized

### Cascade Deletes

Insurance deletion automatically:
1. Deletes associated nominees
2. Deletes group members and their nominees
3. Deletes insurance category records

## Testing the System

### Test with Different Roles

**SUPER_ADMIN Test**
- Login with SUPER_ADMIN account
- Navigate to Overview - see all statistics
- View all users and insurances
- Can manage all ADMINs and system configuration

**ADMIN Test**
- Login with ADMIN account
- See only created agents in system-users page
- See only users created by self or agents
- Cannot see other admins' data

**AGENT Test**
- Login as AGENT
- Cannot access system-users page (403 Forbidden)
- Can only view/manage own customers
- Limited to personal portfolio

## Recent Changes & Features Implemented

### Phase 1: Insurance Category & Group Members (Completed)
- ✅ Added SINGLE/GROUP insurance type support
- ✅ Implemented group member CRUD operations with API routes
- ✅ Created add/edit/delete dialogs for group members
- ✅ Changed relation field from text input to dropdown with predefined options
- ✅ Cascade delete protection for group members and nominees

### Phase 2: Role-Based Access Control (Completed)
- ✅ Implemented hierarchical user model (SUPER_ADMIN → ADMIN → AGENT)
- ✅ Created permission checking utility functions
- ✅ Protected all API routes with role-based authorization
- ✅ Added permission checks to:
  - Users API (GET, POST, PUT, DELETE)
  - Insurances API (GET, POST)
  - System Users API (GET, POST)
  - Group Members API (GET, POST, PUT, DELETE)

### Phase 3: Dashboard Overview (Completed)
- ✅ Created role-specific overview page with statistics
- ✅ Implemented real-time stat calculations based on user role
- ✅ Added recent users and insurances tables
- ✅ Created API endpoints for stats, recent-users, and recent-insurances
- ✅ Built responsive layout with gradient stat cards

## Files Modified/Created

### New Files
- `app/dashboard/overview/page.tsx` - Dashboard overview page
- `app/dashboard/api/overview/stats/route.ts` - Statistics API
- `app/dashboard/api/overview/recent-users/route.ts` - Recent users API
- `app/dashboard/api/overview/recent-insurances/route.ts` - Recent insurances API

### Updated Files
- `app/dashboard/api/users/route.ts` - Added RBAC to user list and creation
- `app/dashboard/api/users/[id]/route.ts` - Added permission checks to PUT/DELETE
- `app/dashboard/api/users/[id]/insurances/route.ts` - Added permission checks to GET/POST
- `app/dashboard/api/system-users/route.ts` - Added role-based filtering to GET

## Future Enhancements

- Advanced filtering and search
- Bulk operations for agents
- Email notifications for policy expiry
- PDF export for insurances
- Audit logging for all changes
- Analytics dashboard with charts
- Mobile-responsive improvements
- Batch nominee management
- Policy renewal reminders
- Insurance claim tracking

## Support

For issues or questions, please create an issue in the repository.

## License

This project is licensed under the MIT License.
