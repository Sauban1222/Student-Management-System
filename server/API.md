# EduManage Backend API

EduManage uses JSON responses and an HTTP-only JWT cookie named `edumanage_session`. The cookie is scoped to `/api`; a bearer token is also accepted.

## Environment

| Variable | Required | Description |
| --- | --- | --- |
| `NODE_ENV` | No | `development`, `test`, or `production` |
| `PORT` | No | Express port, default `5000` |
| `CLIENT_URL` | No | Allowed frontend origin, default `http://localhost:5173` |
| `MONGODB_URI` | Yes | Mongoose connection string |
| `JWT_SECRET` | Yes | Unique secret of at least 32 characters |
| `JWT_EXPIRES_IN` | No | JWT lifetime, default `1d` |

Copy `server/.env.example` to `server/.env`, provide a real MongoDB URI, and replace the example JWT secret. The backend explicitly selects the `edumanage` database, including when an Atlas SRV URI does not specify a database path.

## Response format

Success:

```json
{"success": true, "message": "Student created successfully.", "data": {}, "meta": {}}
```

Error:

```json
{"success": false, "message": "Validation failed.", "errors": [{"field": "body.email", "message": "Invalid email address"}]}
```

## Authentication

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create an institution and Admin account |
| `POST` | `/api/auth/login` | Public | Sign in and set the HTTP-only session cookie |
| `POST` | `/api/auth/accept-invitation` | Public | Activate an invited member |
| `GET` | `/api/auth/me` | Authenticated | Return the current user |
| `POST` | `/api/auth/logout` | Authenticated | Clear the cookie and invalidate the JWT version |

Public registration accepts `name` or `fullName`, `email`, `password`, `institution` or `institutionName`, and optional `phone`. It always creates role `Admin`; caller-supplied roles are rejected.

Logout increments the user token version, so previously issued JWTs are no longer accepted.

## Students

All student endpoints require authentication and are scoped to the authenticated institution.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/students` | Authenticated | Search, filter, and paginate |
| `GET` | `/api/students/:id` | Authenticated | Read by MongoDB ID or `EDU-` student ID |
| `POST` | `/api/students` | Authenticated | Create a student |
| `PUT` | `/api/students/:id` | Authenticated | Update a student |
| `DELETE` | `/api/students/:id` | Authenticated | Delete a student |

`GET /api/students` accepts these query parameters. Filters combine with AND semantics; `search` matches any supported search field with a case-insensitive partial match. Search text is escaped and treated literally, not as a regular expression.

| Parameter | Validation / behavior |
| --- | --- |
| `search` | Optional, trimmed, up to 100 characters; searches name, student ID, email, department, and course |
| `department` | Optional exact match, up to 100 characters |
| `course` | Optional exact match, up to 120 characters |
| `year` | Optional exact match against the academic year field, up to 40 characters |
| `status` | Optional: `Active`, `Inactive`, or `Pending` |
| `enrollmentFrom` | Optional inclusive start date in `YYYY-MM-DD` format |
| `enrollmentTo` | Optional inclusive end date in `YYYY-MM-DD` format; must not precede `enrollmentFrom` |
| `page` | Optional positive integer, default `1` |
| `limit` | Optional integer from `1` through `100`, default `10` |
| `sortBy` | Optional allowlisted field: `name`, `studentId`, `department`, `enrollmentDate`, or `status`; default `enrollmentDate` |
| `sortOrder` | Optional `asc` or `desc`; default `desc` |

Example:

```http
GET /api/students?search=oliv&department=Engineering&status=Active&page=1&limit=10&sortBy=name&sortOrder=asc&enrollmentFrom=2026-01-01&enrollmentTo=2026-12-31
```

List responses contain only the requested page. `meta` reports the effective page size, total matching records, and total pages:

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 10, "total": 0, "pages": 0 }
}
```

Create/update fields:

```json
{
  "name": "Olivia Rhye",
  "email": "olivia@northstar.edu",
  "phone": "+1 415 555 0132",
  "location": "San Francisco, CA",
  "department": "Engineering",
  "course": "Computer Science",
  "year": "Year 2",
  "enrollmentDate": "2026-08-12",
  "status": "Active"
}
```

