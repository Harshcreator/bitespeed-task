## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Set up your .env file with Supabase credentials
cp .env.example .env
# Edit .env with your Supabase URL and API key

# 3. Run database schema (in Supabase SQL Editor)
# Copy and run the contents of schema.sql

# 4. Start development server
npm run dev

# 5. Test the API
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","phoneNumber":"123456"}'
```

## 🛠 Tech Stack

- **Runtime**: Node.js (v16+)
- **Language**: TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL (via Supabase)
- **ORM/Client**: Supabase JS Client

## Installation & Setup

### 1. Install Dependencies

```bash
npm install
```

**Note for Windows users:** If `npm run dev` fails with "ts-node not found" or "tsx not found", run:
```powershell
$env:NODE_ENV="development"
npm install
```
This ensures devDependencies are installed.

### 2. Set Up Supabase Database

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Once your project is ready, go to the SQL Editor
3. Copy the contents of `schema.sql` and run it in the SQL Editor
4. This will create the `Contact` table with proper indexes and constraints

### 3. Configure Environment Variables

1. Copy the example environment file:
```bash
cp .env.example .env
```

2. Fill in your Supabase credentials in `.env`:
```env
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
PORT=3000
```

### 4. Run the Application

**Development mode**:
```bash
npm run dev
```

**Production mode**:
```bash
npm run build
npm start
```

The server will start on `http://localhost:3000`

## API Endpoints

### POST /identify

Identifies and reconciles customer contact information.

**Request Body:**
```json
{
  "email": "string (optional)",
  "phoneNumber": "string (optional)"
}
```

**Note**: At least one of `email` or `phoneNumber` must be provided.

**Response:**
```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["email1@example.com", "email2@example.com"],
    "phoneNumbers": ["123456", "789012"],
    "secondaryContactIds": [2, 3]
  }
}
```

**Error Response (400):**
```json
{
  "error": "Email or phone number is required"
}
```

### GET /

Health check endpoint that returns service information.

## Testing the API

### Using curl (bash/Linux/Mac/WSL):

```bash
# Test with email and phone
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"lorraine@hillvalley.edu","phoneNumber":"123456"}'

# Test with only email
curl -X POST http://localhost:3000/identify \
  -H "Content-Type: application/json" \
  -d '{"email":"lorraine@hillvalley.edu"}'
```

### Using PowerShell (Windows):

```powershell
# Test with email and phone
Invoke-WebRequest -Uri "http://localhost:3000/identify" -Method POST `
  -Headers @{"Content-Type"="application/json"} `
  -Body '{"email":"lorraine@hillvalley.edu","phoneNumber":"123456"}' | `
  Select-Object -ExpandProperty Content
```

### Using Postman:

1. Set method to `POST`
2. Set URL to `http://localhost:3000/identify`
3. Set header: `Content-Type: application/json`
4. Set body (raw JSON):
```json
{
  "email": "lorraine@hillvalley.edu",
  "phoneNumber": "123456"
}
```

## How It Works

The service implements intelligent contact linking with the following logic:

### 1. New Contact
If no existing contact matches the provided email or phone number, a new **primary** contact is created.

### 2. Existing Contact Found
When a match is found by email or phone:
- The system retrieves all linked contacts
- Identifies the oldest primary contact
- If new information is provided (new email or new phone), creates a **secondary** contact linked to the primary

### 3. Merging Primary Contacts
If the request matches two separate primary contacts (e.g., one by email, another by phone):
- The **oldest** primary contact remains as primary
- The newer primary is converted to **secondary**
- All associated secondary contacts are re-linked to the oldest primary
- This consolidates the entire contact tree under one primary

### Database Schema

The `Contact` table has the following structure:

```sql
Contact {
  id: integer (Primary Key)
  phoneNumber: string (nullable)
  email: string (nullable)
  linkedId: integer (Foreign Key to Contact.id, nullable)
  linkPrecedence: 'primary' | 'secondary'
  createdAt: timestamp
  updatedAt: timestamp
  deletedAt: timestamp (nullable, for soft deletes)
}
```

**Indexes:**
- `idx_email` on email
- `idx_phone` on phoneNumber
- `idx_linkedId` on linkedId

## Example Scenarios

### Scenario 1: First-Time Customer

**Request:**
```json
{
  "email": "lorraine@hillvalley.edu",
  "phoneNumber": "123456"
}
```

**Response:**
```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["lorraine@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": []
  }
}
```

**What happens:** Creates a new primary contact (ID: 1)

---

### Scenario 2: Returning Customer with New Email

**Existing Data:** Contact with phoneNumber "123456"

**Request:**
```json
{
  "email": "mcfly@hillvalley.edu",
  "phoneNumber": "123456"
}
```

**Response:**
```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["lorraine@hillvalley.edu", "mcfly@hillvalley.edu"],
    "phoneNumbers": ["123456"],
    "secondaryContactIds": [2]
  }
}
```

**What happens:** Creates a secondary contact (ID: 2) linked to primary contact (ID: 1), adding the new email

---

### Scenario 3: Merging Two Primary Contacts

**Existing Data:** 
- Contact A (ID: 1): email "george@hillvalley.edu", phone "919191" (primary, created first)
- Contact B (ID: 3): email "biffsucks@hillvalley.edu", phone "717171" (primary, created later)

**Request:**
```json
{
  "email": "george@hillvalley.edu",
  "phoneNumber": "717171"
}
```

**Response:**
```json
{
  "contact": {
    "primaryContactId": 1,
    "emails": ["george@hillvalley.edu", "biffsucks@hillvalley.edu"],
    "phoneNumbers": ["919191", "717171"],
    "secondaryContactIds": [3]
  }
}
```

**What happens:** Contact B (ID: 3) is converted to secondary and linked to Contact A (ID: 1), which remains primary as it was created first


