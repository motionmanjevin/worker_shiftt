
# WorkerShift Backend Documentation

## Overview

WorkerShift is a microservices-based backend for a mobile workforce management application built for manufacturing factories in Ghana. It's developed using Spring Boot 3.2.0 and Spring Cloud.

## Architecture

The backend consists of 6 services:

1. **API Gateway** (Port: 8080) - Routes requests and validates JWT
2. **Auth Service** (Port: 8081) - User authentication, JWT generation
3. **Scheduling Service** (Port: 8082) - Shift management, swap requests
4. **Attendance Service** (Port: 8083) - Attendance tracking, QR code generation
5. **Payroll Service** (Port: 8084) - Payroll calculation, payslip generation
6. **Notification Service** (Port: 8085) - Push notifications via Expo

## Prerequisites

- Java 17
- Maven
- Docker & Docker Compose (optional, for containerized deployment)
- PostgreSQL (if running without Docker)

## Getting Started

### 1. Generate RSA Keys

First, generate RSA key pair for JWT signing:

```bash
# Generate private key (2048 bits)
openssl genrsa -out private.pem 2048

# Generate public key from private key
openssl rsa -in private.pem -pubout -out public.pem
```

Copy both `private.pem` and `public.pem` to each service's `src/main/resources` directory:
- `auth-service/src/main/resources/`
- `api-gateway/src/main/resources/`
- `scheduling-service/src/main/resources/`
- `attendance-service/src/main/resources/`
- `payroll-service/src/main/resources/`
- `notification-service/src/main/resources/`

### 2. Run with Docker Compose

The easiest way to run the entire stack:

```bash
docker-compose up --build
```

This starts all 6 services plus PostgreSQL databases for each service.

### 3. Run without Docker (Local Development)

First, start PostgreSQL instances for each service, then:

```bash
mvn clean install
mvn spring-boot:run -pl api-gateway
mvn spring-boot:run -pl auth-service
mvn spring-boot:run -pl scheduling-service
mvn spring-boot:run -pl attendance-service
mvn spring-boot:run -pl payroll-service
mvn spring-boot:run -pl notification-service
```

## API Documentation

### Base URL

All requests go through the API Gateway at:
```
http://localhost:8080
```

### Authentication