Create requires `name` (or `fullName`), a valid `email`, `department`, `course`, and a real `enrollmentDate` in `YYYY-MM-DD` format. `status` defaults to `Active`. Optional fields supported by the model are `phone`, `gender`, `year`, `location`, and `address`; dates of birth and client-assigned student IDs are not supported. Student IDs are generated per institution. Student IDs and emails are unique within each institution.

Updates accept one or more of the same fields, validate them on the server, and do not accept institution IDs or internal MongoDB fields. Every list, read, update, and delete is scoped to the authenticated user's institution. A record outside that institution is returned as not found.

Responses include frontend-compatible fields such as `name`, `id`, and `status`. Validation errors return HTTP `400`; duplicate emails return HTTP `409`.

## Dashboard

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/stats` | Authenticated | Return tenant-scoped student totals and registration analytics |

The endpoint accepts `range=7d`, `30d` (default), `90d`, `year`, or `custom`. Preset ranges end today in UTC; `year` starts on January 1. Custom ranges require inclusive `startDate` and `endDate` values in valid `YYYY-MM-DD` format, with the start on or before the end:

```http
GET /api/dashboard/stats?range=custom&startDate=2026-01-01&endDate=2026-03-31
```

Lifetime totals (`totalStudents`, `activeStudents`, `inactiveStudents`, and `pendingStudents`) and `statusTotals` always cover the authenticated institution's full student collection. The selected range applies to `newRegistrations`, `recentRegistrations`, `departmentTotals`, and `enrollmentTrends`. Registration analytics use the Student model's `createdAt` timestamp; the recent-record list also includes the student's `enrollmentDate`.

The response includes the effective range and trend granularity. Department and status percentages are relative to their corresponding period and lifetime totals, respectively. Missing or blank legacy department values are grouped under `Unspecified`. Trend buckets contain observed registration counts only; an empty period returns an empty trend array rather than fabricated history.

```json
{
  "success": true,
  "data": {
    "totalStudents": 48,
    "activeStudents": 40,
    "inactiveStudents": 5,
    "pendingStudents": 3,
    "newRegistrations": 6,
    "statusTotals": [
      { "status": "Active", "count": 40, "percentage": 83.3 },
      { "status": "Inactive", "count": 5, "percentage": 10.4 },
      { "status": "Pending", "count": 3, "percentage": 6.3 }
    ],
    "departmentTotals": [
      { "department": "Engineering", "count": 4, "percentage": 66.7 },
      { "department": "Sciences", "count": 2, "percentage": 33.3 }
    ],
    "enrollmentTrends": [
      { "date": "2026-03-01", "label": "Mar 1", "count": 2 }
    ],
    "recentRegistrations": [
      {
        "id": "EDU-00048",
        "studentId": "EDU-00048",
        "name": "Avery Johnson",
        "email": "avery@northstar.edu",
        "department": "Engineering",
        "course": "Computer Science",
        "enrollmentDate": "2026-02-14",
        "status": "Active"
      }
    ],
    "dateRange": {
      "range": "30d",
      "startDate": "2026-02-01",
      "endDate": "2026-03-02",
      "granularity": "day"
    }
  }
}
```

Custom date parameters without `range=custom`, malformed dates, incomplete custom ranges, and reversed ranges return HTTP `400`.

## User management

Administrative operations require system role `Admin`.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/api/users/me` | Authenticated | Return profile |
| `PUT` | `/api/users/me` | Authenticated | Update profile |
| `GET` | `/api/users` | Admin | List institution users |
| `GET` | `/api/users/:id` | Admin | Read a user |
| `POST` | `/api/users/invite` | Admin | Create a pending user and secure invitation |
| `PUT` | `/api/users/:id` | Admin | Update status or job title |
| `DELETE` | `/api/users/:id` | Admin | Remove a user |

Invitation example:

```json
{"name": "Jamie Chen", "email": "jamie@northstar.edu", "role": "Registrar"}
```

The backend does not send email. The invitation response includes a one-time URL and 72-hour expiration. In production, deliver this URL through a real email provider.

## Health

`GET /api/health` returns `200` only while Mongoose is connected. It returns `503` while the database is unavailable.
