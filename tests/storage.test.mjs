import { strict as assert } from "node:assert";
import { test } from "node:test";
import { saveCart, loadCart, STORAGE_KEY } from "../storage.js";

const products = [
  { id: "P01", name: "머그컵", price: 12000 },
  { id: "P02", name: "에코백", price: 18000 },
  { id: "P03", name: "노트", price: 5000 },
];

function createFakeStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
  };
}

test("저장한 장바구니를 그대로 복원", () => {
  const fakeStorage = createFakeStorage();
  saveCart(fakeStorage, [{ productId: "P01", quantity: 2 }]);

  assert.deepEqual(loadCart(fakeStorage, products), {
    cart: [{ productId: "P01", quantity: 2 }],
    warning: null,
  });
  assert.equal(fakeStorage.getItem(STORAGE_KEY), '[{"productId":"P01","quantity":2}]');
});

test("저장값이 없으면 빈 장바구니", () => {
  assert.deepEqual(loadCart(createFakeStorage(), products), {
    cart: [],
    warning: null,
  });
});

test("깨진 JSON은 빈 장바구니로 복구", () => {
  const fakeStorage = createFakeStorage();
  fakeStorage.setItem(STORAGE_KEY, '[{"productId":');

  assert.deepEqual(loadCart(fakeStorage, products).cart, []);
});

test("배열이 아니면 빈 장바구니로 복구", () => {
  const fakeStorage = createFakeStorage();
  fakeStorage.setItem(STORAGE_KEY, '{"total":1}');

  assert.deepEqual(loadCart(fakeStorage, products).cart, []);
});

test("없는 상품 ID와 잘못된 수량만 빼고 복원", () => {
  const fakeStorage = createFakeStorage();
  saveCart(fakeStorage, [
    { productId: "P01", quantity: 2 },
    { productId: "P99", quantity: 1 },
    { productId: "P02", quantity: -5 },
  ]);

  assert.deepEqual(loadCart(fakeStorage, products), {
    cart: [{ productId: "P01", quantity: 2 }],
    warning: "일부 항목이 올바르지 않아 제외했습니다.",
  });
});
