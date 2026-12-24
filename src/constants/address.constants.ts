export const FIELD_LABELS = {
  saveAddressAs: "Save Address As",
  title: "Title",
  billingName: "Billing Name",
  mobileNumber1: "Mobile Number 1",
  mobileNumber2: "Mobile Number 2",
  buildingType: "Building Type",
  houseNo: "Building / Plot No",
  streetName: "Street Name",
  city: "Your City",
  buildingNo: "Apartment / Building No",
  buildingName: "Apartment / Building Name",
  unitNo: "Flat / Unit Number",
  floorNo: "Floor Number",
} as const;

export type FieldLabelKey = keyof typeof FIELD_LABELS;

export const SAVE_ADDRESS_AS_MAX_LENGTH = 20;