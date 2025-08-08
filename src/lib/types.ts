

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
  vehicleTypeId: string;
  startYear: number;
  endYear?: number;
  hasEndYear?: boolean;
  disabled?: boolean;
}

export interface Country {
  id: string;
  commonName: string;
  currencySymbol?: string;
  currencyName?: string;
  disabled?: boolean;
}

export interface VehicleFeature {
    id: string;
    name: string;
    description?: string;
    group?: string;
    fieldType: 'TEXT' | 'SELECT_SIMPLE' | 'SELECT_GROUPED' | 'CHECKBOX' | 'RADIO';
    icon?: string;
    optionGroups?: { label?: string; options: { value: string }[] }[];
    maskType?: 'none' | 'numeric' | 'alphanumeric_8';
    applicableVehicleTypeIds: string[];
    disabled?: boolean;
}

export interface FeatureCategory {
  id: string;
  name: string;
  description?: string;
  disabled?: boolean;
}

export interface AdditionalFeature {
  id: string;
  categoryId: string;
  name: string;
  description?: string;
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


// Represents a vehicle listing being created
export interface NewVehicleListing {
    // Step 1
    countryId: string;
    listingType: 'SALE' | 'RENT' | 'TRADE' | 'DEBT_TRANSFER';
    condition: 'NEW' | 'LIKE_NEW' | 'USED';
    title: string;
    sellerDescription?: string;
    price: number;
    negotiable: boolean;
    year: number;
    vehicleTypeId: string;
    brandId: string;
    modelId: string;

    // Step 2
    generalFeatures: Record<string, string | boolean | number>; // key: featureId, value: user input
    additionalFeatureIds: string[];

    // Step 3
    gallery: Record<string, string>; // key: galleryViewId, value: imageUrl

    // Step 4
    subscriptionPlanId: string;
    specialTagIds: string[];

    // Meta
    id?: string; // Will be assigned on save
    status: 'DRAFT' | 'PENDING_PAYMENT' | 'ACTIVE' | 'INACTIVE' | 'SOLD';
    sellerId: string;
    createdAt: any; // Using 'any' for Firestore Timestamp compatibility
    updatedAt: any;
}
