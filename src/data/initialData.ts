import {
  User,
  Profile,
  ChatRequest,
  Chat,
  Message,
  Report,
  Block,
  LivenessSubmission,
  PhotoModerationRecord,
  AuditLogEntry,
} from '../types';

export const INITIAL_USERS: User[] = [
  {
    id: 'user_elena',
    name: 'Elena Vance',
    dob: '1997-10-24', // 28 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 234-8901',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuBQZjKERdv0TaHVse3Kf_DBxe2Ubis4iaPxSL2HUdpUCQdyjFx3Dgv4ezPAQW_M-gmZonLWlGS0KovwwjfvdnrtOeozFApLpV_BvIDkXmP7GazjFqFu08Bf-23xn0hMqlMQvQGELjXjuLO3qraM1FibU-DDLzLW1q7aRhc76pYke4xHFQxPwr-FVdJAEjlO3KW1rGbfmbiK_3TgrVCAKlN_ldTZTHKQeeDmmKcQQQF9ozAHQ-aYAmqXfQ',
    created_at: '2024-10-15T12:00:00Z',
    last_active_at: 'Just now',
  },
  {
    id: 'user_alex',
    name: 'Alex Rivera',
    dob: '1996-03-14', // 29 years old
    gender: 'man',
    email_or_phone: '+1 (555) 892-4412',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAgMvASbmEz2An9ZaES-v3m_waVigFDFOBd4hvn4XR_q9zCT4SiNJ2ouBGlewW_gTxMdmJF0JGfeNDXANebuLQv2ftP7Huv1inE3O8iTSNuJlSSw2tbqgAcF4BenmPQqLP5XRI-7nUMEUALqfxLIMOVn9hnJPzYsgLr_NpW5gdIAHqd5UqyCrIS5n2o7jULCPZchsW3z5zk_RFvh2gQZxRrpkv2A6AqUMXOVYcQSGy_CF8VMOuYyLcsZQ',
    created_at: '2024-11-01T09:30:00Z',
    last_active_at: '5m ago',
    daily_requests_count: 2,
    daily_requests_limit: 5,
    last_request_sent_at: '2026-09-12T16:18:00Z',
  },
  {
    id: 'user_maya',
    name: 'Maya Lin',
    dob: '1999-07-12', // 26 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 431-7721',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCWX6dfhccFcq7kCcCa8TxKsbQ0IS_-cldJJD6TVH7vCjItNj7aKVrSQnXjU2MmroekEp564X_VZYQS5nfOLD3e_g_M9wvSzAnePtbT6ayZeOTdTqO0ZSPXzU7tEH4IXlxz-tHwLyQjb2pB7jyyVRwWzArL0yQ16lWUndUQSetw44wWqEq1m4W4nc-130ZrHtRDFEQWUGZ5su7OKie6Q2gRMJHJYd7qH25skB4L5G2YSreJDUQqQPqoEg',
    created_at: '2024-12-05T14:15:00Z',
    last_active_at: '8m ago',
  },
  {
    id: 'user_chloe',
    name: 'Chloe Bennett',
    dob: '1996-11-03', // 29 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 762-9901',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80',
    created_at: '2025-01-10T16:00:00Z',
    last_active_at: '12m ago',
  },
  {
    id: 'user_sofia',
    name: 'Sofia Rossi',
    dob: '1997-05-18', // 28 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 819-2234',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80',
    created_at: '2025-02-14T11:45:00Z',
    last_active_at: '45m ago',
  },
  {
    id: 'user_isla',
    name: 'Isla Thorne',
    dob: '1998-02-28', // 27 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 902-1144',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80',
    created_at: '2025-03-01T10:00:00Z',
    last_active_at: '1h ago',
  },
  {
    id: 'user_amara',
    name: 'Amara Okafor',
    dob: '1995-09-14', // 30 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 334-9021',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&auto=format&fit=crop&q=80',
    created_at: '2025-03-12T14:00:00Z',
    last_active_at: '2h ago',
  },
  {
    id: 'user_nadia',
    name: 'Nadia Chen',
    dob: '1999-04-05', // 26 years old
    gender: 'woman',
    email_or_phone: '+1 (555) 441-8933',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop&q=80',
    created_at: '2025-04-01T09:00:00Z',
    last_active_at: '4h ago',
  },
  {
    id: 'user_marcus',
    name: 'Marcus Vance',
    dob: '1996-08-20', // 29 years old
    gender: 'man',
    email_or_phone: '+1 (555) 654-3210',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'active',
    verification_selfie_url:
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDKFxkOLfwZdbiU6KLW8LLA7uKvNjhHo5-gn14DqNMl7oKdDBJQ9Ek14AwMTA536oHGLo0oNVdsnxKClbE3P1CDYHLq83e40Sfkn7Nrn1xf13aJ3Wu6tHCegtOi-lHxvYW-itG3BO93SHhbKR_cr_m__OayCxTtVtpByz1pJ5uN8UR4itFnsz8kt6P3MOqZM8U3Q__cvYsuC7VC8YXzMr7hB5uVZNhG7gcfu69OiFKcs-b-xf3R21AvoA',
    created_at: '2024-11-20T10:00:00Z',
    last_active_at: '30m ago',
    daily_requests_count: 5, // At cap! Demonstrates rate limit reached!
    daily_requests_limit: 5,
    last_request_sent_at: '2026-09-12T17:45:00Z',
  },
  // Pending verification user (in admin queue)
  {
    id: 'user_sasha_pending',
    name: 'Sasha Kowalski',
    dob: '1997-12-01',
    gender: 'woman',
    email_or_phone: '+1 (555) 789-0123',
    is_verified: false,
    verification_status: 'pending_review',
    account_status: 'active',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
    created_at: '2026-09-12T17:20:00Z',
    last_active_at: '10m ago',
  },
  // Flagged reported user (in admin queue)
  {
    id: 'user_damon_reported',
    name: 'Damon Sterling',
    dob: '1994-06-11',
    gender: 'man',
    email_or_phone: '+1 (555) 991-0022',
    is_verified: true,
    verification_status: 'verified',
    account_status: 'warned',
    verification_selfie_url:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&auto=format&fit=crop&q=80',
    created_at: '2025-05-10T12:00:00Z',
    last_active_at: '2h ago',
  },
];

