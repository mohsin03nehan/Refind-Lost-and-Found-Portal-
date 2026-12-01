-- ============================================================================
-- ReFind — Phase 2, Migration 006: Seed categories
-- ----------------------------------------------------------------------------
-- The 9 reference categories from the project brief (descriptions match
-- the frontend labels in src/lib/constants.ts). This is reference data,
-- not sample/fake application data. Safe to re-run: existing names are
-- left untouched.
-- ============================================================================

insert into public.categories (name, description)
values
  ('Electronics',          'Phones, laptops, chargers and gadgets'),
  ('Documents',            'ID cards, certificates and papers'),
  ('Wallets and Money',    'Wallets, cash and bank cards'),
  ('Bags',                 'Backpacks, handbags and luggage'),
  ('Keys',                 'House, hostel and vehicle keys'),
  ('Clothing',             'Jackets, uniforms and other wear'),
  ('Accessories',          'Watches, jewellery, glasses and more'),
  ('Books and Stationery', 'Books, notebooks and supplies'),
  ('Other',                'Anything that does not fit above')
on conflict (name) do nothing;
