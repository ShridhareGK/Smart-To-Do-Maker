FROM eclipse-temurin:17-jdk

WORKDIR /app

COPY . .

RUN javac --add-modules jdk.httpserver Task.java TaskOperations.java TaskManager.java TaskApi.java

EXPOSE 8080

CMD ["java", "--add-modules", "jdk.httpserver", "TaskApi"]