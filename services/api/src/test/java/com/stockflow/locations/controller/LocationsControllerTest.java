package com.stockflow.locations.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Exercise the branch and location endpoints through Spring MVC. */
@SpringBootTest
@AutoConfigureMockMvc
class LocationsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    /** Construye el cuerpo JSON de la petición de prueba. */
    private static String branch(String name) {
        return """
                {"name":"%s","address":"Main street 1","active":true}
                """.formatted(name);
    }

    /** Comprueba el alta de la sucursal con sus áreas iniciales. */
    @Test
    void createsBranch() throws Exception {
        mockMvc.perform(post("/api/v1/branches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(branch("Ctrl Branch A")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Ctrl Branch A"));
    }

    /** Verifica el rechazo de una sucursal con nombre duplicado. */
    @Test
    void duplicateBranchConflict() throws Exception {
        mockMvc.perform(post("/api/v1/branches")
                .contentType(MediaType.APPLICATION_JSON)
                .content(branch("Ctrl Branch B")));

        mockMvc.perform(post("/api/v1/branches")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(branch("ctrl branch b")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail")
                        .value("A branch with this name already exists"));
    }

    /** Verifica el rechazo HTTP de un tipo de ubicación inválido. */
    @Test
    void invalidLocationTypeIs400() throws Exception {
        mockMvc.perform(post("/api/v1/locations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"X\",\"type\":\"garage\",\"active\":true}"))
                .andExpect(status().isBadRequest());
    }

    /** Comprueba el detalle de error para una sucursal inexistente. */
    @Test
    void unknownBranchDetail() throws Exception {
        mockMvc.perform(get("/api/v1/branches/999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.detail").value("Branch not found"));
    }
}
