package com.stockflow.auth;

import java.net.CookieManager;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.ActiveProfiles;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "CHOPS_DEV_PASSWORD=test-only-session-password")
@ActiveProfiles("dev")
class DevelopmentSessionHttpTest {
    @LocalServerPort int port;

    private HttpRequest.Builder endpoint(String name) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/v1/auth/" + name));
    }

    private HttpResponse<String> login(HttpClient client, String password) throws Exception {
        String body = """
                {"username":"operator","password":"%s"}
                """.formatted(password);
        var request = endpoint("login").header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build();
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    @Test
    void profileAndPasswordBelongToTheSession() throws Exception {
        var profile = endpoint("profile").GET().build();
        try (var client = HttpClient.newBuilder().cookieHandler(new CookieManager()).build()) {
            var response = HttpResponse.BodyHandlers.ofString();
            assertEquals(401, client.send(profile, response).statusCode());
            var registration = endpoint("register").header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"username":"profile@example.com","fullName":"Ana","storeName":"Sur","password":"old-password-123"}
                            """)).build();
            assertEquals(201, client.send(registration, response).statusCode());
            var edit = endpoint("profile").header("Content-Type", "application/json")
                    .PUT(HttpRequest.BodyPublishers.ofString("""
                            {"fullName":"Ana Torres","storeName":"Centro","email":"edited@example.com","photo":""}
                            """)).build();
            assertEquals(200, client.send(edit, response).statusCode());
            assertTrue(client.send(profile, response).body().contains("Ana Torres"));
            for (String password : java.util.List.of("wrong", "old-password-123")) {
                var change = endpoint("password").header("Content-Type", "application/json")
                        .PUT(HttpRequest.BodyPublishers.ofString("""
                                {"currentPassword":"%s","newPassword":"new-password-123"}
                                """.formatted(password))).build();
                assertEquals(password.equals("wrong") ? 400 : 204, client.send(change, response).statusCode());
            }
            var login = endpoint("login").header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("""
                            {"username":"edited@example.com","password":"new-password-123"}
                            """)).build();
            assertEquals(200, client.send(login, response).statusCode());
        }
    }

    @Test
    void emailRegistrationRequiresProfileAndRejectsDuplicates() throws Exception {
        try (var client = HttpClient.newHttpClient()) {
            String fields = "\"username\":\"Shop@example.org\",\"password\":\"registration-test\"";
            var register = endpoint("register").header("Content-Type", "application/json");
            var missing = register.POST(HttpRequest.BodyPublishers.ofString("{" + fields + "}")).build();
            assertEquals(400, client.send(missing, HttpResponse.BodyHandlers.ofString()).statusCode());
            var complete = register.POST(HttpRequest.BodyPublishers.ofString("{" + fields +
                    ",\"fullName\":\"Ana\",\"storeName\":\"Centro\",\"updates\":true}")).build();
            assertEquals(201, client.send(complete, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals(409, client.send(complete, HttpResponse.BodyHandlers.ofString()).statusCode());
        }
    }

    @Test
    void registrationStartsASessionAndPreservesTheOriginalAccountOnConflict() throws Exception {
        var cookies = new CookieManager();
        var session = endpoint("session").GET().build();
        var body = HttpRequest.BodyPublishers.ofString("""
                {"username":"New.Operator","password":"test-registration-pass"}
                """);
        try (var client = HttpClient.newBuilder().cookieHandler(cookies).build()) {
            var register = endpoint("register").header("Content-Type", "application/json").POST(body).build();
            assertEquals(201, client.send(register, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals("{\"username\":\"new.operator\"}", client.send(session, HttpResponse.BodyHandlers.ofString()).body());
            var logout = endpoint("logout").header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{}")).build();
            assertEquals(204, client.send(logout, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals(409, client.send(register, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals(401, client.send(session, HttpResponse.BodyHandlers.ofString()).statusCode());
            var login = endpoint("login").header("Content-Type", "application/json").POST(body).build();
            assertEquals(200, client.send(login, HttpResponse.BodyHandlers.ofString()).statusCode());
            var invalid = endpoint("register").header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{\"username\":\"abc\",\"password\":\"short\"}")).build();
            assertEquals(400, client.send(invalid, HttpResponse.BodyHandlers.ofString()).statusCode());
        }
    }

    @Test
    void onlyTheClientWithAnAuthenticatedSessionCanReadTheOperator() throws Exception {
        var cookies = new CookieManager();
        var session = endpoint("session").GET().build();
        try (var client = HttpClient.newBuilder().cookieHandler(cookies).build();
                var visitor = HttpClient.newHttpClient()) {
            var anonymous = client.send(session, HttpResponse.BodyHandlers.ofString());
            assertEquals(401, anonymous.statusCode());
            assertTrue(anonymous.body().contains("Session required"));
            var rejected = login(client, "wrong-password");
            assertEquals(401, rejected.statusCode());
            assertTrue(rejected.body().contains("Invalid credentials"));
            assertTrue(cookies.getCookieStore().getCookies().isEmpty());
            assertEquals(401, client.send(session, HttpResponse.BodyHandlers.ofString()).statusCode());
            var accepted = login(client, "test-only-session-password");
            assertEquals(200, accepted.statusCode());
            assertTrue(accepted.headers().firstValue("Set-Cookie").orElseThrow().contains("HttpOnly"));
            var authenticated = client.send(session, HttpResponse.BodyHandlers.ofString());
            assertEquals(200, authenticated.statusCode());
            assertEquals("{\"username\":\"operator\"}", authenticated.body());
            for (var path : java.util.List.of("sales", "inventory/balances", "inventory/counts", "inventory/movements", "losses")) {
                var resource = HttpRequest.newBuilder(session.uri().resolve("/api/v1/" + path)).GET().build();
                assertEquals(401, visitor.send(resource, HttpResponse.BodyHandlers.ofString()).statusCode(), path);
                assertEquals(200, client.send(resource, HttpResponse.BodyHandlers.ofString()).statusCode(), path);
            }
            var sale = HttpRequest.newBuilder(session.uri().resolve("/api/v1/sales"))
                    .header("Content-Type", "application/json").POST(HttpRequest.BodyPublishers.ofString("{}")).build();
            assertEquals(401, visitor.send(sale, HttpResponse.BodyHandlers.ofString()).statusCode());
            var logout = endpoint("logout").header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString("{}")).build();
            assertEquals(204, client.send(logout, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals(401, client.send(session, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals(401, client.send(sale, HttpResponse.BodyHandlers.ofString()).statusCode());
            assertEquals(401, visitor.send(session, HttpResponse.BodyHandlers.ofString()).statusCode());
        }
    }
}
