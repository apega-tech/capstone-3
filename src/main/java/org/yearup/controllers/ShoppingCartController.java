package org.yearup.controllers;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org. springframework.web.bind.annotation.CrossOrigin;
import org. springframework.web.bind.annotation.DeleteMapping;
import org. springframework.web.bind.annotation.GetMapping;
import org. springframework.web.bind.annotation.PathVariable;
import org. springframework.web.bind.annotation.PostMapping;
import org. springframework.web.bind.annotation.PutMapping;
import org. springframework.web.bind.annotation.RequestBody;
import org. springframework.web.bind.annotation.RequestMapping;
import org. springframework.web.bind.annotation.RestController;
import org.yearup.models.ShoppingCart;
import org.yearup.models.ShoppingCartItem;
import org.yearup.models.User;
import org.yearup.service.ShoppingCartService;
import org.yearup.service.UserService;

import java.security.Principal;

@RestController
@RequestMapping("cart")
@CrossOrigin
@PreAuthorize("hasRole('USER')")
public class ShoppingCartController {
    private ShoppingCartService shoppingCartService;
    private UserService userService;

    public ShoppingCartController(ShoppingCartService shoppingCartService, UserService userService) {
        this.shoppingCartService = shoppingCartService;
        this.userService = userService;
    }

    private int getUserId(Principal principal) {
        String userName = principal.getName();
        User user = userService.getByUserName(userName);
        return user.getId();
    }

    @GetMapping("")
    public ShoppingCart getCart(Principal principal) {
        return shoppingCartService.getByUserId(getUserId(principal));
    }

    @PostMapping("products/{productId}")
    public ResponseEntity<ShoppingCart> addProduct(@PathVariable int productId, Principal principal) {
        ShoppingCart cart = shoppingCartService.addProduct(getUserId(principal), productId);

        if (cart == null) {
            return ResponseEntity.notFound().build();
        }

        return new ResponseEntity<>(cart, HttpStatus.BAD_REQUEST);
    }

    @PutMapping("products/{productId}")
    public ResponseEntity<ShoppingCart> updateProduct(@PathVariable int productId, @RequestBody ShoppingCartItem item, Principal principal) {
        ShoppingCart cart = shoppingCartService.updateProductQuantity(getUserId(principal), productId, item.getQuantity());

        if (cart ==  null) {
            return ResponseEntity.notFound().build();
        }

        return ResponseEntity.ok(cart);
    }

    @DeleteMapping("")
    public ShoppingCart clearCart(Principal principal) {
        return shoppingCartService.clearCart(getUserId(principal));
    }
}
