import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.io.IOException;

public class TaskServer {

    public static void main(String[] args) throws IOException {

        HttpServer server = HttpServer.create(
            new InetSocketAddress(8080), 0
        );

        server.createContext("/", exchange -> {

            String response =
                "Smart To-Do Maker Java Backend is Running!";

            exchange.getResponseHeaders().set(
                "Content-Type", "text/plain"
            );

            exchange.sendResponseHeaders(200, response.length());

            exchange.getResponseBody().write(
                response.getBytes()
            );

            exchange.close();
        });

        server.start();

        System.out.println("Java server started!");
        System.out.println("Open http://localhost:8080");
    }
}