FROM maven:3.9.9-eclipse-temurin-8 AS build
WORKDIR /build
COPY java-server/pom.xml ./pom.xml
COPY java-server/src ./src
RUN mvn -B -DskipTests package

FROM eclipse-temurin:8-jre
WORKDIR /app
COPY --from=build /build/target/tori-original-server-1.0.0-SNAPSHOT.jar /app/tori-server.jar
ENV GAME_PORT=14445
EXPOSE 14445
ENTRYPOINT ["java", "-jar", "/app/tori-server.jar"]
