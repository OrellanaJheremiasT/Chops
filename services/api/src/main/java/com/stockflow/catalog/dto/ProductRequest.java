
package com.stockflow.catalog.dto;

import java.math.BigDecimal;
import java.util.List;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;
import tools.jackson.databind.annotation.JsonDeserialize;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Validate catalog input at the REST boundary and use decimal arithmetic for product prices. */
public record ProductRequest(

    @NotBlank
    @Size(max = 150)
    String name,

    @NotBlank
    @Size(max = 100)
    String category,

    @NotNull
    @DecimalMin("0.00")
    @Digits(integer = 10, fraction = 2)
    BigDecimal price,

    @NotEmpty
    @Size(max = 100)
    List<@NotNull @Valid VariantRequest> variants,

    String revision
) {
    public ProductRequest(String name, String category, BigDecimal price, List<VariantRequest> variants) {
        this(name, category, price, variants, null);
    }


    /** Define los datos de una variante enviada por el cliente. */
    public record VariantRequest(

        @NotBlank
        @Size(max = 64)
        String sku,

        @NotBlank
        @Size(max = 100)
        String name,

        @Size(max = 64)
        @JsonDeserialize(using = BarcodeReader.class)
        String barcode
    ) {
        public VariantRequest(String sku, String name) {
            this(sku, name, null);
        }
    }

    /** Un número JSON ya perdió los ceros iniciales. El lector debe entregar texto. */
    public static final class BarcodeReader extends ValueDeserializer<String> {
        @Override
        public String deserialize(JsonParser parser, DeserializationContext context) {
            if (!parser.hasToken(JsonToken.VALUE_STRING)) {
                return context.reportInputMismatch(String.class, "Barcode must be text");
            }
            return parser.getString();
        }
    }
}
