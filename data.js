/* BrandWeave prototype — static data: question bank, copy library, samples */

const CATEGORIES = [
  { v: 'food', label: 'Food & Beverage' }, { v: 'fashion', label: 'Fashion & Apparel' },
  { v: 'beauty', label: 'Beauty & Wellness' }, { v: 'fitness', label: 'Health & Fitness' },
  { v: 'education', label: 'Education & Coaching' }, { v: 'realestate', label: 'Real Estate' },
  { v: 'tech', label: 'Tech & SaaS' }, { v: 'home', label: 'Home & Decor' },
  { v: 'crafts', label: 'Handicrafts & Art' }, { v: 'travel', label: 'Travel & Hospitality' },
  { v: 'services', label: 'Professional Services' }, { v: 'events', label: 'Events & Weddings' },
  { v: 'auto', label: 'Automotive' }, { v: 'jewellery', label: 'Jewellery' },
  { v: 'agri', label: 'Agriculture & Organic' }, { v: 'ngo', label: 'Non-profit' },
];

const CAT_COPY = {
  food:      { hero: 'Made fresh. Served with heart.', products: ['Signature Thali', 'Masala Chai Box', 'Weekend Brunch Platter'], tagline: 'Taste that feels like home.' },
  fashion:   { hero: 'Wear your story, every day.', products: ['Linen Kurta', 'Hand-block Saree', 'Everyday Tote'], tagline: 'Style, consciously made.' },
  beauty:    { hero: 'Skincare that listens to you.', products: ['Glow Serum', 'Kumkumadi Oil', 'Clay Face Mask'], tagline: 'Rituals for real skin.' },
  fitness:   { hero: 'Stronger every single week.', products: ['1:1 Coaching', 'Group HIIT Pass', 'Nutrition Plan'], tagline: 'Train smarter, live better.' },
  education: { hero: 'Learn the skills that matter.', products: ['Foundation Course', 'Weekend Bootcamp', 'Mentor Sessions'], tagline: 'Where curiosity grows.' },
  realestate:{ hero: 'Find the home that fits.', products: ['2 BHK Apartments', 'Premium Villas', 'Commercial Spaces'], tagline: 'Spaces you’ll love living in.' },
  tech:      { hero: 'Ship faster with less effort.', products: ['Starter Plan', 'Growth Plan', 'Enterprise'], tagline: 'Software that just works.' },
  home:      { hero: 'Make every corner feel yours.', products: ['Cane Lounge Chair', 'Cotton Throw', 'Brass Lamp'], tagline: 'Homes with character.' },
  crafts:    { hero: 'Shaped by hand, made to last.', products: ['Terracotta Planter', 'Glazed Serving Bowl', 'Clay Diya Set'], tagline: 'Earth, shaped by hand.' },
  travel:    { hero: 'Journeys worth remembering.', products: ['Heritage Walk', 'Desert Camp Stay', 'Weekend Getaway'], tagline: 'Travel, thoughtfully.' },
  services:  { hero: 'Expert help, when you need it.', products: ['Free Consultation', 'Monthly Retainer', 'Project Audit'], tagline: 'Trusted by growing businesses.' },
  events:    { hero: 'Celebrations, beautifully done.', products: ['Wedding Planning', 'Décor Packages', 'Corporate Events'], tagline: 'Moments made unforgettable.' },
  auto:      { hero: 'Care your car deserves.', products: ['Full Service', 'Ceramic Coating', 'Doorstep Wash'], tagline: 'Driven by trust.' },
  jewellery: { hero: 'Heirlooms for every moment.', products: ['Polki Necklace', 'Gold Jhumkas', 'Everyday Rings'], tagline: 'Crafted to be cherished.' },
  agri:      { hero: 'From our farm to your table.', products: ['Cold-pressed Oil', 'Organic Millets', 'Raw Forest Honey'], tagline: 'Honest food, grown right.' },
  ngo:       { hero: 'Small acts, lasting change.', products: ['Sponsor a Child', 'Monthly Giving', 'Volunteer'], tagline: 'Together we can do more.' },
  default:   { hero: 'Built for the people we serve.', products: ['Signature Offering', 'Best Seller', 'New Arrival'], tagline: 'Quality you can trust.' },
};

