# WorkerShift Backend

A Spring Boot microservices backend for a mobile workforce management app for manufacturing factories in Ghana.

**For full documentation, see [DOCUMENTATION.md](./DOCUMENTATION.md).**

## Services

- **API Gateway** (Port 8080): Routes traffic and validates JWT
- **Auth Service** (Port 8081): User authentication and JWT generation
- **Scheduling Service** (Port 8082): Shift management and swap requests
- **Attendance Service** (Port 8083): Attendance tracking and QR code generation
- **Payroll Service** (Port 8084): Payroll calculation and payslips
- **Notification Service** (Port 8085): Push notifications via Expo

## Prerequisites

- Java 17
- Maven
- Docker & Docker Compose

## Getting Started

### 1. Generate RSA Keys

```bash
# Generate private key
openssl genrsa -out private.pem 2048

# Generate public key from private key
openssl rsa -in private.pem -pubout -out public.pem
```

Copy `private.pem` and `public.pem` to each service's `src/main/resources` directory:
- `auth-service/src/main/resources/`
- `api-gateway/src/main/resources/`
- `scheduling-service/src/main/resources/`
- `attendance-service/src/main/resources/`
- `payroll-service/src/main/resources/`
- `notification-service/src/main/resources/`

### 2. Run with Docker Compose

```bash
docker-compose up --build
```

### 3. Run without Docker (Local Development)

First, start PostgreSQL instances for each service, then run:

```bash
mvn clean install
mvn spring-boot:run -pl api-gateway
mvn spring-boot:run -pl auth-service
mvn spring-boot:run -pl scheduling-service
mvn spring-boot:run -pl attendance-service
mvn spring-boot:run -pl payroll-service
mvn spring-boot:run -pl notification-service
```

## Default Seeded User

- Email: manager@factory.com
- Password: password123

## Contributors

- motionmanjevin
