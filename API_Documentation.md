# WatchCam Face Recognition API Documentation by Sigmind AI

> [!IMPORTANT]
> **Base URL**: `http://192.168.88.253`
>
> **Authentication**: Most endpoints require a valid JWT token. See [Authentication](#authentication) section for details.

## Table of Contents

- [Authentication](#authentication)
- [Face Enrollment](#face-enrollment)
  - [Enroll New Face](#enroll-new-face)
  - [Re-enroll Face](#re-enroll-face)
  - [Disenroll Face](#disenroll-face)
- [Face Query](#face-query)
- [Attendance Records](#attendance-records)

---

## Authentication

### Get Access Token

Obtain a JWT token for authenticated API requests.

**Endpoint**: `POST http://192.168.88.253:54321/auth/v1/token`

**Request Body**:

```json
{
  "email": "user@example.com",
  "password": "your-password",
  "grant_type": "password"
}
```

**Response** (200 OK):

```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 3600,
  "refresh_token": "v1.MRjHQXpR...",
  "user": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "email": "user@example.com",
    "role": "authenticated"
  }
}
```

**Error Response** (400 Bad Request):

```json
{
  "error": "invalid_grant",
  "error_description": "Invalid credentials"
}
```

> [!TIP]
> Store the `access_token` securely and include it in the `Authorization` header as `Bearer <token>` for authenticated requests.

---

## Face Enrollment

### Enroll New Face

Enroll a new face into the recognition system with a base64-encoded image.

**Endpoint**: `POST http://192.168.88.253:54321/rest/v1/rpc/enroll_face`

**Headers**:

```
Content-Type: application/json
Authorization: Bearer <access-token>
```

**Request Body**:

```json
{
  "usr_name": "John Doe",
  "usr_id": "EMP001",
  "img_b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD..."
}
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `usr_name` | string | Yes | Full name of the person |
| `usr_id` | string | Yes | Unique employee/user identifier |
| `img_b64` | string | Yes | Base64-encoded image (with or without data URI prefix) |

**Response** (200 OK):

```json
{
  "status": "Success",
  "message": "Face data Inserted Successfully",
  "img_id": 42,
  "face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd"
}
```

**Error Response** (400 Bad Request):

```json
{
  "error": "Invalid image format",
  "message": "Image must be base64 encoded"
}
```

> [!NOTE]
>
> - The image will be processed asynchronously by the C++ application
> - Face status will initially be set to `pending` until processing completes
> - The `img_id` returned can be used for re-enrollment or querying
> - Supported image formats: JPEG, PNG
> - Recommended image size: Min 200x200px, faces should be clearly visible

---

### Re-enroll Face

Re-enroll a previously disenrolled face with a new image.

**Endpoint**: `POST http://192.168.88.253:54321/rest/v1/rpc/reenroll_face`

**Headers**:

```
Content-Type: application/json
Authorization: Bearer <access-token>

```

**Request Body**:

```json
{
  "p_face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd",
  "p_img_b64": "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEAYABgAAD..."
}
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `p_face_uuid` | uuid | Yes | The `face_uuid` of the face record to re-enroll |
| `p_img_b64` | string | Yes | New base64-encoded image |

**Response** (200 OK):

```json
{
  "status": "ok",
  "message": "Face re-enrolled successfully",
  "face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd",
  "img_id": 42
}
```

**Error Response** (200 OK - Not Eligible):

```json
{
  "status": "error",
  "message": "Face not eligible for re-enrollment"
}
```

> [!CAUTION]
> **Eligibility Requirements**:
>
> - The face record must exist with the given `face_uuid`
> - Face status must be `disenrolled`
> - Face embedding must be `null`
> - If any condition is not met, the operation will fail

---

### Disenroll Face

Remove a face from active recognition by setting its status to `disenrolled` and clearing its embedding.

**Endpoint**: `POST http://192.168.88.253:54321/rest/v1/rpc/disenroll_face`

**Headers**:

```
Content-Type: application/json
Authorization: Bearer <access-token>
```

**Request Body**:

```json
{
  "p_face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd"
}
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `p_face_uuid` | uuid | Yes | The `face_uuid` of the face record to disenroll |

**Response** (200 OK - Success):

```json
{
  "success": true,
  "message": "Face disenrolled successfully",
  "face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd"
}
```

**Response** (200 OK - Face Not Found):

```json
{
  "success": false,
  "error": "Face record not found",
  "face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd"
}
```

> [!NOTE]
>
> - Disenrolling a face sets its status to `disenrolled` and clears the embedding vector (sets to NULL)
> - The face record is not deleted and can be re-enrolled later using the [Re-enroll Face](#re-enroll-face) endpoint
> - Disenrolled faces will not appear in recognition results
> - The function returns a 200 OK status even when the face is not found; check the `success` field in the response

---

## Face Query

### Retrieve Face Record

Query face records by UUID with optional field selection.

**Endpoint**: `GET http://192.168.88.253:54321/rest/v1/face`

**Headers**:

```
Authorization: Bearer <access-token>
```

**Query Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `face_uuid` | string | Yes* | Filter by face UUID (format: `eq.<uuid>`) |
| `select` | string | No | Comma-separated list of fields to return |

**Example Request**:

```
GET http://192.168.88.253:54321/rest/v1/face?face_uuid=eq.cbffa7d1-b95a-46c9-8d15-02fb73745ccd&select=img_id,usr_name,usr_id,status,error_message,created_at,updated_at
```

**Response** (200 OK):

```json
[
  {
    "img_id": 42,
    "usr_name": "John Doe",
    "usr_id": "EMP001",
    "status": "enrolled",
    "error_message": null,
    "created_at": "2026-01-15T04:07:15.123456",
    "updated_at": "2026-01-15T04:08:22.654321"
  }
]
```

**Available Fields**:

- `img_id` (integer) - Unique face record ID
- `face_uuid` (uuid) - Globally unique face identifier
- `usr_id` (string) - User/employee ID
- `usr_name` (string) - User full name
- `img_path` (string) - Path to stored face image
- `image_url` (string) - Public URL to face image
- `img_b64` (string) - Base64 encoded image
- `embedding` (vector) - Face embedding vector (512 dimensions)
- `status` (string) - Enrollment status: `pending`, `enrolled`, `disenrolled`, `error`
- `error_message` (string) - Error details if status is `error`
- `created_at` (timestamp) - Record creation time
- `updated_at` (timestamp) - Last update time

**Face Status Values**:

- `pending` - Face is queued for processing
- `enrolled` - Face successfully enrolled and ready for recognition
- `disenrolled` - Face has been removed from active recognition
- `error` - Enrollment failed (check `error_message`)

> [!TIP]
> **Query Operators**:
>
> - `eq.<value>` - Equal to
> - `neq.<value>` - Not equal to
> - `in.(value1,value2)` - In list
> - `is.null` - Is null
> - `not.is.null` - Is not null
>
> **Multiple Filters**: Use `&` to combine filters, e.g., `?usr_id=eq.EMP001&status=eq.enrolled`

---

## Attendance Records

### Get Attendance by Face and Date Range

Retrieve attendance records for a specific face within a date range.

**Endpoint**: `POST http://192.168.88.253:54321/rest/v1/rpc/get_attendance_by_img_and_date`

**Headers**:

```
Content-Type: application/json
Authorization: Bearer <access-token>
```

**Request Body**:

```json
{
  "p_face_uuid": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd",
  "p_from_date": "2026-01-01T00:00:00",
  "p_to_date": "2026-01-15T23:59:59"
}
```

**Parameters**:

| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `p_face_uuid` | uuid | Yes | Face UUID to query attendance for |
| `p_from_date` | timestamp | Yes | Start date and time (inclusive) |
| `p_to_date` | timestamp | Yes | End date and time (inclusive) |

**Response** (200 OK):

```json
{
  "rowCount": 15,
  "data": [
    {
      "id": 1234,
      "employee_id": "EMP001",
      "camera_no": "CAM_01",
      "confidence": "0.92",
      "time": "2026-01-15T08:30:15",
      "status": "present",
      "img_path": "/storage/v1/object/public/recognized/2026/01/15/frame_001.jpg",
      "smart_record_path": "/storage/v1/object/public/recordings/2026/01/15/clip_001.mp4",
      "created_at": "2026-01-15T08:30:16",
      "img_id_fk": 42,
      "face_uuid_fk": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd"
    },
    {
      "id": 1233,
      "employee_id": "EMP001",
      "camera_no": "CAM_02",
      "confidence": "0.89",
      "time": "2026-01-15T07:45:22",
      "status": "present",
      "img_path": "/storage/v1/object/public/recognized/2026/01/15/frame_002.jpg",
      "smart_record_path": "/storage/v1/object/public/recordings/2026/01/15/clip_002.mp4",
      "created_at": "2026-01-15T07:45:23",
      "img_id_fk": 42,
      "face_uuid_fk": "cbffa7d1-b95a-46c9-8d15-02fb73745ccd"
    }
  ]
}
```

**Response Fields**:

- `rowCount` (integer) - Total number of attendance records found
- `data` (array) - Array of attendance records, ordered by time (most recent first)

**Attendance Record Fields**:

- `id` (integer) - Unique attendance record ID
- `employee_id` (string) - Employee identifier
- `camera_no` (string) - Camera that detected the face
- `confidence` (string) - Recognition confidence score (0.0 to 1.0)
- `time` (timestamp) - When the face was recognized
- `status` (string) - Attendance status
- `img_path` (string) - Path to the recognized face snapshot
- `smart_record_path` (string) - Path to the video recording
- `created_at` (timestamp) - Record creation timestamp
- `img_id_fk` (integer) - Foreign key to face table
- `face_uuid_fk` (uuid) - Foreign key to face UUID

**Empty Result**:

```json
{
  "rowCount": 0,
  "data": []
}
```

**Error Response** (401 Unauthorized):

```json
{
  "message": "Authentication required. Please provide a valid JWT token.",
  "hint": "You must be logged in to access this endpoint",
  "code": "42501"
}
```

> [!IMPORTANT]
> **Authentication Required**: This endpoint requires a valid JWT token. Unauthenticated requests will be rejected with a 401 error.

> [!TIP]
> **Date Range Tips**:
>
> - Use ISO 8601 format for timestamps: `YYYY-MM-DDTHH:MM:SS`
> - Timezone is UTC+6 by default
> - For a single day, set `p_from_date` to `00:00:00` and `p_to_date` to `23:59:59`
> - Maximum recommended range: 31 days for optimal performance

---

## Common Error Codes

| HTTP Code | Error Type | Description |
|-----------|------------|-------------|
| 400 | Bad Request | Invalid request format or parameters |
| 401 | Unauthorized | Missing or invalid authentication token |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 422 | Unprocessable Entity | Validation error |
| 500 | Internal Server Error | Server-side error |

---
