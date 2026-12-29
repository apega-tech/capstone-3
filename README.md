# OFF THE RECORD

An e-commerce application for a vinyl record store. Browse and search records, CDs, and
music equipment, manage a shopping cart, update your profile, and check out.

Built for Year Up Capstone 3 (The Record Store storefront) with a Java Spring Boot back end,
a MySQL database, and a React front end in the `frontend/` folder.

## Technologies

- Java 17
- Spring Boot (Web, Data JPA, Security with JWT)
- MySQL
- Maven
- Insomnia and Swagger for API testing
- React, Vite, and Tailwind CSS front end (`frontend/`)

## Features

- Register and log in with JWT authentication
- Browse products by category: Vinyl Records, CDs, and Music Accessories
- Search and filter products by category, price range, and subcategory
- Admin-only product and category management (create, update, delete)
- Categories API: list, get by id, products by category, create, update, delete
- Shopping cart saved in MySQL, so it survives logging out and back in
  - Adding a product already in the cart increases its quantity
  - Update quantities or clear the whole cart
- User profile: view and update your own profile
- Checkout: creates an order with line items at today's prices, then clears the cart
- Front end page order: Hero → Discover → Shop → Listening Room → About strip
  - Hero: silent left/right arrows cycle all 8 records in the crate, vinyl halfway out,
    fast switch motion, no record strip giving the catalogue away
  - Discover: genre crates under warm pendant lamps matched to the hero lamp; hover
    lights the crate, lifts the sleeve, and slides the vinyl halfway out
  - Shop: sticky left sidebar filters (search, genre, artist, price, sort, in-stock),
    product grid on the right, hover pulls vinyl halfway out, shipping always $0.00,
    receipt-style checkout
  - Listening Room (Drop the Needle): choose any of the 8 records, tap to play its
    generated Web Audio preview (no copyrighted songs)

## How to Run

1. Open `database/create_database_recordshop.sql` in MySQL Workbench and run it.
   This creates the database, tables, categories, products, and demo users.
2. In `src/main/resources/application.properties`, set your MySQL username and password.
3. Run `ECommerceApplication` in IntelliJ IDEA.
4. The API runs at http://localhost:8080
5. Swagger UI: http://localhost:8080/swagger-ui/index.html
   Log in with POST /login, copy the token, click Authorize, and paste it.
6. Front end: in a terminal, go into the `frontend/` folder, run `npm install`
   the first time, then `npm run dev`. Open http://localhost:8443/
7. Live design demo: https://photo-theory-09883011.figma.site/

Demo logins (password `password` for all):

- `user` — regular customer (cart, profile, checkout)
- `admin` — administrator (product and category management)

## API Testing

Import the Insomnia collection and run the folders in order, starting with
`0 - Setup (Run First)`, then Categories, Bug Fixes, Cart, Profile, and Checkout.

Create requests return **201 Created**, empty-cart checkout returns **400 Bad Request**,
missing items return 404, and role checks return 401/403. The full Insomnia
collection passes **142/142 tests** (reset the database first, so the register
test user does not already exist).

Unit tests live in `src/test/java/org/yearup/service/ProductServiceTest.java` and cover
product search filtering and the product stock update fix.

## Screenshots

### Home page

![Home page](images/home.png)

### Discover

![Discover crates](images/discover.png)

### Receipt

![Receipt checkout](images/receipt.png)

### Insomnia API

![Insomnia API tests](images/insomnia.png)

### Swagger UI

![Swagger UI](images/swagger.png)

## Interesting Code

The most interesting part of this project was fixing two bugs in the starter code.

**Bug 1 — Search left products out.** `ProductService.search()` ended with
`.filter(Product::isFeatured)`, which silently removed every non-featured product from
the results. Deleting that one line fixed the search, and a unit test now proves that
non-featured products appear.

**Bug 2 — Stock updates did not save.** `ProductService.update()` copied every field onto
the existing product before saving, except `stock`. Adding
`existing.setStock(product.getStock())` fixed it, with a unit test to prove the new
stock value is saved.

## Project Structure

- `controllers` — receive HTTP requests and return responses
- `service` — business logic (search rules, cart quantity rules, checkout)
- `repository` — database access with Spring Data JPA
- `models` — database entities and response objects
- `security` — JWT login and role checks with `@PreAuthorize`
- `frontend/` — React storefront (run with `npm run dev`, http://localhost:8443/)

## Known Limitations

- Shipping is always $0.00 and there is no payment processing.
- There is no order history page yet.
- Cart, profile, and checkout are for the USER role; admins manage products and categories.

## Future Versions

1. **Order history** — a GET /orders endpoint so customers can see past orders.
   Needs a `findByUserId` repository query and a response model.
2. **Stock check at checkout** — stop checkout when the cart quantity is more than
   the product stock. Needs a check in `OrderService` before saving the order.
3. **Discount codes** — a discount table and an apply-code endpoint. Order line items
   already store a discount, so the database is ready.
4. **Product image upload** — file storage plus an endpoint to update `image_url`.
5. **Wishlist** — save records for later, using the same pattern as the shopping cart.

## Author

Anastacia Pena Galicia — Year Up United, Application Development