# **App Name**: OrderFlow

## Core Features:

- Role-Based Access & Authentication: User registration and login using Firebase Authentication, with role assignment and verification (WorldAdmin, CountryAdmin, RestaurantAdmin) stored in Firestore for access control.
- Multi-Admin Dashboards: Dedicated dashboards for World, Country, and Restaurant Administrators displaying relevant KPIs and providing management tools tailored to their specific roles and data access scopes.
- Restaurant Onboarding & Management: A guided onboarding process for new restaurants including basic information setup, Stripe account connection, menu definition, QR code generation, and printer configuration. Includes CRUD operations for restaurants.
- Menu & QR Code Management: Restaurant-specific tools for creating and managing menu categories and items, including image uploads (via Firebase Storage) and generating printable QR codes for each table.
- Real-time Customer Ordering Interface: A public-facing web page allowing customers to browse a restaurant's menu, add items to a cart, and place orders via a QR code scan, with live order status updates.
- Secure Stripe Payment Integration: Integrated Stripe Checkout for customer payments, with Firebase Functions handling checkout session creation and webhooks for updating order payment statuses in Firestore.
- AI Order Batching Tool: An AI-powered tool that assists kitchen staff by automatically suggesting optimal groupings of incoming orders for more efficient preparation and printing, considering item commonality and station load.

## Style Guidelines:

- Primary color: A rich, deep indigo-purple (#5C33A3), chosen to convey sophistication, professionalism, and digital innovation in a SaaS environment.
- Background color: A very light lavender-grey (#FBF9FC), providing a clean, spacious backdrop that complements the primary color and enhances readability.
- Accent color: A vibrant electric blue (#2672F8), used sparingly for calls to action, highlights, and interactive elements to create visual focus and energy.
- Body and headline font: 'Inter' (sans-serif), selected for its modern, neutral, and highly readable qualities, making it ideal for data-rich dashboards and clear customer menus across devices.
- Clean, outlined SVG icons are recommended from a modern library (e.g., Tabler Icons, Lucide Icons) to ensure crispness, scalability, and maintain a professional aesthetic across all administrative and customer interfaces.
- A consistent sidebar navigation is featured for admin dashboards, complemented by flexible card-based layouts for KPI summaries and responsive data tables and forms. This design ensures optimal usability and mobile-friendliness across both administration and customer ordering interfaces.
- Subtle and purposeful transitions for navigation changes and UI updates provide a fluid user experience. Clear, distinct visual feedback is used for critical interactions, such as successful payments or order status changes, ensuring users are always informed of system responses.