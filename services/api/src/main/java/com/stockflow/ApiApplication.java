package com.stockflow;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/** Spring Boot scans from this package to discover feature services and shared web configuration. */
@SpringBootApplication
public class ApiApplication {

	/** Inicia el servidor de Spring Boot. */
	public static void main(String[] args) {
		SpringApplication.run(ApiApplication.class, args);
	}

}
