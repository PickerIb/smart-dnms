USE sndms_db;

INSERT INTO foods
  (owner_id, name, category, serving_quantity, serving_unit, calories, protein_g, carbohydrates_g, fat_g, fibre_g)
VALUES
  (NULL, 'Isombe (cassava leaves)', 'Rwandan', 100, 'g', 112, 6.0, 12.0, 4.5, 5.2),
  (NULL, 'Ibishyimbo (beans)', 'Rwandan', 100, 'g', 127, 8.7, 22.8, 0.5, 6.4),
  (NULL, 'Ugali (maize)', 'Rwandan', 100, 'g', 146, 3.2, 31.5, 0.8, 1.8),
  (NULL, 'Sweet potato, boiled', 'Rwandan', 100, 'g', 86, 1.6, 20.1, 0.1, 3.0),
  (NULL, 'Matoke (cooked plantain)', 'Rwandan', 100, 'g', 116, 1.3, 31.2, 0.4, 2.3),
  (NULL, 'Avocado', 'Fruit', 100, 'g', 160, 2.0, 8.5, 14.7, 6.7),
  (NULL, 'Egg, boiled', 'Protein', 1, 'egg', 78, 6.3, 0.6, 5.3, 0),
  (NULL, 'Chicken breast, grilled', 'Protein', 100, 'g', 165, 31.0, 0, 3.6, 0),
  (NULL, 'Rice, cooked', 'Grains', 100, 'g', 130, 2.7, 28.2, 0.3, 0.4),
  (NULL, 'Banana', 'Fruit', 1, 'medium', 105, 1.3, 27.0, 0.4, 3.1),
  (NULL, 'Plain yoghurt', 'Dairy', 100, 'g', 61, 3.5, 4.7, 3.3, 0),
  (NULL, 'Oats, cooked', 'Grains', 100, 'g', 71, 2.5, 12.0, 1.5, 1.7),
  (NULL, 'Broccoli, steamed', 'Vegetables', 100, 'g', 35, 2.4, 7.2, 0.4, 3.3),
  (NULL, 'Milk, whole', 'Dairy', 100, 'ml', 61, 3.2, 4.8, 3.3, 0),
  (NULL, 'Peanuts, roasted', 'Nuts & seeds', 30, 'g', 170, 7.0, 5.0, 14.5, 2.5);