const DEFAULT_PALETTES = [
  { name: 'Ink & Coral', primary: '#1F2A44', secondary: '#F2A541', accent: '#E4572E', bg: '#FBF7F2', ink: '#151821' },
  { name: 'Forest',      primary: '#1F4D3A', secondary: '#C9B37E', accent: '#D9822B', bg: '#F6F3EA', ink: '#13201A' },
  { name: 'Midnight',    primary: '#3D2C8D', secondary: '#C996CC', accent: '#FFB84C', bg: '#F7F5FB', ink: '#1A1530' },
  { name: 'Sea Glass',   primary: '#0E6E73', secondary: '#9AD0C2', accent: '#F28F6B', bg: '#F3F8F7', ink: '#0F1E20' },
];

const FONTS = {
  serif:   { family: "'Fraunces', Georgia, serif", label: 'Elegant serif' },
  sans:    { family: "'Manrope', system-ui, sans-serif", label: 'Clean sans' },
  display: { family: "'Bricolage Grotesque', system-ui, sans-serif", label: 'Bold grotesk' },
  hand:    { family: "'Caveat', cursive", label: 'Handwritten' },
};

const STYLE_TILES = [
  { v: 'minimal',  label: 'Clean minimal',   css: 'background:#f4f4f2;color:#222', art: '<i style="width:40%;height:6px;background:#222"></i><i style="width:60%;height:3px;background:#bbb"></i>' },
  { v: 'bold',     label: 'Bold & loud',     css: 'background:#ffde32;color:#111', art: '<b style="font:800 26px/1 Bricolage Grotesque">SALE!</b>' },
  { v: 'luxury',   label: 'Dark luxury',     css: 'background:#141210;color:#d8b46a', art: '<b style="font:400 22px/1 Fraunces;letter-spacing:.2em">LUXE</b>' },
  { v: 'earthy',   label: 'Earthy & natural',css: 'background:#e8dcc8;color:#5a3e2b', art: '<i style="width:34px;height:34px;border-radius:50% 50% 50% 0;background:#8a6a3f"></i>' },
  { v: 'playful',  label: 'Playful pastel',  css: 'background:#ffd6e8;color:#5b2a86', art: '<i style="width:26px;height:26px;border-radius:50%;background:#b8f2e6"></i><i style="width:26px;height:26px;border-radius:6px;background:#fff3b0"></i>' },
  { v: 'retro',    label: 'Retro / vintage', css: 'background:#f1e3c6;color:#b5442c', art: '<b style="font:600 22px/1 Caveat">since 1984</b>' },
];

