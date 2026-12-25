CREATE TABLE IF NOT EXISTS rate_limits (client_id CHAR(64), minute_bucket BIGINT, requests INT NOT NULL, PRIMARY KEY(client_id,minute_bucket));
CREATE TABLE IF NOT EXISTS chats (id BIGINT AUTO_INCREMENT PRIMARY KEY, model VARCHAR(40), question VARCHAR(500), answer TEXT, created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP);
