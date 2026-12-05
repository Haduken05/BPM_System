-- sample data so you can see something (run after schema.sql)

insert into vegetables (name, shelf_life_days) values
  ('Pechay', 3), ('Kangkong', 2), ('Lettuce', 4), ('Tomato', 6), ('Carrot', 10);

insert into variants (vegetable_id, size, quality, unit, price)
select id, 'medium', 'regular', '1 kg',
  case name when 'Pechay' then 80 when 'Kangkong' then 60 when 'Lettuce' then 180
            when 'Tomato' then 120 else 90 end
from vegetables;

insert into suki (full_name, messenger_name, address) values
  ('Maria Santos', 'Maria S.', 'Mandaluyong condo, Unit 12A'),
  ('Jose Reyes', 'Joe Reyes', 'Mandaluyong condo, Unit 5C');

insert into cycles (week_start) values (date_trunc('week', current_date)::date);