const STEPS = [
  { id: 'outputs', kicker: 'Start', title: 'What do you want to create?', why: 'Pick one or more. Everything after this adapts to your choice.', fields: [
    { type: 'cards', id: 'outputs', multi: true, options: [
      { v: 'website',  title: 'Website',            desc: 'A landing page or a full multi-page site', icon: 'web' },
      { v: 'store',    title: 'Online store',       desc: 'Catalogue, cart and UPI / COD checkout', icon: 'store' },
      { v: 'graphics', title: 'Marketing graphics', desc: 'Posts, stories, banners and flyers', icon: 'graphics' },
      { v: 'video',    title: 'Promo video',        desc: 'Reels, shorts and ads with voiceover', icon: 'video' },
    ]},
  ]},
  { id: 'brand', kicker: 'Identity', title: 'Your brand identity', why: 'Upload your logo and we pull your colours straight from it, so everything feels like you.', fields: [
    { type: 'text', id: 'name', label: 'Business name', placeholder: 'e.g. Mitti & Co.' },
    { type: 'text', id: 'tagline', label: 'Tagline', optional: true, placeholder: 'Leave blank and we’ll write one for you' },
    { type: 'logo', id: 'logo', label: 'Logo' },
    { type: 'palette', id: 'palette', label: 'Colour palette' },
  ]},
  { id: 'category', kicker: 'Business', title: 'What kind of business is it?', why: 'Your category sets the layouts, images and wording we start from.', fields: [
    { type: 'chips', id: 'category', label: 'Category', options: CATEGORIES },
    { type: 'chips', id: 'offering', label: 'What do you sell?', options: ['Physical products', 'Services', 'Digital products', 'Products & services'] },
    { type: 'chips', id: 'stage', label: 'Business stage', options: ['Just an idea', 'New (under 1 year)', 'Growing (1–5 years)', 'Established (5+ years)'] },
    { type: 'chips', id: 'size', label: 'Team size', options: ['Just me', '2–10', '11–50', '50+'] },
    { type: 'text', id: 'city', label: 'Where are you based?', placeholder: 'City, Country' },
  ]},
  { id: 'model', kicker: 'Business model', title: 'How does your business make money?', why: 'This decides your checkout, how prices are shown and the main button on every page.', fields: [
    { type: 'chips', id: 'revenue', label: 'Revenue model', multi: true, options: ['One-time sales', 'Subscriptions', 'Bookings / appointments', 'Leads & enquiries', 'Wholesale / B2B orders', 'Donations'] },
    { type: 'chips', id: 'price', label: 'Price positioning', options: ['Budget', 'Mid-range', 'Premium', 'Luxury'] },
    { type: 'text', id: 'aov', label: 'Typical order or ticket size', optional: true, placeholder: 'e.g. ₹1,500' },
    { type: 'chips', id: 'channels', label: 'Where do you sell today?', multi: true, options: ['Physical shop', 'Own website', 'Amazon / Flipkart', 'Instagram', 'WhatsApp', 'Distributors', 'Exhibitions & fairs'] },
    { type: 'chips', id: 'reach', label: 'Delivery / service area', options: ['My city', 'My state / region', 'Nationwide', 'International'] },
    { type: 'chips', id: 'payments', label: 'Payments you accept', multi: true, options: ['UPI', 'Cards', 'Cash on delivery', 'EMI / Pay later', 'Bank transfer', 'PayPal / Stripe'] },
  ]},
  { id: 'audience', kicker: 'Audience', title: 'Who are your customers?', why: 'We match the wording, images and reading level to the people you sell to.', fields: [
    { type: 'chips', id: 'market', label: 'You mostly sell to', options: ['Consumers (B2C)', 'Businesses (B2B)', 'Both'] },
    { type: 'chips', id: 'ages', label: 'Age groups', multi: true, options: ['Under 18', '18–24', '25–34', '35–44', '45–59', '60+'] },
    { type: 'chips', id: 'gender', label: 'Customers are', options: ['Mostly women', 'Mostly men', 'Everyone'] },
    { type: 'chips', id: 'interests', label: 'They care about', multi: true, options: ['Sustainability', 'Gifting', 'Health', 'Tech', 'Value for money', 'Families', 'Students', 'Working professionals', 'Tourists'] },
    { type: 'chips', id: 'custLangs', label: 'Languages your customers read', multi: true, options: ['English', 'Hindi', 'Tamil', 'Telugu', 'Marathi', 'Bengali', 'Gujarati', 'Arabic', 'Spanish', 'French'] },
  ]},
  { id: 'story', kicker: 'Differentiation', title: 'What makes you different?', why: 'Your strongest point becomes the headline. The problems you solve become your “Why us” section.', fields: [
    { type: 'trio', id: 'products', label: 'Your top 3 products or services', placeholders: ['Best seller', 'Second', 'Third'] },
    { type: 'chips', id: 'usp', label: 'Why customers choose you', multi: true, options: ['Handmade', 'Lowest price', 'Fastest delivery', 'Premium quality', 'Eco-friendly', 'Family legacy', 'Expert team', 'Customisable', 'Award-winning', 'Local & authentic'] },
    { type: 'chips', id: 'pains', label: 'Problems you solve for them', multi: true, options: ['Hard to find genuine products', 'Too expensive elsewhere', 'Poor service elsewhere', 'Slow delivery', 'Don’t trust online brands', 'Too complicated'] },
    { type: 'text', id: 'competitors', label: 'Who do you compete with?', optional: true, placeholder: 'Names or links' },
  ]},
  { id: 'personality', kicker: 'Personality', title: 'How should your brand feel?', why: 'Slide, don’t describe. Each slider sets real design choices like corners, spacing and tone.', fields: [
    { type: 'sliders', id: 'tone', items: [['Playful', 'Serious'], ['Modern', 'Classic'], ['Minimal', 'Expressive'], ['Affordable', 'Exclusive'], ['Friendly', 'Authoritative']] },
    { type: 'chips', id: 'voiceWords', label: 'Pick up to 3 words for your voice', multi: true, max: 3, options: ['Warm', 'Witty', 'Bold', 'Calm', 'Inspiring', 'Professional', 'Youthful', 'Traditional'] },
    { type: 'fonts', id: 'font', label: 'Lettering style' },
    { type: 'chips', id: 'imagery', label: 'Image style', options: ['Real photography', 'Illustrations', '3D renders', 'Flat & geometric', 'Collage / textured'] },
  ]},
  { id: 'build', kicker: 'Details', title: 'Let’s shape what we build', why: 'Only the questions for what you picked in step 1 appear here.', fields: [
    { type: 'section', label: 'Website', when: 'website' },
    { type: 'chips', id: 'pages', label: 'Pages you need', multi: true, when: 'website', options: ['Home', 'About', 'Services', 'Menu / Catalogue', 'Gallery', 'Testimonials', 'Blog', 'FAQ', 'Contact', 'Book appointment'] },
    { type: 'chips', id: 'webFeatures', label: 'Features', multi: true, when: 'website', options: ['WhatsApp chat button', 'Google Maps', 'Multiple languages', 'Newsletter', 'Reviews widget', 'Booking calendar'] },
    { type: 'section', label: 'Online store', when: 'store' },
    { type: 'chips', id: 'storeFeatures', label: 'Store features', multi: true, when: 'store', options: ['Size / colour variants', 'Inventory tracking', 'Discount codes', 'Shipping calculator', 'Gift wrapping', 'Wishlist', 'Ratings & reviews'] },
    { type: 'chips', id: 'sku', label: 'How many products to start?', when: 'store', options: ['1–10', '11–50', '51–200', '200+'] },
    { type: 'section', label: 'Marketing graphics', when: 'graphics' },
    { type: 'chips', id: 'formats', label: 'Formats', multi: true, when: 'graphics', options: ['Instagram post', 'Instagram story', 'Facebook cover', 'WhatsApp status', 'YouTube thumbnail', 'Print flyer', 'Google ad banner'] },
    { type: 'chips', id: 'frequency', label: 'How often?', when: 'graphics', options: ['A few for launch', 'Weekly content', 'Daily content'] },
    { type: 'section', label: 'Promo video', when: 'video' },
    { type: 'chips', id: 'videoLen', label: 'Length', when: 'video', options: ['6s bumper', '15s reel', '30s ad', '60s story'] },
    { type: 'chips', id: 'videoStyle', label: 'Style', when: 'video', options: ['Kinetic typography', 'Product showcase', 'Behind the scenes', 'Testimonial', 'Slideshow'] },
    { type: 'chips', id: 'music', label: 'Music mood', when: 'video', options: ['Upbeat', 'Calm', 'Cinematic', 'Festive', 'Folk / traditional'] },
    { type: 'chips', id: 'voiceover', label: 'Voiceover', when: 'video', options: ['No voiceover', 'English', 'Hindi', 'Regional language'] },
  ]},
  { id: 'refs', kicker: 'References', title: 'Show us what you like', why: 'Images say more than words. Upload screenshots or posts you like, and tell us what to avoid.', fields: [
    { type: 'refs', id: 'refs', label: 'Upload inspiration' },
    { type: 'text', id: 'refUrls', label: 'Websites or Instagram pages you admire', optional: true, placeholder: 'Paste links, separated by commas' },
    { type: 'styles', id: 'styles', label: 'Tap once to like, twice to avoid' },
  ]},
  { id: 'voice', kicker: 'Your words', title: 'Tell us about your business, in any language', why: 'Speak like you would to a friend. We transcribe it, translate it and fill in your answers for you.', fields: [
    { type: 'voice', id: 'voice' },
  ]},
  { id: 'goals', kicker: 'Goals', title: 'Goals & timing', why: 'This sets your main button and the festive and seasonal versions we prepare.', fields: [
    { type: 'chips', id: 'goal', label: 'Main goal right now', options: ['Get more enquiries', 'Sell online', 'Build brand awareness', 'Launch a new product', 'Get bookings', 'Grow followers'] },
    { type: 'chips', id: 'cta', label: 'Main call to action', options: ['Shop now', 'Order on WhatsApp', 'Book a call', 'Visit our store', 'Get a quote'] },
    { type: 'chips', id: 'occasions', label: 'Upcoming occasions to plan for', multi: true, options: ['Diwali', 'Holi', 'Eid', 'Christmas', 'New Year', 'Valentine’s Day', 'Wedding season', 'End of season sale', 'Grand opening'] },
    { type: 'chips', id: 'launch', label: 'When do you want to launch?', options: ['This week', 'This month', 'In 2–3 months', 'Just exploring'] },
    { type: 'chips', id: 'budget', label: 'Monthly marketing budget', options: ['Free plan', 'Under ₹2,000', '₹2,000–10,000', '₹10,000+'] },
    { type: 'text', id: 'social', label: 'Instagram / Facebook handle', optional: true, placeholder: '@yourbrand' },
    { type: 'text', id: 'phone', label: 'WhatsApp number', optional: true, placeholder: '+91 98xxx xxxxx' },
  ]},
  { id: 'review', kicker: 'Review', title: 'Review & connect WhatsApp', why: 'Check your answers, link WhatsApp to send commands later, then generate.', fields: [
    { type: 'review' },
  ]},
];

