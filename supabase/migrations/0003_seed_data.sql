-- ============================================================================
-- LOCK IN EXCHANGE — SEED DATA (20 Categories, EX Rules, EX Notifications)
-- ============================================================================

INSERT INTO public.categories (slug, name_en, name_ne, sort_order, is_regulated) VALUES
  ('electronics-technology', 'Electronics and Technology', 'इलेक्ट्रोनिक्स र प्रविधि', 1, FALSE),
  ('automobiles-mobility', 'Automobiles and Mobility', 'सवारी साधन र गतिशीलता', 2, FALSE),
  ('land-property', 'Land and Property', 'जग्गा र सम्पत्ति', 3, TRUE),
  ('home-living', 'Home and Living', 'घर र जीवनशैली', 4, FALSE),
  ('fashion-accessories', 'Fashion and Accessories', 'फेसन र सामग्री', 5, FALSE),
  ('sports-fitness', 'Sports and Fitness', 'खेलकुद र फिटनेस', 6, FALSE),
  ('books-education', 'Books and Education', 'पुस्तक र शिक्षा', 7, FALSE),
  ('toys-games', 'Toys and Games', 'खेलौना र खेलहरू', 8, FALSE),
  ('agriculture-farming', 'Agriculture and Farming', 'कृषि र खेतीपाती', 9, FALSE),
  ('construction-equipment', 'Construction and Equipment', 'निर्माण र उपकरण', 10, FALSE),
  ('professional-services', 'Professional Services', 'व्यावसायिक सेवाहरू', 11, FALSE),
  ('creative-services', 'Creative Services', 'रचनात्मक सेवाहरू', 12, FALSE),
  ('it-technology-services', 'IT and Technology Services', 'आईटी र प्रविधि सेवाहरू', 13, FALSE),
  ('education-tutoring', 'Education and Tutoring', 'शिक्षा र ट्युसन', 14, FALSE),
  ('health-wellness-services', 'Health and Wellness Services', 'स्वास्थ्य र कल्याण सेवाहरू', 15, TRUE),
  ('events-entertainment', 'Events and Entertainment', 'कार्यक्रम र मनोरञ्जन', 16, FALSE),
  ('collectibles', 'Collectibles', 'सङ्ग्रहणीय वस्तुहरू', 17, FALSE),
  ('musical-instruments', 'Musical Instruments', 'संगीत वाद्ययन्त्रहरू', 18, FALSE),
  ('business-inventory', 'Business Inventory', 'व्यावसायिक सामग्री', 19, FALSE),
  ('miscellaneous', 'Miscellaneous', 'विविध', 20, FALSE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.ex_reward_rules (activity_type, points, description) VALUES
  ('exchange_completed', 100, 'Awarded to each party upon dual confirmation of a completed exchange'),
  ('event_participation', 50, 'Participating in an approved EX Changeable physical event'),
  ('school_activity', 40, 'Participating in an approved EX Changeable School activity'),
  ('referral_completed', 75, 'Referring a new user who completes a verified exchange'),
  ('community_story', 25, 'Approved exchange story or community contribution'),
  ('event_organiser', 150, 'Organising an approved community EX Changeable market')
ON CONFLICT (activity_type) DO NOTHING;

INSERT INTO public.notification_templates (template_key, title_template, body_template) VALUES
  ('new_ex', 'New EX!', 'Your new EX is sending you an offer!'),
  ('new_offer', 'New EX Proposal', 'Someone has a new EX proposal for you.'),
  ('old_ex', 'Your Old EX is Back', 'Your old EX has made a new offer!'),
  ('counteroffer', 'EX Counteroffer', 'Things are getting interesting. Your EX has a counteroffer.'),
  ('match', 'Exchange Match', 'Looks like you two have something in common. A new exchange match is waiting.'),
  ('completed', 'EX Locked In!', 'It''s official! You and your EX have successfully locked in an exchange.'),
  ('new_listing', 'Wishlist Alert', 'Someone just listed something you''ve been looking for.'),
  ('preferred_match', 'Preferred EX Match', 'Your next EX might be waiting. Something matching your wishlist just arrived.'),
  ('ex_points', 'EXs Earned!', 'Congratulations! Your exchange earned you {{points}} EXs.'),
  ('return', 'Missing Your EX?', 'Missing your EX? There are new exchange opportunities waiting.'),
  ('community', 'EX Community Buzz', 'Your EX community is buzzing. New opportunities are waiting.'),
  ('business', 'Business EX Partner', 'Your business could have a new EX partner.'),
  ('school', 'EX Changeable School', 'Your school community has new exchange opportunities.')
ON CONFLICT (template_key) DO NOTHING;
