FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /src
COPY .mvn .mvn
COPY mvnw pom.xml ./
COPY src/main src/main
RUN ./mvnw -B -Dmaven.test.skip=true package

FROM eclipse-temurin:21-jre-alpine
COPY --from=build /src/target/*.jar /app.jar
USER 10001:10001
ENTRYPOINT ["java","-jar","/app.jar"]
