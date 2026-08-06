import { cart, addToCart, loadCart, calculateCartQuantity } from "../data/cart.js";
import {
    products,
    loadProductsFetch,
    Product,
    Clothing
} from "../data/products.js";
import {formatCurrency} from './utils/money.js';
import { API_URL } from "../config.js";

const token = localStorage.getItem("token");

if (!token) {
    window.location.replace("login.html");
}

window.addEventListener("pageshow", () => {
    if (!localStorage.getItem("token")) {
        window.location.replace("login.html");
    }
});

async function loadPage() {
  try {
    await loadProductsFetch();
    await loadCart();

    renderProductsGrid(products);

    updateCartQuantity();
  } catch (error) {
    console.log("Unexpected error. Please try again later.");
  }
}

loadPage();

function updateCartQuantity() {
    document.querySelector('.js-cart-quantity')
    .innerHTML = calculateCartQuantity();
}

function renderProductsGrid(productsToRender) {

  let productsHTML = '';

  productsToRender.forEach((product) => {
      productsHTML += `
          <div class="product-container">
            <div class="product-image-container">
              <img class="product-image"
                src="${product.image}">
            </div>

            <div class="product-name limit-text-to-2-lines">
            ${product.name}
            </div>

            <div class="product-rating-container">
              <img class="product-rating-stars"
                src="${product.getStarURL()}">
              <div class="product-rating-count link-primary">
                ${product.rating.count}
              </div>
            </div>

            <div class="product-price">
              ${product.getPrice()}
            </div>

            <div class="product-quantity-container">
              <select>
                <option selected value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
                <option value="6">6</option>
                <option value="7">7</option>
                <option value="8">8</option>
                <option value="9">9</option>
                <option value="10">10</option>
              </select>
            </div>

            ${product.extraInfoHTML()}

            <div class="product-spacer"></div>

            <div class="added-to-cart">
              <img src="images/icons/checkmark.png">
              Added
            </div>

            <button class="add-to-cart-button 
            button-primary js-add-to-cart"
            data-product-id="${product.id}">
              Add to Cart
            </button>
          </div>
      `;
  });


  document.querySelector('.js-products-grid').innerHTML = productsHTML;

  document.querySelectorAll('.js-add-to-cart')
      .forEach((button) => {
          button.addEventListener('click', async () => {
              const productId=button.dataset.productId;

              await addToCart(productId);
              updateCartQuantity();
              
          });
      });
}

const searchBar = document.querySelector(".js-search-bar");

let timeoutId;

searchBar.addEventListener("input", () => {
    clearTimeout(timeoutId);

    timeoutId = setTimeout(async () => {
        try {
            const query = searchBar.value;

            const response = await fetch(
                `${API_URL}/products/search?query=${encodeURIComponent(query)}`
            );

            const searchResults = await response.json();

            const formattedProducts = searchResults.map((productDetails) => {
              // Convert backend fields to the format expected by Product
              const formattedProduct = {
                  id: productDetails.id,
                  image: productDetails.image,
                  name: productDetails.name,
                  rating: {
                      stars: productDetails.rating_stars,
                      count: productDetails.rating_count
                  },
                  priceCents: productDetails.price_cents,
                  type: productDetails.type,
                  sizeChartLink: productDetails.size_chart_link
              };

              if (formattedProduct.type === "clothing") {
                  return new Clothing(formattedProduct);
              }

              return new Product(formattedProduct);
          });

          renderProductsGrid(formattedProducts);

        } catch (error) {
            console.error("Search failed:", error);
        }
    }, 300);
});

const logoutButton = document.querySelector(".js-logout");

logoutButton.addEventListener("click", (event) => {
    event.preventDefault();

    localStorage.removeItem("token");
    window.location.replace("login.html");
});