All endpoints (except auth endpoints) require a valid JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```

---

## Auth Service (Port: 8081, Route: /api/auth)

### Endpoints

#### 1. Register a User
- **Method:** POST
- **Path:** `/api/auth/register`
- **Body:**
  ```json
  {
    "email": "string",
    "password": "string",
    "firstName": "string",
    "lastName": "string",
    "role": "MANAGER" | "WORKER"
  }
  ```
- **Response:** `UserResponse`

#### 2. Login
- **Method:** POST
- **Path:** `/api/auth/login`
- **Body:**
  ```json
  {
    "email": "string",
    "password": "string"
  }
  ```
- **Response:** `LoginResponse`
  ```json
  {
    "accessToken": "string",
    "refreshToken": "string",
    "user": { /* UserResponse */ }
  }
  ```

#### 3. Refresh Token
- **Method:** POST
- **Path:** `/api/auth/refresh`
- **Body:**
  ```json
  {
    "refreshToken": "string"
  }
  ```
- **Response:** `LoginResponse`

#### 4. Logout
- **Method:** POST
- **Path:** `/api/auth/logout`
- **Response:** 204 No Content

---

## Scheduling Service (Port: 8082, Route: /api/shifts)

### Endpoints

#### 1. Create Shift
- **Method:** POST
- **Path:** `/api/shifts`
- **Auth Required:** Yes (Manager)
- **Body:**
  ```json
  {
    "name": "string",
    "startTime": "ISO 8601 datetime",
    "endTime": "ISO 8601 datetime",
    "location": "string"
  }
  ```
- **Response:** `ShiftResponse`

#### 2. Get All Shifts
- **Method:** GET
- **Path:** `/api/shifts`
- **Auth Required:** Yes
- **Response:** `List<ShiftResponse>`

#### 3. Get Shift By ID
- **Method:** GET
- **Path:** `/api/shifts/{id}`
- **Auth Required:** Yes
- **Response:** `ShiftResponse`

#### 4. Update Shift
- **Method:** PUT
- **Path:** `/api/shifts/{id}`
- **Auth Required:** Yes (Manager)
- **Body:** `CreateShiftRequest`
- **Response:** `ShiftResponse`

#### 5. Delete Shift
- **Method:** DELETE
- **Path:** `/api/shifts/{id}`
- **Auth Required:** Yes (Manager)
- **Response:** 204 No Content

#### 6. Assign Workers to Shift
- **Method:** POST
- **Path:** `/api/shifts/{id}/assign`
- **Auth Required:** Yes (Manager)
- **Body:**
  ```json
  {
    "workerIds": ["UUID", "UUID"]
  }
  ```
- **Response:** 204 No Content

#### 7. Create Swap Request
- **Method:** POST
- **Path:** `/api/shifts/swap-requests`
- **Auth Required:** Yes (Worker)
- **Body:**
  ```json
  {
    "shiftId": "UUID",
    "requestedWorkerId": "UUID",
    "reason": "string"
  }
  ```
- **Response:** `SwapRequestResponse`

#### 8. Get All Swap Requests
- **Method:** GET
- **Path:** `/api/shifts/swap-requests`
- **Auth Required:** Yes
- **Response:** `List<SwapRequestResponse>`

#### 9. Update Swap Request Status
- **Method:** PUT
- **Path:** `/api/shifts/swap-requests/{id}/approve`
- **Auth Required:** Yes (Manager)
- **Body:**
  ```json
  {
    "status": "PENDING" | "APPROVED" | "REJECTED"
  }
  ```
- **Response:** `SwapRequestResponse`

---

## Attendance Service (Port: 8083, Route: /api/attendance)

### Endpoints

#### 1. Generate QR Code Payload
- **Method:** GET
- **Path:** `/api/attendance/qr/{shiftId}`
- **Response:** String (QR payload to encode into QR code)

#### 2. Clock In
- **Method:** POST
- **Path:** `/api/attendance/clock-in`
- **Auth Required:** Yes
- **Body:**
  ```json
  {
    "qrPayload": "string"
  }
  ```
- **Response:** `AttendanceRecordResponse`

#### 3. Clock Out
- **Method:** POST
- **Path:** `/api/attendance/clock-out`
- **Auth Required:** Yes
- **Body:**
  ```json
  {
    "qrPayload": "string"
  }
  ```
- **Response:** `AttendanceRecordResponse`

#### 4. Get Attendance By Shift
- **Method:** GET
- **Path:** `/api/attendance/shift/{shiftId}`
- **Response:** `List<AttendanceRecordResponse>`

#### 5. Get Attendance By Worker
- **Method:** GET
- **Path:** `/api/attendance/worker/{workerId}`
- **Response:** `List<AttendanceRecordResponse>`

---

## Payroll Service (Port: 8084, Route: /api/payroll)

### Endpoints

#### 1. Calculate Payroll
- **Method:** POST
- **Path:** `/api/payroll/calculate`
- **Body:**
  ```json
  {
    "month": "YYYY-MM",
    "workerRateId": "UUID"
  }
  ```
- **Response:** 204 No Content

#### 2. Get Payslip
- **Method:** GET
- **Path:** `/api/payroll/payslip/{workerId}/{month}`
- **Response:** `PayslipResponse`

#### 3. Get Monthly Payroll Report
- **Method:** GET
- **Path:** `/api/payroll/reports/monthly?month=YYYY-MM`
- **Response:** `List<PayslipResponse>`

---

## Notification Service (Port: 8085, Route: /api/notifications)

### Endpoints

#### 1. Send Notification
- **Method:** POST
- **Path:** `/api/notifications/send`
- **Body:**
  ```json
  {
    "userId": "UUID",
    "title": "string",
    "body": "string"
  }
  ```
- **Response:** 204 No Content

#### 2. Get User Notifications
- **Method:** GET
- **Path:** `/api/notifications/{userId}`
- **Auth Required:** Yes
- **Response:** `List<NotificationResponse>`

#### 3. Register Push Token
- **Method:** POST
- **Path:** `/api/notifications/register-token`
- **Auth Required:** Yes
- **Body:**
  ```json
  {
    "pushToken": "string"
  }
  ```
- **Response:** 204 No Content

---

## Default Seeded User

For testing purposes, the auth-service has a default user:
- Email: `manager@factory.com`
- Password: `password123`

---

## Technologies Used

- **Spring Boot 3.2.0**
- **Spring Data JPA** - ORM for database access
- **Spring Security** - Authentication & Authorization
- **Spring Cloud Gateway** - API Gateway
- **PostgreSQL** - Database
- **JWT (RSA Signed)** - Token-based auth
- **Maven** - Build tool
- **Docker** - Containerization
