FROM eclipse-temurin:17-jdk-jammy as builder

WORKDIR /app

COPY pom.xml .
COPY api-gateway/pom.xml ./api-gateway/
COPY auth-service/pom.xml ./auth-service/
COPY scheduling-service/pom.xml ./scheduling-service/
COPY attendance-service/pom.xml ./attendance-service/
COPY payroll-service/pom.xml ./payroll-service/
COPY notification-service/pom.xml ./notification-service/

COPY mvnw .
COPY .mvn ./.mvn

RUN chmod +x ./mvnw
RUN ./mvnw dependency:go-offline -B

COPY api-gateway/src ./api-gateway/src
COPY auth-service/src ./auth-service/src
COPY scheduling-service/src ./scheduling-service/src
COPY attendance-service/src ./attendance-service/src
COPY payroll-service/src ./payroll-service/src
COPY notification-service/src ./notification-service/src

RUN ./mvnw clean package -DskipTests

FROM eclipse-temurin:17-jre-jammy

WORKDIR /app

ARG SERVICE_NAME
COPY --from=builder /app/${SERVICE_NAME}/target/*.jar app.jar

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "app.jar"]