export const INITIAL_PROFILES: Record<string, Profile> = {
  user_elena: {
    user_id: 'user_elena',
    photos: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDFbp6S2l1DaA23smiikWxyS4kijWiVaC_m2UfmR94YCka3VSJcKINNqlCdA1SFdhQpSP6JtLmfi4ybf-d3u2GDwQWHfha2R2JFvGAic4C0RZHcYHH1Npcsu6s8NfKv3p_NMPDSV1_WkoiWVZizhS1s7nyyuixNa_3X3exvQvgYpdEH7KI3bYkkC6dwRd3YYvlhJwZbwLyhUz86HuNDfKDgRR2huf5FNO94phUXNh5LqxeFLLeLlC7VQg',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDYRGlMThvoorUhcFFMwyHkfikA9MJYVm7GSYEDI5p8d7eQPP1fuepGpMcv1PpOgdaXk-CzlHcGYsCC_bfJCv_6slivrln46KWGW6w-XZ2IjreCWkOFmJBWUKg-_lG9WRc1tmTJ2fRlC2NXol0TMUD_1IIjPbGwtsvWZRhPQKzrAKGiJbGJ8buOp3dblxRWzIMTv85sbBNiCZuPRxBRbRWpCNuM2LQcrs8gdfNXRZIzKYfbKMA3cl39Iw',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCSvNFDw24IhL6FtVh-U9PuFdoqjN8lzkNcg-3tCA7SoBSKcvazFFPDqodC3xjNaZgQgwC53t5D3V-ETAwUuJIKp5HW0O9M2SYdDPIVsxlDLv2FuZ12Aa0Eg-hPZ8hQ_7g9ye-iBfU7B273BrizaNLaCnr2RlP06_I4wUojr9KkDjE1aqqsn0KH0vs6VaCQwRQ5NT8XbeCzc-Ion7aHfDfdU8kGiQmL9G6aOhP0-_eok4HGVFc6mzNM5Q',
      'https://images.unsplash.com/photo-1502685104226-ee32379fefbe?w=800&auto=format&fit=crop&q=80',
    ],
    photo_moderations: {
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDFbp6S2l1DaA23smiikWxyS4kijWiVaC_m2UfmR94YCka3VSJcKINNqlCdA1SFdhQpSP6JtLmfi4ybf-d3u2GDwQWHfha2R2JFvGAic4C0RZHcYHH1Npcsu6s8NfKv3p_NMPDSV1_WkoiWVZizhS1s7nyyuixNa_3X3exvQvgYpdEH7KI3bYkkC6dwRd3YYvlhJwZbwLyhUz86HuNDfKDgRR2huf5FNO94phUXNh5LqxeFLLeLlC7VQg':
        'approved',
    },
    bio: 'Coffee obsessive, architecture nerd, and weekend hiker. Looking for thoughtful conversation and good food.',
    prompts: {
      'A perfect Sunday looks like...':
        "Morning espresso at bakeries, browsing local farmer's markets, and zero alarms.",
      'The quickest way to my heart':
        'Bring me an almond croissant and take me to an obscure bookstore.',
    },
    interests: ['Architecture', 'Specialty Coffee', 'Indie Films', 'Hiking', 'Vinyl Records', 'Modern Art'],
    location: { lat: 40.7209, lng: -73.9939, neighborhood: 'Nolita, NYC' },
    visibility_radius_km: 15,
    is_browsable: true,
    occupation: 'Architectural Designer · New York, NY',
    relationship_intention: 'Long-term partner',
    require_chat_approval: true,
    hide_distance: false,
    incognito_mode: false,
  },
  user_alex: {
    user_id: 'user_alex',
    photos: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuAgMvASbmEz2An9ZaES-v3m_waVigFDFOBd4hvn4XR_q9zCT4SiNJ2ouBGlewW_gTxMdmJF0JGfeNDXANebuLQv2ftP7Huv1inE3O8iTSNuJlSSw2tbqgAcF4BenmPQqLP5XRI-7nUMEUALqfxLIMOVn9hnJPzYsgLr_NpW5gdIAHqd5UqyCrIS5n2o7jULCPZchsW3z5zk_RFvh2gQZxRrpkv2A6AqUMXOVYcQSGy_CF8VMOuYyLcsZQ',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuC8aQq3wPxXBHb6RyXzNEalt9Bf2OR8ETV6BTLidRqaqj1qSdinTFkM1TcGKEVGdHn7elYY7HrCXK2C4yYCYelu4AhjWZO1KfONKIVg_OATE6k8jiUdvpCEVQxqQNnNW27ZPY79gCBLWtJMV-eNcjg8ELUbmraxaqtb2exLBEZaNNBUMusepEHbEft4Uh7hEIPl4f2Aq_gQK0q17X84GgofcjeCPIEbwhWx-F2CRiWAnbg_-62nOvXJbg',
    ],
    bio: 'Passionate about typography, Japanese jazz, and finding the best tacos in the city. Always down for slow Sunday walks with a sketchbook.',
    prompts: {
      'My favorite Sunday escape':
        'Getting lost in dusty obscure bookstores and finding handwritten notes in vintage design catalogs.',
    },
    interests: ['Typography', 'Jazz', 'Architecture', 'Specialty Coffee', 'Indie Films'],
    location: { lat: 40.7264, lng: -73.9818, neighborhood: 'East Village, NYC' },
    visibility_radius_km: 12,
    is_browsable: false,
    occupation: 'Product Designer at Studio Nine',
    relationship_intention: 'Looking for long-term relationship',
    require_chat_approval: true,
  },
  user_maya: {
    user_id: 'user_maya',
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
      'https://lh3.googleusercontent.com/aida-public/AB6AXuCWX6dfhccFcq7kCcCa8TxKsbQ0IS_-cldJJD6TVH7vCjItNj7aKVrSQnXjU2MmroekEp564X_VZYQS5nfOLD3e_g_M9wvSzAnePtbT6ayZeOTdTqO0ZSPXzU7tEH4IXlxz-tHwLyQjb2pB7jyyVRwWzArL0yQ16lWUndUQSetw44wWqEq1m4W4nc-130ZrHtRDFEQWUGZ5su7OKie6Q2gRMJHJYd7qH25skB4L5G2YSreJDUQqQPqoEg',
    ],
    bio: 'Ceramicist throwing stoneware mugs by day, indie concert enthusiast by night. Always looking for the best matcha.',
    prompts: {
      'The best way to know me': 'Watch me glaze ceramics while listening to obscure 90s bossa nova.',
      'A perfect Sunday': 'Pottery wheel session, matcha latte, and walking through Washington Square.',
    },
    interests: ['Ceramics', 'Indie Films', 'Specialty Coffee', 'Modern Art', 'Botanical Gardens'],
    location: { lat: 40.7233, lng: -74.0030, neighborhood: 'SoHo, NYC' }, // ~0.8 km from Nolita
    visibility_radius_km: 10,
    is_browsable: true,
    occupation: 'Ceramics Artist & Instructor',
    relationship_intention: 'Open to dating casually & long-term',
    require_chat_approval: true,
  },
  user_chloe: {
    user_id: 'user_chloe',
    photos: [
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Marathon runner training for NYC 2026. Big fan of natural wine, farmers markets, and cooking dinners for friends.',
    prompts: {
      'A non-negotiable for me': 'Kindness to service staff and being able to laugh at yourself.',
      'My favorite neighborhood spot': 'The small natural wine bar tucked away behind the ivy wall on Bleecker.',
    },
    interests: ['Running', 'Natural Wine', 'Culinary Arts', 'Hiking', 'Specialty Coffee'],
    location: { lat: 40.7359, lng: -74.0048, neighborhood: 'West Village, NYC' }, // ~1.9 km from Nolita
    visibility_radius_km: 15,
    is_browsable: true,
    occupation: 'Sustainability Lead · Tech',
    relationship_intention: 'Looking for long-term partner',
    require_chat_approval: true,
  },
  user_sofia: {
    user_id: 'user_sofia',
    photos: [
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Art director for independent magazines. Always collecting typography specimens and wandering contemporary galleries.',
    prompts: {
      'My ideal first rendezvous':
        'A quiet gallery opening with warm cider followed by listening to jazz on vinyl.',
    },
    interests: ['Architecture', 'Graphic Design', 'Contemporary Art', 'Vinyl Records', 'Specialty Coffee'],
    location: { lat: 40.7143, lng: -73.9571, neighborhood: 'Williamsburg, Brooklyn' }, // ~3.2 km from Nolita
    visibility_radius_km: 15,
    is_browsable: true,
    occupation: 'Art Director at Monolith Press',
    relationship_intention: 'Long-term connection',
    require_chat_approval: true,
  },
  user_isla: {
    user_id: 'user_isla',
    photos: [
      'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Documentary producer obsessed with architectural history and analog photography. Looking for thoughtful adventures.',
    prompts: {
      'A perfect Sunday looks like...': 'Exploring industrial Brooklyn ruins with my 35mm camera, followed by ramen.',
    },
    interests: ['Architecture', 'Photography', 'Indie Films', 'Hiking'],
    location: { lat: 40.7033, lng: -73.989, neighborhood: 'DUMBO, Brooklyn' }, // ~2.0 km from Nolita
    visibility_radius_km: 10,
    is_browsable: true,
    occupation: 'Documentary Producer',
    relationship_intention: 'Long-term partnership',
    require_chat_approval: true,
  },
  user_amara: {
    user_id: 'user_amara',
    photos: [
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Urban planner designing climate-resilient community spaces. Fan of jazz bars, poetry readings, and bouldering.',
    prompts: {
      'The quickest way to my heart': 'Debating mid-century brutalism while drinking filter coffee.',
    },
    interests: ['Architecture', 'Jazz', 'Bouldering', 'Specialty Coffee'],
    location: { lat: 40.7465, lng: -74.0014, neighborhood: 'Chelsea, NYC' }, // ~3.0 km from Nolita
    visibility_radius_km: 12,
    is_browsable: true,
    occupation: 'Urban Planner · City of NY',
    relationship_intention: 'Intentional dating',
    require_chat_approval: true,
  },
  user_nadia: {
    user_id: 'user_nadia',
    photos: [
      'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Botanist and herbalist. Tending urban rooftop gardens and finding tranquil courtyards amidst city noise.',
    prompts: {
      'My favorite Sunday escape': 'The Conservatory Garden in Central Park with a journal and fresh plum tart.',
    },
    interests: ['Botanical Gardens', 'Hiking', 'Tea Culture', 'Indie Films'],
    location: { lat: 40.7736, lng: -73.9566, neighborhood: 'Upper East Side, NYC' }, // ~6.6 km from Nolita
    visibility_radius_km: 20,
    is_browsable: true,
    occupation: 'Botanical Researcher',
    relationship_intention: 'Looking for a thoughtful partner',
    require_chat_approval: true,
  },
  user_marcus: {
    user_id: 'user_marcus',
    photos: [
      'https://lh3.googleusercontent.com/aida-public/AB6AXuDKFxkOLfwZdbiU6KLW8LLA7uKvNjhHo5-gn14DqNMl7oKdDBJQ9Ek14AwMTA536oHGLo0oNVdsnxKClbE3P1CDYHLq83e40Sfkn7Nrn1xf13aJ3Wu6tHCegtOi-lHxvYW-itG3BO93SHhbKR_cr_m__OayCxTtVtpByz1pJ5uN8UR4itFnsz8kt6P3MOqZM8U3Q__cvYsuC7VC8YXzMr7hB5uVZNhG7gcfu69OiFKcs-b-xf3R21AvoA',
    ],
    bio: 'Architectural photographer. Love exploring botanical conservatories, riding vintage bicycles, and finding live acoustic sets.',
    prompts: {
      'A perfect Sunday looks like...':
        'Golden hour photo walk along the waterfront followed by home-made sourdough pizza.',
    },
    interests: ['Photography', 'Cycling', 'Botanical Gardens', 'Live Music', 'Architecture'],
    location: { lat: 40.7223, lng: -73.9872, neighborhood: 'Lower East Side, NYC' },
    visibility_radius_km: 10,
    is_browsable: false,
    occupation: 'Photographer & Documentarian',
    relationship_intention: 'Looking for long-term relationship',
    require_chat_approval: true,
  },
  user_sasha_pending: {
    user_id: 'user_sasha_pending',
    photos: [
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Graphic designer new to New York. Enthusiast of Scandinavian furniture and typography.',
    prompts: {
      'A perfect Sunday': 'Browsing independent bookstores in Brooklyn.',
    },
    interests: ['Graphic Design', 'Architecture', 'Specialty Coffee'],
    location: { lat: 40.718, lng: -73.988, neighborhood: 'Lower East Side, NYC' },
    visibility_radius_km: 10,
    is_browsable: true,
    occupation: 'Brand Designer',
    relationship_intention: 'Long-term partner',
    require_chat_approval: true,
  },
  user_damon_reported: {
    user_id: 'user_damon_reported',
    photos: [
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&auto=format&fit=crop&q=80',
    ],
    bio: 'Finance analyst. Likes fast cars and rooftop lounges.',
    prompts: {
      'Quickest way to know me': 'Meet up for late night drinks.',
    },
    interests: ['Nightlife', 'Finance'],
    location: { lat: 40.7075, lng: -74.009, neighborhood: 'Financial District, NYC' },
    visibility_radius_km: 10,
    is_browsable: false,
    occupation: 'Financial Analyst',
    relationship_intention: 'Casual dating',
    require_chat_approval: true,
  },
};

export const INITIAL_LIVENESS_SUBMISSIONS: LivenessSubmission[] = [
  {
    id: 'sub_sasha_01',
    user_id: 'user_sasha_pending',
    user_name: 'Sasha Kowalski',
    primary_photo_url:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
    frames: [
      {
        angle: 'neutral',
        frame_url:
          'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400&auto=format&fit=crop&q=80',
        timestamp: '17:20:01',
      },
      {
        angle: 'turn_left',
        frame_url:
          'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=400&auto=format&fit=crop&q=80',
        timestamp: '17:20:03',
      },
      {
        angle: 'turn_right',
        frame_url:
          'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
        timestamp: '17:20:05',
      },
      {
        angle: 'smile',
        frame_url:
          'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=400&auto=format&fit=crop&q=80',
        timestamp: '17:20:07',
      },
    ],
    anti_spoof_score: 97.8, // Liveness passed
    face_match_score: 54.2, // Below 75% threshold -> Flagged for manual review!
    status: 'pending',
    submitted_at: 'Today at 5:20 PM',
    mismatch_reason:
      'Face embeddings vector divergence (54.2% similarity). Frame landmarks indicate different facial bone structure than primary profile photo.',
  },
  {
    id: 'sub_liam_02',
    user_id: 'user_liam_screen',
    user_name: 'Liam Vance (Simulated Bot)',
    primary_photo_url:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&auto=format&fit=crop&q=80',
    frames: [
      {
        angle: 'neutral',
        frame_url:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        timestamp: '16:45:10',
      },
      {
        angle: 'turn_left',
        frame_url:
          'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80',
        timestamp: '16:45:12',
      },
    ],
    anti_spoof_score: 32.4, // Failed anti-spoof
    face_match_score: 92.0,
    status: 'pending',
    submitted_at: 'Today at 4:45 PM',
    mismatch_reason:
      'Anti-spoofing alert: Screen refresh moiré lines and zero stereoscopic corneal reflection detected. Likely smartphone screen pointed at camera.',
  },
];

export const INITIAL_PHOTO_MODERATIONS: PhotoModerationRecord[] = [
  {
    id: 'mod_photo_01',
    user_id: 'user_damon_reported',
    user_name: 'Damon Sterling',
    photo_url:
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&auto=format&fit=crop&q=80',
    status: 'flagged_borderline',
    category_scores: {
      explicit_nudity: 14.2,
      suggestive_borderline: 68.9,
      violence_hate: 0.1,
      spam_fake: 2.3,
    },
    moderated_at: 'Today at 3:15 PM',
    reason: 'Borderline swimwear / unbuttoned shirt flagged by automated image classifier (68.9% suggestive).',
  },
  {
    id: 'mod_photo_02',
    user_id: 'user_maya',
    user_name: 'Maya Lin',
    photo_url:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
    status: 'approved',
    category_scores: {
      explicit_nudity: 0.1,
      suggestive_borderline: 1.2,
      violence_hate: 0.0,
      spam_fake: 0.1,
    },
    moderated_at: 'Yesterday at 2:00 PM',
    reason: 'Automated verification cleared. Authentic high-resolution portrait.',
    reviewed_by: 'Auto-Moderation Engine v3.4',
  },
];

export const INITIAL_AUDIT_LOG: AuditLogEntry[] = [
  {
    id: 'aud_1',
    timestamp: '2026-09-12 15:40:12',
    admin_name: 'Sarah Chen (Lead Moderator)',
    target_user_id: 'user_spammer_99',
    target_user_name: 'Anonymous Spammer',
    action_type: 'ban_user',
    reason: 'Repeated commercial cryptocurrency link solicitation in chat introductions.',
    notes: 'Hardware fingerprint and phone prefix blacklisted.',
  },
  {
    id: 'aud_2',
    timestamp: '2026-09-12 14:10:05',
    admin_name: 'Alexandre Roy (Safety Ops)',
    target_user_id: 'user_elena',
    target_user_name: 'Elena Vance',
    action_type: 'approve_verification',
    reason: '3D biometric depth scan matched primary photo at 99.4% confidence.',
  },
  {
    id: 'aud_3',
    timestamp: '2026-09-12 12:30:44',
    admin_name: 'Sarah Chen (Lead Moderator)',
    target_user_id: 'user_damon_reported',
    target_user_name: 'Damon Sterling',
    action_type: 'warn_user',
    reason: 'First strike: Attached evidence of sexually suggestive unsolicited opening messages.',
    notes: 'User warned via in-app safety banner; introduction request rate halved.',
  },
];

export const INITIAL_CHAT_REQUESTS: ChatRequest[] = [
  {
    id: 'req_alex_to_elena',
    sender_id: 'user_alex',
    recipient_id: 'user_elena',
    opening_message:
      'Hey Elena! Saw your prompt about obscure bookstores — have you ever been to Mercer Street Books in the village? Would love to grab a coffee nearby and show you their design section.',
    prompt_context: 'Replying to your prompt: "My favorite Sunday escape"',
    status: 'accepted',
    created_at: 'Today at 4:18 PM',
  },
  {
    id: 'req_marcus_to_elena',
    sender_id: 'user_marcus',
    recipient_id: 'user_elena',
    opening_message:
      'Hi Elena! Love your architectural notes on Nolita facades. There is a hidden loft courtyard exhibition this weekend near Mulberry if you are curious.',
    prompt_context: 'Replying to your bio: "Architecture nerd & coffee obsessive"',
    status: 'pending',
    created_at: 'Yesterday at 6:30 PM',
  },
];

export const INITIAL_CHATS: Chat[] = [
  {
    id: 'chat_alex_elena',
    user_a_id: 'user_alex',
    user_b_id: 'user_elena',
    created_at: '2026-09-12T14:15:00Z',
    is_active: true,
    prompt_context: "Elena's Prompt · My favorite Sunday escape",
  },
];

export const INITIAL_MESSAGES: Message[] = [
  {
    id: 'msg_1',
    chat_id: 'chat_alex_elena',
    sender_id: 'user_alex',
    body: 'Hey Elena! Saw your prompt about obscure bookstores — have you ever been to Mercer Street Books in the village? Would love to grab a coffee nearby and show you their design section.',
    sent_at: '2:18 PM',
    read_at: '2:20 PM',
  },
  {
    id: 'msg_2',
    chat_id: 'chat_alex_elena',
    sender_id: 'user_elena',
    body: "I actually haven't! I've walked past it dozens of times though. I'm usually over at Housing Works. A coffee and bookstore stroll sounds wonderful!",
    sent_at: '2:24 PM',
    read_at: '2:25 PM',
  },
  {
    id: 'msg_3',
    chat_id: 'chat_alex_elena',
    sender_id: 'user_alex',
    body: "Housing Works is a classic! How does Thursday after 5pm look for you? There's a quiet cafe right across the street.",
    sent_at: '2:27 PM',
    read_at: null,
    proposed_plan: {
      venue: 'Caffe Reggio & Mercer Books',
      title: 'Caffe Reggio & Mercer Books',
      neighborhood: 'SoHo/Village',
      date_time: 'Thursday · 5:30 PM',
      time: 'Thursday · 5:30 PM',
      status: 'proposed',
      image_url:
        'https://lh3.googleusercontent.com/aida-public/AB6AXuCVFnABpELmJAxXG2UtUP7Oz36G1Epr4Jb8q0XbNnG3HhJtu9rDyzvOqyMqGK1wxo-tTCY8eyALVf2tBXFEh8g1AVSJlZTTm69BbrXS_OGqMS7yXOGqnahhaRSaDDLmyeReD-vAI2UD3svUaKM69RQeioAJQwZ7JokUWPDQdRZDEhKOIPNiAgH9jWYbLCsLN5nkHkpQRKvug3rC0yydYU9nQbdml3N5no04R_ireLDnaG72B3IdhsyWXg',
    },
  },
  {
    id: 'msg_4',
    chat_id: 'chat_alex_elena',
    sender_id: 'user_elena',
    body: "Thursday at 5:30 PM is great. I can walk over right after my studio review!",
    sent_at: '2:31 PM',
    read_at: null,
  },
  // Damon's reported evidence message
  {
    id: 'msg_damon_evidence_1',
    chat_id: 'chat_damon_maya',
    sender_id: 'user_damon_reported',
    body: "Hey Maya, skip the cafe chatter, come straight over to my loft downtown tonight.",
    sent_at: '1:12 PM',
    read_at: '1:15 PM',
  },
  {
    id: 'msg_damon_evidence_2',
    chat_id: 'chat_damon_maya',
    sender_id: 'user_damon_reported',
    body: "Send me some more revealing pictures before we meet up.",
    sent_at: '1:14 PM',
    read_at: '1:15 PM',
  },
];

export const INITIAL_REPORTS: Report[] = [
  {
    id: 'rep_damon_01',
    reporter_id: 'user_maya',
    reported_user_id: 'user_damon_reported',
    reason: 'Unsolicited explicit content & harassment',
    evidence_message_ids: ['msg_damon_evidence_1', 'msg_damon_evidence_2'],
    status: 'investigating',
    created_at: 'Today at 1:20 PM',
    details: 'User sent inappropriate demands and requested non-public photos immediately upon connecting.',
  },
  {
    id: 'rep_1',
    reporter_id: 'user_elena',
    reported_user_id: 'user_spammer_99',
    reason: 'Impersonation or scraping suspicion',
    evidence_message_ids: [],
    status: 'resolved',
    created_at: '2026-08-20T10:00:00Z',
    details: 'Profile was flagged for manual review and banned after commercial crypto links detected.',
    action_taken: 'Account permanently banned & hardware blacklisted.',
  },
];

export const INITIAL_BLOCKS: Block[] = [
  {
    id: 'blk_1',
    blocker_id: 'user_elena',
    blocked_id: 'user_damon_reported',
    created_at: '2026-09-12T13:30:00Z',
  },
];
