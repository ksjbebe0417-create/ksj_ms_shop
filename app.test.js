import { strict as assert } from "node:assert";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { filterProducts } from "./search.js";
import { addItem, removeItem, setQuantity, summarize, MIN_QTY, MAX_QTY } from "./cart.js";
import { loadCart, saveCart } from "./storage.js";

const script = (await readFile(new URL("./app.js", import.meta.url), "utf8"))
  .replace(/^import \{ filterProducts \} from "\.\/search\.js";\r?\n/, "")
  .replace(/^import \{ addItem, removeItem, setQuantity, summarize, MIN_QTY, MAX_QTY \} from "\.\/cart\.js";\r?\n/m, "")
  .replace(/^import \{ loadCart, saveCart \} from "\.\/storage\.js";\r?\n/m, "");

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.textContent = "";
    this.value = "";
    this.listeners = {};
  }

  append(...children) {
    this.children.push(...children);
  }

  replaceChildren(...children) {
    this.children = children;
  }

  setAttribute(name, value) {
    this[name] = value;
  }

  addEventListener(type, listener) {
    this.listeners[type] = listener;
  }

  dispatch(type) {
    this.listeners[type]();
  }

  set innerHTML(value) {
    throw new Error("innerHTML must not be used");
  }
}

async function render(fetch, savedCart = null) {
  const list = new Element("ul");
  const message = new Element("p");
  const search = new Element("input");
  const reset = new Element("button");
  const cart = new Element("ul");
  const summary = new Element("p");
  const deleteSelected = new Element("button");
  const checkout = new Element("button");
  const errors = [];
  const storedValues = new Map();
  let storageWrites = 0;
  if (savedCart !== null) {
    storedValues.set("baram-cart", savedCart);
  }
  const localStorage = {
    getItem(key) {
      return storedValues.get(key) ?? null;
    },
    setItem(key, value) {
      storedValues.set(key, value);
      storageWrites += 1;
    },
  };
  const document = {
    querySelector(selector) {
      return {
        "#products": list,
        "#message": message,
        "#search": search,
        "#reset": reset,
        "#cart": cart,
        "#summary": summary,
        "#delete-selected": deleteSelected,
        "#checkout": checkout,
      }[selector];
    },
    createElement(tagName) {
      return new Element(tagName);
    },
  };
  await runInNewContext(script, {
    document,
    fetch,
    localStorage,
    filterProducts,
    addItem,
    removeItem,
    setQuantity,
    summarize,
    MIN_QTY,
    MAX_QTY,
    RangeError,
    loadCart,
    saveCart,
    console: { error: (...args) => errors.push(args) },
  });
  return {
    list, message, search, reset, cart, summary, deleteSelected, checkout, errors,
    storedValues, get storageWrites() { return storageWrites; },
  };
}

function response(data) {
  return async () => ({ ok: true, json: async () => data });
}

test("HTTP 오류에 상태 번호를 표시한다", async () => {
  const { list, message } = await render(async () => ({ ok: false, status: 404 }));
  assert.equal(message.textContent, "상품 데이터를 불러오지 못했습니다. (HTTP 404)");
  assert.equal(list.children.length, 0);
});

test("배열이 아닌 상품 데이터를 안내한다", async () => {
  const { message } = await render(response({ products: [] }));
  assert.equal(message.textContent, "상품 데이터 형식이 올바르지 않습니다.");
});

test("상품이 없거나 유효한 가격의 상품이 없으면 안내한다", async () => {
  for (const data of [[], [null, { price: -1 }, { price: 1.5 }, { price: "100" }]]) {
    const { list, message } = await render(response(data));
    assert.equal(message.textContent, "등록된 상품이 없습니다.");
    assert.equal(list.children.length, 0);
  }
});

test("유효한 가격의 상품만 표시하고 상품명이 있는 버튼을 만든다", async () => {
  const { list, message } = await render(response([
    { id: "P01", name: "머그컵", price: 12000 },
    { id: "other", name: "<상품>", price: 0 },
    { id: "bad", name: "잘못된 상품", price: -10 },
  ]));
  assert.equal(message.textContent, "");
  assert.equal(list.children.length, 2);
  const [first, second] = list.children;
  assert.equal(first.tagName, "li");
  assert.equal(first.children[1].children[1].textContent, "머그컵");
  assert.equal(first.children[1].children[2].textContent, "12,000원");
  assert.equal(first.children[1].children[3].textContent, "머그컵 담기");
  assert.equal(first.children[1].children[3].type, "button");
  assert.equal(second.children[1].children[1].textContent, "<상품>");
  assert.equal(second.children[1].children[2].textContent, "0원");
  assert.equal(second.children[1].children[3].textContent, "<상품> 담기");
});

test("검색은 원본 상품에서 필터링하고 초기화하면 전체 상품을 복원한다", async () => {
  const products = [
    { id: "P01", name: "머그컵", price: 12000 },
    { id: "P02", name: "에코백", price: 18000 },
  ];
  const { list, message, search, reset } = await render(response(products));

  search.value = "머그";
  search.dispatch("input");
  assert.equal(list.children.length, 1);
  assert.equal(list.children[0].children[1].children[1].textContent, "머그컵");
  assert.equal(message.textContent, "");

  search.value = "없는 상품";
  search.dispatch("input");
  assert.equal(list.children.length, 0);
  assert.equal(message.textContent, "검색 결과가 없습니다. 검색 초기화를 눌러 전체 상품을 보세요.");

  reset.dispatch("click");
  assert.equal(search.value, "");
  assert.equal(message.textContent, "");
  assert.equal(list.children.length, 2);
  assert.deepEqual(products.map(({ name }) => name), ["머그컵", "에코백"]);
});

