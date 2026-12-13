-- 100k users and 100k rooms for bench/bench.mjs. Run on an empty, migrated, throwaway database only.
-- Every user's password is secret12.
insert into address (address_name, lat, lng, is_user)
  select 'address ' || g, 27.7, 85.3, true from generate_series(1, 100000) g;
insert into citizenship_details (number)
  select 'bench-' || g from generate_series(1, 100000) g;
insert into users (username, first_name, last_name, address_id, citizenship_id, email, password, phone_number)
  select 'bench' || g, 'a', 'b', g, g, 'bench' || g || '@example.com',
         '$2b$10$rNc2E0USkCPWwB4j6VeRNO5fgT2.vshOy3C6ENnNkaAOdFmd1TslC', '98' || lpad(g::text, 8, '0')
  from generate_series(1, 100000) g;
insert into rooms (room_name, description, address_id, user_id, phone_number, price)
  select 'room ' || md5(g::text), 'description', g, g, '98' || lpad(g::text, 8, '0'), 1000 + g % 5000
  from generate_series(1, 100000) g;
analyze;
