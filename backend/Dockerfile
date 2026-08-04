# syntax=docker/dockerfile:1

FROM maven:3.9.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn -q -DskipTests package

FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
ENV PORT=8080
EXPOSE 8080
COPY --from=build /app/target/workershift-api-1.0.0.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]
