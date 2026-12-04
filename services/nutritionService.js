function calculateEntries(connection, userId, entries, callback) {
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 30) {
    return callback(new Error('Add between 1 and 30 food items.'));
  }

  const ids = entries.map((entry) => Number(entry.food_id));
  if (ids.some((id) => !Number.isInteger(id) || id < 1)) {
    return callback(new Error('Choose a valid food for every item.'));
  }

  connection.query(
    'SELECT id, owner_id, calories, protein_g, carbohydrates_g, fat_g, fibre_g FROM foods WHERE id IN (?) AND (owner_id IS NULL OR owner_id = ?)',
    [ids, userId],
    (error, foods) => {
      if (error) return callback(error);
      const byId = new Map(foods.map((food) => [Number(food.id), food]));
      const calculated = [];

      for (const entry of entries) {
        const food = byId.get(Number(entry.food_id));
        const quantity = Number(entry.quantity);
        if (!food || !Number.isFinite(quantity) || quantity <= 0 || quantity > 1000) {
          return callback(new Error('One or more food items or quantities are invalid.'));
        }
        calculated.push({
          food_id: food.id,
          quantity,
          calories: Number(food.calories) * quantity,
          protein_g: Number(food.protein_g) * quantity,
          carbohydrates_g: Number(food.carbohydrates_g) * quantity,
          fat_g: Number(food.fat_g) * quantity,
          fibre_g: Number(food.fibre_g) * quantity
        });
      }
      callback(null, calculated);
    }
  );
}

module.exports = { calculateEntries };