const LANGS = [
  ['hi-IN', 'Hindi'], ['en-IN', 'English'], ['ta-IN', 'Tamil'], ['mr-IN', 'Marathi'],
  ['bn-IN', 'Bengali'], ['es-ES', 'Spanish'], ['ar-SA', 'Arabic'], ['fr-FR', 'French'],
];

const VOICE_SAMPLES = {
  'hi-IN': { o: 'हम जयपुर में हाथ से बने मिट्टी के बर्तन और सजावट का सामान बनाते हैं। हमारे ग्राहक ज़्यादातर 25 से 40 साल की महिलाएँ हैं जो पर्यावरण के अनुकूल उपहार ढूँढती हैं। हम दिवाली से पहले ऑनलाइन बेचना शुरू करना चाहते हैं।',
             e: 'We make handmade clay pottery and decor in Jaipur. Our customers are mostly women aged 25 to 40 looking for eco-friendly gifts. We want to start selling online before Diwali.' },
  'en-IN': { o: 'We make handmade clay pottery and decor in Jaipur. Most of our customers are women aged 25 to 40 looking for eco-friendly gifts. We want to start selling online before Diwali.',
             e: 'We make handmade clay pottery and decor in Jaipur. Most of our customers are women aged 25 to 40 looking for eco-friendly gifts. We want to start selling online before Diwali.' },
  'ta-IN': { o: 'நாங்கள் ஜெய்ப்பூரில் கையால் செய்யப்பட்ட மண் பாண்டங்களை விற்கிறோம். எங்கள் பொருட்கள் இயற்கையானவை மற்றும் சுற்றுச்சூழலுக்கு உகந்தவை. தீபாவளிக்கு முன் ஆன்லைனில் விற்க விரும்புகிறோம்.',
             e: 'We sell handmade clay pottery in Jaipur. Our products are natural and eco-friendly. We want to sell online before Diwali.' },
  'mr-IN': { o: 'आम्ही जयपूरमध्ये हाताने बनवलेली मातीची भांडी विकतो. आमची उत्पादने नैसर्गिक आणि पर्यावरणपूरक आहेत. आमचे बहुतेक ग्राहक महिला आहेत.',
             e: 'We sell handmade clay pottery in Jaipur. Our products are natural and eco-friendly. Most of our customers are women.' },
  'bn-IN': { o: 'আমরা জয়পুরে হাতে তৈরি মাটির পাত্র বিক্রি করি। আমাদের পণ্য প্রাকৃতিক ও পরিবেশবান্ধব। আমরা দিওয়ালির আগে অনলাইনে বিক্রি শুরু করতে চাই।',
             e: 'We sell handmade clay pottery in Jaipur. Our products are natural and eco-friendly. We want to start selling online before Diwali.' },
  'es-ES': { o: 'Hacemos cerámica artesanal en Jaipur. Nuestras clientas son sobre todo mujeres de 25 a 40 años que buscan regalos ecológicos. Queremos vender en línea antes de Diwali.',
             e: 'We make handmade pottery in Jaipur. Our customers are mostly women aged 25 to 40 looking for eco-friendly gifts. We want to sell online before Diwali.' },
  'ar-SA': { o: 'نصنع الفخار اليدوي في جايبور. منتجاتنا طبيعية وصديقة للبيئة، ونريد أن نبدأ البيع عبر الإنترنت قبل ديوالي.',
             e: 'We make handmade pottery in Jaipur. Our products are natural and eco-friendly, and we want to start selling online before Diwali.' },
  'fr-FR': { o: 'Nous fabriquons de la poterie artisanale à Jaipur. Nos produits sont naturels et écologiques. Nous voulons vendre en ligne avant Diwali.',
             e: 'We make handmade pottery in Jaipur. Our products are natural and eco-friendly. We want to sell online before Diwali.' },
};

