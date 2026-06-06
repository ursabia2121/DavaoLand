-- =============================================================================
-- RESTATE — Full database setup for XAMPP / phpMyAdmin
-- Paste this entire file into SQL tab (or mysql CLI) after starting MySQL.
--
-- Code references:
--   DB name: client/src/ui/database/config.php  ($db = "restate")
--   Listing tables: saleclients, rentclients (AllClients, GetClients, UpdateClient, DeleteClient)
--   TypeClient values: 'Sale' (sell listings) | 'Rent' — UI may say "Sell"; DB stores Sale.
--   Public sale APIs: GetFeaturedSaleListings.php, GetSaleListingDetails.php → saleclients only,
--                      filtered with TypeClient = 'Sale'
--   Admin login: client/src/ui/database/admin_schema.sql columns (Firstname, Lastname, Email, Password)
-- =============================================================================

CREATE DATABASE IF NOT EXISTS restate
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE restate;

-- -----------------------------------------------------------------------------
-- Admin (AdminLogin.php — password_verify)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  Firstname VARCHAR(100) NOT NULL,
  Lastname VARCHAR(100) NOT NULL,
  Phone VARCHAR(15) NULL,
  Email VARCHAR(255) NOT NULL,
  Password VARCHAR(255) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_admin_email (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Sample admin — password plain text: ChangeMe123!
-- Regenerate:  php -r "echo password_hash('YourPassword', PASSWORD_DEFAULT);"
-- If Email already exists, skip this INSERT or change the address.
INSERT INTO admin (Firstname, Lastname, Email, Password) VALUES
  ('Admin', 'User', 'admin@example.com', '$2y$10$qd7rrLno5BBqsNwYLhw4lOcvaWBAkO5xvFZjh7Zj3FDnXA3ny6EkK');

-- -----------------------------------------------------------------------------
-- Listing tables: identical columns (AllClients.php inserts the same keys into both)
-- Rows in saleclients should use TypeClient = 'Sale'; rentclients use TypeClient = 'Rent'.
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS saleclients (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  OwnersFName VARCHAR(50) NOT NULL,
  OwnersLName VARCHAR(50) NOT NULL,
  OwnersContact VARCHAR(20) NULL,
  OwnersEmail VARCHAR(100) NOT NULL,
  UserAccountId INT UNSIGNED NULL DEFAULT NULL,
  TypeClient VARCHAR(20) NOT NULL,
  Bedroom INT NULL,
  Rooms INT NULL,
  CR INT NULL,
  LotSize INT NULL,
  LotSizeUnit VARCHAR(30) NULL,
  PropertyType VARCHAR(50) NULL,
  Purok VARCHAR (50) NULL,
  Baranggay VARCHAR(100) NULL,
  City VARCHAR(100) NOT NULL,
  Province VARCHAR(100) NULL,
  ZipCode VARCHAR(10) NULL,
  FeaturedImage VARCHAR(255) NULL,
  FeaturedListing TINYINT UNSIGNED NOT NULL DEFAULT 0,
  Sold VARCHAR(10) NULL DEFAULT NULL,
  Status VARCHAR(20) NULL DEFAULT 'Approved',
  StatusRemarks TEXT NULL,
  Gallery1 VARCHAR(255) NULL,
  Gallery2 VARCHAR(255) NULL,
  Gallery3 VARCHAR(255) NULL,
  Gallery4 VARCHAR(255) NULL,
  Gallery5 VARCHAR(255) NULL,
  Gallery6 VARCHAR(255) NULL,
  LotPapers VARCHAR(255) NULL,
  Features1 VARCHAR(255) NULL,
  Features2 VARCHAR(255) NULL,
  Features3 VARCHAR(255) NULL,
  Features4 VARCHAR(255) NULL,
  Features5 VARCHAR(255) NULL,
  Features6 VARCHAR(255) NULL,
  Features7 VARCHAR(255) NULL,
  Features8 VARCHAR(255) NULL,
  FullAddress VARCHAR(255) NULL,
  LotPrice DECIMAL(15,2) NULL,
  GpsLocation VARCHAR(255) NULL,
  CreatedOn TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  LastActivity TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_sale_type_featured (TypeClient, FeaturedListing),
  KEY idx_sale_email_type (OwnersEmail, TypeClient),
  KEY idx_sale_user_account (UserAccountId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rentclients (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  OwnersFName VARCHAR(50) NOT NULL,
  OwnersLName VARCHAR(50) NOT NULL,
  OwnersContact VARCHAR(20) NULL,
  OwnersEmail VARCHAR(100) NOT NULL,
  UserAccountId INT UNSIGNED NULL DEFAULT NULL,
  TypeClient VARCHAR(20) NOT NULL,
  Bedroom INT NULL,
  Rooms INT NULL,
  CR INT NULL,
  LotSize INT NULL,
  LotSizeUnit VARCHAR(30) NULL,
  PropertyType VARCHAR(50) NULL,
  AvailableUnits INT UNSIGNED NOT NULL DEFAULT 1,
  MaxPerson INT UNSIGNED NOT NULL DEFAULT 1,
  Purok VARCHAR (50) NULL,
  Baranggay VARCHAR(100) NULL,
  City VARCHAR(100) NOT NULL,
  Province VARCHAR(100) NULL,
  ZipCode VARCHAR(10) NULL,
  FeaturedImage VARCHAR(255) NULL,
  FeaturedListing TINYINT UNSIGNED NOT NULL DEFAULT 0,
  Gallery1 VARCHAR(255) NULL,
  Gallery2 VARCHAR(255) NULL,
  Gallery3 VARCHAR(255) NULL,
  Gallery4 VARCHAR(255) NULL,
  Gallery5 VARCHAR(255) NULL,
  Gallery6 VARCHAR(255) NULL,
  LotPapers VARCHAR(255) NULL,
  Features1 VARCHAR(255) NULL,
  Features2 VARCHAR(255) NULL,
  Features3 VARCHAR(255) NULL,
  Features4 VARCHAR(255) NULL,
  Features5 VARCHAR(255) NULL,
  Features6 VARCHAR(255) NULL,
  Features7 VARCHAR(255) NULL,
  Features8 VARCHAR(255) NULL,
  FullAddress VARCHAR(255) NULL,
  LotPrice DECIMAL(15,2) NULL,
  GpsLocation VARCHAR(255) NULL,
  CreatedOn TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  LastActivity TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (id),
  KEY idx_rent_type (TypeClient),
  KEY idx_rent_email_type (OwnersEmail, TypeClient),
  KEY idx_rent_user_account (UserAccountId)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Registered site users (UserRegister / UserLogin / UserSettings)
-- OwnersContact must be VARCHAR: phone values exceed 32-bit INT (see migrate_user_OwnersContact_to_varchar.sql).
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user` (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  OwnersFName VARCHAR(50) NOT NULL,
  OwnersLName VARCHAR(50) NOT NULL,
  OwnersContact VARCHAR(32) NOT NULL,
  OwnersEmail VARCHAR(100) NOT NULL,
  OwnersPassword VARCHAR(255) NOT NULL,
  EmailVerified TINYINT(1) NOT NULL DEFAULT 1,
  VerificationCode VARCHAR(255) NULL DEFAULT NULL,
  VerificationExpires DATETIME NULL DEFAULT NULL,
  PhoneVerified TINYINT(1) NOT NULL DEFAULT 0,
  PhoneOtpHash VARCHAR(255) NULL DEFAULT NULL,
  PhoneOtpExpires DATETIME NULL DEFAULT NULL,
  ValidID VARCHAR(255) NULL DEFAULT NULL,
  SelfieWithID VARCHAR(255) NULL DEFAULT NULL,
  IDVerified TINYINT(1) NOT NULL DEFAULT 0,
  SelfieVerified TINYINT(1) NOT NULL DEFAULT 0,
  AdminVerified TINYINT(1) NOT NULL DEFAULT 0,
  VerificationRejected TINYINT(1) NOT NULL DEFAULT 0,
  VerificationRejectReason VARCHAR(500) NULL DEFAULT NULL,
  VerificationScore INT NOT NULL DEFAULT 0,
  VerificationSubmittedAt DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_user_email (OwnersEmail)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_registration_pending` (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  OwnersFName VARCHAR(50) NOT NULL,
  OwnersLName VARCHAR(50) NOT NULL,
  OwnersContact VARCHAR(32) NOT NULL,
  OwnersEmail VARCHAR(100) NOT NULL,
  OwnersPassword VARCHAR(255) NOT NULL,
  VerificationCode VARCHAR(255) NOT NULL,
  VerificationExpires DATETIME NOT NULL,
  CreatedOn TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_pending_email (OwnersEmail)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Buyer inquiries (View Details → Send inquiry; admin Mail Inquiries page)
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS mail_inquiries (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  BuyerName VARCHAR(120) NOT NULL,
  BuyerEmail VARCHAR(255) NOT NULL,
  BuyerMessage TEXT NOT NULL,
  BuyerPhone VARCHAR(20) NOT NULL,
  PropertyId INT UNSIGNED NULL DEFAULT NULL,
  PropertyType VARCHAR(100) NULL DEFAULT NULL,
  ListingKind VARCHAR(20) NOT NULL DEFAULT 'Sale',
  PropertyLabel VARCHAR(255) NULL DEFAULT NULL,
  Status VARCHAR(30) NOT NULL DEFAULT 'New',
  CreatedAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_inquiry_status (Status),
  KEY idx_inquiry_created (CreatedAt)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS visitor_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  visitor_key VARCHAR(64) NOT NULL,
  ip_address VARCHAR(45) NULL,
  session_id VARCHAR(128) NULL,
  page_path VARCHAR(500) NOT NULL DEFAULT '/',
  user_agent VARCHAR(500) NULL,
  visited_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_visitor_logs_date (visited_at),
  KEY idx_visitor_logs_key_date (visitor_key, visited_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- -----------------------------------------------------------------------------
-- Optional OTP/pending signup tables (legacy; signup uses direct user_register.php)
-- -----------------------------------------------------------------------------
-- End of setup.
