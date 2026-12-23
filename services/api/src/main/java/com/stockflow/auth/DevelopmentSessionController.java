package com.stockflow.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import java.util.Locale;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@Profile("dev")
@RequestMapping("/api/v1/auth")
class DevelopmentSessionController {
    static final String SESSION_USERNAME = DevelopmentSessionController.class.getName() + ".username";
    private final AuthenticationManager authentication;
    private final DevelopmentAuthentication accounts;

    DevelopmentSessionController(AuthenticationManager authentication, DevelopmentAuthentication accounts) {
        this.authentication = authentication;
        this.accounts = accounts;
    }

    record Login(@NotBlank String username, @NotBlank String password) {}
    record SessionUser(String username) {}
    record ProfileData(@NotBlank @Size(max = 120) String fullName,
                       @NotBlank @Size(max = 120) String storeName,
                       @NotBlank @Email @Size(max = 254) String email,
                       @jakarta.validation.constraints.NotNull @Size(max = 350000)
                       @Pattern(regexp = "(?:data:image/jpeg;base64,[a-zA-Z0-9+/]+=*)?") String photo) {
        ProfileData {
            if (email != null) email = email.strip().toLowerCase(Locale.ROOT);
            if (fullName != null) fullName = fullName.strip();
            if (storeName != null) storeName = storeName.strip();
        }
    }

    record PasswordChange(@NotBlank String currentPassword, @NotBlank @Size(min = 12, max = 128) String newPassword) {}

    @GetMapping("/profile")
    ResponseEntity<ProfileData> profile(HttpServletRequest request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(accounts.profile(requireOperator(request)));
    }

    @PutMapping(path = "/profile", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<ProfileData> update(@Valid @RequestBody ProfileData profile, HttpServletRequest request) {
        accounts.updateProfile(requireOperator(request), profile);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(profile);
    }

    @PutMapping(path = "/password", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Void> password(@Valid @RequestBody PasswordChange change, HttpServletRequest request) {
        accounts.changePassword(requireOperator(request), change.currentPassword(), change.newPassword());
        request.changeSessionId();
        return ResponseEntity.noContent().build();
    }
    record Registration(@NotBlank @Size(max = 254) String username,
                        @NotBlank @Size(min = 12, max = 128) String password,
                        @Size(max = 120) String fullName, @Size(max = 120) String storeName,
                        Boolean updates) {
        @Email
        public String getEmail() {
            return username != null && username.contains("@") ? username : null;
        }

        @AssertTrue
        public boolean isValidAccount() {
            if (getEmail() == null) return username != null && username.matches("[a-zA-Z0-9._-]{3,32}");
            return fullName != null && !fullName.isBlank() && storeName != null && !storeName.isBlank();
        }
    }

    @PostMapping(path = "/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<SessionUser> register(@Valid @RequestBody Registration registration, HttpServletRequest request) {
        String username = accounts.register(registration);
        startSession(request, username);
        return ResponseEntity.status(HttpStatus.CREATED).cacheControl(CacheControl.noStore()).body(new SessionUser(username));
    }

    @PostMapping(path = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<SessionUser> login(@Valid @RequestBody Login login, HttpServletRequest request) {
        String username;
        try {
            username = authentication.authenticate(UsernamePasswordAuthenticationToken
                    .unauthenticated(login.username(), login.password())).getName();
        } catch (BadCredentialsException rejected) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid credentials");
        }
        startSession(request, username);
        return currentUser(username);
    }

    private void startSession(HttpServletRequest request, String username) {
        var session = request.getSession(false);
        if (session == null) {
            session = request.getSession();
        } else {
            request.changeSessionId();
        }
        session.setAttribute(SESSION_USERNAME, username);
    }

    @GetMapping("/session")
    ResponseEntity<SessionUser> session(HttpServletRequest request) {
        return currentUser(requireOperator(request));
    }

    static String requireOperator(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute(SESSION_USERNAME) instanceof String username)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Session required");
        }
        return username;
    }

    @PostMapping(path = "/logout", consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<Void> logout(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.invalidate();
        return ResponseEntity.noContent().cacheControl(CacheControl.noStore()).build();
    }

    private ResponseEntity<SessionUser> currentUser(String username) {
        String login = username.contains("@") ? accounts.profile(username).email() : username;
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new SessionUser(login));
    }
}
