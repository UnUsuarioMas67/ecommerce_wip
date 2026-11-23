-- ============================================================================
-- E-commerce mock dataset - combined seed
-- 12 users (10 clients + 2 admins), 15 addresses, 8 categories, 48 products.
-- All users share the password "12345678".
-- product_images rows are intentionally omitted: the seed script creates them
-- after uploading the files in ./images to Supabase Storage.
-- Apply with: psql "$DATABASE_URL" -f seed/seed.sql
-- ============================================================================

-- 01 - users
-- Mock users: 10 clients + 2 admins.
-- Every password_hash is the scrypt hash of the exact password "12345678".
-- Generated for local/dev seeding; not created by the application's registration flow.
INSERT INTO "users"
  ("id", "first_name", "last_name", "email", "password_hash", "role", "is_active", "token_version", "phone_number", "birth_date")
VALUES
  ('10000000-0000-4000-8000-000000000001', 'Emily', 'Carter', 'emily.carter@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550101', '1992-04-14'),
  ('10000000-0000-4000-8000-000000000002', 'James', 'Miller', 'james.miller@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550102', '1988-09-23'),
  ('10000000-0000-4000-8000-000000000003', 'Sofia', 'Rodriguez', 'sofia.rodriguez@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550103', '1995-01-07'),
  ('10000000-0000-4000-8000-000000000004', 'Liam', 'Wilson', 'liam.wilson@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550104', '1990-11-30'),
  ('10000000-0000-4000-8000-000000000005', 'Olivia', 'Chen', 'olivia.chen@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550105', '1997-06-18'),
  ('10000000-0000-4000-8000-000000000006', 'Noah', 'Brown', 'noah.brown@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550106', '1985-03-12'),
  ('10000000-0000-4000-8000-000000000007', 'Ava', 'Thompson', 'ava.thompson@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550107', '1993-08-05'),
  ('10000000-0000-4000-8000-000000000008', 'Ethan', 'Davis', 'ethan.davis@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550108', '1999-02-27'),
  ('10000000-0000-4000-8000-000000000009', 'Mia', 'Martinez', 'mia.martinez@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550109', '1991-12-09'),
  ('10000000-0000-4000-8000-00000000000a', 'Lucas', 'Anderson', 'lucas.anderson@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'client', true, 0, '+12025550110', '1987-07-21'),
  ('20000000-0000-4000-8000-000000000001', 'Alex', 'Morgan', 'alex.morgan@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'admin', true, 0, '+12025550111', '1984-05-16'),
  ('20000000-0000-4000-8000-000000000002', 'Priya', 'Patel', 'priya.patel@example.com', 'scrypt$32768$8$3$gTPlESRTMvw6wlA3DuLimg==$D4pcJbZ12DzNwMeHwT7MUttMT9r/EK9qQ5vBoWcqrVE=', 'admin', true, 0, '+12025550112', '1989-10-03');

-- 02 - addresses
-- 1-2 addresses per client user (15 total). Admins have none.
-- The first address of each client with two is marked as the default.
INSERT INTO "addresses"
  ("id", "user_id", "label", "recipient", "line1", "line2", "city", "region", "postal_code", "country", "phone_number", "is_default")
VALUES
  ('50000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Home', 'Emily Carter', '742 Evergreen Terrace', 'Apt 3B', 'Springfield', 'IL', '62704', 'US', '+12025550101', true),
  ('50000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000001', 'Work', 'Emily Carter', '200 Technology Parkway', 'Suite 410', 'Chicago', 'IL', '60601', 'US', '+12025550101', false),
  ('50000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000002', 'Home', 'James Miller', '18 Maple Street', NULL, 'Austin', 'TX', '78701', 'US', '+12025550102', true),
  ('50000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000002', 'Work', 'James Miller', '600 Congress Avenue', 'Floor 12', 'Austin', 'TX', '78701', 'US', '+12025550102', false),
  ('50000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000003', 'Home', 'Sofia Rodriguez', '91 Sunset Boulevard', NULL, 'Los Angeles', 'CA', '90026', 'US', '+12025550103', true),
  ('50000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000003', 'Work', 'Sofia Rodriguez', '350 Grand Avenue', 'Suite 900', 'Los Angeles', 'CA', '90071', 'US', '+12025550103', false),
  ('50000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000004', 'Home', 'Liam Wilson', '45 Beacon Hill Road', NULL, 'Boston', 'MA', '02108', 'US', '+12025550104', true),
  ('50000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000004', 'Work', 'Liam Wilson', '125 High Street', 'Floor 6', 'Boston', 'MA', '02110', 'US', '+12025550104', false),
  ('50000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000005', 'Home', 'Olivia Chen', '312 Cedar Lane', NULL, 'Seattle', 'WA', '98101', 'US', '+12025550105', true),
  ('50000000-0000-4000-8000-00000000000a', '10000000-0000-4000-8000-000000000005', 'Work', 'Olivia Chen', '1201 4th Avenue', 'Suite 2200', 'Seattle', 'WA', '98101', 'US', '+12025550105', false),
  ('50000000-0000-4000-8000-00000000000b', '10000000-0000-4000-8000-000000000006', 'Home', 'Noah Brown', '77 Oak Avenue', NULL, 'Denver', 'CO', '80202', 'US', '+12025550106', true),
  ('50000000-0000-4000-8000-00000000000c', '10000000-0000-4000-8000-000000000007', 'Home', 'Ava Thompson', '23 River Road', NULL, 'Portland', 'OR', '97201', 'US', '+12025550107', true),
  ('50000000-0000-4000-8000-00000000000d', '10000000-0000-4000-8000-000000000008', 'Home', 'Ethan Davis', '158 Pine Street', NULL, 'Miami', 'FL', '33101', 'US', '+12025550108', true),
  ('50000000-0000-4000-8000-00000000000e', '10000000-0000-4000-8000-000000000009', 'Home', 'Mia Martinez', '64 Birch Court', NULL, 'Phoenix', 'AZ', '85004', 'US', '+12025550109', true),
  ('50000000-0000-4000-8000-00000000000f', '10000000-0000-4000-8000-00000000000a', 'Home', 'Lucas Anderson', '405 Lakeview Drive', NULL, 'Atlanta', 'GA', '30301', 'US', '+12025550110', true);

-- 03 - categories
-- 8 flat product categories (no parent categories).
INSERT INTO "categories" ("id", "name", "slug", "parent_id")
VALUES
  ('30000000-0000-4000-8000-000000000001', 'Mouses', 'mouses', NULL),
  ('30000000-0000-4000-8000-000000000002', 'Keyboards', 'keyboards', NULL),
  ('30000000-0000-4000-8000-000000000003', 'Headphones', 'headphones', NULL),
  ('30000000-0000-4000-8000-000000000004', 'Gamepads', 'gamepads', NULL),
  ('30000000-0000-4000-8000-000000000005', 'USB Sticks', 'usb-sticks', NULL),
  ('30000000-0000-4000-8000-000000000006', 'Mousepads', 'mousepads', NULL),
  ('30000000-0000-4000-8000-000000000007', 'Monitors', 'monitors', NULL),
  ('30000000-0000-4000-8000-000000000008', 'Webcams', 'webcams', NULL);

-- 04 - products
-- 6 products per category (48 total). Prices are integer cents.
-- "description"/"price_cents"/"stock" satisfy the shared Zod product schema.
INSERT INTO "products"
  ("id", "name", "sku", "description", "price_cents", "stock", "category_id")
VALUES
  ('40000000-0000-4000-8000-000000000001', 'Logitech MX Master 3S', 'MOU-001', 'Flagship ergonomic wireless mouse with MagSpeed scrolling and 8K DPI tracking.', 9999, 34, '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000002', 'Logitech G PRO X Superlight', 'MOU-002', 'Ultra-lightweight 63 g wireless gaming mouse with HERO 2 sensor.', 14900, 18, '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000003', 'Razer DeathAdder V3', 'MOU-003', 'Legendary ergonomic shape, 30K DPI optical sensor and 90M-click switches.', 6999, 42, '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000004', 'SteelSeries Sensei 310', 'MOU-004', 'Ambidextrous gaming mouse with TrueMove3 1:1 tracking.', 4999, 27, '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000005', 'Corsair M65 RGB Elite', 'MOU-005', 'Tunable FPS mouse with aluminium frame and adjustable weight system.', 5999, 21, '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000006', 'Microsoft Sculpt Ergonomic Mouse', 'MOU-006', 'Domed ergonomic design that keeps the wrist in a natural position.', 3999, 55, '30000000-0000-4000-8000-000000000001'),
  ('40000000-0000-4000-8000-000000000007', 'Keychron K8 Pro', 'KEY-001', 'Tenkeyless hot-swappable mechanical keyboard with QMK/VIA support.', 10900, 16, '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000008', 'Logitech MX Keys', 'KEY-002', 'Low-profile backlit wireless keyboard with smart backlighting.', 9999, 29, '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-000000000009', 'Razer BlackWidow V4', 'KEY-003', 'Full-size mechanical gaming keyboard with translucent side underglow.', 18999, 12, '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-00000000000a', 'Corsair K70 RGB MK.2', 'KEY-004', 'Durable mechanical keyboard with per-key RGB and dedicated media keys.', 16999, 14, '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-00000000000b', 'Ducky One 2 Mini', 'KEY-005', '60% mechanical keyboard with double-shot PBT keycaps.', 11900, 9, '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-00000000000c', 'Microsoft Surface Keyboard', 'KEY-006', 'Slim wireless keyboard with a premium aluminium finish.', 7999, 38, '30000000-0000-4000-8000-000000000002'),
  ('40000000-0000-4000-8000-00000000000d', 'Sony WH-1000XM5', 'HDP-001', 'Industry-leading noise cancelling with 30-hour battery life.', 34999, 20, '30000000-0000-4000-8000-000000000003'),
  ('40000000-0000-4000-8000-00000000000e', 'Bose QuietComfort 45', 'HDP-002', 'Comfortable over-ear headphones with adjustable noise cancellation.', 27999, 23, '30000000-0000-4000-8000-000000000003'),
  ('40000000-0000-4000-8000-00000000000f', 'Sennheiser HD 660S', 'HDP-003', 'Audiophile open-back headphones with detailed, natural sound.', 44999, 8, '30000000-0000-4000-8000-000000000003'),
  ('40000000-0000-4000-8000-000000000010', 'Audio-Technica ATH-M50x', 'HDP-004', 'Studio monitor headphones with exceptional clarity and deep bass.', 14999, 31, '30000000-0000-4000-8000-000000000003'),
  ('40000000-0000-4000-8000-000000000011', 'Razer BlackShark V2', 'HDP-005', 'Esports headset with THX spatial audio and a lightweight build.', 9999, 26, '30000000-0000-4000-8000-000000000003'),
  ('40000000-0000-4000-8000-000000000012', 'HyperX Cloud II', 'HDP-006', '7.1 surround sound gaming headset with memory-foam earcups.', 8999, 40, '30000000-0000-4000-8000-000000000003'),
  ('40000000-0000-4000-8000-000000000013', 'Xbox Wireless Controller', 'GMP-001', 'Official wireless controller with textured grips and impulse triggers.', 5999, 45, '30000000-0000-4000-8000-000000000004'),
  ('40000000-0000-4000-8000-000000000014', 'PlayStation 5 DualSense', 'GMP-002', 'Haptic feedback and adaptive triggers in an iconic design.', 6999, 37, '30000000-0000-4000-8000-000000000004'),
  ('40000000-0000-4000-8000-000000000015', 'Logitech F310', 'GMP-003', 'Wired PC gamepad with a familiar console-style layout.', 2499, 60, '30000000-0000-4000-8000-000000000004'),
  ('40000000-0000-4000-8000-000000000016', 'Razer Wolverine V2', 'GMP-004', 'Mecha-action buttons and remappable controls for competitive play.', 12999, 11, '30000000-0000-4000-8000-000000000004'),
  ('40000000-0000-4000-8000-000000000017', 'Nintendo Switch Pro Controller', 'GMP-005', 'Wireless controller with HD rumble and motion controls.', 7499, 22, '30000000-0000-4000-8000-000000000004'),
  ('40000000-0000-4000-8000-000000000018', '8BitDo Ultimate Controller', 'GMP-006', 'Hall-effect sticks with a charging dock for PC and Switch.', 6999, 19, '30000000-0000-4000-8000-000000000004'),
  ('40000000-0000-4000-8000-000000000019', 'SanDisk Cruzer Blade 32GB', 'USB-001', 'Compact 32 GB USB 2.0 drive for everyday file storage.', 899, 120, '30000000-0000-4000-8000-000000000005'),
  ('40000000-0000-4000-8000-00000000001a', 'Kingston DataTraveler 100 G3', 'USB-002', 'Reliable USB 3.0 drive with a capless sliding design.', 1099, 95, '30000000-0000-4000-8000-000000000005'),
  ('40000000-0000-4000-8000-00000000001b', 'Samsung BAR Plus 64GB', 'USB-003', 'Sleek 64 GB USB 3.1 drive with a metal keyring body.', 1999, 68, '30000000-0000-4000-8000-000000000005'),
  ('40000000-0000-4000-8000-00000000001c', 'Corsair Voyager GTX 128GB', 'USB-004', 'High-speed 128 GB USB 3.1 drive with hardware encryption.', 8999, 15, '30000000-0000-4000-8000-000000000005'),
  ('40000000-0000-4000-8000-00000000001d', 'Lexar JumpDrive S75', 'USB-005', 'Portable USB 3.0 drive for fast file transfers.', 1299, 74, '30000000-0000-4000-8000-000000000005'),
  ('40000000-0000-4000-8000-00000000001e', 'Transcend JetFlash 790', 'USB-006', 'Affordable USB 3.0 flash drive in a compact form factor.', 999, 88, '30000000-0000-4000-8000-000000000005'),
  ('40000000-0000-4000-8000-00000000001f', 'Logitech G640', 'PAD-001', 'Large cloth gaming surface tuned for optical sensors.', 2999, 50, '30000000-0000-4000-8000-000000000006'),
  ('40000000-0000-4000-8000-000000000020', 'Razer Gigantus V2', 'PAD-002', 'Thick, textured cloth pad with a non-slip rubber base.', 3499, 44, '30000000-0000-4000-8000-000000000006'),
  ('40000000-0000-4000-8000-000000000021', 'SteelSeries QcK', 'PAD-003', 'The classic esports cloth surface for precise tracking.', 1999, 80, '30000000-0000-4000-8000-000000000006'),
  ('40000000-0000-4000-8000-000000000022', 'Corsair MM300', 'PAD-004', 'Anti-fray edge cloth pad with a tight, smooth weave.', 2499, 65, '30000000-0000-4000-8000-000000000006'),
  ('40000000-0000-4000-8000-000000000023', 'Artisan Zero Soft', 'PAD-005', 'Japanese-made control-oriented cloth pad with a soft base.', 4499, 17, '30000000-0000-4000-8000-000000000006'),
  ('40000000-0000-4000-8000-000000000024', 'HyperX Fury S Pro', 'PAD-006', 'Large stitched-edge gaming pad with a smooth glide.', 2799, 52, '30000000-0000-4000-8000-000000000006'),
  ('40000000-0000-4000-8000-000000000025', 'Dell UltraSharp U2723QE', 'MON-001', '27" 4K IPS Black display with 98% DCI-P3 coverage.', 74999, 7, '30000000-0000-4000-8000-000000000007'),
  ('40000000-0000-4000-8000-000000000026', 'LG UltraGear 27GP850', 'MON-002', '27" QHD Nano IPS gaming monitor with 180 Hz refresh rate.', 44999, 13, '30000000-0000-4000-8000-000000000007'),
  ('40000000-0000-4000-8000-000000000027', 'Samsung Odyssey G5', 'MON-003', '32" QHD curved gaming display with a 165 Hz refresh rate.', 29999, 18, '30000000-0000-4000-8000-000000000007'),
  ('40000000-0000-4000-8000-000000000028', 'ASUS ROG Swift PG279Q', 'MON-004', '27" QHD IPS gaming monitor with G-SYNC and 165 Hz.', 64999, 6, '30000000-0000-4000-8000-000000000007'),
  ('40000000-0000-4000-8000-000000000029', 'BenQ PD2700U', 'MON-005', '27" 4K IPS display with factory-calibrated colour for designers.', 39999, 10, '30000000-0000-4000-8000-000000000007'),
  ('40000000-0000-4000-8000-00000000002a', 'AOC 24G2', 'MON-006', '24" FHD IPS gaming display with a 144 Hz refresh rate.', 17999, 25, '30000000-0000-4000-8000-000000000007'),
  ('40000000-0000-4000-8000-00000000002b', 'Logitech C920x', 'WBC-001', '1080p webcam with autofocus and dual stereo microphones.', 6999, 48, '30000000-0000-4000-8000-000000000008'),
  ('40000000-0000-4000-8000-00000000002c', 'Logitech Brio 4K', 'WBC-002', '4K webcam with HDR, autofocus and Windows Hello support.', 19999, 14, '30000000-0000-4000-8000-000000000008'),
  ('40000000-0000-4000-8000-00000000002d', 'Razer Kiyo', 'WBC-003', '1080p streaming webcam with a built-in adjustable ring light.', 9999, 30, '30000000-0000-4000-8000-000000000008'),
  ('40000000-0000-4000-8000-00000000002e', 'Elgato Facecam', 'WBC-004', '1080p60 webcam with a premium lens and manual focus control.', 14999, 12, '30000000-0000-4000-8000-000000000008'),
  ('40000000-0000-4000-8000-00000000002f', 'Microsoft LifeCam HD-3000', 'WBC-005', 'Affordable 720p webcam with noise-cancelling microphone.', 3999, 57, '30000000-0000-4000-8000-000000000008'),
  ('40000000-0000-4000-8000-000000000030', 'Anker PowerConf C200', 'WBC-006', '2K webcam with AI noise cancellation and auto framing.', 8999, 26, '30000000-0000-4000-8000-000000000008');
