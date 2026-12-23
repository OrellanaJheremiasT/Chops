package com.stockflow.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import java.util.Locale;
import java.util.concurrent.ConcurrentHashMap;

@Configuration
@Profile("dev")
class DevelopmentAuthentication implements UserDetailsService {
    private record Account(UserDetails credentials, DevelopmentSessionController.ProfileData profile, boolean updates) {}
    private final ConcurrentHashMap<String, Account> users = new ConcurrentHashMap<>();
    private final Pbkdf2PasswordEncoder encoder = Pbkdf2PasswordEncoder.defaultsForSpringSecurity_v5_8();

    DevelopmentAuthentication(@Value("${CHOPS_DEV_PASSWORD}") String password) {
        if (password.isBlank()) {
            throw new IllegalArgumentException("Set CHOPS_DEV_PASSWORD for the dev profile");
        }
        register(new DevelopmentSessionController.Registration("operator", password, null, null, false));
    }

    synchronized String register(DevelopmentSessionController.Registration input) {
        String key = input.username().toLowerCase(Locale.ROOT);
        var user = User.withUsername(key).password(encoder.encode(input.password()))
                .authorities("development").build();
        var profile = new DevelopmentSessionController.ProfileData(
                input.fullName() == null ? key : input.fullName(), input.storeName() == null ? "" : input.storeName(),
                key.contains("@") ? key : "", "");
        var account = new Account(user, profile, Boolean.TRUE.equals(input.updates()));
        if (findLogin(key) != null || users.putIfAbsent(key, account) != null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already registered");
        }
        return key;
    }

    // Keep the session key stable when a user changes the email used to sign in.
    private Account findLogin(String login) {
        if (!login.contains("@")) return users.get(login);
        return users.values().stream().filter(account -> account.profile().email().equals(login)).findFirst().orElse(null);
    }

    DevelopmentSessionController.ProfileData profile(String key) {
        return users.get(key).profile();
    }

    synchronized void updateProfile(String key, DevelopmentSessionController.ProfileData profile) {
        var current = users.get(key);
        var other = findLogin(profile.email());
        if ((other != null && other != current) || (!key.equals(profile.email()) && users.containsKey(profile.email()))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username already registered");
        }
        users.put(key, new Account(current.credentials(), profile, current.updates()));
    }

    synchronized void changePassword(String key, String password, String replacement) {
        var current = users.get(key);
        if (!encoder.matches(password, current.credentials().getPassword())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Incorrect current password");
        }
        var updated = User.withUserDetails(current.credentials()).password(encoder.encode(replacement)).build();
        users.put(key, new Account(updated, current.profile(), current.updates()));
    }

    @Override
    public UserDetails loadUserByUsername(String username) {
        var user = findLogin(username.toLowerCase(Locale.ROOT));
        if (user == null) throw new UsernameNotFoundException("Unknown account");
        // Spring erases credentials after authentication; retain the stored hash for later sign-ins.
        return User.withUserDetails(user.credentials()).build();
    }

    @Bean
    AuthenticationManager developmentOperator() {
        var provider = new DaoAuthenticationProvider(this);
        provider.setPasswordEncoder(encoder);
        return new ProviderManager(provider);
    }
}
