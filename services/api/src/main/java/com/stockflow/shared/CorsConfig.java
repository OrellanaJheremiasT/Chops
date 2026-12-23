package com.stockflow.shared;

import java.util.Arrays;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

// Same-origin development uses Vite's proxy. Cross-origin deployments must supply allowed origins explicitly.
/**
 * Cross-origin access is disabled unless chops.cors.allowed-origins lists
 * origins (comma separated), e.g. the origin hosting the frontend.
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    private final String[] allowedOrigins;

    /** Prepara la lista de orígenes permitidos a partir de la configuración. */
    public CorsConfig(
            @Value("${chops.cors.allowed-origins:}") String[] allowedOrigins) {
        this.allowedOrigins = Arrays.stream(allowedOrigins)
                .map(String::trim)
                .filter(origin -> !origin.isEmpty())
                .toArray(String[]::new);
    }

    /** Configura los orígenes que pueden acceder a la API desde el navegador. */
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        if (allowedOrigins.length == 0) {
            return;
        }

        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowCredentials(true)
                .allowedMethods("GET", "POST", "PUT", "DELETE")
                .allowedHeaders("Content-Type", "Accept");
    }
}
