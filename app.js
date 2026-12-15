const productList = document.querySelector("#product-list");
const photos = {
  P01: { src: "images/mug_photo.png", alt: "파란색 머그컵" },
  P02: { src: "images/eco_bag.svg", alt: "내추럴 캔버스 에코백" },
  P03: { src: "images/desk_scene.png", alt: "남색 노트" },
};
const priceFormatter = new Intl.NumberFormat("ko-KR");

async function loadProducts() {
  try {
    const response = await fetch("./products.json");
    if (!response.ok) {
      throw new Error(`상품을 불러오지 못했습니다. (HTTP ${response.status})`);
    }

    const products = await response.json();
    const cards = products.map((product) => {
      const card = document.createElement("article");
      card.className = "product-card";

      const image = document.createElement("div");
      image.className = "product-image";

      const number = document.createElement("span");
      number.className = "product-number";
      number.textContent = product.id;

      image.append(number);
      const photo = photos[product.id];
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
      detail.append(category, name, price);
      card.append(image, detail);
      return card;
    });

    productList.replaceChildren(...cards);
  } catch (error) {
    console.error("상품을 불러오는 중 오류가 발생했습니다.", error);
    const message = document.createElement("p");
    message.className = "status status-error";
    message.textContent = "상품을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.";
    productList.replaceChildren(message);
  }
}

loadProducts();
