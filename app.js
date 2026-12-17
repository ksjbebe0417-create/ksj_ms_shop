import { filterProducts } from "./search.js";
import { addItem, removeItem, setQuantity, summarize, MIN_QTY, MAX_QTY } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const productList = document.querySelector("#products");
const message = document.querySelector("#message");
const searchInput = document.querySelector("#search");
const resetButton = document.querySelector("#reset");
const cartList = document.querySelector("#cart");
const summary = document.querySelector("#summary");
const deleteSelectedButton = document.querySelector("#delete-selected");
const checkoutButton = document.querySelector("#checkout");
const state = { cart: [], products: [], selectedProductIds: [] };
const photos = {
  P01: { src: "images/mug_photo.png", alt: "파란색 머그컵" },
  P02: { src: "images/eco_bag.svg", alt: "내추럴 캔버스 에코백" },
  P03: { src: "images/desk_scene.png", alt: "남색 노트" },
};
const priceFormatter = new Intl.NumberFormat("ko-KR");

function update(change) {
  try {
    state.cart = change();
  } catch (error) {
    if (!(error instanceof RangeError)) {
      throw error;
    }

    message.textContent = `${error.message} (1~99 사이의 정수만 입력할 수 있습니다)`;
    return;
  }

  saveCart(localStorage, state.cart);
  message.textContent = "";
  renderCart();
}

function renderCart() {
  state.selectedProductIds = state.selectedProductIds.filter((productId) =>
    state.cart.some((item) => item.productId === productId)
  );

  if (state.cart.length === 0) {
    cartList.replaceChildren();
    summary.textContent = "장바구니가 비어 있습니다.";
    deleteSelectedButton.disabled = true;
    checkoutButton.disabled = true;
    return;
  }

  const rows = state.cart.map((item, index) => {
    const product = state.products.find(({ id }) => id === item.productId);
    const row = document.createElement("li");
    row.className = "cart-item";
    const select = document.createElement("input");
    select.className = "cart-select";
    select.type = "checkbox";
    select.checked = state.selectedProductIds.includes(item.productId);
    select.setAttribute("aria-label", `${product.name} 선택`);
    select.addEventListener("change", () => {
      if (select.checked) {
        state.selectedProductIds = [...state.selectedProductIds, item.productId];
      } else {
        state.selectedProductIds = state.selectedProductIds.filter((productId) =>
          productId !== item.productId
        );
      }
      deleteSelectedButton.disabled = state.selectedProductIds.length === 0;
    });

    const photo = Object.prototype.hasOwnProperty.call(photos, product.id) ? photos[product.id] : null;
    const thumbnail = document.createElement(photo ? "img" : "span");
    thumbnail.className = photo
      ? "cart-thumbnail"
      : "cart-thumbnail cart-thumbnail-placeholder";
    if (photo) {
      thumbnail.src = photo.src;
      thumbnail.alt = photo.alt;
    } else {
      thumbnail.textContent = "✳";
      thumbnail.setAttribute("aria-hidden", "true");
    }

    const details = document.createElement("div");
    details.className = "cart-product";
    const name = document.createElement("span");
    name.className = "cart-name";
    name.textContent = product.name;
    details.append(name);

    const quantity = document.createElement("input");
    quantity.className = "cart-quantity";
    quantity.type = "number";
    quantity.min = MIN_QTY;
    quantity.max = MAX_QTY;
    quantity.step = 1;
    quantity.value = item.quantity;
    quantity.setAttribute("aria-label", `${product.name} 수량`);
    quantity.addEventListener("change", () => {
      update(() => {
        item.quantity = parseInt(quantity.value, 10);
        return state.cart;
      });
    });

    const subtotal = document.createElement("span");
    subtotal.className = "cart-subtotal";
    const lineSummary = summarize([item], state.products);
    subtotal.textContent = `${priceFormatter.format(lineSummary.subtotal)}원`;

    row.append(select, thumbnail, details, quantity, subtotal);
    return row;
  });

  cartList.replaceChildren(...rows);
  deleteSelectedButton.disabled = state.selectedProductIds.length === 0;
  const { subtotal, shipping, payable } = summarize(state.cart, state.products);
  summary.textContent = `소계 ${priceFormatter.format(subtotal)}원 · 배송비 ${priceFormatter.format(shipping)}원 · 합계 ${priceFormatter.format(payable)}원`;
  checkoutButton.disabled = false;
}

deleteSelectedButton.addEventListener("click", () => {
  update(() =>
    state.selectedProductIds.reduce(
      (cart, productId) => removeItem(cart, productId),
      state.cart
    )
  );
});

function renderProducts(products) {
  const cards = products.map((product) => {
    const card = document.createElement("li");
    card.className = "product-card";

    const image = document.createElement("div");
    image.className = "product-image";

    const number = document.createElement("span");
    number.className = "product-number";
    number.textContent = product.id;

    image.append(number);
    const photo = Object.prototype.hasOwnProperty.call(photos, product.id) ? photos[product.id] : null;
    if (photo) {
      const picture = document.createElement("img");
      picture.className = "product-photo";
      picture.src = photo.src;
      picture.alt = photo.alt;
      image.append(picture);
    } else {
      const icon = document.createElement("span");
      icon.className = "product-icon";
      icon.textContent = "✳";
      icon.setAttribute("aria-hidden", "true");
      image.append(icon);
    }

    const detail = document.createElement("div");
    detail.className = "product-detail";
    const category = document.createElement("p");
    category.className = "product-category";
    category.textContent = "BARAM EVERYDAY";
    const name = document.createElement("h3");
    name.textContent = product.name;
    const price = document.createElement("p");
    price.className = "product-price";
    price.textContent = `${priceFormatter.format(product.price)}원`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "product-button";
    button.textContent = `${product.name} 담기`;
    button.addEventListener("click", () => {
      update(() => addItem(state.cart, product.id, 1));
    });
    detail.append(category, name, price, button);
    card.append(image, detail);
    return card;
  });

  productList.replaceChildren(...cards);
}

async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      message.textContent = `상품 데이터를 불러오지 못했습니다. (HTTP ${response.status})`;
      return;
    }

    const products = await response.json();
    if (!Array.isArray(products)) {
      message.textContent = "상품 데이터 형식이 올바르지 않습니다.";
      return;
    }

    const originalProducts = products.filter(
      (product) => product != null && Number.isInteger(product.price) && product.price >= 0
    );
    if (originalProducts.length === 0) {
      message.textContent = "등록된 상품이 없습니다.";
      return;
    }

    state.products = originalProducts;
    renderProducts(originalProducts);
    const restoredCart = loadCart(localStorage, originalProducts);
    state.cart = restoredCart.cart;
    renderCart();
    message.textContent = restoredCart.warning || "";

    searchInput.addEventListener("input", () => {
      const matchingProducts = filterProducts(originalProducts, searchInput.value);
      renderProducts(matchingProducts);
      message.textContent = matchingProducts.length === 0
        ? "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요."
        : "";
    });

    resetButton.addEventListener("click", () => {
      searchInput.value = "";
      message.textContent = "";
      renderProducts(originalProducts);
    });
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    message.textContent = "상품 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
  }
}

renderCart();
loadProducts();
