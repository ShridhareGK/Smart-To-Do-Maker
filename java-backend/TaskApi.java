import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;

import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.io.IOException;
import java.util.Map;
import java.util.HashMap;

public class TaskApi {

    static TaskManager manager = new TaskManager();

    public static void main(String[] args) throws IOException {

        HttpServer server = HttpServer.create(
            new InetSocketAddress(8080), 0
        );

        server.createContext("/tasks", exchange -> {

            exchange.getResponseHeaders().set(
                "Access-Control-Allow-Origin", "*"
            );

            exchange.getResponseHeaders().set(
                "Access-Control-Allow-Methods",
                "GET, POST, PUT, DELETE, OPTIONS"
            );

            exchange.getResponseHeaders().set(
                "Access-Control-Allow-Headers", "Content-Type"
            );

            if (exchange.getRequestMethod().equals("OPTIONS")) {
                exchange.sendResponseHeaders(204, -1);
                exchange.close();
                return;
            }

            String method = exchange.getRequestMethod();
            String path = exchange.getRequestURI().getPath();

            try {

                // VIEW TASKS
                if (method.equals("GET") && path.equals("/tasks")) {

                    StringBuilder json = new StringBuilder("[");
                    boolean first = true;

                    for (Task task : manager.getTasks()) {

                        if (!first) {
                            json.append(",");
                        }

                        json.append("{")
                            .append("\"id\":").append(task.getTaskId()).append(",")
                            .append("\"title\":\"").append(escape(task.getTitle())).append("\",")
                            .append("\"description\":\"").append(escape(task.getDescription())).append("\",")
                            .append("\"priority\":\"").append(escape(task.getPriority())).append("\",")
                            .append("\"estimatedTime\":").append(task.getEstimatedTime()).append(",")
                            .append("\"completed\":").append(task.isCompleted())
                            .append("}");

                        first = false;
                    }

                    json.append("]");

                    sendResponse(exchange, 200, json.toString());
                }

                // ADD TASK
                else if (method.equals("POST") && path.equals("/tasks")) {

                    String body = new String(
                        exchange.getRequestBody().readAllBytes(),
                        StandardCharsets.UTF_8
                    );

                    Map<String, String> data = parseForm(body);

                    int id = manager.getTasks().stream()
                        .mapToInt(Task::getTaskId)
                        .max().orElse(0) + 1;

                    int estimatedTime = Integer.parseInt(
                        data.getOrDefault("estimatedTime", "25")
                    );

                    if (estimatedTime < 1) {
                        throw new IllegalArgumentException("Invalid time");
                    }

                    Task task = new Task(
                        id,
                        data.getOrDefault("title", ""),
                        data.getOrDefault("description", ""),
                        data.getOrDefault("priority", "medium"),
                        estimatedTime
                    );

                    manager.addTask(task);

                    sendResponse(exchange, 201,
                        "{\"message\":\"Task added successfully!\"}");
                }

                // COMPLETE TASK
                else if (method.equals("PUT") && path.matches("/tasks/\\d+/complete")) {

                    int id = Integer.parseInt(
                        path.split("/")[2]
                    );

                    manager.toggleTask(id);

                    sendResponse(exchange, 200,
                        "{\"message\":\"Task completed!\"}");
                }

                // DELETE TASK
                else if (method.equals("DELETE") && path.matches("/tasks/\\d+")) {

                    int id = Integer.parseInt(
                        path.substring("/tasks/".length())
                    );

                    manager.deleteTask(id);

                    sendResponse(exchange, 200,
                        "{\"message\":\"Task deleted!\"}");
                }

                else {
                    sendResponse(exchange, 404,
                        "{\"error\":\"Endpoint not found\"}");
                }

            } catch (Exception e) {

                e.printStackTrace();

                sendResponse(exchange, 400,
                    "{\"error\":\"Invalid request\"}");
            }
        });

        server.start();

        System.out.println("Java Task API started!");
        System.out.println("http://localhost:8080/tasks");
    }

    // Send response
    private static void sendResponse(
        HttpExchange exchange, int status, String response
    ) throws IOException {

        byte[] bytes = response.getBytes(StandardCharsets.UTF_8);

        exchange.getResponseHeaders().set(
            "Content-Type", "application/json; charset=UTF-8"
        );

        exchange.sendResponseHeaders(status, bytes.length);

        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    // Read form data
    private static Map<String, String> parseForm(String body) {

        Map<String, String> data = new HashMap<>();

        for (String pair : body.split("&")) {

            String[] parts = pair.split("=", 2);

            if (parts.length == 2) {

                data.put(
                    URLDecoder.decode(parts[0], StandardCharsets.UTF_8),
                    URLDecoder.decode(parts[1], StandardCharsets.UTF_8)
                );
            }
        }

        return data;
    }

    // Escape JSON text
    private static String escape(String text) {

        return text.replace("\\", "\\\\")
                   .replace("\"", "\\\"")
                   .replace("\n", "\\n")
                   .replace("\r", "\\r");
    }
}