/* keyword → answer that the voice note pre-fills */
const EXTRACT_RULES = [
  { re: /hand ?made|handcraft/i, field: 'usp', value: 'Handmade', label: 'Handmade' },
  { re: /eco|natural|sustainab/i, field: 'usp', value: 'Eco-friendly', label: 'Eco-friendly' },
  { re: /eco|sustainab/i, field: 'interests', value: 'Sustainability', label: 'Cares about sustainability' },
  { re: /gift/i, field: 'interests', value: 'Gifting', label: 'Gifting' },
  { re: /women/i, field: 'gender', value: 'Mostly women', label: 'Mostly women', single: true },
  { re: /\b25\b/, field: 'ages', value: '25–34', label: 'Age 25–34' },
  { re: /\b40\b|\b35\b/, field: 'ages', value: '35–44', label: 'Age 35–44' },
  { re: /diwali/i, field: 'occasions', value: 'Diwali', label: 'Diwali campaign' },
  { re: /online/i, field: 'goal', value: 'Sell online', label: 'Goal: sell online', single: true },
  { re: /pottery|clay|ceramic/i, field: 'category', value: 'crafts', label: 'Handicrafts & Art', single: true },
  { re: /jaipur/i, field: 'city', value: 'Jaipur, India', label: 'Jaipur', text: true },
];

