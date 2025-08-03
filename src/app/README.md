

# Go AutoMarket Pro

Welcome to Go AutoMarket Pro, the ultimate marketplace for vehicles, parts, and services. This project is a robust web application built with modern technologies to provide a seamless experience for buyers, sellers, agencies, and service providers in the automotive industry.

## Table of Contents

- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Key Features](#key-features)
  - [Authentication](#authentication)
  - [User Profiles](#user-profiles)
  - [Dashboard](#dashboard)
  - [Admin Management Pages](#admin-management-pages)
  - [User Roles](#user-roles)
- [Firebase Integration](#firebase-integration)

## Project Overview

Go AutoMarket Pro is a Next.js application designed to serve as a central hub for all things automotive. It features a public-facing marketplace for browsing listings and a secure, role-based dashboard for users to manage their activities.

## Tech Stack

This project is built on a modern, powerful tech stack:

- **Framework:** [Next.js](https://nextjs.org/) (with App Router)
- **Language:** [TypeScript](https://www.typescriptlang.org/)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/)
- **UI Components:** [ShadCN UI](https://ui.shadcn.com/)
- **Backend & Database:** [Firebase](https://firebase.google.com/) (Authentication, Firestore, Storage)
- **Form Management:** [React Hook Form](https://react-hook-form.com/) & [Zod](https://zod.dev/) for validation
- **Icons:** [Lucide React](https://lucide.dev/guide/packages/lucide-react)

## Project Structure

The project follows a standard Next.js App Router structure.

```
/
├── public/                 # Static assets
├── src/
│   ├── app/                # Application routes
│   │   ├── (public)/       # Routes accessible to everyone (e.g., home, login)
│   │   ├── dashboard/      # Protected routes for authenticated users
│   │   ├── globals.css     # Global styles
│   │   └── layout.tsx      # Root layout
│   ├── components/         # Reusable components
│   │   ├── auth/           # Authentication-related components
│   │   ├── dashboard/      # Dashboard-specific components
│   │   ├── public/         # Components for public pages
│   │   └── ui/             # ShadCN UI components
│   ├── hooks/              # Custom React hooks (e.g., useToast)
│   ├── lib/                # Libraries and utility functions
│   │   ├── firebase.ts     # Firebase configuration and initialization
│   │   ├── types.ts        # TypeScript type definitions
│   │   └── utils.ts        # Utility functions (e.g., cn for classnames)
├── ...                     # Configuration files (tailwind.config.ts, next.config.ts, etc.)
└── README.md
```

## Getting Started

To get the project up and running locally, follow these steps:

1.  **Clone the repository:**
    ```bash
    git clone <repository-url>
    ```
2.  **Install dependencies:**
    ```bash
    npm install
    ```
3.  **Set up Firebase:**
    - Create a Firebase project in the [Firebase Console](https://console.firebase.google.com/).
    - Enable Authentication (Email/Password), Firestore, and Storage.
    - Get your Firebase project configuration and add it to `src/lib/firebase.ts`.
4.  **Run the development server:**
    ```bash
    npm run dev
    ```
    The application will be available at `http://localhost:3000`.

## Key Features

### Authentication

User authentication is handled by Firebase Authentication. Users can register and log in with their email and password.

- **Registration:** New users provide their full name, nickname, email, password, and select a role (`BUYER`, `SELLER`, `AGENCY`, `PROVIDER`, `ADMIN`).
- **Data Storage:** Upon successful registration, a new user document is created in the `users` collection in Firestore, storing their `fullName`, `nickname`, `email`, and `role`.
- **Validation:** User input is validated using Zod. For example, passwords must be at least 8 characters long.

### User Profiles

Authenticated users have a dedicated profile page where they can view and manage their information.

- **View Information:** Displays the user's photo, name (or nickname), email, role, and unique user ID (UID).
- **Edit Information:** Users can update their profile picture, full name, nickname, and role. They can also manage a list of phone numbers, specifying which is primary and which is linked to WhatsApp.
- **Display Name Preference:** A switch allows users to decide whether to display their nickname publicly instead of their full name.

### Dashboard

The dashboard is the central hub for authenticated users. The content and navigation are tailored based on the user's role.

- **Role-Based Access:** Navigation links in the header are dynamically rendered based on the user's role, ensuring they only see relevant sections (e.g., "Vehicles" for sellers, "Manage Users" for agencies).
- **Core Pages:** Includes a main dashboard overview, vehicles management, settings, and the user profile page.

### Admin Management Pages

For administrators, a comprehensive set of management pages are available under the "Gestión" (Management) dropdown in the dashboard header.

-   **Countries (`/dashboard/countries`)**: A comprehensive interface for managing country data, including add, edit, delete, bulk operations, import/export from CSV, and real-time filtering.
-   **Banks (`/dashboard/banks`)**: Manage bank information, linking each bank to a country. Includes details like SWIFT/BIC, address, and contact information.
-   **Accounts (`/dashboard/accounts`)**: Manage individual bank accounts, linking them to a specific bank and defining currency, balance, and account details.
-   **Brands (`/dashboard/brands`)**: Manage vehicle brands, including their name, logo (uploaded to Firebase Storage), and country of origin.
-   **Vehicle Types (`/dashboard/vehicle-types`)**: Define different classes of vehicles (e.g., Sedan, SUV, Truck). Each type has a name, description, and a representative image.
-   **Models (`/dashboard/models`)**: Link brands with vehicle types to create specific models (e.g., Toyota Corolla, Ford F-150).
-   **General Features (`/dashboard/general-features`)**: Create custom dynamic fields for vehicle listings. Define a feature's name, field type (text, select, checkbox, radio), an optional icon, and assign it to applicable vehicle types.
-   **Additional Features (`/dashboard/additional-features`)**: Manage categories of optional features (e.g., Security, Comfort) and the specific features within each category (e.g., ABS Brakes, Sunroof).
-   **Special Tags (`/dashboard/special-tags`)**: Create and manage descriptive tags (e.g., Urgent, New) that can be applied to vehicle listings. Tags can have custom colors and animated text effects.
-   **Subscription Plans (`/dashboard/subscription-plans`)**: Define various subscription plans for listings, specifying price, duration, and included features. Plans can be assigned to specific vehicle types.
-   **Gallery Settings (`/dashboard/gallery-settings`)**: Configure the required image views for different vehicle types (e.g., a car needs a front, back, and side view, while a motorcycle might only need a front view).

### User Roles

The application uses a role-based access control system to tailor the user experience. The available roles are:

| Role     | Description                                           |
| :------- | :---------------------------------------------------- |
| `BUYER`    | Can browse and purchase vehicles, parts, and services.|
| `SELLER`   | Can list vehicles and parts for sale.                 |
| `AGENCY`   | Can manage multiple sellers and their listings.       |
| `PROVIDER` | Can offer automotive services like repairs and detailing. |
| `ADMIN`    | Has full access to all platform features and settings. |


## Firebase Integration

Firebase is at the core of the backend functionality.

- **`firebase.ts`:** The `src/lib/firebase.ts` file initializes and exports the necessary Firebase services (Auth, Firestore, Storage). It's configured to be a singleton, ensuring a single Firebase instance across the app.
- **Firestore Data Model:**

  **`users` collection**
  Each document is keyed by the user's UID from Firebase Authentication.

| Field                 | Type                                                                       | Description                                                                  | Validation Rules (Zod)                                                                    |
| :-------------------- | :------------------------------------------------------------------------- | :--------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| `uid`                 | string                                                                     | User's unique ID from Firebase Authentication.                               | `N/A (Generated by Firebase)`                                                             |
| `fullName`            | string                                                                     | The full name of the user.                                                   | `z.string().min(1)`                                                                       |
| `nickname`            | string (optional)                                                          | A public-facing nickname.                                                    | `z.string().min(1)` on register, `z.string().optional()` on profile edit.               |
| `useNicknamePublicly` | boolean                                                                    | If `true`, the nickname is displayed publicly instead of the full name.      | `z.boolean().default(false)`                                                              |
| `email`               | string                                                                     | The user's email address.                                                    | `z.string().email()`                                                                      |
| `role`                | string                                                                     | User role (e.g., `BUYER`, `SELLER`, `ADMIN`).                                | `z.enum(["BUYER", "SELLER", "AGENCY", "PROVIDER", "ADMIN"])`                                |
| `photoURL`            | string (optional)                                                          | URL for the user's profile picture stored in Firebase Storage.               | `N/A`                                                                                     |
| `phoneNumbers`        | array of objects                                                           | List of phone numbers: `{ number: string, isPrimary: boolean, isWhatsApp: boolean }`. | `z.array(z.object({ number: z.string().min(1), isPrimary: z.boolean(), isWhatsApp: z.boolean() }))` |
| `disabled`            | boolean (optional)                                                         | If `true`, the user's access to the platform is blocked.                     | `N/A` (Handled internally)                                                                  |

  **`countries` collection**
  Each document has an auto-generated ID.

| Field            | Type                 | Description                                                           | Validation Rules (Zod)                |
| :--------------- | :------------------- | :-------------------------------------------------------------------- | :------------------------------------ |
| `commonName`     | string               | Common name of the country (e.g., "Costa Rica").                      | `z.string().min(1)`                   |
| `officialName`   | string               | Official name of the country (e.g., "República de Costa Rica").       | `z.string().min(1)`                   |
| `region`         | string               | The geographical region (e.g., "América Central").                    | `z.string().min(1)`                   |
| `isoCodeNumeric` | string               | The 3-digit numeric ISO code (e.g., "188").                           | `z.string().min(1)`                   |
| `isoCodeAlpha2`  | string               | The 2-letter alpha ISO code (e.g., "CR").                             | `z.string().min(2).max(2)`            |
| `currencyName`   | string               | The name of the primary currency (e.g., "Colón Costarricense").       | `z.string().min(1)`                   |
| `currencySymbol` | string               | The symbol for the currency (e.g., "₡").                              | `z.string().min(1)`                   |
| `mainLanguage`   | string               | The primary language spoken (e.g., "Español").                        | `z.string().min(1)`                   |
| `disabled`       | boolean (optional)   | If `true`, the country is considered inactive in the application.     | `z.boolean().optional().default(false)`|

  **`banks` collection**
  Each document has an auto-generated ID.

| Field            | Type                 | Description                                                           | Validation Rules (Zod)                |
| :--------------- | :------------------- | :-------------------------------------------------------------------- | :------------------------------------ |
| `countryId`      | string               | The ID of the country this bank belongs to (from `countries` collection). | `z.string().min(1)`                   |
| `bankName`       | string               | The name of the bank.                                                 | `z.string().min(1)`                   |
| `swiftBic`       | string               | The SWIFT/BIC code of the bank.                                       | `z.string().min(1)`                   |
| `routingNumber`  | string (optional)    | The bank's routing number.                                            | `z.string().optional()`               |
| `address`        | string               | The physical address of the bank.                                     | `z.string().min(1)`                   |
| `phone`          | string               | The bank's contact phone number.                                      | `z.string().min(1)`                   |
| `email`          | string               | The bank's contact email.                                             | `z.string().email()`                  |
| `website`        | string               | The bank's official website.                                          | `z.string().url()`                    |
| `contactPerson`  | string               | A contact person at the bank.                                         | `z.string().min(1)`                   |
| `contactEmail`   | string               | The email of the contact person.                                      | `z.string().email()`                  |
| `bankUser`       | string               | A user associated with the bank account.                              | `z.string().min(1)`                   |
| `disabled`       | boolean (optional)   | If `true`, the bank is considered inactive in the application.        | `z.boolean().optional().default(false)`|

  **`accounts` collection**
  Each document has an auto-generated ID.

| Field               | Type      | Description                                                    | Validation Rules (Zod)                  |
| :------------------ | :-------- | :------------------------------------------------------------- | :-------------------------------------- |
| `bankId`            | string    | The ID of the bank this account belongs to (from `banks` collection). | `z.string().min(1)`                     |
| `accountHolderName` | string    | The full name of the account holder.                           | `z.string().min(1)`                     |
| `accountType`       | string    | The type of bank account (e.g., "Checking", "Savings").        | `z.string().min(1)`                     |
| `accountNumber`     | string    | The unique number identifying the bank account.                | `z.string().min(1)`                     |
| `iban`              | string    | The International Bank Account Number.                         | `z.string().min(1)`                     |
| `mobilePayment`     | string    | Associated mobile payment identifier (if any).                 | `z.string().optional()`                 |
| `currencyName`      | string    | The name of the currency (e.g., "US Dollar").                  | `z.string().min(1)`                     |
| `currencySymbol`    | string    | The symbol for the currency (e.g., "$").                       | `z.string().min(1)`                     |
| `balance`           | number    | The current balance of the account.                            | `z.number().positive()`                 |
| `disabled`          | boolean (optional) | If `true`, the account is considered inactive.        | `z.boolean().optional().default(false)` |

  **`brands` collection**
  Each document has an auto-generated ID.

| Field       | Type                 | Description                                                                  | Validation Rules (Zod)                |
| :---------- | :------------------- | :--------------------------------------------------------------------------- | :------------------------------------ |
| `name`      | string               | The name of the brand (e.g., "Toyota").                                      | `z.string().min(1)`                   |
| `logoUrl`   | string               | URL for the brand's logo stored in Firebase Storage.                         | `z.string().url()`                    |
| `countryId` | string               | The ID of the country of origin (from `countries` collection).                 | `z.string().min(1)`                   |
| `disabled`  | boolean (optional)   | If `true`, the brand is considered inactive in the application.              | `z.boolean().optional().default(false)`|

  **`vehicleTypes` collection**
  Each document has an auto-generated ID.

| Field       | Type                 | Description                                                                  | Validation Rules (Zod)                |
| :---------- | :------------------- | :--------------------------------------------------------------------------- | :------------------------------------ |
| `name`      | string               | The name of the vehicle type (e.g., "Sedan").                                | `z.string().min(1)`                   |
| `description` | string             | A short description of the vehicle type.                                     | `z.string().min(1)`                   |
| `imageUrl`  | string               | URL for the type's image stored in Firebase Storage.                         | `z.string().url()`                    |
| `disabled`  | boolean (optional)   | If `true`, the type is considered inactive in the application.               | `z.boolean().optional().default(false)`|

  **`vehicleFeatures` collection**
  Each document has an auto-generated ID.

| Field                     | Type                | Description                                                                 | Validation Rules (Zod)                                                              |
| :------------------------ | :------------------ | :-------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| `name`                    | string              | The name of the feature (e.g., "Color", "Transmission").                    | `z.string().min(1)`                                                                 |
| `description`             | string (optional)   | A short description of the feature.                                         | `z.string().optional()`                                                             |
| `group`                   | string (optional)   | The group this feature belongs to (e.g., "Interior", "Engine").             | `z.string().optional()`                                                             |
| `fieldType`               | string              | The type of form field: `TEXT`, `SELECT`, `CHECKBOX`, `RADIO`.              | `z.enum(['TEXT', 'SELECT', 'CHECKBOX', 'RADIO'])`                                   |
| `icon`                    | string (optional)   | The name of the Lucide icon to display next to the field label.             | `z.string().optional()`                                                             |
| `options`                 | array of strings    | An array of string options for `SELECT` and `RADIO` field types.            | `z.array(z.string()).optional()`                                                    |
| `useInputMask`            | boolean (optional)  | If `true`, formats numeric text fields with thousand separators.            | `z.boolean().default(false).optional()`                                             |
| `applicableVehicleTypeIds`| array of strings    | An array of IDs from the `vehicleTypes` collection to which this feature applies. | `z.array(z.string()).min(1)`                                                       |
| `disabled`                | boolean (optional)  | If `true`, the feature is considered inactive in the application.           | `z.boolean().optional().default(false)`                                             |

  **`models` collection**
  Each document has an auto-generated ID.

| Field         | Type               | Description                                                                    | Validation Rules (Zod)                  |
| :------------ | :----------------- | :----------------------------------------------------------------------------- | :-------------------------------------- |
| `name`        | string             | The name of the model (e.g., "Corolla", "F-150").                              | `z.string().min(1)`                     |
| `brandId`     | string             | The ID of the brand this model belongs to (from `brands` collection).          | `z.string().min(1)`                     |
| `vehicleTypeId` | string           | The ID of the vehicle type this model belongs to (from `vehicleTypes` collection). | `z.string().min(1)`                     |
| `disabled`    | boolean (optional) | If `true`, the model is considered inactive in the application.                | `z.boolean().optional().default(false)` |

  **`specialTags` collection**
  Each document has an auto-generated ID.

| Field             | Type                  | Description                                                                 | Validation Rules (Zod)                                                |
| :---------------- | :-------------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| `name`            | string                | The name of the tag (e.g., "Urgente").                                      | `z.string().min(1)`                                                   |
| `price`           | number                | The cost associated with using this tag on a listing.                       | `z.number().nonnegative()`                                            |
| `bgColor`         | string                | A Tailwind CSS class for the background color (e.g., "bg-red-500").         | `z.string().min(1)`                                                   |
| `textColor`       | string                | A Tailwind CSS class for the text color (e.g., "text-white").               | `z.string().min(1)`                                                   |
| `animatedMessages`| array of strings      | An array of up to 3 strings for animated text effects.                      | `z.tuple([z.string().optional(), z.string().optional(), z.string().optional()])` |
| `disabled`        | boolean (optional)    | If `true`, the tag is considered inactive in the application.               | `z.boolean().optional().default(false)`                               |

  **`subscriptionPlans` collection**
  Each document has an auto-generated ID.

| Field                     | Type                | Description                                                                 | Validation Rules (Zod)                                                              |
| :------------------------ | :------------------ | :-------------------------------------------------------------------------- | :---------------------------------------------------------------------------------- |
| `name`                    | string              | The name of the subscription plan (e.g., "Basic", "Premium").               | `z.string().min(1)`                                                                 |
| `price`                   | number              | The base price of the plan in USD.                                          | `z.number().nonnegative()`                                                          |
| `period`                  | string              | The billing period: `DIA`, `SEMANA`, `MES`.                                 | `z.enum(['DIA', 'SEMANA', 'MES'])`                                                  |
| `duration`                | number              | The duration of the period (e.g., 30 for a monthly plan).                   | `z.number().int().min(1)`                                                           |
| `isDefault`               | boolean             | If `true`, this plan is selected by default for new users or listings.      | `z.boolean().default(false)`                                                        |
| `description`             | string              | A detailed description of what the plan includes.                           | `z.string().min(1)`                                                                 |
| `features`                | array of objects    | A list of features, each with a name and a price.                           | `z.array(z.object({ name: z.string().min(1), price: z.number().nonnegative() }))`      |
| `applicableVehicleTypeIds`| array of strings    | An array of IDs from the `vehicleTypes` collection to which this plan applies. | `z.array(z.string()).min(1)`                                                       |
| `disabled`                | boolean (optional)  | If `true`, the plan is considered inactive in the application.              | `z.boolean().optional().default(false)`                                             |

  **`featureCategories` collection**
  Each document has an auto-generated ID.

| Field             | Type                  | Description                                                                 | Validation Rules (Zod)                                                |
| :---------------- | :-------------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| `name`            | string                | The name of the category (e.g., "Seguridad").                               | `z.string().min(1)`                                                   |
| `description`     | string (optional)     | A short description of the category.                                        | `z.string().optional()`                                               |
| `disabled`        | boolean (optional)    | If `true`, the category is considered inactive in the application.          | `z.boolean().optional().default(false)`                               |

  **`additionalFeatures` collection**
  Each document has an auto-generated ID.

| Field             | Type                  | Description                                                                 | Validation Rules (Zod)                                                |
| :---------------- | :-------------------- | :-------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| `categoryId`      | string                | The ID of the category this feature belongs to (from `featureCategories` collection). | `z.string().min(1)`                                               |
| `name`            | string                | The name of the feature (e.g., "Frenos ABS").                               | `z.string().min(1)`                                                   |
| `description`     | string (optional)     | A short description of the feature.                                         | `z.string().optional()`                                               |
| `disabled`        | boolean (optional)    | If `true`, the feature is considered inactive in the application.           | `z.boolean().optional().default(false)`                               |

  **`galleryViews` collection**
  Each document has an auto-generated ID.

| Field                     | Type                | Description                                                                  | Validation Rules (Zod)                                                |
| :------------------------ | :------------------ | :--------------------------------------------------------------------------- | :-------------------------------------------------------------------- |
| `name`                    | string              | The name of the gallery view (e.g., "Vista Frontal").                        | `z.string().min(1)`                                                   |
| `description`             | string (optional)   | A short description of what the view should capture.                         | `z.string().optional()`                                               |
| `order`                   | number              | A number to control the display order of the views.                          | `z.number().int().min(0)`                                             |
| `applicableVehicleTypeIds`| array of strings    | An array of IDs from the `vehicleTypes` collection to which this view applies. | `z.array(z.string()).min(1)`                                          |
| `disabled`                | boolean (optional)  | If `true`, the view is considered inactive in the application.               | `z.boolean().optional().default(false)`                               |

  **`settings` collection**
  A single document `site_config` holds site-wide settings.

| Field      | Type   | Description                                            | Validation Rules (Zod) |
| :--------- | :----- | :----------------------------------------------------- | :--------------------- |
| `siteName` | string | The public name of the website.                        | `z.string().min(1)`    |
| `logoUrl`  | string | The URL of the site logo stored in Firebase Storage.   | `z.string().url()`     |


- **Firebase Storage:**
  - Profile pictures are stored in the `profile-pictures/` directory, with each file named after the user's UID to ensure uniqueness and easy retrieval.
  - Brand logos are stored in the `brand-logos/` directory.
  - Vehicle type images are stored in the `vehicle-type-images/` directory.
  - The site logo is stored at `site/logo`.



