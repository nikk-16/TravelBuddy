-- TravelBuddy Database Initialization
-- This runs once when the MySQL container is first created

CREATE DATABASE IF NOT EXISTS travelbuddy
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE travelbuddy;

-- Grant privileges
GRANT ALL PRIVILEGES ON travelbuddy.* TO 'tb_user'@'%';
FLUSH PRIVILEGES;