test("저장된 장바구니를 상품 로드 후 복원하고 변경 성공 시 저장한다", async () => {
  const result = await render(response([
    { id: "P01", name: "머그컵", price: 12000 },
    { id: "P02", name: "에코백", price: 18000 },
  ]), JSON.stringify([{ productId: "P02", quantity: 2 }]));

  const { list, cart, summary, storedValues } = result;
  assert.equal(cart.children.length, 1);
  assert.equal(cart.children[0].children[2].children[0].textContent, "에코백");
  assert.equal(cart.children[0].children[3].value, 2);
  assert.equal(summary.textContent, "소계 36,000원 · 배송비 0원 · 합계 36,000원");
  assert.equal(result.storageWrites, 0);

  list.children[0].children[1].children[3].dispatch("click");
  assert.equal(result.storageWrites, 1);
  assert.deepEqual(JSON.parse(storedValues.get("baram-cart")), [
    { productId: "P02", quantity: 2 },
    { productId: "P01", quantity: 1 },
  ]);
});

test("상품을 담고 수량을 변경하거나 삭제하며 오류 때 장바구니를 유지한다", async () => {
  const { list, message, cart, summary, deleteSelected, checkout } = await render(response([
    { id: "P01", name: "머그컵", price: 12000 },
    { id: "P02", name: "에코백", price: 18000 },
    { id: "P03", name: "노트", price: 5000 },
  ]));
  const addButton = list.children[0].children[1].children[3];

  addButton.dispatch("click");
  assert.equal(cart.children.length, 1);
  assert.equal(cart.children[0].children[0].type, "checkbox");
  assert.equal(cart.children[0].children[0]["aria-label"], "머그컵 선택");
  assert.equal(cart.children[0].children[1].src, "images/mug_photo.png");
  assert.equal(cart.children[0].children[2].children[0].textContent, "머그컵");
  assert.equal(cart.children[0].children[2].children.length, 1);
  assert.equal(cart.children[0].children[3].value, 1);
  assert.equal(cart.children[0].children[3]["aria-label"], "머그컵 수량");
  assert.equal(cart.children[0].children[4].textContent, "12,000원");
  assert.equal(summary.textContent, "소계 12,000원 · 배송비 3,000원 · 합계 15,000원");
  assert.equal(deleteSelected.disabled, true);
  assert.equal(checkout.disabled, false);

  const quantity = cart.children[0].children[3];
  quantity.value = "2";
  quantity.dispatch("change");
  assert.equal(cart.children[0].children[3].value, 2);
  assert.equal(cart.children[0].children[4].textContent, "24,000원");
  assert.equal(summary.textContent, "소계 24,000원 · 배송비 3,000원 · 합계 27,000원");

  list.children[2].children[1].children[3].dispatch("click");
  assert.equal(cart.children.length, 2);
  assert.equal(summary.textContent, "소계 29,000원 · 배송비 3,000원 · 합계 32,000원");
  cart.children[1].children[3].value = "2";
  cart.children[1].children[3].dispatch("change");
  assert.equal(summary.textContent, "소계 34,000원 · 배송비 0원 · 합계 34,000원");
  cart.children[1].children[3].value = "1";
  cart.children[1].children[3].dispatch("change");
  assert.equal(summary.textContent, "소계 29,000원 · 배송비 3,000원 · 합계 32,000원");

  cart.children[1].children[0].checked = true;
  cart.children[1].children[0].dispatch("change");
  deleteSelected.dispatch("click");
  assert.equal(cart.children.length, 1);
  assert.equal(summary.textContent, "소계 24,000원 · 배송비 3,000원 · 합계 27,000원");

  cart.children[0].children[3].value = "-1";
  cart.children[0].children[3].dispatch("change");
  assert.equal(message.textContent, "허용되지 않는 수량: -1 (1~99 사이의 정수만 입력할 수 있습니다)");

  addButton.dispatch("click");
  assert.equal(cart.children[0].children[3].value, 3);
  assert.equal(cart.children[0].children[4].textContent, "36,000원");
  assert.equal(summary.textContent, "소계 36,000원 · 배송비 0원 · 합계 36,000원");
  assert.equal(message.textContent, "");

  list.children[1].children[1].children[3].dispatch("click");
  assert.equal(cart.children.length, 2);
  assert.equal(summary.textContent, "소계 54,000원 · 배송비 0원 · 합계 54,000원");

  cart.children[0].children[0].checked = true;
  cart.children[0].children[0].dispatch("change");
  assert.equal(deleteSelected.disabled, false);
  deleteSelected.dispatch("click");

  assert.equal(cart.children.length, 1);
  assert.equal(cart.children[0].children[2].children[0].textContent, "에코백");
  assert.equal(cart.children[0].children[4].textContent, "18,000원");
  assert.equal(summary.textContent, "소계 18,000원 · 배송비 3,000원 · 합계 21,000원");
  assert.equal(deleteSelected.disabled, true);

  cart.children[0].children[0].checked = true;
  cart.children[0].children[0].dispatch("change");
  deleteSelected.dispatch("click");
  assert.equal(cart.children.length, 0);
  assert.equal(summary.textContent, "장바구니가 비어 있습니다.");
  assert.equal(deleteSelected.disabled, true);
  assert.equal(checkout.disabled, true);
});

test("네트워크와 JSON 읽기 오류를 안내하고 기록한다", async () => {
  for (const fetch of [
    async () => { throw new Error("network"); },
    async () => ({ ok: true, json: async () => { throw new Error("invalid JSON"); } }),
  ]) {
    const { message, errors } = await render(fetch);
    assert.equal(message.textContent, "상품 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.");
    assert.equal(errors.length, 1);
  }
});
