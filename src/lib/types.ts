

export type Listing = {
  id: string;
  type: "Vehículo" | "Repuesto" | "Servicio";
  title: string;
  price: number;
  imageUrl: string;
  imageHint: string;
  tags: ("Nuevo" | "Oferta" | "Usado")[];
  location: string;
  year?: number;
};

// Firestore document types
export interface Brand {
  id: string;
  name: string;
  countryId: string;
  disabled?: boolean;
}

export interface VehicleType {
  id: string;
  name: string;
  disabled?: boolean;
}

export interface Model {
  id: string;
  name: string;
  brandId: string;
  vehicleTypeIds: string[];
  startYear: number;
  endYear?: number;
  hasEndYear?: boolean;
  disabled?: boolean;
}

export interface Country {
  id: string;
  commonName: string;
  officialName: string;
  region: string;
  isoCodeNumeric: string;
  isoCodeAlpha2: string;
  currencyName: string;
  currencySymbol: string;
  currencyCode: string; // ISO 4217 currency code (e.g., "USD", "CRC")
  mainLanguage: string;
  vatRate?: number;
  internationalFormat?: string;
  disabled?: boolean;
}

export interface ListingType {
  id: string;
  name: string;
  value: string;
  order: number;
  disabled?: boolean;
}

export interface VehicleCondition {
  id: string;
  name: string;
  value: string;
  disabled?: boolean;
}

export interface VehicleFeature {
    id: string;
    name: string;
    description?: string;
    order: number;
    isRequired?: boolean;
    group?: string;
    fieldType: 'TEXT' | 'SELECT_SIMPLE' | 'SELECT_GROUPED' | 'CHECKBOX' | 'RADIO';
    icon?: string;
    optionGroups?: { label?: string; options: { value: string; isDefault?: boolean; }[] }[];
    maskType?: 'none' | 'numeric' | 'alphanumeric_8';
    applicableVehicleTypeIds: string[];
    disabled?: boolean;
}

export interface AdditionalFeature {
  id: string;
  name: string;
  description?: string;
  options: { value: string }[];
  applicableVehicleTypeIds: string[];
  disabled?: boolean;
}

export interface GalleryView {
    id: string;
    name: string;
    description: string;
    order: number;
    applicableVehicleTypeIds: string[];
    disabled?: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  price: number;
  period: 'DIA' | 'SEMANA' | 'MES';
  duration: number;
  isDefault: boolean;
  description: string;
  features?: { name: string; price: number }[];
  informationalItems?: string[];
  applicableVehicleTypeIds: string[];
  disabled?: boolean;
}

export interface SpecialTag {
  id: string;
  name: string;
  price: number;
  bgColor: string;
  textColor: string;
  animatedMessages: [string, string, string];
  disabled?: boolean;
}

export interface ExchangeRate {
    id: string;
    countryId: string;
    date: any; // Using 'any' for Firestore Timestamp compatibility
    usdToLocalRate: number;
    eurToLocalRate: number;
    recordedBy: string;
    disabled?: boolean;
}

export interface Location {
    id: string;
    name: string;
    level: number;
    levelName: string;
    parentId?: string | null;
    countryId: string;
    disabled?: boolean;
}


// Represents a vehicle listing being created
export interface NewVehicleListing {
    // Step 1
    countryId: string;
    listingType: string;
    condition: string;
    title: string;
    sellerDescription?: string;
    price: number;
    negotiable: boolean;
    year: number;
    brandId: string;
    modelId: string;
    vehicleTypeId: string;

    // Step 2
    generalFeatures: Record<string, string | boolean | number>; // key: featureId, value: user input
    
    // Step 3
    additionalFeatureIds: string[];

    // Step 4
    gallery: Record<string, string | File>; // key: galleryViewId, value: imageUrl or File
    
    // Step 5
    locationIds: string[];
    locationDetails?: string;
    geolocation?: { latitude: number; longitude: number };
    showGeolocation?: boolean;

    // Step 6
    subscriptionPlanId: string;
    specialTagIds: string[];

    // Meta
    id?: string; // Will be assigned on save
    status: 'DRAFT' | 'PENDING_PAYMENT' | 'ACTIVE' | 'INACTIVE' | 'SOLD';
    sellerId: string;
    createdAt: any; // Using 'any' for Firestore Timestamp compatibility
    updatedAt: any;
}
