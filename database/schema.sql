CREATE DATABASE IF NOT EXISTS sndms_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE sndms_db;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id INT UNSIGNED NOT NULL,
  date_of_birth DATE NULL,
  height_cm DECIMAL(5,2) NULL,
  current_weight_kg DECIMAL(5,2) NULL,
  activity_level ENUM('sedentary','light','moderate','active','very_active') NOT NULL DEFAULT 'moderate',
  dietary_preferences VARCHAR(255) NULL,
  water_target_ml INT UNSIGNED NOT NULL DEFAULT 2000,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS nutrition_goals (
  user_id INT UNSIGNED NOT NULL,
  calories DECIMAL(8,2) NOT NULL DEFAULT 2000,
  protein_g DECIMAL(7,2) NOT NULL DEFAULT 75,
  carbohydrates_g DECIMAL(7,2) NOT NULL DEFAULT 250,
  fat_g DECIMAL(7,2) NOT NULL DEFAULT 65,
  fibre_g DECIMAL(7,2) NOT NULL DEFAULT 25,
  target_weight_kg DECIMAL(5,2) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id),
  CONSTRAINT fk_goals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS foods (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  owner_id INT UNSIGNED NULL,
  name VARCHAR(120) NOT NULL,
  category VARCHAR(60) NOT NULL DEFAULT 'Other',
  serving_quantity DECIMAL(8,2) NOT NULL DEFAULT 100,
  serving_unit VARCHAR(30) NOT NULL DEFAULT 'g',
  calories DECIMAL(8,2) NOT NULL DEFAULT 0,
  protein_g DECIMAL(7,2) NOT NULL DEFAULT 0,
  carbohydrates_g DECIMAL(7,2) NOT NULL DEFAULT 0,
  fat_g DECIMAL(7,2) NOT NULL DEFAULT 0,
  fibre_g DECIMAL(7,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_food_name (name),
  KEY idx_food_owner (owner_id),
  CONSTRAINT fk_foods_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS meals (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  meal_date DATE NOT NULL,
  meal_type ENUM('breakfast','lunch','dinner','snack') NOT NULL,
  notes VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_meals_user_date (user_id, meal_date),
  CONSTRAINT fk_meals_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS meal_entries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  meal_id BIGINT UNSIGNED NOT NULL,
  food_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(8,2) NOT NULL,
  calories DECIMAL(9,2) NOT NULL,
  protein_g DECIMAL(8,2) NOT NULL,
  carbohydrates_g DECIMAL(8,2) NOT NULL,
  fat_g DECIMAL(8,2) NOT NULL,
  fibre_g DECIMAL(8,2) NOT NULL,
  PRIMARY KEY (id),
  KEY idx_entries_meal (meal_id),
  CONSTRAINT fk_entries_meal FOREIGN KEY (meal_id) REFERENCES meals(id) ON DELETE CASCADE,
  CONSTRAINT fk_entries_food FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS meal_plans (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  plan_date DATE NOT NULL,
  meal_type ENUM('breakfast','lunch','dinner','snack') NOT NULL,
  food_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(8,2) NOT NULL,
  notes VARCHAR(300) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_plans_user_date (user_id, plan_date),
  CONSTRAINT fk_plans_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_plans_food FOREIGN KEY (food_id) REFERENCES foods(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS water_records (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  recorded_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  amount_ml INT UNSIGNED NOT NULL,
  PRIMARY KEY (id),
  KEY idx_water_user_time (user_id, recorded_at),
  CONSTRAINT fk_water_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS weight_records (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  recorded_on DATE NOT NULL,
  weight_kg DECIMAL(5,2) NOT NULL,
  notes VARCHAR(300) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_weight_user_date (user_id, recorded_on),
  CONSTRAINT fk_weight_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS nutrition_insights (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id INT UNSIGNED NOT NULL,
  insight_date DATE NOT NULL,
  insight_type VARCHAR(40) NOT NULL,
  message VARCHAR(300) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_insights_user_date (user_id, insight_date),
  CONSTRAINT fk_insights_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;