const DEMO = {
  name: 'Mitti & Co.', tagline: 'Earth, shaped by hand.', city: 'Jaipur, India',
  outputs: ['website', 'store', 'graphics', 'video'],
  category: 'crafts', offering: 'Physical products', stage: 'Growing (1–5 years)', size: '2–10',
  revenue: ['One-time sales', 'Wholesale / B2B orders'], price: 'Premium', aov: '₹1,800',
  channels: ['Physical shop', 'Instagram', 'WhatsApp', 'Exhibitions & fairs'], reach: 'Nationwide', payments: ['UPI', 'Cards', 'Cash on delivery'],
  market: 'Consumers (B2C)', ages: ['25–34', '35–44'], gender: 'Mostly women', interests: ['Sustainability', 'Gifting'], custLangs: ['English', 'Hindi'],
  products: ['Terracotta Planter', 'Glazed Serving Bowl', 'Clay Diya Set'], usp: ['Handmade', 'Eco-friendly', 'Local & authentic'],
  pains: ['Hard to find genuine products', 'Don’t trust online brands'], competitors: 'Jaipur Blue Pottery stalls, Etsy sellers',
  tone: [35, 55, 45, 65, 30], voiceWords: ['Warm', 'Traditional', 'Inspiring'], font: 'serif', imagery: 'Real photography',
  pages: ['Home', 'About', 'Menu / Catalogue', 'Gallery', 'Contact'], webFeatures: ['WhatsApp chat button', 'Google Maps', 'Multiple languages'],
  storeFeatures: ['Size / colour variants', 'Discount codes', 'Gift wrapping'], sku: '11–50',
  formats: ['Instagram post', 'Instagram story', 'WhatsApp status', 'Google ad banner'], frequency: 'Weekly content',
  videoLen: '15s reel', videoStyle: 'Product showcase', music: 'Festive', voiceover: 'Hindi',
  refUrls: 'instagram.com/goodearth, okhai.org', styles: { earthy: 1, minimal: 1, bold: -1 },
  goal: 'Sell online', cta: 'Shop now', occasions: ['Diwali', 'Wedding season'], launch: 'This month', budget: '₹2,000–10,000',
  social: '@mittiandco', phone: '+91 98290 00000',
};

const DEMO_LOGO = 'data:image/svg+xml;utf8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
<circle cx="100" cy="100" r="96" fill="#B9522E"/>
<path d="M62 70h76c-4 10-10 14-10 24 0 30-14 58-28 58s-28-28-28-58c0-10-6-14-10-24z" fill="#F4E6CF"/>
<path d="M72 96h56c-2 26-14 46-28 46s-26-20-28-46z" fill="#1F4D3A"/>
<circle cx="86" cy="116" r="5" fill="#E2A72E"/><circle cx="100" cy="122" r="5" fill="#E2A72E"/><circle cx="114" cy="116" r="5" fill="#E2A72E"/>
<rect x="58" y="60" width="84" height="12" rx="6" fill="#F4E6CF"/>
</svg>`);
