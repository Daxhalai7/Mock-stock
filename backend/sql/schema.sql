CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(180) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('participant', 'admin')),
  balance NUMERIC(14,2) NOT NULL DEFAULT 1000000,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stocks (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) UNIQUE NOT NULL,
  current_price NUMERIC(14,2) NOT NULL CHECK (current_price > 0),
  price_change NUMERIC(7,2) NOT NULL DEFAULT 0,
  demand_volume INT NOT NULL DEFAULT 0,
  supply_volume INT NOT NULL DEFAULT 0,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS transactions (
  id SERIAL PRIMARY KEY,
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  stock_id INT REFERENCES stocks(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('buy', 'sell')),
  qty INT NOT NULL CHECK (qty > 0),
  price NUMERIC(14,2) NOT NULL CHECK (price > 0),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS portfolio (
  user_id INT REFERENCES users(id) ON DELETE CASCADE,
  stock_id INT REFERENCES stocks(id) ON DELETE CASCADE,
  quantity INT NOT NULL DEFAULT 0,
  avg_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, stock_id)
);
