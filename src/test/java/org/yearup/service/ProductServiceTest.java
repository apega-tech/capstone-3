package org.yearup.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.jdbc.Sql;
import org.yearup.models.Product;
import org.yearup.repository.ProductRepository;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@DataJpaTest
@Sql(scripts = "classpath:test-insert-data.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_METHOD)

class ProductServiceTest {
    @Autowired
    private ProductRepository productRepository;

    @Test
    public void search_shouldReturn_nonFeaturedProductsToo() {
        // arange
        ProductService productService = new ProductService(productRepository);

        // act - no filters at all
        List<Product> results = productService.search(null, null, null, null);

        // assert - product 1 (Smartphone) is NOT featured, it must still show up
        boolean foundNonFeatured = false;
        for (Product product : results){
            if (!product.isFeatured()){
                foundNonFeatured = true;
            }
        }
        assertTrue(foundNonFeatured, "Because search should not hide non-featured products.");
        assertEquals(6, results.size(), "Because the test database has 6 products.");
    }

    @Test
    public void search_withCategoryAndPriceRange_shouldFilter() {
        // arrange
        ProductService productService = new ProductService(productRepository);

        //act - category 1. between $90 and $500: Smartphone 499.99 + Headphones 99.99
        List<Product> results = productService.search(1, new BigDecimal("90"), new BigDecimal("500"), null);

        // assert
        assertEquals(2, results.size(), "Because only 2 category-1 products are in that price range.");
    }

    @Test
    public void update_shouldSave_theNewStockValue(){
        // arrange
        ProductService productService = new ProductService(productRepository);
        Product changes = productService.getById(1);
        changes.setStock(100);

        // act
        productService.update(1, changes);

        // assert
        Product actual = productService.getById(1);
        assertEquals(100, actual.getStock(), "Because updating stock should save to the database.");
    }
}
