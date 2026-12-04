const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateEntries } = require('../services/nutritionService');

const foodRows = [
  { id: 1, owner_id: null, calories: 100, protein_g: 4, carbohydrates_g: 18, fat_g: 1, fibre_g: 3 },
  { id: 2, owner_id: 7, calories: 80, protein_g: 6, carbohydrates_g: 10, fat_g: 2, fibre_g: 2 },
  { id: 3, owner_id: 9, calories: 120, protein_g: 8, carbohydrates_g: 15, fat_g: 3, fibre_g: 4 }
];

function fakeConnection() {
  return {
    query(sql, values, callback) {
      const [ids, userId] = values;
      const visibleFoods = foodRows.filter((food) =>
        ids.map(Number).includes(Number(food.id)) &&
        (food.owner_id === null || Number(food.owner_id) === Number(userId))
      );
      callback(null, visibleFoods);
    }
  };
}

function calculate(userId, entries) {
  return new Promise((resolve, reject) => {
    calculateEntries(fakeConnection(), userId, entries, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
}

test('calculates nutrients from serving quantities on the server', async () => {
  const result = await calculate(7, [{ food_id: 1, quantity: 1.5 }, { food_id: 2, quantity: 2 }]);
  assert.deepEqual(result.map((entry) => entry.calories), [150, 160]);
  assert.deepEqual(result.map((entry) => entry.protein_g), [6, 12]);
  assert.equal(result[1].fibre_g, 4);
});

test('rejects foods belonging to another user', async () => {
  await assert.rejects(calculate(7, [{ food_id: 3, quantity: 1 }]), /food items or quantities are invalid/);
});

test('rejects empty meals and invalid portions', async () => {
  await assert.rejects(calculate(7, []), /Add between 1 and 30 food items/);
  await assert.rejects(calculate(7, [{ food_id: 1, quantity: 0 }]), /food items or quantities are invalid/);
});
